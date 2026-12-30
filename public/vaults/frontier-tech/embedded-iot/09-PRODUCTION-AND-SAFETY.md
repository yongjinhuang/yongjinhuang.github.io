# Chapter 9: Production & Safety -- Shipping Embedded Products

Building a working prototype is half the battle. Shipping a reliable, safe, certifiable embedded product requires mastery of hardware-software co-design, regulatory compliance, security hardening, manufacturing processes, and functional safety standards. This chapter bridges the gap between "it works on my bench" and "it ships to 100,000 customers."

---

## 1. Hardware-Software Co-Design

### 1.1 Selecting an MCU

The firmware engineer should be involved in MCU selection from day one. Key decision factors:

| Factor           | Questions to Ask                                          |
| ---------------- | --------------------------------------------------------- |
| **Core**         | Cortex-M0+ (low power) vs. M4 (DSP) vs. M7 (performance)? |
| **Flash / RAM**  | Does the firmware + TinyML model + OTA staging fit?       |
| **Peripherals**  | How many UARTs, SPI, I2C, ADC channels needed?            |
| **Connectivity** | Built-in WiFi/BLE (ESP32, nRF) or external module?        |
| **Power modes**  | Stop/standby current? Wake-up sources?                    |
| **Security**     | TrustZone, secure boot ROM, crypto accelerator?           |
| **Ecosystem**    | SDK maturity, community support, RTOS ports?              |
| **Supply chain** | Second-source available? Lead time? NRND risk?            |
| **Cost**         | BOM target at volume (1K, 100K, 1M units)?                |
| **Package**      | QFN, BGA, LQFP? PCB assembly capability?                  |

### 1.2 BOM Cost Optimization

```
+----------------------------------------------------------+
|         BOM COST BREAKDOWN (typical IoT sensor node)      |
+----------------------------------------------------------+
|                                                            |
|  Component               Unit Cost (10K qty)               |
|  -------------------------------------------------------- |
|  MCU (STM32L4)           $2.50                             |
|  Radio module (SX1276)   $3.00                             |
|  Sensors (accel + temp)  $1.20                             |
|  Power management (LDO)  $0.15                             |
|  Crystal (32 MHz)        $0.10                             |
|  Passives (caps, res)    $0.30                             |
|  Connector (USB-C)       $0.25                             |
|  PCB (4-layer, 25x25mm)  $0.40                             |
|  Antenna (chip)          $0.20                             |
|  Enclosure (injection)   $0.80                             |
|  Battery (LiPo 500mAh)  $1.50                             |
|  Assembly (SMT + test)   $1.60                             |
|  -------------------------------------------------------- |
|  TOTAL                   ~$12.00                           |
|                                                            |
|  Rules of thumb:                                           |
|  - Retail price >= 3x BOM cost                             |
|  - Every $0.01 saved = $1,000 at 100K units               |
|  - Consolidate functions (MCU with built-in radio)         |
+----------------------------------------------------------+
```

### 1.3 Design for Manufacturability (DFM)

- **Component placement:** Keep decoupling caps close to MCU power pins. Group components by function.
- **Test points:** Add test points for power rails, UART TX/RX, SWD/JTAG, reset, and key signals.
- **Fiducials:** Include PCB fiducials for pick-and-place machine alignment.
- **Panelization:** Design PCB panels for efficient SMT assembly (V-score or routed tabs).
- **Minimum footprint sizes:** Use 0402 or larger for hand-rework capability. 0201 requires automated-only.

---

## 2. PCB Design Basics for Firmware Engineers

### 2.1 Decoupling Capacitors

Every IC power pin needs a 100 nF ceramic capacitor placed as close as possible to the pin. Add bulk capacitance (10 uF) near power entry points.

```
+----------------------------------------------------------+
|         DECOUPLING CAPACITOR PLACEMENT                     |
+----------------------------------------------------------+
|                                                            |
|   WRONG:                        RIGHT:                     |
|                                                            |
|   VCC ---[long trace]--- MCU    VCC ----+---- MCU          |
|                   |                     |  |               |
|                  100nF                 100nF               |
|                   |                     |  |               |
|   GND ---[long trace]--- MCU    GND ----+---- MCU          |
|                                                            |
|   Long traces add inductance,   Short, direct connection   |
|   defeating the purpose         provides clean bypass      |
+----------------------------------------------------------+
```

### 2.2 Ground Planes

- Use a solid, unbroken ground plane on one layer (typically layer 2 of a 4-layer PCB).
- Do not route signal traces across gaps in the ground plane.
- Use the 4-layer stack: Signal / Ground / Power / Signal.

### 2.3 Signal Integrity

- **Controlled impedance:** For high-speed signals (USB, Ethernet, RF), match trace impedance to 50 ohms (single-ended) or 90 ohms (differential).
- **Length matching:** Differential pairs (USB D+/D-) must be equal length within 5 mils.
- **Guard traces:** Surround sensitive analog traces with grounded guard traces.
- **Via placement:** Avoid vias in high-frequency signal paths; they add parasitic capacitance and inductance.

---

## 3. EMC/EMI

### 3.1 What Is EMC?

Electromagnetic Compatibility (EMC) requires that a device:

- **Does not emit** excessive electromagnetic interference (EMI) -- emission limits.
- **Is immune to** external electromagnetic interference -- susceptibility/immunity.

### 3.2 Regulatory Standards

| Region        | Standard                                  | Authority  | Test Types           |
| ------------- | ----------------------------------------- | ---------- | -------------------- |
| Europe        | EN 55032 (emissions), EN 55035 (immunity) | CE marking | Radiated, conducted  |
| USA           | FCC Part 15 (Class A/B)                   | FCC        | Radiated, conducted  |
| International | CISPR 32/35                               | IEC        | Harmonized standards |

### 3.3 Common EMI Problems and Fixes

| Problem                               | Root Cause                | Fix                                                 |
| ------------------------------------- | ------------------------- | --------------------------------------------------- |
| Radiated emissions at clock frequency | Unshielded clock traces   | Add series ferrite bead, shorten trace              |
| Conducted emissions on power cable    | Switching regulator noise | Add input filter (LC), use spread-spectrum clocking |
| Susceptibility to ESD                 | Exposed connectors        | Add TVS diodes to all external interfaces           |
| Harmonics from digital I/O            | Fast edge rates           | Slow down drive strength, add RC snubber            |
| Antenna port spurious emissions       | Harmonics of MCU clock    | Add band-pass filter on antenna path                |

### 3.4 Pre-Compliance Testing

Before paying for a full test lab ($5,000-$15,000 per session):

```bash
# Use a near-field EMI probe + spectrum analyzer
# or a low-cost SDR (RTL-SDR) for rough radiated scan

# Key frequencies to check:
#   MCU clock and harmonics (e.g., 48 MHz -> 96, 144, 192 MHz)
#   Switching regulator frequency (e.g., 1.2 MHz)
#   Communication frequencies (BLE: 2.4 GHz, LoRa: 868/915 MHz)
```

---

## 4. Power Management

### 4.1 Battery Life Estimation

```
+----------------------------------------------------------+
|         BATTERY LIFE CALCULATION                           |
+----------------------------------------------------------+
|                                                            |
|  Battery capacity:  500 mAh (LiPo)                        |
|                                                            |
|  Operating profile:                                        |
|    Sleep mode:     5 uA  x  59.9 seconds  =  0.083 mAs    |
|    Wake + sample:  15 mA x  0.05 seconds  =  0.750 mAs    |
|    Transmit:       80 mA x  0.05 seconds  =  4.000 mAs    |
|    Total per cycle (60 sec):               =  4.833 mAs    |
|                                                            |
|  Average current:  4.833 / 60 = 0.0806 mA = 80.6 uA       |
|                                                            |
|  Battery life = 500 mAh / 0.0806 mA = 6,203 hours         |
|               = ~258 days                                  |
|                                                            |
|  Derate by 20% for self-discharge + aging:                 |
|  Practical life = ~206 days                                |
+----------------------------------------------------------+
```

### 4.2 Sleep Current Budget

```c
/* Power mode configuration for STM32L4 */
#include "stm32l4xx_hal.h"

typedef struct {
    const char *mode;
    float current_ua;
    float wake_time_us;
} power_mode_t;

/*
 * STM32L476 power modes:
 *
 * Mode          Current    Wake Time   RAM Retained
 * ------------------------------------------------
 * Run (80 MHz)  6.5 mA    -           All
 * Low-Power Run 33 uA     -           All
 * Sleep         1.1 mA    1 us        All
 * LP Sleep      28 uA     5 us        All
 * Stop 0        1.3 uA    5 us        All
 * Stop 1        0.8 uA    5 us        All
 * Stop 2        0.3 uA    5 us        Partial
 * Standby       0.03 uA   50 us       Backup regs
 * Shutdown      0.01 uA   200 us      None
 */

void enter_stop2_mode(void)
{
    /* Disable unused peripherals */
    __HAL_RCC_GPIOB_CLK_DISABLE();
    __HAL_RCC_GPIOC_CLK_DISABLE();
    __HAL_RCC_SPI1_CLK_DISABLE();

    /* Configure wake-up source (RTC alarm or GPIO) */
    HAL_RTCEx_SetWakeUpTimer_IT(&hrtc,
        60 * 2048,                    /* 60-second wake interval */
        RTC_WAKEUPCLOCK_RTCCLK_DIV16);

    /* Enter Stop 2 mode */
    HAL_SuspendTick();
    HAL_PWREx_EnterSTOP2Mode(PWR_STOPENTRY_WFI);

    /* Execution resumes here after wake-up */
    HAL_ResumeTick();
    SystemClock_Config();  /* Reconfigure clocks */
}
```

### 4.3 Energy Harvesting

For perpetual operation without batteries:

| Source            | Power Density  | Typical Output | Best For              |
| ----------------- | -------------- | -------------- | --------------------- |
| Indoor solar      | 10-100 uW/cm^2 | 50-500 uW      | Sensors with display  |
| Outdoor solar     | 10-100 mW/cm^2 | 10-500 mW      | Outdoor IoT           |
| Thermoelectric    | 20-60 uW/cm^2  | 1-10 mW        | Industrial monitoring |
| Vibration (piezo) | 10-800 uW/cm^3 | 10-200 uW      | Motor monitoring      |
| RF harvesting     | 0.1-1 uW/cm^2  | 1-100 uW       | NFC/RFID tags         |

---

## 5. Security in Embedded Systems

### 5.1 Secure Boot Chain

```html preview title="1 Secure Boot Chain"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Secure Boot Chain</title>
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>1 Secure Boot Chain</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-production-and-safety-0-0-title 09-production-and-safety-0-0-desc">
        <title id="09-production-and-safety-0-0-title">1 Secure Boot Chain</title>
        <desc id="09-production-and-safety-0-0-desc">Architecture diagram for 5.1 Secure Boot Chain illustrating relationships across ROM Bootloader (Immutable in Silicon) Contains Root of Trust Public Key in OTP / eFuses, Stage 1 Bootloader Signature Valid?, Enter Recover</desc>
        <defs>
          <pattern id="09-production-and-safety-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-production-and-safety-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-production-and-safety-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-production-and-safety-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-production-and-safety-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-production-and-safety-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 472,136 V 156 H 476 V 200" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#09-production-and-safety-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 498,268 V 280 Q 498,288 506,288 H 732 Q 740,288 740,296 V 428 Q 740,436 732,436 H 379 Q 371,436 371,444 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,268 V 296 Q 446,304 454,304 H 460 Q 468,304 468,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 449,416 V 444 Q 449,452 441,452 H 377 a 6,6 0 0,0 -12,0 H 309 Q 301,452 301,460 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,416 V 460 Q 503,468 511,468 H 596 Q 604,468 604,476 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,136 V 156 H 476 V 200"/>
        <rect class="dd-mask" x="484" y="172" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="532" y="181" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VERIFIES STAGE…</text>
        <rect class="dd-mask" x="538" y="443" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="556" y="452" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAIL</text>
        <rect class="dd-mask" x="476" y="320" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="329" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS</text>
        <rect class="dd-mask" x="357" y="433" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="375" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAIL</text>
        <rect class="dd-mask" x="536" y="475" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="484" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: ROM Bootloader (Immutable in Silicon)">
          <rect class="dd-mask" x="360" y="48" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="48" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ROM Bootloader (Immutable</text>
          <text class="dd-txt-ink" x="472" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">in Silicon)</text>
          <text class="dd-txt-muted" x="472" y="107" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Contains Root of Trust Public Key</text>
          <text class="dd-txt-muted" x="472" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">in OTP / eFuses</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Stage 1 Bootloader">
          <rect class="dd-mask" x="388" y="200" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="388" y="200" width="168" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="396" y="206" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="215" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stage 1 Bootloader</text>
          <text class="dd-txt-muted" x="472" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Signature Valid?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Main Firmware Image">
          <rect class="dd-mask" x="384" y="348" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="348" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="354" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="363" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="385" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Main Firmware Image</text>
          <text class="dd-txt-muted" x="472" y="403" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Signature Valid?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Enter Recovery Mode / Halt, Main Firmware Executes with Verified Integr">
          <rect class="dd-mask" x="224" y="520" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="520" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="336" y="552" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enter Recovery Mode / Halt</text>
          <rect class="dd-mask" x="488" y="512" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="512" width="232" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Main Firmware Executes with</text>
          <text class="dd-txt-ink" x="604" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Verified Integrity</text>
          <text class="dd-txt-muted" x="604" y="572" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Verifies ML models &amp; config assets)</text>
        </g>
        <line class="dd-rule" x1="40" y1="620" x2="920" y2="620" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="648" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="648" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 5.2 Hardware Root of Trust

A hardware root of trust provides tamper-resistant key storage and cryptographic operations:

- **Arm TrustZone:** Partitions MCU into Secure and Non-Secure worlds. Secure world holds keys and crypto.
- **Trusted Platform Module (TPM):** Dedicated IC for key storage, attestation, and measured boot.
- **Secure Elements (SE):** ATECC608A, STSAFE-A110 -- store keys in tamper-proof silicon.
- **eFuses:** One-time programmable bits for storing root public key hashes.

### 5.3 TLS on Constrained Devices

```c
/* Using mbedTLS on a Cortex-M4 */
#include "mbedtls/ssl.h"
#include "mbedtls/entropy.h"
#include "mbedtls/ctr_drbg.h"
#include "mbedtls/x509_crt.h"

typedef struct {
    mbedtls_ssl_context ssl;
    mbedtls_ssl_config  conf;
    mbedtls_entropy_context entropy;
    mbedtls_ctr_drbg_context ctr_drbg;
    mbedtls_x509_crt ca_cert;
} tls_context_t;

int tls_connect(tls_context_t *ctx, const char *hostname,
                const unsigned char *ca_pem, size_t ca_pem_len)
{
    int ret;

    mbedtls_ssl_init(&ctx->ssl);
    mbedtls_ssl_config_init(&ctx->conf);
    mbedtls_entropy_init(&ctx->entropy);
    mbedtls_ctr_drbg_init(&ctx->ctr_drbg);
    mbedtls_x509_crt_init(&ctx->ca_cert);

    /* Seed the random number generator */
    ret = mbedtls_ctr_drbg_seed(&ctx->ctr_drbg,
                                 mbedtls_entropy_func,
                                 &ctx->entropy,
                                 NULL, 0);
    if (ret != 0) return ret;

    /* Parse CA certificate */
    ret = mbedtls_x509_crt_parse(&ctx->ca_cert, ca_pem, ca_pem_len);
    if (ret != 0) return ret;

    /* Configure TLS */
    ret = mbedtls_ssl_config_defaults(&ctx->conf,
                                       MBEDTLS_SSL_IS_CLIENT,
                                       MBEDTLS_SSL_TRANSPORT_STREAM,
                                       MBEDTLS_SSL_PRESET_DEFAULT);
    if (ret != 0) return ret;

    mbedtls_ssl_conf_ca_chain(&ctx->conf, &ctx->ca_cert, NULL);
    mbedtls_ssl_conf_rng(&ctx->conf,
                          mbedtls_ctr_drbg_random,
                          &ctx->ctr_drbg);

    /* Memory optimization: limit cipher suites */
    static const int ciphersuites[] = {
        MBEDTLS_TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,
        0
    };
    mbedtls_ssl_conf_ciphersuites(&ctx->conf, ciphersuites);

    ret = mbedtls_ssl_setup(&ctx->ssl, &ctx->conf);
    if (ret != 0) return ret;

    mbedtls_ssl_set_hostname(&ctx->ssl, hostname);

    /* TLS handshake (requires network send/recv callbacks) */
    ret = mbedtls_ssl_handshake(&ctx->ssl);
    return ret;
}

/*
 * Memory footprint of mbedTLS on Cortex-M4:
 *   Flash: ~60-100 KB (depends on enabled features)
 *   RAM:   ~20-40 KB (per connection)
 *   Handshake time: 1-3 seconds (ECC-256)
 */
```

### 5.4 Firmware Encryption

Protect intellectual property and prevent cloning:

```c
/*
 * Encrypted firmware update flow:
 *
 * 1. Build server encrypts firmware with AES-128-GCM
 *    - Key derived from device-specific secret + firmware version
 *    - Authentication tag prevents tampering
 *
 * 2. Device receives encrypted blob over OTA
 *
 * 3. Bootloader decrypts using key stored in secure element
 *    - Verifies authentication tag
 *    - Writes decrypted firmware to internal Flash
 *    - Erases any temporary copies
 */

typedef struct {
    uint32_t magic;           /* 0x46574558 "FWEX" */
    uint32_t version;
    uint32_t payload_size;
    uint8_t  iv[12];          /* AES-GCM initialization vector */
    uint8_t  tag[16];         /* AES-GCM authentication tag */
    uint8_t  payload[];       /* Encrypted firmware */
} encrypted_firmware_t;
```

### 5.5 Common Embedded Vulnerabilities

| Vulnerability             | Description                | Mitigation                           |
| ------------------------- | -------------------------- | ------------------------------------ |
| Unprotected debug port    | JTAG/SWD left enabled      | Disable in production fuses          |
| Plaintext firmware        | OTA updates not encrypted  | AES-GCM encryption                   |
| No secure boot            | Arbitrary code execution   | Signature verification chain         |
| Buffer overflow           | Stack/heap corruption      | MPU, stack canaries, bounds checking |
| Hardcoded keys            | Keys in source code        | Secure element, key provisioning     |
| Unencrypted communication | Sniffable data             | TLS/DTLS for all network traffic     |
| Rollback attack           | Downgrade to vulnerable FW | Anti-rollback counter in OTP         |

---

## 6. Functional Safety Standards

### 6.1 Overview of Safety Standards

```
+----------------------------------------------------------+
|          FUNCTIONAL SAFETY STANDARDS                       |
+----------------------------------------------------------+
|                                                            |
|  Standard       Domain          Safety Levels              |
|  -------------------------------------------------------- |
|  IEC 61508      General         SIL 1-4                    |
|  ISO 26262      Automotive      ASIL A-D                   |
|  IEC 62304      Medical devices Class A, B, C              |
|  DO-178C        Avionics        DAL A-E                    |
|  IEC 61511      Process industry SIL 1-3                   |
|  EN 50128       Railway          SIL 0-4                   |
|                                                            |
+----------------------------------------------------------+
```

### 6.2 IEC 61508: SIL Levels

Safety Integrity Level (SIL) defines the target probability of dangerous failure per hour:

```
+----------------------------------------------------------+
|          SAFETY INTEGRITY LEVELS (IEC 61508)               |
+----------------------------------------------------------+
|                                                            |
|  SIL | PFH (per hour)       | Example                     |
|  ----|----------------------|-----------------------------|
|   4  | 10^-9 to 10^-8       | Nuclear reactor shutdown    |
|   3  | 10^-8 to 10^-7       | Railway signaling           |
|   2  | 10^-7 to 10^-6       | Industrial burner control   |
|   1  | 10^-6 to 10^-5       | HVAC safety interlock       |
|                                                            |
|  Higher SIL = Stricter development process:                |
|  - SIL 1: Semi-formal methods, basic testing               |
|  - SIL 2: Structured testing, code review                  |
|  - SIL 3: Formal verification, MC/DC coverage              |
|  - SIL 4: Formal methods, independent verification         |
+----------------------------------------------------------+
```

### 6.3 ISO 26262: Automotive ASIL

```
+----------------------------------------------------------+
|         ASIL DETERMINATION (ISO 26262)                     |
+----------------------------------------------------------+
|                                                            |
|  ASIL = f(Severity, Exposure, Controllability)             |
|                                                            |
|  Severity (S):                                             |
|    S0: No injuries                                         |
|    S1: Light injuries                                      |
|    S2: Severe injuries (survival probable)                  |
|    S3: Life-threatening / fatal                             |
|                                                            |
|  Exposure (E):                                             |
|    E1: Very low probability                                |
|    E2: Low probability                                     |
|    E3: Medium probability                                  |
|    E4: High probability                                    |
|                                                            |
|  Controllability (C):                                      |
|    C1: Simply controllable                                 |
|    C2: Normally controllable                               |
|    C3: Difficult to control                                |
|                                                            |
|  Example: Electric power steering failure                  |
|    S3 (fatal) x E4 (every drive) x C3 (hard to control)   |
|    = ASIL D (highest level)                                |
|                                                            |
|  ASIL A < ASIL B < ASIL C < ASIL D                        |
+----------------------------------------------------------+
```

### 6.4 IEC 62304: Medical Device Software

Software safety classification:

| Class | Hazard                           | Requirements                                     |
| ----- | -------------------------------- | ------------------------------------------------ |
| A     | No injury possible               | Basic development process                        |
| B     | Non-serious injury possible      | Requirements traceability, architecture, testing |
| C     | Death or serious injury possible | Detailed design, unit testing, full traceability |

### 6.5 DO-178C: Avionics Software

Design Assurance Levels (DAL):

| Level | Failure Condition | Example                 |
| ----- | ----------------- | ----------------------- |
| A     | Catastrophic      | Flight control computer |
| B     | Hazardous         | Engine control          |
| C     | Major             | Autopilot disconnect    |
| D     | Minor             | Cabin lighting          |
| E     | No effect         | Entertainment system    |

### 6.6 What Safety Certification Means for Firmware

- **Traceability:** Every requirement maps to design, code, and test cases.
- **Coding standards:** MISRA C (automotive), CERT C (general safety).
- **Static analysis:** Tools like Polyspace, PC-lint, or Coverity.
- **Code coverage:** Statement, branch, MC/DC coverage depending on SIL/ASIL level.
- **Configuration management:** Every artifact versioned and change-controlled.
- **Review:** Independent verification of design and code.

---

## 7. Testing Strategies

### 7.1 Unit Testing on Host with CMock/Unity

```c
/* test_temperature.c -- Unity + CMock example */
#include "unity.h"
#include "mock_i2c_driver.h"
#include "temperature_sensor.h"

void setUp(void) { /* Runs before each test */ }
void tearDown(void) { /* Runs after each test */ }

void test_read_temperature_returns_25_degrees(void)
{
    /* Arrange: mock the I2C read to return raw value for 25.0 C */
    uint8_t raw_data[] = {0x01, 0x90};  /* TMP102: 25.0 C */
    i2c_read_ExpectAndReturn(0x48, raw_data, 2, 0);
    i2c_read_ReturnArrayThruPtr_data(raw_data, 2);

    /* Act */
    float temp = temperature_read();

    /* Assert */
    TEST_ASSERT_FLOAT_WITHIN(0.1f, 25.0f, temp);
}

void test_read_temperature_handles_i2c_error(void)
{
    /* Arrange: mock I2C failure */
    i2c_read_ExpectAnyArgsAndReturn(-1);

    /* Act */
    float temp = temperature_read();

    /* Assert: should return error sentinel */
    TEST_ASSERT_FLOAT_WITHIN(0.1f, -999.0f, temp);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_read_temperature_returns_25_degrees);
    RUN_TEST(test_read_temperature_handles_i2c_error);
    return UNITY_END();
}
```

```makefile
# Makefile for host-based unit testing
CC = gcc
CFLAGS = -I../src -I../test/mocks -DTEST

SRCS = test_temperature.c \
       ../src/temperature_sensor.c \
       mock_i2c_driver.c \
       unity.c

test: $(SRCS)
	$(CC) $(CFLAGS) -o test_runner $(SRCS)
	./test_runner
```

### 7.2 Hardware-in-the-Loop (HIL)

```html preview title="2 Hardware-in-the-Loop (HIL)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Hardware-in-the-Loop (HIL)</title>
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
      --motion-total: 1680ms;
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>2 Hardware-in-the-Loop (HIL)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 576" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-production-and-safety-1-1-title 09-production-and-safety-1-1-desc">
        <title id="09-production-and-safety-1-1-title">2 Hardware-in-the-Loop (HIL)</title>
        <desc id="09-production-and-safety-1-1-desc">Architecture diagram for 7.2 Hardware-in-the-Loop (HIL) illustrating relationships across Test Host (PC: pytest / Robot Framework) - Send commands via UART/USB - Verify GPIO states - Measure power consumption - Inject se</desc>
        <defs>
          <pattern id="09-production-and-safety-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-production-and-safety-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-production-and-safety-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-production-and-safety-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-production-and-safety-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-production-and-safety-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 509,148 V 160 Q 509,168 517,168 H 600 Q 608,168 608,176 V 340 Q 608,348 600,348 H 510 Q 502,348 502,356 V 408" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#09-production-and-safety-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 435,148 V 176 Q 435,184 443,184 H 462 Q 470,184 470,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 474,328 V 356 Q 474,364 466,364 H 438 Q 430,364 430,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 509,148 V 160 Q 509,168 517,168 H 600 Q 608,168 608,176 V 340 Q 608,348 600,348 H 510 Q 502,348 502,356 V 408"/>
        <rect class="dd-mask" x="616" y="252" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="658" y="261" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USB / SERIAL…</text>
        <rect class="dd-mask" x="478" y="200" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="504" y="209" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONTROL</text>
        <rect class="dd-mask" x="406" y="345" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="452" y="354" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GPIO / ANALOG…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Test Host (PC: pytest / Robot Framework)">
          <rect class="dd-mask" x="356" y="48" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="356" y="48" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="364" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="380" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="472" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Test Host (PC: pytest /</text>
          <text class="dd-txt-ink" x="472" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Robot Framework)</text>
          <text class="dd-txt-muted" x="472" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Send commands via UART/USB · -</text>
          <text class="dd-txt-muted" x="472" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Verify GPIO states · - Measure power…</text>
          <text class="dd-wm-accent" x="580" y="142" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Signal Generator / DAQ / Programmable Power Supply">
          <rect class="dd-mask" x="356" y="228" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="228" width="228" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="234" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="382" y="243" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="470" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Signal Generator / DAQ /</text>
          <text class="dd-txt-ink" x="470" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Programmable Power Supply</text>
          <text class="dd-txt-muted" x="470" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Simulates analog/digital sensors &amp;</text>
          <text class="dd-txt-muted" x="470" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">captures outputs</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Device Under Test (DUT)">
          <rect class="dd-mask" x="356" y="408" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="408" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="414" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="423" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Device Under Test (DUT)</text>
          <text class="dd-txt-muted" x="470" y="465" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Runs production firmware on target</text>
          <text class="dd-txt-muted" x="470" y="478" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PCB</text>
        </g>
        <line class="dd-rule" x1="40" y1="524" x2="920" y2="524" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="540" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="552" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="560" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="552" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="560" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="552" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="560" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### 7.3 Software-in-the-Loop (SIL)

Run firmware logic on the host PC by abstracting the hardware abstraction layer (HAL):

- Replace HAL functions with stubs/mocks.
- Run the same application logic on x86.
- Useful for testing state machines, protocol parsers, and algorithms.
- Does not catch timing-dependent bugs or hardware interaction issues.

### 7.4 Fuzz Testing

```bash
# Using AFL++ to fuzz a firmware parser
# 1. Compile the parser for the host with AFL instrumentation
afl-gcc -o parser_fuzz parser.c protocol_handler.c -DFUZZ_TARGET

# 2. Create seed inputs
mkdir seeds
echo -ne '\x01\x00\x10Hello World' > seeds/valid_packet

# 3. Run fuzzer
afl-fuzz -i seeds -o findings ./parser_fuzz @@

# 4. Analyze crashes
ls findings/crashes/
# Reproduce: ./parser_fuzz findings/crashes/id:000000,...
```

---

## 8. Manufacturing

### 8.1 Production Pipeline

```html preview title="1 Production Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Production Pipeline</title>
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
      --motion-total: 2800ms;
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
      max-width: 1508px;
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
    svg { display: block; width: 100%; min-width: 1508px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>1 Production Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1508 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-production-and-safety-2-2-title 09-production-and-safety-2-2-desc">
        <title id="09-production-and-safety-2-2-title">1 Production Pipeline</title>
        <desc id="09-production-and-safety-2-2-desc">Architecture diagram for 8.1 Production Pipeline illustrating relationships across 1. PCB Fabrication Gerber files -&gt; Bare PCBs, 2. SMT &amp; Wave Assembly Solder paste -&gt; Pick &amp; place -&gt; Reflow + AOI, 3. Flashing &amp; Provisio</desc>
        <defs>
          <pattern id="09-production-and-safety-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-production-and-safety-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-production-and-safety-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-production-and-safety-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-production-and-safety-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-production-and-safety-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 224,150 H 241 Q 244,150 244,147 V 147 Q 244,144 247,144 H 316" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 528,156 H 540 Q 548,156 548,148 V 148 Q 548,140 556,140 H 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 848,160 H 865 Q 868,160 868,157 V 156 Q 868,153 871,153 H 940" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#09-production-and-safety-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1156,147 H 1168 Q 1176,147 1176,139 V 108 Q 1176,100 1184,100 H 1264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1156,169 H 1184 Q 1192,169 1192,177 V 186 Q 1192,194 1200,194 H 1248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-production-and-safety-2-2-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 848,160 H 865 Q 868,160 868,157 V 156 Q 868,153 871,153 H 940"/>
        <rect class="dd-mask" x="1202" y="81" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1220" y="90" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAIL</text>
        <rect class="dd-mask" x="1202" y="175" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1220" y="184" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. PCB Fabrication">
          <rect class="dd-mask" x="48" y="120" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="136" y="146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. PCB Fabrication</text>
          <text class="dd-txt-muted" x="136" y="164" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Gerber files -&gt; Bare PCBs</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. SMT &amp; Wave Assembly">
          <rect class="dd-mask" x="316" y="112" width="212" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="112" width="212" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="422" y="138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. SMT &amp; Wave Assembly</text>
          <text class="dd-txt-muted" x="422" y="156" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Solder paste -&gt; Pick &amp; place -&gt;</text>
          <text class="dd-txt-muted" x="422" y="169" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reflow + AOI</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. Flashing &amp; Provisioning">
          <rect class="dd-mask" x="620" y="112" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="112" width="228" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="734" y="138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Flashing &amp; Provisioning</text>
          <text class="dd-txt-muted" x="734" y="156" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bed-of-nails pogo jig -&gt; Flash</text>
          <text class="dd-txt-muted" x="734" y="169" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">bootloader/FW + inject X.509 certs</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. Automated Factory Test">
          <rect class="dd-mask" x="940" y="112" width="216" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="940" y="112" width="216" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="948" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="968" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="1048" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Automated Factory Test</text>
          <text class="dd-txt-muted" x="1048" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Verify sensors, RF, current draw</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Rework / Debug Bin, 5. Final QC &amp; Packaging">
          <rect class="dd-mask" x="1264" y="72" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1264" y="72" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1348" y="104" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rework / Debug Bin</text>
          <rect class="dd-mask" x="1248" y="164" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1248" y="164" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1350" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Final QC &amp; Packaging</text>
          <text class="dd-txt-muted" x="1350" y="208" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Label, serial barcode, box</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1468" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### 8.2 Programming Jigs

```c
/*
 * Bed-of-nails programming jig:
 *
 * - Spring-loaded pogo pins contact test points on PCB
 * - Connected to SWD/JTAG programmer (J-Link, ST-Link)
 * - Automated script flashes bootloader + firmware
 * - Takes 5-15 seconds per unit
 *
 * Jig interface:
 *   Pin 1: VCC (3.3V)
 *   Pin 2: GND
 *   Pin 3: SWDIO
 *   Pin 4: SWCLK
 *   Pin 5: RESET
 *   Pin 6: UART TX (test output)
 */
```

```bash
# Automated programming script using OpenOCD
#!/bin/bash
SERIAL=$(date +%s%N | sha256sum | head -c 12)

openocd -f interface/jlink.cfg \
        -f target/stm32l4x.cfg \
        -c "program bootloader.bin 0x08000000 verify" \
        -c "program firmware.bin 0x08010000 verify" \
        -c "program provisioning.bin 0x080F0000 verify" \
        -c "reset run" \
        -c "exit"

echo "Programmed device: $SERIAL"
echo "$SERIAL,$(date -u +%Y-%m-%dT%H:%M:%SZ),PASS" >> production_log.csv
```

### 8.3 Factory Test Firmware

A separate firmware image designed to exercise all hardware:

```c
/* factory_test.c -- production test sequence */
#include <stdio.h>
#include <stdbool.h>

typedef struct {
    const char *name;
    bool (*test_func)(void);
} test_case_t;

static bool test_led(void)
{
    led_set(LED_RED, true);
    delay_ms(200);
    led_set(LED_RED, false);
    led_set(LED_GREEN, true);
    delay_ms(200);
    led_set(LED_GREEN, false);
    return true;  /* Operator visually confirms */
}

static bool test_accelerometer(void)
{
    int16_t x, y, z;
    if (accel_read(&x, &y, &z) != 0) {
        return false;
    }
    /* Device should be flat: Z ~ 1g, X/Y ~ 0 */
    if (abs(z) < 900 || abs(z) > 1100) return false;
    if (abs(x) > 200 || abs(y) > 200) return false;
    return true;
}

static bool test_radio(void)
{
    /* Transmit a test packet and check for ACK */
    uint8_t payload[] = "FACTORY_TEST";
    return radio_send_and_wait_ack(payload, sizeof(payload), 1000);
}

static bool test_flash_storage(void)
{
    uint8_t test_data[256];
    uint8_t read_back[256];
    for (int i = 0; i < 256; i++) test_data[i] = (uint8_t)i;

    flash_erase_sector(TEST_SECTOR);
    flash_write(TEST_SECTOR_ADDR, test_data, 256);
    flash_read(TEST_SECTOR_ADDR, read_back, 256);

    return memcmp(test_data, read_back, 256) == 0;
}

static const test_case_t tests[] = {
    {"LED",           test_led},
    {"Accelerometer", test_accelerometer},
    {"Radio",         test_radio},
    {"Flash Storage", test_flash_storage},
};

void run_factory_tests(void)
{
    int passed = 0;
    int total = sizeof(tests) / sizeof(tests[0]);

    printf("=== FACTORY TEST START ===\n");
    for (int i = 0; i < total; i++) {
        bool result = tests[i].test_func();
        printf("[%s] %s\n",
               result ? "PASS" : "FAIL", tests[i].name);
        if (result) passed++;
    }
    printf("=== RESULT: %d/%d PASSED ===\n", passed, total);

    if (passed == total) {
        led_set(LED_GREEN, true);   /* All pass */
    } else {
        led_set(LED_RED, true);     /* Some failed */
    }
}
```

### 8.4 Provisioning and Serial Number Management

```c
/*
 * Provisioning data stored in dedicated Flash page:
 *
 * Offset  Field                 Size
 * 0x00    Magic (0xPROV)        4 bytes
 * 0x04    Serial number         12 bytes (ASCII)
 * 0x10    Hardware revision     2 bytes
 * 0x12    Manufacturing date    4 bytes (Unix timestamp)
 * 0x16    Device certificate    512 bytes (X.509 DER)
 * 0x216   Private key (encrypted) 256 bytes
 * 0x316   Provisioning CRC      4 bytes
 */

typedef struct __attribute__((packed)) {
    uint32_t magic;
    char     serial[12];
    uint16_t hw_revision;
    uint32_t mfg_date;
    uint8_t  certificate[512];
    uint8_t  encrypted_key[256];
    uint32_t crc;
} provisioning_data_t;

bool is_provisioned(void)
{
    const provisioning_data_t *prov =
        (const provisioning_data_t *)PROVISIONING_FLASH_ADDR;
    return (prov->magic == 0x50524F56);  /* "PROV" */
}
```

---

## 9. Fleet Management and Monitoring

### 9.1 Key Metrics to Monitor

| Metric                | Purpose                    | Alert Threshold   |
| --------------------- | -------------------------- | ----------------- |
| Battery voltage       | Predict replacements       | < 3.3V            |
| RSSI / SNR            | Connectivity health        | RSSI < -120 dBm   |
| Uptime / reboot count | Stability indicator        | > 3 reboots/day   |
| Firmware version      | Track rollout progress     | != target version |
| Free Flash / RAM      | Detect memory leaks        | < 10% free        |
| Error counters        | Detect systematic issues   | > 10 errors/hour  |
| Temperature           | Operating range compliance | > 85 C            |

### 9.2 OTA Update Strategy

- **A/B partitioning:** Two firmware slots; boot into whichever was last verified. Failed update rolls back automatically.
- **Delta updates:** Send only the binary diff (e.g., using bsdiff/bspatch). Reduces OTA size by 60-90%.
- **Staged rollout:** Update 1% of fleet, monitor for 24 hours, then 10%, then 100%.
- **Anti-rollback:** Monotonic version counter in OTP/secure storage prevents downgrade attacks.

---

## 10. Regulatory Landscape

### 10.1 Common Certifications

| Certification | Region          | Scope                                  |
| ------------- | --------------- | -------------------------------------- |
| CE            | Europe (EU/EEA) | EMC, safety, radio (RED directive)     |
| FCC           | United States   | Radio emissions, intentional radiators |
| IC            | Canada          | Radio equipment                        |
| MIC/TELEC     | Japan           | Radio equipment                        |
| UL/IEC 62368  | Global          | Product safety (electrical/fire)       |
| RoHS          | EU              | Restriction of hazardous substances    |
| REACH         | EU              | Chemical substance registration        |
| WEEE          | EU              | Waste electronics recycling            |
| IP rating     | Global          | Ingress protection (dust/water)        |
| UN 38.3       | Global          | Lithium battery transport safety       |

### 10.2 CE Marking Process

```html preview title="2 CE Marking Process"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 CE Marking Process</title>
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
      --motion-total: 2800ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>2 CE Marking Process</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-production-and-safety-3-3-title 09-production-and-safety-3-3-desc">
        <title id="09-production-and-safety-3-3-title">2 CE Marking Process</title>
        <desc id="09-production-and-safety-3-3-desc">Steps diagram for 10.2 CE Marking Process illustrating relationships across 1. Identify Directives EMC, LVD, RED (wireless), RoHS, 2. Apply Harmonized Standards EN 55032/55035, EN 62368-1, EN 300 328, 3. Accredited Lab T</desc>
        <defs>
          <pattern id="09-production-and-safety-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-production-and-safety-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-production-and-safety-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-production-and-safety-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-production-and-safety-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-production-and-safety-3-3-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Identify Directives">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Identify Directives</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EMC, LVD, RED (wireless), RoHS</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Apply Harmonized Standards">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apply Harmonized Standards</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EN 55032/55035, EN 62368-1, EN 300</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">328</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Accredited Lab Testing">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Accredited Lab Testing</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Anechoic EMC chamber, safety, RF</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Technical Construction File">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Technical Construction File</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Test reports, schematics, BOM,</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Declaration of Conformity (DoC)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Affix CE Mark &amp; Ship">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Affix CE Mark &amp; Ship</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

---

## 11. Reliability Engineering

### 11.1 MTBF (Mean Time Between Failures)

```
MTBF = Total operating hours / Number of failures

Example:
  1,000 devices running for 8,760 hours (1 year)
  12 failures observed
  MTBF = (1,000 * 8,760) / 12 = 730,000 hours (~83 years)

Component-level MTBF (MIL-HDBK-217):
  Resistor:     500,000,000 hours
  Ceramic cap:  200,000,000 hours
  MCU:           50,000,000 hours
  Electrolytic:   5,000,000 hours  <-- weakest link
  Connector:      1,000,000 hours  <-- if frequently mated
```

### 11.2 Burn-In Testing

Run devices at elevated temperature (85 C) and voltage (10% over-voltage) for 24-168 hours to screen out infant mortality failures. Devices that survive burn-in are statistically more reliable.

```
+----------------------------------------------------------+
|         BATHTUB CURVE (Failure Rate vs. Time)              |
+----------------------------------------------------------+
|                                                            |
|  Failure                                                   |
|  Rate    |\                                        /|      |
|          | \       Useful Life                    / |      |
|          |  \     (constant rate)               /  |      |
|          |   \                                /   |      |
|          |    \______________________________/    |      |
|          |                                        |      |
|          | Infant    |                    | Wear  |      |
|          | Mortality |                    | Out   |      |
|          +---------+-+--------------------+-------+      |
|                                                            |
|          Burn-in screens out early failures                 |
|          (left side of curve)                              |
+----------------------------------------------------------+
```

### 11.3 Accelerated Life Testing (ALT)

Apply stress conditions (temperature, humidity, vibration) beyond normal operating range to predict long-term reliability in a short time:

- **HALT (Highly Accelerated Life Testing):** Find design weaknesses by pushing beyond specification limits.
- **HASS (Highly Accelerated Stress Screening):** Production screening to catch manufacturing defects.
- **Arrhenius model:** Every 10 C increase doubles the failure rate. Testing at 85 C for 1000 hours approximates 10+ years at 25 C.

### 11.4 Watchdog Strategies

```c
/* Multi-level watchdog strategy */

/* Level 1: Hardware watchdog (IWDG -- cannot be disabled) */
void watchdog_init(void)
{
    IWDG->KR = 0x5555;         /* Enable register access */
    IWDG->PR = IWDG_PR_DIV256; /* ~32 second timeout */
    IWDG->RLR = 0xFFF;
    IWDG->KR = 0xCCCC;         /* Start watchdog */
}

void watchdog_feed(void)
{
    IWDG->KR = 0xAAAA;         /* Reload counter */
}

/* Level 2: Software watchdog (task monitoring) */
typedef struct {
    uint32_t last_check_in;
    uint32_t timeout_ms;
    const char *task_name;
} task_monitor_t;

static task_monitor_t monitors[] = {
    {0, 5000,  "sensor_task"},
    {0, 10000, "radio_task"},
    {0, 30000, "cloud_task"},
};

void task_check_in(int task_id)
{
    monitors[task_id].last_check_in = HAL_GetTick();
}

void watchdog_supervisor_task(void *arg)
{
    while (1) {
        bool all_healthy = true;
        uint32_t now = HAL_GetTick();

        for (int i = 0; i < NUM_MONITORS; i++) {
            if (now - monitors[i].last_check_in >
                monitors[i].timeout_ms) {
                printf("WATCHDOG: %s timed out!\n",
                       monitors[i].task_name);
                all_healthy = false;
            }
        }

        if (all_healthy) {
            watchdog_feed();  /* Only feed HW WDG if all tasks healthy */
        }
        /* If any task is stuck, HW watchdog will reset the system */

        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}
```

---

## 12. Putting It All Together: Production Checklist

```
Pre-Production:
  [ ] MCU selected with adequate Flash/RAM/peripherals
  [ ] BOM cost within target at production volume
  [ ] Second-source components identified for critical parts
  [ ] PCB designed with proper decoupling, ground plane, test points
  [ ] Pre-compliance EMC scan passed
  [ ] Secure boot chain implemented and tested
  [ ] OTA update mechanism tested (including rollback)
  [ ] Factory test firmware written and validated

Certification:
  [ ] EMC testing passed (CE/FCC)
  [ ] Safety testing passed (UL/IEC 62368)
  [ ] Radio certification obtained (if wireless)
  [ ] RoHS/REACH compliance documented
  [ ] Battery transport certification (UN 38.3 if lithium)
  [ ] Functional safety assessment (if applicable)

Manufacturing:
  [ ] Programming jig designed and tested
  [ ] Factory test yield > 95%
  [ ] Provisioning system operational (serial numbers, keys)
  [ ] Production log database set up
  [ ] Burn-in test protocol defined

Post-Launch:
  [ ] Fleet monitoring dashboard operational
  [ ] OTA update pipeline tested end-to-end
  [ ] Customer support procedures documented
  [ ] Field failure analysis process defined
  [ ] MTBF tracking initiated
```

---

## Interview Questions

**Q1: What factors do you consider when selecting an MCU for a new product?**
Core architecture and performance, Flash/RAM for firmware and OTA, required peripherals (UART, SPI, I2C, ADC), built-in connectivity (WiFi, BLE), low-power modes and sleep current, security features (TrustZone, crypto), ecosystem maturity (SDK, RTOS ports, community), supply chain (availability, second sources, lead time), unit cost at volume, and package options for PCB assembly.

**Q2: How do you estimate battery life for an IoT device?**
Create a power profile by measuring current draw in each operating mode (sleep, active, transmit). Calculate average current using the duty cycle: sum of (current \* time) for each mode divided by total cycle time. Divide battery capacity (mAh) by average current (mA) to get hours. Derate by 15-20% for battery aging and self-discharge.

**Q3: What is secure boot and why is it important for embedded devices?**
Secure boot is a chain of trust where each boot stage cryptographically verifies the signature of the next stage before executing it. The root of trust is anchored in immutable ROM or OTP fuses. It prevents execution of tampered or unauthorized firmware, protecting against malware injection, IP theft, and counterfeit devices.

**Q4: Explain the difference between SIL and ASIL.**
SIL (Safety Integrity Level, IEC 61508) is a general functional safety standard with levels 1-4 based on target probability of dangerous failure per hour. ASIL (Automotive Safety Integrity Level, ISO 26262) is automotive-specific with levels A-D, determined by severity, exposure, and controllability of hazards. ASIL D roughly maps to SIL 3 in terms of rigor.

**Q5: How do you handle EMC compliance in a product design?**
Design the PCB with proper ground planes, decoupling capacitors close to IC power pins, controlled impedance for high-speed traces, and ferrite beads on clock lines. Use spread-spectrum clocking to reduce peak emissions. Add TVS diodes on external interfaces for ESD protection. Perform pre-compliance testing with near-field probes before expensive lab testing. Shield sensitive circuits if needed.

**Q6: Describe a hardware-in-the-loop (HIL) test setup for embedded firmware.**
A test host (PC running pytest or Robot Framework) connects to the DUT via serial/USB. The host sends commands, reads responses, and optionally controls signal generators to simulate sensor inputs. GPIO monitoring verifies output states. A power analyzer measures consumption. The test suite exercises all firmware features against real hardware, catching timing and peripheral interaction bugs that unit tests miss.

**Q7: What is the purpose of factory test firmware?**
Factory test firmware is a separate image flashed during manufacturing that exercises every hardware component: LEDs, buttons, sensors, radio, Flash storage, and interfaces. It runs automated tests and reports pass/fail via serial or LED indication. It screens out assembly defects (cold solder joints, missing components) before shipping. Results are logged with the device serial number for traceability.

**Q8: How would you implement an A/B firmware update scheme?**
Partition Flash into two equal firmware slots (A and B) plus a boot metadata sector. The bootloader reads metadata to determine which slot is active. During OTA, write the new firmware to the inactive slot, update metadata to mark it as pending, and reboot. The bootloader starts the new firmware; if it reports success, the slot is confirmed. If the new firmware fails to boot (watchdog reset), the bootloader reverts to the previous slot.

**Q9: What is MISRA C and why is it used in safety-critical firmware?**
MISRA C is a set of coding guidelines for the C language that restrict language features prone to causing defects: undefined behavior, pointer arithmetic, implicit type conversions, dynamic memory allocation, and recursion. It is required or recommended by IEC 61508, ISO 26262, and other safety standards to produce more predictable, analyzable, and testable code.

**Q10: How do you protect firmware intellectual property on a shipped device?**
Disable JTAG/SWD debug ports via option bytes or fuses. Enable Flash read-out protection (RDP Level 2 on STM32). Encrypt firmware updates with AES-GCM using keys stored in a secure element. Use secure boot to prevent running unauthorized code. Consider code obfuscation for interpreted code. Store sensitive algorithms in a secure enclave (TrustZone).

**Q11: What is burn-in testing and what does it catch?**
Burn-in testing operates devices at elevated temperature (typically 85 C) and voltage for 24-168 hours to accelerate infant mortality failures. It catches early-life defects: marginal solder joints, weak semiconductor junctions, contamination-related failures, and components with manufacturing defects that would fail within the first few weeks of normal use.

**Q12: Describe the key differences between CE and FCC certification.**
CE (Conformite Europeenne) is self-declared: the manufacturer assesses conformity against EU directives, creates a Declaration of Conformity, and affixes the CE mark. FCC requires equipment authorization: either Supplier's Declaration of Conformity (SDoC) for unintentional radiators or Certification by an accredited lab for intentional radiators (WiFi, BLE). CE covers EMC + safety + radio, while FCC focuses primarily on radio emissions.

**Q13: How do you approach power management in a battery-powered IoT device?**
Identify the lowest sleep mode that retains necessary state (RTC, RAM, wake sources). Minimize active time by pre-computing and batching operations. Disable all unused peripherals and clock gates. Use DMA instead of CPU polling. Choose efficient voltage regulators (switching for high current, LDO for low noise). Schedule transmissions to minimize radio-on time. Measure actual current with a micro-ammeter to validate estimates.

**Q14: What is the role of a watchdog timer in production firmware?**
The hardware watchdog timer resets the MCU if firmware stops feeding it within the timeout period, recovering from infinite loops, deadlocks, and hard faults. In production firmware, implement a multi-level watchdog: the hardware watchdog is fed only by a supervisor task, and the supervisor only feeds it when all monitored application tasks have checked in within their deadlines. This catches both whole-system hangs and individual task failures.

**Q15: How do you manage device provisioning at scale (100K+ units)?**
Use a provisioning server that generates unique identities: serial numbers, X.509 device certificates, and encrypted private keys. The programming jig flashes the provisioning data into a dedicated Flash page during manufacturing. Each device's identity is registered in a cloud device registry (AWS IoT Core, Azure IoT Hub). Use a secure element to store private keys, preventing extraction. Log every provisioned device with timestamp and test results for traceability and warranty tracking.
