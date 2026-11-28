# Compiler Frontends, Pratt & Incremental CSTs, SSA Dominance Frontiers & the Wasm Component Model

## 1. Pratt Operator-Precedence Parsing vs Grammar-Stratified Recursive Descent

Naive recursive-descent expression parsers encode operator precedence by chaining a separate mutually recursive function per precedence tier (`parseExpr -> parseOr -> parseAnd -> parseEq -> parseAdd -> parseMul -> parsePow -> parseUnary -> parsePrimary`). Parsing a single integer literal `42` traverses **9+ nested function calls** before reaching `parsePrimary`.

**Vaughan Pratt's Top-Down Operator Precedence** replaces that entire call hierarchy with **one loop** parameterized by `min_bp` (minimum binding power), assigning each infix operator an asymmetric pair $(lbp, rbp)$:
- **Left-Associative (`a + b + c` $\to$ `(a + b) + c`)**: Set $lbp < rbp$, e.g. `+` has $(10, 11)$—so the right recursive call `expr_bp(11)` refuses to consume a trailing `+` ($lbp = 10 < 11$).
- **Right-Associative (`a ^ b ^ c` $\to$ `a ^ (b ^ c)`)**: Set $lbp > rbp$, e.g. `^` has $(31, 30)$—so `expr_bp(30)` eagerly consumes chained `^` operators on the right!

```rust
#[derive(Debug, Clone)]
pub enum Expr {
    Num(i64),
    Ident(String),
    Unary(char, Box<Expr>),
    Binary(char, Box<Expr>, Box<Expr>),
}

fn prefix_bp(op: char) -> u8 {
    match op {
        '+' | '-' | '!' => 25,
        _ => panic!("unknown prefix op: {op}"),
    }
}

fn infix_bp(op: char) -> Option<(u8, u8)> {
    Some(match op {
        '=' => (2, 1),          // Right-associative assignment
        '+' | '-' => (10, 11),  // Left-associative additive
        '*' | '/' => (20, 21),  // Left-associative multiplicative
        '^' => (31, 30),        // Right-associative exponentiation!
        _ => return None,
    })
}

pub fn parse_expr_bp(lexer: &mut Lexer, min_bp: u8) -> Result<Expr, String> {
    let mut lhs = match lexer.next_token() {
        Some(Tok::Num(n)) => Expr::Num(n),
        Some(Tok::Ident(s)) => Expr::Ident(s),
        Some(Tok::Op('(')) => {
            let inner = parse_expr_bp(lexer, 0)?;
            lexer.expect_op(')')?;
            inner
        }
        Some(Tok::Op(op)) => {
            let r_bp = prefix_bp(op);
            Expr::Unary(op, Box::new(parse_expr_bp(lexer, r_bp)?))
        }
        other => return Err(format!("unexpected token: {other:?}")),
    };

    while let Some(Tok::Op(op)) = lexer.peek_token() {
        let Some((l_bp, r_bp)) = infix_bp(op) else { break };
        if l_bp < min_bp {
            break;
        }
        lexer.next_token(); // Consume operator
        let rhs = parse_expr_bp(lexer, r_bp)?;
        lhs = Expr::Binary(op, Box::new(lhs), Box::new(rhs));
    }
    Ok(lhs)
}
```

---

## 2. Compiler ASTs vs `tree-sitter` Incremental Fault-Tolerant CSTs

Batch compilers (`rustc`, `cmd/compile`, `clang`) build **Abstract Syntax Trees (ASTs)** optimized for lowering valid source files. IDEs, LSP servers (`rust-analyzer`), and AI coding agents edit **broken mid-keystroke code** (`user.`) thousands of times per minute—requiring **Concrete Syntax Trees (CSTs)**:

| Architectural Property | Batch Compiler AST (`syn`, `go/ast`) | Incremental CST (`tree-sitter` / Red-Green Trees) |
| :--- | :--- | :--- |
| **Whitespace & Comments** | Stripped during lexing (or attached heuristically). | **100% Lossless Trivia**: concatenating leaf tokens reproduces exact byte-for-byte source! |
| **Syntax Error Handling** | Cascading parse errors or `Err` abort on `user.`. | Wraps broken tokens inside localized **`ERROR` / `MISSING`** nodes via GLR state splitting; sibling functions remain intact! |
| **Keystroke Re-Parse Cost** | $O(N)$ full-file re-lex & re-parse ($15\text{--}80\text{ ms}$ on large files). | **$O(\log N)$ Incremental Subtree Sharing**: `TSInputEdit` shifts byte offsets on unchanged green subtrees in **$< 0.3\text{ ms}$**! |
| **Primary Workload** | Lowering to SSA IR & machine code generation. | LSP autocomplete, semantic code-search chunking, surgical AST codemods. |

---

## 3. Lowering to CFG, Dominance Frontiers & Static Single Assignment (SSA)

Optimizing directly on AST trees is awkward because control flow (`break`, `continue`, early `return`, loops) obscures which assignment reaches a variable read. Modern compilers (`LLVM`, Go `cmd/compile/internal/ssa`, Rust `MIR`, V8 `Maglev`, `Cranelift`) lower ASTs into a **Control-Flow Graph (CFG)** of Basic Blocks in **Static Single Assignment (SSA)** form—where **every virtual register $v_i$ is assigned at most once**.

### Dominance & Minimal $\phi$-Node Placement Math
Let node $d$ **dominate** node $n$ ($d \text{ dom } n$) if every path from CFG `Entry` to $n$ must pass through $d$, and **strictly dominate** $n$ ($d \text{ sdom } n$) if $d \text{ dom } n$ and $d \neq n$. Every block $n \neq \text{Entry}$ has a unique closest strict dominator—its **Immediate Dominator $\text{idom}(n)$**.

Where must the compiler insert a **`phi` ($\phi$) merge function** for a variable $x$? Exactly at the iterated **Dominance Frontier $\text{DF}(X)$** of blocks that assign $x$:

$$\text{DF}(X) = \left\{\, Y \;\middle|\; \left(\exists P \in \text{pred}(Y) \text{ such that } X \text{ dom } P\right) \land \neg(X \text{ sdom } Y) \,\right\}$$

Intuitively, $\text{DF}(X)$ is the exact boundary of merge blocks where $X$'s dominance *stops*—meaning at least one predecessor path came through $X$'s definition $x_1$, while another predecessor path bypassed $X$ carrying an alternative version $x_2$, requiring $x_3 = \phi(\text{BB}_1\!: x_1,\; \text{BB}_2\!: x_2)$. *(Modern compilers like `Cranelift`, `MLIR`, and `Swift SIL` encode $\phi$-nodes equivalently as typed **Basic Block Parameters** `bb3(x_3: i64):`, simplifying branch transformations).*

---

## 4. High-Leverage Middle-End Compiler Optimization Passes

Once IR is in SSA form, def-use chains become explicit edges, turning expensive iterative dataflow analyses into fast graph passes:

1. **Escape Analysis (Stack vs Heap Allocation)**: In Go (`go build -gcflags="-m=2"`), the compiler constructs a static **pointer connection graph** proving whether an allocation's lifetime outlives its stack frame. Values stay on the goroutine stack (**$0\text{ B}$ GC overhead, $1$-instruction `SP` bump**) *unless*:
   - A pointer `&local` is returned upward or stored into a heap/global sink;
   - A value is boxed into a non-inlined `interface{}` / `any` call (e.g., `fmt.Println(x)` or `slog.Any("k", structVal)`) whose dynamic dispatch escapes;
   - A `make([]byte, n)` slice has a runtime-variable size $n$ or exceeds Go's stack-object limit (`64 KiB`).
2. **Sparse Conditional Constant Propagation (SCCP) & Dead-Code Elimination (DCE)**: Walks SSA def-use edges and CFG reachability simultaneously in $O(|V| + |E|)$, folding `if constDebug { ... }` terminator branches into unconditional jumps and pruning unreachable basic blocks + $\phi$-inputs.
3. **Bounds-Check Elimination (BCE)**: Proves slice index invariants (`0 <= i < len(buf)`) across SSA range constraints. In Go binary parsers, placing a single early bounds hint hoists **8 separate bounds-check branches** down to **1**:

```go
package codec

// Inspect BCE output with: go build -gcflags="-d=ssa/check_bce/debug=1"
func ReadUint64BE(b []byte) uint64 {
	_ = b[7] // Early BCE proof: guarantees len(b) >= 8 in SSA dominator tree!
	// Zero bounds-check panics emitted on b[0]..b[7] below:
	return uint64(b[7]) | uint64(b[6])<<8 | uint64(b[5])<<16 | uint64(b[4])<<24 |
		uint64(b[3])<<32 | uint64(b[2])<<40 | uint64(b[1])<<48 | uint64(b[0])<<56
}
```

---

## 5. Interactive Pratt Parser, CFG-to-SSA $\phi$-Visualizer & Escape Analyzer

Type any algebraic expression into **Tab 1** to run a live **Pratt Binding-Power Parser** and inspect its SVG AST, inspect **CFG Dominance Frontiers & SSA $\phi$-Nodes** in **Tab 2**, and audit **Go Escape-Analysis & BCE verdicts** in **Tab 3**.

```html preview title="Pratt Binding-Power, CFG-to-SSA Phi-Node & Escape-Analysis Visualizer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --accent: #2563eb;
    --ok: #16a34a;
    --warn: #d97706;
    --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117;
      --panel: #161b22;
      --panel-alt: #1f2733;
      --ink: #e6edf3;
      --muted: #8b949e;
      --border: #30363d;
      --accent: #58a6ff;
      --ok: #4ade80;
      --warn: #fbbf24;
      --bad: #f87171;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117;
    --panel: #161b22;
    --panel-alt: #1f2733;
    --ink: #e6edf3;
    --muted: #8b949e;
    --border: #30363d;
    --accent: #58a6ff;
    --ok: #4ade80;
    --warn: #fbbf24;
    --bad: #f87171;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    overflow-x: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .tab {
    padding: 6px 11px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
  }
  .tab.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 10px;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    align-items: center;
    margin-bottom: 10px;
  }
  input[type="text"], select, button {
    background: var(--panel-alt);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 10px;
    font-size: 12px;
    font-weight: 600;
  }
  input[type="text"] { flex: 1; min-width: 190px; font-family: ui-monospace, monospace; }
  button { cursor: pointer; }
  button:hover { border-color: var(--accent); }
  .split {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(275px, 1fr));
    gap: 10px;
  }
  pre.ir {
    margin: 0;
    padding: 10px;
    border-radius: 6px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, monospace;
    font-size: 11.5px;
    overflow-x: auto;
    line-height: 1.5;
  }
  .note {
    padding: 9px 12px;
    border-radius: 6px;
    border-left: 3px solid var(--accent);
    background: var(--panel);
    font-size: 12px;
  }
  .pill {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    color: #fff;
  }
  .hidden { display: none; }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs">
    <button class="tab active" id="tb1" type="button">1. Live Pratt Binding-Power AST</button>
    <button class="tab" id="tb2" type="button">2. CFG &rarr; Dominance Frontier &rarr; SSA Phi</button>
    <button class="tab" id="tb3" type="button">3. Go Escape Analysis &amp; BCE Inspector</button>
  </div>

  <div id="pn1">
    <div class="bar">
      <input type="text" id="exprInput" value="a + b * c ^ d ^ e" aria-label="Expression to parse" />
      <button data-expr="a + b * c ^ d ^ e" type="button">Right-Assoc ^</button>
      <button data-expr="-x * (y + z) - w" type="button">Unary + Parens</button>
      <button data-expr="total = price * qty + tax" type="button">Assign (=)</button>
    </div>
    <div class="card">
      <svg id="astSvg" viewBox="0 0 680 215" style="width:100%;max-height:225px;display:block;"></svg>
    </div>
    <div class="note" id="prattNote"></div>
  </div>

  <div id="pn2" class="hidden">
    <div class="bar">
      <label>CFG Pattern:
        <select id="ssaSel">
          <option value="diamond">Diamond If-Else Merge (DF(BB1)=BB3, DF(BB2)=BB3)</option>
          <option value="loop">While Loop Header Induction Variable (Phi at BB1)</option>
          <option value="sccp">SCCP + Dead-Code Elimination (Constant Branch Fold)</option>
        </select>
      </label>
    </div>
    <div class="split">
      <div class="card">
        <div style="font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:6px;text-transform:uppercase;">Control-Flow Graph &amp; Dominance</div>
        <svg id="cfgSvg" viewBox="0 0 320 210" style="width:100%;max-height:210px;display:block;"></svg>
      </div>
      <div class="card">
        <div style="font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:6px;text-transform:uppercase;">Minimal SSA Lowering (&phi;-Nodes)</div>
        <pre class="ir" id="ssaIr"></pre>
      </div>
    </div>
    <div class="note" id="ssaNote"></div>
  </div>

  <div id="pn3" class="hidden">
    <div class="bar">
      <button data-esc="stack" type="button">1. Value Struct Return</button>
      <button data-esc="ptr" type="button">2. Return &amp;local</button>
      <button data-esc="iface" type="button">3. slog.Any / interface{}</button>
      <button data-esc="dyn" type="button">4. make([]byte, runtimeN)</button>
      <button data-esc="bce" type="button">5. _ = b[7] BCE Hoist</button>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
        <strong>Compiler Diagnostics (<code>go build -gcflags="-m=2"</code>):</strong>
        <span id="escBadge"></span>
      </div>
      <pre class="ir" id="escCode"></pre>
    </div>
    <div class="note" id="escNote"></div>
  </div>
</div>

<script>
(function() {
  var tabs = [document.getElementById('tb1'), document.getElementById('tb2'), document.getElementById('tb3')];
  var panes = [document.getElementById('pn1'), document.getElementById('pn2'), document.getElementById('pn3')];
  tabs.forEach(function(b, i) {
    b.addEventListener('click', function() {
      tabs.forEach(function(x, j) { x.classList.toggle('active', i === j); panes[j].classList.toggle('hidden', i !== j); });
    });
  });

  function tokenize(str) {
    var out = [], i = 0;
    while (i < str.length) {
      var ch = str[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[a-zA-Z0-9_]/.test(ch)) {
        var s = '';
        while (i < str.length && /[a-zA-Z0-9_]/.test(str[i])) s += str[i++];
        out.push({ type: 'atom', val: s });
      } else {
        out.push({ type: 'op', val: ch });
        i++;
      }
    }
    return out;
  }

  function infixBp(op) {
    if (op === '=') return [2, 1];
    if (op === '+' || op === '-') return [10, 11];
    if (op === '*' || op === '/') return [20, 21];
    if (op === '^') return [31, 30];
    return null;
  }

  function parsePratt(str) {
    var toks = tokenize(str);
    var pos = 0;
    function peek() { return toks[pos] || null; }
    function next() { return toks[pos++] || null; }
    function exprBp(minBp) {
      var t = next();
      if (!t) throw new Error('Unexpected end of input');
      var lhs;
      if (t.type === 'atom') {
        lhs = { label: t.val, children: [] };
      } else if (t.val === '(') {
        lhs = exprBp(0);
        var cl = next();
        if (!cl || cl.val !== ')') throw new Error('Expected closing )');
      } else if (t.val === '-' || t.val === '+' || t.val === '!') {
        lhs = { label: 'unary ' + t.val, bp: 'rbp:25', children: [exprBp(25)] };
      } else {
        throw new Error('Unexpected token: ' + t.val);
      }
      while (true) {
        var pk = peek();
        if (!pk || pk.type !== 'op') break;
        var bp = infixBp(pk.val);
        if (!bp || bp[0] < minBp) break;
        next();
        var rhs = exprBp(bp[1]);
        lhs = { label: pk.val, bp: bp[0] + ',' + bp[1], children: [lhs, rhs] };
      }
      return lhs;
    }
    var root = exprBp(0);
    return root;
  }

  function layoutTree(node) {
    var leafIdx = 0;
    function walk(n, depth) {
      n.depth = depth;
      if (!n.children || n.children.length === 0) {
        n.x = leafIdx++;
      } else {
        n.children.forEach(function(c) { walk(c, depth + 1); });
        var sum = 0;
        n.children.forEach(function(c) { sum += c.x; });
        n.x = sum / n.children.length;
      }
    }
    walk(node, 0);
    return Math.max(1, leafIdx);
  }

  function renderPratt() {
    var raw = document.getElementById('exprInput').value;
    var svgEl = document.getElementById('astSvg');
    var noteEl = document.getElementById('prattNote');
    try {
      var ast = parsePratt(raw);
      var leaves = layoutTree(ast);
      var maxDepth = 0;
      (function dWalk(n) { if (n.depth > maxDepth) maxDepth = n.depth; n.children.forEach(dWalk); })(ast);
      var lines = [], nodes = [];
      function mapX(lx) { return leaves === 1 ? 340 : 65 + (lx / (leaves - 1)) * 550; }
      function mapY(d) { return 28 + d * Math.min(46, 165 / Math.max(1, maxDepth)); }
      (function draw(n) {
        var cx = mapX(n.x), cy = mapY(n.depth);
        n.children.forEach(function(c) {
          lines.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + mapX(c.x) + '" y2="' + mapY(c.depth) + '" stroke="#64748b" stroke-width="1.8"/>');
          draw(c);
        });
        var isOp = n.children.length > 0;
        var fill = isOp ? '#2563eb' : '#1e293b';
        nodes.push('<rect x="' + (cx - 32) + '" y="' + (cy - 14) + '" width="64" height="28" rx="6" fill="' + fill + '" stroke="#94a3b8" stroke-width="1.2"/>' +
          '<text x="' + cx + '" y="' + (cy + (n.bp ? 0 : 4)) + '" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="700">' + n.label + '</text>' +
          (n.bp ? '<text x="' + cx + '" y="' + (cy + 10) + '" text-anchor="middle" fill="#dbeafe" font-size="8.5">(' + n.bp + ')</text>' : ''));
      })(ast);
      svgEl.innerHTML = lines.join('') + nodes.join('');
      noteEl.innerHTML = '<strong>Binding-Power Invariant:</strong> Notice how <code>*</code> (20,21) binds tighter than <code>+</code> (10,11), while <code>^</code> (31,30) sets <code>lbp &gt; rbp</code> so <code>c ^ d ^ e</code> groups right-associatively as <code>c ^ (d ^ e)</code> in a single Pratt loop!';
    } catch (err) {
      noteEl.innerHTML = '<strong style="color:var(--bad)">Syntax Error:</strong> ' + err.message + ' (A <code>tree-sitter</code> CST wraps this span in an <code>ERROR</code> node so surrounding IDE symbols stay intact).';
    }
  }

  document.getElementById('exprInput').addEventListener('input', renderPratt);
  document.querySelectorAll('[data-expr]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.getElementById('exprInput').value = btn.getAttribute('data-expr');
      renderPratt();
    });
  });

  var ssaCases = {
    diamond: {
      svg: '<rect x="105" y="10" width="110" height="36" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><text x="160" y="32" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">BB0 (Entry)</text>' +
           '<line x1="135" y1="46" x2="70" y2="85" stroke="#64748b" stroke-width="2"/><line x1="185" y1="46" x2="250" y2="85" stroke="#64748b" stroke-width="2"/>' +
           '<rect x="15" y="85" width="110" height="38" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/><text x="70" y="108" text-anchor="middle" fill="#fff" font-size="11">BB1: x_1 = 10</text>' +
           '<rect x="195" y="85" width="110" height="38" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/><text x="250" y="108" text-anchor="middle" fill="#fff" font-size="11">BB2: x_2 = 20</text>' +
           '<line x1="70" y1="123" x2="135" y2="162" stroke="#64748b" stroke-width="2"/><line x1="250" y1="123" x2="185" y2="162" stroke="#64748b" stroke-width="2"/>' +
           '<rect x="92" y="162" width="136" height="40" rx="6" fill="#2563eb" stroke="#93c5fd" stroke-width="2"/><text x="160" y="186" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">BB3: Phi Merge!</text>',
      ir: 'BB0:\n  cond_br %flag, BB1, BB2\n\nBB1:                  ; idom(BB1) = BB0\n  %x_1 = const 10\n  br BB3\n\nBB2:                  ; idom(BB2) = BB0\n  %x_2 = const 20\n  br BB3\n\nBB3:                  ; DF(BB1) = DF(BB2) = {BB3}\n  %x_3 = phi [BB1: %x_1], [BB2: %x_2]\n  %res = mul %x_3, 2\n  ret %res',
      note: '<strong>Dominance Frontier Proof:</strong> <code>BB0</code> strictly dominates <code>BB3</code>, whereas <code>BB1</code> dominates predecessor <code>BB1</code> of <code>BB3</code> without strictly dominating <code>BB3</code>. Thus <code>DF(BB1) = {BB3}</code>, placing exactly ONE minimal &phi;-node at <code>BB3</code>!'
    },
    loop: {
      svg: '<rect x="105" y="8" width="110" height="34" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/><text x="160" y="29" text-anchor="middle" fill="#fff" font-size="11">BB0: i_0 = 0</text>' +
           '<line x1="160" y1="42" x2="160" y2="70" stroke="#64748b" stroke-width="2"/>' +
           '<rect x="85" y="70" width="150" height="38" rx="6" fill="#2563eb" stroke="#93c5fd" stroke-width="2"/><text x="160" y="93" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">BB1 Header: Phi(i_0, i_1)</text>' +
           '<line x1="130" y1="108" x2="80" y2="152" stroke="#64748b" stroke-width="2"/><line x1="195" y1="108" x2="245" y2="152" stroke="#64748b" stroke-width="2"/>' +
           '<rect x="15" y="152" width="130" height="38" rx="6" fill="#1e293b" stroke="#4ade80" stroke-width="1.8"/><text x="80" y="175" text-anchor="middle" fill="#fff" font-size="11">BB2 Body: i_1=i+1</text>' +
           '<path d="M 30 152 Q 8 88 85 88" fill="none" stroke="#4ade80" stroke-width="2"/>' +
           '<rect x="190" y="152" width="110" height="38" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/><text x="245" y="175" text-anchor="middle" fill="#fff" font-size="11">BB3 Exit</text>',
      ir: 'BB0:\n  %i_0 = const 0\n  br BB1\n\nBB1:                  ; DF(BB2) = {BB1} via back-edge!\n  %i_2 = phi [BB0: %i_0], [BB2: %i_1]\n  %cmp = lt %i_2, %len_s\n  cond_br %cmp, BB2, BB3\n\nBB2:                  ; Range proved: 0 <= %i_2 < %len_s\n  %elem = slice_load_nobce %s, %i_2  ; BCE proved!\n  %i_1  = add %i_2, 1\n  br BB1',
      note: '<strong>Loop Induction &amp; BCE:</strong> Because <code>BB2</code> branches back to <code>BB1</code>, <code>BB1</code> lies in <code>DF(BB2)</code>. SSA range analysis sees <code>%i_0 = 0</code>, monotonic <code>+1</code>, and guard <code>%i_2 &lt; %len_s</code>—eliminating the slice bounds check inside <code>BB2</code>!'
    },
    sccp: {
      svg: '<rect x="95" y="14" width="130" height="38" rx="6" fill="#16a34a" stroke="#bbf7d0" stroke-width="2"/><text x="160" y="37" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">BB0: debug = false</text>' +
           '<line x1="130" y1="52" x2="75" y2="105" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4,4"/>' +
           '<line x1="190" y1="52" x2="240" y2="105" stroke="#16a34a" stroke-width="2.5"/>' +
           '<rect x="15" y="105" width="120" height="42" rx="6" fill="#450a0a" stroke="#dc2626" stroke-width="1.5"/><text x="75" y="130" text-anchor="middle" fill="#fca5a5" font-size="11">BB1 PRUNED (DCE)</text>' +
           '<rect x="180" y="105" width="125" height="42" rx="6" fill="#16a34a" stroke="#bbf7d0" stroke-width="2"/><text x="242" y="130" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">BB2 Folded: 42</text>',
      ir: '; BEFORE SCCP + DCE:\n;   %dbg = const false\n;   cond_br %dbg, BB1, BB2\n;   BB3: %v = phi [BB1: %slow], [BB2: 42]\n\n; AFTER SCCP + DCE (Single Folded Block!):\nBB0:\n  ret 42   ; BB1 eliminated, Phi collapsed to constant 42!',
      note: '<strong>SCCP Power:</strong> Sparse Conditional Constant Propagation proves the <code>BB0 -&gt; BB1</code> edge is non-executable, strips <code>BB1</code> from <code>BB3</code> &phi;-inputs, folds <code>phi(42) -&gt; 42</code>, and fuses the entire CFG into <code>ret 42</code>!'
    }
  };

  function renderSsa() {
    var c = ssaCases[document.getElementById('ssaSel').value];
    document.getElementById('cfgSvg').innerHTML = c.svg;
    document.getElementById('ssaIr').textContent = c.ir;
    document.getElementById('ssaNote').innerHTML = c.note;
  }
  document.getElementById('ssaSel').addEventListener('change', renderSsa);

  var escCases = {
    stack: {
      ok: true, badge: 'STACK ALLOCATED (0 B Heap / 0 GC)',
      code: 'func NewPoint(x, y float64) Point {\n    p := Point{X: x, Y: y} // does NOT escape!\n    return p               // copied by value in CPU registers XMM0/XMM1\n}',
      note: 'Returning small structs by value passes fields directly in registers (Go ABIInternal) with zero heap allocation or GC write barriers.'
    },
    ptr: {
      ok: false, badge: 'ESCAPES TO HEAP (16 B mallocgc)',
      code: 'func NewPointPtr(x, y float64) *Point {\n    p := Point{X: x, Y: y} // moved to heap: p (address outlives stack frame!)\n    return &p              // if not inlined into caller, forces mallocgc\n}',
      note: 'Unless the caller inlines <code>NewPointPtr</code>, returning <code>&amp;p</code> creates an upward outliving edge in the escape graph, promoting <code>p</code> to the heap.'
    },
    iface: {
      ok: false, badge: 'ESCAPES VIA INTERFACE BOXING!',
      code: 'func TracePacket(hdr PacketHeader) {\n    // BAD: boxing 48B value struct into `any` escapes to heap on hot path!\n    slog.Info("pkt", slog.Any("hdr", hdr)) // hdr escapes to heap!\n}',
      note: 'Passing a value larger than a pointer into an un-devirtualized <code>interface{}</code> / <code>any</code> allocates a heap copy on every call! Use typed <code>slog.Uint64</code> / <code>LogValuer</code> instead.'
    },
    dyn: {
      ok: false, badge: 'ESCAPES (non-constant slice size)',
      code: 'func EncodeFrame(n int) []byte {\n    buf := make([]byte, n) // make([]byte, n) escapes to heap (unknown bound n)\n    return buf\n}',
      note: 'Stack frames require compile-time bounded sizes. Use a fixed stack scratch buffer (<code>var scratch [512]byte</code>) on the fast path when <code>n &lt;= 512</code>!'
    },
    bce: {
      ok: true, badge: 'STACK + ZERO BOUNDS CHECKS!',
      code: 'func ReadU64(b []byte) uint64 {\n    _ = b[7] // SSA proves len(b) >= 8 -> 0 bounds checks on b[0]..b[7]!\n    return binary.BigEndian.Uint64(b)\n}',
      note: 'Combining stack-resident buffers with early <code>_ = b[7]</code> bounds hints compiles Go codecs to tight, branchless native loads.'
    }
  };

  function renderEsc(k) {
    var c = escCases[k];
    document.getElementById('escBadge').innerHTML = '<span class="pill" style="background:' + (c.ok ? 'var(--ok)' : 'var(--bad)') + '">' + c.badge + '</span>';
    document.getElementById('escCode').textContent = c.code;
    document.getElementById('escNote').innerHTML = c.note;
  }
  document.querySelectorAll('[data-esc]').forEach(function(btn) {
    btn.addEventListener('click', function() { renderEsc(btn.getAttribute('data-esc')); });
  });

  renderPratt();
  renderSsa();
  renderEsc('stack');
})();
</script>
</body>
</html>
```

---

## 6. WebAssembly Component Model (`WIT`, Canonical ABI & `WASI 0.2`)

### Why Core WebAssembly 1.0 Was Not Enough for Multi-Language Plugins
Core Wasm 1.0 instructions only exchange four scalar number types (`i32`, `i64`, `f32`, `f64`). Passing a `String` or HTTP request struct between a Rust host gateway and a Python/Go guest plugin required bespoke `(ptr: i32, len: i32)` ABI glue and direct host access into the guest's linear memory—coupling languages tightly and risking guest heap corruption if `free` hooks mismatched.

### WIT + Canonical ABI + Shared-Nothing Linear Memories
The **WebAssembly Component Model (`WASI 0.2`)** adds a high-level typed module layer above Core Wasm:
1. **`WIT` (Wasm Interface Types)**: Language-neutral IDL defining `record`, `variant`, `enum`, `flags`, `result<T, E>`, `list<T>`, `string`, and unforgeable capability **`resource`** handles (`wasi:http/types@0.2.0` `incoming-request`, `fields`).
2. **Shared-Nothing Isolation**: Every Component owns a **strictly private Linear Memory**. Component A *cannot* read or corrupt a raw pointer inside Component B; the **Canonical ABI** deterministically lifts/lowers values across boundaries using validated `cabi_realloc` + **`post-return`** cleanup hooks.
3. **Microsecond Sandboxing**: `Wasmtime` compiles components ahead-of-time via Cranelift (`.cwasm`) and instantiates per-request isolated instances in **$15\text{--}60\text{ }\mu\text{s}$** with **$128\text{ KiB}$** memory overhead—$2,500\times$ lighter than spinning up a container per untrusted tenant rule!

```rust
// WIT Contract (wit/policy.wit):
// package gateway:authz@0.1.0;
// world request-guard {
//     record req-ctx { tenant-id: string, path: string, body-bytes: u64 }
//     variant decision { allow, deny(string) }
//     export evaluate: func(ctx: req-ctx) -> decision;
// }

wit_bindgen::generate!({
    world: "request-guard",
    path: "wit/policy.wit",
});

struct TenantPolicyPlugin;

impl Guest for TenantPolicyPlugin {
    fn evaluate(ctx: ReqCtx) -> Decision {
        if ctx.body_bytes > 10 * 1024 * 1024 {
            return Decision::Deny("payload exceeds 10 MiB tenant cap".into());
        }
        if ctx.path.starts_with("/internal/") && ctx.tenant_id != "ops-control" {
            return Decision::Deny("forbidden internal route".into());
        }
        Decision::Allow
    }
}

export!(TenantPolicyPlugin);
```

> [!TIP]
> **Preventing Guest Linear-Memory Leaks Across Requests**: Prefer **one fresh `wasmtime::Store` + pooling-allocator instance per HTTP request** (`InstanceAllocationStrategy::Pooling`, reusing virtual memory mappings via `madvise` in $< 20\text{ }\mu\text{s}$) over reusing a single long-lived guest heap across 100,000 calls—guaranteeing deterministic $0\text{ B}$ cross-request memory retention and strict cryptographic tenant isolation.

---

## 7. Production Postmortem: `14 GB/s` Hidden Escape Regression in a Packet Classifier

### Incident Summary
After adding structured debug context (`logger.Debug("classified", "flow", flowKey)`) to a Go 1.24 L7 edge router handling $480,000\text{ req/s}$, fleet CPU jumped by $29\%$ and P99 latency climbed from $1.4\text{ ms}$ to $6.8\text{ ms}$—**even though `Debug` log level was disabled in production**!

### Root Cause
Inspecting `go build -gcflags="-m=2"` exposed a classic **interface-boxing escape**:
1. `flowKey` was a `40-byte` value struct (`srcIP`, `dstIP`, `ports`, `proto`).
2. Even though `logger.Debug(...)` returned early at runtime after checking `if !l.Enabled(LevelDebug)`, the callsite passed `flowKey` inside `args ...any`—forcing the compiler to **box a 40-byte heap copy via `runtime.convT` on every single packet** ($480,000 \times 40\text{ B} + \text{slice backing} \approx 14.2\text{ GB/s}$ of garbage) *before* entering `Debug`!

### Remediation
1. Guarded hot-path telemetry behind `if logger.Enabled(ctx, slog.LevelDebug)` and implemented zero-alloc `slog.Attr` scalar constructors (`slog.Uint64`), verified in CI via an automated `-gcflags="-m"` assertion ensuring **zero heap escapes** in `classifyPacket`.
2. Allocation rate dropped from $14.2\text{ GB/s}$ back to **$0\text{ B/op}$** (`benchmem: 0 allocs/op`), restoring $1.3\text{ ms}$ P99 latency immediately.
