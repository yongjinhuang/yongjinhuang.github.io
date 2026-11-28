# Post-Training Internals: SFT, PPO, DPO, GRPO/DAPO & RLVR

## 1. SFT Memorization vs. Reinforcement Learning Generalization

Supervised Fine-Tuning minimizes teacher-forced next-token cross-entropy over static demonstration pairs $(x, y^*)$ with prompt tokens masked (`labels = -100`):

$$\mathcal{L}_{\text{SFT}}(\theta) = -\mathbb{E}_{(x, y^*)}\!\left[\sum_{t=1}^{|y^*|} \log \pi_\theta(y_t^* \mid x, y_{<t}^*)\right]$$

Because gradients are evaluated exclusively on ground-truth prefixes $y_{<t}^*$, SFT suffers **exposure bias**: at inference time, a single uncalibrated token step pushes the context out-of-distribution relative to demonstrator trajectories. Empirically (Chu et al., DeepSeek-R1), **SFT memorizes formatting, tool syntax, and exemplar templates, whereas on-policy RL generalizes** by sampling self-generated rollouts $y \sim \pi_\theta(\cdot \mid x)$ and reinforcing any trajectory that reaches verified correctness—amplifying latent backtracking and self-verification behaviors (`"Wait, let me re-evaluate sign..."`) without human-authored traces.

---

## 2. Classic 4-Model RLHF-PPO vs. Direct Preference Optimization (DPO)

| Post-Training Paradigm | Resident Models in HBM | Advantage / Signal Estimator | Core Systems or Optimization Failure Mode |
| :--- | :--- | :--- | :--- |
| **RLHF-PPO (InstructGPT)** | 4: Actor $\pi_\theta$, Critic $V_\psi$, Ref $\pi_{\text{ref}}$, RM $R_\phi$ | Token-level $\hat{A}_t^{\text{GAE}(\gamma,\lambda)}$ via learned $V_\psi(s_t)$ | Critic $V_\psi$ doubles trainable $16\Psi$ AdamW HBM and fails credit assignment across $16\text{K}$-token CoTs |
| **Offline DPO** | 2: Actor $\pi_\theta$, Frozen Ref $\pi_{\text{ref}}$ | Implicit reward margin $\beta \log \frac{\pi_\theta(y_w)}{\pi_{\text{ref}}(y_w)} - \beta \log \frac{\pi_\theta(y_l)}{\pi_{\text{ref}}(y_l)}$ | **Likelihood displacement**: *both* $\log \pi_\theta(y_w)$ and $\log \pi_\theta(y_l)$ drop while OOD tokens spike |
| **Vanilla GRPO (DeepSeekMath/R1)** | 2: Actor $\pi_\theta$, Ref $\pi_{\text{ref}}$ (+ Verifier) | Group z-score $\hat{A}_{i,t} = \frac{r_i - \mu_{\mathbf{r}}}{\sigma_{\mathbf{r}} + \epsilon}$ over $G$ rollouts | Symmetric $\varepsilon=0.2$ entropy collapse; $1/|o_i|$ length bloat on errors; dead $\sigma_{\mathbf{r}}=0$ groups |
| **DAPO / Dr. GRPO (2025–2027)** | 1–2: Actor $\pi_\theta$ ($\beta=0$ on pure RLVR) | Unbiased $(r_i - \mu_{\mathbf{r}})$, Clip-Higher $[\varepsilon_{\text{low}}, \varepsilon_{\text{high}}]$, Dynamic Sampling | Long-tail rollout stragglers requiring async disaggregated vLLM + FSDP RL engines |

### PPO Per-Token KL & Generalized Advantage Estimation (GAE)

InstructGPT trains a scalar Reward Model $R_\phi(x, y)$ under the Bradley-Terry pairwise preference model $\mathcal{L}_{\text{RM}} = -\mathbb{E}[\log \sigma(R_\phi(x, y_w) - R_\phi(x, y_l))]$, defines token rewards $r_t = -\beta \log \frac{\pi_\theta(y_t|s_t)}{\pi_{\text{ref}}(y_t|s_t)} + \mathbb{I}[t=T] R_\phi(x, y)$, and estimates variance-reduced token advantages via $V_\psi$:

$$\delta_t = r_t + \gamma V_\psi(s_{t+1}) - V_\psi(s_t), \qquad \hat{A}_t^{\text{GAE}} = \sum_{l=0}^{T-t} (\gamma \lambda)^l \delta_{t+l}$$

### DPO Implicit Reward Substitution & Likelihood Displacement

Maximizing $\mathbb{E}_{\pi}[r(x,y)] - \beta \mathbb{D}_{\text{KL}}(\pi \,\|\, \pi_{\text{ref}})$ has exact closed-form solution $\pi^*(y|x) = \frac{1}{Z(x)} \pi_{\text{ref}}(y|x) \exp\!\left(\frac{1}{\beta} r(x,y)\right)$. Solving for $r(x, y) = \beta \log \frac{\pi^*(y|x)}{\pi_{\text{ref}}(y|x)} + \beta \log Z(x)$ and substituting into Bradley-Terry cancels the intractable partition function $Z(x)$:

$$\mathcal{L}_{\text{DPO}}(\theta) = -\mathbb{E}_{(x, y_w, y_l)}\!\left[\log \sigma\!\left(\beta \log \frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta \log \frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)}\right)\right]$$

> [!WARNING]
> **Why Offline DPO Degrades Reasoning**: Notice $\nabla_\theta \mathcal{L}_{\text{DPO}}$ only widens the *gap* between $y_w$ and $y_l$. When $y_w$ and $y_l$ share $95\%$ identical reasoning tokens (e.g., differing only in the final arithmetic step), DPO frequently drives $\log \pi_\theta(y_w \mid x)$ *downward* faster on $y_l$ than $y_w$, shifting probability mass onto degenerate repetitive or out-of-distribution strings. Always add an anchor NLL term ($+\alpha \mathcal{L}_{\text{SFT}}(y_w)$, as in RPO) or refresh pairs via **Online Iterative DPO**.

---

## 3. DeepSeek-R1 GRPO, DAPO & Dr. GRPO Breakthroughs

### Group Relative Policy Optimization (GRPO)

GRPO eliminates the Value Critic $V_\psi$ entirely (halving training optimizer memory) by sampling $G$ completions $\{o_1, \dots, o_G\} \sim \pi_{\theta_{\text{old}}}(\cdot \mid q)$ per prompt and computing sequence-level group baseline statistics $\mu_{\mathbf{r}} = \operatorname{mean}(\mathbf{r})$, $\sigma_{\mathbf{r}} = \operatorname{std}(\mathbf{r})$. Letting importance ratio $r_{i,t}(\theta) = \frac{\pi_\theta(o_{i,t} \mid q, o_{i,<t})}{\pi_{\theta_{\text{old}}}(o_{i,t} \mid q, o_{i,<t})}$, vanilla GRPO maximizes:

$$\mathcal{J}_{\text{GRPO}}(\theta) = \mathbb{E}_{q, \{o_i\}}\!\left[\frac{1}{G} \sum_{i=1}^G \frac{1}{|o_i|} \sum_{t=1}^{|o_i|} \Big(\min\!\big(r_{i,t}\hat{A}_i,\, \operatorname{clip}(r_{i,t}, 1-\varepsilon, 1+\varepsilon)\hat{A}_i\big) - \beta \mathbb{D}_{\text{KL}}^{(k_3)}\Big)\right]$$

where $\hat{A}_i = \frac{r_i - \mu_{\mathbf{r}}}{\sigma_{\mathbf{r}} + \epsilon}$ and Schulman's unbiased non-negative $k_3$ estimator is $\mathbb{D}_{\text{KL}}^{(k_3)} = \frac{\pi_{\text{ref}}}{\pi_\theta} - \log \frac{\pi_{\text{ref}}}{\pi_\theta} - 1$.

### Three Pathologies Fixed by DAPO & Dr. GRPO

<doc-steps>
<doc-step title="1. Entropy Collapse → DAPO Clip-Higher [1 − ε_low, 1 + ε_high]">

Under symmetric $\varepsilon = 0.20$, a high-confidence exploitation token ($p_{\text{old}} = 0.80$) can jump $+0.16$ per update ($0.80 \to 0.96$), whereas a low-probability reasoning bifurcation token (`"Alternatively"`, $p_{\text{old}} = 0.01$) hits the upper clip ceiling at $0.012$ ($+0.002$)! Policy entropy collapses prematurely, killing pass@$k$ diversity. **DAPO** decouples $\varepsilon_{\text{low}} = 0.20$ and **$\varepsilon_{\text{high}} = 0.28$**, allowing rare positive-advantage exploration tokens room to grow while preserving tight $\varepsilon_{\text{low}}$ protection against negative-advantage collapse.

</doc-step>
<doc-step title="2. Zero-Variance Dead Groups → DAPO Dynamic Sampling">

As accuracy climbs, many prompts produce $G/G$ passes ($\sigma_{\mathbf{r}} = 0$) or $0/G$ passes ($\sigma_{\mathbf{r}} = 0$), yielding $\hat{A}_i = 0$ across all $G$ sequences. If half a batch has $\sigma_{\mathbf{r}} = 0$, effective gradient batch size halves and variance spikes. **Dynamic Sampling** over-generates rollout groups and filters out prompts unless $0 < \sum_{i=1}^G \mathbb{I}[\text{correct}(o_i)] < G$.

</doc-step>
<doc-step title="3. Length Bloat & Difficulty Bias → Dr. GRPO & Token-Level Normalization">

Dividing each sequence by $\frac{1}{|o_i|}$ in Vanilla GRPO creates a perverse incentive: among **incorrect** traces ($\hat{A}_i < 0$), a rambling $8{,}000$-token failure receives $8\times$ smaller per-token penalty than a concise $1{,}000$-token failure—actively training failed rollouts to pad length until `max_tokens`! Simultaneously, dividing by $\sigma_{\mathbf{r}}$ inflates gradients on extreme $1$-of-$G$ prompts. **Dr. GRPO** removes *both* $|o_i|$ and $\sigma_{\mathbf{r}}$ ($\tilde{A}_i = r_i - \mu_{\mathbf{r}}$, normalizing by constant $G \cdot L_{\max}$), while **DAPO** normalizes over total group tokens $\frac{1}{\sum_{i=1}^G |o_i|}$ and sets $\beta = 0$ on pure RLVR tasks.

</doc-step>
</doc-steps>

---

## 4. RLVR Verifiable Environments, PRMs & Disaggregated RL Engines

**Reinforcement Learning with Verifiable Rewards (RLVR)** replaces gameable neural Reward Models with deterministic execution oracles: containerized unit-test sandboxes (SWE-bench/competitive coding), SymPy/Lean4 AST verifiers, and strict XML/language-consistency parsers. Neural **Process Reward Models (PRMs)** that score intermediate reasoning steps theoretically densify credit assignment, but suffer severe **step-level reward hacking** at scale (models split trivial algebra across 40 vacuous steps to farm positive step scores) unless anchored to Monte-Carlo outcome rollouts.

```python
import torch

def dapo_dr_grpo_loss(
    logp_new: torch.Tensor,      # [B*G, S] current actor token log-probs
    logp_old: torch.Tensor,      # [B*G, S] rollout actor token log-probs
    rewards: torch.Tensor,       # [B, G] binary/scalar verifiable rewards
    resp_mask: torch.Tensor,     # [B*G, S] 1.0 on generated tokens, 0.0 on prompt/pad
    eps_low: float = 0.20,
    eps_high: float = 0.28,
    max_gen_len: int = 8192,     # Constant denominator (Dr. GRPO unbiased length norm)
) -> torch.Tensor:
    B, G = rewards.shape
    # Unbiased group-centered advantage (no 1/std difficulty distortion!)
    adv_seq = (rewards - rewards.mean(dim=-1, keepdim=True)).reshape(B * G, 1)  # [B*G, 1]

    # Log-space clamped importance ratio r_{i,t} = exp(logp_new - logp_old)
    ratio = torch.exp((logp_new - logp_old).clamp(-20.0, 20.0))
    clipped_ratio = torch.clamp(ratio, 1.0 - eps_low, 1.0 + eps_high)

    surr1 = ratio * adv_seq
    surr2 = clipped_ratio * adv_seq
    token_obj = torch.minimum(surr1, surr2) * resp_mask

    # Divide by constant (B * G * max_gen_len) instead of per-sample |o_i|!
    return -token_obj.sum() / (B * G * max_gen_len)
```

```html preview title="Figure 4 — Asymmetric Clipped Surrogate Surface & GRPO vs. Dr. GRPO Length-Bias Analyzer"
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
    gap: 15px;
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
  .ctrl input[type="range"] { flex: 1; accent-color: var(--docs-accent, #0ea5e9); cursor: pointer; }
  .ctrl .val { color: var(--docs-heading, #0f172a); font-weight: 600; min-width: 52px; text-align: right; }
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
  <div class="fig-kicker">Figure 4 &middot; Policy Gradient Clipping Geometry &amp; Per-Token Credit Normalization</div>
  <div class="fig-title">DAPO Asymmetric Clip-Higher Objective &amp; Group Rollout (G = 6) Length-Bias Comparison</div>
  <div class="fig-subtitle">Left: Clipped surrogate min(r<sub>t</sub>A, clip(r<sub>t</sub>, 1&minus;&varepsilon;<sub>low</sub>, 1+&varepsilon;<sub>high</sub>)A). Right: Per-token gradient weight across G=6 rollouts of varying token lengths |o<sub>i</sub>|.</div>

  <div class="controls-bar">
    <div class="ctrl">
      <label for="epsHigh">Clip &varepsilon;<sub>high</sub>:</label>
      <input id="epsHigh" type="range" min="0.15" max="0.42" step="0.01" value="0.28">
      <span class="val" id="epsHighVal">+0.28</span>
    </div>
    <div class="ctrl">
      <label for="passCnt">Verified Passes (of 6):</label>
      <input id="passCnt" type="range" min="0" max="6" step="1" value="2">
      <span class="val" id="passVal">2 / 6</span>
    </div>
    <div class="ctrl">
      <label for="rambleLen">o<sub>6</sub> Fail Length:</label>
      <input id="rambleLen" type="range" min="800" max="8000" step="400" value="6400">
      <span class="val" id="rambleVal">6400 tok</span>
    </div>
  </div>

  <canvas id="rlCanvas"></canvas>

  <div class="fig-caption">
    <span id="rlNarrative"></span>
    <span class="eq-readout" id="rlStats"></span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('rlCanvas');
  var ctx = canvas.getContext('2d');
  var epsHighIn = document.getElementById('epsHigh');
  var passIn = document.getElementById('passCnt');
  var rambleIn = document.getElementById('rambleLen');
  var epsHighVal = document.getElementById('epsHighVal');
  var passVal = document.getElementById('passVal');
  var rambleVal = document.getElementById('rambleVal');
  var rlNarrative = document.getElementById('rlNarrative');
  var rlStats = document.getElementById('rlStats');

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

    var epsLow = 0.20;
    var epsHigh = parseFloat(epsHighIn.value);
    var kPass = parseInt(passIn.value, 10);
    var len6 = parseInt(rambleIn.value, 10);

    epsHighVal.textContent = '+' + epsHigh.toFixed(2);
    passVal.textContent = kPass + ' / 6';
    rambleVal.textContent = len6 + ' tok';

    var stacked = W < 620;
    var p1 = { x: 42, y: 26, w: stacked ? W - 56 : Math.floor(W * 0.48) - 54, h: stacked ? 126 : H - 58 };
    var p2 = { x: stacked ? 42 : Math.floor(W * 0.48) + 28, y: stacked ? 182 : 26, w: stacked ? W - 56 : W - Math.floor(W * 0.48) - 42, h: stacked ? 110 : H - 58 };

    // Panel 1: Clipped Surrogate Surface J(r_t) for A=+1 (top) and A=-1 (bottom)
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('a. Surrogate J(r_t) vs. Ratio r_t = π_θ / π_old', p1.x - 16, p1.y - 8);

    var rMin = 0.45, rMax = 1.60;
    var jMin = -1.55, jMax = 1.55;
    function mapX1(r) { return p1.x + ((r - rMin) / (rMax - rMin)) * p1.w; }
    function mapY1(j) { return p1.y + p1.h - ((j - jMin) / (jMax - jMin)) * p1.h; }

    // Reference lines r=1, J=0, clip bounds
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(p1.x, mapY1(0)); ctx.lineTo(p1.x + p1.w, mapY1(0));
    ctx.moveTo(mapX1(1.0), p1.y); ctx.lineTo(mapX1(1.0), p1.y + p1.h);
    ctx.stroke();

    // Shade Clip-Higher extra exploration window [1.20, 1 + epsHigh]
    if (epsHigh > 0.20) {
      var xSym = mapX1(1.20), xHigh = mapX1(1.0 + epsHigh);
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = t.accent;
      ctx.fillRect(xSym, p1.y, xHigh - xSym, mapY1(0) - p1.y);
      ctx.globalAlpha = 1;
    }

    // Symmetric eps=0.20 dashed curve (A = +1)
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = t.muted;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var i = 0; i <= 120; i++) {
      var r = rMin + (i / 120) * (rMax - rMin);
      var jSym = Math.min(r * 1.0, Math.max(0.8, Math.min(1.2, r)) * 1.0);
      if (i === 0) ctx.moveTo(mapX1(r), mapY1(jSym)); else ctx.lineTo(mapX1(r), mapY1(jSym));
    }
    ctx.stroke();
    ctx.restore();

    // DAPO Clip-Higher solid accent curve (A = +1)
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var m = 0; m <= 120; m++) {
      var rP = rMin + (m / 120) * (rMax - rMin);
      var jHi = Math.min(rP * 1.0, Math.max(1 - epsLow, Math.min(1 + epsHigh, rP)) * 1.0);
      if (m === 0) ctx.moveTo(mapX1(rP), mapY1(jHi)); else ctx.lineTo(mapX1(rP), mapY1(jHi));
    }
    ctx.stroke();

    // Negative advantage A = -1 curve (clipped below 1 - eps_low = 0.80)
    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (var n = 0; n <= 120; n++) {
      var rN = rMin + (n / 120) * (rMax - rMin);
      var jNeg = Math.min(-rN, -Math.max(1 - epsLow, Math.min(1 + epsHigh, rN)));
      if (n === 0) ctx.moveTo(mapX1(rN), mapY1(jNeg)); else ctx.lineTo(mapX1(rN), mapY1(jNeg));
    }
    ctx.stroke();

    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.accent;
    ctx.fillText('A>0: clip @ ' + (1 + epsHigh).toFixed(2), mapX1(1.02), mapY1(1 + epsHigh) - 5);
    ctx.fillStyle = t.heading;
    ctx.fillText('A<0: clip @ 0.80', mapX1(0.47), mapY1(-0.80) - 5);

    ctx.strokeStyle = t.heading; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x, p1.y + p1.h); ctx.lineTo(p1.x + p1.w, p1.y + p1.h); ctx.stroke();
    ctx.fillStyle = t.muted;
    [0.6, 1.0, 1.4].forEach(function(rv) {
      ctx.fillText(rv.toFixed(1), mapX1(rv) - 8, p1.y + p1.h + 13);
    });

    // Panel 2: G=6 Rollouts Per-Token Gradient Push (Vanilla GRPO vs Dr. GRPO)
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('b. Per-Token Advantage Weight: Vanilla GRPO (hatched) vs. Dr. GRPO (solid)', p2.x - 10, p2.y - 8);

    var lengths = [900, 1400, 1100, 1600, 1000, len6];
    var rews = [];
    for (var g = 0; g < 6; g++) rews.push(g < kPass ? 1.0 : 0.0);
    var meanR = kPass / 6.0;
    var variance = 0;
    for (var g2 = 0; g2 < 6; g2++) variance += Math.pow(rews[g2] - meanR, 2);
    var stdR = Math.sqrt(variance / 6.0);

    var zeroY = p2.y + p2.h * 0.50;
    ctx.strokeStyle = t.border; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(p2.x, zeroY); ctx.lineTo(p2.x + p2.w, zeroY); ctx.stroke();

    var Lref = 2000;
    var slotW = p2.w / 6;
    var scaleY = p2.h * 0.42;

    if (stdR < 1e-6) {
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('Dead Zero-Variance Group (σ_r = 0 → A_i = 0 for all 6 rollouts! Filtered by DAPO Dynamic Sampling)', p2.x + 8, zeroY - 10);
    } else {
      for (var idx = 0; idx < 6; idx++) {
        // Normalized relative per-token push
        var vanPush = ((rews[idx] - meanR) / stdR) * (1000 / lengths[idx]) * 0.45;
        var drPush = (rews[idx] - meanR) * (1000 / Lref) * 1.35;

        var gx = p2.x + idx * slotW + 6;
        var bw = (slotW - 16) / 2;

        // Vanilla GRPO bar (outline / muted fill)
        var hVan = Math.max(-scaleY, Math.min(scaleY, vanPush * scaleY));
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = t.heading;
        ctx.fillRect(gx, hVan >= 0 ? zeroY - hVan : zeroY, bw, Math.abs(hVan));
        ctx.globalAlpha = 1;
        ctx.strokeStyle = t.heading; ctx.lineWidth = 1;
        ctx.strokeRect(gx, hVan >= 0 ? zeroY - hVan : zeroY, bw, Math.abs(hVan));

        // Dr. GRPO bar (solid accent)
        var hDr = Math.max(-scaleY, Math.min(scaleY, drPush * scaleY));
        ctx.fillStyle = t.accent;
        ctx.fillRect(gx + bw + 2, hDr >= 0 ? zeroY - hDr : zeroY, bw, Math.abs(hDr));

        ctx.font = '9.5px ui-monospace, monospace';
        ctx.fillStyle = t.muted;
        var tag = 'o' + (idx + 1) + (rews[idx] > 0 ? '+' : '-');
        ctx.fillText(tag, gx + 1, p2.y + p2.h + 12);
        ctx.fillText((lengths[idx] / 1000).toFixed(1) + 'k', gx + 1, p2.y + p2.h + 23);
      }
    }

    ctx.strokeStyle = t.heading; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y + p2.h); ctx.lineTo(p2.x + p2.w, p2.y + p2.h); ctx.stroke();

    var penaltyRatio = (len6 / 1000).toFixed(1);
    if (stdR < 1e-6) {
      rlNarrative.textContent = 'All G=6 rollouts share identical reward (' + kPass + '/6): std(r)=0 zeroes out the entire batch step unless Dynamic Sampling filters it.';
      rlStats.textContent = 'Group Variance σ_r = 0.00 | Effective Grad = 0%';
    } else {
      rlNarrative.textContent = 'Notice o5- (1.0k tok) vs o6- (' + (len6/1000).toFixed(1) + 'k tok): Vanilla GRPO penalizes rambling o6- ' + penaltyRatio + 'x weaker per token, whereas Dr. GRPO penalizes every wrong token equally!';
      rlStats.textContent = 'Clip [' + (1 - epsLow).toFixed(2) + ', ' + (1 + epsHigh).toFixed(2) + '] | Vanilla Length Bias: ' + penaltyRatio + 'x';
    }
  }

  epsHighIn.addEventListener('input', draw);
  passIn.addEventListener('input', draw);
  rambleIn.addEventListener('input', draw);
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
