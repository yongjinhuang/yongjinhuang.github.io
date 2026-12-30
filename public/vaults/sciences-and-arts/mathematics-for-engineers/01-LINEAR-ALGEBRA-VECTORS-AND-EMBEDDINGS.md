# Linear Algebra Intuition: Vectors, Space Transformations, SVD & LLM Embeddings

> **The Single Unlock**: Stop viewing a matrix as a spreadsheet of numbers with arbitrary row-by-column multiplication rules. A vector is a **coordinate in feature space**, and a matrix is a **serialized function that warps, rotates, squashes, or projects that space**. Once you see where the basis vectors land, everything from 3D WebGL shaders to LoRA fine-tuning and Transformer `Q/K/V` attention becomes geometric common sense.

---

## 1. Vectors, Basis Coordinates & Norms: Three Faces of One Object

Depending on who you ask, a vector $\mathbf{v} \in \mathbb{R}^d$ wears three disguises that turn out to be mathematically identical:

1. **The Physicist's Arrow**: An arrow anchored at the origin $\mathbf{0}$ with a **length** (magnitude) and a **direction** in space.
2. **The Computer Scientist's Typed Struct**: An ordered `float32[d]` array where each slot stores an independent measurement—for example, `[house_sqft, bedrooms, age_years]` in $\mathbb{R}^3$, or $1536$ learned semantic coordinates in an OpenAI/voyage text embedding.
3. **The Mathematician's Linear Combination**: Anything you can add ($\mathbf{u} + \mathbf{v}$) and scale ($c\mathbf{v}$) while obeying associative and distributive laws—including polynomials, audio waveforms, and quantum states.

### Basis Vectors: The Coordinate System's Secret Contract

When you write $\mathbf{v} = \begin{bmatrix} 3 \\ -2 \end{bmatrix}$, those two numbers are meaningless until you agree on **unit basis vectors**—by default $\hat{\imath} = \begin{bmatrix} 1 \\ 0 \end{bmatrix}$ ($x$-step) and $\hat{\jmath} = \begin{bmatrix} 0 \\ 1 \end{bmatrix}$ ($y$-step). Writing $\begin{bmatrix} 3 \\ -2 \end{bmatrix}$ is shorthand for a recipe:

$$\mathbf{v} = 3\hat{\imath} + (-2)\hat{\jmath}$$

- **Span**: The set of *all* points reachable by scaling and adding a collection of vectors. Two non-parallel arrows in $\mathbb{R}^3$ span a flat 2D sheet slicing through 3D space.
- **Linear Independence**: A set of vectors has **no redundant directions**—none of them can be built as a weighted sum of the others. In machine learning, if feature column $3$ equals $2 \times \text{col}_1 + 0.5 \times \text{col}_2$ (for example, storing `price_usd`, `tax_usd`, and `total_usd`), your feature matrix is **linearly dependent** (collinear), collapsing space onto a lower-dimensional hyperplane and blowing up naive linear regression inverses $(\mathbf{X}^\top \mathbf{X})^{-1}$.

### Vector Norms: Different Ways to Measure "Size"

How "long" is a vector $\mathbf{v} = [v_1, v_2, \dots, v_d]$? Engineers choose different **norms** depending on whether they want sparsity, rotational invariance, or worst-case bounds:

| Norm | Formula | Unit-Ball Geometry (2D) | Primary Software & ML Use Cases |
| :--- | :--- | :--- | :--- |
| **$\ell_0$ ("Pseudo-norm")** | Count of non-zero entries $\#\{i : v_i \neq 0\}$ | Axes crosshairs | Exact feature selection, sparse autoencoders, model pruning (NP-hard to optimize directly) |
| **$\ell_1$ (Manhattan / Taxicab)** | $\lVert \mathbf{v} \rVert_1 = \sum_{i=1}^{d} \lvert v_i \rvert$ | Diamond with sharp corners on axes | **Lasso regularization** (sharp corners force noisy weights to *exact* `0.0`), compressed sensing, grid pathfinding |
| **$\ell_2$ (Euclidean)** | $\lVert \mathbf{v} \rVert_2 = \sqrt{\sum_{i=1}^{d} v_i^2}$ | Smooth rotationally invariant circle | **Ridge (`weight_decay`) regularization**, physical distance, unit-sphere embedding normalization, gradient clipping |
| **$\ell_\infty$ (Max / Chebyshev)** | $\lVert \mathbf{v} \rVert_\infty = \max_{i} \lvert v_i \rvert$ | Axis-aligned square | Adversarial robustness ($\epsilon$-ball perturbations), quantization clipping (`absmax` in `int8` / `fp8` LLM weights) |

---

## 2. Matrices as Space-Warping Functions

Suppose a linear transformation maps 2D space to 2D space such that:
- Grid lines remain **parallel** and **evenly spaced**, and
- The origin $\mathbf{0}$ stays fixed at $\mathbf{0}$.

Because $\mathbf{v} = x\hat{\imath} + y\hat{\jmath}$ and the map $L$ is linear, $L(\mathbf{v}) = x L(\hat{\imath}) + y L(\hat{\jmath})$. That means **you do not need a formula for millions of points—you ONLY need to record the new coordinates where $\hat{\imath}$ and $\hat{\jmath}$ land!** Pack those landing coordinates as the **columns** of a matrix $\mathbf{M}$:

$$\mathbf{M} = \underbrace{\begin{bmatrix} \uparrow & \uparrow \\ L(\hat{\imath}) & L(\hat{\jmath}) \\ \downarrow & \downarrow \end{bmatrix}}_{\text{Where basis vectors land}} \implies \mathbf{M}\begin{bmatrix} x \\ y \end{bmatrix} = x\,L(\hat{\imath}) + y\,L(\hat{\jmath})$$

Read concrete $2 \times 2$ matrices visually without memorizing a single trigonometry table:
- **90-Degree Counterclockwise Rotation**: $\hat{\imath} = [1, 0]^\top$ rotates up to $[0, 1]^\top$; $\hat{\jmath} = [0, 1]^\top$ rotates left to $[-1, 0]^\top$. Instant matrix: $\begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix}$.
- **Horizontal Shear (Italicizing Text)**: $\hat{\imath}$ stays at $[1, 0]^\top$; $\hat{\jmath}$ leans right to $[0.5, 1]^\top$. Instant matrix: $\begin{bmatrix} 1 & 0.5 \\ 0 & 1 \end{bmatrix}$.

### Why Matrix Multiplication Works That Way (Composition & Associativity)

Writing $\mathbf{C} = \mathbf{A}\mathbf{B}$ is **not** an arbitrary row-dot-column ritual—it is **function composition**: *"First apply transformation $\mathbf{B}$ to space, then apply transformation $\mathbf{A}$ to the result"* (`C(x) = A(B(x))`, read right-to-left just like nested function calls!).

1. **Why $\mathbf{A}\mathbf{B} \neq \mathbf{B}\mathbf{A}$ (Non-Commutativity)**: Hold your phone face-up. Rotate $90^\circ$ clockwise, then flip horizontal—compare that with flipping horizontal first, then rotating $90^\circ$ clockwise. Physical space transformations depend on order!
2. **Why $(\mathbf{B}\mathbf{A})\mathbf{x} = \mathbf{B}(\mathbf{A}\mathbf{x})$ Saves Billions of FLOPs**: Mathematically, parenthesizing does not change the result—but **computationally**, grouping changes runtime by orders of magnitude!
   - Consider a **LoRA adapter** $\Delta\mathbf{W} = \mathbf{B}\mathbf{A}$ where $\mathbf{B} \in \mathbb{R}^{4096 \times 16}$ and $\mathbf{A} \in \mathbb{R}^{16 \times 4096}$, applied to an activation vector $\mathbf{x} \in \mathbb{R}^{4096}$:
     - Materializing $(\mathbf{B}\mathbf{A})\mathbf{x}$ builds a dense $4096 \times 4096$ matrix ($16.78\text{M}$ entries, $\approx 2.68 \times 10^8$ multiply-adds) and then multiplies $\mathbf{x}$ ($1.68 \times 10^7$ multiply-adds).
     - Grouping as $\mathbf{B}(\mathbf{A}\mathbf{x})$ first projects $\mathbf{x}$ down to $\mathbb{R}^{16}$ ($65,536$ multiply-adds) and then projects back up to $\mathbb{R}^{4096}$ ($65,536$ multiply-adds)—**$128\times$ fewer operations than a single dense $4096 \times 4096$ matrix-vector multiply, with $128\times$ less adapter RAM!**

```html preview title="Why Matrix Multiplication Works That Way"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Matrix Multiplication Works That Way</title>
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
      max-width: 1316px;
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
    svg { display: block; width: 100%; min-width: 1316px; }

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
    <p class="eyebrow">Architecture · Sciences And Arts</p>
    <h1>Why Matrix Multiplication Works That Way</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1316 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-linear-algebra-vectors-and-embedd-0-title 01-linear-algebra-vectors-and-embedd-0-desc">
        <title id="01-linear-algebra-vectors-and-embedd-0-title">Why Matrix Multiplication Works That Way</title>
        <desc id="01-linear-algebra-vectors-and-embedd-0-desc">Architecture diagram for Why Matrix Multiplication Works That Way (Composition &amp; As illustrating relationships across Input Vector x 4096 Dimensions, Frozen Weight Matrix W0 4096 x 4096 Dense Map, LoRA Matrix A Down-Proj</desc>
        <defs>
          <pattern id="01-linear-algebra-vectors-and-embedd-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-linear-algebra-vectors-and-embedd-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-linear-algebra-vectors-and-embedd-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-linear-algebra-vectors-and-embedd-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-linear-algebra-vectors-and-embedd-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-linear-algebra-vectors-and-embedd-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,139 H 212 Q 220,139 220,131 V 106 Q 220,98 228,98 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-linear-algebra-vectors-and-embedd-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 200,161 H 228 Q 236,161 236,169 V 194 Q 236,202 244,202 H 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,206 H 508 Q 516,206 516,198 V 154 Q 516,146 524,146 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-0-arrow)"/>
        <path class="dd-line-muted" d="M 768,150 H 784 Q 788,150 788,146 V 146 Q 788,142 792,142 H 860" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-0-arrow)"/>
        <path class="dd-line-muted" d="M 496,102 H 524 Q 532,102 532,110 V 248 Q 532,256 540,256 H 1028 Q 1036,256 1036,248 V 165 Q 1036,157 1044,157 H 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-0-arrow)"/>
        <path class="dd-line-muted" d="M 1016,154 H 1044 Q 1052,154 1052,146 V 143 Q 1052,135 1060,135 H 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,139 H 212 Q 220,139 220,131 V 106 Q 220,98 228,98 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Input Vector x">
          <rect class="dd-mask" x="48" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="124" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Input Vector x</text>
          <text class="dd-txt-muted" x="124" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4096 Dimensions</text>
          <text class="dd-wm-accent" x="192" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Frozen Weight Matrix W0, LoRA Matrix A">
          <rect class="dd-mask" x="292" y="64" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="64" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="394" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Frozen Weight Matrix W0</text>
          <text class="dd-txt-muted" x="394" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4096 x 4096 Dense Map</text>
          <rect class="dd-mask" x="308" y="168" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="168" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="392" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LoRA Matrix A</text>
          <text class="dd-txt-muted" x="392" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Down-Project 4096 to 16</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Intrinsic Bottleneck">
          <rect class="dd-mask" x="588" y="112" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="112" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="678" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Intrinsic Bottleneck</text>
          <text class="dd-txt-muted" x="678" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">16-Dim Task Subspace</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: LoRA Matrix B">
          <rect class="dd-mask" x="860" y="112" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="860" y="112" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="868" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="882" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="938" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LoRA Matrix B</text>
          <text class="dd-txt-muted" x="938" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Up-Project 16 to 4096</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Vector Addition">
          <rect class="dd-mask" x="1108" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1108" y="112" width="152" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1116" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1134" y="127" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="1184" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector Addition</text>
          <text class="dd-txt-muted" x="1184" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">h = W0*x + B*(A*x)</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1276" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Determinant, Rank & Null Space: Did We Crush Information?

- **Determinant $\det(\mathbf{M})$**: The **signed factor by which a transformation scales $n$-dimensional volume** (area in 2D, volume in 3D).
  - $\lvert \det(\mathbf{M}) \rvert = 3$: Every unit square gets stretched to area $3$.
  - $\det(\mathbf{M}) < 0$: Orientation flipped (like looking in a mirror—left hand becomes right hand).
  - $\det(\mathbf{M}) = 0$: Space was **squashed flat** into a lower dimension (a 3D cube flattened into a 2D sheet or 1D line, which has zero 3D volume!). Once space is flattened, infinitely many distinct input vectors land on the exact same output point—so **no inverse matrix $\mathbf{M}^{-1}$ can ever undo it**. That is lossy compression in geometric form.
- **Rank $\text{rank}(\mathbf{M})$**: The number of true dimensions surviving in the output after the transformation. A $4096 \times 4096$ matrix of rank $16$ looks huge in RAM, but its outputs all live inside a tiny 16-dimensional subspace.
- **Null Space (Kernel)**: The set of non-zero input vectors $\mathbf{v}$ that get completely annihilated to $\mathbf{0}$ ($\mathbf{M}\mathbf{v} = \mathbf{0}$)—the exact blind spot of the linear transformation.

---

## 3. Dot Products, Cosine Similarity & Production RAG Traps

Given two vectors $\mathbf{a}, \mathbf{b} \in \mathbb{R}^d$, their **dot product** has an algebraic definition and a geometric identity that match exactly:

$$\mathbf{a} \cdot \mathbf{b} = \sum_{i=1}^{d} a_i b_i = \lVert \mathbf{a} \rVert_2 \, \lVert \mathbf{b} \rVert_2 \cos\theta$$

Why do multiplying coordinates pairwise and summing them know anything about the angle $\theta$? Because projecting $\mathbf{b}$ orthogonally onto the line of $\mathbf{a}$ is a linear operation ($1\text{D}$ output from $d\text{D}$ input), and by symmetry its $1 \times d$ matrix is simply $\hat{\mathbf{a}}^\top$!

### Choosing the Right Vector Database Metric (`IP` vs `Cosine` vs `L2`)

Every vector index (`FAISS`, `pgvector`, `Qdrant`, `Milvus`) asks you to choose a distance metric at index creation time. Here is the exact mathematical relationship:

| Metric | Formula | Sensitive to Vector Length $\lVert \mathbf{v} \rVert_2$? | Best Engineering Scenario |
| :--- | :--- | :--- | :--- |
| **Inner / Dot Product (`IP`)** | $\mathbf{a}^\top \mathbf{b}$ | **Yes** (longer vectors score higher) | Maximum Inner Product Search (MIPS), recommender systems (item popularity encoded in norm), LLM logit unembedding, pre-normalized unit vectors (fastest SIMD kernel!) |
| **Cosine Similarity** | $\frac{\mathbf{a}^\top \mathbf{b}}{\lVert \mathbf{a} \rVert_2 \lVert \mathbf{b} \rVert_2}$ | **No** (purely directional angle $\theta$) | Text/code semantic search where passage confidence or repetition inflates raw vector norm without changing topic |
| **Squared Euclidean (`L2`)** | $\lVert \mathbf{a} - \mathbf{b} \rVert_2^2 = \lVert \mathbf{a} \rVert_2^2 + \lVert \mathbf{b} \rVert_2^2 - 2\mathbf{a}^\top \mathbf{b}$ | **Yes** (measures absolute spatial gap) | Geospatial coordinates, physical sensor clustering (`k-means`), image patch matching |

**Crucial Equivalence Identity**: If you normalize every vector to unit length ($\lVert \mathbf{a} \rVert_2 = \lVert \mathbf{b} \rVert_2 = 1$) at ingestion time:

$$\lVert \mathbf{a} - \mathbf{b} \rVert_2^2 = 1 + 1 - 2\cos\theta = 2(1 - \cos\theta)$$

Because $2(1 - \cos\theta)$ is strictly monotonic decreasing with $\cos\theta$, **Inner Product, Cosine Similarity, and Euclidean L2 produce the EXACT same top-$k$ neighbor ranking on unit-normalized vectors**—except Inner Product skips two square-root divisions per comparison!

### Four Production Embedding Traps Engineers Hit in RAG

1. **The Anisotropy ("Narrow Cone") Trap**: Pre-trained language embeddings rarely spread uniformly around the hypersphere. Instead, token/chunk vectors often crowd into a narrow forward-pointing cone where *two completely unrelated sentences still show cosine similarity of $0.65$ to $0.78$*! Never hardcode a naive threshold like `if cosine > 0.7:` without inspecting your specific embedding model's negative-pair score distribution; subtracting the corpus mean vector ($\tilde{\mathbf{v}} = \mathbf{v} - \boldsymbol{\mu}$) or whitening often restores angular discrimination.
2. **Chunk-Length Dilution (Mean Pooling Averaging)**: Embedding a 3,000-word runbook averages dozens of distinct sub-topics into one blurry centroid vector ($\frac{1}{N}\sum \mathbf{v}_i$) that sits halfway between everything and matches nothing sharply. Keep retrieval chunks focused (200 to 500 tokens) with parent-document context expansion.
3. **High-Dimensional Orthogonality & Superposition**: In $\mathbb{R}^2$, you can only fit $2$ mutually perpendicular axes. In $\mathbb{R}^{1536}$, how many *nearly orthogonal* vectors ($\lvert \cos\theta \rvert < 0.05$) can exist? By the **Johnson-Lindenstrauss Lemma**, the answer grows *exponentially* with dimension $d$! Two random unit vectors in $\mathbb{R}^d$ have expected inner product $0$ and standard deviation $1/\sqrt{d}$ ($\approx 0.025$ for $d = 1536$). Neural networks exploit this to pack tens of thousands of sparse features into $d$ neurons via **superposition**.
4. **Matryoshka Embeddings (Prefix Slicing)**: Modern Matryoshka-trained models (`text-embedding-3-large`, `nomic-embed`) train nested losses on the first $64, 128, 256, 512, \dots, d$ coordinates—similar to PCA ordering—allowing you to slice `vec[:256]`, re-normalize to unit $\ell_2$ norm, and cut vector RAM by $6\times$ while retaining over $95\%$ recall.

---

## 4. Eigenvectors, PCA & Singular Value Decomposition (SVD)

### Eigenvectors: The Invariant Axes of a Transformation

When a square matrix $\mathbf{A}$ warps space, almost every vector gets knocked off its original line. An **eigenvector** $\mathbf{v} \neq \mathbf{0}$ is a special axis that **refuses to rotate**—it only gets stretched or flipped by a scalar **eigenvalue** $\lambda$:

$$\mathbf{A}\mathbf{v} = \lambda \mathbf{v}$$

- **3D Rotation Matrix**: Every point spins around in circles *except* points sitting directly on the **axis of rotation**, which satisfy $\mathbf{R}\mathbf{v} = 1 \cdot \mathbf{v}$ (eigenvector with $\lambda = 1$!).
- **Google PageRank / Markov Chains**: A web surfer's transition matrix $\mathbf{P}$ updates probability distribution $\boldsymbol{\pi}_{t+1} = \mathbf{P}\boldsymbol{\pi}_t$. Steady-state equilibrium $\mathbf{P}\boldsymbol{\pi}^* = 1 \cdot \boldsymbol{\pi}^*$ is literally the dominant eigenvector with $\lambda = 1$.
- **Repeated Matrix Powers ($\mathbf{A}^{100}\mathbf{x}$)**: Expressing $\mathbf{x} = \sum c_i \mathbf{v}_i$ in the eigenbasis immediately gives $\mathbf{A}^k \mathbf{x} = \sum c_i \lambda_i^k \mathbf{v}_i$. If $\lvert \lambda_{\max} \rvert > 1$, recurrent state explodes; if $\lvert \lambda_{\max} \rvert < 1$, recurrent state vanishes! That single eigenvalue equation explains why classic RNNs failed on long sequences and why State Space Models (Mamba / S4) carefully initialize diagonal eigenvalues near the unit circle.

### PCA & SVD: Rotating the Camera to Find True Signal

Eigendecomposition only works on nice square matrices, whereas real engineering matrices (users $\times$ movies, documents $\times$ terms, layer input $d_{\text{in}} \times d_{\text{out}}$) are rectangular. **Singular Value Decomposition (SVD)** works on **every matrix in existence** ($\mathbf{A} \in \mathbb{R}^{m \times n}$):

$$\mathbf{A} = \mathbf{U} \boldsymbol{\Sigma} \mathbf{V}^\top = \sum_{i=1}^{r} \sigma_i \, \mathbf{u}_i \mathbf{v}_i^\top$$

Read $\mathbf{U}\boldsymbol{\Sigma}\mathbf{V}^\top$ geometrically from right to left on any input vector $\mathbf{x}$:
1. $\mathbf{V}^\top$ (orthogonal $n \times n$): **Rotate** input space to align with perpendicular input principal axes (no stretching, preserves lengths!).
2. $\boldsymbol{\Sigma}$ (diagonal $m \times n$ with $\sigma_1 \ge \sigma_2 \ge \dots \ge 0$): **Stretch** each axis independently by singular value $\sigma_i$ (dropping or adding zero-padded dimensions).
3. $\mathbf{U}$ (orthogonal $m \times m$): **Rotate** into the final output coordinate frame.

By the **Eckart-Young-Mirsky Theorem**, keeping only the largest $k$ singular values ($\mathbf{A}_k = \sum_{i=1}^k \sigma_i \mathbf{u}_i \mathbf{v}_i^\top$) gives the **mathematically best possible rank-$k$ approximation** to $\mathbf{A}$ in both Frobenius ($\ell_2$ elementwise) and spectral error!

| Technique | Matrix Requirement | Core Equation | Engineering Superpower |
| :--- | :--- | :--- | :--- |
| **Eigendecomposition** | Square, diagonalizable ($n \times n$) | $\mathbf{A} = \mathbf{V}\boldsymbol{\Lambda}\mathbf{V}^{-1}$ | Graph Laplacians, Markov stationary states, dynamical system stability ($\lvert \lambda \rvert < 1$), closed-form matrix powers |
| **PCA (Principal Component Analysis)** | Centered data $\mathbf{X} \in \mathbb{R}^{N \times d}$ (covariance $\mathbf{C} = \frac{1}{N-1}\mathbf{X}^\top\mathbf{X}$) | Eigenvectors of symmetric $\mathbf{C}$ (computed stably via SVD of $\mathbf{X}$!) | Denoising correlated telemetry, compressing $1536\text{D}$ embeddings to $2\text{D}/3\text{D}$ plots, decorrelating features |
| **Truncated SVD** | Any rectangular $m \times n$ | $\mathbf{A}_k = \mathbf{U}_k \boldsymbol{\Sigma}_k \mathbf{V}_k^\top$ | Collaborative filtering (Netflix latent factors), compressing LLM weight layers / KV-caches, pseudo-inverse $\mathbf{A}^+$ |

---

## 5. How Transformer Self-Attention Works Geometrically

In a Transformer, every token $t$ in the sequence sits on a shared communication bus called the **residual stream** ($\mathbf{x}_t \in \mathbb{R}^{d_{\text{model}}}$, e.g., $d_{\text{model}} = 4096$). Why doesn't self-attention just compute raw dot products $\mathbf{x}_i^\top \mathbf{x}_j$ directly between token embeddings? Why invent three separate matrices $\mathbf{W}_Q, \mathbf{W}_K, \mathbf{W}_V \in \mathbb{R}^{d_{\text{model}} \times d_k}$ per head?

```html preview title="How Transformer Self-Attention Works Geometrically"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How Transformer Self-Attention Works Geometrically</title>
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
      --motion-total: 3360ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Sciences And Arts</p>
    <h1>How Transformer Self-Attention Works Geometrically</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 956" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-linear-algebra-vectors-and-embedd-1-title 01-linear-algebra-vectors-and-embedd-1-desc">
        <title id="01-linear-algebra-vectors-and-embedd-1-title">How Transformer Self-Attention Works Geometrically</title>
        <desc id="01-linear-algebra-vectors-and-embedd-1-desc">Architecture diagram for 5. How Transformer Self-Attention Works Geometrically illustrating relationships across Token Residual Vector x_t 4096-Dim Shared Bus, Query Projection W_Q 4096 to 128-Dim Search Subspace, Key Pr</desc>
        <defs>
          <pattern id="01-linear-algebra-vectors-and-embedd-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-linear-algebra-vectors-and-embedd-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-linear-algebra-vectors-and-embedd-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-linear-algebra-vectors-and-embedd-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-linear-algebra-vectors-and-embedd-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-linear-algebra-vectors-and-embedd-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 421,116 V 128 Q 421,136 413,136 H 230 Q 222,136 222,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 472,116 V 149 Q 472,152 469,152 H 469 Q 466,152 466,155 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 523,116 V 160 Q 523,168 531,168 H 712 Q 720,168 720,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 226,280 V 292 Q 226,300 234,300 H 430 Q 438,300 438,308 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 478,280 V 308 Q 478,316 486,316 H 494 Q 502,316 502,324 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 462,444 V 456 Q 462,464 470,464 H 474 Q 482,464 482,472 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 475,576 V 588 Q 475,596 467,596 H 451 Q 443,596 443,604 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 724,280 V 324 Q 724,332 732,332 H 840 Q 848,332 848,340 V 604 Q 848,612 840,612 H 513 Q 505,612 505,620 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path class="dd-line-muted" d="M 458,724 V 739 Q 458,744 463,744 H 464 Q 469,744 469,749 V 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-linear-algebra-vectors-and-embedd-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 421,116 V 128 Q 421,136 413,136 H 230 Q 222,136 222,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Token Residual Vector x_t">
          <rect class="dd-mask" x="364" y="48" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="48" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Token Residual Vector x_t</text>
          <text class="dd-txt-muted" x="472" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4096-Dim Shared Bus</text>
          <text class="dd-wm-accent" x="572" y="110" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Query Projection W_Q, Key Projection W_K, Value Projection W_V">
          <rect class="dd-mask" x="116" y="212" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="116" y="212" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="124" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="138" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="222" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Projection W_Q</text>
          <text class="dd-txt-muted" x="222" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4096 to 128-Dim Search Subspace</text>
          <rect class="dd-mask" x="368" y="212" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="212" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="227" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="470" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Key Projection W_K</text>
          <text class="dd-txt-muted" x="470" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4096 to 128-Dim Index Subspace</text>
          <rect class="dd-mask" x="612" y="212" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="212" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="634" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="720" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Value Projection W_V</text>
          <text class="dd-txt-muted" x="720" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4096 to 128-Dim Payload Subspace</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Scaled Dot Product">
          <rect class="dd-mask" x="368" y="376" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="376" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scaled Dot Product</text>
          <text class="dd-txt-muted" x="470" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Scores = (Q * K^T) / sqrt(d_k)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Causal Mask + Row Softmax">
          <rect class="dd-mask" x="364" y="508" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="508" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="514" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="523" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Causal Mask + Row Softmax</text>
          <text class="dd-txt-muted" x="472" y="563" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Convex Routing Weights alpha_ij</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Weighted Sum of Values">
          <rect class="dd-mask" x="372" y="656" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="656" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="662" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="671" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="693" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Weighted Sum of Values</text>
          <text class="dd-txt-muted" x="470" y="711" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HeadOut = alpha * V</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Output Projection W_O">
          <rect class="dd-mask" x="360" y="788" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="788" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="794" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="803" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="827" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Output Projection W_O</text>
          <text class="dd-txt-muted" x="472" y="845" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Write 128-Dim Result Back to 4096</text>
          <text class="dd-txt-muted" x="472" y="858" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bus</text>
        </g>
        <line class="dd-rule" x1="40" y1="904" x2="920" y2="904" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="920" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="932" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="940" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="932" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="940" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="932" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="940" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

$$\text{Attention}(\mathbf{Q}, \mathbf{K}, \mathbf{V}) = \text{softmax}\!\left(\frac{\mathbf{Q}\mathbf{K}^\top}{\sqrt{d_k}}\right)\mathbf{V}$$

Three deep linear-algebraic reasons make this architecture work:

1. **Asymmetry Requires Distinct $\mathbf{W}_Q$ and $\mathbf{W}_K$**: Raw dot product is symmetric ($\mathbf{x}_i^\top \mathbf{x}_j = \mathbf{x}_j^\top \mathbf{x}_i$), and $\mathbf{x}_i^\top \mathbf{x}_i = \lVert \mathbf{x}_i \rVert_2^2$ is largest with *itself*! In language, attention must be **asymmetric**: the pronoun `"it"` needs to attend strongly backward to `"server"`, without `"server"` attending to `"it"`. Projecting $\mathbf{q}_i = \mathbf{W}_Q^\top \mathbf{x}_i$ and $\mathbf{k}_j = \mathbf{W}_K^\top \mathbf{x}_j$ computes bilinear form $\mathbf{x}_i^\top (\mathbf{W}_Q \mathbf{W}_K^\top) \mathbf{x}_j$, breaking symmetry completely.
2. **Decoupling Routing Address ($\mathbf{Q}, \mathbf{K}$) from Transferred Payload ($\mathbf{V}, \mathbf{W}_O$)**: A token's *lookup address* ("I am a plural noun at clause start") is completely different from the *payload* an adjective wants to copy when it finds that noun ("copy gender/number tense into my verb prediction slot"). Note that $\mathbf{W}_V$ followed by $\mathbf{W}_O$ forms a rank-$d_k$ linear circuit ($\mathbb{R}^{4096} \to \mathbb{R}^{128} \to \mathbb{R}^{4096}$) writing into a dedicated subspace of the residual stream without overwriting unrelated features!
3. **Why Divide by $\sqrt{d_k}$? (Variance Stabilization)**: Suppose entries of $\mathbf{q}$ and $\mathbf{k}$ are independent random variables with mean $0$ and variance $1$. Each product $q_m k_m$ has mean $0$ and variance $1$. Summing $d_k = 128$ independent terms gives $\text{Var}(\mathbf{q} \cdot \mathbf{k}) = d_k = 128$, so standard deviation jumps to $\sqrt{128} \approx 11.3$! Feeding logits like $[+22.6, -11.3, +3.1]$ into $\text{softmax}(z_i) = e^{z_i}/\sum e^{z_j}$ pushes the winner to $0.9999999$ and losers to $10^{-14}$, where the softmax Jacobian $\approx 0$ (**dead vanishing gradients**). Dividing by $\sqrt{d_k}$ restores $\text{Var} = 1$ regardless of head dimension.

### Bonus Unlock: How `RoPE` Encodes Word Order Using Pure 2D Rotation Matrices

Raw dot-product attention is **permutation-invariant**—without position encoding, `"dog bites man"` and `"man bites dog"` produce the exact same attention scores! Almost every modern frontier LLM (`Llama`, `Qwen`, `DeepSeek`, `Mistral`) solves this with **Rotary Position Embeddings (`RoPE`)**, which is a direct application of $2 \times 2$ rotation matrices from Section 2:

1. Group each 128-dim query $\mathbf{q}$ and key $\mathbf{k}$ into $64$ independent 2D coordinate pairs $(x_{2m}, x_{2m+1})$.
2. For a token sitting at sequence index $p \in \{0, 1, 2, \dots\}$, rotate pair $m$ by angle $p \theta_m$ (where $\theta_m = 10000^{-2m/d}$ spans fast second-hands to slow hour-hands):

$$\mathbf{R}(p\theta_m) = \begin{bmatrix} \cos(p\theta_m) & -\sin(p\theta_m) \\ \sin(p\theta_m) & \cos(p\theta_m) \end{bmatrix}$$

3. Now take the attention dot product between query at position $p$ and key at position $t$. Because $\mathbf{R}(\alpha)^\top = \mathbf{R}(-\alpha)$ and composing two rotations adds their angles:

$$\big(\mathbf{R}(p\theta_m)\mathbf{q}_m\big)^\top \big(\mathbf{R}(t\theta_m)\mathbf{k}_m\big) = \mathbf{q}_m^\top \mathbf{R}(-p\theta_m)\mathbf{R}(t\theta_m)\mathbf{k}_m = \mathbf{q}_m^\top \mathbf{R}\big((t - p)\theta_m\big) \mathbf{k}_m$$

Look at what linear algebra just gave us for free:
- **Exact Relative Distance**: Absolute indices $p$ and $t$ cancel out—attention depends *exclusively* on relative token offset $(t - p)$, whether the sentence appears at token $10$ or token $80,000$!
- **Norm Preservation**: Because $\det(\mathbf{R}) = \cos^2 + \sin^2 = 1$ and $\mathbf{R}^\top \mathbf{R} = \mathbf{I}$, rotating queries and keys never distorts semantic vector magnitudes $\lVert \mathbf{q} \rVert_2$ or $\lVert \mathbf{k} \rVert_2$.

### Minimal NumPy Lab: SVD Rank Compression + Scaled Dot-Product Attention

```python
import numpy as np

rng = np.random.default_rng(42)

# --- Part A: SVD Low-Rank Compression (Eckart-Young in action) ---
# Construct a 512x512 matrix whose true underlying structure has rank 8 + small noise
true_U = rng.standard_normal((512, 8))
true_V = rng.standard_normal((8, 512))
W = true_U @ true_V + 0.05 * rng.standard_normal((512, 512))

U, s, Vt = np.linalg.svd(W, full_matrices=False)
k = 8
W_rank_k = (U[:, :k] * s[:k]) @ Vt[:k, :]

rel_error = np.linalg.norm(W - W_rank_k, "fro") / np.linalg.norm(W, "fro")
storage_ratio = (512 * k + k + k * 512) / (512 * 512)
print(f"Rank-{k} storage: {storage_ratio:.1%} of dense | Relative error: {rel_error:.4f}")

# --- Part B: Causal Scaled Dot-Product Attention ---
def causal_self_attention(X: np.ndarray, W_Q: np.ndarray, W_K: np.ndarray, W_V: np.ndarray) -> np.ndarray:
    """X: (seq_len, d_model), W_*: (d_model, d_k) -> returns (seq_len, d_k)."""
    seq_len, _ = X.shape
    d_k = W_K.shape[1]
    Q, K, V = X @ W_Q, X @ W_K, X @ W_V

    scores = (Q @ K.T) / np.sqrt(d_k)                      # Variance-stabilized alignment
    causal_mask = np.triu(np.ones((seq_len, seq_len), dtype=bool), k=1)
    scores = np.where(causal_mask, -1e9, scores)           # Prevent peeking into future tokens

    scores_shifted = scores - np.max(scores, axis=-1, keepdims=True)
    weights = np.exp(scores_shifted)
    weights /= np.sum(weights, axis=-1, keepdims=True)     # Convex combination per query row
    return weights @ V                                     # Weighted blend of Value vectors
```

---

## 6. Actionable Linear Algebra Checklist for Software Engineers

- **Always Annotate Tensor Shapes in Comments**: Before debugging any ML, graphics, or analytics pipeline, write explicit shapes (`# X: (B, T, D), W_Q: (D, H, d_k)`). Roughly 80% of linear algebra bugs are silent unintended broadcasting or transposed axes.
- **Never Compute `np.linalg.inv(A) @ b` in Production**: Explicitly inverting a matrix is slower ($3\times$ FLOPs) and catastrophically unstable when condition number $\kappa(\mathbf{A}) = \sigma_{\max}/\sigma_{\min}$ is large. Always solve linear systems via LU/Cholesky/QR factorization (`np.linalg.solve(A, b)` or `lstsq`).
- **Normalize Embeddings Before Indexing**: Unit-normalizing embeddings at write time (`v / np.linalg.norm(v)`) lets you use raw SIMD inner-product kernels (`IP`), catches zero-norm NaN bugs on empty strings early, and makes cosine scores directly comparable.
- **Exploit Low-Rank Factorizations Whenever $m \times n$ Bottlenecks Memory**: Whether compressing KV-caches (DeepSeek Multi-Head Latent Attention `MLA` projecting keys/values into a low-rank latent vector!), fine-tuning via LoRA, or building recommendation engines, check the singular value spectrum $\sigma_i$—real-world matrices almost always have rapid singular-value decay.

---

### Continue the Curriculum

- **Previous**: [00-README.md](00-README.md) — Visual Intuition Mindset & Notation Rosetta Stone
- **Next**: [02-CALCULUS-OPTIMIZATION-AND-INFORMATION-THEORY.md](02-CALCULUS-OPTIMIZATION-AND-INFORMATION-THEORY.md) — Calculus, Gradients, Backpropagation & Shannon Information Theory
- **Also in This Vault**: [03-PROBABILITY-BAYES-AND-REAL-LIFE-DECISIONS.md](03-PROBABILITY-BAYES-AND-REAL-LIFE-DECISIONS.md) — Bayesian Thinking, Power Laws, Kelly Criterion & Statistical Traps
