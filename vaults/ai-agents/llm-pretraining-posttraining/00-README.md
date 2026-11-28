# Frontier LLM Pretraining, Post-Training & Multimodal Internals

## Scope Boundaries & Architectural Position

Most production engineers encounter Large Language Models only *after* weights are frozen—optimizing KV caches, vLLM PagedAttention pools, quantization kernels, and SSE gateways. Yet every serving invariant in 2027 is dictated upstream during **model creation**: why DeepSeek-V3/R1 compresses KV caches by $93\%$ via Multi-Head Latent Attention (MLA), why FP8 checkpoints require $1 \times 128$ tile scaling rather than naive per-tensor scalars, why reasoning models emit $12\text{K}$ self-verification tokens via Clip-Higher GRPO, and how native Omni-models stream duplex speech in $< 200\text{ ms}$ without an ASR-to-TTS cascade.

> [!IMPORTANT]
> **Explicit Vault Scope Boundary**: This track covers **weight synthesis, representation geometry, 4D distributed training physics, RL post-training, and native multimodal fusion**. It directly complements—and intentionally avoids duplicating—**[LLM Inference, AI Gateways & FinOps (`../llm-inference-gateway`)](../llm-inference-gateway/00-README.md)**, which owns frozen-weight serving (`vLLM`/`SGLang`), speculative decoding, Go/Redis SSE gateways, prompt caching, and OpenTelemetry token economics.

| Engineering Concern | Covered Here (`llm-pretraining-posttraining`) | Covered in Companion (`llm-inference-gateway`) | Upstream-to-Downstream Handoff Artifact |
| :--- | :--- | :--- | :--- |
| **Attention & Memory** | RoPE/YaRN frequency math, QK-Norm, Decoupled MLA ($c_t^{KV} = W^{DKV} h_t$) & matrix absorption | PagedAttention block tables, RadixAttention prefix trees, RDMA prefill/decode disaggregation | Latent rank $d_c = 512$ + $d_h^R = 64$ fixes serving KV footprint at $576$ elements/token/layer |
| **Sparsity & Precision** | Fine-grained MoE ($N_r = 256$), Aux-Loss-Free bias routing, FP8 tile/block-scaled WGMMA pretraining | W8A8/NVFP4/AWQ post-training quantization, expert-parallel decode all-to-all scheduling | Native FP8 block-scaled weights eliminate PTQ calibration degradation at serving time |
| **Distributed Systems** | $16\Psi$ AdamW state math, ZeRO/FSDP, Megatron TP, DualPipe PP, Ring/Ulysses Context Parallelism | Continuous batching, chunked prefill, EAGLE-3 speculative decoding, Goodput SLOs | Multi-Token Prediction (MTP) heads trained upstream serve directly as EAGLE/self-draft heads |
| **Alignment & Length** | SFT vs PPO, DPO likelihood displacement, GRPO, DAPO Clip-Higher, Dr. GRPO, RLVR sandboxes | Adaptive thinking effort sweeps, SSE heartbeat framing during long CoT pauses, TPM rate buckets | Unbiased token-level RLVR shapes reasoning trace length distributions ($P_{50}$ vs $P_{99}$ decode budgets) |

---

## The 2027 End-to-End Frontier Training Pipeline

Modern frontier models are no longer produced by a single monolithic pretraining run followed by lightweight RLHF. They emerge from a **six-stage multi-regime curriculum** where optimizer schedules, sequence lengths, data mixtures, and objective functions shift deliberately across phases.

```mermaid
flowchart LR
    S1["1. Data Curation<br/>MinHash LSH + Classifier<br/>Tiers (15T-30T tok)"] --> S2["2. Base Pretraining<br/>MoE + MLA + MTP<br/>4K-8K ctx, FP8"]
    S2 --> S3["3. Mid-Training<br/>YaRN 8K->128K->1M<br/>STEM/Code Annealing"]
    S3 --> S4["4. Cold-Start SFT<br/>Curated CoT, Tool IR<br/>& Safety Rubrics"]
    S4 --> S5["5. RLVR & GRPO/DAPO<br/>Math/SWE Verifiers +<br/>Preference Polish"]
    S5 --> S6["6. Native Multimodal<br/>2D-RoPE ViT, RVQ Audio<br/>& MoT Diffusion"]
```

<doc-steps>
<doc-step title="Stage 1 — Petabyte Curation & Synthetic Annealing Pools">

Raw CommonCrawl petabytes undergo URL/boilerplate stripping, exact substring + global **MinHash LSH** deduplication, FastText/BERT quality-tier filtering, and domain re-weighting—augmented by trillions of verifier-checked synthetic STEM, theorem-proving, and repository-level code trajectories.

</doc-step>
<doc-step title="Stage 2 — FP8 Sparse MoE + MLA Base Pretraining">

Trained at $4\text{K}\text{--}8\text{K}$ context length under a **Warmup-Stable-Decay (WSD)** schedule using fine-grained shared+routed MoE, Auxiliary-Loss-Free bias balancing, Multi-Token Prediction (MTP), and tile/block-scaled FP8 GEMMs across 4D-parallel GPU clusters.

</doc-step>
<doc-step title="Stage 3 — Long-Context Mid-Training & Cooldown Annealing">

During the WSD decay phase (final $10\text{--}15\%$ of tokens), high-quality code, math, and long-document packs replace noisy web text while RoPE base frequencies expand via **YaRN / ABF** ($b: 10^4 \to 10^6\text{--}10^7$) under Ring/Ulysses Context Parallelism up to $128\text{K}\text{--}1\text{M}+$ tokens.

</doc-step>
<doc-step title="Stage 4 — Rejection-Sampled SFT & Format Cold-Start">

Packed, masked supervised fine-tuning (`assistant`-only loss masks) instills canonical chat delimiters, deterministic tool-call schemas, and clean `<think>...</think>` cold-start trajectories (~$10\text{K}\text{--}500\text{K}$ curated traces) before large-scale reinforcement learning.

</doc-step>
<doc-step title="Stage 5 — RLVR (GRPO / DAPO / Dr. GRPO) & General RLHF">

On-policy rollout groups interact with deterministic sandboxes (compilers, unit tests, symbolic math verifiers) optimized via **DAPO / Dr. GRPO** to induce self-correction, backtracking, and test-time scaling, followed by general rubric/constitutional RLHF for tone and open-ended helpfulness.

</doc-step>
<doc-step title="Stage 6 — Early-Fusion Omni & Unified World Modeling">

Rather than bolting frozen vision encoders onto late adapters alone, frontier architectures interleave **2D/M-RoPE native-resolution visual patches**, **12.5 Hz RVQ semantic+acoustic audio tokens**, and **Transfusion / Mixture-of-Transformers (MoT)** continuous flow-matching latents inside one unified sequence.

</doc-step>
</doc-steps>

---

## First-Principles FLOPs ($C \approx 6ND$), Chinchilla & Overtraining Physics

### Why Pretraining Costs $6ND$ FLOPs (and $8ND$ with Full Recompute)

For a dense Transformer with $N$ non-embedding parameters (or **active parameters** $N_{\text{act}}$ per token in a Sparse MoE) trained on $D$ tokens, matrix multiplications dominate compute when sequence length $S \ll d_{\text{model}}$:

1. **Forward Pass ($\approx 2N$ FLOPs/token)**: Every active weight $w_{ij}$ executes one multiply-accumulate ($2$ FLOPs) per token.
2. **Backward Pass ($\approx 4N$ FLOPs/token)**: Backpropagation requires *two* GEMMs per linear layer—computing input activation gradients $\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} W^\top$ ($2N$ FLOPs) and weight gradients $\frac{\partial \mathcal{L}}{\partial W} = x^\top \frac{\partial \mathcal{L}}{\partial y}$ ($2N$ FLOPs).
3. **Activation Checkpointing Tax ($+0\text{ to }+2N$ FLOPs/token)**: Full layer recomputation re-runs the forward pass during backprop, raising compute to $C \approx 8 N_{\text{act}} D$. Selective checkpointing (recomputing only attention softmax/dropout while retaining GEMM outputs) keeps total compute near **$C \approx 6.2 N_{\text{act}} D$**.

Given a cluster of $G$ GPUs with peak Tensor Core throughput $F_{\text{peak}}$ and achieved **Model FLOPs Utilization ($\text{MFU} \in [0.35, 0.58]$)**, wall-clock training duration is:

$$T_{\text{days}} = \frac{6 N_{\text{act}} D}{G \cdot F_{\text{peak}} \cdot \text{MFU} \cdot 86{,}400}$$

### Chinchilla Compute-Optimality vs 2027 Inference-Optimal Overtraining

Hoffmann et al. (Chinchilla) modeled validation cross-entropy loss as a power-law sum over irreducible data entropy $E$, model capacity $N$, and token count $D$:

$$L(N, D) = E + \frac{A}{N^\alpha} + \frac{B}{D^\beta}, \qquad (E \approx 1.69,\; A \approx 406.4,\; B \approx 410.7,\; \alpha \approx 0.34,\; \beta \approx 0.28)$$

Minimizing $L(N, D)$ subject to a *training-only* budget $C_{\text{train}} = 6ND$ yields roughly equal scaling exponents and the classic rule **$D_{\text{opt}} \approx 20 N$**. However, Chinchilla ignores **lifetime inference compute** $C_{\text{infer}} = 2 N D_{\text{infer}}$ across trillions of served production tokens! Minimizing $L(N, D_{\text{train}})$ subject to **Total Lifecycle FLOPs**:

$$C_{\text{lifecycle}} = 6 N D_{\text{train}} + 2 N D_{\text{infer}}$$

pushes optimal model size $N^*$ dramatically smaller and optimal token multiplier $D_{\text{train}} / N^*$ into the **$150\times \text{ to } 2{,}000\times$ overtraining regime**:

| Model Archetype | Total Params ($N_{\text{tot}}$) | Active Params ($N_{\text{act}}$) | Training Tokens ($D$) | Ratio ($D / N_{\text{act}}$) | Training FLOPs ($6 N_{\text{act}} D$) | Est. H800/H100 Cost (@ USD 2.20/hr, 45% MFU) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Chinchilla-70B (2022)** | $70\text{B}$ | $70\text{B}$ | $1.4\text{T}$ | $20\times$ (Chinchilla) | $5.88 \times 10^{23}$ | ~USD 2.1M |
| **Llama-3-8B (Overtrained Dense)** | $8\text{B}$ | $8\text{B}$ | $15.0\text{T}$ | **$1{,}875\times$** | $7.20 \times 10^{23}$ | ~USD 2.6M |
| **DeepSeek-V3 (FP8 MoE + MLA)** | $671\text{B}$ | $37\text{B}$ | $14.8\text{T}$ | **$400\times$** | $3.29 \times 10^{24}$ | ~USD 5.6M (FP8 ~55% eff.) |
| **Frontier Dense-405B** | $405\text{B}$ | $405\text{B}$ | $15.6\text{T}$ | $38.5\times$ | $3.79 \times 10^{25}$ | ~USD 135M |

> [!WARNING]
> **The Data-Wall & Diminishing-Return Limit**: Beyond $D/N \approx 2{,}000\times$, $\partial L / \partial D \propto D^{-(\beta+1)}$ flattens while multi-epoch repetition over finite high-quality text (>4 epochs) degrades generalization rapidly (Muennighoff et al.). Sub-10B models in 2027 therefore switch from raw cross-entropy overtraining to **logit/hidden-state distillation + RLVR** once $D$ crosses $15\text{T}\text{--}25\text{T}$ tokens.

```html preview title="Figure 1 — Parametric Iso-Loss Contours & Lifecycle Inference-Optimal Overtraining"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #1e293b);
    font-family: Georgia, 'Cambria', 'Times New Roman', serif;
    padding: 18px 20px 14px;
    line-height: 1.45;
  }
  .fig-frame {
    border-top: 1.5px solid var(--docs-heading, #0f172a);
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    padding: 12px 0 10px;
  }
  .fig-kicker {
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 10.5px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--docs-muted, #64748b);
    margin-bottom: 3px;
  }
  .fig-title {
    font-size: 17px;
    font-weight: 700;
    color: var(--docs-heading, #0f172a);
    margin-bottom: 4px;
  }
  .fig-subtitle {
    font-size: 13px;
    color: var(--docs-muted, #64748b);
    font-style: italic;
    margin-bottom: 12px;
  }
  .controls-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 18px;
    align-items: center;
    padding: 8px 0 10px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    margin-bottom: 10px;
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 11.5px;
  }
  .ctrl {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 230px;
  }
  .ctrl label {
    color: var(--docs-muted, #64748b);
    white-space: nowrap;
  }
  .ctrl input[type="range"] {
    flex: 1;
    accent-color: var(--docs-accent, #0ea5e9);
    cursor: pointer;
  }
  .ctrl .val {
    color: var(--docs-heading, #0f172a);
    font-weight: 600;
    min-width: 74px;
    text-align: right;
  }
  canvas {
    width: 100%;
    height: 310px;
    display: block;
  }
  .fig-caption {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px dotted var(--docs-border, #cbd5e1);
    font-size: 12.5px;
    color: var(--docs-fg, #334155);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
  }
  .eq-readout {
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 11.5px;
    color: var(--docs-accent, #0ea5e9);
  }
</style>
</head>
<body>
<div class="fig-frame">
  <div class="fig-kicker">Figure 1 &middot; Scaling Law Geometry &amp; Lifecycle Compute Allocation</div>
  <div class="fig-title">Chinchilla Iso-Loss Contours vs. Inference-Amortized Overtraining Shift</div>
  <div class="fig-subtitle">Parametric surface L(N, D) = 1.69 + 406.4 &middot; N<sup>&minus;0.34</sup> + 410.7 &middot; D<sup>&minus;0.28</sup> under fixed target validation loss vs. lifetime served tokens D<sub>infer</sub>.</div>

  <div class="controls-bar">
    <div class="ctrl">
      <label for="lossTarget">Target Loss L*:</label>
      <input id="lossTarget" type="range" min="1.86" max="2.25" step="0.01" value="1.96">
      <span class="val" id="lossVal">1.96 nats</span>
    </div>
    <div class="ctrl">
      <label for="inferLog">Lifetime Served D<sub>infer</sub>:</label>
      <input id="inferLog" type="range" min="11.0" max="15.3" step="0.1" value="14.3">
      <span class="val" id="inferVal">200T tok</span>
    </div>
  </div>

  <canvas id="isoCanvas"></canvas>

  <div class="fig-caption">
    <span id="narrativeOut">At fixed target quality L*, rising inference demand shifts optimal active parameters N* smaller along the iso-loss contour.</span>
    <span class="eq-readout" id="mathOut"></span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('isoCanvas');
  var ctx = canvas.getContext('2d');
  var lossInput = document.getElementById('lossTarget');
  var inferInput = document.getElementById('inferLog');
  var lossValEl = document.getElementById('lossVal');
  var inferValEl = document.getElementById('inferVal');
  var mathOut = document.getElementById('mathOut');
  var narrativeOut = document.getElementById('narrativeOut');

  var E = 1.69, A = 406.4, B = 410.7, ALPHA = 0.34, BETA = 0.28;

  function theme() {
    var cs = getComputedStyle(document.documentElement);
    var dark = document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark';
    return {
      dark: dark,
      accent: cs.getPropertyValue('--docs-accent').trim() || '#0ea5e9',
      fg: cs.getPropertyValue('--docs-fg').trim() || (dark ? '#e2e8f0' : '#1e293b'),
      heading: cs.getPropertyValue('--docs-heading').trim() || (dark ? '#f8fafc' : '#0f172a'),
      muted: cs.getPropertyValue('--docs-muted').trim() || (dark ? '#94a3b8' : '#64748b'),
      border: cs.getPropertyValue('--docs-border').trim() || (dark ? '#334155' : '#cbd5e1')
    };
  }

  function fmtCount(x) {
    if (x >= 1e15) return (x / 1e15).toFixed(1) + 'P';
    if (x >= 1e12) return (x / 1e12).toFixed(1) + 'T';
    if (x >= 1e9) return (x / 1e9).toFixed(1) + 'B';
    return (x / 1e6).toFixed(0) + 'M';
  }

  function dForLoss(N, L) {
    var rem = L - E - A * Math.pow(N, -ALPHA);
    if (rem <= 1e-5) return Infinity;
    return Math.pow(B / rem, 1 / BETA);
  }

  function solveOptima(Ltarget, Dinfer) {
    var bestTrain = { c: Infinity, n: 0, d: 0 };
    var bestLife = { c: Infinity, n: 0, d: 0 };
    for (var i = 0; i <= 500; i++) {
      var logN = 8.5 + (i / 500) * 3.5;
      var N = Math.pow(10, logN);
      var D = dForLoss(N, Ltarget);
      if (!isFinite(D) || D > 1e16) continue;
      var cTrain = 6 * N * D;
      var cLife = cTrain + 2 * N * Dinfer;
      if (cTrain < bestTrain.c) bestTrain = { c: cTrain, n: N, d: D };
      if (cLife < bestLife.c) bestLife = { c: cLife, n: N, d: D };
    }
    return { train: bestTrain, life: bestLife };
  }

  function draw() {
    var t = theme();
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var W = Math.max(320, rect.width);
    var H = 310;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var Ltarget = parseFloat(lossInput.value);
    var Dinfer = Math.pow(10, parseFloat(inferInput.value));
    lossValEl.textContent = Ltarget.toFixed(2) + ' nats';
    inferValEl.textContent = fmtCount(Dinfer) + ' tok';

    var opt = solveOptima(Ltarget, Dinfer);
    var stacked = W < 620;

    // Left panel: Log-Log (N, D) Contour Plane
    var p1 = {
      x: 52, y: 24,
      w: stacked ? W - 68 : Math.floor(W * 0.56) - 66,
      h: stacked ? 132 : H - 62
    };
    // Right panel: Lifecycle FLOPs vs Active Params N along L = L*
    var p2 = {
      x: stacked ? 52 : Math.floor(W * 0.56) + 34,
      y: stacked ? 182 : 24,
      w: stacked ? W - 68 : W - Math.floor(W * 0.56) - 48,
      h: stacked ? 102 : H - 62
    };

    var logNMin = 8.7, logNMax = 11.8;
    var logDMin = 9.8, logDMax = 14.3;
    function mapX1(logN) { return p1.x + ((logN - logNMin) / (logNMax - logNMin)) * p1.w; }
    function mapY1(logD) { return p1.y + p1.h - ((logD - logDMin) / (logDMax - logDMin)) * p1.h; }

    // Subtle scientific grid & axes for Panel 1
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 0.7;
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.muted;
    [9, 10, 11].forEach(function(ln) {
      var x = mapX1(ln);
      ctx.beginPath(); ctx.moveTo(x, p1.y); ctx.lineTo(x, p1.y + p1.h); ctx.stroke();
      var lbl = ln === 9 ? '1B' : (ln === 10 ? '10B' : '100B');
      ctx.fillText(lbl, x - 10, p1.y + p1.h + 14);
    });
    [10, 11, 12, 13, 14].forEach(function(ld) {
      var y = mapY1(ld);
      ctx.beginPath(); ctx.moveTo(p1.x, y); ctx.lineTo(p1.x + p1.w, y); ctx.stroke();
      var lbl = ld === 10 ? '10B' : (ld === 11 ? '100B' : (ld === 12 ? '1T' : (ld === 13 ? '10T' : '100T')));
      ctx.fillText(lbl, p1.x - 34, y + 3);
    });

    // Chinchilla D = 20N reference ray
    ctx.save();
    ctx.beginPath(); ctx.rect(p1.x, p1.y, p1.w, p1.h); ctx.clip();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = t.muted;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(mapX1(8.7), mapY1(8.7 + Math.log10(20)));
    ctx.lineTo(mapX1(11.8), mapY1(11.8 + Math.log10(20)));
    ctx.stroke();

    // Background iso-loss contours
    var levels = [2.22, 2.10, 2.00, 1.92, 1.86];
    ctx.setLineDash([]);
    levels.forEach(function(lv) {
      ctx.beginPath();
      var started = false;
      for (var k = 0; k <= 160; k++) {
        var ln = logNMin + (k / 160) * (logNMax - logNMin);
        var d = dForLoss(Math.pow(10, ln), lv);
        if (!isFinite(d)) continue;
        var ld = Math.log10(d);
        if (ld > logDMax + 0.5) continue;
        var cx = mapX1(ln), cy = mapY1(ld);
        if (!started) { ctx.moveTo(cx, cy); started = true; } else { ctx.lineTo(cx, cy); }
      }
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Active L* contour highlighted in accent
    ctx.beginPath();
    var stActive = false;
    for (var m = 0; m <= 200; m++) {
      var lnA = logNMin + (m / 200) * (logNMax - logNMin);
      var dA = dForLoss(Math.pow(10, lnA), Ltarget);
      if (!isFinite(dA)) continue;
      var ldA = Math.log10(dA);
      if (ldA > logDMax + 0.6) continue;
      var ax = mapX1(lnA), ay = mapY1(ldA);
      if (!stActive) { ctx.moveTo(ax, ay); stActive = true; } else { ctx.lineTo(ax, ay); }
    }
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Empirical landmarks
    var landmarks = [
      { name: 'Chinchilla-70B', n: 7e10, d: 1.4e12 },
      { name: 'Llama3-8B (15T)', n: 8e9, d: 1.5e13 },
      { name: 'DS-V3 (37B act)', n: 3.7e10, d: 1.48e13 }
    ];
    ctx.font = 'italic 10.5px Georgia, serif';
    landmarks.forEach(function(lm) {
      var lx = mapX1(Math.log10(lm.n)), ly = mapY1(Math.log10(lm.d));
      ctx.fillStyle = t.muted;
      ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillText(lm.name, lx + 5, ly - 4);
    });

    // Plot Train-Optimal vs Lifecycle-Optimal points on L*
    if (opt.train.n > 0) {
      var tx = mapX1(Math.log10(opt.train.n)), ty = mapY1(Math.log10(opt.train.d));
      ctx.fillStyle = t.heading;
      ctx.beginPath(); ctx.arc(tx, ty, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    if (opt.life.n > 0) {
      var ox = mapX1(Math.log10(opt.life.n)), oy = mapY1(Math.log10(opt.life.d));
      ctx.fillStyle = t.accent;
      ctx.beginPath(); ctx.arc(ox, oy, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.heading;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Hairline axes for Panel 1
    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x, p1.y + p1.h); ctx.lineTo(p1.x + p1.w, p1.y + p1.h);
    ctx.stroke();
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('a. Iso-Loss Plane: Active Params N vs. Training Tokens D', p1.x, p1.y - 7);
    if (!stacked) {
      ctx.fillStyle = t.muted;
      ctx.fillText('Active Parameters N (log scale)', p1.x + p1.w * 0.28, p1.y + p1.h + 30);
    }

    // Panel 2: U-shaped FLOPs cost along iso-loss curve L*
    var ptsTrain = [], ptsLife = [];
    var minLogC = Infinity, maxLogC = -Infinity;
    for (var q = 0; q <= 180; q++) {
      var ln2 = logNMin + (q / 180) * (logNMax - logNMin);
      var n2 = Math.pow(10, ln2);
      var d2 = dForLoss(n2, Ltarget);
      if (!isFinite(d2) || d2 > 1e15 || d2 < 1e9) continue;
      var lcT = Math.log10(6 * n2 * d2);
      var lcL = Math.log10(6 * n2 * d2 + 2 * n2 * Dinfer);
      ptsTrain.push({ ln: ln2, lc: lcT });
      ptsLife.push({ ln: ln2, lc: lcL });
      if (lcT < minLogC) minLogC = lcT;
      if (lcL > maxLogC) maxLogC = lcL;
    }
    minLogC = Math.floor(minLogC * 2) / 2 - 0.15;
    maxLogC = Math.min(minLogC + 2.4, maxLogC + 0.1);

    function mapX2(ln) { return p2.x + ((ln - logNMin) / (logNMax - logNMin)) * p2.w; }
    function mapY2(lc) { return p2.y + p2.h - ((lc - minLogC) / (maxLogC - minLogC)) * p2.h; }

    ctx.save();
    ctx.beginPath(); ctx.rect(p2.x, p2.y, p2.w, p2.h); ctx.clip();
    // Train-only FLOPs dashed curve
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = t.muted;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ptsTrain.forEach(function(pt, idx) {
      var x = mapX2(pt.ln), y = mapY2(pt.lc);
      if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Lifecycle FLOPs solid accent curve
    ctx.setLineDash([]);
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ptsLife.forEach(function(pt, idx) {
      var x = mapX2(pt.ln), y = mapY2(pt.lc);
      if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (opt.train.n > 0) {
      var tx2 = mapX2(Math.log10(opt.train.n));
      var ty2 = mapY2(Math.log10(opt.train.c));
      ctx.fillStyle = t.heading;
      ctx.beginPath(); ctx.arc(tx2, ty2, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (opt.life.n > 0) {
      var ox2 = mapX2(Math.log10(opt.life.n));
      var oy2 = mapY2(Math.log10(opt.life.c));
      ctx.fillStyle = t.accent;
      ctx.beginPath(); ctx.arc(ox2, oy2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.heading; ctx.lineWidth = 1.1; ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y + p2.h); ctx.lineTo(p2.x + p2.w, p2.y + p2.h);
    ctx.stroke();
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.muted;
    [9, 10, 11].forEach(function(ln) {
      var x = mapX2(ln);
      ctx.fillText(ln === 9 ? '1B' : (ln === 10 ? '10B' : '100B'), x - 9, p2.y + p2.h + 14);
    });
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('b. Total FLOPs along Iso-Loss L* (Dashed: 6ND | Solid: +2ND_infer)', p2.x, p2.y - 7);

    var ratioLife = opt.life.d / opt.life.n;
    var ratioTrain = opt.train.d / opt.train.n;
    narrativeOut.textContent = 'Chinchilla train-only optimum: N = ' + fmtCount(opt.train.n) + ', D = ' + fmtCount(opt.train.d) + ' (' + Math.round(ratioTrain) + 'x). Lifecycle optimum: N* = ' + fmtCount(opt.life.n) + ', D* = ' + fmtCount(opt.life.d) + ' (' + Math.round(ratioLife) + 'x overtrained).';
    mathOut.textContent = 'D*/N* = ' + ratioLife.toFixed(0) + ' tok/param | Train FLOPs: ' + opt.life.c.toExponential(2);
  }

  lossInput.addEventListener('input', draw);
  inferInput.addEventListener('input', draw);
  window.addEventListener('resize', draw);
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') setTimeout(draw, 20);
  });
  draw();
})();
</script>
</body>
</html>
```

---

## Complete Module Index

<doc-cards cols="2">
<doc-card title="01 · Transformer Architecture, RoPE, MLA & MoE" icon="cpu" badge="Architecture" href="./01-TRANSFORMER-ARCHITECTURE-ROPE-MLA-AND-MOE.md">

Byte-BPE vocab tradeoffs, Pre-RMSNorm + QK-Norm, SwiGLU $\frac{8}{3}d$ math, RoPE & YaRN wavelength scaling, DeepSeek Decoupled MLA matrix absorption, Aux-Loss-Free fine-grained MoE, and Multi-Token Prediction (MTP).

</doc-card>
<doc-card title="02 · Scaling Laws, 4D Parallelism & FP8 Pretraining" icon="bolt" badge="Distributed Systems" href="./02-SCALING-LAWS-4D-PARALLELISM-AND-FP8-PRETRAINING.md">

MinHash LSH deduplication, exact $16\Psi$ mixed-precision AdamW memory accounting, ZeRO/FSDP + Megatron TP + Bidirectional DualPipe PP + Ring/Ulysses CP, Muon Newton-Schulz optimizer, and FP8 tile/block-scaled GEMMs.

</doc-card>
<doc-card title="03 · Post-Training: RLHF, PPO, DPO, GRPO & RLVR" icon="beaker" badge="Alignment & Reasoning" href="./03-POST-TRAINING-RLHF-PPO-DPO-GRPO-AND-RLVR.md">

SFT memorization vs RL generalization, 4-model PPO + GAE, DPO implicit rewards & likelihood displacement, DeepSeek-R1 GRPO, DAPO Clip-Higher & Dynamic Sampling, Dr. GRPO unbiased token loss, and verifiable RLVR sandboxes.

</doc-card>
<doc-card title="04 · Multimodal: VLMs, Audio-Omni & World Models" icon="globe" badge="Native Multimodal" href="./04-MULTIMODAL-ARCHITECTURES-VLM-OMNI-AND-WORLD-MODELS.md">

SigLIP, AnyRes vs Native-Res NaViT + 2D/M-RoPE, Pixel-Shuffle compression, sub-250ms full-duplex RVQ speech codecs (Mimi/Moshi), and Transfusion / Mixture-of-Transformers (MoT) hybrid causal + flow-matching diffusion.

</doc-card>
</doc-cards>
