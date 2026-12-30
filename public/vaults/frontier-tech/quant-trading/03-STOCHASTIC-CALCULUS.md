# Stochastic Calculus & Financial Mathematics

## Why This Matters

Stochastic calculus is the mathematical language of derivative pricing, risk management, and quantitative finance. If you are interviewing for a quant researcher or derivatives trader role at firms like DE Shaw, Citadel, or Goldman Sachs, you must be fluent in Brownian motion, Ito's lemma, and the Black-Scholes framework. Even for roles at market-making firms that focus less on continuous-time models, a solid understanding of these concepts signals mathematical maturity.

---

## 1. Brownian Motion

### Definition

A standard Brownian motion (Wiener process) W(t) is a continuous-time stochastic process with the following properties:

1. **W(0) = 0**
2. **Independent increments**: W(t) - W(s) is independent of W(u) for all u <= s < t
3. **Gaussian increments**: W(t) - W(s) ~ N(0, t - s) for s < t
4. **Continuous paths**: W(t) is continuous in t almost surely

### Key Properties

```
E[W(t)] = 0                         (zero mean)
Var(W(t)) = t                       (variance grows linearly)
Cov(W(s), W(t)) = min(s, t)         (covariance)
E[W(t)^2] = t                       (second moment)
E[W(t)^4] = 3t^2                    (fourth moment, kurtosis)
```

### Quadratic Variation

The quadratic variation of Brownian motion over [0, T] is:

```
[W, W]_T = lim_{n->∞} Σ_{i=1}^{n} (W(t_i) - W(t_{i-1}))^2 = T
```

This converges in probability (and in L^2). In differential notation:

```
(dW)^2 = dt
```

This is the fundamental identity that makes Ito calculus differ from ordinary calculus. Also:

```
(dW)(dt) = 0
(dt)^2 = 0
```

### Levy's Characterization

A continuous martingale M(t) with M(0) = 0 and quadratic variation [M,M]\_t = t is a standard Brownian motion. This provides a powerful way to identify Brownian motion.

### Non-differentiability

Brownian motion is continuous everywhere but differentiable nowhere (almost surely). This is why we need stochastic calculus -- the usual rules of calculus do not apply.

```
"Heuristic":  dW ~ √dt,  so dW/dt ~ 1/√dt → ∞ as dt → 0
```

### Brownian Motion Visualization

```
W(t)
  |        *
  |   *  *   *
  |  * **     *        *
  | *          *   *  * *
--+------------ * * ------*-----> t
  |              *         *
  |                         * *
  |                          *
  |

Key visual properties:
- Fluctuates around 0 (zero drift)
- Amplitude grows as √t
- Fractal: zooming in looks the same (self-similar)
- Crosses zero infinitely often in any interval [0, ε]
```

---

## 2. Ito's Lemma

### Motivation

If f(x) is a smooth function and X(t) is a smooth deterministic function:

```
df(X(t)) = f'(X(t)) * dX(t)     (chain rule)
```

But for stochastic processes, the chain rule gets an extra term because (dW)^2 = dt is not negligible.

### Statement (One-dimensional)

If X(t) satisfies the SDE: dX = μ dt + σ dW, and f(t, x) is twice continuously differentiable, then:

```
df(t, X(t)) = [∂f/∂t + μ * ∂f/∂x + (1/2) * σ^2 * ∂^2f/∂x^2] dt + σ * ∂f/∂x * dW
```

### Derivation Intuition

Taylor expand f(t, X) to second order:

```
df = ∂f/∂t * dt + ∂f/∂x * dX + (1/2) * ∂^2f/∂x^2 * (dX)^2 + ...

(dX)^2 = (μ dt + σ dW)^2 = μ^2(dt)^2 + 2μσ(dt)(dW) + σ^2(dW)^2
       = 0 + 0 + σ^2 dt = σ^2 dt

So df = ∂f/∂t dt + ∂f/∂x (μ dt + σ dW) + (1/2) σ^2 ∂^2f/∂x^2 dt
```

The extra (1/2) σ^2 f'' dt term is the "Ito correction" that makes stochastic calculus different from ordinary calculus.

### Key Application: Geometric Brownian Motion

If S(t) follows GBM: dS = μS dt + σS dW, what is d(ln S)?

Apply Ito's lemma with f(x) = ln(x):

```
f'(x) = 1/x,  f''(x) = -1/x^2

d(ln S) = (1/S)(μS dt + σS dW) + (1/2)(-1/S^2)(σS)^2 dt
        = μ dt + σ dW - (1/2)σ^2 dt
        = (μ - σ^2/2) dt + σ dW
```

Therefore:

```
ln S(T) - ln S(0) = (μ - σ^2/2)T + σW(T)
S(T) = S(0) * exp((μ - σ^2/2)T + σW(T))
```

Since W(T) ~ N(0, T), we have ln(S(T)/S(0)) ~ N((μ - σ^2/2)T, σ^2 T).

**S(T) is log-normally distributed.**

The -σ^2/2 correction is extremely important: the expected log-return is NOT μ but μ - σ^2/2. This is called the **Ito correction** or **convexity adjustment**.

### Multi-dimensional Ito's Lemma

For f(t, X1, ..., Xn) where each Xi follows an SDE:

```
df = ∂f/∂t dt + Σ_i ∂f/∂x_i dX_i + (1/2) Σ_{i,j} ∂^2f/(∂x_i ∂x_j) dX_i dX_j
```

where dW_i dW_j = ρ_ij dt (correlation between Brownian motions).

---

## 3. Stochastic Differential Equations

### Geometric Brownian Motion (GBM)

```
dS = μS dt + σS dW

Solution: S(t) = S(0) exp((μ - σ^2/2)t + σW(t))
```

**Properties**:

- S(t) > 0 always (prices cannot go negative)
- E[S(t)] = S(0) exp(μt) (grows exponentially in expectation)
- Returns are normally distributed: ln(S(t)/S(0)) ~ N((μ-σ^2/2)t, σ^2 t)
- Used as the foundational model in Black-Scholes

**Limitations**: Constant volatility, no jumps, symmetric returns, thin tails.

### Ornstein-Uhlenbeck Process (Mean Reversion)

```
dX = θ(μ - X) dt + σ dW

θ > 0: speed of mean reversion
μ:     long-term mean
σ:     volatility
```

**Solution**:

```
X(t) = μ + (X(0) - μ)e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW(s)
```

**Properties**:

- E[X(t)] = μ + (X(0) - μ)e^(-θt) → μ as t → ∞
- Var(X(t)) = (σ^2/(2θ))(1 - e^(-2θt)) → σ^2/(2θ) as t → ∞
- Stationary distribution: N(μ, σ^2/(2θ))
- Half-life of deviation: t\_{1/2} = ln(2)/θ

**Applications in trading**:

- Modeling interest rates (Vasicek model)
- Pairs trading: spread between two cointegrated assets
- Mean-reverting alpha signals

```python
import numpy as np
import matplotlib.pyplot as plt

def simulate_ou(theta, mu, sigma, x0, T, n_steps, n_paths):
    """Simulate Ornstein-Uhlenbeck process using Euler-Maruyama."""
    dt = T / n_steps
    paths = np.zeros((n_paths, n_steps + 1))
    paths[:, 0] = x0

    for i in range(n_steps):
        dW = np.random.normal(0, np.sqrt(dt), n_paths)
        paths[:, i+1] = (paths[:, i]
                         + theta * (mu - paths[:, i]) * dt
                         + sigma * dW)

    return paths

# Simulate a mean-reverting spread
paths = simulate_ou(theta=2.0, mu=0.0, sigma=0.5, x0=1.0,
                    T=5.0, n_steps=1000, n_paths=5)

t = np.linspace(0, 5, 1001)
for path in paths:
    plt.plot(t, path, alpha=0.7)
plt.axhline(y=0, color='r', linestyle='--', label='Mean (μ=0)')
plt.title('Ornstein-Uhlenbeck Process (Mean Reversion)')
plt.xlabel('Time')
plt.ylabel('X(t)')
plt.legend()
plt.show()
```

### Cox-Ingersoll-Ross (CIR) Process

```
dX = θ(μ - X) dt + σ√X dW
```

**Key property**: If 2θμ >= σ^2 (Feller condition), then X(t) > 0 always. This makes it suitable for modeling interest rates or variance (which must be non-negative).

Used in the **Heston stochastic volatility model** for the variance process.

### Jump-Diffusion (Merton Model)

```
dS/S = (μ - λk̄) dt + σ dW + J dN

N(t): Poisson process with intensity λ
J:    jump size (often log-normal)
k̄:    E[J - 1] (mean jump compensation)
```

This adds discrete jumps to GBM, allowing for sudden price moves (crashes, earnings surprises).

---

## 4. Martingales

### Definition

A stochastic process M(t) is a martingale (with respect to filtration F_t) if:

1. E[|M(t)|] < ∞ for all t
2. M(t) is adapted to F_t (depends only on information up to time t)
3. E[M(t) | F_s] = M(s) for all s <= t

**In words**: A martingale is a "fair game" -- the best prediction of the future value is the current value.

### Examples of Martingales

```
1. W(t)               (Brownian motion)
2. W(t)^2 - t         (compensated squared BM)
3. exp(σW(t) - σ^2t/2)   (exponential martingale / Wald's martingale)
4. S(t)/B(t)          (discounted stock price under risk-neutral measure)
```

### Examples of NON-Martingales

```
1. W(t)^2             (submartingale: E[W(t)^2 | F_s] = W(s)^2 + (t-s) >= W(s)^2)
2. S(t) = S(0)e^(μt+σW(t))  with μ ≠ 0  (has drift)
```

### Optional Stopping Theorem (OST)

If M(t) is a martingale and T is a stopping time with E[T] < ∞ (plus some technical conditions):

```
E[M(T)] = E[M(0)] = M(0)
```

**Application**: Gambler's Ruin. If a gambler's wealth is a martingale (fair game), then E[wealth at ruin] = starting wealth. This gives us the ruin probabilities.

**Important caveat**: OST requires bounded stopping times or uniformly integrable martingales. It does NOT apply to the doubling strategy (Martingale betting system) because the stopping time has infinite expectation.

### Doob's Martingale Inequality

For a submartingale M(t) >= 0:

```
P(sup_{0<=s<=t} M(s) >= λ) <= E[M(t)] / λ
```

**Application**: Bounding the probability that a stock price exceeds a barrier before time T.

---

## 5. Girsanov's Theorem and Risk-Neutral Pricing

### The Key Idea

In the real world ("P-measure"), a stock has drift μ:

```
dS = μS dt + σS dW^P
```

Under the risk-neutral measure ("Q-measure"), the stock drifts at the risk-free rate r:

```
dS = rS dt + σS dW^Q
```

The volatility σ is the SAME under both measures. Only the drift changes.

### Girsanov's Theorem (Simplified)

If we define a new Brownian motion:

```
W^Q(t) = W^P(t) + ((μ - r)/σ) * t
```

Then under the measure Q (defined by the Radon-Nikodym derivative):

```
dQ/dP = exp(-((μ-r)/σ)W^P(T) - (1/2)((μ-r)/σ)^2 T)
```

W^Q is a standard Brownian motion under Q.

The quantity (μ - r)/σ is called the **market price of risk** or **Sharpe ratio**.

### Risk-Neutral Pricing Formula

The price of any derivative with payoff h(S(T)) at time T is:

```
V(t) = e^(-r(T-t)) * E^Q[h(S(T)) | F_t]
```

**This is the fundamental theorem of asset pricing**: no arbitrage implies the existence of a risk-neutral measure under which discounted asset prices are martingales.

```html preview title="Risk-Neutral Pricing Formula"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Risk-Neutral Pricing Formula</title>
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
      --motion-total: 1600ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Risk-Neutral Pricing Formula</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-stochastic-calculus-0-0-title 03-stochastic-calculus-0-0-desc">
        <title id="03-stochastic-calculus-0-0-title">Risk-Neutral Pricing Formula</title>
        <desc id="03-stochastic-calculus-0-0-desc">Architecture diagram for Risk-Neutral Pricing Formula illustrating relationships across Real-World Measure (P) dS = mu*S*dt + sigma*S*dW^P (Requires estimating drift mu), Risk-Neutral Measure (Q) dS = r*S*dt + sigma*S*dW</desc>
        <defs>
          <pattern id="03-stochastic-calculus-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-stochastic-calculus-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-stochastic-calculus-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-stochastic-calculus-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-stochastic-calculus-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-stochastic-calculus-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 252,146 H 272 V 150 H 344" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-stochastic-calculus-0-0-arrow-accent)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 252,146 H 272 V 150 H 344"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Real-World Measure (P)">
          <rect class="dd-mask" x="48" y="104" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="104" width="204" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="110" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="119" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="150" y="143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Real-World Measure (P)</text>
          <text class="dd-txt-muted" x="150" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dS = mu*S*dt + sigma*S*dW^P ·</text>
          <text class="dd-txt-muted" x="150" y="174" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Requires estimating drift mu)</text>
          <text class="dd-wm-accent" x="244" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Risk-Neutral Measure (Q)">
          <rect class="dd-mask" x="344" y="104" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="104" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="110" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="119" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="458" y="143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Risk-Neutral Measure (Q)</text>
          <text class="dd-txt-muted" x="458" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dS = r*S*dt + sigma*S*dW^Q · Price =</text>
          <text class="dd-txt-muted" x="458" y="174" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">exp(-rT) * E^Q[Payoff(S_T)]</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

### Why It Works

Under Q, the discounted stock price S(t)/e^(rt) is a martingale. This means:

- There is no "free lunch" (no arbitrage)
- The expected discounted return of any asset is 0 (risk-free rate)
- We can price derivatives by computing expectations under Q

**Key insight for interviews**: You do NOT need to know the stock's real drift μ to price options. Only σ, r, and the current stock price matter. This is why Black-Scholes does not include μ.

---

## 6. Black-Scholes

### The Model Assumptions

1. Stock follows GBM: dS = μS dt + σS dW
2. Constant risk-free rate r
3. No dividends (can be extended)
4. No transaction costs or taxes
5. Continuous trading is possible
6. No arbitrage
7. Lognormal stock price distribution

### Black-Scholes PDE

For a derivative V(S, t) on the stock:

```
∂V/∂t + rS * ∂V/∂S + (1/2)σ^2 S^2 * ∂^2V/∂S^2 = rV
```

**Derivation sketch** (Delta hedging):

1. Create a portfolio: long 1 derivative, short Δ = ∂V/∂S shares
2. The portfolio is locally riskless (the dW terms cancel)
3. A riskless portfolio must earn the risk-free rate
4. This gives the PDE

Note: μ does not appear in the PDE. The drift cancels out due to hedging.

### Black-Scholes Formula (European Options)

**Call option** (right to buy at strike K at time T):

```
C = S * N(d1) - K * e^(-rT) * N(d2)

d1 = [ln(S/K) + (r + σ^2/2)T] / (σ√T)
d2 = d1 - σ√T

N(x) = standard normal CDF = (1/√(2π)) ∫_{-∞}^{x} e^(-z^2/2) dz
```

**Put option** (right to sell at strike K at time T):

```
P = K * e^(-rT) * N(-d2) - S * N(-d1)
```

### Put-Call Parity

```
C - P = S - K * e^(-rT)
```

This is a model-free result (holds under any model, not just Black-Scholes). It follows from the payoff relationship: (S-K)^+ - (K-S)^+ = S - K.

### Interpretation of d1 and d2

- **N(d2)** = probability that the option expires in-the-money under the risk-neutral measure Q
- **N(d1)** = probability-weighted "delta" (more precisely, the delta of the option)
- **d2** = number of standard deviations by which the option is in the money on a log scale

### The Greeks

```
+-------------------------------------------------------------------+
|                        OPTION GREEKS                              |
+-------------------------------------------------------------------+
|                                                                   |
|  Delta (Δ) = ∂V/∂S                                               |
|    Call: N(d1) ∈ [0, 1]                                           |
|    Put:  N(d1) - 1 ∈ [-1, 0]                                     |
|    Sensitivity of option price to stock price                     |
|                                                                   |
|  Gamma (Γ) = ∂^2V/∂S^2 = ∂Δ/∂S                                  |
|    = N'(d1) / (S * σ * √T)    (same for call and put)            |
|    Always positive. Largest near ATM, near expiry.                |
|                                                                   |
|  Theta (Θ) = ∂V/∂t                                               |
|    Time decay. Usually negative (options lose value over time).   |
|    Theta-Gamma relationship: Θ + (1/2)σ^2 S^2 Γ + rSΔ = rV      |
|                                                                   |
|  Vega (ν) = ∂V/∂σ                                                |
|    = S * √T * N'(d1)          (same for call and put)            |
|    Always positive. Largest near ATM, longer expiry.              |
|                                                                   |
|  Rho (ρ) = ∂V/∂r                                                 |
|    Call: K * T * e^(-rT) * N(d2)                                  |
|    Put: -K * T * e^(-rT) * N(-d2)                                |
|                                                                   |
+-------------------------------------------------------------------+
```

### Greeks Behavior Near ATM vs Far OTM

```
            ATM                   Deep OTM              Deep ITM
Delta:      ~0.5                  ~0                     ~1 (call)
Gamma:      Maximum               ~0                     ~0
Theta:      Most negative         ~0                     ~-rKe^(-rT)
Vega:       Maximum               ~0                     ~0
```

### Python Implementation

```python
import numpy as np
from scipy.stats import norm

def black_scholes(S, K, T, r, sigma, option_type='call'):
    """Compute Black-Scholes option price and Greeks."""
    d1 = (np.log(S / K) + (r + sigma**2 / 2) * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)

    if option_type == 'call':
        price = S * norm.cdf(d1) - K * np.exp(-r * T) * norm.cdf(d2)
        delta = norm.cdf(d1)
    else:
        price = K * np.exp(-r * T) * norm.cdf(-d2) - S * norm.cdf(-d1)
        delta = norm.cdf(d1) - 1

    gamma = norm.pdf(d1) / (S * sigma * np.sqrt(T))
    vega = S * np.sqrt(T) * norm.pdf(d1) / 100  # per 1% vol change
    theta = (-(S * sigma * norm.pdf(d1)) / (2 * np.sqrt(T))
             - r * K * np.exp(-r * T) * norm.cdf(d2 if option_type == 'call'
                                                   else -d2)
             * (1 if option_type == 'call' else -1)) / 365  # per day

    return {
        'price': price,
        'delta': delta,
        'gamma': gamma,
        'vega': vega,
        'theta': theta,
        'd1': d1,
        'd2': d2
    }

# Example: S=100, K=100, T=0.25 (3 months), r=5%, sigma=20%
result = black_scholes(100, 100, 0.25, 0.05, 0.20, 'call')
for key, val in result.items():
    print(f"{key:>8s}: {val:>10.4f}")

# Output:
#    price:     4.6151
#    delta:     0.5623
#    gamma:     0.0393
#     vega:     0.1967
#    theta:    -0.0349
#       d1:     0.1768
#       d2:     0.0768
```

---

## 7. Beyond Black-Scholes

### The Binomial Model (Cox-Ross-Rubinstein)

Discrete-time model that converges to Black-Scholes in the continuous limit.

```
At each step, price moves:
  Up:   S → Su  with risk-neutral probability q = (e^(rΔt) - d) / (u - d)
  Down: S → Sd  with probability 1 - q

Standard choices:
  u = e^(σ√Δt)
  d = e^(-σ√Δt) = 1/u

Tree:
                        S*u^3
                  S*u^2
            S*u         S*u^2*d = S*u
      S           S*u*d = S
            S*d         S*u*d^2 = S*d
                  S*d^2
                        S*d^3
```

**Pricing**: Work backwards from the terminal payoffs.
At each node: V = e^(-rΔt) _ [q _ V_up + (1-q) \* V_down]

For American options: V = max(exercise_value, continuation_value)

```python
def binomial_option(S, K, T, r, sigma, n_steps, option_type='call',
                    american=False):
    """Price options using the binomial tree model."""
    dt = T / n_steps
    u = np.exp(sigma * np.sqrt(dt))
    d = 1 / u
    q = (np.exp(r * dt) - d) / (u - d)
    discount = np.exp(-r * dt)

    # Terminal payoffs
    prices = S * u**np.arange(n_steps, -1, -1) * d**np.arange(0, n_steps + 1)

    if option_type == 'call':
        values = np.maximum(prices - K, 0)
    else:
        values = np.maximum(K - prices, 0)

    # Work backwards
    for step in range(n_steps - 1, -1, -1):
        values = discount * (q * values[:-1] + (1 - q) * values[1:])

        if american:
            prices_at_step = (S * u**np.arange(step, -1, -1)
                              * d**np.arange(0, step + 1))
            if option_type == 'call':
                exercise = np.maximum(prices_at_step - K, 0)
            else:
                exercise = np.maximum(K - prices_at_step, 0)
            values = np.maximum(values, exercise)

    return values[0]

# Compare with Black-Scholes
bs_price = black_scholes(100, 100, 0.25, 0.05, 0.20, 'call')['price']
bin_price = binomial_option(100, 100, 0.25, 0.05, 0.20, 500, 'call')
print(f"Black-Scholes: {bs_price:.4f}")
print(f"Binomial (500 steps): {bin_price:.4f}")
```

### Monte Carlo Option Pricing

For path-dependent or multi-dimensional options, Monte Carlo is often the best approach.

```python
def monte_carlo_option(S, K, T, r, sigma, n_paths, n_steps,
                       option_type='call'):
    """Price European option via Monte Carlo simulation."""
    dt = T / n_steps
    nudt = (r - 0.5 * sigma**2) * dt
    sigsdt = sigma * np.sqrt(dt)

    # Simulate terminal stock prices
    Z = np.random.standard_normal((n_paths, n_steps))
    log_returns = nudt + sigsdt * Z
    log_S_T = np.log(S) + np.sum(log_returns, axis=1)
    S_T = np.exp(log_S_T)

    # Compute payoffs
    if option_type == 'call':
        payoffs = np.maximum(S_T - K, 0)
    else:
        payoffs = np.maximum(K - S_T, 0)

    # Discount to present
    price = np.exp(-r * T) * np.mean(payoffs)
    se = np.exp(-r * T) * np.std(payoffs) / np.sqrt(n_paths)

    return {'price': price, 'std_error': se}

np.random.seed(42)
mc = monte_carlo_option(100, 100, 0.25, 0.05, 0.20, 1_000_000, 100)
print(f"MC Price: {mc['price']:.4f} ± {mc['std_error']:.4f}")
```

**Variance reduction techniques**:

- **Antithetic variates**: For each random path Z, also use -Z. Reduces variance for monotone payoffs.
- **Control variates**: Use a correlated known-expectation variable to reduce variance.
- **Importance sampling**: Change the sampling distribution to oversample important regions.

### Implied Volatility

The market does not quote option prices; it quotes **implied volatility** -- the σ that, when plugged into Black-Scholes, reproduces the observed market price.

```python
from scipy.optimize import brentq

def implied_vol(market_price, S, K, T, r, option_type='call'):
    """Compute implied volatility using Brent's method."""
    def objective(sigma):
        return black_scholes(S, K, T, r, sigma, option_type)['price'] - market_price

    try:
        return brentq(objective, 0.001, 5.0)
    except ValueError:
        return np.nan

# Example: market price is $5.00 for ATM call
iv = implied_vol(5.00, 100, 100, 0.25, 0.05, 'call')
print(f"Implied volatility: {iv:.2%}")  # ~21.8%
```

### The Volatility Smile / Skew

In practice, implied volatility is NOT constant across strikes (as Black-Scholes assumes). The observed pattern is:

```
IV
  |
  |  *                              *
  |   *                           *
  |    *                        *
  |     *                     *
  |      *    * * * * * *   *
  |       *  *           * *
  |        **             *
  |
  +-------------------------------------> Strike / Moneyness
       OTM puts    ATM     OTM calls

  "Volatility Smile" or "Volatility Skew"
  (Equity markets typically show a skew: higher IV for OTM puts)
```

**Why the smile exists**:

1. Fat tails in real return distributions (more extreme moves than normal predicts)
2. Leverage effect (stock drops -> firm becomes more leveraged -> more volatile)
3. Demand for downside protection (OTM puts) drives up their prices
4. Jump risk (crashes are more common than the normal distribution suggests)

### Heston Stochastic Volatility Model

```
dS = μS dt + √V * S dW_1
dV = κ(θ - V) dt + ξ√V dW_2

Cov(dW_1, dW_2) = ρ dt    (typically ρ < 0 for equities)

Parameters:
  κ: speed of mean reversion of variance
  θ: long-run variance
  ξ: volatility of volatility ("vol of vol")
  ρ: correlation between stock and variance (leverage effect)
  V(0): initial variance
```

The Heston model generates volatility smiles and skews. It has a semi-analytical solution via characteristic functions (Fourier inversion).

---

## 8. Interest Rate Models

### Vasicek Model

```
dr = κ(θ - r) dt + σ dW

This is an OU process for interest rates.
Allows negative rates (which actually occur in practice).
Bond prices have closed-form solutions.
```

### CIR Model

```
dr = κ(θ - r) dt + σ√r dW

Non-negative rates (if Feller condition 2κθ >= σ^2 holds).
Bond prices have closed-form solutions.
```

### Hull-White Model

```
dr = (θ(t) - κr) dt + σ dW

θ(t) is time-dependent, chosen to fit the initial term structure exactly.
Extension of Vasicek with perfect calibration to the yield curve.
```

### Key Bond Pricing Concepts

```
Zero-coupon bond: P(t,T) = E^Q[e^(-∫_t^T r(s) ds) | F_t]

Yield curve: y(t,T) = -ln(P(t,T)) / (T-t)

Forward rate: f(t,T) = -∂ln(P(t,T))/∂T

Relationship: P(t,T) = exp(-∫_t^T f(t,s) ds)
```

---

## 9. Interview Problems with Solutions

### Problem 1: Ito's Lemma Application

**Question**: If W(t) is a standard Brownian motion, find E[W(t)^3] and E[W(t)^4].

**Solution for E[W(t)^3]**:

Apply Ito's lemma to f(x) = x^3:

```
d(W^3) = 3W^2 dW + (1/2)(6W)(dW)^2 = 3W^2 dW + 3W dt

W(t)^3 = 3∫_0^t W(s)^2 dW(s) + 3∫_0^t W(s) ds

The stochastic integral has zero expectation (it's a martingale), so:
E[W(t)^3] = 3∫_0^t E[W(s)] ds = 3∫_0^t 0 ds = 0
```

**Solution for E[W(t)^4]**:

Apply Ito's lemma to f(x) = x^4:

```
d(W^4) = 4W^3 dW + (1/2)(12W^2)(dW)^2 = 4W^3 dW + 6W^2 dt

W(t)^4 = 4∫_0^t W^3 dW + 6∫_0^t W^2 ds

E[W(t)^4] = 6∫_0^t E[W(s)^2] ds = 6∫_0^t s ds = 6 * t^2/2 = 3t^2
```

This matches the fourth moment of N(0, t): E[Z^4] = 3 when Z ~ N(0,1), so E[W(t)^4] = 3t^2.

### Problem 2: Martingale Verification

**Question**: Show that M(t) = W(t)^2 - t is a martingale.

**Solution**:

Method 1 (Direct): E[M(t) | F_s] = E[W(t)^2 - t | F_s]

```
W(t) = W(s) + (W(t) - W(s)), where W(t) - W(s) is independent of F_s and ~ N(0, t-s)

E[W(t)^2 | F_s] = E[(W(s) + (W(t)-W(s)))^2 | F_s]
                 = W(s)^2 + 2W(s)*E[W(t)-W(s)] + E[(W(t)-W(s))^2]
                 = W(s)^2 + 0 + (t-s)
                 = W(s)^2 + t - s

E[M(t) | F_s] = W(s)^2 + t - s - t = W(s)^2 - s = M(s)  ✓
```

Method 2 (Ito): d(W^2 - t) = 2W dW + dt - dt = 2W dW. This is a pure stochastic integral, hence a (local) martingale.

### Problem 3: GBM Expected Values

**Question**: A stock follows GBM with S(0) = 100, μ = 0.10, σ = 0.30. Find:
(a) E[S(1)]
(b) Median of S(1)
(c) P(S(1) > 100)

**Solution**:

(a) E[S(1)] = S(0) * e^(μ*1) = 100 _ e^(0.10) = 100 _ 1.1052 = **110.52**

(b) Median: ln(S(1)) ~ N(ln(100) + (0.10 - 0.09/2)_1, 0.09)
= N(ln(100) + 0.055, 0.09)
Median of ln(S(1)) = ln(100) + 0.055 = 4.6602
Median of S(1) = e^(4.6602) = 100 _ e^(0.055) = **105.65**

(c) P(S(1) > 100) = P(ln(S(1)) > ln(100))
= P(Z > (ln(100) - (ln(100) + 0.055))/0.30)
= P(Z > -0.055/0.30)
= P(Z > -0.1833)
= N(0.1833) ≈ **0.5727**

**Key insight**: The mean (110.52) exceeds the median (105.65) because log-normal distributions are right-skewed.

### Problem 4: Delta Hedging

**Question**: You sell 100 ATM call options on a stock at $100. σ = 20%, r = 5%, T = 0.25 years. How many shares do you buy to delta-hedge? If the stock moves to $102, what is your P&L before rehedging?

**Solution**:

```
d1 = [ln(1) + (0.05 + 0.02)*0.25] / (0.20*0.5) = 0.0175 / 0.10 = 0.175
Delta = N(0.175) ≈ 0.569

Buy 100 * 0.569 = 56.9 → buy 57 shares (approximately)

Option price ≈ $4.62 per option (from Black-Scholes)
Revenue from selling 100 calls: 100 * $4.62 = $462

After stock moves to $102 (ΔS = +$2):
  Share P&L: 57 * $2 = +$114
  Option P&L: ~100 * 0.569 * $2 + 100 * 0.5 * gamma * $4 (second order)
             gamma ≈ 0.0393
             Option loss ≈ -100 * (0.569 * 2 + 0.5 * 0.0393 * 4)
                        ≈ -100 * (1.138 + 0.0786)
                        ≈ -$121.66

  Net P&L ≈ $114 - $121.66 ≈ -$7.66

  The loss comes from gamma (the delta hedge is only first-order accurate).
  This is theta-gamma tradeoff: you collect theta (time decay) but lose on
  gamma (convexity) when the stock moves.
```

### Problem 5: Put-Call Parity Arbitrage

**Question**: A stock trades at $50. A European call with K=50, T=1yr trades at $7. The European put with same K and T trades at $5. Risk-free rate is 3%. Is there an arbitrage? If so, describe the strategy.

**Solution**:

```
Put-Call Parity: C - P = S - K*e^(-rT)
  Left side:  7 - 5 = 2
  Right side: 50 - 50*e^(-0.03) = 50 - 48.52 = 1.48

  2 ≠ 1.48, so put-call parity is violated.

  C - P > S - K*e^(-rT), so the call is overpriced relative to the put.

  Arbitrage strategy:
  1. Sell the call (receive $7)
  2. Buy the put (pay $5)
  3. Buy the stock (pay $50)
  4. Borrow K*e^(-rT) = $48.52

  Net cash flow today: 7 - 5 - 50 + 48.52 = $0.52 (immediate profit)

  At expiry (T=1):
  - If S(T) > 50: call is exercised, you deliver stock, receive $50, repay loan $50 → net 0
  - If S(T) < 50: exercise put, sell stock for $50, repay loan $50 → net 0
  - If S(T) = 50: both expire worthless, sell stock for $50, repay $50 → net 0

  Riskless profit: $0.52 per unit.
```

### Problem 6: Stochastic Integral

**Question**: Compute E[∫_0^T W(t) dW(t)] and E[(∫_0^T W(t) dW(t))^2].

**Solution**:

By Ito's formula: d(W^2) = 2W dW + dt, so ∫_0^T W dW = (W(T)^2 - T)/2.

```
E[∫_0^T W dW] = E[(W(T)^2 - T)/2] = (T - T)/2 = 0

E[(∫_0^T W dW)^2] = E[(W(T)^2 - T)^2 / 4]
                   = (1/4) * E[W(T)^4 - 2T*W(T)^2 + T^2]
                   = (1/4) * (3T^2 - 2T*T + T^2)
                   = (1/4) * (3T^2 - 2T^2 + T^2)
                   = (1/4) * 2T^2
                   = T^2/2
```

Alternatively, by the Ito isometry: E[(∫_0^T f(t) dW(t))^2] = ∫_0^T E[f(t)^2] dt

```
E[(∫_0^T W(t) dW(t))^2] = ∫_0^T E[W(t)^2] dt = ∫_0^T t dt = T^2/2  ✓
```

### Problem 7: Exotic Option via Monte Carlo

**Question**: Price an Asian call option (payoff = max(average S - K, 0)) with S(0)=100, K=100, T=1, r=5%, σ=30%, using monthly averaging (12 points).

```python
def asian_call_mc(S0, K, T, r, sigma, n_avg, n_paths):
    """Price arithmetic Asian call via Monte Carlo."""
    dt = T / n_avg
    nudt = (r - 0.5 * sigma**2) * dt
    sigsdt = sigma * np.sqrt(dt)

    payoffs = np.zeros(n_paths)

    for i in range(n_paths):
        S = S0
        S_sum = 0
        for j in range(n_avg):
            Z = np.random.standard_normal()
            S = S * np.exp(nudt + sigsdt * Z)
            S_sum += S

        avg_S = S_sum / n_avg
        payoffs[i] = max(avg_S - K, 0)

    price = np.exp(-r * T) * np.mean(payoffs)
    se = np.exp(-r * T) * np.std(payoffs) / np.sqrt(n_paths)
    return price, se

np.random.seed(42)
price, se = asian_call_mc(100, 100, 1.0, 0.05, 0.30, 12, 500_000)
print(f"Asian Call Price: {price:.4f} ± {se:.4f}")
```

### Problem 8: Volatility Scaling

**Question**: If daily volatility is 1.5%, what is the annualized volatility? If a strategy has a daily Sharpe of 0.05, what is the annualized Sharpe?

**Solution**:

```
Annualized vol = daily vol * √(252) = 1.5% * 15.87 = 23.8%
Annualized Sharpe = daily Sharpe * √(252) = 0.05 * 15.87 = 0.794
```

**Important caveat**: The √(252) scaling assumes daily returns are i.i.d. In practice:

- Positive autocorrelation in returns (momentum) -> understates annualized vol
- Negative autocorrelation (mean reversion) -> overstates annualized vol
- For Sharpe ratio, serial correlation matters too (Lo, 2002)

---

## Appendix: Key Formulas Cheat Sheet

```
BROWNIAN MOTION
  E[W(t)] = 0, Var(W(t)) = t
  (dW)^2 = dt, (dW)(dt) = 0, (dt)^2 = 0

ITO'S LEMMA
  df = (∂f/∂t + μ∂f/∂x + σ^2/2 * ∂^2f/∂x^2) dt + σ∂f/∂x dW

GBM
  dS = μS dt + σS dW
  S(T) = S(0) exp((μ - σ^2/2)T + σW(T))
  E[S(T)] = S(0) e^(μT)

BLACK-SCHOLES
  C = SN(d1) - Ke^(-rT)N(d2)
  P = Ke^(-rT)N(-d2) - SN(-d1)
  d1 = [ln(S/K) + (r+σ^2/2)T] / (σ√T)
  d2 = d1 - σ√T

GREEKS
  Δ_call = N(d1),  Δ_put = N(d1) - 1
  Γ = N'(d1) / (Sσ√T)
  ν = S√T * N'(d1)
  Θ: from BS PDE: Θ = rV - rSΔ - σ^2S^2Γ/2

PUT-CALL PARITY
  C - P = S - Ke^(-rT)

RISK-NEUTRAL PRICING
  V(t) = e^(-r(T-t)) E^Q[payoff | F_t]

VOLATILITY SCALING
  σ_annual = σ_daily * √252
  Sharpe_annual = Sharpe_daily * √252
```
