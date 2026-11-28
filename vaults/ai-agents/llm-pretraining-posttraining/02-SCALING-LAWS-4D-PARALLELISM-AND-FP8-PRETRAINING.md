# Scaling Laws, 4D Parallelism, Muon & FP8 Pretraining

## 1. Petabyte Data Curation: MinHash LSH & WSD Cooldown Annealing

### Fuzzy Near-Duplicate Removal via Banded MinHash LSH

Exact SHA-256 line/document hashes miss mirrored boilerplate, scraped templates, and slightly reformatted GitHub forks—causing memorization spikes and brittle double-descent loss plateaus. Production pipelines tokenize each document into $5$-gram shingles, compute $K = b \cdot r$ independent **MinHash** permutations (whose collision probability equals exact Jaccard similarity $s = \frac{|A \cap B|}{|A \cup B|}$), and group signatures into $b$ bands of $r$ rows. Two documents become candidate duplicates if *at least one* band matches identically:

$$P_{\text{candidate}}(s) = 1 - \left(1 - s^r\right)^b, \qquad s_{\text{threshold}} \approx \left(\frac{1}{b}\right)^{1/r}$$

With $K = 128$ ($b = 16, r = 8$), the step-function inflection sits at $s^* \approx 0.71$: pairs with $s = 0.85$ match with $99.1\%$ recall while unrelated documents ($s = 0.35$) trigger $< 0.36\%$ false bucket checks, followed by connected-component clustering across petabytes.

### Warmup-Stable-Decay (WSD) & Synthetic Annealing

Classic Cosine schedules couple decay slope to a fixed token horizon $D$, preventing continual checkpoints. **WSD** warms up over $2{,}000$ steps, holds a constant peak learning rate $\eta_{\max}$ across $85\text{--}90\%$ of tokens, and executes a rapid square-root or $1 - \sqrt{t}$ decay over the final $10\text{--}15\%$ **annealing phase**—simultaneously shifting the batch mixture from raw web text to $60\%+$ curated math, Lean/Python execution traces, and long-horizon reasoning packs.

---

## 2. Mixed-Precision AdamW Memory Math ($16\Psi$ Rule) & Checkpointing

Even when every GEMM executes in BF16 or FP8, unsharded mixed-precision AdamW requires **$16\Psi$ bytes** of static model state for $\Psi$ parameters ($18\Psi$ if gradients accumulate in FP32):

| State Tensor | Precision | Bytes / Param | 70B Dense Footprint | Why Precision Cannot Be Naively Lowered |
| :--- | :--- | :--- | :--- | :--- |
| **Model Weights ($W$)** | BF16 (or FP8 + BF16) | $2\Psi$ | $140\text{ GB}$ | Consumed directly by forward & backward Tensor Core GEMMs |
| **Gradients ($g_t$)** | BF16 (`FP32` accum: $4\Psi$) | $2\Psi$ (`4Ψ`) | $140\text{ GB}$ (`280 GB`) | FP32 accumulation across micro-batches prevents catastrophic cancellation |
| **Master Weights ($W_{\text{fp32}}$)** | FP32 | $4\Psi$ | $280\text{ GB}$ | BF16 has 7 mantissa bits ($\text{ulp}(1)=2^{-7}$); when $|\eta \hat{m}/\sqrt{\hat{v}}| < 2^{-8}|w|$, $w + \Delta w \equiv w$! |
| **Adam Moments ($m_t, v_t$)** | FP32 + FP32 | $4\Psi + 4\Psi$ | $560\text{ GB}$ | $v_t = g_t^2$ squares dynamic range, underflowing unscaled 16-bit floats |
| **Total Static State** | Mixed | **$16\Psi$** (`18Ψ`) | **$1{,}120\text{ GB}$** | **Exceeds $14\times$ 80 GB H100s before storing a single activation** |

**Dynamic Activation Memory**: Without FlashAttention, per-layer activations consume $s b h \left(34 + \frac{5 n_h s}{h}\right)$ bytes. **FlashAttention-3** removes the $\frac{5 n_h s^2 b}{1}$ score matrix from HBM ($\to 34 s b h$ bytes/layer), **Tensor + Sequence Parallelism** divides by $T$ ($\to \frac{34 s b h}{T}$), and **Full Layer Activation Checkpointing** retains only the BF16 layer input ($\to \frac{2 s b h}{T}$ bytes/layer at a $+33\%$ forward-recompute FLOP tax; **Selective Checkpointing** recomputes only SwiGLU/Attention non-GEMM ops to save $\sim 70\%$ activation HBM for $< 4\%$ FLOP overhead).

---

## 3. 4D (+ Expert) Parallelism & Bidirectional DualPipe

| Dimension | Sharded Axis | Collective Primitive | Interconnect Requirement | Primary Trade-off |
| :--- | :--- | :--- | :--- | :--- |
| **DP / ZeRO-1,2,3 (FSDP2)** | Micro-batch $B$ & states $\Psi / D_p$ | `ReduceScatter` + `AllGather` | RoCEv2 / InfiniBand ($400\text{--}800\text{ Gb/s}$) | ZeRO-3 increases comm from $2\Psi$ to $3\Psi$ bytes/step; requires prefetch overlap |
| **Tensor + Seq Parallel (TP+SP)** | Hidden $h / T$ & seq $s / T$ | `ReduceScatter` + `AllGather` ($4\times$/layer) | **Intra-node NVLink only** ($900\text{--}1800\text{ GB/s}$) | On blocking critical path every layer; degrades MFU sharply above $TP = 8$ |
| **Pipeline Parallel (PP)** | Layers $L / P$ | P2P `Send` / `Recv` (`[s, b, h]`) | Cross-node IB / RoCE | Tiny activation P2P payload, but introduces pipeline bubbles & in-flight activation RAM |
| **Context Parallel (CP)** | Sequence $S / C_p$ ($128\text{K}\text{--}1\text{M}$) | Ring P2P KV or Ulysses `AllToAll` | Intra/Inter-node high-BW | Hybrid 2D USP runs Ulysses intra-node ($H/U$) + Ring inter-node ($S/R$) |
| **Expert Parallel (EP)** | Routed MoE experts $N_r / E_p$ | Token dispatch & combine `AllToAll` | NVLink + Rail-optimized IB RDMA | Sensitive to load imbalance stragglers (solved by Aux-Loss-Free bias $b_i$) |

<doc-tabs>
<doc-tab title="GPipe vs 1F1B">

**GPipe** executes all $M$ forward micro-batches before any backward pass, yielding bubble fraction $\frac{P - 1}{M + P - 1}$ while hoarding **$M$ micro-batches** of live activations on Stage 0. **1F1B** enters steady state as soon as Stage $0$ completes $P$ warmup forwards, alternating 1 Forward + 1 Backward to cap peak live activations strictly at **$P$ micro-batches** with the same $\frac{P - 1}{M + P - 1}$ bubble.

</doc-tab>
<doc-tab title="Zero-Bubble (B / W Split) & DualPipe">

Backpropagation splits into two independent GEMMs: **Backward-for-Input ($B$)** (critical path to unblock upstream stage $p-1$) and **Backward-for-Weights ($W$)** (needed only before the optimizer step—can be scheduled dynamically into bubble gaps!). **DeepSeek DualPipe** launches micro-batches from *both* ends of the pipeline simultaneously and overlaps paired $(F, B)$ chunks so cross-node MoE `AllToAll` communication hides completely behind concurrent MLP/Attention GEMMs—cutting bubbles to $\frac{P/2 - 1}{M + P/2 - 1}$ at the cost of $2\times$ parameter copies (negligible across large EP/PP pools).

</doc-tab>
</doc-tabs>

---

## 4. Muon Optimizer & FP8 Tile/Block-Scaled Pretraining

### Muon: Momentum Orthogonalized by Newton-Schulz

Standard AdamW scales updates elementwise, leaving hidden 2D weight updates dominated by a few top singular directions. **Muon** replaces $M_t \in \mathbb{R}^{d_{\text{out}} \times d_{\text{in}}}$ with its nearest semi-orthogonal matrix $U V^\top$ via $5$ odd-quintic **Newton-Schulz iterations** executed purely in BF16 Tensor Core matmuls (zero SVD overhead), scaled by $0.2 \sqrt{\max(d_{\text{out}}, d_{\text{in}})}$ so standard AdamW learning rates and decoupled weight decay transfer seamlessly across widths (Moonlight / Kimi):

$$X_0 = \frac{M_t}{\|M_t\|_F + \epsilon}, \qquad X_{k+1} = a X_k + b (X_k X_k^\top) X_k + c (X_k X_k^\top)^2 X_k \quad (a = 3.4445,\; b = -4.7750,\; c = 2.0315)$$

> [!WARNING]
> **Never Apply Muon to Embeddings or 1D Parameters**: Token embeddings (`[V, d]`), unembedding LM heads, and 1D RMSNorm gains are sparse lookup tables or diagonal vectors—orthogonalizing `[V, d]` corrupts rare token rows. Always route 2D hidden Transformer projections (`Q/K/V/O/Gate/Up/Down`) to Muon ($8\Psi$ state: FP32 master + 1 momentum buffer, saving $4\Psi$ vs AdamW!) and route embeddings, LM head, and norms to standard AdamW.

### FP8 `E4M3` Pretraining with $1 \times 128$ Tile & $128 \times 128$ Block Scaling

Naive per-tensor delayed-scaling FP8 diverges on large MoEs due to channel-wise SwiGLU outliers and Hopper's `WGMMA` Tensor Core instruction accumulating FP8 products with only $13$ mantissa bits before rounding. Production FP8 pretraining enforces three invariants:

1. **Fine-Grained Online Scaling**: Quantize activations per **$1 \times 128$ token-channel tile** and weights per **$128 \times 128$ block** in `E4M3` (`max = 448.0`) across *both* forward and backward GEMMs.
2. **CUDA-Core FP32 Accumulator Promotion**: Promote WGMMA partial sums to full 23-bit-mantissa FP32 registers every $N_C = 128$ inner elements (or use Blackwell native `MXFP8` microscaling instructions).
3. **High-Precision Islands**: Keep Embeddings, LM Head, MoE Gating Routers, RMSNorms, and Attention Softmax in BF16/FP32.

```python
import torch

def muon_newton_schulz5(G: torch.Tensor, steps: int = 5, eps: float = 1e-7) -> torch.Tensor:
    """BF16 Tensor-Core quintic Newton-Schulz orthogonalization with RMS width transfer."""
    assert G.ndim == 2
    a, b, c = 3.4445, -4.7750, 2.0315
    X = G.bfloat16()
    transposed = G.size(0) > G.size(1)
    if transposed:
        X = X.T
    X = X / (X.norm() + eps)
    for _ in range(steps):
        A = X @ X.T
        X = a * X + (b * A + c * (A @ A)) @ X
    if transposed:
        X = X.T
    # Match AdamW update RMS (~0.2) across arbitrary matrix shapes [d_out, d_in]
    return X * (0.2 * max(G.size(0), G.size(1)) ** 0.5)

def quantize_fp8_tile_1x128(x: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
    """Online 1x128 tile-scaled E4M3 quantization for outlier-safe FP8 GEMMs."""
    orig_shape = x.shape
    tiles = x.reshape(-1, 128).float()
    amax = tiles.abs().amax(dim=-1, keepdim=True).clamp(min=1e-12)
    scale = amax / 448.0  # torch.float8_e4m3fn max normal value
    q_fp8 = (tiles / scale).clamp(-448.0, 448.0).to(torch.float8_e4m3fn)
    return q_fp8.reshape(orig_shape), scale.squeeze(-1)
```

```html preview title="Figure 3 — 2D Pipeline Micro-Batch Schedule (GPipe vs 1F1B vs DualPipe) & 4D Sharded VRAM"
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
  .fig-title { font-size: 17px; font-weight: 700; color: var(--docs-heading, #0f172a); margin-bottom: 4px; }
  .fig-subtitle { font-size: 13px; color: var(--docs-muted, #64748b); font-style: italic; margin-bottom: 12px; }
  .controls-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    align-items: center;
    padding: 8px 0 10px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    margin-bottom: 10px;
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 11.5px;
  }
  .ctrl { display: flex; align-items: center; gap: 7px; flex: 1 1 175px; }
  .ctrl label { color: var(--docs-muted, #64748b); white-space: nowrap; }
  .ctrl select, .ctrl input[type="range"] {
    accent-color: var(--docs-accent, #0ea5e9);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-heading, #0f172a);
    border: 1px solid var(--docs-border, #cbd5e1);
    padding: 2px 6px;
    font-family: inherit;
    font-size: 11px;
    cursor: pointer;
  }
  .ctrl input[type="range"] { border: none; padding: 0; flex: 1; }
  .ctrl .val { color: var(--docs-heading, #0f172a); font-weight: 600; min-width: 36px; text-align: right; }
  canvas { width: 100%; height: 310px; display: block; }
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
  .eq-readout { font-family: ui-monospace, 'JetBrains Mono', monospace; font-size: 11.5px; color: var(--docs-accent, #0ea5e9); }
</style>
</head>
<body>
<div class="fig-frame">
  <div class="fig-kicker">Figure 3 &middot; Distributed Spacetime Schedule &amp; 16&Psi; HBM Decomposition</div>
  <div class="fig-title">Pipeline Parallel Micro-Batch Spacetime (P = 4 Stages) &amp; 70B Per-GPU HBM Stack</div>
  <div class="fig-subtitle">Comparing idle pipeline bubble slots (hatched), in-flight activation depth, and 4D sharding across 64 GPUs (DP &times; TP &times; PP = 64).</div>

  <div class="controls-bar">
    <div class="ctrl">
      <label for="schedSel">Schedule:</label>
      <select id="schedSel">
        <option value="gpipe">Naive GPipe (All-F then All-B)</option>
        <option value="1f1b" selected>1F1B Steady-State</option>
        <option value="dualpipe">Bidirectional DualPipe (F+B Overlap)</option>
      </select>
    </div>
    <div class="ctrl">
      <label for="mbSlider">Micro-batches M:</label>
      <input id="mbSlider" type="range" min="4" max="10" step="2" value="8">
      <span class="val" id="mbVal">8</span>
    </div>
    <div class="ctrl">
      <label for="zeroSel">Sharding (64 GPUs):</label>
      <select id="zeroSel">
        <option value="0">DDP (DP=4, TP=4, PP=4)</option>
        <option value="1">ZeRO-1 Opt Sharded</option>
        <option value="2">ZeRO-2 Opt+Grad Sharded</option>
        <option value="3" selected>ZeRO-3 / FSDP Full Shard</option>
      </select>
    </div>
  </div>

  <canvas id="ppCanvas"></canvas>

  <div class="fig-caption">
    <span id="ppNarrative"></span>
    <span class="eq-readout" id="ppReadout"></span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('ppCanvas');
  var ctx = canvas.getContext('2d');
  var schedSel = document.getElementById('schedSel');
  var mbSlider = document.getElementById('mbSlider');
  var mbVal = document.getElementById('mbVal');
  var zeroSel = document.getElementById('zeroSel');
  var ppNarrative = document.getElementById('ppNarrative');
  var ppReadout = document.getElementById('ppReadout');

  var P = 4;

  function buildTimeline(mode, M) {
    // Each slot takes 1 tick for F, 2 ticks for B (or 1.5 normalized: let F=1 col, B=1 col of equal visual unit for clean discrete schedule)
    var grid = [[], [], [], []];
    var totalCols = 0;
    if (mode === 'gpipe') {
      totalCols = 2 * (M + P - 1);
      for (var s = 0; s < P; s++) {
        for (var c = 0; c < totalCols; c++) grid[s][c] = null;
        for (var m = 0; m < M; m++) {
          grid[s][s + m] = { type: 'F', id: m + 1 };
          grid[s][(M + P - 1) + (P - 1 - s) + m] = { type: 'B', id: m + 1 };
        }
      }
    } else if (mode === '1f1b') {
      totalCols = 2 * M + 2 * (P - 1);
      for (var st = 0; st < P; st++) {
        for (var k = 0; k < totalCols; k++) grid[st][k] = null;
        var warmup = P - st;
        var col = st;
        var fPlaced = 0, bPlaced = 0;
        while (fPlaced < warmup && fPlaced < M) {
          grid[st][col++] = { type: 'F', id: ++fPlaced };
        }
        col = st + warmup + (P - 1 - st) * 2;
        // Exact non-overlapping 1F1B placement
        for (var c2 = 0; c2 < totalCols; c2++) grid[st][c2] = null;
      }
      // Deterministic event simulation for exact valid 1F1B causal DAG
      var fDone = [], bDone = [];
      for (var i = 0; i < P; i++) { fDone[i] = new Array(M).fill(Infinity); bDone[i] = new Array(M).fill(Infinity); }
      var nextF = new Array(P).fill(0), nextB = new Array(P).fill(0);
      for (var tick = 0; tick < 40; tick++) {
        var allComplete = true;
        for (var r = 0; r < P; r++) if (nextB[r] < M) allComplete = false;
        if (allComplete) { totalCols = tick; break; }
        for (var r2 = 0; r2 < P; r2++) {
          var bIdx = nextB[r2], fIdx = nextF[r2];
          var canB = bIdx < M && fDone[r2][bIdx] < tick && (r2 === P - 1 || bDone[r2 + 1][bIdx] < tick);
          var warmupLim = P - r2;
          var canF = fIdx < M && (r2 === 0 || fDone[r2 - 1][fIdx] < tick);
          if (canB && (fIdx >= warmupLim || !canF)) {
            grid[r2][tick] = { type: 'B', id: bIdx + 1 };
            bDone[r2][bIdx] = tick;
            nextB[r2]++;
          } else if (canF && (fIdx - bIdx) < warmupLim) {
            grid[r2][tick] = { type: 'F', id: fIdx + 1 };
            fDone[r2][fIdx] = tick;
            nextF[r2]++;
          } else {
            grid[r2][tick] = null;
          }
        }
      }
    } else {
      // Bidirectional DualPipe: M/2 fed from rank 0->3 and M/2 fed from rank 3->0 concurrently with F+B overlap
      var half = M / 2;
      totalCols = 2 * half + (P - 1);
      for (var d = 0; d < P; d++) {
        for (var tc = 0; tc < totalCols; tc++) grid[d][tc] = null;
        for (var step = 0; step < totalCols; step++) {
          var hasFwd = (step >= d && step < d + half) || (step >= (P - 1 - d) && step < (P - 1 - d) + half);
          var hasBwd = (step >= (P - 1 - d) + 2 && step < totalCols) || (step >= d + half && step < totalCols - (P - 1 - d));
          if (hasFwd && hasBwd) grid[d][step] = { type: 'FB', id: step + 1 };
          else if (hasFwd) grid[d][step] = { type: 'F', id: (step % half) + 1 };
          else if (hasBwd) grid[d][step] = { type: 'B', id: (step % half) + 1 };
        }
      }
    }
    return { grid: grid, cols: totalCols };
  }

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

  function drawHatched(x, y, w, h, color) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    for (var d = -h; d < w + h; d += 6) {
      ctx.beginPath(); ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    var t = theme();
    var dpr = window.devicePixelRatio || 1;
    var W = Math.max(320, canvas.getBoundingClientRect().width);
    var H = 310;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var mode = schedSel.value;
    var M = parseInt(mbSlider.value, 10);
    var zStage = parseInt(zeroSel.value, 10);
    mbVal.textContent = String(M);

    var stacked = W < 620;
    var p1 = { x: 48, y: 28, w: stacked ? W - 62 : Math.floor(W * 0.64) - 62, h: stacked ? 132 : H - 64 };
    var p2 = { x: stacked ? 48 : Math.floor(W * 0.64) + 28, y: stacked ? 186 : 28, w: stacked ? W - 62 : W - Math.floor(W * 0.64) - 42, h: stacked ? 104 : H - 64 };

    var sched = buildTimeline(mode, M);
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('a. GPU Stage Spacetime Grid (F: Forward | B: Backward | Hatched: Idle Bubble)', p1.x - 34, p1.y - 9);

    var cellW = p1.w / sched.cols;
    var cellH = (p1.h - 18) / P;
    var bubbleSlots = 0, totalSlots = P * sched.cols;

    for (var r = 0; r < P; r++) {
      var cy = p1.y + r * (cellH + 4);
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = t.muted;
      ctx.fillText('GPU' + r, p1.x - 36, cy + cellH * 0.62);

      for (var c = 0; c < sched.cols; c++) {
        var cx = p1.x + c * cellW;
        var item = sched.grid[r][c];
        if (!item) {
          bubbleSlots++;
          drawHatched(cx + 0.5, cy, cellW - 1, cellH, t.border);
          ctx.strokeStyle = t.border;
          ctx.lineWidth = 0.6;
          ctx.strokeRect(cx + 0.5, cy, cellW - 1, cellH);
        } else {
          if (item.type === 'F') {
            ctx.globalAlpha = 0.25; ctx.fillStyle = t.accent;
            ctx.fillRect(cx + 0.5, cy, cellW - 1, cellH);
            ctx.globalAlpha = 1; ctx.strokeStyle = t.accent;
          } else if (item.type === 'B') {
            ctx.globalAlpha = 0.72; ctx.fillStyle = t.accent;
            ctx.fillRect(cx + 0.5, cy, cellW - 1, cellH);
            ctx.globalAlpha = 1; ctx.strokeStyle = t.heading;
          } else {
            // DualPipe overlapped F+B
            ctx.globalAlpha = 0.92; ctx.fillStyle = t.accent;
            ctx.fillRect(cx + 0.5, cy, cellW - 1, cellH);
            ctx.globalAlpha = 1; ctx.strokeStyle = t.heading;
          }
          ctx.lineWidth = 0.9;
          ctx.strokeRect(cx + 0.5, cy, cellW - 1, cellH);
          if (cellW >= 18) {
            ctx.font = '600 9.5px ui-monospace, monospace';
            ctx.fillStyle = item.type === 'F' ? t.heading : (t.dark ? '#0f172a' : '#ffffff');
            var lbl = item.type === 'FB' ? 'FB' : item.type + item.id;
            ctx.fillText(lbl, cx + 3, cy + cellH * 0.63);
          }
        }
      }
    }

    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.muted;
    ctx.fillText('Clock ticks t = 1 ... ' + sched.cols, p1.x, p1.y + p1.h + 12);

    // Panel 2: 70B Model Per-GPU HBM Breakdown (DP=4, TP=4, PP=4 => 16-way model parallel, 4-way DP)
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('b. 70B Per-GPU HBM (GB)', p2.x - 8, p2.y - 9);

    var psiPerModelShard = 70e9 / (4 * 4); // TP=4 * PP=4 = 16-way static partition => 4.375B params/GPU before ZeRO
    var DP = 4;
    var wGB = (2 * psiPerModelShard / (zStage === 3 ? DP : 1)) / 1e9;
    var gGB = (2 * psiPerModelShard / (zStage >= 2 ? DP : 1)) / 1e9;
    var optGB = (12 * psiPerModelShard / (zStage >= 1 ? DP : 1)) / 1e9;
    if (mode === 'dualpipe') { wGB *= 1.8; } // mirrored DualPipe weights with EP/PP savings
    var inflightMB = mode === 'gpipe' ? M : (mode === '1f1b' ? P : P + 1);
    var actGB = inflightMB * 3.4; // selective checkpointed micro-batch @ S=8192
    var totalGB = wGB + gGB + optGB + actGB;

    var maxAxisGB = 110;
    function mapYGB(gb) { return p2.y + p2.h - Math.min(1, gb / maxAxisGB) * p2.h; }

    // 80 GB H100 limit hairline
    var y80 = mapYGB(80);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = totalGB > 80 ? '#ef4444' : t.muted;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(p2.x, y80); ctx.lineTo(p2.x + p2.w, y80); ctx.stroke();
    ctx.restore();
    ctx.font = '9.5px ui-monospace, monospace';
    ctx.fillStyle = totalGB > 80 ? '#ef4444' : t.muted;
    ctx.fillText('80 GB H100 Cap', p2.x + p2.w - 82, y80 - 4);

    var segs = [
      { name: 'Opt (12Ψ)', gb: optGB, alpha: 0.22 },
      { name: 'Grad (2Ψ)', gb: gGB, alpha: 0.42 },
      { name: 'Wgt (2Ψ)', gb: wGB, alpha: 0.65 },
      { name: 'Act (' + inflightMB + ' mb)', gb: actGB, alpha: 0.92 }
    ];
    var barX = p2.x + 14;
    var barW = Math.min(68, p2.w * 0.38);
    var accGB = 0;
    segs.forEach(function(sg) {
      var yTop = mapYGB(accGB + sg.gb);
      var yBot = mapYGB(accGB);
      var hSeg = Math.max(2, yBot - yTop);
      ctx.globalAlpha = sg.alpha;
      ctx.fillStyle = t.accent;
      ctx.fillRect(barX, yTop, barW, hSeg);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = t.heading;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(barX, yTop, barW, hSeg);
      if (hSeg >= 12) {
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillStyle = t.fg;
        ctx.fillText(sg.name + ': ' + sg.gb.toFixed(1) + 'G', barX + barW + 8, yTop + hSeg * 0.65);
      }
      accGB += sg.gb;
    });

    ctx.strokeStyle = t.heading; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y + p2.h); ctx.lineTo(p2.x + p2.w, p2.y + p2.h); ctx.stroke();

    var bubblePct = ((bubbleSlots / totalSlots) * 100).toFixed(1);
    var fitStatus = totalGB <= 80 ? 'Fits 80GB H100' : 'OOM (>80GB H100!)';
    ppNarrative.textContent = mode.toUpperCase() + ' keeps ' + inflightMB + ' live activation micro-batches on Stage 0 (' + actGB.toFixed(1) + ' GB); total per-GPU HBM = ' + totalGB.toFixed(1) + ' GB (' + fitStatus + ').';
    ppReadout.textContent = 'Pipeline Bubble: ' + bubblePct + '% | Peak HBM: ' + totalGB.toFixed(1) + ' GB';
  }

  schedSel.addEventListener('change', draw);
  mbSlider.addEventListener('input', draw);
  zeroSel.addEventListener('change', draw);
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
