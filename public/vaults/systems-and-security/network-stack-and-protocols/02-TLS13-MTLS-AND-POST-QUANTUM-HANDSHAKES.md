# TLS 1.3, Zero-Trust mTLS & Post-Quantum Handshakes

## 1. TLS 1.3 (RFC 8446) 1-RTT Handshake & HKDF Key Schedule

TLS 1.2 required **2 full network RTTs** before sending a single byte of HTTP payload (`ClientHello -> ServerHello/Certificate/ServerKeyExchange -> ClientKeyExchange/ChangeCipherSpec/Finished -> Finished`), and permitted non-forward-secret static RSA key transport where compromising a server's private `.key` years later decrypted every historical pcap.

**TLS 1.3** eliminates an entire round-trip and mandates Ephemeral Diffie-Hellman (**PFS**) on every full handshake by embedding speculative `key_share` public keys (`X25519` or `X25519MLKEM768`) directly inside the very first **`ClientHello`** flight:

$$\begin{aligned}
\text{EarlySecret} &= \text{HKDF-Extract}(0,\; \text{PSK or } 0) \\
\text{HandshakeSecret} &= \text{HKDF-Extract}\big(\text{Derive-Secret}(\text{EarlySecret}, \text{"derived"}),\; \text{ECDHE/KEM Shared Secret}\big) \\
\text{MasterSecret} &= \text{HKDF-Extract}\big(\text{Derive-Secret}(\text{HandshakeSecret}, \text{"derived"}),\; 0\big)
\end{aligned}$$

As soon as the server processes `ClientHello` and generates its ephemeral `ServerHello.key_share`, **both endpoints immediately possess `HandshakeSecret`**. Consequently, in TLS 1.3, `EncryptedExtensions`, `Certificate`, `CertificateVerify` (PSS/ECDSA signature over the full handshake transcript hash), and `Finished` travel inside **AEAD-encrypted TLS Application Data records (`0x17 0x03 0x03`)** (`AES-128-GCM` or `ChaCha20-Poly1305`). Passive middleboxes see only cleartext `SNI`—and even `SNI` is sealed once **ECH (Encrypted Client Hello)** encrypts the inner `ClientHello` under an HPKE public key published in DNS `HTTPS` (`SVCB` Type 65) records.

---

## 2. 0-RTT Early Data Replay Hazards & Strike Registers

When resuming a prior session via a Pre-Shared Key (`PSK` session ticket), TLS 1.3 allows the client to transmit encrypted **`early_data` (0-RTT)** alongside `ClientHello` derived solely from `EarlySecret`—*before* the server contributes fresh ephemeral randomness (`ServerHello.key_share`). This creates two severe security invariants every Staff engineer must enforce:

1. **Network Replay Amplification**: An active attacker on Wi-Fi or BGP path who captures a `ClientHello + early_data` TCP payload can open 1,000 new TCP connections to any Anycast edge node and replay the exact ciphertext verbatim. If `early_data` carried `POST /v1/transfers` (`USD 5,000`), the backend executes the transfer 1,000 times.
2. **Weaker Forward Secrecy**: Compromising the server's **Session Ticket Encryption Key (STEK)** decrypts all captured 0-RTT payloads across that STEK's rotation window, whereas 1-RTT payloads remain protected by per-connection ephemeral `X25519`/`ML-KEM`.

> [!WARNING] Never Blindly Forward `Early-Data` to Stateful Upstreams
> Edge proxies (Envoy, Cloudflare, Nginx `ssl_early_data on;`) **must** inject the RFC 8470 `Early-Data: 1` HTTP header when forwarding 0-RTT requests. Backend services must reject non-idempotent mutations (`POST`, `DELETE`, non-idempotent `GET` state transitions) when `Early-Data: 1` is present by returning **`HTTP 425 Too Early`**, forcing the browser/SDK to transparently retry once the 1-RTT handshake completes, or enforce a cluster-wide single-use **Bloom/Redis Ticket Strike Register** bounded by strict `ticket_age_add` clock-skew windows (`+-5 s`).

---

## 3. NIST FIPS 203 Hybrid Post-Quantum TLS (`X25519MLKEM768`) & `initcwnd`

Adversaries conducting **Harvest-Now, Decrypt-Later (HNDL)** surveillance record encrypted cross-region replication and API traffic today so a future cryptographically relevant quantum computer running Shor's algorithm can solve the Elliptic Curve Discrete Logarithm Problem on `X25519` in polynomial time.

To neutralize HNDL without trusting a single new mathematical assumption, Chrome, Cloudflare, AWS KMS, Go `crypto/tls` (1.24+), and BoringSSL/OpenSSL 3.5+ deploy **Hybrid Key Exchange (`X25519MLKEM768`, Group `0x11EC`)**, concatenating classical Curve25519 with NIST FIPS 203 **ML-KEM-768** (Module-Lattice Key-Encapsulation Mechanism based on Module-LWE):

$$\text{SharedSecret}_{\text{hybrid}} = \text{ML-KEM-768.Decaps}(\text{sk}_{\text{KEM}}, ct_{\text{KEM}}) \;\parallel\; \text{X25519}(\text{sk}_{\text{EC}}, \text{pk}_{\text{EC}})$$

Security holds as long as *either* `X25519` *or* `ML-KEM-768` remains unbroken. However, lattice keys alter TCP packet geometry dramatically:

| Handshake Primitive | Client `key_share` / Sig | Server `key_share` / Cert Chain | Fits in `initcwnd = 10` (`14,480 B`)? |
| :--- | :--- | :--- | :--- |
| **Classical `X25519` + ECDSA Chain** | `32 B` (`ClientHello ~320 B`, 1 pkt) | `32 B` + `~3.2 KiB` certs (`~3.6 KiB`, 3 pkts) | **Yes** (`1.0 RTT` handshake). |
| **Hybrid `X25519MLKEM768` + ECDSA Chain** | **`1,216 B`** (`1184 B` KEM + `32 B` EC; 1–2 pkts) | **`1,120 B`** (`1088 B` ct + `32 B` EC) + `~3.2 KiB` certs (`~4.6 KiB`, 4 pkts) | **Yes** (`1.0 RTT`; zero extra RTT on healthy MTU!). |
| **Full PQC (`X25519MLKEM768` + 3x `ML-DSA-65` Certs)** | `1,216 B` (`ClientHello ~1.5 KiB`) | `1,120 B` + **`~15.8 KiB` PQ certs** (`3309 B` sig + `1952 B` pk $\times 3$) = **`~17.3 KiB`** (`12+` pkts) | **NO!** Exceeds `initcwnd=10`, stalling for an **extra 1.0 RTT** awaiting TCP ACK! |

This packet-math asymmetry explains why industry deployed **Hybrid PQ Key Exchange (`X25519MLKEM768`) immediately** (protecting confidentiality against HNDL today at near-zero latency cost—authentication cannot be broken *retroactively* once a session finishes), while pairing PQ authentication (**FIPS 204 `ML-DSA`**) with **RFC 8879 Brotli Certificate Compression**, **Merkle Tree Certificates (MTC)**, and `ip route change default ... initcwnd 20`.

---

## 4. Zero-Trust Workload Identity: mTLS with SPIFFE / SPIRE

Inside Kubernetes and multi-cloud VPCs, IP-based firewall rules fail under pod churn and CNI NAT, while static API keys leak via environment dumps. **SPIFFE** (*Secure Production Identity Framework for Everyone*) binds cryptographic identity directly to attested workload attributes via short-lived (`1h` TTL) **X.509-SVIDs** carrying a `URI` Subject Alternative Name: `spiffe://prod.corp.internal/ns/checkout/sa/payment-Authorizer`.

<doc-tabs>
<doc-tab title="Go Zero-Trust SPIFFE mTLS Verifier">

Standard TLS verifies DNS hostnames (`ServerName`), which breaks for pod-to-pod RPCs. In SPIFFE mTLS, disable hostname matching only inside a custom `VerifyPeerCertificate` callback that validates the trust bundle *and* enforces an explicit SPIFFE ID allowlist:

```go
func NewSpiffeMTLSConfig(getSVID func() (*tls.Certificate, *x509.CertPool), allowedURI string) *tls.Config {
	return &tls.Config{
		MinVersion: tls.VersionTLS13,
		CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.X25519},
		GetClientCertificate: func(*tls.CertificateRequestInfo) (*tls.Certificate, error) {
			cert, _ := getSVID() // Hot-reloaded in memory via SPIRE Workload API Unix socket
			return cert, nil
		},
		InsecureSkipVerify: true, // Hostname check replaced by strict X.509 chain + URI SAN check below
		VerifyPeerCertificate: func(rawCerts [][]byte, _ [][]*x509.Certificate) error {
			_, pool := getSVID()
			leaf, err := x509.ParseCertificate(rawCerts[0])
			if err != nil { return err }
			intermediates := x509.NewCertPool()
			for _, raw := range rawCerts[1:] {
				if ic, err := x509.ParseCertificate(raw); err == nil { intermediates.AddCert(ic) }
			}
			if _, err := leaf.Verify(x509.VerifyOptions{Roots: pool, Intermediates: intermediates}); err != nil {
				return err
			}
			for _, u := range leaf.URIs {
				if u.String() == allowedURI { return nil }
			}
			return fmt.Errorf("unauthorized SPIFFE SVID URI: %v", leaf.URIs)
		},
	}
}
```

</doc-tab>
<doc-tab title="SPIRE Node Attestation & SDS Hot-Rotation">

1. **Node & Workload Attestation**: Local `spire-agent` proves node identity to `spire-server` (AWS Nitro IID / TPM 2.0 / GCP vTPM), then inspects the caller's Unix peer PID (`SO_PEERCRED`) against `kubelet` cgroup UIDs and binary SHA-256 digests before issuing an X.509-SVID.
2. **Zero-Restart Rotation**: Private keys never touch disk; Envoy (`envoy.extensions.transport_sockets.tls.v3.Secret` via SDS gRPC stream) and Go `go-spiffe/v2` stream rotated SVIDs every `30 minutes` (`50%` of `1h` TTL), shrinking blast radius of memory disclosure to minutes with zero connection drops.

</doc-tab>
</doc-tabs>

---

## 5. Interactive Client-Server Time-Space Handshake Ladder & Record Dissector

Select a handshake profile below to watch animated TCP/TLS packet flights traverse the vertical Client-Server RTT time-space ladder, compare wire byte budgets against `initcwnd = 10` (`14,480 B`), and click any flight row to dissect its raw TLS wire record hex header:

```html preview title="Vertical Client-Server Time-Space Handshake Ladder & Byte Dissector"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --bg: var(--docs-bg, #ffffff);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0ea5e9);
    --surface: rgba(148, 163, 184, 0.08);
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #ef4444;
  }
  html[data-theme="dark"], html.dark { --surface: rgba(30, 41, 59, 0.55); }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto;
    background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px; line-height: 1.4;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); }
  .hdr {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface);
  }
  .modes {
    display: flex; flex-wrap: wrap; gap: 4px; padding: 6px 10px; border-bottom: 1px solid var(--border);
  }
  button {
    font-family: inherit; font-size: 11px; padding: 4px 8px;
    border: 1px solid var(--border); border-radius: 0;
    background: var(--bg); color: var(--fg); cursor: pointer;
  }
  button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; background: var(--surface); }
  .split { display: grid; grid-template-columns: 1.35fr 1fr; border-bottom: 1px solid var(--border); }
  @media (max-width: 680px) { .split { grid-template-columns: 1fr; } }
  canvas { display: block; width: 100%; height: 255px; border-right: 1px solid var(--border); background: var(--bg); }
  .flights { display: flex; flex-direction: column; }
  .fl-item {
    padding: 7px 9px; border-bottom: 1px solid var(--border); cursor: pointer; font-size: 11px;
  }
  .fl-item:hover, .fl-item.sel { background: var(--surface); border-left: 3px solid var(--accent); }
  .fl-top { display: flex; justify-content: space-between; font-weight: 700; color: var(--head); }
  .fl-sub { color: var(--muted); font-size: 10.5px; margin-top: 2px; }
  .hexbox { padding: 8px 10px; background: var(--surface); font-size: 11px; }
  .hex-ruler { color: var(--muted); font-size: 10px; margin-bottom: 3px; }
  .hex-bytes { color: var(--accent); font-weight: 700; word-break: break-all; }
</style>
</head>
<body>
<div class="frame">
  <div class="hdr">
    <strong style="color:var(--head)">RFC 8446 / FIPS 203 :: TIME-SPACE HANDSHAKE LADDER &amp; RECORD DISSECTOR</strong>
    <span id="ttfbBadge" style="font-weight:700;color:var(--accent)">FIRST APP BYTE: 2.0 RTT (TCP+TLS)</span>
  </div>
  <div class="modes" id="modeBtns">
    <button type="button" data-m="tls13" class="active">TLS 1.3 (X25519 · 1-RTT)</button>
    <button type="button" data-m="pqc_hyb">HYBRID PQC (X25519MLKEM768 · ECDSA)</button>
    <button type="button" data-m="pqc_full">FULL PQC (ML-KEM + 3x ML-DSA · CWND STALL)</button>
    <button type="button" data-m="tls12">LEGACY TLS 1.2 (2-RTT)</button>
  </div>
  <div class="split">
    <canvas id="ladder" width="520" height="255"></canvas>
    <div class="flights" id="flightList"></div>
  </div>
  <div class="hexbox">
    <div class="hex-ruler">OFFSET  00 01 02 03 04 05 06 07 08 09 0A 0B  |  WIRESHARK TLS RECORD DISSECTION</div>
    <div class="hex-bytes" id="hexDump">--</div>
    <div id="hexDesc" style="margin-top:3px;color:var(--fg)">Click any packet flight on the right to inspect its wire header &amp; TCP segment count.</div>
  </div>
</div>
<script>
(function() {
  var PROFILES = {
    tls13: {
      ttfb: '2.0 RTT TOTAL (1 TCP + 1 TLS) · 120ms @ 60ms RTT',
      flights: [
        { dir: 1, t0: 0.0, t1: 0.5, label: '1. TCP SYN -> :443', bytes: '74 B (1 seg)', enc: false,
          hex: '45 00 00 3c .. 01 bb .. 02 [SYN, MSS=1460, WSCALE=8, SACK_PERM]',
          desc: 'TCP 3-way handshake opens socket; server allocates request_sock.' },
        { dir: -1, t0: 0.5, t1: 1.0, label: '2. TCP SYN+ACK', bytes: '74 B (1 seg)', enc: false,
          hex: '45 00 00 3c .. 12 [SYN, ACK, MSS=1460, WSCALE=8]',
          desc: 'Client reaches ESTABLISHED at 1.0 RTT and immediately pipelines ClientHello.' },
        { dir: 1, t0: 1.0, t1: 1.5, label: '3. ClientHello + X25519 key_share', bytes: '318 B (1 seg)', enc: false,
          hex: '16 03 01 01 39 | 01 00 01 35 03 03 .. ext:00 33 [group=0x001d X25519, len=32B]',
          desc: 'Cleartext Handshake (0x16): sends 32B ephemeral Curve25519 pubkey speculatively.' },
        { dir: -1, t0: 1.5, t1: 2.0, label: '4. ServerHello + {Cert, Verify, Fin}', bytes: '3,640 B (3 segs)', enc: true,
          hex: '16 03 03 00 7a [SH] || 17 03 03 0d 80 [AEAD: EncryptedExt + ECDSA Cert + Fin]',
          desc: 'HandshakeSecret derived! Certs travel inside 0x17 AEAD records; fits easily in initcwnd=10.' },
        { dir: 1, t0: 2.0, t1: 2.5, label: '5. {Client Finished} + HTTP GET', bytes: '410 B (1 seg)', enc: true,
          hex: '17 03 03 00 35 [AEAD: Finished] || 17 03 03 01 50 [AEAD: HTTP/2 HEADERS]',
          desc: 'Application Traffic Secret active at exactly 2.0 RTT from initial SYN!' }
      ]
    },
    pqc_hyb: {
      ttfb: '2.0 RTT TOTAL (1 TCP + 1 TLS) · ZERO EXTRA RTT!',
      flights: [
        { dir: 1, t0: 0.0, t1: 0.5, label: '1. TCP SYN -> :443', bytes: '74 B (1 seg)', enc: false,
          hex: '45 00 00 3c .. 02 [SYN, MSS=1460, TSval]',
          desc: 'Standard TCP connection open.' },
        { dir: -1, t0: 0.5, t1: 1.0, label: '2. TCP SYN+ACK', bytes: '74 B (1 seg)', enc: false,
          hex: '45 00 00 3c .. 12 [SYN, ACK]',
          desc: '1.0 RTT elapsed.' },
        { dir: 1, t0: 1.0, t1: 1.5, label: '3. ClientHello + X25519MLKEM768', bytes: '1,542 B (2 segs)', enc: false,
          hex: '16 03 01 05 f9 .. ext:00 33 [group=0x11ec X25519MLKEM768, pk=1216B (1184+32)]',
          desc: 'FIPS 203 ML-KEM-768 encapsulation key (1184B) + X25519 (32B) spans 2 TCP segments.' },
        { dir: -1, t0: 1.5, t1: 2.0, label: '4. ServerHello(KEM ct) + {ECDSA Certs}', bytes: '4,780 B (4 segs)', enc: true,
          hex: '16 03 03 04 98 [SH ct=1120B] || 17 03 03 0d c0 [AEAD: ECDSA Chain + Fin]',
          desc: '4,780B << 14,480B (initcwnd=10): neutralizes HNDL quantum harvest with ZERO extra RTT!' },
        { dir: 1, t0: 2.0, t1: 2.5, label: '5. {Finished} + PQ-Protected Stream', bytes: '420 B (1 seg)', enc: true,
          hex: '17 03 03 01 98 [AEAD Key = HKDF(ML-KEM_ss || X25519_ss)]',
          desc: 'Quantum-safe confidentiality live in production (Chrome / Go 1.24+ / Cloudflare).' }
      ]
    },
    pqc_full: {
      ttfb: '3.0 RTT TOTAL (+1 RTT CWND OVERFLOW STALL!)',
      flights: [
        { dir: 1, t0: 0.0, t1: 0.5, label: '1. TCP SYN + SYN/ACK (1.0 RTT)', bytes: '148 B', enc: false,
          hex: '02 [SYN] -> 12 [SYN, ACK] (server initcwnd = 10 * 1448B = 14,480B)',
          desc: 'Server TCP congestion window starts at 10 MSS (14,480 bytes).' },
        { dir: 1, t0: 0.7, t1: 1.2, label: '2. ClientHello (X25519MLKEM768)', bytes: '1,560 B (2 segs)', enc: false,
          hex: '16 03 01 06 10 .. ext:00 33 [group=0x11ec, sig_algs=ML-DSA-65 (0x0905)]',
          desc: 'Client advertises ML-KEM-768 key exchange and FIPS 204 ML-DSA-65 cert verification.' },
        { dir: -1, t0: 1.2, t1: 1.7, label: '3a. ServerHello + {ML-DSA Certs Pt 1}', bytes: '14,480 B (10 segs - CAP!)', enc: true,
          hex: '17 03 03 43 90 [AEAD: 3x ML-DSA-65 Certs = 17,320B -> BLOCKED AT 14,480B!]',
          desc: 'CWND EXHAUSTED! Server holds remaining 2,840B of CertVerify/Finished in sk_write_queue!' },
        { dir: 1, t0: 1.7, t1: 2.2, label: '3b. Forced Client TCP ACK (Wasted RTT)', bytes: '66 B (bare ACK)', enc: false,
          hex: '45 00 00 34 .. 10 [ACK=14481] -> Opens server cwnd from 10 to 20',
          desc: 'Client TLS parser cannot finish until trailing 2,840B arrive; emits bare TCP ACK.' },
        { dir: -1, t0: 2.2, t1: 2.7, label: '4. {ML-DSA CertVerify + Fin Pt 2}', bytes: '2,840 B (2 segs)', enc: true,
          hex: '17 03 03 0b 18 [AEAD: ML-DSA-65 CertVerify (3309B sig tail) + Finished]',
          desc: 'Fix: RFC 8879 Brotli cert compression, Merkle Tree Certs, or initcwnd >= 20!' }
      ]
    },
    tls12: {
      ttfb: '3.0 RTT TOTAL (1 TCP + 2 TLS) · CLEARTEXT CERTS',
      flights: [
        { dir: 1, t0: 0.0, t1: 0.5, label: '1. TCP SYN / SYN+ACK (1.0 RTT)', bytes: '148 B', enc: false,
          hex: 'TCP 3-Way Handshake completes at 1.0 RTT.',
          desc: 'No key_share extension existed in TLS 1.2 ClientHello.' },
        { dir: 1, t0: 0.65, t1: 1.15, label: '2. TLS 1.2 ClientHello (No KeyShare)', bytes: '240 B (1 seg)', enc: false,
          hex: '16 03 01 00 eb | 01 00 00 e7 03 03 [CipherSuites only, 0 key material]',
          desc: 'Wastes first TLS flight negotiating cipher suite without sending DH share.' },
        { dir: -1, t0: 1.15, t1: 1.65, label: '3. SH + Cleartext Cert + ServerKeyExch', bytes: '3,820 B (3 segs)', enc: false,
          hex: '16 03 03 0e e0 [CLEARTEXT X.509 Chain! Passive DPI reads SANs & Org]',
          desc: 'Server X.509 certificates sent in plaintext (0x16) before encryption starts.' },
        { dir: 1, t0: 1.65, t1: 2.15, label: '4. ClientKeyExch + ChangeCipherSpec + Fin', bytes: '158 B (1 seg)', enc: false,
          hex: '16 03 03 00 46 [CKE] || 14 03 03 00 01 01 [CCS] || 16 03 03 00 28 [Fin]',
          desc: 'Client cannot pipeline HTTP GET yet—must wait for Server Finished!' },
        { dir: -1, t0: 2.15, t1: 2.65, label: '5. Server CCS + Finished -> Ready @ 3 RTT', bytes: '96 B (1 seg)', enc: true,
          hex: '14 03 03 00 01 01 [CCS] || 16 03 03 00 28 [Encrypted Handshake Finished]',
          desc: 'Costs +1 full RTT over TLS 1.3 on every cold connection.' }
      ]
    }
  };

  var curMode = 'tls13', selIdx = 2, anim = 0;
  var canvas = document.getElementById('ladder');
  var ctx = canvas.getContext('2d');
  function css(n, fb) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; }

  function renderList() {
    var prof = PROFILES[curMode];
    var badge = document.getElementById('ttfbBadge');
    badge.textContent = prof.ttfb;
    badge.style.color = curMode === 'pqc_full' || curMode === 'tls12' ? 'var(--err)' : 'var(--ok)';

    var box = document.getElementById('flightList');
    box.innerHTML = '';
    prof.flights.forEach(function(f, idx) {
      var d = document.createElement('div');
      d.className = 'fl-item' + (idx === selIdx ? ' sel' : '');
      d.innerHTML = '<div class="fl-top"><span>' + f.label + '</span><span>' + f.bytes + '</span></div>' +
        '<div class="fl-sub">' + (f.enc ? '[AEAD 0x17 ENCRYPTED]' : '[CLEARTEXT WIRE]') + '</div>';
      d.addEventListener('click', function() { selIdx = idx; renderList(); });
      box.appendChild(d);
    });
    var sf = prof.flights[selIdx] || prof.flights[0];
    document.getElementById('hexDump').textContent = '0000:  ' + sf.hex;
    document.getElementById('hexDesc').textContent = sf.desc;
  }

  function draw() {
    anim = (anim + 0.012) % 1;
    var w = canvas.width, h = canvas.height;
    var bg = css('--bg', '#fff'), fg = css('--fg', '#0f172a');
    var muted = css('--muted', '#64748b'), border = css('--border', '#cbd5e1'), accent = css('--accent', '#0ea5e9');

    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    var xC = 86, xS = w - 86, yTop = 28, ySpan = h - 44, maxT = 2.8;

    // Vertical client & server rails
    ctx.strokeStyle = border; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xC, yTop); ctx.lineTo(xC, yTop + ySpan);
    ctx.moveTo(xS, yTop); ctx.lineTo(xS, yTop + ySpan); ctx.stroke();

    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.fillStyle = fg;
    ctx.fillText('CLIENT', xC - 22, 17);
    ctx.fillText('SERVER', xS - 22, 17);

    // RTT horizontal ruler ticks
    ctx.font = '10px ui-monospace, monospace';
    ctx.lineWidth = 1;
    for (var r = 0; r <= 2.5; r += 0.5) {
      var ry = yTop + (r / maxT) * ySpan;
      ctx.strokeStyle = border; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(xC - 8, ry); ctx.lineTo(xS + 8, ry); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = muted;
      ctx.fillText(r.toFixed(1) + ' RTT', 14, ry + 3);
    }

    var flights = PROFILES[curMode].flights;
    flights.forEach(function(f, idx) {
      var x1 = f.dir === 1 ? xC : xS;
      var x2 = f.dir === 1 ? xS : xC;
      var y1 = yTop + (f.t0 / maxT) * ySpan;
      var y2 = yTop + (f.t1 / maxT) * ySpan;
      var isSel = idx === selIdx;
      var col = f.label.indexOf('CAP!') !== -1 || f.label.indexOf('Wasted') !== -1
        ? '#ef4444' : (f.enc ? '#10b981' : accent);

      ctx.strokeStyle = col;
      ctx.lineWidth = isSel ? 2.6 : 1.5;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      // Sliding packet dot along ladder vector
      var pProg = (anim * 2.2 - idx * 0.18 + 2) % 1;
      var px = x1 + (x2 - x1) * pProg;
      var py = y1 + (y2 - y1) * pProg;
      ctx.fillStyle = col;
      ctx.fillRect(px - 4, py - 4, 8, 8);

      ctx.fillStyle = isSel ? fg : muted;
      var mx = (x1 + x2) / 2 - 78;
      var my = (y1 + y2) / 2 - 4;
      ctx.fillText(f.bytes, mx + 52, my);
    });
    ctx.lineWidth = 1;
    requestAnimationFrame(draw);
  }

  var btns = document.getElementById('modeBtns').querySelectorAll('button');
  btns.forEach(function(b) {
    b.addEventListener('click', function() {
      btns.forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      curMode = b.getAttribute('data-m');
      selIdx = 2;
      renderList();
    });
  });
  renderList();
  requestAnimationFrame(draw);
})();
</script>
</body>
</html>
```
