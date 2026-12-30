# Digital Sovereignty & Personal Cloud Architecture

## Why Personal Infrastructure Is an Engineering Discipline, Not a Hobby

Modern software engineers routinely architect resilient, multi-region cloud platforms at work while surrendering their own family photos, medical histories, tax archives, private Git repositories, password vaults, and AI chat logs to eight disconnected SaaS landlords. The hidden tax is not merely financial—$150 to $400 per month in compounding subscription creep (`订阅通胀`)—it is architectural fragility: unilateral pricing hikes, opaque terms-of-service training clauses on personal data, arbitrary account lockouts triggered by automated fraud classifiers, and zero portability when a vendor sunsets a product.

Reclaiming **digital sovereignty (`数字主权`)** does not mean stuffing a screaming 1U datacenter blade into a bedroom closet or maintaining a brittle six-node Kubernetes cluster on weekends. A production-grade personal cloud is governed by the same first-principles constraints as any high-availability edge system, inverted for domestic reality: **sub-45 W steady-state power draw**, **sub-30 dBA living-room acoustics**, **zero inbound open firewall ports**, **mathematically verified data integrity against silent bit rot**, and **near-zero cognitive maintenance overhead** so essential household services stay up while you sleep, travel, or change jobs.

<doc-cards cols="2">
<doc-card icon="bolt" title="Sub-45 W / <30 dBA Silicon">

Every continuous Watt burns `26.28 kWh` over 3 years (`$4.20` US / `¥17.08` CN). Pair low-idle x86/ECC storage with an Apple Silicon Unified Memory companion rather than 150 W rack relics.

</doc-card>
<doc-card icon="shield" title="ZFS Merkle & 3-2-1-1-0">

RAID protects availability, never data. Defend against bit rot, ransomware, and fire with ECC RAM, OpenZFS `BLAKE3` checksums, read-only snapshots, and append-only off-site encryption.

</doc-card>
<doc-card icon="globe" title="Zero-Port-Forward Mesh">

Eliminate public attack surface and bypass ISP `CGNAT` with Tailscale/WireGuard NAT hole-punching, Split-Horizon DNS, and automated Let's Encrypt `DNS-01` wildcard TLS.

</doc-card>
<doc-card icon="cpu" title="Boring Ops & Hybrid AI">

Avoid the 6-month Kubernetes rot curve with Git-versioned Docker Compose, dead-man's-switch alerting, and local-first AI inference backed by strict frontier API privacy boundaries.

</doc-card>
</doc-cards>

---

## 1. The SaaS Tax & The Case for Physical Control

Before sizing silicon or storage pools, treat a personal cloud as an explicit capital-allocation and risk-reduction problem. For a typical two-adult engineering household, recurring cloud subscriptions quietly accumulate across six categories:

| Subscription Category | Typical Commercial Stack | Monthly Cost (USD) | 36-Month Spend | Sovereignty & Lock-In Failure Mode | Self-Hosted Replacement |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Photos & Family Cloud** | iCloud+ 6 TB / Google One 5 TB | `$25–$30` | `$900–$1,080` | Algorithmic account bans; proprietary album/Live-Photo metadata lock-in | `Immich` + `Syncthing` / `Samba` on ZFS |
| **Password & Identity Vault** | 1Password Family / Dashlane | `$5–$8` | `$180–$288` | Mandatory cloud custody of encrypted vault blob; forced tier migrations | `Vaultwarden` (Rust Bitwarden API) |
| **Personal & Coding AI** | 2× ChatGPT Plus / Claude Pro + API privacy tier | `$40–$200` | `$1,440–$7,200` | Sensitive health, legal, and proprietary code sent to third-party logs | Local `MLX`/`llama.cpp` + `Open WebUI` + `LiteLLM` hybrid routing |
| **Documents & Knowledge** | Notion Plus + Readwise + OCR SaaS | `$20–$35` | `$720–$1,260` | Unencrypted server-side indexing of tax returns, passports, and medical PDFs | `Paperless-ngx` + `Obsidian` (`LiveSync`/Git) |
| **Media & Smart Home** | Nest Aware / Ring Cloud + Plex/Streaming | `$25–$45` | `$900–$1,620` | Indoor camera clips stored on vendor clouds; per-camera fee inflation | `Home Assistant` + `Frigate NVR` + `Jellyfin` |
| **Dev & Lab Infrastructure** | Managed Postgres, Staging VPS, CI Runners | `$35–$70` | `$1,260–$2,520` | Cloud egress fees (`$0.09/GB`), idle compute burn, cold-start friction | `Proxmox VE` + `Forgejo` + local container registry |
| **Household Total** | **Fragmented 6-Vendor Stack** | **`$150–$388/mo`** | **`$5,400–$13,968`** | **Zero physical custody; perpetual rent** | **Unified 4-Layer Personal Cloud** |

> [!IMPORTANT] Realistic Scope for Local AI Replacement
> Self-hosting local LLMs does **not** eliminate frontier cloud APIs for top-1% deep reasoning or massive-context architectural synthesis. Instead, a **hybrid privacy router** (`LiteLLM` / `Open WebUI`) keeps 80–90% of sensitive daily inference—OCR extraction on tax/medical records, private codebase autocomplete, family Q&A, semantic photo/document embeddings, and voice transcription (`Whisper`)—strictly inside your LAN at `$0` marginal token cost, while retaining a lean `$20–$40/mo` pay-as-you-go API budget exclusively for frontier models with zero-data-retention endpoints.

---

## 2. Hardware TCO, Idle Wattage & Acoustic Math

The single most common rookie mistake in homelab engineering is buying decommissioned enterprise rack servers (e.g., Dell PowerEdge R730 or HPE ProLiant DL380) because they look cheap on eBay (`$250–$400`). In a domestic environment, **idle wattage (`空载功耗`)** and **acoustic floor (`声学底噪`)** dominate 3-year Total Cost of Ownership far more than upfront purchase price.

### 2.1 Continuous Power & 3-Year TCO Equations

A server running 24/7 operates for $H_{\text{yr}} = 24 \times 365 = 8,760\text{ hours/year}$, or $H_{3\text{yr}} = 26,280\text{ hours}$ over a standard 3-year hardware amortization horizon. Therefore, **every single continuous watt costs `8.76 kWh/yr` (`26.28 kWh` over 3 years)**.

Let $P_{\text{avg}}$ be the weighted average wall power in Watts (measured via a smart plug after PSU conversion loss, typically $0.85 \cdot P_{\text{idle}} + 0.15 \cdot P_{\text{load}}$ for a personal cloud that spends >85% of the day idle), and $R_{\text{kWh}}$ be your marginal residential electricity tariff:

$$E_{3\text{yr}} = \frac{P_{\text{avg}} \cdot 26{,}280}{1000} \cdot R_{\text{kWh}} = 26.28 \cdot P_{\text{avg}} \cdot R_{\text{kWh}}$$

Evaluating the unit cost of `1 W` continuous for 3 years across real residential grids:
- **US National Average (`$0.16/kWh`)**: `$4.20` per continuous Watt (`$1.40/W/yr`).
- **California PG&E / Western Europe (`$0.38/kWh`)**: `$9.99` per continuous Watt (`$3.33/W/yr`).
- **China Residential Tier 2 (`阶梯电价`, `¥0.65/kWh`)**: `¥17.08` per continuous Watt (`¥5.69/W/yr`; Tier 1 `¥0.55/kWh` = `¥14.45`, Tier 3 `¥0.88/kWh` = `¥23.13`).

Full 3-year net TCO and SaaS payback horizon are then:

$$\text{TCO}_{3\text{yr}} = C_{\text{compute}} + C_{\text{storage}} + E_{3\text{yr}} + C_{\text{offsite\_3yr}} - V_{\text{salvage}}$$

$$T_{\text{payback (months)}} = \frac{C_{\text{compute}} + C_{\text{storage}}}{M_{\text{saas\_saved}} - \left(\frac{E_{3\text{yr}} + C_{\text{offsite\_3yr}}}{36}\right)}$$

Notice the brutal asymmetry exposed by this equation: a `$300` used dual-Xeon rack server idling at `150 W` consumes `3,942 kWh` over 3 years—burning **`$631`** at US average rates, **`$1,498`** in California/Germany, or **`¥2,562`** in China—and dumps `512 BTU/hr` of continuous heat into your living space, forcing summer air conditioning to pay a secondary cooling penalty of `+25–35%`. By contrast, a `$200` Intel N100 Mini PC idling at `10 W` costs just **`$42` (`¥171`)** in electricity over the entire 3-year window.

### 2.2 Acoustic Physics & The 30 dBA Living-Room Ceiling

Sound pressure levels in A-weighted decibels (`dBA`) combine **logarithmically**, not linearly:

$$L_{\text{total}} = 10 \log_{10} \left( \sum_{i=1}^{n} 10^{L_i / 10} \right)$$

Two physical corollaries dictate hardware selection for an apartment or home office:
1. **Loudest-Source Dominance**: Combining a whisper-quiet `22 dBA` Mini PC with a `48 dBA` 1U rack server yields $10 \log_{10}(10^{2.2} + 10^{4.8}) = 48.01\text{ dBA}$. One screaming 40 mm fan ruins the entire rack.
2. **Double-Device Penalty**: Two identical `28 dBA` enclosures add $+3.01\text{ dBA}$ (`31.0 dBA`), crossing the `30 dBA` perceptual threshold of a quiet bedroom at night.
3. **Mechanical Vibration & Fan Geometry**: Fan airflow scales linearly with RPM while aerodynamic noise scales roughly with $\text{RPM}^5$ ($L \propto 50 \log_{10}(\text{RPM})$). Large `120–140 mm` PWM fans (e.g., Noctua `NF-A12x25` at `650–850 RPM`) move equal CFM to a `40 mm` 1U blower at `9,000 RPM` while remaining below `22 dBA`. For bulk 3.5" spinning disks, choose **helium-filled enterprise CMR drives** (Seagate Exos, WD Ultrastar/Red Pro `>=14 TB`) mounted on silicone grommets; lower internal aerodynamic drag cuts idle power from `~7 W` to `~4.5 W` per drive and drops acoustic resonance, though actuator seek clicks (`~32–36 dBA`) still dictate placing a multi-bay NAS inside a ventilated closet rather than beside a desk monitor.

### 2.3 Unified-Memory Bandwidth Math for Local AI (`Apple Silicon` vs `Discrete GPU`)

Autoregressive LLM token generation (`decode` phase at `batch_size = 1`) is overwhelmingly **memory-bandwidth bound**, not FLOPS bound: every single generated token must stream the entire active model weight matrix plus the KV cache from DRAM into compute registers.

$$\text{Throughput}_{\text{decode}}\;(\text{tok/s}) \approx \eta \cdot \frac{\text{BW}_{\text{mem}}\;(\text{GB/s})}{S_{\text{active\_weights}}\;(\text{GB}) + S_{\text{KV}}\;(\text{GB})}$$

where $\eta \in [0.70, 0.82]$ captures sustained memory-controller utilization in `MLX` or `llama.cpp` Metal/CUDA kernels:

- **Apple Mac Mini M4 (24–32 GB, `120 GB/s`)**: Runs a `14B Q4_K_M` model (`~9.0 GB`) at `~10 tok/s` while pulling `<35 W` from the wall and idling at `5–6 W` (`<15 dBA`).
- **Apple Mac Mini M4 Pro (48–64 GB, `273 GB/s`)**: Runs a dense `32B Q4_K_M` coding model (`~19.8 GB`) at `~10.3 tok/s`, a `14B Q4_K_M` model at `~22.5 tok/s`, and sparse Mixture-of-Experts models like `30B-A3B` (`~2.2 GB` active weights per token) at **`>80 tok/s`**—all inside a `12.7 cm × 12.7 cm` silent aluminum brick drawing `6–8 W` idle and `45–75 W` under sustained inference.
- **Used NVIDIA RTX 3090 (24 GB VRAM, `936 GB/s`)**: Delivers `~3.4x` faster prompt prefill and decode for models that fit strictly inside `24 GB` VRAM (`35+ tok/s` on 32B Q4), **but** forces an x86 host idling at `55–85 W` and peaking at `420 W` under load, with dual/triple-fan acoustics (`38–46 dBA`) and hard OOM cliffs above `24 GB` unless you buy a second GPU (`$1,600+` and `750 W` peak).

### 2.4 Comprehensive Hardware Archetype & 3-Year TCO Matrix

All 3-year power figures below use $E_{3\text{yr}} = 26.28 \cdot P_{\text{avg}} \cdot R_{\text{kWh}}$ at US `$0.16/kWh` (`CA $0.38/kWh` noted in callouts) and China `¥0.65/kWh`.

| Hardware Archetype | Representative Spec | Upfront CapEx (USD) | Idle / Avg Wall Power | 3-Yr Power (USD @ `$0.16`) | 3-Yr Power (RMB @ `¥0.65`) | Acoustic Floor | ECC / iGPU / AI BW | Architectural Sweet Spot & Hidden Trap |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Intel N100 / N305 Mini PC** | 4C/8C Gracemont, 16–32 GB DDR5, 1–2 TB NVMe, Dual 2.5GbE | `$160–$320` | `6–10 W` / `10 W` | `$42` | `¥171` | `18–24 dBA` | No ECC / Quick Sync AV1 / `~30 GB/s` | **Best Tier-0 compute node** (Proxmox, Docker, Jellyfin 4K transcode). **Trap**: Only `9` PCIe 3.0 lanes total—NVMe + dual NICs + M.2-to-SATA bottleneck fast. |
| **AMD Ryzen Mini PC** | Ryzen 7 7840HS / 8845HS (8C/16T), 64 GB DDR5, 2× NVMe | `$520–$700` | `10–15 W` / `18 W` | `$76` | `¥307` | `22–30 dBA` | No ECC / RDNA3 VCN4 / `~80 GB/s` | **Best multi-VM Proxmox workhorse** (CI runners, Immich ML, databases). **Trap**: Tiny blower fans spike to `38 dBA` unless cTDP is capped at `25–35 W`. |
| **Apple Mac Mini M4 / M4 Pro** | M4 24 GB (`120 GB/s`) or M4 Pro 64 GB (`273 GB/s`) | `$799–$1,999` | `5–8 W` / `10 W` | `$42` | `¥171` | `12–18 dBA` | No ECC / Apple Media Engine / **`120–273 GB/s`** | **Unbeatable silent local AI node** (`MLX-LM`/`llama.cpp` + Whisper). **Trap**: Poor PCIe/SATA expandability—pair with a dedicated ZFS NAS over 10GbE/2.5GbE. |
| **DIY ECC ZFS NAS** | Intel i3-12100 or Xeon E on W680 / Ryzen PRO + 64 GB ECC + 4× 16 TB Exos | `$1,450–$1,900` *(incl. disks)* | `32–42 W` / `45 W` | `$189` | `¥769` | `26–33 dBA` | **True ECC** / Quick Sync (Intel) / `~60 GB/s` | **Gold-standard sovereign storage** (Proxmox/TrueNAS ZFS). **Trap**: Legacy LSI 9207/9300 SAS HBAs block PCIe ASPM beyond `PC3`, adding `+15 W` idle! |
| **Turnkey NAS (Synology / UGREEN)** | Synology DS923+ (ECC, no iGPU) or UGREEN DXP4800 Plus (Intel 8505, 10GbE) + 4× 16 TB | `$1,500–$1,800` *(incl. disks)* | `28–35 W` / `35 W` | `$147` | `¥598` | `24–30 dBA` | DS923+: ECC, no iGPU; UGREEN: iGPU, no ECC | **Highest WAF turnkey option**. Synology DSM wins on polish but lacks iGPU & pushes vendor drives; UGREEN allows flashing TrueNAS/Proxmox natively. |
| **Used 1U/2U Enterprise Rack** | Dell R730 Dual Xeon E5-2680v4, 128 GB RDIMM, HBA | `$350` + disks | `120–160 W` / `150 W` | **`$631`** *(`$1,498` CA)* | **`¥2,562`** | **`48–60 dBA`** | True ECC / No iGPU / `~110 GB/s` | **Anti-pattern for home apartments**. 3-yr power + cooling cost dwarfs CapEx; fails WAF immediately. Justified only in an isolated garage/basement. |
| **Cloud VPS + Object Storage** | Hetzner EX44 (i5-13500, 64 GB, 2× NVMe) + 10 TB Storage Box | `$0` CapEx (`$72/mo`) | `0 W` local | `$2,592` *(3-yr rent)* | `¥18,660` *(3-yr rent)* | `0 dBA` | ECC optional / No local LAN speed | **Zero local sovereignty; weak for 10+ TB media/AI**. Ideal instead as a **`$4–$6/mo` edge VPS** (public ingress / DERP relay / off-site monitoring). |

> [!TIP] The Optimal 2-Box Flagship Blueprint (`~55 W` Combined, `<28 dBA`)
> Rather than forcing one noisy workstation to do storage, virtualization, and AI simultaneously, split responsibilities cleanly across **two ultra-efficient boxes** (or one DIY ECC Proxmox+ZFS box plus an optional AI companion):
> 1. **Core Sovereign Server (`DIY W680/i3-12100 ECC + 4×16 TB ZFS` or `N100 Mini PC + 4-Bay NAS`)**: Runs Proxmox VE, ZFS mirrored/RAIDZ2 pool, Docker Compose services, Tailscale subnet router, and Split DNS (`35–45 W`).
> 2. **Dedicated AI Companion (`Apple Mac Mini M4 Pro 48–64 GB`)**: Sleeps at `6 W` when idle, wakes instantaneously over LAN to serve OpenAI-compatible local inference (`MLX`/`llama.cpp`), `Whisper` STT, and `Immich` remote ML offload—zero fan whine, zero discrete GPU power waste.

---

## 3. Reference 4-Layer Home Lab Topology

A durable personal cloud separates concerns into four strict architectural layers. Coupling storage directly to container orchestration or exposing application ports straight to the public internet collapses blast-radius boundaries and turns routine upgrades into weekend outages.

```html preview title="Reference 4-Layer Home Lab Topology"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reference 4-Layer Home Lab Topology</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 4480ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1032px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 1032px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>Reference 4-Layer Home Lab Topology</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1032 2108" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Reference 4-Layer Home Lab Topology</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 3. Reference 4-Layer Home Lab Topology illustrating relationships across Remote Clients (iPhone / MacBook / Family Devices), ISP Residential WAN (Dynamic IP / RFC 6598 CGNAT - ZERO Inbound Ports)</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="356" y="424" width="264" height="488" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="368" y="428" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="437" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 3: ZERO-PORT-FO…</text>
        <rect class="dd-zone" x="72" y="1004" width="832" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="1008" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="1017" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 4: SELF-HOSTED…</text>
        <path class="dd-line-muted" d="M 204,144 V 172 Q 204,180 212,180 H 480 Q 488,180 488,188 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,348 V 380 Q 492,384 488,384 H 488 Q 484,384 484,388 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-link" d="M 480,144 V 188 Q 480,196 488,196 H 916 Q 924,196 924,204 V 736 Q 924,744 916,744 H 531 Q 523,744 523,752 V 828" fill="none" stroke="#2e5aa8" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 496,520 V 556 H 500 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 476,708 V 752 Q 476,760 468,760 H 461 Q 453,760 453,768 V 828" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 435,896 V 924 Q 435,932 427,932 H 216 Q 208,932 208,940 V 1032" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 488,896 V 1032" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 541,896 V 956 Q 541,964 549,964 H 764 Q 772,964 772,972 V 1032" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 200,1100 V 1128 Q 200,1136 208,1136 H 425 Q 433,1136 433,1144 V 1252" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1100 V 1252" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 776,1100 V 1160 Q 776,1168 784,1168 H 932 Q 940,1168 940,1176 V 1348 Q 940,1356 932,1356 H 541 Q 533,1356 533,1364 V 1440" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1320 V 1364 Q 488,1372 480,1372 H 467 Q 459,1372 459,1380 V 1440" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 764,144 V 204 Q 764,212 772,212 H 918 a 6,6 0 0,1 12,0 H 948 Q 956,212 956,220 V 1176 Q 956,1184 948,1184 H 946 a 6,6 0 0,0 -12,0 H 551 Q 543,1184 543,1192 V 1252" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1508 V 1612" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1680 V 1784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1852 V 1956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,708 V 752 Q 476,760 468,760 H 461 Q 453,760 453,768 V 828"/>
        <rect class="dd-mask" x="296" y="161" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="346" y="170" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENCRYPTED WIREG…</text>
        <rect class="dd-mask" x="492" y="412" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="421" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OUTBOUND NAT TR…</text>
        <rect class="dd-mask" x="816" y="464" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="866" y="473" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OPTIONAL PUBLIC…</text>
        <rect class="dd-mask" x="274" y="913" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="322" y="922" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS INTERNAL…</text>
        <rect class="dd-mask" x="496" y="958" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="544" y="967" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS INTERNAL…</text>
        <rect class="dd-mask" x="608" y="945" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="656" y="954" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS INTERNAL…</text>
        <rect class="dd-mask" x="268" y="1117" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="316" y="1126" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DOCKER COMPOSE…</text>
        <rect class="dd-mask" x="496" y="1170" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="1179" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DOCKER COMPOSE…</text>
        <rect class="dd-mask" x="688" y="1337" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="736" y="1346" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2.5GBE / 10GBE…</text>
        <rect class="dd-mask" x="467" y="1400" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="517" y="1409" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VIRTIO-SCSI / N…</text>
        <rect class="dd-mask" x="848" y="692" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="898" y="701" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USB HID TELEMET…</text>
        <rect class="dd-mask" x="496" y="1898" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="1907" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLIENT-SIDE AES…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Remote Clients (iPhone / MacBook / Family Devices), ISP Residential WAN">
          <rect class="dd-mask" x="96" y="76" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="96" y="76" width="216" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="104" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="120" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="204" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Remote Clients (iPhone /</text>
          <text class="dd-txt-ink" x="204" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MacBook / Family Devices)</text>
          <rect class="dd-mask" x="372" y="280" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="372" y="280" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="295" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="488" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ISP Residential WAN (Dynamic</text>
          <text class="dd-txt-ink" x="488" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IP / RFC 6598 CGNAT - ZERO…</text>
          <rect class="dd-mask" x="364" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="364" y="76" width="232" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="372" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optional $5/mo Edge VPS</text>
          <text class="dd-txt-ink" x="480" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Tailscale Exit / Public In…</text>
          <rect class="dd-mask" x="648" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="764" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pure-Sine-Wave UPS + NUT</text>
          <text class="dd-txt-ink" x="764" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Daemon (Auto-Shutdown at 25…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Tailscale / Headscale Mesh (WireGuard UDP Hole-Punchin…">
          <rect class="dd-mask" x="372" y="452" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="372" y="452" width="232" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="380" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="394" y="467" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="488" y="490" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tailscale / Headscale Mesh</text>
          <text class="dd-txt-ink" x="488" y="505" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(WireGuard UDP Hole-Punchin…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Split-Horizon DNS (AdGuard Home / Unbound, Reverse Proxy (Caddy / Traef">
          <rect class="dd-mask" x="376" y="624" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="376" y="624" width="224" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="384" y="630" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="398" y="639" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="488" y="662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Split-Horizon DNS (AdGuard</text>
          <text class="dd-txt-ink" x="488" y="677" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Home / Unbound</text>
          <text class="dd-txt-muted" x="488" y="695" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">*.home.example.com)</text>
          <rect class="dd-mask" x="376" y="828" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="828" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="834" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="843" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="488" y="866" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reverse Proxy (Caddy /</text>
          <text class="dd-txt-ink" x="488" y="881" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traefik + Automated Let&#x27;s…</text>
          <text class="dd-wm-accent" x="592" y="890" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Tier-0 Family Prod (Vaultwarden / Immich / Pap…, Tier-1 Engineering Sta">
          <rect class="dd-mask" x="88" y="1032" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="88" y="1032" width="232" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="96" y="1038" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="110" y="1047" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="204" y="1070" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier-0 Family Prod</text>
          <text class="dd-txt-ink" x="204" y="1085" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Vaultwarden / Immich / Pap…</text>
          <rect class="dd-mask" x="372" y="1032" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1032" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1038" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1047" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="1070" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier-1 Engineering Stack</text>
          <text class="dd-txt-ink" x="488" y="1085" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Forgejo / Gitea / Jellyfin…</text>
          <rect class="dd-mask" x="656" y="1032" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="1032" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="1038" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="1047" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="772" y="1070" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mac Mini M4 Pro AI Node</text>
          <text class="dd-txt-ink" x="772" y="1085" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(MLX-LM / llama.cpp + Open…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Proxmox VE 8.x Hypervisor (KVM VMs + Unprivileged LXC…">
          <rect class="dd-mask" x="372" y="1252" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="1252" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="1258" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="1267" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="1290" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Proxmox VE 8.x Hypervisor</text>
          <text class="dd-txt-ink" x="488" y="1305" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(KVM VMs + Unprivileged LXC…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: OpenZFS Pool (RAIDZ2 / Mirrored VDEVs + BLAKE3 Che…, Sanoid / Syncoid A">
          <rect class="dd-mask" x="372" y="1440" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="1440" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="1446" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="1455" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="1478" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OpenZFS Pool (RAIDZ2 /</text>
          <text class="dd-txt-ink" x="488" y="1493" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mirrored VDEVs + BLAKE3 Che…</text>
          <rect class="dd-mask" x="372" y="1612" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1612" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1618" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1627" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="1650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sanoid / Syncoid Atomic ZFS</text>
          <text class="dd-txt-ink" x="488" y="1665" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snapshots (Hourly / Daily…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Restic / Borg Encrypted Deduplicated Backup Push…">
          <rect class="dd-mask" x="380" y="1784" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="1784" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="1790" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="404" y="1799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="488" y="1822" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restic / Borg Encrypted</text>
          <text class="dd-txt-ink" x="488" y="1837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deduplicated Backup Push…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Off-Site Encrypted Backup (Backblaze B2 / Cloudflare…">
          <rect class="dd-mask" x="372" y="1956" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="372" y="1956" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="1962" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="1971" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="488" y="1994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Off-Site Encrypted Backup</text>
          <text class="dd-txt-ink" x="488" y="2009" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Backblaze B2 / Cloudflare…</text>
        </g>
        <line class="dd-rule" x1="40" y1="2056" x2="992" y2="2056" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2072" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2084" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-external" x="150" y="2084" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-optional" x="270" y="2084" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="290" y="2092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-backend" x="395" y="2084" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="2092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="510" y="2084" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="530" y="2092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

### Layer 1: Physical Silicon, Proxmox VE Hypervisor & Power Protection

Running your services directly on bare-metal Ubuntu couples host OS upgrades, storage drivers, and application runtimes into a single fragile blast radius. **Proxmox VE** (Debian-based KVM/QEMU + LXC hypervisor) adds `<1.5%` virtualization overhead while giving you instant **VM-level snapshots, clean network VLAN bridges (`vmbr0`), hardware PCIe passthrough, and Proxmox Backup Server (PBS) incremental deduplication**.

Key Layer 1 engineering invariants:
- **Boot Media Separation**: Install Proxmox VE on a dedicated mirrored pair of small enterprise/endurance SSDs (e.g., `2× 240 GB` or `500 GB` with Power-Loss Protection / `PLP`), never on the bulk data pool. Enable `flashmemory`/reduced logging if using consumer NVMe so `pve-cluster` SQLite writes (`pmxcfs`) do not chew through TBW in 18 months.
- **KVM VM vs. Unprivileged LXC**: Put your main **Docker Compose host inside a single clean Debian/Ubuntu KVM VM** (rather than inside an LXC container) to avoid AppArmor/cgroupv2/OverlayFS breakage across Proxmox kernel updates. Reserve **unprivileged LXC containers** (`unprivileged: 1`) for ultra-lightweight, single-binary infrastructure appliances (`AdGuard Home`, `Tailscale subnet router`, `NUT`, `Uptime Kuma`).
- **PCIe ASPM & CPU C-State Hygiene**: Out of the box, Linux kernels often refuse to enter deep package C-states (`PC8`/`PC10`) because a single NIC, NVMe controller, or SAS HBA lacks Active State Power Management (`ASPM`) enablement. Auditing C-states with `turbostat` and `powertop` routinely recovers `8–18 W` of wasted idle heat for free.
- **UPS + NUT (`Network UPS Tools`)**: Dirty power outages corrupt non-PLP SSD translation tables (FTL) and interrupt in-flight database writes. A `$90` USB-connected UPS (`APC` / `CyberPower` / `Eaton`) monitored by `nut-server` guarantees that when battery runtime drops below 5 minutes (or 25% charge), Proxmox cleanly flushes ZFS transaction groups (`TXG`), stops VMs, and powers off gracefully.

### Layer 2: OpenZFS Storage & The 3-2-1-1-0 Backup Invariant

Standard Linux filesystems (`ext4`, `XFS`) paired with hardware RAID cards cannot detect **silent data corruption (`静默数据损坏`)**—when a drive sector flips a bit or a SATA cable drops a nibble without reporting an I/O error, the controller dutifully hands corrupted JPEG or SQLite bytes to your application and replicates that corruption to your backups.

**OpenZFS** solves this architecturally by combining volume management and filesystem semantics into a **Copy-on-Write (CoW) Merkle tree**:
- Every data block's cryptographic hash (`fletcher4` default, or `blake3` / `sha256`) is stored in its **parent indirect pointer block**, never alongside the data block itself. On every read, ZFS recomputes the hash; if it mismatches, ZFS transparently fetches the valid replica from the mirror/parity stripe, heals the damaged sector in place, and increments `CKSUM` in `zpool status`.
- **Mandatory Pool Parameters**:
  - `ashift=12` (`4 KiB` physical sectors) for modern HDDs and most NVMe (`ashift=13` for `8 KiB` enterprise SSDs)—set permanently at vdev creation time.
  - Dataset-specific `recordsize`: **`16K`** for PostgreSQL (`Immich`, `Paperless-ngx`) matching Postgres's `8K` page clusters and reducing write amplification; **`1M`** for sequential media, photos, and backup archives.
  - `compression=lz4` (or `zstd-3` for archival datasets): virtually zero CPU penalty, often *improves* sequential throughput by shrinking disk I/O.
  - `atime=off`, `xattr=sa`, `acltype=posixacl` to eliminate metadata write amplification on every file read.

**RAID is Availability, Never Backup.** Every sovereign personal cloud enforces the **3-2-1-1-0 Rule**:
- **3** copies of critical data (live ZFS pool + local secondary target + off-site cloud/family copy).
- **2** distinct media/failure domains (e.g., primary NVMe/HDD ZFS pool + remote object storage or off-site NAS).
- **1** off-site copy outside your physical dwelling (survives fire, flood, burglary).
- **1** **immutable / air-gapped** copy (S3 Object Lock or `restic` append-only server—survives ransomware with root access to your LAN).
- **0** unverified restores (automated periodic `restic check --read-data-subset=5%` plus quarterly manual restore drills).

### Layer 3: Zero-Port-Forward Mesh Networking, Split-Horizon DNS & ACME DNS-01

Exposing home services via router port forwarding (`TCP :80/:443` mapped to a LAN IP) turns your residential connection into a permanent target for automated internet-wide vulnerability scanners (`Shodan`, `Censys`, Mirai variants) and breaks outright behind **ISP Carrier-Grade NAT (`CGNAT`)**.

The zero-port-forward architecture eliminates inbound attack surface completely while delivering seamless, green-padlock HTTPS (`https://photos.home.example.com`) both on home Wi-Fi and on cellular 5G abroad:

1. **Mesh Overlay (`Tailscale` / Self-Hosted `Headscale` / Raw `WireGuard`)**: A single lightweight LXC or VM acts as a **Tailscale Subnet Router** (`--advertise-routes=192.168.10.0/24`) and optional Exit Node. Authorized family phones and laptops punch direct peer-to-peer UDP WireGuard tunnels through NAT (falling back to encrypted DERP TCP `:443` only on strict corporate/hotel firewalls).
2. **Split-Horizon DNS (`水平分割 DNS`)**: Buy a cheap real domain (`$10/yr`, e.g., `example.com`) and point `*.home.example.com` internally via `AdGuard Home` or `Unbound` to your reverse proxy's RFC 1918 LAN IP (`192.168.10.10`), while Tailscale MagicDNS Split DNS routes the same domain to your proxy's `100.64.x.y` Tailnet IP when remote. Public DNS resolvers return `NXDOMAIN` (no private IP leakage).
3. **ACME `DNS-01` Wildcard TLS**: Instead of Let's Encrypt connecting *inbound* to port 80 (`HTTP-01`), `Caddy` or `Traefik` authenticates with your DNS provider's scoped API token (Cloudflare/Route53) to place a transient `_acme-challenge` TXT record (`DNS-01`). You receive valid, auto-renewing trusted wildcard certificates for `*.home.example.com` with **zero open router ports**.

### Layer 4: Self-Hosted Personal Cloud & Hybrid Local AI Stack

Resist the urge to deploy 60 novelty containers from "Awesome-Selfhosted" lists. A high-leverage personal cloud standardizes on **8–12 battle-tested, actively maintained applications** backed by standard databases (`PostgreSQL`, `SQLite`) and open file formats on disk:

- **Tier-0 Household Essentials**: `Vaultwarden` (passwords/TOTP), `Immich` (mobile photo/video backup + CLIP semantic search), `Paperless-ngx` (OCR PDF archive), `Home Assistant` (local-first Zigbee/Thread/Matter automation), `AdGuard Home` (DNS + ad/tracker blocking).
- **Tier-1 Engineering & Media**: `Forgejo` (lightweight Git forge + CI actions), `Jellyfin` (hardware-transcoded media), `Syncthing` (continuous P2P file sync), `Uptime Kuma` + `Scrutiny` (observability & S.M.A.R.T. wear).
- **Tier-1 Local AI Plane (Mac Mini M4 Pro)**: `mlx_lm.server` or `llama-server` (`llama.cpp`) exposing OpenAI-compatible `/v1/chat/completions`, fronted by `LiteLLM Proxy` (unified model aliases, token budgets, PII guardrails) and `Open WebUI` (family-friendly ChatGPT interface with local RAG over `Paperless-ngx` and Obsidian notes).

---

## 4. Production Configuration & Diagnostic Blueprints

Below are three production-hardened reference artifacts: a hardware power/ZFS audit script, a zero-port-forward `Caddyfile` with `DNS-01` wildcard TLS and strict private-network enforcement, and a least-privilege Docker Compose stack.

<doc-tabs>
<doc-tab title="1. Power C-State & ZFS Integrity Audit (Bash)">

```bash
#!/usr/bin/env bash
# homelab-health-audit.sh — Verify PCIe ASPM, Package C-States, ZFS health & SMART wear
set -euo pipefail

echo "=== 1. CPU Package C-State Residency (5s sample; target Pkg%pc8/pc10 > 60% at idle) ==="
sudo turbostat --quiet --Summary --show Busy%,Bzy_MHz,PkgTmp,PkgWatt,Pkg%pc2,Pkg%pc3,Pkg%pc6,Pkg%pc8,Pkg%pc10 --interval 5 --num_iterations 1

echo "=== 2. PCIe Devices Blocking ASPM (look for 'ASPM Disabled' on NICs/HBAs/NVMe) ==="
sudo lspci -vv 2>/dev/null | awk '
  /^[0-9a-f]{2}:[0-9a-f]{2}\.[0-9]/ { dev=$0 }
  /LnkCtl:/ && /ASPM Disabled/ { print dev "\n  " $0 }
'

echo "=== 3. OpenZFS Pool Status, Checksum Errors & Critical Dataset Properties ==="
zpool status -x
zpool list -o name,size,alloc,free,frag,cap,dedup,health
zpool get -o name,property,value ashift,autotrim,failmode tank 2>/dev/null || true
zfs get -o name,property,value compression,recordsize,atime,encryption,keystatus tank tank/postgres tank/media 2>/dev/null || true

echo "=== 4. NVMe / HDD Thermal & Critical Wear Check ==="
for dev in /dev/sd[a-z] /dev/nvme[0-9]n1; do
  [[ -e "$dev" ]] || continue
  printf "%-14s " "$dev"
  sudo smartctl -H -A "$dev" 2>/dev/null | grep -E "overall-health|Temperature|Reallocated_Sector|Current_Pending|Percentage Used|Media and Data Integrity" | tr '\n' ' | '
  echo ""
done
```

</doc-tab>
<doc-tab title="2. Zero-Port-Forward Caddyfile (ACME DNS-01)">

```caddyfile
# /etc/caddy/Caddyfile — Wildcard TLS via Cloudflare DNS-01 with zero public ports exposed
{
	email admin@example.com
	# Restrict admin API strictly to loopback
	admin 127.0.0.1:2019
}

# Reusable security snippet: reject any source outside RFC 1918 LAN or Tailscale RFC 6598 CGNAT
(private_only) {
	@public not remote_ip 192.168.10.0/24 10.0.0.0/8 100.64.0.0/10 127.0.0.1/8 ::1
	respond @public "Forbidden" 403

	header {
		Strict-Transport-Security "max-age=31536000; includeSubDomains"
		X-Content-Type-Options "nosniff"
		X-Frame-Options "SAMEORIGIN"
		Referrer-Policy "strict-origin-when-cross-origin"
		-Server
	}
}

*.home.example.com {
	tls {
		dns cloudflare {env.CF_DNS_API_TOKEN}
		# Wait for DNS propagation cleanly behind split-horizon internal resolvers
		resolvers 1.1.1.1 8.8.8.8
	}

	import private_only

	@vault host vault.home.example.com
	handle @vault {
		reverse_proxy 127.0.0.1:8080
	}

	@photos host photos.home.example.com
	handle @photos {
		# Immich supports multi-GB raw video uploads; disable buffering timeouts
		reverse_proxy 127.0.0.1:2283 {
			transport http {
				read_timeout 300s
				write_timeout 300s
			}
		}
	}

	@ai host ai.home.example.com
	handle @ai {
		# Route to Mac Mini M4 Pro running Open WebUI + MLX-LM over 2.5GbE LAN
		reverse_proxy 192.168.10.50:3000 {
			flush_interval -1
		}
	}

	handle {
		respond "Unknown internal service" 404
	}
}
```

</doc-tab>
<doc-tab title="3. Hardened Tier-0 Docker Compose (Vaultwarden)">

```yaml
# /srv/gitops/stacks/vaultwarden/compose.yml
# Least-privilege Tier-0 service: pinned version, non-root UID, dropped capabilities, loopback bind
services:
  vaultwarden:
    image: vaultwarden/server:1.33.2-alpine
    container_name: vaultwarden
    restart: unless-stopped
    user: "1000:1000"
    read_only: true
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    tmpfs:
      - /tmp:size=64M,noexec,nosuid
    ports:
      # Bind ONLY to loopback on an unprivileged container port (no CAP_NET_BIND_SERVICE needed)
      - "127.0.0.1:8080:8080"
    environment:
      DOMAIN: "https://vault.home.example.com"
      SIGNUPS_ALLOWED: "false"
      INVITATIONS_ALLOWED: "false"
      SHOW_PASSWORD_HINT: "false"
      LOG_LEVEL: "warn"
      ROCKET_ADDRESS: "0.0.0.0"
      ROCKET_PORT: "8080"
    env_file:
      # Contains ADMIN_TOKEN (Argon2id PHC hash; env_file avoids YAML $ interpolation) and SMTP creds
      - /srv/secrets/vaultwarden.env
    volumes:
      - /mnt/tank/apps/vaultwarden/data:/data:rw
    deploy:
      resources:
        limits:
          cpus: "1.0"
          memory: 256M
    healthcheck:
      test: ["CMD", "curl", "-fsS", "http://127.0.0.1:8080/alive"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 15s
```

</doc-tab>
</doc-tabs>

---

## 5. The "Wife/Family Acceptance Factor" (WAF) & Operational Minimalism

Technical elegance means nothing if your spouse cannot pull up a boarding pass in `Vaultwarden` at an airport gate, if the living-room lights stop responding because you broke Home Assistant during a midnight kernel tweak, or if your family's iPhone photos silently stopped backing up four months ago.

In personal infrastructure, **Wife/Family Acceptance Factor (`WAF`, 家庭可用性接受度)** is a hard non-functional requirement—effectively a `99.9%` household SLA (`<= 43 minutes/month` of perceived downtime) operated by a **team of one** with zero dedicated on-call rotation.

### 5.1 Why Over-Engineered Home Kubernetes Clusters Rot in 6 Months

Running production Kubernetes (`k3s`/`Talos` + `Rook-Ceph` + `Cilium` + `cert-manager` + `External-Secrets` + `ArgoCD`) at home is a fantastic **learning sandbox** (put it inside disposable Tier-2 VMs!), and a catastrophic **Tier-0 household platform**. The **6-Month Homelab Rot Curve (`复杂性熵增`)** follows a predictable failure trajectory:

1. **Month 1 (Euphoria)**: You deploy a 3-node HA `k3s` cluster with distributed Ceph storage, Prometheus/Grafana, and GitOps. Everything gleams.
2. **Month 3 (Upgrade Friction)**: A minor `k8s` API deprecation (`Ingress` / `Gateway API` / `CRD` schema shift) or Ceph OSD rebalance collides with a busy sprint at work. You postpone the upgrade "until next weekend."
3. **Month 5 (Quorum & Certificate Rot)**: A 12-minute neighborhood power blip exhausts the UPS; two nodes boot out of order, `etcd` loses quorum or a webhook certificate expires, and `cert-manager` enters a CrashLoopBackOff because DNS itself was hosted inside the cluster (`circular dependency deadlock`).
4. **Month 6 (Abandonment)**: Faced with four hours of `kubectl describe` archaeology just to restore family photo sync, your family silently re-subscribes to iCloud+. The cluster becomes a `$2,000` space heater.

### 5.2 Why Boring Architecture Wins: Compose + GitOps + Dead-Man's-Switch Alerting

A Staff engineer optimizes personal infrastructure for **Mean Time to Rebuild from Scratch (`MTTR`)** and **cognitive half-life**—meaning you can ignore the server for four straight months, SSH in on a rainy Sunday, and understand the entire topology in 90 seconds:

- **Declarative Docker Compose in Git**: Every service lives in `/srv/gitops/stacks/<app>/compose.yml` with **explicit semantic version tags** (never `:latest`), volume paths pointing cleanly to ZFS datasets (`/mnt/tank/apps/<app>`), and secrets managed via `SOPS + age` or host-local `0600` `.env` files.
- **Controlled Updates (Never Blind Watchtower)**: Running `Watchtower` with automatic major-version upgrades on stateful apps (`Immich`, `PostgreSQL`) is Russian roulette—a schema migration or `pgvector` bump at 3:00 AM will brick the stack. Instead, use **Renovate Bot** or **Diun** to open a weekly digest/PR listing upstream changelogs, take an automatic ZFS snapshot (`zfs snapshot tank/apps@pre-upgrade`), and roll forward deliberately.
- **Dead-Man's-Switch Alerting (`死人开关告警`)**: Monitoring hosted *only* inside your homelab fails silently when the homelab itself dies or your ISP drops. Pair internal `Uptime Kuma` + `Scrutiny` (disk SMART alerts) with an external free-tier **Dead-Man's-Switch** (`Healthchecks.io` or a `$4/mo` VPS ping): your nightly ZFS scrub and `restic` backup scripts curl a unique heartbeat URL **only upon `exit 0`**. If a backup hangs, crashes, or the server loses power, the external watchdog fires a push notification via `ntfy` / Telegram / Email within minutes.

### 5.3 Blast-Radius Isolation (`Tier 0 / Tier 1 / Tier 2`)

```html preview title="3 Blast-Radius Isolation (Tier 0 / Tier 1 / Tier 2)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 Blast-Radius Isolation (Tier 0 / Tier 1 / Tier 2)</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 2240ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1452px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 1452px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>3 Blast-Radius Isolation (Tier 0 / Tier 1 / Tier 2)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1452 528" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">3 Blast-Radius Isolation (Tier 0 / Tier 1 / Tier 2)</title>
        <desc id="00-readme-1-1-desc">Architecture diagram for 5.3 Blast-Radius Isolation (Tier 0 / Tier 1 / Tier 2) illustrating relationships across Private Git Repo (Compose + Caddy + Sanoid + SOPS Secrets), Weekly Renovate / Diun Digest (Human-Approved U</desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="428" y="156" width="248" height="216" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="440" y="160" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="506" y="169" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TIER 1: PERSONAL PROD…</text>
        <rect class="dd-zone" x="784" y="148" width="264" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="796" y="152" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="862" y="161" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TIER 2: EPHEMERAL LAB…</text>
        <path class="dd-line-muted" d="M 304,114 H 332 Q 340,114 340,122 V 384 Q 340,392 348,392 H 1060 Q 1068,392 1068,384 V 174 Q 1068,166 1076,166 H 1164" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 300,322 H 348 Q 356,322 356,330 V 400 Q 356,408 364,408 H 1076 Q 1084,408 1084,400 V 278 Q 1084,270 1092,270 H 1164" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <rect class="dd-mask" x="672" y="389" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="720" y="398" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WI-FI SURVIVES…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Weekly Renovate / Diun Digest (Human-Approved Upda…, External Dead-Man&#x27;">
          <rect class="dd-mask" x="72" y="80" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="80" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="86" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="96" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="188" y="118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Weekly Renovate / Diun</text>
          <text class="dd-txt-ink" x="188" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Digest (Human-Approved Upda…</text>
          <rect class="dd-mask" x="72" y="184" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="72" y="184" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="94" y="199" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="188" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External Dead-Man&#x27;s-Switch</text>
          <text class="dd-txt-ink" x="188" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Healthchecks.io -&gt; ntfy/Te…</text>
          <rect class="dd-mask" x="76" y="288" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="76" y="288" width="224" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="84" y="294" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="100" y="303" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="188" y="326" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ISP Modem + Dedicated</text>
          <text class="dd-txt-ink" x="188" y="341" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hardware Router/AP (Never…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Vaultwarden + Immich + Paperless-ngx + Home Assist…, Mac Mini M4 Pro (M">
          <rect class="dd-mask" x="436" y="80" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="436" y="80" width="232" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="444" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="458" y="95" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="552" y="118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vaultwarden + Immich +</text>
          <text class="dd-txt-ink" x="552" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Paperless-ngx + Home Assist…</text>
          <rect class="dd-mask" x="444" y="184" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="444" y="184" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="452" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="552" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mac Mini M4 Pro (MLX-LM /</text>
          <text class="dd-txt-ink" x="552" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Open WebUI / LiteLLM)</text>
          <rect class="dd-mask" x="460" y="288" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="288" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="468" y="294" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="482" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="550" y="326" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Forgejo + Jellyfin +</text>
          <text class="dd-txt-ink" x="550" y="341" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Syncthing + Grafana</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Disposable Proxmox VMs (k3s / eBPF / Kernel Tests">
          <rect class="dd-mask" x="800" y="176" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="800" y="176" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="808" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="822" y="191" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="916" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Disposable Proxmox VMs (k3s</text>
          <text class="dd-txt-ink" x="916" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ eBPF / Kernel Tests</text>
          <text class="dd-txt-muted" x="916" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Snapshot &amp; Nuke)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Private Git Repo (Compose + Caddy + Sanoid + SOPS Secre…, Primary + Sec">
          <rect class="dd-mask" x="1164" y="132" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="1164" y="132" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="1172" y="138" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1188" y="147" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="1280" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Private Git Repo (Compose +</text>
          <text class="dd-txt-ink" x="1280" y="185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Caddy + Sanoid + SOPS Secre…</text>
          <text class="dd-wm-accent" x="1388" y="194" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="1164" y="236" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="1164" y="236" width="232" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="1172" y="242" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1186" y="251" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="1280" y="274" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary + Secondary Split</text>
          <text class="dd-txt-ink" x="1280" y="289" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS (AdGuard Home LXC + Pi…</text>
        </g>
        <line class="dd-rule" x1="40" y1="476" x2="1412" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="492" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="504" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="155" y="504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-security" x="275" y="504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="295" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="405" y="504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

> [!WARNING] Golden Rule of WAF: Never Virtualize Your Only Home Router Without a Failover
> Putting OPNsense/pfSense as a VM inside your primary Proxmox host sounds tidy until a Proxmox kernel update fails to boot while you are on a work trip—killing household Wi-Fi, smart thermostats, and your ability to SSH in to fix it. Keep a **boring, rock-solid physical router/AP** (UniFi / OpenWrt / Flint 2) handling WAN + DHCP + Wi-Fi, and run two independent DNS resolvers (`Primary` on Proxmox LXC + `Secondary` on a cheap Raspberry Pi or router fallback) so rebooting the main server never drops internet connectivity for a single second.

### 5.4 The "Hit-by-a-Bus" Family Disaster Recovery Binder

Sovereignty carries an ethical obligation: if you are hospitalized or incapacitated, your partner must not be locked out of bank logins, passports, insurance policies, and ten years of family photographs. Maintain a **two-page laminated physical Emergency Sheet (`家庭灾难恢复手册`)** inside a home fireproof safe (and a copy with a trusted executor) containing:
1. Master password / recovery key for `Vaultwarden` (plus how to import the latest offline `.json` export stored on an encrypted USB drive).
2. Credentials and step-by-step instructions to reach the **off-site backup bucket** (`Backblaze B2` / `Hetzner`) and decrypt the `restic` repository using the printed repository passphrase.
3. Clear labels taped to physical hardware ("Internet Router — Do Not Unplug", "Main Server — Press Power Button Once to Shut Down Safely") plus a plain-English contact name of one technically fluent friend who can assist.

---

## 6. Adversarial Threat Model for Personal Infrastructure

Enterprise security frameworks assume dedicated SOC teams; a personal cloud threat model must defend against **six concrete, high-probability failure and attack modes** using automated, zero-touch primitives.

### 6.1 Quantitative Reliability: Why RAID5 Fails on Modern Large Drives

Consumer SATA drives specify an **Unrecoverable Read Error (URE)** rate of $10^{-14}$ bits read (`1` unreadable bit per `12.5 TB`), whereas enterprise drives (`Exos`, `Ultrastar`) specify $\le 10^{-15}$ (`1` per `125 TB`). During a single-disk rebuild (`resilver`) of a 4-drive RAID5 / RAIDZ1 array using `16 TB` drives at 80% capacity, the controller must read $B \approx 3 \times 12.8\text{ TB} = 3.07 \times 10^{14}\text{ bits}$. The probability of encountering at least one URE during rebuild is:

$$P(\ge 1\text{ URE}) = 1 - (1 - \text{URE})^{B} \approx 1 - e^{-B \cdot \text{URE}}$$

- On consumer $10^{-14}$ drives: $P(\ge 1\text{ URE}) = 1 - e^{-3.07} \approx \mathbf{95.4\%}$.
- Even on enterprise $10^{-15}$ drives: $P(\ge 1\text{ URE}) = 1 - e^{-0.307} \approx \mathbf{26.4\%}$.

While OpenZFS degrades far more gracefully than legacy hardware RAID5 (it only reads *allocated* blocks and isolates a URE to the single affected file rather than nuking the entire array), **RAIDZ2** (survives any 2 simultaneous disk failures) or **Mirrored vdevs** (`RAID10`-equivalent, fast IOPS, rapid resilvering, effortless 2-disk expansion) is mandatory once individual drives exceed `8–12 TB`.

### 6.2 Six-Vector Personal Cloud Threat Matrix

| Threat Vector | Likelihood (5-Yr) | Failure Mechanism / Attack Path | Deterministic Engineering Control | Verification / Recovery Drill |
| :--- | :--- | :--- | :--- | :--- |
| **1. Disk / SSD Failure** | **Very High (`>40%`)** | Mechanical bearing wear, head crash, consumer NVMe NAND exhaustion from database/log writes | ZFS Mirrored vdevs or RAIDZ2; enterprise CMR HDDs + PLP boot SSDs; `Scrutiny` + `smartd` predictive alerts; 1 cold spare drive | Monthly `smartctl` long test; simulate degraded pool replacement in VM before production |
| **2. Silent Bit Rot (`静默数据损坏`)** | **High (`~15–25%`)** | Cosmic-ray / DRAM bit flips, silent drive firmware miswrites, SATA cable CRC corruption propagating into backups | **ECC RAM** (catches in-flight memory flips before ZFS checksums them) + **OpenZFS end-to-end checksums** (`BLAKE3`/`fletcher4`) + monthly `zpool scrub` | Automated `zpool scrub` on 1st of month; alert immediately on `CKSUM > 0` or `edac-util` ECC count `> 0` |
| **3. Ransomware & Operator Fat-Finger** | **Medium (`~10%`)** | Compromised laptop encrypts mounted SMB share; rogue container runs `rm -rf`; accidental `DROP DATABASE` | **Read-only hourly/daily ZFS snapshots** (`sanoid`—SMB/container clients lack kernel rights to `zfs destroy`) + **Off-site Immutable Backups** (S3 Object Lock or `rest-server --append-only` where backup keys literally cannot delete prior snapshots) | Verify backup IAM key returns `403 AccessDenied` on `s3:DeleteObject`; test instant ZFS rollback |
| **4. Physical Theft, Fire or Flood** | **Low–Medium (`~3–5%`)** | Burglar steals NAS/Mini PC; apartment fire or pipe burst destroys all on-premise hardware simultaneously | **Full-Disk Encryption** (`ZFS native aes-256-gcm` + `LUKS2` root; remote unlock via `dropbear-initramfs` SSH over LAN/Tailscale—never store unlock keyfile on the same chassis!) + geo-distant encrypted `restic` copy | Confirm rebooting host stays locked at initramfs until passphrase entered; quarterly off-site restore test |
| **5. Credential Compromise & Lateral Movement** | **Medium (`~10–15%`)** | Reused password, leaked API token, vulnerable self-hosted web app yielding RCE inside a container | Zero public ports; FIDO2/WebAuthn hardware keys (`YubiKey`); SSH Ed25519 only (`PasswordAuthentication no`); `cap_drop: [ALL]`, non-root containers; **Tailscale ACL tags** isolating family devices to app ports only (blocking `:22` and Proxmox `:8006`) | Run `nmap` from a family phone's Tailscale IP verifying `:22` and `:8006` are unreachable |
| **6. ISP CGNAT, Dynamic IP & Port Blocks** | **Very High (`>60%`)** | Residential ISP places subscriber behind `100.64.0.0/10` CGNAT, rotates IPv4 weekly, blocks TCP `:80/:443/:25` | **Zero-port-forward Tailscale/WireGuard mesh** (STUN/ICE UDP hole-punching + DERP fallback) + `DNS-01` ACME certs; optional `$4/mo` edge VPS (`Pangolin`/`WireGuard`) strictly for public endpoints | Test remote 5G cellular connectivity to `vault.home.example.com` and `photos.home.example.com` with router port-forwarding completely disabled |

> [!WARNING] The Encryption Key-On-Disk Trap
> Enabling ZFS encryption (`encryption=aes-256-gcm`) and then placing `keylocation=file:///root/zfs.key` on an **unencrypted** boot drive provides **zero protection against physical theft**: a burglar who walks out with your chassis simply mounts the boot SSD, reads `/root/zfs.key`, and unlocks your entire archive. Either (a) require interactive passphrase unlock over `dropbear-initramfs` / SSH after power loss (acceptable since UPS-backed servers reboot only a few times a year), or (b) use **Network-Bound Disk Encryption (`Clevis + Tang`)** paired with a geographically separate Tang server or TPM2+PIN so the disks unlock automatically only while physically present on your authorized home network.

---

## 7. Quarterly 3-2-1-1-0 Disaster Recovery Runbook

An untested backup is merely an expensive placebo. Run this lightweight verification lifecycle every 90 days (takes `<20 minutes`) to prove that your personal cloud can actually rise from the ashes of a total hardware loss:

<doc-steps>
<doc-step title="1. Verify ZFS Pool Integrity & Snapshot Freshness">

Confirm zero read/write/checksum errors from the latest monthly scrub, inspect pool capacity (never let a CoW ZFS pool exceed **`80%` occupancy** or fragmentation degrades write throughput catastrophically), and confirm `sanoid` snapshots are rotating cleanly:

```bash
zpool status -v tank
zpool list -o name,cap,frag,health tank
zfs list -t snapshot -o name,creation,used -S creation | head -n 15
```

</doc-step>
<doc-step title="2. Audit Off-Site Immutability & Cryptographic Data Integrity">

Run a partial data-integrity read against your remote `restic` repository (reading 5% of encrypted pack files per week verifies 100% of stored blocks every 20 weeks while keeping cloud egress pennies per month) and confirm your backup key cannot delete snapshots:

```bash
export RESTIC_REPOSITORY="s3:https://<account-id>.r2.cloudflarestorage.com/homelab-restic"
export RESTIC_PASSWORD_FILE="/srv/secrets/restic.pass"

restic snapshots --latest 5
restic check --read-data-subset=5%
```

</doc-step>
<doc-step title="3. Execute a Blind Cold-Restore Drill Into a Scratch Directory">

Pick three high-value assets—your `Vaultwarden` atomic SQLite backup (created via SQLite's online `.backup` API rather than copying a live WAL-mode `db.sqlite3`), a random recent family photo from `Immich`, and one tax PDF from `Paperless-ngx`—restore them from the **off-site** bucket into `/tmp/dr-drill`, and verify they decrypt and pass integrity checks:

```bash
mkdir -p /tmp/dr-drill
restic restore latest --target /tmp/dr-drill \
  --include "/mnt/tank/backups/vaultwarden" \
  --include "/mnt/tank/apps/paperless/media/documents/archive"

# Decrypt latest atomic Vaultwarden archive and verify SQLite B-tree integrity
LATEST_VW="$(ls -1t /tmp/dr-drill/mnt/tank/backups/vaultwarden/vaultwarden-*.tar.zst.age | head -n 1)"
age -d -i /srv/secrets/age-recovery.key "$LATEST_VW" | tar --zstd -xf - -C /tmp/dr-drill
sqlite3 /tmp/dr-drill/db.sqlite3 "PRAGMA integrity_check;"
rm -rf /tmp/dr-drill
```

</doc-step>
<doc-step title="4. Test UPS Failover & Update the Physical Recovery Binder">

Pull the UPS wall plug for 90 seconds (or trigger `upscmd <ups> test.battery.start.quick`) to confirm `nut-monitor` logs `ONBATT`, dispatches a push alert to your phone, and switches cleanly back to `OL` without dropping VMs. Check the expiration date on your Cloudflare `DNS-01` API token and confirm your laminated physical Emergency Sheet still reflects your current master passphrase and off-site bucket URL.

</doc-step>
</doc-steps>

---

## 8. Complete Module Roadmap (01–04)

Each subsequent module in this curriculum drills into one architectural layer of the 4-layer personal cloud, moving from bare-metal hypervisor and ZFS internals up through zero-trust mesh networking, declarative self-hosted operations, and unified-memory local AI serving:

<doc-cards cols="2">
<doc-card title="01 · Home Lab Hardware, ZFS Internals & Verified 3-2-1-1-0 Backups" icon="shield" badge="Layers 1 & 2" href="./01-HARDWARE-ZFS-STORAGE-AND-3-2-1-BACKUP-DRILLS.md">

Proxmox VE KVM vs. unprivileged LXC architecture, PCIe IOMMU & ASPM C-state wattage tuning, OpenZFS vdev math (`ashift`, `recordsize`, ARC, native `aes-256-gcm`), NUT UPS orchestration, and immutable `sanoid`/`restic` bare-metal restore drills.

</doc-card>
<doc-card title="02 · Zero-Port-Forward Networking, Split-Horizon DNS & Automatic TLS" icon="globe" badge="Layer 3" href="./02-NETWORKING-TAILSCALE-REVERSE-PROXY-AND-SPLIT-DNS.md">

Eliminating port forwarding and surviving ISP CGNAT with Tailscale/Headscale subnet routers, ACL tag isolation, Split-Horizon DNS (`AdGuard Home` + `Unbound`), automated `Caddy`/`Traefik` ACME `DNS-01` wildcard TLS, and edge VPS ingress.

</doc-card>
<doc-card title="03 · Self-Hosted Life OS Stack & Declarative GitOps Operations" icon="rocket" badge="Layer 4 · Ops" href="./03-SELF-HOSTED-LIFE-OS-STACK-AND-DECLARATIVE-OPS.md">

Production blueprints for `Immich`, `Vaultwarden`, `Paperless-ngx`, `Syncthing`, and `Jellyfin`; `Caddy` + `Authelia` Passkey SSO; `SOPS + age` encrypted GitOps with Renovate soak windows; `Uptime Kuma` + `Scrutiny` + off-site dead-man's-switch alerting.

</doc-card>
<doc-card title="04 · Local AI Inference, Personal RAG & Privacy-First Automation" icon="cpu" badge="Layer 4 · AI" href="./04-LOCAL-AI-INFERENCE-PERSONAL-RAG-AND-AUTOMATION.md">

Memory-bandwidth and MoE decode physics on Apple Silicon (`M4 Pro`) vs. discrete GPUs, `MLX-LM` & `llama.cpp` server tuning, hybrid dense+BM25 personal RAG over `Paperless-ngx`/`Obsidian`, `LiteLLM` deterministic privacy routing, and guardrailed `n8n`/MCP agents.

</doc-card>
</doc-cards>

> [!TIP] Companion Deep-Dive: Packet-Level Tunnel & Mesh Internals
> To go below Layer 3 configuration into WireGuard's Noise `IKpsk2` handshake, STUN/ICE birthday-paradox NAT hole-punching, DERP relay mechanics, Linux `fwmark` policy routing, and DNS leak prevention, pair Module 02 with **[VPN, Virtual Tunneling & Programmable Proxy Architecture](../vpn-tunnels-mesh-and-proxy-internals/00-README.md)**.
