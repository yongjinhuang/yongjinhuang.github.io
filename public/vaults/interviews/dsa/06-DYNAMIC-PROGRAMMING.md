# Dynamic Programming

Dynamic programming (DP) is one of the hardest topics for interviews, but it becomes manageable
once you recognize the patterns. The key insight: DP is just recursion with caching. Every DP
problem has **overlapping subproblems** and **optimal substructure**. Learn to identify the
state, write the recurrence, and choose between top-down (memoization) and bottom-up (tabulation).

---

## 1. Core Concepts

### 1.1 How to Identify a DP Problem

A problem is likely DP if:

1. It asks for the **optimum** (min, max, longest, shortest) or **count** of ways
2. You can break it into **overlapping subproblems**
3. A greedy approach does not work (local optimum != global optimum)
4. The problem has **choices** at each step (take/skip, include/exclude)

### 1.2 Top-Down (Memoization) vs Bottom-Up (Tabulation)

| Aspect               | Top-Down             | Bottom-Up                 |
| -------------------- | -------------------- | ------------------------- |
| Approach             | Recursion + cache    | Iterative, fill table     |
| Ease of writing      | More intuitive       | Requires careful ordering |
| Space optimization   | Harder               | Easier to reduce          |
| Stack overflow risk  | Yes (deep recursion) | No                        |
| Subproblems computed | Only what's needed   | All subproblems           |

**Top-down template:**

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def solve(state):
    if base_case(state):
        return base_value

    result = initial_value
    for choice in choices(state):
        result = combine(result, solve(next_state(state, choice)))
    return result
```

**Bottom-up template:**

```python
def solve(n):
    dp = [initial_value] * (n + 1)
    dp[base] = base_value

    for i in range(start, n + 1):
        for choice in choices(i):
            dp[i] = combine(dp[i], dp[previous_state(i, choice)])

    return dp[n]
```

### 1.3 State Transition Pattern

1. **Define the state**: What variables uniquely identify a subproblem?
2. **Write the recurrence**: How does the current state relate to smaller states?
3. **Identify base cases**: What are the trivial subproblems?
4. **Determine iteration order**: Ensure dependencies are computed first.

---

## 2. 1D Dynamic Programming

### 2.1 Climbing Stairs

**Problem:** You can climb 1 or 2 steps at a time. How many distinct ways to reach the top?

**State:** `dp[i]` = number of ways to reach step `i`.
**Recurrence:** `dp[i] = dp[i-1] + dp[i-2]` (you came from step i-1 or i-2).

```python
def climb_stairs(n: int) -> int:
    """
    Count distinct ways to climb n stairs.

    Time:  O(n)
    Space: O(1) -- only need last two values
    """
    if n <= 2:
        return n

    prev2, prev1 = 1, 2
    for _ in range(3, n + 1):
        prev2, prev1 = prev1, prev2 + prev1

    return prev1
```

---

### 2.2 House Robber

**Problem:** Rob houses along a street. You cannot rob two adjacent houses. Maximize the
total amount.

**State:** `dp[i]` = max amount robbing from houses `0..i`.
**Recurrence:** `dp[i] = max(dp[i-1], dp[i-2] + nums[i])` (skip house i, or rob house i).

```python
def rob(nums: list[int]) -> int:
    """
    Maximum robbery amount without adjacent houses.

    Time:  O(n)
    Space: O(1)
    """
    if not nums:
        return 0
    if len(nums) == 1:
        return nums[0]

    prev2, prev1 = 0, 0
    for num in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + num)

    return prev1
```

**House Robber II (circular):** First and last houses are adjacent. Run House Robber twice:
once excluding the first house, once excluding the last. Return the max.

```python
def rob_circular(nums: list[int]) -> int:
    """
    Time:  O(n)
    Space: O(1)
    """
    if len(nums) == 1:
        return nums[0]

    def rob_linear(houses):
        prev2, prev1 = 0, 0
        for h in houses:
            prev2, prev1 = prev1, max(prev1, prev2 + h)
        return prev1

    return max(rob_linear(nums[1:]), rob_linear(nums[:-1]))
```

---

### 2.3 Coin Change

**Problem:** Given coin denominations and a target amount, find the minimum number of coins
needed. Return -1 if impossible.

**State:** `dp[amount]` = minimum coins to make `amount`.
**Recurrence:** `dp[amount] = min(dp[amount - coin] + 1)` for each coin.

```python
def coin_change(coins: list[int], amount: int) -> int:
    """
    Minimum coins to make amount.

    Time:  O(amount * len(coins))
    Space: O(amount)
    """
    dp = [float('inf')] * (amount + 1)
    dp[0] = 0  # base case: 0 coins for amount 0

    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a and dp[a - coin] != float('inf'):
                dp[a] = min(dp[a], dp[a - coin] + 1)

    return dp[amount] if dp[amount] != float('inf') else -1
```

---

### 2.4 Longest Increasing Subsequence (LIS)

**Problem:** Find the length of the longest strictly increasing subsequence.

**Approach 1 -- O(n^2) DP:**

**State:** `dp[i]` = length of LIS ending at index `i`.

```python
def length_of_lis_dp(nums: list[int]) -> int:
    """
    Time:  O(n^2)
    Space: O(n)
    """
    n = len(nums)
    dp = [1] * n

    for i in range(1, n):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)

    return max(dp)
```

**Approach 2 -- O(n log n) with binary search:**

Maintain a list `tails` where `tails[i]` is the smallest tail element of any increasing
subsequence of length `i+1`.

```python
import bisect

def length_of_lis(nums: list[int]) -> int:
    """
    Patience sorting approach.

    Time:  O(n log n)
    Space: O(n)
    """
    tails = []

    for num in nums:
        pos = bisect.bisect_left(tails, num)
        if pos == len(tails):
            tails.append(num)
        else:
            tails[pos] = num

    return len(tails)
```

**Key insight:** `tails` is always sorted. We use binary search to find where to place each
number. This does NOT give the actual subsequence, just the length.

---

### 2.5 Word Break

```python
def word_break(s: str, word_dict: list[str]) -> bool:
    """
    Can s be segmented into dictionary words?

    Time:  O(n^2 * m) where n = len(s), m = avg word length
    Space: O(n)
    """
    words = set(word_dict)
    dp = [False] * (len(s) + 1)
    dp[0] = True  # empty string

    for i in range(1, len(s) + 1):
        for j in range(i):
            if dp[j] and s[j:i] in words:
                dp[i] = True
                break

    return dp[len(s)]
```

### 2.6 Decode Ways

```python
def num_decodings(s: str) -> int:
    """
    Count ways to decode a digit string (1-26 -> A-Z).

    Time:  O(n)
    Space: O(1)
    """
    if not s or s[0] == '0':
        return 0

    prev2, prev1 = 1, 1  # dp[0], dp[1]

    for i in range(1, len(s)):
        current = 0
        # Single digit decode
        if s[i] != '0':
            current += prev1
        # Two digit decode
        two_digit = int(s[i - 1:i + 1])
        if 10 <= two_digit <= 26:
            current += prev2

        prev2, prev1 = prev1, current

    return prev1
```

---

## 3. 2D Dynamic Programming

### 3.1 Unique Paths

**Problem:** Robot at top-left of m x n grid. Can only move right or down. Count paths to
bottom-right.

**State:** `dp[r][c]` = number of paths to reach `(r, c)`.
**Recurrence:** `dp[r][c] = dp[r-1][c] + dp[r][c-1]`.

```python
def unique_paths(m: int, n: int) -> int:
    """
    Time:  O(m * n)
    Space: O(n) -- optimized to single row
    """
    dp = [1] * n

    for _ in range(1, m):
        for c in range(1, n):
            dp[c] += dp[c - 1]

    return dp[n - 1]
```

---

### 3.2 Longest Common Subsequence (LCS)

**Problem:** Given two strings, find the length of their longest common subsequence.

**State:** `dp[i][j]` = LCS length of `text1[0..i-1]` and `text2[0..j-1]`.
**Recurrence:**

- If `text1[i-1] == text2[j-1]`: `dp[i][j] = dp[i-1][j-1] + 1`
- Else: `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`

```python
def longest_common_subsequence(text1: str, text2: str) -> int:
    """
    Time:  O(m * n)
    Space: O(min(m, n)) -- optimized with two rows
    """
    # Ensure text1 is shorter for space optimization
    if len(text1) > len(text2):
        text1, text2 = text2, text1

    m, n = len(text1), len(text2)
    prev = [0] * (m + 1)

    for j in range(1, n + 1):
        curr = [0] * (m + 1)
        for i in range(1, m + 1):
            if text1[i - 1] == text2[j - 1]:
                curr[i] = prev[i - 1] + 1
            else:
                curr[i] = max(prev[i], curr[i - 1])
        prev = curr

    return prev[m]
```

---

### 3.3 Edit Distance

**Problem:** Given two words, find the minimum number of operations (insert, delete, replace)
to transform word1 into word2.

**State:** `dp[i][j]` = edit distance between `word1[0..i-1]` and `word2[0..j-1]`.

```python
def min_distance(word1: str, word2: str) -> int:
    """
    Minimum edit distance (Levenshtein distance).

    Time:  O(m * n)
    Space: O(n) -- optimized to single row
    """
    m, n = len(word1), len(word2)

    prev = list(range(n + 1))

    for i in range(1, m + 1):
        curr = [i] + [0] * n
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                curr[j] = prev[j - 1]
            else:
                curr[j] = 1 + min(
                    prev[j],      # delete from word1
                    curr[j - 1],  # insert into word1
                    prev[j - 1]   # replace
                )
        prev = curr

    return prev[n]
```

```html preview title="Interactive 2D-to-1D Rolling-Row DP Table Visualizer (Edit Distance & 0/1 Knapsack)"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Rolling-Row DP Visualizer</title>
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 14px 16px; max-width: 940px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
  .toolbar {
    display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px;
  }
  .tabs { display: inline-flex; background: var(--panel-alt); border: 1px solid var(--border); border-radius: 7px; padding: 2px; gap: 2px; }
  .tabs button { border: none; background: transparent; padding: 4px 10px; border-radius: 5px; font-size: 12px; font-weight: 700; color: var(--muted); cursor: pointer; }
  .tabs button.active { background: var(--accent); color: #ffffff; }
  select, .btn {
    background: var(--panel-alt); color: var(--ink); border: 1px solid var(--border);
    border-radius: 6px; padding: 4px 9px; font-size: 12px; font-weight: 600; cursor: pointer;
    font-variant-numeric: tabular-nums;
  }
  select:hover, .btn:hover { border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  .scrubber { display: flex; align-items: center; gap: 6px; flex: 1 1 150px; min-width: 140px; margin-left: auto; }
  input[type="range"] { flex: 1; accent-color: var(--accent); cursor: pointer; }
  .tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; font-weight: 700; min-width: 72px; text-align: right; font-variant-numeric: tabular-nums; }
  .stage { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px; }
  svg { display: block; width: 100%; height: auto; }
  .cell-hit { cursor: pointer; }
  .bottom { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 11px; }
  .metrics { display: flex; flex-wrap: wrap; gap: 12px; font-variant-numeric: tabular-nums; }
  .mk { font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; display: block; }
  .mv { font-size: 13.5px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .th { font-size: 10.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
  .tb { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: var(--ink); }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
  .acc { color: var(--accent); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="tabs" id="modeTabs">
      <button type="button" data-mode="edit" class="active">Edit Distance 2D -> 1D</button>
      <button type="button" data-mode="knap">0/1 vs Unbounded 1D Sweep</button>
    </div>
    <select id="presetSel" aria-label="Preset"></select>
    <button type="button" class="btn" id="prevBtn">&lt; Prev</button>
    <button type="button" class="btn" id="nextBtn">Next &gt;</button>
    <button type="button" class="btn active" id="pathBtn">Alignment Path</button>
    <div class="scrubber">
      <input type="range" id="slider" min="0" max="15" value="14" aria-label="Step scrubber" />
      <span class="tag" id="sliderTag">(5, 3)</span>
    </div>
  </div>

  <div class="stage">
    <svg id="viz" viewBox="0 0 880 276" width="100%" height="auto" role="img" aria-label="Interactive DP table transitions and 1D rolling-row compression"></svg>
  </div>

  <div class="bottom">
    <div class="card"><div class="metrics" id="metrics"></div></div>
    <div class="card">
      <div class="th" id="traceHead">Recurrence &amp; Space Compression</div>
      <div class="tb" id="traceBody"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var editPresets = [
    { label: '"horse" -> "ros" (dist=3)', w1: "horse", w2: "ros" },
    { label: '"kitten" -> "sittin" (dist=2)', w1: "kitten", w2: "sittin" },
    { label: '"park" -> "spake" (dist=3)', w1: "park", w2: "spake" }
  ];

  var knapPresets = [
    { label: "0/1 Knapsack: w = 7 -> wt (Right-to-Left, single use)", dir: "backward" },
    { label: "Unbounded Knapsack: w = wt -> 7 (Left-to-Right, reuse)", dir: "forward" }
  ];
  var knapItems = [
    { wt: 2, val: 7, name: "Item 0 (wt=2, val=7)" },
    { wt: 3, val: 9, name: "Item 1 (wt=3, val=9)" },
    { wt: 5, val: 14, name: "Item 2 (wt=5, val=14)" }
  ];
  var knapCap = 7;

  var mode = "edit";
  var pIdx = 0;
  var showPath = true;
  var editModel = null;
  var editStep = 0;
  var knapSteps = [];
  var knapStep = 0;

  function buildEditModel(w1, w2) {
    var m = w1.length, n = w2.length;
    var dp = [];
    var r, c;
    for (r = 0; r <= m; r++) {
      dp.push(new Array(n + 1).fill(0));
      dp[r][0] = r;
    }
    for (c = 0; c <= n; c++) dp[0][c] = c;

    var cells = [];
    for (r = 1; r <= m; r++) {
      for (c = 1; c <= n; c++) {
        if (w1[r - 1] === w2[c - 1]) {
          dp[r][c] = dp[r - 1][c - 1];
        } else {
          dp[r][c] = 1 + Math.min(dp[r - 1][c], dp[r][c - 1], dp[r - 1][c - 1]);
        }
        cells.push([r, c]);
      }
    }

    // Backtrack optimal alignment path from (m, n) to (0, 0)
    var pathSet = {};
    var ops = [];
    var bi = m, bj = n;
    pathSet[bi + "," + bj] = true;
    while (bi > 0 || bj > 0) {
      if (bi > 0 && bj > 0 && w1[bi - 1] === w2[bj - 1] && dp[bi][bj] === dp[bi - 1][bj - 1]) {
        ops.unshift(w1[bi - 1] + "==" + w2[bj - 1]);
        bi--; bj--;
      } else if (bi > 0 && bj > 0 && dp[bi][bj] === dp[bi - 1][bj - 1] + 1) {
        ops.unshift(w1[bi - 1] + "->" + w2[bj - 1] + "(rep)");
        bi--; bj--;
      } else if (bi > 0 && dp[bi][bj] === dp[bi - 1][bj] + 1) {
        ops.unshift("del '" + w1[bi - 1] + "'");
        bi--;
      } else {
        ops.unshift("ins '" + w2[bj - 1] + "'");
        bj--;
      }
      pathSet[bi + "," + bj] = true;
    }

    return { w1: w1, w2: w2, m: m, n: n, dp: dp, cells: cells, pathSet: pathSet, ops: ops };
  }

  function buildKnapSteps(dir) {
    var dp = new Array(knapCap + 1).fill(0);
    var list = [];
    for (var idx = 0; idx < knapItems.length; idx++) {
      var item = knapItems[idx];
      var prevRow = dp.slice();
      var touched = new Array(knapCap + 1).fill(false);
      var wOrder = [];
      var w;
      if (dir === "backward") {
        for (w = knapCap; w >= item.wt; w--) wOrder.push(w);
      } else {
        for (w = item.wt; w <= knapCap; w++) wOrder.push(w);
      }
      for (var s = 0; s < wOrder.length; s++) {
        var cw = wOrder[s];
        var srcW = cw - item.wt;
        var reusedSamePass = touched[srcW];
        var skipVal = dp[cw];
        var takeVal = dp[srcW] + item.val;
        var nextVal = Math.max(skipVal, takeVal);
        var took = takeVal > skipVal;
        dp[cw] = nextVal;
        if (took) touched[cw] = true;
        list.push({
          itemIdx: idx, item: item, dir: dir, w: cw, srcW: srcW,
          prevRow: prevRow.slice(), dp: dp.slice(), touched: touched.slice(),
          skipVal: skipVal, takeVal: takeVal, took: took, reusedSamePass: reusedSamePass
        });
      }
    }
    return list;
  }

  function renderEdit() {
    var em = editModel;
    var pair = em.cells[editStep];
    var ai = pair[0], aj = pair[1];
    var rows = em.m + 1, cols = em.n + 1;
    var svg = document.getElementById("viz");

    var out = [];
    out.push('<defs>');
    out.push('<marker id="dp-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--accent)"/></marker>');
    out.push('<marker id="dp-good" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--good)"/></marker>');
    out.push('<marker id="dp-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--muted)"/></marker>');
    out.push('</defs>');

    var gridL = 48, gridT = 34;
    var cellH = Math.min(34, Math.floor(224 / rows));
    var cellW = Math.min(52, Math.floor(410 / cols));

    out.push('<text x="20" y="18" font-size="11" font-weight="800" fill="var(--muted)">2D DP TABLE (hover or click any cell i,j)</text>');

    // Column headers: "", w2[0..]
    for (var c = 0; c < cols; c++) {
      var hx = gridL + c * (cellW + 3) + cellW / 2;
      var ch = c === 0 ? '""' : em.w2[c - 1];
      out.push('<text x="' + hx + '" y="' + (gridT - 6) + '" text-anchor="middle" font-size="11.5" font-weight="800" font-family="monospace" fill="' + (c === aj ? "var(--accent)" : "var(--ink)") + '">' + ch + '</text>');
    }

    var coords = {};
    for (var r = 0; r < rows; r++) {
      var hy = gridT + r * (cellH + 3) + cellH / 2 + 4;
      var rch = r === 0 ? '""' : em.w1[r - 1];
      out.push('<text x="' + (gridL - 10) + '" y="' + hy + '" text-anchor="end" font-size="11.5" font-weight="800" font-family="monospace" fill="' + (r === ai ? "var(--accent)" : "var(--ink)") + '">' + rch + '</text>');

      for (var k = 0; k < cols; k++) {
        var cx = gridL + k * (cellW + 3);
        var cy = gridT + r * (cellH + 3);
        coords[r + "," + k] = { cx: cx + cellW / 2, cy: cy + cellH / 2, x: cx, y: cy };

        var isTarget = r === ai && k === aj;
        var isPred = (r === ai - 1 && k === aj - 1) || (r === ai - 1 && k === aj) || (r === ai && k === aj - 1);
        var onOptPath = showPath && em.pathSet[r + "," + k];
        var computed = r === 0 || k === 0 || (r < ai) || (r === ai && k <= aj) || showPath;

        var fillC = isTarget ? "var(--accent)" : (onOptPath ? "var(--good)" : (isPred ? "var(--warn)" : "var(--panel)"));
        var fillOp = isTarget ? "0.24" : (onOptPath ? "0.16" : (isPred ? "0.14" : "1"));
        var stC = isTarget ? "var(--accent)" : (onOptPath ? "var(--good)" : (isPred ? "var(--warn)" : "var(--border)"));
        var stW = isTarget ? "2.2" : (onOptPath || isPred ? "1.6" : "1");
        var hitAttr = (r >= 1 && k >= 1) ? ' class="cell-hit" data-rc="' + r + ',' + k + '"' : "";

        out.push('<g' + hitAttr + '>');
        out.push('<rect x="' + cx + '" y="' + cy + '" width="' + cellW + '" height="' + cellH + '" rx="5" fill="' + fillC + '" fill-opacity="' + fillOp + '" stroke="' + stC + '" stroke-width="' + stW + '"/>');
        out.push('<text x="' + (cx + cellW / 2) + '" y="' + (cy + cellH / 2 + 4) + '" text-anchor="middle" font-size="12" font-weight="800" font-family="monospace" fill="' + (computed ? "var(--ink)" : "var(--muted)") + '">' + (computed ? em.dp[r][k] : "·") + '</text>');
        out.push('</g>');
      }
    }

    // Draw predecessor arrows into (ai, aj)
    var tgt = coords[ai + "," + aj];
    var isMatch = em.w1[ai - 1] === em.w2[aj - 1];
    var diag = coords[(ai - 1) + "," + (aj - 1)];
    var topC = coords[(ai - 1) + "," + aj];
    var leftC = coords[ai + "," + (aj - 1)];

    if (isMatch) {
      out.push('<line x1="' + (diag.cx + 8) + '" y1="' + (diag.cy + 7) + '" x2="' + (tgt.cx - 8) + '" y2="' + (tgt.cy - 7) + '" stroke="var(--good)" stroke-width="2.2" marker-end="url(#dp-good)"/>');
    } else {
      var minPred = Math.min(em.dp[ai - 1][aj - 1], em.dp[ai - 1][aj], em.dp[ai][aj - 1]);
      var dWin = em.dp[ai - 1][aj - 1] === minPred;
      var tWin = em.dp[ai - 1][aj] === minPred;
      var lWin = em.dp[ai][aj - 1] === minPred;
      out.push('<line x1="' + (diag.cx + 8) + '" y1="' + (diag.cy + 7) + '" x2="' + (tgt.cx - 8) + '" y2="' + (tgt.cy - 7) + '" stroke="' + (dWin ? "var(--accent)" : "var(--muted)") + '" stroke-width="' + (dWin ? 2 : 1.2) + '" marker-end="' + (dWin ? "url(#dp-acc)" : "url(#dp-muted)") + '"/>');
      out.push('<line x1="' + topC.cx + '" y1="' + (topC.cy + 9) + '" x2="' + tgt.cx + '" y2="' + (tgt.cy - 9) + '" stroke="' + (tWin ? "var(--accent)" : "var(--muted)") + '" stroke-width="' + (tWin ? 2 : 1.2) + '" marker-end="' + (tWin ? "url(#dp-acc)" : "url(#dp-muted)") + '"/>');
      out.push('<line x1="' + (leftC.cx + 10) + '" y1="' + leftC.cy + '" x2="' + (tgt.cx - 10) + '" y2="' + tgt.cy + '" stroke="' + (lWin ? "var(--accent)" : "var(--muted)") + '" stroke-width="' + (lWin ? 2 : 1.2) + '" marker-end="' + (lWin ? "url(#dp-acc)" : "url(#dp-muted)") + '"/>');
    }

    // Right Panel 1: 1D Rolling-Row Memory View (prev[] and curr[])
    var rx = 492, ry = 14, rw = 374, rh = 152;
    out.push('<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="8" fill="var(--panel-alt)" stroke="var(--border)"/>');
    out.push('<text x="' + (rx + 14) + '" y="' + (ry + 20) + '" font-size="11" font-weight="800" fill="var(--ink)">ROLLING-ROW O(n) SPACE: ONLY 2 ROWS LIVE</text>');
    out.push('<text x="' + (rx + 14) + '" y="' + (ry + 35) + '" font-size="10" font-family="monospace" fill="var(--muted)">Rows 0..' + Math.max(0, ai - 2) + ' discarded! Active row i=' + ai + ' (\'' + em.w1[ai - 1] + '\')</text>');

    var rCellW = Math.min(44, Math.floor((rw - 88) / cols));
    var rStartX = rx + 72;
    out.push('<text x="' + (rx + 14) + '" y="' + (ry + 68) + '" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--muted)">prev[i-1]</text>');
    out.push('<text x="' + (rx + 14) + '" y="' + (ry + 118) + '" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--accent)">curr[i]</text>');

    for (var j = 0; j < cols; j++) {
      var sx = rStartX + j * (rCellW + 4);
      var pHot = j === aj - 1 || j === aj;
      var cHot = j === aj - 1 || j === aj;
      var cDone = j <= aj;

      out.push('<rect x="' + sx + '" y="' + (ry + 48) + '" width="' + rCellW + '" height="32" rx="5" fill="var(--panel)" stroke="' + (pHot ? "var(--warn)" : "var(--border)") + '" stroke-width="' + (pHot ? 1.8 : 1) + '"/>');
      out.push('<text x="' + (sx + rCellW / 2) + '" y="' + (ry + 68) + '" text-anchor="middle" font-size="11.5" font-weight="800" font-family="monospace" fill="var(--ink)">' + em.dp[ai - 1][j] + '</text>');

      out.push('<rect x="' + sx + '" y="' + (ry + 98) + '" width="' + rCellW + '" height="32" rx="5" fill="var(--panel)" stroke="' + (j === aj ? "var(--accent)" : (cHot ? "var(--warn)" : "var(--border)")) + '" stroke-width="' + (j === aj ? 2.2 : (cHot ? 1.8 : 1)) + '"/>');
      out.push('<text x="' + (sx + rCellW / 2) + '" y="' + (ry + 118) + '" text-anchor="middle" font-size="11.5" font-weight="800" font-family="monospace" fill="' + (cDone ? "var(--ink)" : "var(--muted)") + '">' + (cDone ? em.dp[ai][j] : "·") + '</text>');
    }
    out.push('<text x="' + (rx + 14) + '" y="' + (ry + 144) + '" font-size="10" font-family="monospace" fill="var(--muted)">curr[' + aj + '] &lt;- f(prev[' + (aj - 1) + '], prev[' + aj + '], curr[' + (aj - 1) + '])</text>');

    // Right Panel 2: Optimal Backtrack Alignment Script
    var bx = 492, by = 176, bw = 374, bh = 88;
    out.push('<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="8" fill="var(--panel-alt)" stroke="var(--border)"/>');
    out.push('<text x="' + (bx + 14) + '" y="' + (by + 20) + '" font-size="11" font-weight="800" fill="var(--good)">OPTIMAL ALIGNMENT (Edit Distance = ' + em.dp[em.m][em.n] + ')</text>');
    var scriptLine = em.ops.join("  |  ");
    out.push('<text x="' + (bx + 14) + '" y="' + (by + 46) + '" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--ink)">' + scriptLine + '</text>');
    out.push('<text x="' + (bx + 14) + '" y="' + (by + 70) + '" font-size="10" font-family="monospace" fill="var(--muted)">Note: 1D rolling row gives distance O(n); keep 2D to reconstruct edits.</text>');

    svg.innerHTML = out.join("");

    document.getElementById("slider").max = String(em.cells.length - 1);
    document.getElementById("slider").value = String(editStep);
    document.getElementById("sliderTag").textContent = "(" + ai + ", " + aj + ")";

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Active Cell</span><span class="mv acc">dp[' + ai + '][' + aj + '] = ' + em.dp[ai][aj] + '</span></div>' +
      '<div><span class="mk">Chars</span><span class="mv">\'' + em.w1[ai - 1] + '\' vs \'' + em.w2[aj - 1] + '\'</span></div>' +
      '<div><span class="mk">Branch</span><span class="mv ' + (isMatch ? 'good' : 'warn') + '">' + (isMatch ? 'MATCH (+0)' : 'MIN OP (+1)') + '</span></div>' +
      '<div><span class="mk">Edit Dist</span><span class="mv good">' + em.dp[em.m][em.n] + '</span></div>' +
      '<div><span class="mk">Space</span><span class="mv">O(n) rolling</span></div>';

    document.getElementById("traceHead").textContent = "Cell (" + ai + ", " + aj + ") Recurrence";
    document.getElementById("traceBody").textContent = isMatch
      ? "word1[" + (ai - 1) + "] == word2[" + (aj - 1) + "] ('" + em.w1[ai - 1] + "') => curr[" + aj + "] = prev[" + (aj - 1) + "] = " + em.dp[ai][aj] + " (diagonal match, 0 cost)."
      : "curr[" + aj + "] = 1 + min(del prev[" + aj + "]=" + em.dp[ai - 1][aj] + ", ins curr[" + (aj - 1) + "]=" + em.dp[ai][aj - 1] + ", rep prev[" + (aj - 1) + "]=" + em.dp[ai - 1][aj - 1] + ") = " + em.dp[ai][aj];
  }

  function renderKnap() {
    var s = knapSteps[knapStep];
    var svg = document.getElementById("viz");
    var isBack = s.dir === "backward";
    var out = [];
    out.push('<defs>');
    out.push('<marker id="kn-good" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--good)"/></marker>');
    out.push('<marker id="kn-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--warn)"/></marker>');
    out.push('</defs>');

    // Item strip at top
    out.push('<text x="22" y="22" font-size="11" font-weight="800" fill="var(--muted)">ACTIVE ITEM PASS:</text>');
    for (var idx = 0; idx < knapItems.length; idx++) {
      var it = knapItems[idx];
      var ix = 148 + idx * 195;
      var activeIt = idx === s.itemIdx;
      out.push('<rect x="' + ix + '" y="7" width="184" height="24" rx="5" fill="' + (activeIt ? "var(--accent)" : "var(--panel-alt)") + '" stroke="' + (activeIt ? "var(--accent)" : "var(--border)") + '"/>');
      out.push('<text x="' + (ix + 92) + '" y="23" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="' + (activeIt ? "#ffffff" : "var(--muted)") + '">' + it.name + '</text>');
    }

    // Sweep direction banner
    var bannerCol = isBack ? "var(--good)" : "var(--warn)";
    var bannerTxt = isBack
      ? "0/1 KNAPSACK SWEEP:  w = " + knapCap + " down to " + s.item.wt + "  (<--- RIGHT-TO-LEFT preserves untouched i-1 states on the left!)"
      : "UNBOUNDED SWEEP:  w = " + s.item.wt + " up to " + knapCap + "  (---> LEFT-TO-RIGHT reads already-updated i states = unlimited reuse!)";
    out.push('<rect x="22" y="42" width="836" height="26" rx="6" fill="var(--panel-alt)" stroke="' + bannerCol + '"/>');
    out.push('<text x="440" y="59" text-anchor="middle" font-size="11" font-weight="800" font-family="monospace" fill="' + bannerCol + '">' + bannerTxt + '</text>');

    var cellW = 84, gap = 8, startX = 122;
    out.push('<text x="22" y="108" font-size="11" font-weight="700" font-family="monospace" fill="var(--muted)">prev_row[w]</text>');
    out.push('<text x="22" y="182" font-size="11" font-weight="800" font-family="monospace" fill="var(--ink)">1D dp[w]</text>');

    for (var w = 0; w <= knapCap; w++) {
      var cx = startX + w * (cellW + gap);
      var isTarget = w === s.w;
      var isSrc = w === s.srcW;
      var wasUpdated = s.touched[w];

      // Capacity index label
      out.push('<text x="' + (cx + cellW / 2) + '" y="84" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--muted)">w=' + w + '</text>');

      // Reference prev_row[w]
      out.push('<rect x="' + cx + '" y="90" width="' + cellW + '" height="34" rx="5" fill="var(--panel-alt)" stroke="var(--border)"/>');
      out.push('<text x="' + (cx + cellW / 2) + '" y="112" text-anchor="middle" font-size="12" font-family="monospace" fill="var(--muted)">' + s.prevRow[w] + '</text>');

      // Live 1D dp[w]
      var stC = isTarget ? "var(--accent)" : (isSrc ? (s.reusedSamePass ? "var(--warn)" : "var(--good)") : (wasUpdated ? "var(--accent)" : "var(--border)"));
      var fillC = isTarget ? "var(--accent)" : (wasUpdated ? "var(--accent)" : "var(--panel)");
      var fillOp = isTarget ? "0.24" : (wasUpdated ? "0.10" : "1");
      out.push('<rect x="' + cx + '" y="158" width="' + cellW + '" height="44" rx="6" fill="' + fillC + '" fill-opacity="' + fillOp + '" stroke="' + stC + '" stroke-width="' + (isTarget || isSrc ? 2.3 : 1.2) + '"/>');
      out.push('<text x="' + (cx + cellW / 2) + '" y="185" text-anchor="middle" font-size="14" font-weight="800" font-family="monospace" fill="var(--ink)">' + s.dp[w] + '</text>');
      if (wasUpdated && !isTarget) {
        out.push('<text x="' + (cx + cellW - 6) + '" y="170" text-anchor="end" font-size="9" font-weight="800" fill="var(--accent)">new</text>');
      }
    }

    // Curved dependency arc from dp[srcW] -> dp[w]
    var sx = startX + s.srcW * (cellW + gap) + cellW / 2;
    var tx = startX + s.w * (cellW + gap) + cellW / 2;
    var arcCol = s.reusedSamePass ? "var(--warn)" : "var(--good)";
    var arcMk = s.reusedSamePass ? "url(#kn-warn)" : "url(#kn-good)";
    out.push('<path d="M ' + sx + ' 204 Q ' + ((sx + tx) / 2) + ' 258, ' + tx + ' 206" fill="none" stroke="' + arcCol + '" stroke-width="2.4" marker-end="' + arcMk + '"/>');
    var arcNote = s.reusedSamePass
      ? "REUSES THIS-PASS dp[" + s.srcW + "] + " + s.item.val + " = " + s.takeVal + " (item used >= 2x!)"
      : "Reads UNTOUCHED dp[" + s.srcW + "] (" + s.prevRow[s.srcW] + ") + " + s.item.val + " = " + s.takeVal + " (single use)";
    out.push('<text x="' + ((sx + tx) / 2) + '" y="262" text-anchor="middle" font-size="11" font-weight="800" font-family="monospace" fill="' + arcCol + '">' + arcNote + '</text>');

    svg.innerHTML = out.join("");

    document.getElementById("slider").max = String(knapSteps.length - 1);
    document.getElementById("slider").value = String(knapStep);
    document.getElementById("sliderTag").textContent = "w=" + s.w + " (" + (knapStep + 1) + "/" + knapSteps.length + ")";

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Sweep Order</span><span class="mv ' + (isBack ? 'good' : 'warn') + '">' + (isBack ? 'R -> L (0/1)' : 'L -> R (Unbounded)') + '</span></div>' +
      '<div><span class="mk">Capacity w</span><span class="mv acc">w=' + s.w + ' (reads w-' + s.item.wt + '=' + s.srcW + ')</span></div>' +
      '<div><span class="mk">max(skip, take)</span><span class="mv">max(' + s.skipVal + ', ' + s.takeVal + ') = ' + s.dp[s.w] + '</span></div>' +
      '<div><span class="mk">Best dp[7]</span><span class="mv good">' + s.dp[knapCap] + '</span></div>';

    document.getElementById("traceHead").textContent = "Why Iteration Direction Controls Item Multiplicity";
    document.getElementById("traceBody").textContent = s.reusedSamePass
      ? "At w=" + s.w + ", dp[" + s.srcW + "] was ALREADY updated earlier in Item " + s.itemIdx + "'s forward pass — reading it packs Item " + s.itemIdx + " multiple times!"
      : "At w=" + s.w + ", dp[" + s.srcW + "] still holds Item " + (s.itemIdx - 1 >= 0 ? s.itemIdx - 1 : "base") + "'s untouched value — Item " + s.itemIdx + " is used at most once.";
  }

  function syncMode() {
    var sel = document.getElementById("presetSel");
    var pathBtn = document.getElementById("pathBtn");
    if (mode === "edit") {
      sel.innerHTML = editPresets.map(function(p, idx) {
        return '<option value="' + idx + '">' + p.label + '</option>';
      }).join("");
      pathBtn.style.display = "";
      pIdx = 0;
      loadEdit();
    } else {
      sel.innerHTML = knapPresets.map(function(p, idx) {
        return '<option value="' + idx + '">' + p.label + '</option>';
      }).join("");
      pathBtn.style.display = "none";
      pIdx = 0;
      loadKnap();
    }
  }

  function loadEdit() {
    var p = editPresets[pIdx];
    editModel = buildEditModel(p.w1, p.w2);
    editStep = editModel.cells.length - 1;
    renderEdit();
  }

  function loadKnap() {
    var p = knapPresets[pIdx];
    knapSteps = buildKnapSteps(p.dir);
    knapStep = p.dir === "forward" ? 2 : 3; // highlight w=4 where forward reuses w=2 vs backward reads untouched w=2
    renderKnap();
  }

  document.getElementById("modeTabs").addEventListener("click", function(e) {
    var btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    mode = btn.getAttribute("data-mode");
    var btns = this.querySelectorAll("button[data-mode]");
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove("active");
    btn.classList.add("active");
    syncMode();
  });

  document.getElementById("presetSel").addEventListener("change", function() {
    pIdx = Number(this.value);
    if (mode === "edit") loadEdit();
    else loadKnap();
  });

  document.getElementById("prevBtn").addEventListener("click", function() {
    if (mode === "edit" && editStep > 0) { editStep--; renderEdit(); }
    else if (mode === "knap" && knapStep > 0) { knapStep--; renderKnap(); }
  });

  document.getElementById("nextBtn").addEventListener("click", function() {
    if (mode === "edit" && editStep < editModel.cells.length - 1) { editStep++; renderEdit(); }
    else if (mode === "knap" && knapStep < knapSteps.length - 1) { knapStep++; renderKnap(); }
  });

  document.getElementById("pathBtn").addEventListener("click", function() {
    showPath = !showPath;
    this.classList.toggle("active", showPath);
    if (mode === "edit") renderEdit();
  });

  document.getElementById("slider").addEventListener("input", function() {
    if (mode === "edit") { editStep = Number(this.value); renderEdit(); }
    else { knapStep = Number(this.value); renderKnap(); }
  });

  function selectCellFromEvent(e) {
    if (mode !== "edit") return;
    var g = e.target.closest("g[data-rc]");
    if (!g) return;
    var parts = g.getAttribute("data-rc").split(",");
    var r = Number(parts[0]), c = Number(parts[1]);
    var idx = (r - 1) * editModel.n + (c - 1);
    if (idx >= 0 && idx < editModel.cells.length && idx !== editStep) {
      editStep = idx;
      renderEdit();
    }
  }
  document.getElementById("viz").addEventListener("click", selectCellFromEvent);
  document.getElementById("viz").addEventListener("mouseover", selectCellFromEvent);

  syncMode();
})();
</script>
</body>
</html>
```

---

### 3.4 0/1 Knapsack

**Problem:** Given items with weights and values, and a capacity W, maximize value without
exceeding capacity. Each item can be used at most once.

**State:** `dp[i][w]` = max value using items `0..i-1` with capacity `w`.
**Recurrence:** `dp[i][w] = max(dp[i-1][w], dp[i-1][w-weight[i]] + value[i])`.

```python
def knapsack_01(weights: list[int], values: list[int], capacity: int) -> int:
    """
    0/1 Knapsack -- each item used at most once.

    Time:  O(n * W) where n = items, W = capacity
    Space: O(W) -- optimized to 1D
    """
    dp = [0] * (capacity + 1)

    for i in range(len(weights)):
        # Iterate backward to avoid using same item twice
        for w in range(capacity, weights[i] - 1, -1):
            dp[w] = max(dp[w], dp[w - weights[i]] + values[i])

    return dp[capacity]
```

**Key insight:** Iterating backward ensures each item is only used once. For unbounded
knapsack (unlimited items), iterate forward.

---

## 4. Interval DP

### 4.1 Burst Balloons

**Problem:** Given balloons with numbers, burst them to maximize coins. Bursting balloon `i`
earns `nums[left] * nums[i] * nums[right]` where left and right are adjacent remaining
balloons.

**State:** `dp[i][j]` = max coins from bursting all balloons in range `(i, j)` exclusive.

```python
def max_coins(nums: list[int]) -> int:
    """
    Maximum coins from bursting balloons.

    Time:  O(n^3)
    Space: O(n^2)
    """
    # Add boundary balloons with value 1
    balloons = [1] + nums + [1]
    n = len(balloons)
    dp = [[0] * n for _ in range(n)]

    # Iterate over increasing interval lengths
    for length in range(2, n):
        for left in range(0, n - length):
            right = left + length
            for k in range(left + 1, right):
                # k is the LAST balloon to burst in (left, right)
                coins = (
                    balloons[left] * balloons[k] * balloons[right]
                    + dp[left][k] + dp[k][right]
                )
                dp[left][right] = max(dp[left][right], coins)

    return dp[0][n - 1]
```

**Key insight:** Think of `k` as the **last** balloon to burst in the interval, not the
first. This makes the subproblems independent.

### 4.2 Matrix Chain Multiplication

```python
def matrix_chain_order(dimensions: list[int]) -> int:
    """
    Minimum multiplications for matrix chain A1 * A2 * ... * An.
    dimensions[i-1] x dimensions[i] defines matrix Ai.

    Time:  O(n^3)
    Space: O(n^2)
    """
    n = len(dimensions) - 1
    dp = [[0] * n for _ in range(n)]

    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            dp[i][j] = float('inf')
            for k in range(i, j):
                cost = (
                    dp[i][k] + dp[k + 1][j]
                    + dimensions[i] * dimensions[k + 1] * dimensions[j + 1]
                )
                dp[i][j] = min(dp[i][j], cost)

    return dp[0][n - 1]
```

---

## 5. Common Interview Questions

| #   | Problem                        | Difficulty | Category | State Definition                        |
| --- | ------------------------------ | ---------- | -------- | --------------------------------------- |
| 1   | Climbing Stairs                | Easy       | 1D       | `dp[i]` = ways to reach step i          |
| 2   | House Robber                   | Medium     | 1D       | `dp[i]` = max rob from 0..i             |
| 3   | Coin Change                    | Medium     | 1D       | `dp[a]` = min coins for amount a        |
| 4   | Longest Increasing Subsequence | Medium     | 1D       | `dp[i]` = LIS ending at i               |
| 5   | Word Break                     | Medium     | 1D       | `dp[i]` = can segment s[0..i-1]         |
| 6   | Unique Paths                   | Medium     | 2D       | `dp[r][c]` = paths to (r,c)             |
| 7   | Longest Common Subsequence     | Medium     | 2D       | `dp[i][j]` = LCS of prefixes            |
| 8   | Edit Distance                  | Medium     | 2D       | `dp[i][j]` = min ops for prefixes       |
| 9   | 0/1 Knapsack                   | Medium     | 2D       | `dp[i][w]` = max value with capacity w  |
| 10  | House Robber II                | Medium     | 1D       | Circular: run twice excluding endpoints |
| 11  | Decode Ways                    | Medium     | 1D       | `dp[i]` = decodings of s[0..i-1]        |
| 12  | Burst Balloons                 | Hard       | Interval | `dp[l][r]` = max coins in (l,r)         |

---

## 6. Gotchas

### 6.1 Identifying DP vs Greedy

- DP: "minimum number of coins to make amount" (coin change) -- greedy fails for [1,3,4] target=6
- Greedy: "minimum number of intervals to remove for no overlap" -- greedy works
- **Test:** If the locally optimal choice doesn't guarantee globally optimal, use DP.

### 6.2 State Definition Mistakes

- Missing a dimension: if the answer depends on index AND remaining capacity, you need 2D.
- Overcounting: ensure states are unique and non-overlapping.
- Wrong base case: double-check what `dp[0]` represents.

### 6.3 Iteration Order

- Bottom-up: ensure all dependencies are computed before the current cell.
- 0/1 knapsack: iterate **backward** over capacity to prevent using an item twice.
- Unbounded knapsack: iterate **forward** over capacity.
- 2D: typically left-to-right, top-to-bottom.

### 6.4 Space Optimization

- Most 2D DP only depends on the previous row: reduce to O(n) with two rows.
- Some 1D DP only depends on the last 2 values: reduce to O(1).
- Beware: space optimization makes backtracking (recovering the actual solution) harder.

### 6.5 Python-Specific

- `@lru_cache(maxsize=None)` for memoization. Remember to call `.cache_clear()` if needed.
- `float('inf')` for initialization (not `sys.maxsize` -- avoids overflow in comparisons).
- For large DP tables, consider using `array` module or numpy for memory efficiency.
- Python recursion limit: `sys.setrecursionlimit(10000)` for deep top-down DP.

---

## 7. Quick Reference

| Pattern         | When to Use               | State                  | Recurrence Shape              | Space              |
| --------------- | ------------------------- | ---------------------- | ----------------------------- | ------------------ |
| Fibonacci-style | Sequential decisions      | `dp[i]`                | `dp[i] = f(dp[i-1], dp[i-2])` | O(1)               |
| Coin change     | Unbounded choices         | `dp[amount]`           | `dp[a] = min(dp[a-coin]+1)`   | O(amount)          |
| 0/1 Knapsack    | Take/skip with constraint | `dp[i][w]`             | `max(skip, take)`             | O(n\*W) or O(W)    |
| LCS             | Two sequences             | `dp[i][j]`             | Match or skip                 | O(m\*n) or O(n)    |
| Edit distance   | String transformation     | `dp[i][j]`             | `min(ins, del, rep)`          | O(m\*n) or O(n)    |
| LIS             | Longest subsequence       | `dp[i]` or tails array | `max(dp[j]+1)` or bisect      | O(n^2) or O(nlogn) |
| Grid paths      | 2D grid traversal         | `dp[r][c]`             | `dp[r-1][c] + dp[r][c-1]`     | O(m\*n) or O(n)    |
| Interval DP     | Ranges, merge cost        | `dp[l][r]`             | `dp[l][k] + dp[k][r] + cost`  | O(n^2)             |
| Bitmask DP      | Subsets, permutations     | `dp[mask]`             | `dp[mask \| (1<<i)]`          | O(2^n)             |
