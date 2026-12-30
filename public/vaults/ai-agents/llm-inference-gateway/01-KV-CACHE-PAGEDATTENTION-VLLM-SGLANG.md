# LLM Inference Internals: KV Cache, PagedAttention, vLLM & SGLang

Understanding how GPU memory hierarchy, matrix multiplication shapes, and KV cache schedulers interact is the foundational skill of modern AI infrastructure engineering. Without this mental model, every gateway timeout, batch-size configuration, and cost anomaly looks mysterious; with it, serving performance becomes deterministic arithmetic.

---

## 1. Prefill vs Decode: Two Completely Different Hardware Regimes

Autoregressive Transformer inference executes in two distinct phases for every request. Although both phases execute the exact same model weights, they stress completely different hardware subsystems on a GPU.

### Phase 1: Prefill (Prompt Processing — Compute-Bound)

Given an input prompt of length $S$ tokens across a batch of $B$ sequences, all $S$ input tokens are known simultaneously. Every linear projection ($W_Q, W_K, W_V, W_O$ and the SwiGLU MLP matrices $W_{\text{gate}}, W_{\text{up}}, W_{\text{down}}$) multiplies an activation matrix of shape $[B \cdot S, d_{\text{model}}]$ against a weight matrix of shape $[d_{\text{model}}, d_{\text{out}}]$.

- **Operation Type**: General Matrix-Matrix Multiplication (**GEMM**).
- **Hardware Bottleneck**: Tensor Core compute throughput (**TFLOPS**). Weights are loaded once from High-Bandwidth Memory (HBM) into SRAM registers and reused across thousands of input tokens ($B \cdot S \gg 1$).
- **Primary Metric**: **TTFT** (Time to First Token). Scales linearly with prompt length $S$ for linear layers and quadratically $O(S^2)$ for self-attention once $S$ grows very large ($>32\text{K}$).

### Phase 2: Decode (Token Generation — Memory-Bandwidth-Bound)

Once the first output token is sampled, generation proceeds strictly sequentially: token $t+1$ depends on token $t$. Because prior keys and values are cached in the **KV Cache**, only **1 new token per sequence** passes through the model per step. The activation tensor collapses to $[B \cdot 1, d_{\text{model}}]$.

- **Operation Type**: At $B=1$, General Matrix-Vector Multiplication (**GEMV**); at moderate $B$, a skinny GEMM.
- **Hardware Bottleneck**: **HBM Memory Bandwidth (TB/s)**. To generate just *one* token for one user, the GPU must stream **100% of the model weights** plus **100% of that sequence's historical KV cache** from HBM into compute units, perform a tiny handful of multiply-adds per byte, and discard the streamed weights immediately before the next step.
- **Primary Metric**: **ITL** (Inter-Token Latency) / **TPOT** (Time Per Output Token).

---

## 2. Roofline Model & Arithmetic Intensity Math

The **Roofline Model** quantifies exactly when a kernel transitions from memory-bandwidth-bound to compute-bound. Define **Arithmetic Intensity** $I$ as:

$$I = \frac{\text{Total FLOPs Executed}}{\text{Total Bytes Transferred from HBM}} \quad \left[\frac{\text{FLOPs}}{\text{Byte}}\right]$$

Every GPU has a hardware **Ridge Point** $I_{\text{ridge}}$ determined by dividing peak Tensor Core throughput by peak HBM bandwidth:

$$I_{\text{ridge}} = \frac{\text{Peak Compute (FLOPs/s)}}{\text{Peak Memory Bandwidth (Bytes/s)}}$$

| GPU Architecture | HBM Capacity | Peak BF16 Tensor Compute | Peak FP8 Tensor Compute | HBM Bandwidth | BF16 Ridge Point ($I_{\text{ridge}}$) | FP8 Ridge Point ($I_{\text{ridge}}$) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **NVIDIA A100 SXM (80GB)** | 80 GB HBM2e | 312 TFLOPS | N/A | 2.04 TB/s | ~153 FLOPs/Byte | N/A |
| **NVIDIA H100 SXM5 (80GB)** | 80 GB HBM3 | 989 TFLOPS | 1,979 TFLOPS | 3.35 TB/s | ~295 FLOPs/Byte | ~591 FLOPs/Byte |
| **NVIDIA H200 SXM (141GB)** | 141 GB HBM3e | 989 TFLOPS | 1,979 TFLOPS | 4.80 TB/s | ~206 FLOPs/Byte | ~412 FLOPs/Byte |
| **NVIDIA B200 SXM (192GB)** | 192 GB HBM3e | 2,250 TFLOPS | 4,500 TFLOPS | 8.00 TB/s | ~281 FLOPs/Byte | ~563 FLOPs/Byte |

### Why Single-Stream Decode Achieves Under 1% MFU

Consider a single linear layer $Y = X W$ where $X \in \mathbb{R}^{M \times K}$ ($M = B \cdot S_{\text{step}}$ tokens in the current forward pass) and $W \in \mathbb{R}^{K \times N}$ stored in BF16 (2 bytes per parameter).

- **FLOPs**: $2 M K N$ (one multiply + one add per element).
- **HBM Bytes**: Assuming $K, N \gg M$ (e.g., $K = 8192, N = 8192$), weight bytes $2 K N$ dominate activation reads/writes $2(MK + MN)$:

$$I_{\text{linear}} \approx \frac{2 M K N}{2 K N + 2 M K + 2 M N} \approx M \text{ FLOPs/Byte} \quad (\text{when } M \ll K, N)$$

Look at the profound implication of $I_{\text{linear}} \approx M$:

1. **Single-User Decode ($B=1, S_{\text{step}}=1 \implies M=1$)**: Arithmetic intensity is **1 FLOP/Byte**. On an H100 SXM5 ($I_{\text{ridge}} = 295$), Model FLOPs Utilization (MFU) is $1 / 295 \approx \mathbf{0.34\%}$! Over 99.6% of the H100's compute silicon sits idle waiting on HBM3 memory channels.
2. **Theoretical Single-Stream Latency Floor**: For a 70B dense model in BF16 ($\text{Weights} = 70 \times 10^9 \times 2 = 140\text{ GB}$), even at 100% HBM bandwidth efficiency on a single H200 ($4.8\text{ TB/s}$):
   $$T_{\text{step, min}} = \frac{140\text{ GB}}{4800\text{ GB/s}} \approx 29.2\text{ ms/token} \implies \text{Max } 34.2\text{ tokens/sec}$$
3. **Batching & Speculation Leverage**: To saturate H100 BF16 Tensor Cores during decode, you need $M \ge 295$ concurrent tokens per step—achieved either by **Continuous Batching** ($B \approx 256+$ concurrent users) or **Speculative Decoding** (verifying $\gamma+1$ tokens per user per step). Notice also why FP8 raises $I_{\text{ridge}}$ to ~591: Tensor Core FLOPs double while HBM bandwidth stays fixed, making modern GPUs *even more* memory-bandwidth hungry!

---

## 3. Exact KV Cache Byte Math (MHA, GQA, and MLA)

Without caching, decoding token $t$ would recompute $K$ and $V$ projections for all $t-1$ preceding tokens, turning $N$-token generation into an $O(N^2)$ compute disaster. Caching $K$ and $V$ vectors converts decode compute per step to $O(t)$ attention + $O(1)$ MLP—at the cost of massive HBM capacity and HBM read bandwidth on every decode step.

### Universal KV Cache Sizing Formula

For a standard Transformer using Multi-Head Attention (MHA) or Grouped-Query Attention (GQA):

$$\text{Bytes per Token} = 2 \times L \times n_{\text{kv\_heads}} \times d_{\text{head}} \times b_{\text{dtype}}$$

Where:
- $2$: one tensor for **Key ($K$)** and one tensor for **Value ($V$)**.
- $L$: number of Transformer layers (`num_hidden_layers`).
- $n_{\text{kv\_heads}}$: number of Key/Value heads (`num_key_value_heads`). In MHA, $n_{\text{kv\_heads}} = n_{\text{q\_heads}}$; in GQA (e.g., 8:1 group ratio), $n_{\text{kv\_heads}} = n_{\text{q\_heads}} / 8$; in MQA, $n_{\text{kv\_heads}} = 1$.
- $d_{\text{head}}$: dimension per attention head (`head_dim`, typically $128$).
- $b_{\text{dtype}}$: bytes per element ($2$ for BF16/FP16, $1$ for FP8 KV cache).

For **Multi-Head Latent Attention (MLA)** (pioneered by DeepSeek-V2/V3/R1), instead of caching full $K$ and $V$ heads, each layer projects activations into a shared compressed low-rank latent vector $c_t^{KV} \in \mathbb{R}^{d_c}$ plus a decoupled RoPE key vector $k_t^R \in \mathbb{R}^{d_r}$:

$$\text{Bytes per Token (MLA)} = L \times (d_c + d_r) \times b_{\text{dtype}}$$

### Worked KV Cache Footprint Across Production Models

| Model Architecture | Attention Type | Layers ($L$) | KV Spec ($n_{\text{kv}} \times d_{\text{head}}$ or $d_c + d_r$) | BF16 Bytes / Token | FP8 Bytes / Token | 1 Seq @ 128K Context (BF16) | 32 Seqs @ 32K Context (FP8) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Llama-2-70B (Legacy)** | MHA | 80 | $64 \times 128 = 8192$ | 2,621,440 B (~2.50 MiB) | 1.25 MiB | **320.0 GiB** | 1,280.0 GiB |
| **Llama-3.3-70B** | GQA (8:1) | 80 | $8 \times 128 = 1024$ | 327,680 B (**320 KiB**) | **160 KiB** | **40.0 GiB** | **160.0 GiB** |
| **Qwen-2.5 / Qwen-3-72B** | GQA (8:1) | 80 | $8 \times 128 = 1024$ | 327,680 B (**320 KiB**) | **160 KiB** | **40.0 GiB** | **160.0 GiB** |
| **Qwen-2.5-32B** | GQA (5:1) | 64 | $8 \times 128 = 1024$ | 262,144 B (**256 KiB**) | **128 KiB** | **32.0 GiB** | **128.0 GiB** |
| **DeepSeek-V3 / R1 (671B MoE)** | MLA | 61 | $512 + 64 = 576$ | 70,272 B (**68.6 KiB**) | **34.3 KiB** | **8.58 GiB** | **34.3 GiB** |

Look closely at the Llama-3.3-70B and DeepSeek-V3 rows:
- GQA (8:1) cuts KV cache memory by **8x** compared to MHA (40 GiB vs 320 GiB at 128K context).
- MLA cuts KV cache by **another 4.6x** beyond GQA—a 671B parameter MoE uses nearly **5x less KV memory per token** than a 70B GQA model!

### GPU HBM Memory Budget Equation

When deploying a model across Tensor Parallelism degree $TP$ GPUs, the available KV cache pool per GPU is:

$$M_{\text{KV\_pool}} = \left( M_{\text{HBM}} \times u_{\text{gpu}} \right) - \frac{M_{\text{weights}}}{TP} - M_{\text{activations}} - M_{\text{cuda\_graphs}} - M_{\text{nccl\_runtime}}$$

**Worked Example (Llama-3.3-70B in BF16 across $TP=2$ H100-80GB GPUs, `gpu_memory_utilization=0.92`)**:
1. Usable HBM per GPU: $80\text{ GiB} \times 0.92 = 73.6\text{ GiB}$.
2. Weight shard per GPU: $(70 \times 2\text{ GiB}) / 2 \approx 65.2\text{ GiB}$ (130.4 GiB binary GiB). Wait—at $TP=2$ in BF16, weights alone take ~65.2 GiB per GPU, leaving only $73.6 - 65.2 - 3.4\text{ (activations + CUDA graphs)} = \mathbf{5.0\text{ GiB}}$ per GPU (10 GiB total across both GPUs)!
3. At $320\text{ KiB/token}$, 10 GiB holds only $\frac{10 \times 1024 \times 1024\text{ KiB}}{320\text{ KiB}} = \mathbf{32,768\text{ tokens total}}$ across the entire server—literally **one single 32K request**!
4. Now switch weights + KV cache to **FP8** (`W8A8` + `--kv-cache-dtype fp8`) on the exact same $TP=2$ H100 node:
   - Weight shard per GPU drops to ~32.6 GiB.
   - Available KV pool per GPU jumps to $73.6 - 32.6 - 3.0 = \mathbf{38.0\text{ GiB}}$ (76 GiB total across both GPUs).
   - KV cost per token halves to $160\text{ KiB}$ ($80\text{ KiB}$ per GPU shard).
   - Total KV capacity jumps to $\frac{76 \times 1024 \times 1024}{160} = \mathbf{498,073\text{ tokens}}$—a **15.2x increase in concurrent sequence capacity** on identical hardware!

---

## 4. Continuous Batching & Chunked Prefill

### Static Batching vs Iteration-Level Continuous Batching

In naive static batching, $B$ requests enter together, padded to the longest prompt, and no request returns or frees its slot until the *longest* generation emits `<EOS>`. If 7 requests generate 80 tokens and 1 request generates 4,096 tokens, 87.5% of batch slots sit idle for 4,000 steps.

**Continuous Batching** (introduced by Orca and made universal in vLLM/SGLang/TRT-LLM) schedules at the **single-iteration (token) boundary**:
- As soon as sequence $i$ emits `<EOS>` at step $t$, its KV blocks are freed immediately, and a waiting request from the queue is injected at step $t+1$.

### The Prefill-Decode Interference Problem & Chunked Prefill

Even with continuous batching, a naive "prefill-first" scheduler creates severe ITL spikes. Suppose 32 users are smoothly decoding at $22\text{ ms/tok}$, and a new request arrives with a 24,000-token RAG prompt. Running that 24K prefill atomically stalls the GPU for ~850 ms—every active streaming user experiences a jarring ~1-second freeze mid-sentence!

**Chunked Prefill** (Sarathi-Serve; default in vLLM V1 and SGLang) solves this via unified token-budget scheduling:
1. Set a per-iteration token ceiling, e.g., `max_num_batched_tokens = 2048`.
2. At each step, prioritize active decode tokens first (e.g., 64 active decodes = 64 tokens).
3. Fill the remaining budget ($2048 - 64 = 1984$ tokens) with a **1,984-token chunk** of the incoming 24K prefill!
4. Both the 64 decode tokens and the 1,984 prefill tokens execute **together in a single fused forward pass**:
   - The prefill chunk stays fast, while the 64 memory-bound decode tokens piggyback onto the weight loads that the prefill GEMM already streamed from HBM!
   - Active users keep smooth $<35\text{ ms}$ ITL while long prompts drain progressively across ~12 micro-iterations.

---

## 5. PagedAttention (vLLM): Virtual Memory for KV Cache

Before vLLM (Kwon et al., SOSP 2023), serving engines pre-allocated a contiguous tensor `[max_seq_len, n_kv_heads, head_dim]` per request because standard CUDA attention kernels required contiguous memory pointers. Because `max_seq_len` (e.g., 32,768) was rarely reached, **60% to 80% of GPU HBM was wasted** across three failure modes:
- **Reservation Waste**: Memory reserved for future tokens not yet generated.
- **Internal Fragmentation**: Over-allocation when generation finishes at 400 tokens instead of 32,768.
- **External Fragmentation**: Variable-sized contiguous slabs leaving unallocatable gaps in HBM.

### How PagedAttention Works

PagedAttention borrows the Operating System's **virtual memory paging** architecture directly onto GPU HBM:

1. **Fixed-Size Physical KV Blocks**: The entire GPU KV pool is partitioned at startup into uniform physical blocks (default `block_size = 16` tokens).
2. **Per-Sequence Block Table**: Each request sees contiguous *logical* blocks $[0, 1, 2, \dots]$, mapped via a lightweight Block Table to non-contiguous *physical* block IDs in HBM.
3. **Zero External Fragmentation, $<4\%$ Internal Waste**: Only the very last partially filled 16-token block of a sequence ever has unused slots.
4. **Automatic Prefix Caching (APC) & Copy-on-Write**: Each full 16-token block is hashed cumulatively:
   $$h_k = \text{Hash}(h_{k-1} \parallel \text{tokens}_{16k \dots 16k+15})$$
   When two requests share a 4,096-token system + tool prefix, their block tables point to the **exact same 256 physical HBM blocks** (`ref_count` incremented, zero recomputation, zero duplicate memory). If a sequence branches (e.g., parallel tool exploration or `n > 1`), Copy-on-Write clones only the single mutated tail block.

```html preview title="How PagedAttention Works"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How PagedAttention Works</title>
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
      max-width: 1212px;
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
    svg { display: block; width: 100%; min-width: 1212px; }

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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>How PagedAttention Works</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1212 580" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-kv-cache-pagedattention-vllm-sgla-0-title 01-kv-cache-pagedattention-vllm-sgla-0-desc">
        <title id="01-kv-cache-pagedattention-vllm-sgla-0-title">How PagedAttention Works</title>
        <desc id="01-kv-cache-pagedattention-vllm-sgla-0-desc">Architecture diagram for How PagedAttention Works illustrating relationships across Logical Block 0 System Tokens 0-15, Logical Block 1 Tool Tokens 16-31, Logical Block 2 User A Query 32-43, Logical Block 0 System Tokens</desc>
        <defs>
          <pattern id="01-kv-cache-pagedattention-vllm-sgla-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-kv-cache-pagedattention-vllm-sgla-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="60" width="184" height="320" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="64" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="130" y="73" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REQ A (AGENT TURN 1)</text>
        <rect class="dd-zone" x="348" y="60" width="184" height="320" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="64" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="422" y="73" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REQ B (AGENT TURN 2)</text>
        <rect class="dd-zone" x="688" y="52" width="484" height="336" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="700" y="56" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="766" y="65" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">PHYSICAL GPU HBM KV B…</text>
        <path class="dd-line-accent" d="M 224,122 H 252 Q 260,122 260,130 V 400 Q 260,408 268,408 H 544 Q 552,408 552,400 V 137 Q 552,129 560,129 H 704" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 516,126 H 560 Q 568,126 568,118 V 115 Q 568,107 576,107 H 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,226 H 268 Q 276,226 276,234 V 416 Q 276,424 284,424 H 576 Q 584,424 584,416 V 249 Q 584,241 592,241 H 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,230 H 546 a 6,6 0 0,1 12,0 H 595 Q 600,230 600,225 V 224 Q 600,219 605,219 H 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,330 H 254 a 6,6 0 0,1 12,0 H 284 Q 292,330 292,338 V 432 Q 292,440 300,440 H 608 Q 616,440 616,432 V 346 Q 616,338 624,338 H 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,334 H 546 a 6,6 0 0,1 12,0 H 578 a 6,6 0 0,1 12,0 H 624 Q 632,334 632,342 V 448 Q 632,456 640,456 H 892 Q 900,456 900,448 V 230 Q 900,222 908,222 H 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,122 H 252 Q 260,122 260,130 V 400 Q 260,408 268,408 H 544 Q 552,408 552,400 V 137 Q 552,129 560,129 H 704"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Logical Block 0, Logical Block 1, Logical Block 2">
          <rect class="dd-mask" x="72" y="88" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="88" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="94" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="98" y="103" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="148" y="125" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logical Block 0</text>
          <text class="dd-txt-muted" x="148" y="143" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">System Tokens 0-15</text>
          <rect class="dd-mask" x="72" y="192" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="192" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="98" y="207" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="148" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logical Block 1</text>
          <text class="dd-txt-muted" x="148" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tool Tokens 16-31</text>
          <rect class="dd-mask" x="72" y="296" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="296" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="96" y="311" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="148" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logical Block 2</text>
          <text class="dd-txt-muted" x="148" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">User A Query 32-43</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Logical Block 0, Logical Block 1, Logical Block 2">
          <rect class="dd-mask" x="364" y="88" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="88" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="94" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="103" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="440" y="125" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logical Block 0</text>
          <text class="dd-txt-muted" x="440" y="143" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">System Tokens 0-15</text>
          <rect class="dd-mask" x="364" y="192" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="192" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="207" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="440" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logical Block 1</text>
          <text class="dd-txt-muted" x="440" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tool Tokens 16-31</text>
          <rect class="dd-mask" x="364" y="296" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="296" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="388" y="311" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="440" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logical Block 2</text>
          <text class="dd-txt-muted" x="440" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">User B Query 32-47</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Physical Block 7, Physical Block 42, Physical Block 19">
          <rect class="dd-mask" x="704" y="80" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="704" y="80" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="712" y="86" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="728" y="95" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="784" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Physical Block 7</text>
          <text class="dd-txt-muted" x="784" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ref_count = 2 (Shared)</text>
          <text class="dd-wm-accent" x="856" y="150" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="704" y="192" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="704" y="192" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="712" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="784" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Physical Block 42</text>
          <text class="dd-txt-muted" x="784" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ref_count = 2 (Shared)</text>
          <rect class="dd-mask" x="704" y="304" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="704" y="304" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="712" y="310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="784" y="341" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Physical Block 19</text>
          <text class="dd-txt-muted" x="784" y="359" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ref_count = 1 (Req A)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Physical Block 88">
          <rect class="dd-mask" x="996" y="192" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="996" y="192" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1004" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1018" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1076" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Physical Block 88</text>
          <text class="dd-txt-muted" x="1076" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ref_count = 1 (Req B)</text>
        </g>
        <line class="dd-rule" x1="40" y1="528" x2="1172" y2="528" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="544" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="556" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="556" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="556" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

---

## 6. RadixAttention (SGLang): Prefix Trees for Multi-Turn Agents

While vLLM's hash-based APC works at fixed block granularity, **SGLang** (Zheng et al.) introduced **RadixAttention**, designed specifically around complex multi-turn agent loops, ReAct tool trees, few-shot RAG, and structured JSON generation.

### Radix Tree KV Cache Management

Instead of discarding KV blocks as soon as a request finishes or tracking flat hashes, SGLang maintains a **Radix Tree** (compact prefix tree) in CPU control memory that indexes paged KV tensors retained in GPU HBM:

- **Edges hold variable-length token sequences** (aligned to page size = 1 or page size = 16).
- When a multi-turn agent finishes Turn 1 (`System + Tools + User_1 + Assistant_1`), its KV cache is **not freed**; its reference count drops to `0` and its timestamp is recorded in the Radix tree.
- Two seconds later, Turn 2 arrives (`System + Tools + User_1 + Assistant_1 + ToolResult_1`). SGLang performs a longest-prefix match $O(S)$ on the Radix tree, hits 95% of the prompt in HBM, splits the Radix node if another branch diverged mid-way, and computes prefill **only on `ToolResult_1`**.
- When HBM fills up, an **LRU Leaf-First Eviction Policy** evicts unreferenced (`ref_count == 0`) leaf nodes first, preserving shared trunk prefixes (`System + Tools`) at the root of the tree automatically!
- **Cache-Aware Load Balancing (`sglang-router`)**: In a multi-replica cluster, `sglang-router` maintains an approximate shadow Radix tree of each worker's HBM state and routes incoming requests by maximizing `(prefix_match_ratio, queue_headroom)` rather than naive round-robin—boosting cluster-wide KV hit rates from ~25% to $>80\%$.

### vLLM vs SGLang vs TensorRT-LLM (2027 Production Comparison)

| Dimension | vLLM (V1 Engine) | SGLang | NVIDIA TensorRT-LLM / Dynamo |
| :--- | :--- | :--- | :--- |
| **Core KV Abstraction** | Hash-indexed PagedAttention (`block_size=16`) | RadixAttention Prefix Tree + Cache-Aware Router | Paged KV Cache + C++ TensorRT compiled engines |
| **Sweet Spot Workload** | Broadest model day-0 support, multi-LoRA, general API serving | Multi-turn AI agents, ReAct loops, heavy structured JSON (`xgrammar`), DeepSeek MoE | Maximum raw single-model throughput on NVIDIA H100/B200 fleets |
| **Structured Output Overhead** | Near-zero via `xgrammar` / `guidance` integration | Near-zero via compressed Finite State Machine (jump-forward decoding) | Guided decoding via `xgrammar` C++ runtime |
| **CPU Scheduling Overhead** | Zero-overhead async multiprocessing loop (vLLM V1) | Overlap scheduler (CPU prepares step $t+1$ while GPU runs step $t$) | Native C++ runtime with minimal host overhead |
| **Operational Complexity** | Low (pure Python CLI / K8s Helm, instant HF startup) | Low-Medium (Python + Rust `sglang-router`, fast startup) | High (engine compilation per GPU SKU, TP, and max shape) |

---

## 7. Disaggregated Prefill & Decode Serving

At large scale (>16 GPUs), even Chunked Prefill cannot eliminate a deeper structural conflict between Prefill (P) and Decode (D):

1. **Conflicting Hardware & Parallelism Needs**:
   - **Prefill** is compute-bound: it wants high-FLOPs GPUs (e.g., H100 FP8) with smaller Tensor Parallelism ($TP=2\text{ or }4$) to minimize AllReduce communication overhead across large activation tensors.
   - **Decode** is memory-bandwidth and KV-capacity bound: it wants high-HBM capacity/bandwidth GPUs (e.g., H200 141GB or B200 192GB, or wide Expert Parallelism $EP=32+$ for MoEs) running huge batch sizes under CUDA Graphs.
2. **Tail ITL Isolation**: A burst of ten 100K-token codebase prefills will still saturate co-located KV pools and delay decode queuing.

### Disaggregated Architecture (DistServe / Mooncake / NVIDIA Dynamo)

Disaggregated serving splits the cluster into dedicated **Prefill Workers ($P$)** and **Decode Workers ($D$)** connected via **RDMA (InfiniBand / RoCEv2 at 400-800 Gbps)** or multi-node NVLink using transfer libraries like **Mooncake Transfer Engine** or **NIXL**:

```html preview title="Disaggregated Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Disaggregated Architecture</title>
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
    svg { display: block; width: 100%; min-width: 992px; }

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
    <p class="eyebrow">Sequence · Ai Agents</p>
    <h1>Disaggregated Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 992 684" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-kv-cache-pagedattention-vllm-sgla-1-title 01-kv-cache-pagedattention-vllm-sgla-1-desc">
        <title id="01-kv-cache-pagedattention-vllm-sgla-1-title">Disaggregated Architecture</title>
        <desc id="01-kv-cache-pagedattention-vllm-sgla-1-desc">Sequence diagram for Disaggregated Architecture (DistServe / Mooncake / NVIDIA illustrating relationships across AI Gateway / Disagg Router, Prefill Pool (Compute-Optimized), RDMA / NVLink KV Fabric (NIXL / Mooncake), De</desc>
        <defs>
          <pattern id="01-kv-cache-pagedattention-vllm-sgla-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-kv-cache-pagedattention-vllm-sgla-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-kv-cache-pagedattention-vllm-sgla-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="124" y1="120" x2="124" y2="608" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="334" y1="120" x2="334" y2="608" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="532" y1="120" x2="532" y2="608" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="740" y1="120" x2="740" y2="608" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="84" y="144" width="712" height="432" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="84" y="144" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="106" y="155" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">LOOP</text>
        <g data-motion-item data-step="1" aria-label="Step 1: AI Gateway / Disagg Router to Prefill Pool">
          <line class="dd-line-link" x1="124" y1="196" x2="334" y2="196" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow-link)"/>
          <rect class="dd-mask" x="167" y="177" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="229" y="186" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. ROUTE 32K PROMPT…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Prefill Pool to Prefill Pool">
          <path class="dd-line-muted" d="M 334 244 H 370 V 268 H 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow)"/>
          <rect class="dd-mask" x="378" y="250" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="436" y="259" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. COMPUTE PREFILL…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Prefill Pool to AI Gateway / Disagg Router">
          <line class="dd-line-muted" x1="334" y1="300" x2="124" y2="300" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow)"/>
          <rect class="dd-mask" x="167" y="281" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="229" y="290" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. STREAM FIRST TOK…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Prefill Pool to RDMA / NVLink KV Fabric">
          <line class="dd-line-muted" x1="334" y1="348" x2="532" y2="348" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow)"/>
          <rect class="dd-mask" x="371" y="329" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="433" y="338" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. ZERO-COPY RDMA P…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: RDMA / NVLink KV Fabric to Decode Pool">
          <line class="dd-line-muted" x1="532" y1="396" x2="740" y2="396" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow)"/>
          <rect class="dd-mask" x="574" y="377" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="636" y="386" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. WRITE DIRECTLY I…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: AI Gateway / Disagg Router to Decode Pool">
          <line class="dd-line-link" x1="124" y1="444" x2="740" y2="444" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow-link)"/>
          <rect class="dd-mask" x="167" y="425" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="229" y="434" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. HAND OFF SEQUENC…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Decode Pool to Decode Pool">
          <path class="dd-line-muted" d="M 740 492 H 776 V 516 H 742" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow)"/>
          <rect class="dd-mask" x="784" y="498" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="842" y="507" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. HIGH-BATCH CUDA…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Decode Pool to AI Gateway / Disagg Router">
          <line class="dd-line-accent" x1="740" y1="548" x2="124" y2="548" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow-accent)"/>
          <rect class="dd-mask" x="167" y="529" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="229" y="538" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">8. STREAM TOKEN DEL…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="168" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="168" height="88" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="124" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI Gateway / Disagg</text>
        <text class="dd-txt-ink" x="124" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Router</text>
        <rect class="dd-mask" x="264" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="264" y="32" width="140" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="272" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="288" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="334" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prefill Pool</text>
        <text class="dd-txt-muted" x="334" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Compute-Optimized</text>
        <rect class="dd-mask" x="460" y="32" width="144" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="460" y="32" width="144" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="468" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="486" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="532" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RDMA / NVLink KV</text>
        <text class="dd-txt-ink" x="532" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fabric</text>
        <text class="dd-txt-muted" x="532" y="99" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">NIXL / Mooncake</text>
        <rect class="dd-mask" x="660" y="32" width="160" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="660" y="32" width="160" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="668" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="682" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="740" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decode Pool</text>
        <text class="dd-txt-muted" x="740" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HBM-Bandwidth Optimized</text>
        <line class="dd-rule" x1="40" y1="632" x2="952" y2="632" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="648" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="664" x2="68" y2="664" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="667" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="664" x2="212" y2="664" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="667" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="664" x2="352" y2="664" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-kv-cache-pagedattention-vllm-sgla-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="667" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### RDMA KV Transfer Bandwidth Sanity Math

Can network transfer keep up with KV cache sizes? Let's verify with numbers:
- Suppose a Llama-3.3-70B request has an uncached delta of $8,192$ tokens in FP8 KV precision ($160\text{ KiB/token}$).
- Total KV payload to ship from Prefill node to Decode node:
  $$8,192 \times 160\text{ KiB} = 1.25\text{ GiB} \approx 1.34\text{ GB}$$
- Over a **400 Gbps** ($50\text{ GB/s}$ unidirectional) ConnectX-7 InfiniBand/RoCEv2 NIC per GPU Pair (8 NICs = $400\text{ GB/s}$ per 8-GPU node):
  - Across $TP=4$ GPUs transferring shards in parallel ($4 \times 50\text{ GB/s} = 200\text{ GB/s}$ aggregate):
    $$T_{\text{transfer}} = \frac{1.34\text{ GB}}{200\text{ GB/s}} \approx \mathbf{6.7\text{ ms}}$$
- Even better: **layer-wise pipelined KV shipping** starts RDMA DMA transfer of Layer $l$'s KV blocks while the GPU is computing Layer $l+1$'s prefill—hiding >85% of network transfer behind prefill compute! And for MLA models (DeepSeek-V3 at $34.3\text{ KiB/tok}$ in FP8), an 8K prompt's KV payload is just **281 MB** ($<1.5\text{ ms}$ over RDMA).

---

## 7.5 Distributed Parallelism Topologies: TP, PP, DP, CP & MoE EP

When scaling a model beyond a single GPU, choosing the wrong parallelism strategy destroys either ITL latency (via cross-node communication stalls) or KV cache efficiency (via duplicated weight/KV shards).

| Parallelism Mode | What Is Partitioned? | Collective Communication | Interconnect Required | Latency vs Throughput Impact |
| :--- | :--- | :--- | :--- | :--- |
| **Tensor Parallelism (`TP`)** | Columns & rows of every linear/attention matrix inside each layer | **2x `AllReduce` per Transformer layer** ($2 \times 80 = 160$ syncs/token!) | **Intra-node NVLink** (900 GB/s on H100/H200; 1.8 TB/s on B200). **Never cross PCIe/Ethernet!** | **Reduces ITL directly** (pools HBM bandwidth across $TP$ GPUs), up to $TP=8$ within one node. |
| **Pipeline Parallelism (`PP`)** | Contiguous blocks of layers across GPUs/nodes (Layers 0-39 on Node 1, 40-79 on Node 2) | Tiny point-to-point `Send/Recv` of hidden state $[B, d_{\text{model}}]$ once per stage boundary | Standard RoCEv2 / InfiniBand (works cleanly across multi-node Ethernet!) | **Does NOT reduce single-seq ITL**; increases throughput & fits >600B models across nodes when micro-batched. |
| **Data Parallelism (`DP`)** | Independent full model replicas handled by a prefix-aware router | **Zero GPU-to-GPU sync** | Any network | Linear throughput scaling; **always prefer `DP=4, TP=2` over `TP=8`** if a model comfortably fits on 2 GPUs! |
| **Context Parallelism (`CP` / Ring Attention)** | Sequence length $S$ split across GPUs for ultra-long prompts ($128\text{K--}1\text{M}$) | Async `AllGather` / Ring P2P of KV blocks overlapped with FlashAttention | NVLink or 400G RDMA | Slashes TTFT and prevents activation OOM on 256K-1M codebase or video prompts. |
| **Expert Parallelism (`EP`, for MoEs)** | Routed MoE experts distributed across 8-64+ GPUs (e.g., DeepSeek-V3 256 experts) | **`AllToAll` token dispatch & combine** (`DeepEP` RDMA/NVLink kernels) | NVLink + GPUDirect RDMA | Essential for large MoEs: keeps each expert's batch dense during GEMM instead of slicing tiny expert matrices across `TP`. |

> **Golden Sizing Rule for Dense Models**: Use the **minimum `TP` degree** needed to hold weights + target KV concurrency pool inside one node ($TP \in \{1, 2, 4, 8\}$), then scale horizontally via **cache-aware Data Parallelism (`DP`)**. Going from `TP=2` to `TP=8` when `TP=2` already fits wastes 25-35% of GPU cycles on NVLink `AllReduce` barrier synchronization at every layer!

---

## 8. Production Serving Configuration & Failure Modes

### Reference Production Launch Commands (2027 Baseline)

```bash
# Production vLLM V1 Launch: Qwen-3-72B-FP8 on 2x H200 GPUs
vllm serve Qwen/Qwen3-72B-Instruct-FP8 \
  --tensor-parallel-size 2 \
  --kv-cache-dtype fp8 \
  --calculate-kv-scales \
  --gpu-memory-utilization 0.92 \
  --max-model-len 65536 \
  --max-num-seqs 256 \
  --max-num-batched-tokens 4096 \
  --enable-prefix-caching \
  --enable-chunked-prefill \
  --disable-log-requests \
  --port 8000

# Production SGLang Multi-Worker + Cache-Aware Router Launch
python3 -m sglang.launch_server \
  --model-path Qwen/Qwen3-72B-Instruct-FP8 \
  --tp 2 \
  --kv-cache-dtype fp8_e4m3 \
  --mem-fraction-static 0.88 \
  --chunked-prefill-size 4096 \
  --max-running-requests 256 \
  --grammar-backend xgrammar \
  --port 30000
```

### Critical Failure Modes & Operational Remedies

1. **KV Preemption / Recomputation Storms (`vllm:num_preemptions_total` spiking)**
   - *Root Cause*: Too many sequences enter concurrently with short initial prompts, then all expand to 16K+ output/thinking tokens simultaneously. When `vllm:gpu_cache_usage_perc` hits `100%`, the scheduler evicts active requests' KV caches and later recomputes their entire prompt + partial output from scratch—causing P99 ITL to explode from 25ms to 8+ seconds.
   - *Fix*: Lower `--max-num-seqs`, switch KV cache to `--kv-cache-dtype fp8`, enforce upstream gateway max-concurrency semaphores, and alert whenever `gpu_cache_usage_perc > 0.85` sustained for 60s.
2. **CUDA Graph Capture OOM or Re-Compilation Stalls**
   - *Root Cause*: Serving engines capture CUDA Graphs for decode batch sizes $[1, 2, 4, 8, \dots, 256]$ to eliminate ~1-2ms Python/CUDA kernel launch overhead per step. Setting `--max-num-seqs 1024` captures dozens of graph sizes, consuming 4-8 GB of HBM before KV allocation even starts.
   - *Fix*: Cap `--max-num-seqs` to the true concurrency ceiling dictated by your Roofline + KV math (typically 128-256).
3. **Round-Robin Load Balancer Destroying Prefix Cache Locality**
   - *Root Cause*: Putting a Kubernetes ClusterIP or AWS ALB in round-robin mode in front of 8 vLLM/SGLang replicas means an agent's Turn 1 lands on Pod 1, Turn 2 lands on Pod 2, and Turn 3 lands on Pod 3—forcing cold prefill recomputation and 8x duplicate KV storage across pods.
   - *Fix*: Deploy prefix-aware routing (`sglang-router`, `llm-d` KV-aware Envoy ext_proc, or gateway consistent hashing keyed on `(workspace_id, session_id)` with bounded load fallback).

Next, see **[02-QUANTIZATION-SPECULATIVE-DECODING.md](02-QUANTIZATION-SPECULATIVE-DECODING.md)** to learn how numerical compression and speculative verification push both TTFT and ITL past dense hardware limits.
