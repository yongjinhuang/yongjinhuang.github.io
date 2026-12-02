# Passkeys & Public Keys: Mail Anyone an Open Padlock, Keep the Key

> [!TIP]
> **The 5-Second Mental Model**: Passwords fail because **both sides have to share the exact same secret**—if a fake website tricks you into typing it, you lose! **Public-key crypto (`Passkeys`, `SSH`, `TLS`)** splits the lock in two: you hand out **open padlocks (`Public Key`)** to anyone in the world, while the **metal key (`Private Key`)** never leaves your iPhone or Mac's security chip!

---

## 1. Why Passkeys Are 100% Immune to Phishing Sites

Imagine a scammer texts you a link to `https://paypa1-secure.com` (notice the number `1` instead of `l`!):

- **With a Password + 6-digit SMS code**: Your eyes get fooled, you type both into the fake page, and the scammer replays them on real `paypal.com` in 0.5 seconds!
- **With a Passkey (`WebAuthn`)**:
  1. Your phone's Secure Enclave looks directly at the **real browser domain** (`paypa1-secure.com`).
  2. It checks its keychain: *"Do I have a key created for `paypa1-secure.com`? **Nope!** My key belongs to `paypal.com`."*
  3. **Nothing happens.** Even if you begged your phone to hand over the private key, there is no text box and no export button!

---

## 2. Interactive Phishing Test: Password vs Passkey Challenge!

Click **1. Real `github.com` Login** vs **2. Fake `g1thub-login.com` Phishing Page** below!

```html preview title="Open Padlock vs Shared Password — Why Passkeys Beat Phishing"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
  .btn {
    padding: 7px 12px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 580px) { .grid { grid-template-columns: 1fr; } }
  .card { padding: 12px; border-radius: 11px; border: 1.5px solid var(--border); background: var(--subtle); }
  .card h4 { font-size: 12.5px; margin-bottom: 6px; }
  .wire { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; padding: 7px 9px; border-radius: 7px; background: var(--panel); border: 1px solid var(--border); margin-bottom: 7px; }
  .res { font-size: 12px; line-height: 1.45; }
</style>
</head>
<body>
<div class="box">
  <div class="btns">
    <button type="button" class="btn active" data-site="real">✅ 1. Visit Real github.com</button>
    <button type="button" class="btn" data-site="fake">🎣 2. Visit Fake g1thub-login.com (Phishing!)</button>
  </div>

  <div class="grid">
    <div class="card" id="pwCard">
      <h4>🔑 Old Password + SMS Code</h4>
      <div class="wire" id="pwWire"></div>
      <p class="res" id="pwRes"></p>
    </div>

    <div class="card" id="pkCard">
      <h4>🧬 Passkey (Touch ID / Face ID)</h4>
      <div class="wire" id="pkWire"></div>
      <p class="res" id="pkRes"></p>
    </div>
  </div>
</div>

<script>
(function() {
  function setSite(site) {
    if (site === "real") {
      document.getElementById("pwCard").style.borderColor = "var(--green)";
      document.getElementById("pwWire").textContent = 'Sent over wire: password = "correct-horse"';
      document.getElementById("pwRes").innerHTML = '✅ Logs in—though GitHub\'s server had to see your raw password to hash and check it.';

      document.getElementById("pkCard").style.borderColor = "var(--green)";
      document.getElementById("pkWire").textContent = 'Sent over wire: sign(challenge_82) [Secret NEVER sent!]';
      document.getElementById("pkRes").innerHTML = '✅ GitHub sends a random puzzle; your Mac signs it inside hardware; GitHub checks it with its <strong>Open Padlock (Public Key)</strong>!';
    } else {
      document.getElementById("pwCard").style.borderColor = "var(--rose)";
      document.getElementById("pwWire").textContent = 'Sent to thief: password = "correct-horse" + OTP 482910';
      document.getElementById("pwRes").innerHTML = '🚨 <strong>Account Hijacked!</strong> Humans suck at spotting lookalike domains—the thief now owns your real password.';

      document.getElementById("pkCard").style.borderColor = "var(--green)";
      document.getElementById("pkWire").textContent = 'Sent over wire: 0 bytes (Domain mismatch!)';
      document.getElementById("pkRes").innerHTML = '🛡️ <strong>100% Phishing-Proof!</strong> Browser tells hardware chip the origin is <code>g1thub-login.com</code>—no matching Passkey exists, so nothing can be stolen!';
    }
  }

  document.querySelectorAll("[data-site]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-site]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      setSite(b.getAttribute("data-site"));
    });
  });
  setSite("real");
})();
</script>
</body>
</html>
```

---

## 3. Notice How One Mental Model Explains Three Everyday Tools!

| Tool | What Is the Open Padlock (`Public Key`)? | Where Lives the Secret Key (`Private Key`)? |
| :--- | :--- | :--- |
| **`git push` over SSH** | Line pasted into GitHub $\to$ `Settings -> SSH Keys` (`~/.ssh/id_ed25519.pub`) | On your laptop (`~/.ssh/id_ed25519`) |
| **Passkeys (`WebAuthn`)** | Stored safely in your app's `passkeys` database table (useless to hackers if leaked!) | Inside iCloud Keychain / Touch ID Secure Enclave |
| **HTTPS (`TLS`)** | Inside the website's public SSL certificate | Locked on the web server / Cloudflare edge |

```mermaid
flowchart LR
  Server["Server (Holds Public Padlock Only)"] -->|"1. Random one-time number: 948172"| Device["Your Device (Holds Private Key in Chip)"]
  Device -->|"2. Touch ID unlocks chip -> Signs 948172"| Server
  Server -->|"3. Padlock verifies signature -> Logged In!"| Done["Zero Secrets Ever Crossed the Network!"]
```

> **One-Line Rule of Thumb**: Whenever you verify *identity* without wanting to store or transmit a stealable secret, reach for a **public padlock + private signing key** instead of a shared password.
