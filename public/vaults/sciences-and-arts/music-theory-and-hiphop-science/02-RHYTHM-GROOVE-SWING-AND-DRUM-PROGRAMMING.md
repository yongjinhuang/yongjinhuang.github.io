# Rhythm Engineering, Groove, Swing & Drum Programming

> **Module Goal**: Master the temporal engine of modern music—from `4/4` ring buffers, BPM millisecond math, and the `2 & 4` backbeat snare to Boom-Bap, Trap triplet hi-hats, UK Drill `3+3+2` bounce, Roland TR-808 sub-bass physics, and the J Dilla / D'Angelo micro-timing revolution ("drunk drums" and playing behind the beat).

---

## 1. Discrete Time Architecture: Bars, BPM & the 16-Slot Ring Buffer

Harmony colors the room, **rhythm moves the body**. As legendary bassist Victor Wooten teaches: if you play a "wrong" pitch with rock-solid rhythmic pocket, listeners hear bold jazz tension; if you play the "right" pitch `60 ms` out of pocket, the band falls apart.

### 1.1 `4/4` Time, BPM & Pulses Per Quarter Note (`PPQN`)

Over `95%` of hip-hop, R&B, funk, soul, house, and pop runs in **`4/4` time** (*common time*):
- Each **Bar (Measure)** contains **4 quarter-note beats** (`Beat 1, Beat 2, Beat 3, Beat 4`).
- Subdividing each quarter note by `4` yields a **16-slot circular ring buffer per bar** (**16th notes**), counted aloud by musicians and studio producers as:
  $$\texttt{| 1  e  \&  a | 2  e  \&  a | 3  e  \&  a | 4  e  \&  a |}$$
  *(0-indexed slots `0..15`: Quarter-note downbeats sit at `0, 4, 8, 12`; Eighth-note off-beats `"&"` sit at `2, 6, 10, 14`; Sixteenth-note subdivisions `"e"` and `"a"` sit at odd indices `1, 3, 5, 7, 9, 11, 13, 15`.)*
- Under the hood, hardware sequencers and DAWs subdivide each quarter note even further into **ticks** measured in **`PPQN` (Pulses Per Quarter Note)**:
  - **Vintage Akai MPC60 / MPC3000**: `96 PPQN` (`24` discrete ticks per 16th note; at `90 BPM`, `1 tick` $\approx 6.94\text{ ms}$).
  - **Modern DAWs (Ableton, Logic, FL Studio)**: `96` to `960 PPQN` (sub-millisecond resolution).

### 1.2 Exact Tempo-to-Millisecond Equations

Given tempo $B$ in **Beats Per Minute (`BPM`)**, every rhythmic subdivision converts directly into milliseconds (which is also how mix engineers set exact compressor release times and delay throws!):

$$T_{1/4} = \frac{60,000}{B}\text{ ms}, \qquad T_{1/8} = \frac{30,000}{B}\text{ ms}, \qquad T_{1/16} = \frac{15,000}{B}\text{ ms}, \qquad T_{\text{bar}} = \frac{240,000}{B}\text{ ms}$$

When dividing a beat by **`3` instead of `2` (Triplets)**, three triplet notes occupy the exact duration of two straight notes ($T_{\text{triplet}} = \frac{2}{3} T_{\text{straight}}$):

$$T_{1/8\text{T}} = \frac{20,000}{B}\text{ ms} \quad (\text{3 per beat}), \qquad T_{1/16\text{T}} = \frac{10,000}{B}\text{ ms} \quad (\text{6 per beat})$$

| Genre / Subgenre | Typical BPM Window | Snare / Clap Anchor | $1\text{ Beat}$ ($T_{1/4}$) | $1\text{ Sixteenth}$ ($T_{1/16}$) | Signature Rhythmic Feel |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Lo-Fi / Chillhop** | `70 - 85 BPM` | Beats `2` & `4` | `706 - 857 ms` | `176 - 214 ms` | Lazy, dusty, heavy swing + late snare drag |
| **90s East Coast Boom-Bap** | `86 - 96 BPM` | Beats `2` & `4` | `625 - 698 ms` | `156 - 174 ms` | Optimal human neck-nod resonant frequency (`approx. 1.5 Hz`) |
| **West Coast G-Funk / Neo-Soul** | `90 - 102 BPM` | Beats `2` & `4` | `588 - 667 ms` | `147 - 167 ms` | Deep laid-back pocket behind the beat |
| **House / Four-on-the-Floor** | `120 - 128 BPM` | Kick `1,2,3,4`; Clap `2,4` | `469 - 500 ms` | `117 - 125 ms` | Continuous hypnotic dancefloor propulsion |
| **Modern Atlanta Trap** | `130 - 160 BPM` *(Half-Time)* | **Beat `3`** (`70 BPM` feel) | `375 - 462 ms` | `94 - 115 ms` | Slow `65-80 BPM` body bounce + rapid `1/16T` & `1/32` hi-hat rolls |
| **UK / Brooklyn Drill** | `140 - 145 BPM` *(Half-Time)* | **Beat `3` (Bar 2: `3-&` / `4`)** | `414 - 429 ms` | `103 - 107 ms` | Syncopated `3+3+2` hi-hat skip + sliding 808 glides |

### 1.3 Why the Backbeat Snare on Beats `2` & `4` Changed World Music

If you play a traditional European military march or classical waltz to a room of untrained listeners, people clap on **Beats `1` and `3`**—reinforcing the heavy gravitational downbeat, which feels square, formal, and stationary.

Black American gospel, blues, jazz, R&B, funk, rock, and hip-hop flipped gravity upside down by locking a loud, cracking **backbeat snare or handclap onto Beats `2` and `4`** (indices `4` and `12` of `0..15`):
1. **Beat `1` (Kick Drum)** drops physical weight into your chest/feet.
2. **Beat `2` (Snare Crack)** snaps your head forward and resets tension.
3. **Around Beat `3` (`2-a`, `3`, or `3-&`)**, the Kick Drum is now liberated from marching rigidly on `3`—it can jump onto **syncopated off-beats** (`syncopation` = stressing weak off-beat slots while leaving strong beats empty!), surprising the ear before **Beat `4` (Snare Crack)** catches you cleanly!

---

## 2. Step-Sequencer Blueprints: Boom-Bap vs. Trap vs. UK Drill

Read the grids below like 16-bit bitmasks (`X` = hard velocity `105-127`; `o` = medium velocity `70-85`; `g` = quiet **ghost note** `25-45`; `.` = silent rest).

### 2.1 Golden-Era 90s Boom-Bap (`90 BPM` — DJ Premier / Pete Rock / J Dilla DNA)

Notice two secrets that separate real Boom-Bap ("**Boom**" = Kick, "**Bap**" = Snare) from flat beginner loops:
- **Velocity-Alternating Hi-Hats (`X . o .`)**: Real drummers strike downbeats harder with the shoulder of the stick (`X`) and off-beats softer with the tip (`o`). Uniform `100%-100%-100%` velocity instantly screams "cheap MIDI."
- **Ghost Kicks (`g`) & Syncopated `3-&` Kick**: A quiet ghost kick right before the snare (`slot 3` = `1-a`) or right before Bar 2 (`slot 15` = `4-a`) acts like a coiled spring launching into the main hit (`ba-BOOM` / `ba-BAP`)!

```text
90 BPM Boom-Bap (1 Bar = 16 Sixteenth-Note Slots, Swing = 58%-62%):
Slot Index:   00 01 02 03 | 04 05 06 07 | 08 09 10 11 | 12 13 14 15
Count:         1  e  &  a |  2  e  &  a |  3  e  &  a |  4  e  &  a
--------------------------------------------------------------------
Closed Hat:    X  .  o  . |  X  .  o  . |  X  .  o  . |  X  .  o  .
Snare:         .  .  .  . |  X  .  .  g |  .  g  .  . |  X  .  .  .
Kick Drum:     X  .  .  g |  .  .  .  . |  o  .  X  . |  .  .  .  g
```

### 2.2 Modern Half-Time Atlanta Trap (`140 BPM` — Metro Boomin / Southside DNA)

Why do Trap producers set FL Studio to **`140 BPM`** when rappers nod their heads at **`70 BPM`**?
- In **Half-Time**, 2 bars of `140 BPM` (`32` grid slots) function like 1 slow bar of `70 BPM`: instead of snares on `2` & `4`, the razor-sharp clap/snare lands on **Beat `3` of each bar** (`slot 08` and `slot 24`).
- Meanwhile, the `140 BPM` clock gives you crisp grid lines for **steady 8th-note hi-hats** interrupted by **triplet rolls (`[ttt]`, 3 hits in the space of 2 slots)** and **32nd-note ratchets (`r`, 2 hits inside 1 slot)**—often pitched down by `2` to `5` semitones right before the clap hits!

```text
140 BPM Half-Time Trap (2 Bars = 32 Slots; [ttt] = 1/16-Triplet Roll, r = 1/32 Roll):
Bar 1 Count:   1  e  &  a |  2  e  &  a |  3  e  &  a |  4  e  &  a
--------------------------------------------------------------------
Hi-Hat:        X  .  o  . |  X  .[ttt]  |  X  .  o  . |  X  r  o  .
Clap/Snare:    .  .  .  . |  .  .  .  . |  X  .  .  . |  .  .  .  o
808 + Kick:    X  .  .  . |  .  .  X  . |  .  .  .  . |  .  .  X  .

Bar 2 Count:   1  e  &  a |  2  e  &  a |  3  e  &  a |  4  e  &  a
--------------------------------------------------------------------
Hi-Hat:        X  .  o  . |  X  .  o  . |  X  .[ttt]  |  X  r  r  .
Clap/Snare:    .  .  .  . |  .  .  .  g |  X  .  .  . |  .  o  .  .
808 + Kick:    X  .  .  . |  .  X  .  . |  .  .  .  X |  .  .  .  .
```

### 2.3 UK / Brooklyn Drill (`142 BPM` — 808 Melo / Pop Smoke DNA)

Drill looks identical to Trap in BPM (`140-145 BPM`), yet feels completely different because of two structural mutations:
1. **The `3 + 3 + 2` ("Tresillo") Hi-Hat Bounce**: Instead of steady `+2` eighth-note hi-hats (`0, 2, 4, 6`), Drill accents step offsets **`+3, +3, +2`** (`slots 0, 3, 6` in the first half-bar, repeating `8, 11, 14` in the second half-bar)—an ancient Afro-Cuban / dancehall polyrhythm (`3 + 3 + 2 = 8`) wired into dark London hi-hats!
2. **Shifted Bar-2 Snare (`Beat 3` -> `Beat 3-&` or `Beat 4`)**: While Trap anchors snares reliably on Beat `3` of both bars, Drill frequently delays the second snare to **slot `10` (`3-&`) or slot `12` (`Beat 4`)**, creating a lurching, off-balance adrenaline rush beneath pitch-gliding 808s.

```text
142 BPM UK/NY Drill (1 Bar = 16 Slots; Notice 3+3+2 Hat Spacing: 0 -> 3 -> 6 | 8 -> 11 -> 14):
Slot Index:   00 01 02 03 | 04 05 06 07 | 08 09 10 11 | 12 13 14 15
Count:         1  e  &  a |  2  e  &  a |  3  e  &  a |  4  e  &  a
--------------------------------------------------------------------
Drill Hat:     X  .  g  X |  .  .  X  . |  X  .  g  X |  .  .  X  g
Rim / Snare:   .  .  .  . |  .  .  .  . |  X  .  .  . |  .  .  o  .   (Bar 2 shifts X -> slot 10/12!)
Sliding 808:   X  .  .  . |  .  .  .  . |  .  .  X  . |  .  /G \F .   (/G \F = Octave Glide!)
```

---

## 3. Physics & Mix Engineering of the Roland TR-808 Sub-Bass

In modern hip-hop and R&B, the **808** is simultaneously a percussion drum AND the lead bass instrument. Understanding its three-stage acoustic envelope explains why amateur 808s either clip into muddy distortion or vanish completely on AirPods and iPhones:

1. **Stage 1 — Exponential Pitch-Drop Transient (`0 to 35 ms`)**: A real TR-808 circuit (and modern Spinz/Zay 808 samples) does not start at `45 Hz`. Its oscillator starts `1.5` to `2` octaves higher (`140 to 220 Hz`) and sweeps exponentially down to the target bass note inside `25 to 35 ms`. That rapid downward frequency chirp creates a crisp mid-bass "knock" that cuts through the mix before the sub-wave settles.
2. **Stage 2 — Sub-Bass Fundamental (`35 to 65 Hz`, `40 to 1,200 ms`)**: A nearly pure low-frequency wave carrying `70%+` of the track's total electrical voltage/headroom.
   - **The Producer's Sweet-Spot Key Window (`D#1` to `A1`, `38.9 Hz` to `55.0 Hz`)**: Below `35 Hz` (`C1 = 32.7 Hz`), club and car subwoofers lose efficiency and waste headroom on inaudible air movement; above `65 Hz` (`C2 = 65.4 Hz`), the bass sounds boxy and loses deep chest rumble. That is why so many hip-hop hits are written or transposed into **`E minor`, `F minor`, `F# minor`, or `G minor`**—their root `1` sits right between **`41.2 Hz` and `49.0 Hz`**!
3. **Stage 3 — Harmonic Saturation & the "Missing Fundamental" Illusion (`100 to 350 Hz`)**: Phone speakers physically cannot reproduce `45 Hz`. Yet when you play a Kendrick Lamar or Metro Boomin track on a phone, your brain still hears the exact `45 Hz` pitch! Why? Applying subtle **soft-clipping or tube/tape saturation** ($y = \tanh(g \cdot x)$) adds $2f_0, 3f_0, 4f_0$ harmonics (`90 Hz, 135 Hz, 180 Hz`). The human auditory cortex measures the **`45 Hz` spacing** between those upper harmonics and psychoacoustically synthesizes the missing `45 Hz` fundamental inside your perception!

### Three Mandatory 808 Hygiene Rules

- **Rule 1 — Tune Every 808 Sample to Pitch Class**: Not all 808 `.wav` samples are recorded on `C`! Check the sample's fundamental via a spectrum analyzer/tuner first, calibrate root key in your sampler, and play notes strictly from the song's scale (usually chord roots + fifths + octave jumps).
- **Rule 2 — Monophonic Voice + Legato Portamento (`Glide`)**: Set your 808 sampler to **`Mono / Polyphony = 1`**. If two `45 Hz` 808 tails overlap at different pitches (`F1` + `G1`), they beat violently at $\lvert 49.0 - 43.65 \rvert = 5.35\text{ Hz}$, turning your low end into mud. Enabling `50 to 90 ms` **Portamento/Glide** slides pitch smoothly when notes overlap—creating the signature UK Drill octave swoop!
- **Rule 3 — Kick vs. 808 Phase Separation**: When a punchy Kick (`55-90 Hz`) fires at the exact millisecond as an 808 (`45 Hz`), their waveforms can sum past `0 dBFS` (clipping) or cancel out (`180°` out of phase, making the bass *quieter* when the kick hits!). Fix it with **Sidechain Ducking** (ducking the 808 volume by `-4 to -8 dB` for `35 ms` only while the kick transient punches through) or choosing a short `60 ms` kick paired with a slightly softened `15 ms` 808 attack.

---

## 4. Swing, Pocket & the J Dilla / D'Angelo "Drunk Drums" Revolution

Program the Boom-Bap grid from Section 2.1 with `0.0 ms` timing error (`100%` straight quantization), and it sounds polite, flat, and lifeless. Why? Because **groove lives in the micro-timing deviations between `5 ms` and `35 ms`**.

```html preview title="Swing, Pocket & the J Dilla / D'Angelo 'Drunk Drums' Re"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Swing, Pocket &amp; the J Dilla / D&#x27;Angelo &#x27;Drunk Drums&#x27; Re</title>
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
    <p class="eyebrow">Architecture · Sciences And Arts</p>
    <h1>Swing, Pocket &amp; the J Dilla / D&#x27;Angelo &#x27;Drunk Drums&#x27; Re</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 756" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-rhythm-groove-swing-and-drum-prog-0-title 02-rhythm-groove-swing-and-drum-prog-0-desc">
        <title id="02-rhythm-groove-swing-and-drum-prog-0-title">Swing, Pocket &amp; the J Dilla / D&#x27;Angelo &#x27;Drunk Drums&#x27; Re</title>
        <desc id="02-rhythm-groove-swing-and-drum-prog-0-desc">Architecture diagram for 4. Swing, Pocket &amp; the J Dilla / D'Angelo &quot;Drunk Drums&quot; Re illustrating relationships across Rigid Master Clock (50% Straight Grid) Even and Odd 16th Notes Spaced Equally (1:1 Ratio), Classic Rog</desc>
        <defs>
          <pattern id="02-rhythm-groove-swing-and-drum-prog-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-rhythm-groove-swing-and-drum-prog-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-rhythm-groove-swing-and-drum-prog-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-rhythm-groove-swing-and-drum-prog-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-rhythm-groove-swing-and-drum-prog-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-rhythm-groove-swing-and-drum-prog-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 478,148 V 168 H 482 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-0-arrow)"/>
        <path class="dd-line-accent" d="M 486,312 V 326 Q 486,332 480,332 H 480 Q 474,332 474,338 V 376" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 422,476 V 488 Q 422,496 414,496 H 228 Q 220,496 220,504 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,476 V 504 Q 470,512 478,512 H 484 Q 492,512 492,520 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-0-arrow)"/>
        <path class="dd-line-muted" d="M 518,476 V 520 Q 518,528 526,528 H 738 Q 746,528 746,536 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 486,312 V 326 Q 486,332 480,332 H 480 Q 474,332 474,338 V 376"/>
        <rect class="dd-mask" x="490" y="184" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="540" y="193" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UNIFORM DELAY O…</text>
        <rect class="dd-mask" x="482" y="348" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="530" y="357" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DISABLE GLOBAL…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Rigid Master Clock (50% Straight Grid)">
          <rect class="dd-mask" x="376" y="48" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="48" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rigid Master Clock (50%</text>
          <text class="dd-txt-ink" x="478" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Straight Grid)</text>
          <text class="dd-txt-muted" x="478" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Even and Odd 16th Notes Spaced</text>
          <text class="dd-txt-muted" x="478" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Equally (1:1 Ratio)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Classic Roger Linn MPC Swing (54% to 66.7%)">
          <rect class="dd-mask" x="368" y="212" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="212" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Classic Roger Linn MPC Swing</text>
          <text class="dd-txt-ink" x="482" y="266" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(54% to 66.7%)</text>
          <text class="dd-txt-muted" x="482" y="284" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Even 16ths Stay on Grid, Odd 16ths</text>
          <text class="dd-txt-muted" x="482" y="297" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(e and a) Delayed Uniformly</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: J Dilla and Questlove Voodoo Micro-Timing">
          <rect class="dd-mask" x="376" y="376" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="376" width="204" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="382" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="391" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="478" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">J Dilla and Questlove</text>
          <text class="dd-txt-ink" x="478" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Voodoo Micro-Timing</text>
          <text class="dd-txt-muted" x="478" y="448" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Uncoupled Polyrhythmic Offsets</text>
          <text class="dd-txt-muted" x="478" y="461" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Across Separate Drum Voices</text>
          <text class="dd-wm-accent" x="572" y="470" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Hi-Hats: Quintuplet Swing (approx. 60%), Snare: Dragged Late (+15 to +3">
          <rect class="dd-mask" x="112" y="572" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="112" y="572" width="216" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="120" y="578" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="136" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="220" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hi-Hats: Quintuplet Swing</text>
          <text class="dd-txt-ink" x="220" y="626" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(approx. 60%)</text>
          <text class="dd-txt-muted" x="220" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Slightly Ahead (-6 to -10 ms)</text>
          <text class="dd-txt-muted" x="220" y="657" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for Forward Urgency</text>
          <rect class="dd-mask" x="368" y="572" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="572" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="484" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snare: Dragged Late (+15 to</text>
          <text class="dd-txt-ink" x="484" y="626" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">+32 ms)</text>
          <text class="dd-txt-muted" x="484" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elastic Neck-Snap Crack Behind Beats</text>
          <text class="dd-txt-muted" x="484" y="657" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2 and 4</text>
          <rect class="dd-mask" x="640" y="572" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="640" y="572" width="212" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="648" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="662" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="746" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kick: Tipsy Human Wobble</text>
          <text class="dd-txt-ink" x="746" y="626" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(+8 to +22 ms)</text>
          <text class="dd-txt-muted" x="746" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stumbles Warmly Yet Resolves</text>
          <text class="dd-txt-muted" x="746" y="657" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cleanly on Bar 1</text>
        </g>
        <line class="dd-rule" x1="40" y1="704" x2="920" y2="704" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="720" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="732" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="732" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 4.1 Exact Math of MPC Swing Percentage (`50%` to `75%`)

On an Akai MPC (and inside Ableton / Logic groove templates), **16th-Note Swing $S\%$** pairs every two consecutive 16th notes inside an 8th-note window ($T_{1/8} = 2 \cdot T_{1/16}$):
- The **first (even) 16th note** (`1, &, 2, & ...`, indices `0, 2, 4, 6...`) remains **pinned at $0\text{ ms}$**.
- The **second (odd) 16th note** (`e` and `a`, indices `1, 3, 5, 7...`) is **delayed** so it occurs $S\%$ of the way through the 8th-note pair:

$$t_{\text{odd}}(S) = \frac{S}{100} \cdot T_{1/8}, \qquad \Delta t_{\text{delay}}(S) = \left(\frac{S - 50}{100}\right) \cdot \frac{30,000}{\text{BPM}} \text{ ms}$$

| Swing Setting $S\%$ | Long : Short Ratio | Delay $\Delta t$ at `90 BPM` | Perceptual Groove Character |
| :---: | :---: | :---: | :--- |
| **`50.0%`** | $1.00 : 1$ (`1:1`) | `0.0 ms` | Dead-straight binary machine grid (Kraftwerk, straight Trap 8ths) |
| **`54% - 57%`** | $\approx 1.25 : 1$ | `+13.3 to +23.3 ms` | Subtle "human pocket"—feels tight yet organic without sounding "swung" |
| **`60.0%`** | **$3 : 2$ (`Quintuplet`)** | **`+33.3 ms`** | **"Golden In-Between" Quintuplet Bounce**—neither straight nor triplet shuffle! |
| **`62% - 64%`** | $\approx 1.70 : 1$ | `+40.0 to +46.7 ms` | Classic 90s MPC Boom-Bap & House head-nod sweet spot |
| **`66.7%`** | **$2 : 1$ (`Triplet`)** | **`+55.6 ms`** | Pure jazz shuffle / blues triplet swing (`hum-pty dump-ty` gallop) |

### 4.2 How J Dilla, Questlove & D'Angelo Broke the Grid ("Dilla Time")

Standard MPC swing still has a telltale mechanical flaw: **every instrument shares the exact same swing percentage**, so when an odd 16th kick and hi-hat fire together, they still land with `0 ms` delta.

In the late 1990s and 2000—across Slum Village's *Fantastic, Vol. 2*, Common's *Like Water for Chocolate*, D'Angelo's masterpiece ***Voodoo*** (co-piloted by drummer **Questlove** and bassist **Pino Palladino** studying Dilla's tapes at Electric Lady Studios), and Dilla's *Donuts*—**J Dilla** turned MPC3000 quantization **completely OFF** and engineered **layered micro-timing friction** (analyzed extensively in Dan Charnas's *Dilla Time*):

1. **Conflicting Subdivision Feels Running in Parallel**: Dilla would play straight or subtly rushed hi-hats (`50%-54%`) **on top of** deeply swung kicks (`60%-64%`), forcing straight binary time and swung quintuplet/triplet time to rub against each other inside the same `667 ms` beat!
2. **The Laid-Back Snare Drag (`+15 to +35 ms` Behind `2` & `4`)**: When your brain predicts a snare on Beat `2` at `666.7 ms` and the snare arrives **`24 ms` late** at `691 ms` (sometimes layered with an early `-8 ms` rimshot or finger-snap creating a crunchy *flam*), your motor cortex leans forward into that tiny vacuum—making the snare hit feel twice as heavy without turning up the volume!
3. **Pino Palladino's Pillow Bass Delay**: On D'Angelo's *Untitled (How Does It Feel)* and *Playa Playa*, bassist Pino Palladino intentionally plucked bass notes **`+20 to +40 ms` behind Questlove's already laid-back kick drum**—turning kick + bass into a wide, warm rolling wave (`KICK-uh-BASS`) rather than a sharp transient spike.

```html preview title="2 How J Dilla, Questlove & D'Angelo Broke the Grid"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 How J Dilla, Questlove &amp; D&#x27;Angelo Broke the Grid</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Sciences And Arts</p>
    <h1>2 How J Dilla, Questlove &amp; D&#x27;Angelo Broke the Grid</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 476" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-rhythm-groove-swing-and-drum-prog-1-title 02-rhythm-groove-swing-and-drum-prog-1-desc">
        <title id="02-rhythm-groove-swing-and-drum-prog-1-title">2 How J Dilla, Questlove &amp; D&#x27;Angelo Broke the Grid</title>
        <desc id="02-rhythm-groove-swing-and-drum-prog-1-desc">Sequence diagram for 4.2 How J Dilla, Questlove &amp; D'Angelo Broke the Grid (&quot;Dil illustrating relationships across Master Grid (Beat 2 = 667 ms), Hi-Hat (Urgent Top Layer), Kick Drum (Loose Human Pulse), Snare (Laid-Back </desc>
        <defs>
          <pattern id="02-rhythm-groove-swing-and-drum-prog-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-rhythm-groove-swing-and-drum-prog-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-rhythm-groove-swing-and-drum-prog-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-rhythm-groove-swing-and-drum-prog-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-rhythm-groove-swing-and-drum-prog-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-rhythm-groove-swing-and-drum-prog-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="108" x2="290" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="470" y1="108" x2="470" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="650" y1="108" x2="650" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="830" y1="108" x2="830" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Hi-Hat to Master Grid">
          <line class="dd-line-accent" x1="290" y1="152" x2="110" y2="152" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow-accent)"/>
          <rect class="dd-mask" x="138" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="142" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LANDS SLIGHTLY AHEA…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Master Grid to Master Grid">
          <path class="dd-line-link" d="M 110 200 H 146 V 224 H 112" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow-link)"/>
          <rect class="dd-mask" x="154" y="206" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="212" y="215" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXACT MATHEMATICAL…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Master Grid to Kick Drum">
          <line class="dd-line-link" x1="110" y1="256" x2="470" y2="256" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow-link)"/>
          <rect class="dd-mask" x="138" y="237" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="246" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GHOST/SYNCOPATED KI…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Master Grid to Snare">
          <line class="dd-line-link" x1="110" y1="304" x2="650" y2="304" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow-link)"/>
          <rect class="dd-mask" x="138" y="285" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="294" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BACKBEAT SNARE DRAG…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Snare to Soul Bass">
          <line class="dd-line-muted" x1="650" y1="352" x2="830" y2="352" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow)"/>
          <rect class="dd-mask" x="678" y="333" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="740" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BASS NOTE BLOOMS RI…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="40" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="48" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="64" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Master Grid</text>
        <text class="dd-txt-muted" x="110" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Beat 2 = 667 ms</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="220" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="228" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="242" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hi-Hat</text>
        <text class="dd-txt-muted" x="290" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Urgent Top Layer</text>
        <rect class="dd-mask" x="400" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="400" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="408" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="422" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="470" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kick Drum</text>
        <text class="dd-txt-muted" x="470" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Loose Human Pulse</text>
        <rect class="dd-mask" x="580" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="588" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="602" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="650" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snare</text>
        <text class="dd-txt-muted" x="650" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Laid-Back Crack</text>
        <rect class="dd-mask" x="760" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="760" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="768" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="782" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="830" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Soul Bass</text>
        <text class="dd-txt-muted" x="830" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Warm Pillow</text>
        <line class="dd-rule" x1="40" y1="424" x2="920" y2="424" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="440" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="456" x2="68" y2="456" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="459" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="456" x2="212" y2="456" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="459" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="456" x2="352" y2="456" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-rhythm-groove-swing-and-drum-prog-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="459" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 4.3 Python Micro-Timing Lab: Computing Straight vs. MPC Swing vs. Dilla Pocket

You can model and inspect exact millisecond onset schedules for a 1-bar `90 BPM` groove in 25 lines of Python:

```python
def bar_pocket_schedule(bpm: float = 90.0, swing_pct: float = 60.0):
    t_16th = 15_000.0 / bpm          # 166.67 ms at 90 BPM
    t_8th = 2.0 * t_16th             # 333.33 ms at 90 BPM
    swing_delay = ((swing_pct - 50.0) / 100.0) * t_8th

    events = []
    for slot in range(16):
        grid_ms = slot * t_16th
        is_odd = (slot % 2 == 1)

        # 1. 8th-note Hi-Hats: pushed -6 ms ahead of the grid for crisp urgency
        if slot % 2 == 0:
            events.append(("Hi-Hat", slot, round(grid_ms - 6.0, 1)))
        # 2. Snare on Beats 2 & 4 (slots 4 and 12): dragged +24 ms behind grid
        if slot in (4, 12):
            events.append(("Snare ", slot, round(grid_ms + 24.0, 1)))
        # 3. Kick on 1 (0), ghost 1-a (3), syncopated 3-& (10) with 60% quintuplet swing
        if slot in (0, 3, 10):
            kick_ms = grid_ms + (swing_delay if is_odd else 4.0)
            events.append(("Kick  ", slot, round(kick_ms, 1)))
    return events

for voice, slot, ms in bar_pocket_schedule(90.0, 60.0):
    print(f"Slot {slot:02d} | {voice} | Onset = {ms:6.1f} ms (Grid = {slot * 166.67:6.1f} ms)")
```

---

## 5. Drum Sound Design: Breakbeat Layering & Polyrhythmic Cross-Rhythms

Even with great timing, thin stock drum samples sound like toy keyboards unless you understand **acoustic transient layering** and **cross-rhythmic tension**.

### 5.1 Breakbeat DNA & `Transient + Body + Tail` Drum Layering

Before drum machines dominated, hip-hop's drums came from slicing 4-bar solo drum breaks off 1968–1974 funk vinyl—above all Clyde Stubblefield on James Brown's ***Funky Drummer*** (`1970`), Gregory Coleman on The Winstons' ***Amen, Brother*** (`1969`), The Honey Drippers' ***Impeach the President*** (`1973`), and Led Zeppelin's ***When the Levee Breaks*** (`1971`).

Modern producers fuse the **room grit of vintage breakbeats** with the **sub-weight of clean synthetic drums** by splitting a drum hit into three non-overlapping temporal stages:

| Drum Stage | Time Window | Frequency Focus | Layering Recipe Used by Pro Producers |
| :--- | :---: | :---: | :--- |
| **1. Attack Transient ("Click / Crack")** | `0 - 15 ms` | `2.5 - 8 kHz` | Vinyl breakbeat snare rimshot, acoustic kick beater click, or foley finger-snap/clavé layered `-8 ms` early |
| **2. Tonal Body ("Punch / Knock")** | `15 - 90 ms` | `70 - 220 Hz` | Punchy MPC kick (`85 Hz`) or thick `200 Hz` snare fundamental giving physical chest/throat impact |
| **3. Room / Noise Tail ("Air & Glue")** | `90 - 450 ms` | `400 Hz - 12 kHz` | Dusty vinyl room ambience, snare wire buzz, open hi-hat bleed, or subtle gated plate reverb |

> **Anti-Flabbiness Rule**: Never stack two full-spectrum kicks on top of each other without filtering—two `70 Hz` sine waves will phase-cancel or boom uncontrollably. High-pass the vintage breakbeat kick at `140 Hz` (keeping only its crunchy `1970` tape transient and room air) and layer it over a clean synthetic sub-kick owning `50-110 Hz`!

### 5.2 Polyrhythms (`3:2` and `4:3`) & Metric Modulation

When a track feels hypnotic yet impossible to pin down, the producer or MC is usually running a **polyrhythm** (*cross-rhythm*): spacing accents every **$3$ sixteenth-note slots** across a **`16`-slot binary bar**!
- Since $\gcd(3, 16) = 1$, accenting every `3rd` slot (`0, 3, 6, 9, 12, 15`) fits `5` groupings of `3` (`15` slots) plus a `1`-slot remainder (`3 + 3 + 3 + 3 + 3 + 1 = 16`), or truncates cleanly after `8` slots as the **`3 + 3 + 2` Tresillo** we saw in UK Drill!
- Whenever a synth pluck, piano chop, or rap cadence loops every **`3` sixteenth notes** over a `4/4` drum beat, each repetition lands on a *different* part of the beat (`1` -> `1-a` -> `2-&` -> `3-e` -> `4`), pulling the ear forward until both cycles realign on Bar `2` or Bar `4`!

---

## 6. Engineer's Takeaways & Next Step

- **Rhythm = Ring Buffer Indices + Velocity Dynamics + Millisecond Phase Shifts**: A drum beat is defined by *where* hits sit (`2 & 4` backbeat vs. Beat `3` half-time Trap vs. `3+3+2` Drill), *how softly* ghost notes whisper (`velocity 30`), and *how many milliseconds* each drum voice leans ahead of or behind the master clock.
- **808s Win Through Physics, Not Just Volume**: Keep sub roots in the `40 to 55 Hz` chest-resonance zone (`E1-A1`), strictly monophonic with clean kick ducking, and add subtle harmonic saturation so upper partials translate on small speakers.
- **Next Module**: Now that you own the harmonic engine (Module `01`) and the rhythmic pocket (Module `02`), proceed to **[03-HIPHOP-SAMPLING-FLOW-AND-ACTIVE-LISTENING.md](03-HIPHOP-SAMPLING-FLOW-AND-ACTIVE-LISTENING.md)** to see how legendary producers chop vinyl soul/jazz samples, how elite MCs engineer multi-syllabic internal flows, how mix engineers carve 3D headphone space, and how to dissect any song actively in 4 passes.
