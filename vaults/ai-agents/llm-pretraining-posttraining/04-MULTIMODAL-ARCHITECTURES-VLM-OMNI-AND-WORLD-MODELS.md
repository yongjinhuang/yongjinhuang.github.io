# Multimodal Internals: Native-Res VLMs, Duplex Audio-Omni & Transfusion/MoT

## 1. Architectural Taxonomy of Frontier Multimodal Systems

Multimodal architectures in 2027 divide along two orthogonal axes: **how non-text signals are represented** (continuous embeddings/latents vs. discrete codebook IDs) and **where fusion occurs** (late adapter projection vs. native early-fusion shared attention).

| Paradigm | Representative Systems | Input / Output Representation | Attention Mask Geometry | Core Strength & Primary Limitation |
| :--- | :--- | :--- | :--- | :--- |
| **1. Modular Native-Res VLM** | Qwen2.5-VL, InternVL-3, Pixtral | Continuous SigLIP/NaViT + $2\times 2$ Pixel-Shuffle $\to$ AR Text | Prefix/Causal over interleaved visual patches | SOTA OCR/chart understanding; **cannot natively generate pixels** without external tools |
| **2. Full-Duplex Audio-Omni** | Moshi, GPT-4o Audio, Qwen-Omni | $12.5\text{ Hz}$ Split-RVQ (1 semantic + 7 acoustic codebooks) | Temporal Causal ($12.5\text{ Hz}$) + Depth AR ($8$ RVQ steps) | **$< 200\text{ ms}$ speech-to-speech** with prosody & barge-in; acoustic bitrate vs. horizon trade-off |
| **3. Discrete-Token Early Fusion** | Chameleon, Emu3 | All modalities quantized into unified VQ codebook ($V \approx 65\text{K}$) | Pure Lower-Triangular Causal ($j \le i$) | Uniform next-token objective; VQ loss blurs micro-text/faces & triggers norm competition |
| **4. Hybrid Causal + Diffusion (MoT)** | Transfusion, Bagel, Show-o, MoT | Discrete AR text + Continuous VAE Rectified Flow latents | **Causal on text + Block-Bidirectional inside `<boi>…<eoi>`** | Lossless continuous visual generation + SOTA text reasoning in one shared sequence |

---

## 2. Modular Vision-Language Models: SigLIP, M-RoPE & Pixel-Shuffle

### SigLIP Pairwise Sigmoid Pretraining

Classic CLIP computes bidirectional softmax cross-entropy across a global $B \times B$ similarity matrix, requiring expensive cross-node `AllGather` collectives and $B \ge 32{,}768$ to converge. **SigLIP** replaces global softmax with independent pairwise binary logistic classification ($z_{ij} = +1$ for matched image-text pairs, $-1$ otherwise, initialized with bias $b = -10$ to counter heavy negative-pair skew):

$$\mathcal{L}_{\text{SigLIP}} = -\frac{1}{|B|} \sum_{i=1}^{|B|} \sum_{j=1}^{|B|} \log \frac{1}{1 + \exp\!\big(z_{ij}(-t \, \hat{x}_i \cdot \hat{y}_j + b)\big)}$$

Each GPU tile computes exact partial sums locally via Ring chunking without materializing the global $O(B^2)$ matrix, unlocking higher-resolution dense OCR pretraining.

### Dynamic Tiling (AnyRes) vs. Native-Resolution NaViT + 2D / M-RoPE

<doc-tabs>
<doc-tab title="Dynamic Tiling (AnyRes)">

To feed a $1344 \times 896$ document into a fixed $336 \times 336$ ViT without aspect-ratio distortion, **AnyRes** slices the image into a $4 \times 3$ grid of $336\text{px}$ local crops plus one $336\text{px}$ global thumbnail. While simple to bolt onto frozen ViTs, hard crop seams sever table borders, long code lines, and bounding-box coordinates across tile boundaries.

</doc-tab>
<doc-tab title="Native-Res NaViT + Multimodal RoPE (M-RoPE)">

**Native-Resolution ViTs** (Qwen2.5-VL) pack variable-shape patch grids directly using block-diagonal FlashAttention (windowed in early ViT layers, full self-attention every 4th layer) and **Multimodal Rotary Position Embedding (M-RoPE)**, which partitions head channels into **$(t, h, w)$** frequency slices:
- **1D Text**: sets $(t, h, w) = (m, m, m)$, reducing mathematically identically to standard 1D RoPE!
- **2D Images**: holds $t$ constant while $(h, w)$ step along physical patch row and column indices.
- **Video Streams**: increments $t$ proportional to real wall-clock frame intervals ($\Delta \tau$ ms) so variable-FPS video understanding requires zero architectural changes.

</doc-tab>
<doc-tab title="2×2 Pixel-Shuffle Compression">

A $1344 \times 1344$ image at $14 \times 14$ patch stride emits $96 \times 96 = 9{,}216$ patches. Before entering the LLM backbone, **$2 \times 2$ Pixel-Shuffle (Space-to-Depth)**folds each $2 \times 2$ spatial neighborhood along channels (`[H, W, C] -> [H/2, W/2, 4C]`) followed by a 2-layer SwiGLU MLP (`4C -> d_model`), achieving a **$4\times$ visual token reduction** ($9{,}216 \to 2{,}304$) while preserving lossless sub-patch OCR detail.

</doc-tab>
</doc-tabs>

---

## 3. Native Early-Fusion Audio-Omni: Split-RVQ & Sub-250ms Duplex Speech

Cascaded voice pipelines (`VAD -> Whisper ASR -> Text LLM -> Streaming TTS`) incur an irreducible **$900\text{--}2{,}200\text{ ms}$ turn-taking floor** (dominated by $300\text{--}600\text{ ms}$ end-of-speech VAD silence thresholds) and strip vocal prosody, hesitation, laughter, and simultaneous user barge-ins.

Native Audio-Omni architectures (Moshi / Mimi) compress $24\text{ kHz}$ PCM audio into a **$12.5\text{ Hz}$ frame stream** ($1$ frame $= 80\text{ ms}$) quantized via **Split Residual Vector Quantization ($Q = 8$ codebooks)**:

1. **Semantic-Acoustic Disentanglement**: Codebook $q = 1$ is distilled directly against WavLM representations to encode phonetic/semantic content, while residual Codebooks $q = 2\dots 8$ capture speaker timbre, prosody, and acoustic environment.
2. **Temporal + Depth Dual-AR Hierarchy (`RQ-Transformer`)**: Unrolling $8 \times 12.5 = 100\text{ tok/s}$ horizontally through a 70B LLM wastes $8\times$ sequence capacity. Instead, the **70B Temporal Backbone** steps once every $80\text{ ms}$ ($12.5\text{ Hz}$) over summed multi-stream embeddings (simultaneously ingesting the user's live mic RVQ stream *and* the assistant's own output RVQ stream for full-duplex interruption!). At each $80\text{ ms}$ tick, it first emits a time-aligned text token (**Inner Monologue**, preventing intelligence collapse on pure audio generation) and passes $h_t$ to a tiny $100\text{M}$-param **Depth Transformer** that decodes all $8$ RVQ codebooks in $< 4\text{ ms}$—achieving **$< 200\text{ ms}$ end-to-end conversational latency**.

---

## 4. Unified Understanding + Generation: Transfusion & Mixture-of-Transformers

Pure discrete-token early fusion (Chameleon) quantizes images into $1{,}024$ VQ-GAN integers and trains one causal cross-entropy head, but requires **QK-Norm + z-loss** ($\lambda_z \log^2 \sum_v e^{z_v}$) to stop vision/text hidden-norm divergence and still loses crisp visual detail due to discrete codebook bottlenecks.

**Transfusion** and **Mixture-of-Transformers (MoT)** retain discrete autoregressive tokens for text while keeping images/video in **continuous VAE latent space**, interleaving `<boi> [P continuous patch vectors] <eoi>` directly inside the token stream:

$$\mathcal{L}_{\text{total}} = \mathcal{L}_{\text{CE}}\!\big(y_{\text{text}}\big) + \lambda_{\text{FM}} \, \mathbb{E}_{\tau \sim \mathcal{U}(0,1),\, \epsilon \sim \mathcal{N}(0,I)}\!\left[\left\| v_\theta\!\left((1-\tau)z_0 + \tau\epsilon,\, \tau,\, c_{<\text{span}}\right) - (\epsilon - z_0) \right\|_2^2\right]$$

> [!IMPORTANT]
> **Two Critical Engineering Invariants in Hybrid Causal-Diffusion Training**:
> 1. **Clean-Latent Teacher Forcing on Multi-Turn Sequences**: If a sequence contains `Image 1 -> Text Reply -> Image 2`, corrupting `Image 1` to noise level $\tau_1 = 0.85$ destroys the visual conditioning needed by `Text Reply`! Multi-image trainers pack **both** clean $\tau=0$ conditioning tokens and noised $\tau > 0$ target tokens in the sequence, masking later spans so they attend *only* to the clean $\tau=0$ prefix copy while the flow-matching head predicts velocity on the noised copy.
> 2. **Modality-Untied MoT Parameters**: Sharing dense FFN/QKV matrices across discrete text embeddings and noisy continuous diffusion latents wastes capacity resolving gradient conflicts. **Mixture-of-Transformers (MoT)** routes text tokens through `W_QKV^text / FFN^text` and diffusion latents through `W_QKV^gen / FFN^gen` while **sharing global self-attention** across the entire sequence—matching $2\times$ larger dense models at identical FLOPs!

```python
import torch
from torch.nn.attention.flex_attention import create_block_mask

def build_transfusion_mask(span_ids: torch.Tensor, seq_len: int):
    """
    Hybrid Causal + Intra-Image Bidirectional mask for PyTorch FlexAttention.
    span_ids: [S] integer tensor -> 0 for causal text/audio tokens;
              positive integer k (1, 2, ...) for all patches belonging to image k.
    """
    def transfusion_mask_mod(b, h, q_idx, kv_idx):
        causal_ok = q_idx >= kv_idx
        same_image_span = (span_ids[q_idx] > 0) & (span_ids[q_idx] == span_ids[kv_idx])
        return causal_ok | same_image_span

    return create_block_mask(
        transfusion_mask_mod, B=None, H=None, Q_LEN=seq_len, KV_LEN=seq_len, device=span_ids.device
    )
```

```html preview title="Figure 5 — Hybrid Causal + Block-Bidirectional Attention Matrix & Multimodal Stream Explorer"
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
  .ctrl { display: flex; align-items: center; gap: 7px; flex: 1 1 180px; }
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
  .ctrl .val { color: var(--docs-heading, #0f172a); font-weight: 600; min-width: 48px; text-align: right; }
  canvas { width: 100%; height: 325px; display: block; cursor: crosshair; }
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
  <div class="fig-kicker">Figure 5 &middot; Interleaved Sequence Masking M<sub>q,k</sub> &amp; Token-Budget Physics</div>
  <div class="fig-title">Hybrid Causal + Intra-Image Bidirectional Attention Matrix &amp; Clean-Copy Conditioning</div>
  <div class="fig-subtitle">Hover or scrub query index q across an interleaved Omni sequence: [Text] &rarr; [Img1 Clean/Noised] &rarr; [12.5Hz RVQ Audio] &rarr; [CoT] &rarr; [Gen Img2].</div>

  <div class="controls-bar">
    <div class="ctrl">
      <label for="maskMode">Mask Topology:</label>
      <select id="maskMode">
        <option value="transfusion" selected>Transfusion / MoT (Causal + Block-Bidir + Clean Copy)</option>
        <option value="chameleon">Chameleon / Emu3 (Pure Lower-Triangular Causal)</option>
        <option value="naive_leak">Broken Naive Diffusion (Downstream Sees Noised z_&tau;!)</option>
      </select>
    </div>
    <div class="ctrl">
      <label for="psMode">Pixel-Shuffle:</label>
      <select id="psMode">
        <option value="1">1x1 Raw ViT (9,216 tok/img)</option>
        <option value="4" selected>2x2 Shuffle (2,304 tok/img)</option>
        <option value="16">4x4 Resampler (576 tok/img)</option>
      </select>
    </div>
    <div class="ctrl">
      <label for="qRow">Inspect Query q:</label>
      <input id="qRow" type="range" min="0" max="19" step="1" value="17">
      <span class="val" id="qRowVal">q = 17</span>
    </div>
  </div>

  <canvas id="mmCanvas"></canvas>

  <div class="fig-caption">
    <span id="mmNarrative"></span>
    <span class="eq-readout" id="mmStats"></span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('mmCanvas');
  var ctx = canvas.getContext('2d');
  var maskModeEl = document.getElementById('maskMode');
  var psModeEl = document.getElementById('psMode');
  var qRowEl = document.getElementById('qRow');
  var qRowVal = document.getElementById('qRowVal');
  var mmNarrative = document.getElementById('mmNarrative');
  var mmStats = document.getElementById('mmStats');

  // 20 symbolic positions representing a multi-turn multimodal training pack
  var TOKENS = [
    { lbl: 't0', mod: 'text', span: 0, desc: 'System / User Prompt', loss: 'CE (masked)' },
    { lbl: 't1', mod: 'text', span: 0, desc: 'System / User Prompt', loss: 'CE (masked)' },
    { lbl: 'c0', mod: 'img_clean', span: 1, desc: 'Img1 Clean Latent (tau=0)', loss: 'Conditioning only' },
    { lbl: 'c1', mod: 'img_clean', span: 1, desc: 'Img1 Clean Latent (tau=0)', loss: 'Conditioning only' },
    { lbl: 'c2', mod: 'img_clean', span: 1, desc: 'Img1 Clean Latent (tau=0)', loss: 'Conditioning only' },
    { lbl: 'n0', mod: 'img_noise', span: 2, desc: 'Img1 Noised z_tau (Teacher Force)', loss: 'Flow Matching ||v - (e-z0)||^2' },
    { lbl: 'n1', mod: 'img_noise', span: 2, desc: 'Img1 Noised z_tau (Teacher Force)', loss: 'Flow Matching ||v - (e-z0)||^2' },
    { lbl: 'n2', mod: 'img_noise', span: 2, desc: 'Img1 Noised z_tau (Teacher Force)', loss: 'Flow Matching ||v - (e-z0)||^2' },
    { lbl: 'a0', mod: 'audio', span: 0, desc: '12.5Hz Split-RVQ Frame (80ms)', loss: 'Inner Monologue + 8-RVQ Depth CE' },
    { lbl: 'a1', mod: 'audio', span: 0, desc: '12.5Hz Split-RVQ Frame (80ms)', loss: 'Inner Monologue + 8-RVQ Depth CE' },
    { lbl: 'a2', mod: 'audio', span: 0, desc: '12.5Hz Split-RVQ Frame (80ms)', loss: 'Inner Monologue + 8-RVQ Depth CE' },
    { lbl: 'r0', mod: 'text', span: 0, desc: 'Assistant Reasoning Token', loss: 'Next-Token Cross-Entropy L_CE' },
    { lbl: 'r1', mod: 'text', span: 0, desc: 'Assistant Reasoning Token', loss: 'Next-Token Cross-Entropy L_CE' },
    { lbl: 'r2', mod: 'text', span: 0, desc: 'Assistant Reasoning Token', loss: 'Next-Token Cross-Entropy L_CE' },
    { lbl: 'b0', mod: 'text', span: 0, desc: '<boi> Image-Start Delimiter', loss: 'Next-Token Cross-Entropy L_CE' },
    { lbl: 'g0', mod: 'img_gen', span: 3, desc: 'Generated Img2 Patch Latent', loss: 'Rectified Flow Velocity L_FM' },
    { lbl: 'g1', mod: 'img_gen', span: 3, desc: 'Generated Img2 Patch Latent', loss: 'Rectified Flow Velocity L_FM' },
    { lbl: 'g2', mod: 'img_gen', span: 3, desc: 'Generated Img2 Patch Latent', loss: 'Rectified Flow Velocity L_FM' },
    { lbl: 'g3', mod: 'img_gen', span: 3, desc: 'Generated Img2 Patch Latent', loss: 'Rectified Flow Velocity L_FM' },
    { lbl: 'e0', mod: 'text', span: 0, desc: '<eoi> Image-End Delimiter', loss: 'Next-Token Cross-Entropy L_CE' }
  ];
  var N = TOKENS.length;

  function canAttend(mode, q, k) {
    var tq = TOKENS[q], tk = TOKENS[k];
    if (mode === 'chameleon') {
      // Discrete VQ tokens: no duplicate noised buffer needed, strictly causal j <= i
      if (tq.mod === 'img_noise' || tk.mod === 'img_noise') return false;
      return k <= q;
    }
    if (mode === 'naive_leak') {
      // Broken naive diffusion without clean-copy masking: downstream attends to corrupted z_tau!
      if (tq.mod === 'img_clean' || tk.mod === 'img_clean') return false;
      if (tq.span > 0 && tq.span === tk.span) return true;
      return k <= q;
    }
    // Transfusion / MoT proper mask:
    // 1. Noised Img1 span (span=2) attends to prior prompt (k<2) + bidirectionally within itself (span=2), NEVER seen by downstream q >= 8!
    if (tk.span === 2 && tq.span !== 2) return false;
    if (tq.span === 2 && tk.span === 1) return false; // noised Img1 cannot cheat by peeking at clean Img1!
    if (tq.span > 0 && tq.span === tk.span) return true; // full 2D bidirectional inside any image span
    return k <= q;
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

  var matrixBox = { x: 0, y: 0, size: 0 };

  function draw() {
    var t = theme();
    var dpr = window.devicePixelRatio || 1;
    var W = Math.max(320, canvas.getBoundingClientRect().width);
    var H = 325;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var mode = maskModeEl.value;
    var psDiv = parseInt(psModeEl.value, 10);
    var qSel = parseInt(qRowEl.value, 10);
    qRowVal.textContent = 'q = ' + qSel + ' (' + TOKENS[qSel].lbl + ')';

    var stacked = W < 580;
    var mSize = stacked ? Math.min(W - 60, 220) : Math.min(248, H - 52);
    var mx = 42, my = 34;
    matrixBox = { x: mx, y: my, size: mSize };
    var cell = mSize / N;

    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('a. Attention Mask M_{q,k} (Rows: Query q | Cols: Key k)', mx - 18, my - 16);

    // Top modality color strip along columns + left strip along rows
    function modAlpha(mod) {
      if (mod === 'text') return 0.22;
      if (mod === 'audio') return 0.45;
      if (mod === 'img_clean') return 0.68;
      if (mod === 'img_noise') return 0.35;
      return 0.92; // img_gen
    }

    for (var i = 0; i < N; i++) {
      ctx.globalAlpha = modAlpha(TOKENS[i].mod);
      ctx.fillStyle = TOKENS[i].mod === 'img_noise' ? '#f59e0b' : t.accent;
      ctx.fillRect(mx + i * cell, my - 8, cell - 1, 5);
      ctx.fillRect(mx - 8, my + i * cell, 5, cell - 1);
      ctx.globalAlpha = 1;
    }

    var attendedCount = 0;
    for (var q = 0; q < N; q++) {
      for (var k = 0; k < N; k++) {
        var allowed = canAttend(mode, q, k);
        var cx = mx + k * cell, cy = my + q * cell;
        var isSelRow = (q === qSel);
        if (isSelRow && allowed) attendedCount++;

        if (allowed) {
          var isBidir = (k > q);
          ctx.globalAlpha = isSelRow ? 0.95 : (isBidir ? 0.62 : 0.28);
          ctx.fillStyle = (mode === 'naive_leak' && TOKENS[k].mod === 'img_noise' && q >= 8) ? '#ef4444' : t.accent;
          ctx.fillRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
          ctx.globalAlpha = 1;
        } else {
          ctx.strokeStyle = t.border;
          ctx.lineWidth = 0.35;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
        }
      }
    }

    // Highlight selected query row outline
    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(mx, my + qSel * cell, mSize, cell);
    ctx.strokeRect(mx, my, mSize, mSize);

    // Right panel: Live Architectural Inspector & Sequence Token-Stream Budget
    if (!stacked) {
      var rx = mx + mSize + 28;
      var rw = W - rx - 14;
      ctx.font = 'italic 11.5px Georgia, serif';
      ctx.fillStyle = t.heading;
      ctx.fillText('b. Selected Query Inspector & Stream Budget', rx, my - 16);

      var cur = TOKENS[qSel];
      ctx.font = '600 12px ui-monospace, monospace';
      ctx.fillStyle = t.accent;
      ctx.fillText('Query q=' + qSel + ' [' + cur.lbl + '] — ' + cur.desc, rx, my + 12);

      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = t.fg;
      ctx.fillText('Active Objective : ' + cur.loss, rx, my + 32);
      ctx.fillText('Attended Keys    : ' + attendedCount + ' / ' + N + ' positions', rx, my + 50);

      var maskNote = cur.span > 0
        ? '2D Block-Bidirectional inside image span + Causal prefix'
        : 'Strictly Causal (j <= i); skips noised z_tau buffers';
      if (mode === 'chameleon') maskNote = 'Pure Lower-Triangular Causal (discrete VQ tokens)';
      if (mode === 'naive_leak' && qSel >= 8) maskNote = 'BUG: Attending to corrupted z_tau leaks diffusion noise!';
      ctx.fillStyle = (mode === 'naive_leak' && qSel >= 8) ? '#ef4444' : t.muted;
      ctx.fillText('Receptive Field  : ' + maskNote, rx, my + 68);

      // Proportional Token Budget Breakdown for 2x 1344px images + 20s Duplex Audio + 1.2k Text
      var imgTok = Math.round(9216 / psDiv) * 2;
      var audTok = Math.round(20 * 12.5); // 20s @ 12.5 Hz Temporal Backbone!
      var txtTok = 1200;
      var totTok = imgTok + audTok + txtTok;

      var by = my + 104;
      ctx.font = 'italic 11.5px Georgia, serif';
      ctx.fillStyle = t.heading;
      ctx.fillText('Sequence Prefill Length (2x 1344px Imgs + 20s Audio + 1.2k Text):', rx, by);

      var barY = by + 12, barH = 24;
      var wImg = (imgTok / totTok) * rw;
      var wAud = (audTok / totTok) * rw;
      var wTxt = rw - wImg - wAud;

      ctx.globalAlpha = 0.85; ctx.fillStyle = t.accent; ctx.fillRect(rx, barY, wImg, barH);
      ctx.globalAlpha = 0.48; ctx.fillStyle = t.accent; ctx.fillRect(rx + wImg, barY, wAud, barH);
      ctx.globalAlpha = 0.20; ctx.fillStyle = t.heading; ctx.fillRect(rx + wImg + wAud, barY, wTxt, barH);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = t.heading; ctx.lineWidth = 0.9; ctx.strokeRect(rx, barY, rw, barH);

      ctx.font = '10.5px ui-monospace, monospace';
      ctx.fillStyle = t.fg;
      ctx.fillText('Vision Patches   : ' + imgTok + ' tok (' + Math.round(imgTok / totTok * 100) + '%)', rx, barY + 42);
      ctx.fillText('20s Audio @12.5Hz: ' + audTok + ' backbone steps (Depth AR unrolls 8 RVQ)', rx, barY + 58);
      ctx.fillText('Text + CoT       : ' + txtTok + ' tok | Total S = ' + totTok + ' tokens', rx, barY + 74);

      var attnFlopSaving = (1 - Math.pow(totTok / (18432 + 250 + 1200), 2)) * 100;
      ctx.fillStyle = t.accent;
      ctx.fillText('Quadratic O(S^2) Attention FLOP Reduction vs 1x1 ViT: ' + Math.max(0, attnFlopSaving).toFixed(1) + '%', rx, barY + 96);
    }

    var imgPer = Math.round(9216 / psDiv);
    mmNarrative.textContent = 'Click/hover matrix rows: in Transfusion/MoT, generated patches g0..g3 attend bidirectionally to each other (upper-right block above diagonal) while seeing clean Img1 (c0..c2) and skipping noised n0..n2.';
    mmStats.textContent = 'Img Tokens: ' + imgPer + '/img | 20s Audio: 250 steps (12.5 Hz)';
  }

  canvas.addEventListener('mousemove', function(e) {
    var rect = canvas.getBoundingClientRect();
    var y = e.clientY - rect.top;
    var x = e.clientX - rect.left;
    if (x >= matrixBox.x && x <= matrixBox.x + matrixBox.size && y >= matrixBox.y && y <= matrixBox.y + matrixBox.size) {
      var row = Math.floor(((y - matrixBox.y) / matrixBox.size) * N);
      if (row >= 0 && row < N && row !== parseInt(qRowEl.value, 10)) {
        qRowEl.value = String(row);
        draw();
      }
    }
  });

  maskModeEl.addEventListener('change', draw);
  psModeEl.addEventListener('change', draw);
  qRowEl.addEventListener('input', draw);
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
