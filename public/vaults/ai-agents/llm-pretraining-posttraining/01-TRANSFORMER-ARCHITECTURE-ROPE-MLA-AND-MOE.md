# Transformer Architecture: Byte-BPE, RoPE/YaRN, MLA & Fine-Grained MoE

## 1. Byte-Level BPE, Vocabulary Sizing & Chunked Cross-Entropy

Every token saved by the tokenizer compounds quadratically in dense attention ($O(S^2)$) and linearly in decode memory bandwidth. Modern frontier tokenizers use **Byte-Level BPE** initialized with all $256$ raw UTF-8 bytes (guaranteeing zero `<unk>` out-of-vocabulary fallbacks) guarded by a strict **pre-tokenization regex** (splitting contractions, whitespace runs, and `\p{N}{1,3}` 1-to-3 digit chunks so multi-digit numbers never merge arbitrarily into inconsistent tokens like `102` + `4` vs `1` + `024`).

Expanding vocabulary size $V$ from $32{,}000$ (2023 era) to **$128{,}256\text{--}256{,}000$** cuts byte-per-token fertility on multilingual text, JSON schemas, and source code by $25\text{--}40\%$, but introduces two memory bottlenecks:

1. **Untied Embedding & LM-Head Parameters**: $2 V d_{\text{model}}$ weights ($V = 152{,}064, d = 8{,}192 \implies 2.49\text{B}$ dense parameters active on *every* token, even in a Sparse MoE).
2. **The FP32 Logit Materialization Spike**: Materializing logits $Z = H W_{\text{unembed}}^\top \in \mathbb{R}^{B \times S \times V}$ in FP32 for numerically stable softmax consumes $4 \cdot B \cdot S \cdot V$ bytes ($B=2, S=8{,}192, V=152{,}064 \implies \mathbf{9.96\text{ GB}}$ for a single tensor, plus another $9.96\text{ GB}$ for $\nabla Z$). Production trainers eliminate this completely via **Fused Chunked / Cut Cross-Entropy** (e.g., Liger-Kernel / Triton CCE), slicing `[B*S, d]` into micro-tiles and accumulating online log-sum-exp directly in SRAM without writing `Z` to HBM.

---

## 2. Pre-RMSNorm, QK-Norm & SwiGLU FFN

### Pre-RMSNorm and QK-Norm Logit Bounding

Frontier architectures place **RMSNorm** prior to both Attention and FFN blocks, preserving an unattenuated identity residual stream $h_L = h_0 + \sum_{l=1}^L f_l(\text{RMSNorm}(h_{l-1}))$:

$$\text{RMSNorm}(x) = \frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^d x_i^2 + \epsilon}} \odot \gamma, \qquad \epsilon \in [10^{-6}, 10^{-5}]$$

Dropping LayerNorm's mean subtraction saves one full reduction pass over SRAM per token with zero perplexity loss. However, because the residual stream norm $\|h_l\|_2$ grows monotonically with depth and learning rate, unnormalized queries and keys produce unbounded attention logits $q_i^\top k_j / \sqrt{d_h} > 88.7$, overflowing BF16/FP8 `exp()` during large-batch pretraining or multimodal token boundaries. Applying per-head **QK-Norm** prior to RoPE strictly bounds logits by Cauchy-Schwarz:

$$\tilde{q}_i = \text{RMSNorm}(q_i), \quad \tilde{k}_j = \text{RMSNorm}(k_j) \implies \left|\frac{\tilde{q}_i^\top \tilde{k}_j}{\sqrt{d_h}}\right| \le \sqrt{d_h}\,\|\gamma_q\|_\infty \|\gamma_k\|_\infty$$

### SwiGLU Parameter-Parity Sizing

Replacing a 2-matrix GELU FFN ($W_1 \in \mathbb{R}^{d \times 4d}, W_2 \in \mathbb{R}^{4d \times d}$, $8d^2$ params) with gated **SwiGLU** introduces three projections:

$$\text{SwiGLU}(x) = \Big(\text{SiLU}(x W_{\text{gate}}) \odot (x W_{\text{up}})\Big) W_{\text{down}}, \qquad \text{SiLU}(z) = \frac{z}{1 + e^{-z}}$$

To preserve $3 d \cdot d_{\text{ff}} \approx 8 d^2$ parameter and FLOP parity while preventing Tensor Core wave quantization, set $d_{\text{ff}} = 256 \cdot \left\lceil \frac{\lfloor 8d / 3 \rfloor}{256} \right\rceil$.

---

## 3. Rotary Position Embeddings (RoPE) & YaRN Extension

RoPE encodes absolute position $m$ into complex $2 \times 2$ block rotations so inner products depend strictly on relative offset $m - n$:

$$\langle R_{\Theta, m}^d q,\, R_{\Theta, n}^d k \rangle = \text{Re}\!\left(\sum_{j=0}^{d_h/2 - 1} q_{[2j:2j+1]} k_{[2j:2j+1]}^* \, e^{i (m - n) \theta_j}\right), \qquad \theta_j = b^{-2j / d_h}$$

Each subspace $j$ oscillates with wavelength $\lambda_j = \frac{2\pi}{\theta_j} = 2\pi b^{2j/d_h}$. When extending context length from $L_{\text{orig}}$ to $L' = s \cdot L_{\text{orig}}$ (scale factor $s > 1$), naive linear Position Interpolation ($\theta'_j = \theta_j / s$) stretches high-frequency local dimensions equally, destroying character-level and syntax-adjacent discrimination.

**YaRN (NTK-by-Parts + Attention Temperature)** partitions subspaces by how many full rotations $r(j) = L_{\text{orig}} / \lambda_j$ occurred during base pretraining ($\alpha = 1, \beta = 32$):

$$\theta'_j = (1 - \gamma(r(j))) \frac{\theta_j}{s} + \gamma(r(j)) \theta_j, \qquad \gamma(r) = \begin{cases} 0 & r < \alpha \;\text{(extrapolation OOD: linear scale)} \\ 1 & r > \beta \;\text{(local syntax: keep exact }\theta_j\text{)} \\ \frac{r - \alpha}{\beta - \alpha} & \alpha \le r \le \beta \;\text{(smooth ramp)} \end{cases}$$

coupled with query/key pre-scaling $\sqrt{1/t} = 0.1 \ln(s) + 1$ so attention softmax entropy stays invariant as $S$ scales from $8\text{K}$ to $128\text{K}\text{--}1\text{M}$.

---

## 4. MHA $\to$ GQA $\to$ DeepSeek Multi-Head Latent Attention (MLA)

<doc-tabs>
<doc-tab title="MHA & GQA Baseline">

Standard Multi-Head Attention caches $2 n_h d_h$ elements per token per layer. **Grouped-Query Attention (GQA)** shares one K/V head across $g = n_h / n_{kv}$ query heads, cutting KV cache size to $2 n_{kv} d_h$ elements—but low-head GQA ($n_{kv} \le 4$) measurably degrades multi-hop retrieval perplexity compared to full MHA because KV expressive rank is hard-truncated per head group.

</doc-tab>
<doc-tab title="MLA Latent Compression & Decoupled RoPE">

**Multi-Head Latent Attention (MLA)** (DeepSeek-V2/V3) projects $h_t \in \mathbb{R}^d$ into a shared low-rank latent vector $c_t^{KV} \in \mathbb{R}^{d_c}$ ($d_c = 512 \ll n_h d_h = 16{,}384$):

$$c_t^{KV} = W^{DKV} h_t, \qquad k_t^C = W^{UK} c_t^{KV}, \qquad v_t^C = W^{UV} c_t^{KV}$$

**Why RoPE Must Be Decoupled**: If RoPE $R_{t-j}$ were applied directly to $k_t^C$, then $q_t^\top k_j = c_t^{Q\top} \big(W^{UQ\top} R_{t-j} W^{UK}\big) c_j^{KV}$ would contain the distance-varying matrix $R_{t-j}$ sandwiched between $W^{UQ}$ and $W^{UK}$, preventing offline weight folding and forcing full `[B, S, n_h, d_h]` decompression during decode! MLA solves this by splitting a tiny shared **positional RoPE key** $k_t^R = \text{RoPE}(W^{KR} h_t) \in \mathbb{R}^{d_h^R}$ ($d_h^R = 64$) alongside per-head RoPE queries $q_{t,i}^R = \text{RoPE}([W^{QR} c_t^Q]_i)$.

</doc-tab>
<doc-tab title="Matrix Absorption Trick">

Because content projections $k_{j,i}^C = W_i^{UK} c_j^{KV}$ carry *no* positional rotation, associative matrix multiplication absorbs $W_i^{UK} \in \mathbb{R}^{d_h \times d_c}$ into query up-projection $W_i^{UQ}$ and absorbs $W_i^{UV}$ into output projection $W^O$:

$$q_{t,i}^\top k_{j,i} = \underbrace{\big(W_i^{UK\top} q_{t,i}^C\big)^\top c_j^{KV}}_{\text{Absorbed score in }\mathbb{R}^{d_c}} + \underbrace{q_{t,i}^{R\top} k_j^R}_{\text{Shared RoPE in }\mathbb{R}^{64}}$$

Unpacked KV heads are **never materialized in HBM** at inference—caching only $d_c + d_h^R = 512 + 64 = \mathbf{576}$ elements/token/layer ($96.5\%$ smaller than MHA, $72\%$ smaller than GQA-8) while matching or beating full MHA perplexity!

</doc-tab>
</doc-tabs>

| Mechanism ($d=7168, n_h=128, d_h=128$) | Cached Tensor Shape / Layer | Elements / Token / Layer | BF16 KV Bytes / Token (61 Layers) | Relative Perplexity |
| :--- | :--- | :--- | :--- | :--- |
| **Multi-Head Attention (MHA)** | $2 \times [128, 128]$ | $32{,}768$ | $4.00\text{ MB}$ | Baseline (Strong) |
| **Grouped-Query Attention (GQA-8)** | $2 \times [8, 128]$ | $2{,}048$ | $249.9\text{ KB}$ | Slight degradation |
| **Multi-Head Latent Attention (MLA)** | $[512] \oplus [64]$ | **$576$** | **$70.3\text{ KB}$** | **Beats MHA** |

---

## 5. Fine-Grained MoE, Aux-Loss-Free Routing & Multi-Token Prediction

### Shared + Fine-Grained Routed Experts & Bias-Only Load Balancing

Instead of coarse top-2 of 8 experts (Mixtral), 2027 frontier MoEs pair **$N_s$ always-on shared experts** (capturing universal syntax/boilerplate without duplicating weights across routed slots) with **$N_r = 256$ fine-grained routed experts** activating $K_r = 8$ per token ($\binom{256}{8} \approx 4.1 \times 10^{14}$ expert combinations).

Classic Switch/GShard auxiliary load-balancing losses ($\mathcal{L}_{\text{aux}} = \alpha N_r \sum_i f_i P_i$) create a fundamental Pareto trap: large $\alpha$ injects non-linguistic routing gradients that degrade validation loss, whereas small $\alpha$ causes expert collapse and All-to-All GPU stragglers. **Auxiliary-Loss-Free Load Balancing** decouples *selection* from *gating*:

$$s_{i,t} = \sigma(u_t^\top e_i), \qquad I_t = \operatorname{TopK}\!\big(\{s_{i,t} + b_i\}_{i=1}^{N_r},\; K_r\big), \qquad g_{i,t} = \frac{s_{i,t}}{\sum_{j \in I_t} s_{j,t}} \;\;(i \in I_t)$$

The dynamic bias $b_i$ shifts *only* the discrete `TopK` mask—never entering the differentiable forward output $g_{i,t}$! After each global training step, if expert $i$'s global token count $c_i$ exceeds mean load $\bar{c}$, $b_i$ steps down via sign-SGD: $b_i \leftarrow b_i + \gamma \cdot \operatorname{sign}(\bar{c} - c_i)$ ($\gamma = 10^{-3}$).

> [!TIP]
> **Multi-Token Prediction (MTP)**: Appending sequential causal MTP modules (weight $\lambda_{\text{MTP}} = 0.3 / D$) that combine $\text{RMSNorm}(h_t^{k-1})$ with $\text{RMSNorm}(\text{Emb}(x_{t+k}))$ via a linear projection and a 1-layer Transformer block forces backbone representations $h_t^0$ to plan multiple tokens ahead during pretraining—and converts directly into a zero-external-model speculative draft head ($85\text{--}90\%$ acceptance rate) at serving time.

```python
import torch
import torch.nn as nn

class AuxLossFreeMoERouter(nn.Module):
    """DeepSeek-V3 style sigmoid router with gradient-free dynamic bias balancing."""
    def __init__(self, d_model: int, n_routed: int = 256, top_k: int = 8, gamma: float = 1e-3):
        super().__init__()
        self.n_routed, self.top_k, self.gamma = n_routed, top_k, gamma
        self.centroids = nn.Parameter(torch.randn(n_routed, d_model) * (d_model ** -0.5))
        self.register_buffer("expert_bias", torch.zeros(n_routed))

    def forward(self, u: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        # u: [T, d_model] -> raw affinity scores s_it in (0, 1)
        scores = torch.sigmoid(u.float() @ self.centroids.float().T)          # [T, N_r]
        # Bias enters ONLY discrete Top-K selection; never corrupts backprop weights!
        _, topk_idx = torch.topk(scores + self.expert_bias, k=self.top_k, dim=-1)
        raw_gates = scores.gather(dim=-1, index=topk_idx)                     # [T, K_r]
        norm_gates = (raw_gates / (raw_gates.sum(dim=-1, keepdim=True) + 1e-20)).to(u.dtype)
        counts = torch.bincount(topk_idx.reshape(-1), minlength=self.n_routed)
        return topk_idx, norm_gates, counts

    @torch.no_grad()
    def step_bias(self, global_counts: torch.Tensor) -> None:
        # Call after distributed all_reduce(global_counts) across all DP/EP ranks
        avg_load = global_counts.float().mean()
        self.expert_bias.add_(self.gamma * torch.sign(avg_load - global_counts.float()))
```

```html preview title="Figure 2 — MLA Latent Tensor Absorption & Aux-Loss-Free MoE Bias Dynamics"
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
    gap: 16px;
    align-items: center;
    padding: 8px 0 10px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    margin-bottom: 10px;
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 11.5px;
  }
  .ctrl { display: flex; align-items: center; gap: 7px; flex: 1 1 180px; }
  .ctrl label { color: var(--docs-muted, #64748b); white-space: nowrap; }
  .ctrl input[type="range"] { flex: 1; accent-color: var(--docs-accent, #0ea5e9); cursor: pointer; }
  .ctrl .val { color: var(--docs-heading, #0f172a); font-weight: 600; min-width: 58px; text-align: right; }
  canvas { width: 100%; height: 315px; display: block; }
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
  <div class="fig-kicker">Figure 2 &middot; Representation Compression &amp; Gradient-Free Sparse Routing</div>
  <div class="fig-title">MLA Cached Tensor Geometry [B, S, d<sub>c</sub> &oplus; d<sub>R</sub>] &amp; Aux-Loss-Free Expert Bias Convergence</div>
  <div class="fig-subtitle">Left: Per-token KV memory blocks (n<sub>h</sub>=128, d<sub>h</sub>=128) under absorbed W<sup>UQ&top;</sup>W<sup>UK</sup>. Right: Zipfian router load balancing via b<sub>i</sub> &larr; b<sub>i</sub> + &gamma;&middot;sign(c&#772; &minus; c<sub>i</sub>).</div>

  <div class="controls-bar">
    <div class="ctrl">
      <label for="gqaHeads">GQA n<sub>kv</sub>:</label>
      <input id="gqaHeads" type="range" min="2" max="32" step="2" value="8">
      <span class="val" id="gqaVal">8 heads</span>
    </div>
    <div class="ctrl">
      <label for="mlaDc">MLA Latent d<sub>c</sub>:</label>
      <input id="mlaDc" type="range" min="256" max="1024" step="64" value="512">
      <span class="val" id="mlaVal">512 + 64</span>
    </div>
    <div class="ctrl">
      <label for="biasSteps">Bias Steps t:</label>
      <input id="biasSteps" type="range" min="0" max="60" step="1" value="32">
      <span class="val" id="stepVal">t = 32</span>
    </div>
  </div>

  <canvas id="archCanvas"></canvas>

  <div class="fig-caption">
    <span id="capText">Scrub Bias Steps t from 0 to 60 to watch hot Zipfian experts shed excess load without auxiliary loss gradients.</span>
    <span class="eq-readout" id="statOut"></span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('archCanvas');
  var ctx = canvas.getContext('2d');
  var gqaIn = document.getElementById('gqaHeads');
  var mlaIn = document.getElementById('mlaDc');
  var stepIn = document.getElementById('biasSteps');
  var gqaVal = document.getElementById('gqaVal');
  var mlaVal = document.getElementById('mlaVal');
  var stepVal = document.getElementById('stepVal');
  var capText = document.getElementById('capText');
  var statOut = document.getElementById('statOut');

  // Deterministic skewed affinities across 12 experts for 400 synthetic tokens
  var N_EXP = 12, N_TOK = 360, TOP_K = 2;
  var baseScores = [];
  for (var tok = 0; tok < N_TOK; tok++) {
    var row = [];
    for (var e = 0; e < N_EXP; e++) {
      var zipf = 0.72 / Math.pow(e + 1, 0.52);
      var wave = 0.24 * Math.sin((tok * 0.37) + e * 1.13) + 0.11 * Math.cos(tok * 0.19 - e * 0.7);
      row.push(Math.max(0.02, Math.min(0.98, zipf + wave)));
    }
    baseScores.push(row);
  }

  function simulateBias(steps) {
    var bias = new Array(N_EXP).fill(0);
    var counts = new Array(N_EXP).fill(0);
    var target = (N_TOK * TOP_K) / N_EXP;
    var gamma = 0.012;
    for (var s = 0; s <= steps; s++) {
      counts.fill(0);
      for (var t = 0; t < N_TOK; t++) {
        var b1 = -1, b2 = -1, v1 = -1e9, v2 = -1e9;
        for (var i = 0; i < N_EXP; i++) {
          var sc = baseScores[t][i] + bias[i];
          if (sc > v1) { v2 = v1; b2 = b1; v1 = sc; b1 = i; }
          else if (sc > v2) { v2 = sc; b2 = i; }
        }
        counts[b1]++; counts[b2]++;
      }
      if (s < steps) {
        for (var j = 0; j < N_EXP; j++) {
          var diff = target - counts[j];
          bias[j] += gamma * (diff > 0.5 ? 1 : (diff < -0.5 ? -1 : 0));
        }
      }
    }
    return { counts: counts, bias: bias, target: target };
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

  function draw() {
    var t = theme();
    var dpr = window.devicePixelRatio || 1;
    var W = Math.max(320, canvas.getBoundingClientRect().width);
    var H = 315;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var nKv = parseInt(gqaIn.value, 10);
    var dC = parseInt(mlaIn.value, 10);
    var dR = 64;
    var steps = parseInt(stepIn.value, 10);

    gqaVal.textContent = nKv + ' heads';
    mlaVal.textContent = dC + ' + ' + dR;
    stepVal.textContent = 't = ' + steps;

    var stacked = W < 620;
    var p1 = { x: 14, y: 26, w: stacked ? W - 28 : Math.floor(W * 0.46) - 22, h: stacked ? 128 : H - 46 };
    var p2 = { x: stacked ? 44 : Math.floor(W * 0.46) + 26, y: stacked ? 182 : 26, w: stacked ? W - 58 : W - Math.floor(W * 0.46) - 40, h: stacked ? 112 : H - 56 };

    // Panel 1: Proportional Tensor Block Diagram (MHA vs GQA vs MLA)
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('a. Per-Token KV Cache Tensor Footprint (128q, d_h=128)', p1.x, p1.y - 8);

    var mhaVals = 2 * 128 * 128; // 32768
    var gqaVals = 2 * nKv * 128;
    var mlaVals = dC + dR;

    var rows = [
      { name: 'MHA', shape: '2 x [B, S, 128, 128]', vals: mhaVals, highlight: false },
      { name: 'GQA-' + nKv, shape: '2 x [B, S, ' + nKv + ', 128]', vals: gqaVals, highlight: false },
      { name: 'MLA', shape: 'c^KV [' + dC + '] + k^R [64]', vals: mlaVals, highlight: true }
    ];

    var rowH = Math.floor((p1.h - 36) / 3);
    var barMaxW = p1.w - 92;
    rows.forEach(function(r, idx) {
      var ry = p1.y + 8 + idx * (rowH + 6);
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillStyle = r.highlight ? t.accent : t.heading;
      ctx.fillText(r.name, p1.x, ry + 14);
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = t.muted;
      ctx.fillText(r.shape, p1.x, ry + 28);

      // Log/sqrt visual bar + exact proportional inset tick
      var bx = p1.x + 88;
      var bw = Math.max(4, (r.vals / mhaVals) * barMaxW);
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, ry + 4, barMaxW, rowH - 14);

      if (r.highlight) {
        var cW = Math.max(3, (dC / mhaVals) * barMaxW);
        var rW = Math.max(2, (dR / mhaVals) * barMaxW);
        ctx.fillStyle = t.accent;
        ctx.fillRect(bx, ry + 4, cW, rowH - 14);
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = t.heading;
        ctx.fillRect(bx + cW + 1, ry + 4, rW, rowH - 14);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = idx === 0 ? 0.22 : 0.42;
        ctx.fillStyle = t.heading;
        ctx.fillRect(bx, ry + 4, bw, rowH - 14);
        ctx.globalAlpha = 1;
      }

      var kb61 = (r.vals * 2 * 61) / 1024;
      var unitStr = kb61 >= 1024 ? (kb61 / 1024).toFixed(2) + ' MB/tok' : kb61.toFixed(1) + ' KB/tok';
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.fillStyle = r.highlight ? t.accent : t.fg;
      ctx.fillText(r.vals + ' vals (' + unitStr + ')', bx + 6, ry + rowH - 14);
    });

    if (!stacked) {
      var noteY = p1.y + p1.h - 14;
      ctx.font = 'italic 11px Georgia, serif';
      ctx.fillStyle = t.muted;
      ctx.fillText('Absorbed decode: q_t^C · (W^UQ^T W^UK) · c_j^KV avoids unpacking K/V.', p1.x, noteY);
    }

    // Panel 2: Aux-Loss-Free Expert Load Bars + Bias Markers
    var sim = simulateBias(steps);
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('b. Routed Expert Token Dispatch c_i(t) & Learned Bias b_i(t)', p2.x - 10, p2.y - 8);

    var maxLoad = 150;
    function mapYLoad(c) { return p2.y + p2.h - Math.min(1, c / maxLoad) * p2.h; }

    // Uniform target line c_bar
    var yTarget = mapYLoad(sim.target);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(p2.x, yTarget); ctx.lineTo(p2.x + p2.w, yTarget); ctx.stroke();
    ctx.restore();
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.accent;
    ctx.fillText('target c̄=' + sim.target.toFixed(0), p2.x + p2.w - 72, yTarget - 5);

    var slotW = p2.w / N_EXP;
    var maxViol = 0;
    for (var k = 0; k < N_EXP; k++) {
      var load = sim.counts[k];
      if (load > maxViol) maxViol = load;
      var xBar = p2.x + k * slotW + slotW * 0.18;
      var wBar = slotW * 0.64;
      var yBar = mapYLoad(load);
      var overloaded = load > sim.target * 1.18;

      ctx.globalAlpha = overloaded ? 0.85 : 0.35;
      ctx.fillStyle = overloaded ? t.heading : t.accent;
      ctx.fillRect(xBar, yBar, wBar, p2.y + p2.h - yBar);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = overloaded ? t.heading : t.accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(xBar, yBar, wBar, p2.y + p2.h - yBar);

      // Plot bias offset marker inside panel
      var biasMidY = p2.y + p2.h * 0.32 - sim.bias[k] * 110;
      ctx.fillStyle = t.heading;
      ctx.beginPath(); ctx.arc(xBar + wBar / 2, Math.max(p2.y + 6, Math.min(p2.y + p2.h - 6, biasMidY)), 2.5, 0, Math.PI * 2); ctx.fill();

      ctx.font = '9.5px ui-monospace, monospace';
      ctx.fillStyle = t.muted;
      ctx.fillText('E' + k, xBar, p2.y + p2.h + 13);
    }

    // Axes hairline
    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y + p2.h); ctx.lineTo(p2.x + p2.w, p2.y + p2.h);
    ctx.stroke();

    var imbalance = (maxViol / sim.target).toFixed(2);
    var mlaSaving = ((1 - mlaVals / gqaVals) * 100).toFixed(1);
    capText.textContent = 'At step t=' + steps + ', max-to-mean expert straggler ratio drops to ' + imbalance + 'x (dots show learned per-expert bias b_i).';
    statOut.textContent = 'MLA vs GQA-' + nKv + ': -' + mlaSaving + '% KV | Straggler Factor: ' + imbalance + 'x';
  }

  gqaIn.addEventListener('input', draw);
  mlaIn.addEventListener('input', draw);
  stepIn.addEventListener('input', draw);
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
