# Applied Cryptography & Cloud KMS Envelope Architecture

## 1. AEAD Internals & The `AES-256-GCM` Nonce-Reuse Catastrophe

Modern systems must never combine raw block ciphers (`AES-CBC`) with ad-hoc HMACs; instead, every symmetric payload uses **Authenticated Encryption with Associated Data (AEAD)**, binding confidentiality and integrity into a single atomic primitive:

$$\text{Seal}(K, N, A, P) \longrightarrow (C, T), \qquad \text{Open}(K, N, A, C, T) \longrightarrow P \;\text{ or }\; \perp$$

where $K$ is a 256-bit key, $N$ is a public **nonce** (Number Used Once), $A$ is unencrypted **Additional Authenticated Data (AAD)** (e.g., `tenant_id`, packet headers), $P$ is plaintext, $C$ is ciphertext, and $T$ is a 128-bit authentication tag. Crucially, `Open` **must return $\perp$ without exposing a single byte of $P$** if $T$ fails constant-time verification.

### Inside `AES-256-GCM` & Why Reusing $(K, N)$ Destroys Both Secrecy and Integrity

`AES-256-GCM` (NIST SP 800-38D) pairs **AES-CTR** stream encryption using a 96-bit nonce $N$ and 32-bit block counter with **GHASH**, a polynomial universal MAC over the finite field $\text{GF}(2^{128}) \cong \mathbb{F}_2[x]/(x^{128} + x^7 + x^2 + x + 1)$ keyed by $H = \text{AES}_K(0^{128})$:

$$C_i = P_i \oplus \text{AES}_K(N \parallel \text{ctr}_i), \qquad T = \text{GHASH}_H(A, C) \oplus \text{AES}_K(N \parallel 1)$$

If two messages $P_1 \neq P_2$ are ever encrypted under the same $(K, N)$—via a cloned VM snapshot, faulty RNG, or birthday collision after $q$ random 96-bit nonces where $P(\text{collision}) \approx q^2 / 2^{97}$ exceeds NIST's $2^{-32}$ threshold at $q = 2^{32}$ messages—two catastrophic failures occur simultaneously:

1. **Stream Keystream Cancellation (Two-Time Pad)**: XORing the ciphertexts eliminates $\text{AES}_K(N \parallel \text{ctr}_i)$ completely:
   $$C_1 \oplus C_2 = (P_1 \oplus S) \oplus (P_2 \oplus S) = P_1 \oplus P_2 \implies P_2 = C_1 \oplus C_2 \oplus P_1$$
   Any predictable structure in $P_1$ (JSON keys `{"role":`, HTTP headers, protobuf tags) immediately decrypts $P_2$.
2. **Joux's Forbidden Attack (`GHASH` Key Recovery)**: XORing the two 128-bit tags cancels the secret nonce mask $\text{AES}_K(N \parallel 1)$:
   $$T_1 \oplus T_2 = \text{GHASH}_H(A_1, C_1) \oplus \text{GHASH}_H(A_2, C_2) = \sum_{j=1}^{m} (X_{1,j} \oplus X_{2,j}) H^{m - j + 1} = 0 \pmod{2^{128}}$$
   Because all $X_{1,j}, X_{2,j}$ and $T_1 \oplus T_2$ are public ciphertext/AAD blocks, the attacker factors this univariate polynomial over $\text{GF}(2^{128})$ via Cantor-Zassenhaus root finding in milliseconds, **recovers $H$**, and forges valid tags for arbitrary tampered messages forever.

| AEAD Primitive | Nonce Size | Safe Random Msg Limit ($p \le 2^{-32}$) | Nonce-Reuse Failure Mode | Hardware & Deployment Sweet Spot |
| :--- | :--- | :--- | :--- | :--- |
| **`AES-256-GCM`** | 96-bit (`12 B`) | $2^{32}$ (`4.29B` msgs/key) | **Catastrophic**: Leaks $P_1 \oplus P_2$ + `GHASH` key $H$. | TLS 1.3 with deterministic sequence counters + hardware `AES-NI` / ARMv8 Crypto. |
| **`AES-256-GCM-SIV`** (RFC 8452) | 96-bit (`12 B`) | $\ge 2^{32}$ (graceful degradation) | **Minimal**: Synthetic IV from `POLYVAL(A, P)` leaks only $P_1 \stackrel{?}{=} P_2$. | Stateless DB column / cookie / KMS DEK encryption where RNG/VM forks may occur. |
| **`XChaCha20-Poly1305`** | **192-bit (`24 B`)** | **$2^{80}$+ msgs/key** | Same as ChaCha20 if reused, but 192-bit `CSPRNG` never collides in practice. | Random-nonce file/blob encryption, WireGuard/QUIC, mobile/edge CPUs without `AES-NI`. |

---

## 2. Key Derivation (`HKDF`), Password Hashing (`Argon2id`) & `Ed25519`

Never pass raw Diffie-Hellman shared secrets directly into AES, and never hash user passwords with fast cryptographic hashes (`SHA-256` computes $>15\text{ GH/s}$ on a single RTX 5090 GPU). Match the primitive strictly to input entropy:

| Domain Problem | Standard Primitive | Exact Mathematical / Parameter Specification | Fatal Anti-Pattern Eliminated |
| :--- | :--- | :--- | :--- |
| **Deriving Subkeys from High-Entropy Secret** | **`HKDF-SHA256`** (RFC 5869) | $\text{PRK} = \text{HMAC}(\text{salt}, \text{IKM})$; $K_i = \text{HMAC}(\text{PRK}, K_{i-1} \parallel \text{info} \parallel i)$ | Key reuse across encryption vs MAC domains; non-uniform DH group elements. |
| **Storing Low-Entropy Human Passwords** | **`Argon2id`** (RFC 9106) | $m = 64\text{ MiB}$, $t = 3$ passes, $p = 4$ lanes, `16 B` random salt | GPU/ASIC parallel cracking (`Argon2id` blends side-channel-safe `2i` with TMTO-resistant `2d`). |
| **Digital Signatures (JWT, Artifacts, SSH)** | **`Ed25519`** (RFC 8032) | Twisted Edwards $-x^2 + y^2 = 1 - \frac{121665}{121666}x^2y^2 \pmod{2^{255}-19}$ | ECDSA `k`-nonce reuse private key leak; invalid-curve twists; non-constant-time branches. |

> [!TIP] Why `Ed25519` Cannot Suffer the Sony PS3 / Bitcoin ECDSA `k`-Reuse Private Key Leak
> In ECDSA (`secp256r1`/`secp256k1`), signing two messages $z_1, z_2$ with the same random ephemeral scalar $k$ produces identical $r$ coordinates and allows trivial algebra to extract the private key: $k = (z_1 - z_2)(s_1 - s_2)^{-1} \bmod n$ and $d_A = r^{-1}(s_1 k - z_1) \bmod n$. **`Ed25519` removes the RNG from signing completely**, deriving $r = \text{SHA512}(\text{prefix} \parallel M) \bmod L$ deterministically from the secret key hash prefix and the message itself, while enforcing canonical $S < L$ verification to prevent signature malleability.

---

## 3. Cloud KMS Envelope Encryption & Zero-Re-Encryption Rotation

Cloud HSMs (AWS KMS / GCP Cloud KMS) enforce hard payload limits (`4 KiB` on AWS `kms:Encrypt`) and network RTTs (`2–8 ms`). Encrypting a `50 MiB` S3 parquet file or `100,000` database rows/sec directly via KMS RPCs is physically impossible. **Envelope Encryption** solves throughput and key rotation simultaneously via a three-tier key hierarchy:

1. **HSM Root Key**: Non-exportable hardware secret sealed inside FIPS 140-3 Level 3 tamper-reactive silicon.
2. **Key Encryption Key (KEK / CMK)**: Versioned customer-managed key inside KMS; never leaves HSM boundary.
3. **Data Encryption Key (DEK)**: Unique 256-bit symmetric key generated via `kms:GenerateDataKey`, returning `(PlaintextDEK, EncryptedDEK)`. The service encrypts the payload locally at `>4 GB/s` using `PlaintextDEK`, **immediately zeroes `PlaintextDEK` in RAM**, and stores `(EncryptedDEK, Nonce, Ciphertext, Tag)` together.

### Preventing Confused-Deputy Swaps & Rotating KEKs Without Touching S3 Blobs

- **Mandatory `EncryptionContext` (AAD)**: If an attacker with row-write access copies Victim's `(EncryptedDEK, Ciphertext)` into their own row (`tenant_id = "t_evil"`), an unbound KMS `Decrypt(EncryptedDEK)` will happily decrypt Victim's SSN. Binding immutable `{"tenant_id": tenantID, "purpose": "pii-v1"}` in **both** KMS `EncryptionContext` and local AEAD `AAD` guarantees cryptographic tag failure on any cross-tenant move.
- **Zero-I/O Annual KEK Rotation**: When KMS rotates a CMK from `v1` to `v2`, `EncryptedDEK` blobs retain an internal pointer to `KEK_v1` inside the HSM for `Decrypt`, while all new `GenerateDataKey` calls wrap under `KEK_v2`. Even if compliance mandates retiring `KEK_v1` completely, a background job runs `kms:ReEncrypt` on the **32-byte `EncryptedDEK` header**—re-encrypting **zero bytes** of multi-terabyte S3 object payloads.

<doc-tabs>

<doc-tab title="Go: AWS KMS Envelope + AAD + Zeroize">

```go
package envelope

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/json"
	"io"

	"github.com/aws/aws-sdk-go-v2/service/kms"
	"github.com/aws/aws-sdk-go-v2/service/kms/types"
)

type SealedRecord struct {
	WrappedDEK []byte `json:"dek"`
	Nonce      []byte `json:"n"`
	Ciphertext []byte `json:"ct"`
}

func SealTenantPII(ctx context.Context, kmsClient *kms.Client, cmkARN, tenantID, recordID string, plaintext []byte) (*SealedRecord, error) {
	encCtx := map[string]string{"tenant_id": tenantID, "record_id": recordID}
	aadBytes, _ := json.Marshal(encCtx) // Deterministic map serialization in Go >=1.12

	dk, err := kmsClient.GenerateDataKey(ctx, &kms.GenerateDataKeyInput{
		KeyId:             &cmkARN,
		KeySpec:           types.DataKeySpecAes256,
		EncryptionContext: encCtx, // Bound inside HSM CiphertextBlob!
	})
	if err != nil {
		return nil, err
	}
	defer clear(dk.Plaintext) // Zeroize raw 32-byte DEK in RAM before return!

	block, err := aes.NewCipher(dk.Plaintext)
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, err
	}
	return &SealedRecord{
		WrappedDEK: dk.CiphertextBlob,
		Nonce:      nonce,
		Ciphertext: gcm.Seal(nil, nonce, plaintext, aadBytes), // Bound inside local GCM tag!
	}, nil
}
```

</doc-tab>

<doc-tab title="Rust: XChaCha20-Poly1305 + HKDF + Zeroize">

```rust
use chacha20poly1305::{
    aead::{Aead, AeadCore, KeyInit, OsRng, Payload},
    XChaCha20Poly1305, XNonce,
};
use hkdf::Hkdf;
use sha2::Sha256;
use zeroize::Zeroizing;

pub fn seal_domain_separated(
    master_dek: &[u8; 32],
    tenant_aad: &[u8],
    plaintext: &[u8],
) -> Result<([u8; 24], Vec<u8>), &'static str> {
    let hk = Hkdf::<Sha256>::new(None, master_dek);
    let mut subkey = Zeroizing::new([0u8; 32]); // Scrubbed on drop via compiler barrier
    hk.expand(b"vault/pii-xchacha20/v1", subkey.as_mut())
        .map_err(|_| "hkdf expand failed")?;

    let cipher = XChaCha20Poly1305::new((&*subkey).into());
    let nonce: XNonce = XChaCha20Poly1305::generate_nonce(&mut OsRng); // 192-bit CSPRNG
    let ct = cipher
        .encrypt(&nonce, Payload { msg: plaintext, aad: tenant_aad })
        .map_err(|_| "aead seal failed")?;

    Ok((nonce.into(), ct))
}
```

</doc-tab>

</doc-tabs>

---

## 4. Interactive Workbench: Byte-Level Nonce-Reuse XOR & KMS Envelope Gate

Use the **Red-Team Cryptanalysis Console** on the left to reuse an `AES-GCM` nonce across two 16-byte payloads or swap a victim's KMS `CiphertextBlob` across tenants, and inspect the live hexadecimal byte-XOR registers and HSM `EncryptionContext` circuit on the right.

```html preview title="Red-Team Nonce-Reuse Byte-XOR Recovery & KMS Envelope Workbench"
<style>
  :root {
    --nb-bg: var(--docs-bg, #ffffff);
    --nb-fg: var(--docs-fg, #0f172a);
    --nb-border: var(--docs-fg, #0f172a);
    --nb-accent: var(--docs-accent, #0ea5e9);
    --nb-card: #f8fafc;
    --nb-red: #ef4444;
    --nb-red-bg: #fef2f2;
    --nb-green: #10b981;
    --nb-green-bg: #ecfdf5;
    --nb-term: #090d16;
  }
  html[data-theme="dark"], html.dark {
    --nb-card: #111827;
    --nb-border: #e2e8f0;
    --nb-red-bg: rgba(239, 68, 68, 0.15);
    --nb-green-bg: rgba(16, 185, 129, 0.15);
  }
  .wb {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    border: 2px solid var(--nb-border);
    box-shadow: 4px 4px 0 var(--nb-accent);
    background: var(--nb-bg);
    color: var(--nb-fg);
  }
  .wb-hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 9px 13px;
    border-bottom: 2px solid var(--nb-border);
    background: var(--nb-card);
    font-size: 11.5px;
    font-weight: 900;
    text-transform: uppercase;
  }
  .stamp {
    padding: 2px 8px;
    border: 2px solid var(--nb-border);
    font-size: 11px;
    font-weight: 900;
  }
  .wb-grid {
    display: grid;
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.2fr);
  }
  @media (max-width: 760px) { .wb-grid { grid-template-columns: 1fr; } }
  .red-col {
    background: var(--nb-term);
    color: #e2e8f0;
    padding: 13px;
    border-right: 2px solid var(--nb-border);
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  @media (max-width: 760px) { .red-col { border-right: none; border-bottom: 2px solid var(--nb-border); } }
  .blue-col {
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .lbl { font-size: 10.5px; font-weight: 800; color: #94a3b8; text-transform: uppercase; }
  .inp {
    width: 100%;
    background: #111827;
    color: #f8fafc;
    border: 2px solid #475569;
    padding: 5px 8px;
    font-size: 12px;
    font-weight: 700;
  }
  .btn-row { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .nb-btn {
    background: #172036;
    color: #f8fafc;
    border: 2px solid #64748b;
    padding: 7px 8px;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 3px 3px 0 #ef4444;
    text-align: left;
  }
  .nb-btn.safe { box-shadow: 3px 3px 0 #10b981; border-color: #10b981; }
  .nb-btn.active { background: #2d121b; border-color: #ef4444; color: #fecaca; }
  .nb-btn.safe.active { background: #0c2920; border-color: #10b981; color: #a7f3d0; }
  .nb-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 currentColor; }
  .hex-box {
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    padding: 8px 10px;
    font-size: 11px;
    overflow-x: auto;
  }
  .hex-line {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 3px 0;
    border-bottom: 1px dashed var(--docs-border, #cbd5e1);
    white-space: nowrap;
  }
  .hex-line:last-child { border-bottom: none; }
  .kms-box {
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    padding: 9px 10px;
    box-shadow: 3px 3px 0 var(--nb-accent);
    font-size: 11px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .kms-bar { display: flex; gap: 6px; flex-wrap: wrap; }
  .mini-btn {
    border: 2px solid var(--nb-border);
    background: var(--nb-bg);
    color: var(--nb-fg);
    padding: 4px 8px;
    font-size: 10.5px;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 2px 2px 0 var(--nb-accent);
  }
</style>

<div class="wb">
  <div class="wb-hdr">
    <span>AEAD BYTE-XOR CRYPTANALYSIS & HSM ENVELOPE GATE</span>
    <span id="topStamp" class="stamp">NONCE REUSED // P2 RECOVERED</span>
  </div>
  <div class="wb-grid">
    <div class="red-col">
      <div style="font-size:11px;font-weight:900;color:#f87171;border:2px solid #f87171;padding:2px 6px;width:fit-content;">
        RED-TEAM INTERCEPT & PAYLOAD EDITOR
      </div>
      <div>
        <div class="lbl">Known Crib Plaintext P1 (16 ASCII Bytes)</div>
        <input id="inpP1" class="inp" maxlength="16" value='{"role":"guest"}' />
      </div>
      <div>
        <div class="lbl">Target Victim Secret P2 (16 ASCII Bytes)</div>
        <input id="inpP2" class="inp" maxlength="16" value='{"role":"admin"}' />
      </div>
      <div class="btn-row">
        <button type="button" id="btnReuse" class="nb-btn active">[ATTACK] Reuse Nonce 0x9f01..4a</button>
        <button type="button" id="btnUnique" class="nb-btn safe">[HARDEN] XChaCha20 Unique 192b IV</button>
      </div>
      <div style="border-top:1px solid #334155;padding-top:7px;" class="lbl">Cloud KMS Confused-Deputy Swap</div>
      <div class="btn-row">
        <button type="button" id="btnSwapVuln" class="nb-btn">[SWAP] Unbound KMS Decrypt</button>
        <button type="button" id="btnSwapSafe" class="nb-btn safe active">[AAD] Bind EncryptionContext</button>
      </div>
      <div id="redReadout" style="background:#05080f;border:2px solid #334155;padding:8px;font-size:10.5px;line-height:1.45;color:#cbd5e1;"></div>
    </div>

    <div class="blue-col">
      <div style="font-size:11px;font-weight:900;color:var(--nb-accent);border:2px solid var(--nb-accent);padding:2px 6px;width:fit-content;">
        BLUE-TEAM REGISTER MATRIX (16-BYTE BLOCK)
      </div>
      <div class="hex-box" id="hexMatrix"></div>

      <div class="kms-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <span style="font-weight:900;">HSM ENVELOPE STATE // KEK <span id="kekVer">v1</span></span>
          <div class="kms-bar">
            <button type="button" class="mini-btn" id="btnRotate">ROTATE HSM KEK -> NEXT VER</button>
          </div>
        </div>
        <div id="kmsStatus" style="line-height:1.45;"></div>
      </div>
    </div>
  </div>
</div>

<script>
(function() {
  var keystream1 = [0x4a,0x91,0xc3,0x18,0x77,0xe2,0x05,0xb9,0x3d,0x84,0xf0,0x62,0x1c,0xa7,0x59,0xee];
  var keystream2 = [0xd1,0x08,0x5e,0xa4,0x29,0x6c,0xf3,0x12,0x8b,0x47,0x31,0x9d,0xe5,0x70,0xc2,0x14];

  var state = {
    reused: true,
    aadBound: true,
    kekVersion: 1,
    reencryptedBytes: 0
  };

  function pad16(str) {
    var s = (str || '').slice(0, 16);
    while (s.length < 16) s += ' ';
    var out = [];
    for (var i = 0; i < 16; i++) out.push(s.charCodeAt(i) & 0xff);
    return out;
  }

  function toHex(arr) {
    return arr.map(function(b) { return ('0' + b.toString(16)).slice(-2); }).join(' ');
  }

  function toAscii(arr) {
    return arr.map(function(b) {
      return (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.';
    }).join('');
  }

  function xorArr(a, b) {
    return a.map(function(v, i) { return v ^ b[i]; });
  }

  function el(id) { return document.getElementById(id); }

  function render() {
    var p1 = pad16(el('inpP1').value);
    var p2 = pad16(el('inpP2').value);
    var ksB = state.reused ? keystream1 : keystream2;

    var c1 = xorArr(p1, keystream1);
    var c2 = xorArr(p2, ksB);
    var cXor = xorArr(c1, c2);
    var recovered = xorArr(cXor, p1);
    var recAscii = toAscii(recovered);

    el('hexMatrix').innerHTML =
      '<div class="hex-line"><strong>C1 = P1 ^ S1:</strong><span>' + toHex(c1) + '</span></div>' +
      '<div class="hex-line"><strong>C2 = P2 ^ S2:</strong><span>' + toHex(c2) + '</span></div>' +
      '<div class="hex-line"><strong>C1 ^ C2     :</strong><span>' + toHex(cXor) + '</span></div>' +
      '<div class="hex-line"><strong>(C1^C2) ^ P1:</strong><span>' + toHex(recovered) + '</span></div>' +
      '<div class="hex-line"><strong>DECODED P2  :</strong><strong style="color:' + (state.reused ? 'var(--nb-red)' : 'var(--nb-green)') + ';">"' + recAscii.replace(/</g, '&lt;') + '"</strong></div>' +
      '<div class="hex-line"><strong>GHASH KEY H :</strong><span style="font-weight:800;color:' + (state.reused ? 'var(--nb-red)' : 'var(--nb-green)') + ';">' +
      (state.reused ? 'EXPOSED (T1^T2 Polynomial Factorable)' : 'SEALED (Distinct 192-bit Subkey)') + '</span></div>';

    var breached = state.reused || !state.aadBound;
    var stamp = el('topStamp');
    stamp.textContent = breached
      ? (state.reused ? 'PWNED // NONCE REUSE LEAKED P2 + GHASH H' : 'PWNED // UNBOUND KMS BLOB SWAPPED')
      : 'HARDENED // ZERO-LEAK AEAD + AAD LOCKED';
    stamp.style.background = breached ? 'var(--nb-red-bg)' : 'var(--nb-green-bg)';
    stamp.style.color = breached ? 'var(--nb-red)' : 'var(--nb-green)';

    el('kekVer').textContent = 'v' + state.kekVersion;
    el('kmsStatus').innerHTML =
      '<div><strong>WrappedDEK Header:</strong> kms:key/cmk-prod [backing=v' + state.kekVersion + ', 32B DEK] | <strong>S3 Blob Re-Encrypted:</strong> 0 Bytes</div>' +
      '<div style="color:' + (state.aadBound ? 'var(--nb-green)' : 'var(--nb-red)') + ';font-weight:800;">' +
      (state.aadBound
        ? '[GATE LOCKED] Swap tenant_id="attacker" != AAD "victim": KMS Decrypt & GCM Open returned AUTH_TAG_INVALID.'
        : '[CONFUSED DEPUTY] Missing EncryptionContext! KMS unwrapped Victim DEK for Attacker row.') +
      '</div>';

    el('redReadout').textContent = state.reused
      ? '$ xor-crib --c1 --c2 --crib=\'' + toAscii(p1) + '\'\n[+] Keystream S cancelled! Recovered secret: "' + recAscii + '"\n[+] Cantor-Zassenhaus recovered GHASH H in 1.4ms.'
      : '$ xor-crib --c1 --c2\n[-] S1 != S2 (HChaCha20 subkey isolated). Output is uniform noise: "' + recAscii + '".';
  }

  el('inpP1').addEventListener('input', render);
  el('inpP2').addEventListener('input', render);
  el('btnReuse').addEventListener('click', function() {
    state.reused = true;
    this.classList.add('active');
    el('btnUnique').classList.remove('active');
    render();
  });
  el('btnUnique').addEventListener('click', function() {
    state.reused = false;
    this.classList.add('active');
    el('btnReuse').classList.remove('active');
    render();
  });
  el('btnSwapVuln').addEventListener('click', function() {
    state.aadBound = false;
    this.classList.add('active');
    el('btnSwapSafe').classList.remove('active');
    render();
  });
  el('btnSwapSafe').addEventListener('click', function() {
    state.aadBound = true;
    this.classList.add('active');
    el('btnSwapVuln').classList.remove('active');
    render();
  });
  el('btnRotate').addEventListener('click', function() {
    state.kekVersion += 1;
    render();
  });

  render();
})();
</script>
```

---

## 5. Production Cryptography Checklist

- **Never generate random 96-bit `AES-GCM` nonces above $2^{32}$ messages per key**: Rotate DEKs per object via KMS Envelope or default to **`XChaCha20-Poly1305`** (192-bit nonces) / **`AES-256-GCM-SIV`**.
- **Bind `EncryptionContext` everywhere**: Every `kms:GenerateDataKey` and `AEAD.Seal` call must authenticate immutable `(tenant_id, table, record_id)` metadata as AAD.
- **Zeroize plaintext keys immediately**: Scrub `PlaintextDEK` and `HKDF` output buffers (`clear(buf)` in Go 1.21+, `Zeroizing<T>` in Rust) so core dumps and heap snapshots do not leak symmetric keys.
