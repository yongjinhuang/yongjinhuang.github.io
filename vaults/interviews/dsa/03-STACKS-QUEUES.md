# Stacks & Queues

Stacks and queues are fundamental data structures that appear in a wide range of interview
problems. The key advanced pattern here is the **monotonic stack** -- a stack that maintains
elements in sorted order. For queues, the primary interview pattern is **BFS** and using a
deque for sliding window problems.

---

## 1. Core Concepts

### 1.1 Stack (LIFO)

Last-In, First-Out. In Python, use a regular `list` with `append()` and `pop()`.

```python
stack = []
stack.append(1)   # push
stack.append(2)
top = stack[-1]   # peek: 2
val = stack.pop() # pop: 2
```

**When to use a stack:**

- Matching parentheses/brackets
- Nearest smaller/larger element (monotonic stack)
- Expression evaluation (postfix, infix)
- DFS (explicit stack instead of recursion)
- Undo operations

### 1.2 Queue (FIFO)

First-In, First-Out. In Python, use `collections.deque` for O(1) operations on both ends.

```python
from collections import deque

queue = deque()
queue.append(1)     # enqueue (right)
queue.append(2)
val = queue.popleft()  # dequeue (left): 1
```

**Never use `list` as a queue.** `list.pop(0)` is O(n) because it shifts all elements.

**When to use a queue:**

- BFS (level-order traversal)
- Sliding window maximum (deque)
- Task scheduling (round-robin)
- Stream processing

### 1.3 Monotonic Stack

A stack where elements are maintained in monotonically increasing or decreasing order.
When you push a new element, you pop all elements that violate the monotonic property.

**Monotonic decreasing stack** (most common): elements decrease from bottom to top.
Used to find the **next greater element**.

```python
def next_greater_template(nums):
    """Template: find next greater element for each position."""
    n = len(nums)
    result = [-1] * n
    stack = []  # stores indices

    for i in range(n):
        # Pop elements smaller than current (they found their next greater)
        while stack and nums[stack[-1]] < nums[i]:
            idx = stack.pop()
            result[idx] = nums[i]
        stack.append(i)

    return result
```

---

## 2. Classic Problems

### 2.1 Valid Parentheses

**Problem:** Given a string containing `()[]{}`, determine if the input is valid.

**Approach:** Push opening brackets onto the stack. For each closing bracket, check that
the stack is not empty and the top matches.

```python
def is_valid(s: str) -> bool:
    """
    Check if parentheses string is valid.

    Time:  O(n)
    Space: O(n) -- stack can hold up to n/2 opening brackets
    """
    matching = {')': '(', ']': '[', '}': '{'}
    stack = []

    for char in s:
        if char in matching:
            # Closing bracket
            if not stack or stack[-1] != matching[char]:
                return False
            stack.pop()
        else:
            # Opening bracket
            stack.append(char)

    return len(stack) == 0
```

---

### 2.2 Min Stack

**Problem:** Design a stack that supports push, pop, top, and retrieving the minimum element,
all in O(1) time.

**Approach:** Maintain a parallel stack that tracks the minimum at each level. When you push,
also push `min(val, current_min)` onto the min stack.

```python
class MinStack:
    """
    Stack with O(1) minimum retrieval.

    All operations: O(1) time
    Space: O(n)
    """

    def __init__(self):
        self.stack = []
        self.min_stack = []

    def push(self, val: int) -> None:
        self.stack.append(val)
        current_min = min(val, self.min_stack[-1] if self.min_stack else val)
        self.min_stack.append(current_min)

    def pop(self) -> None:
        self.stack.pop()
        self.min_stack.pop()

    def top(self) -> int:
        return self.stack[-1]

    def get_min(self) -> int:
        return self.min_stack[-1]
```

**Space optimization:** Instead of storing the min at every level, you can store only when
the min changes. But the standard approach above is cleaner and preferred in interviews.

---

### 2.3 Daily Temperatures

**Problem:** Given daily temperatures, for each day find how many days you have to wait for
a warmer temperature. If no warmer day exists, put 0.

**Approach:** Monotonic decreasing stack. Iterate through temperatures; for each one, pop all
stack entries with lower temperatures (they found their answer).

```python
def daily_temperatures(temperatures: list[int]) -> list[int]:
    """
    Days until warmer temperature for each day.

    Time:  O(n) -- each index pushed and popped at most once
    Space: O(n) -- stack
    """
    n = len(temperatures)
    result = [0] * n
    stack = []  # stores indices of days waiting for a warmer day

    for i in range(n):
        while stack and temperatures[stack[-1]] < temperatures[i]:
            prev_day = stack.pop()
            result[prev_day] = i - prev_day
        stack.append(i)

    return result
```

---

### 2.4 Next Greater Element

**Problem:** For each element in `nums1` (a subset of `nums2`), find the next greater element
in `nums2`.

```python
def next_greater_element(
    nums1: list[int], nums2: list[int]
) -> list[int]:
    """
    Find next greater element for elements of nums1 in nums2.

    Time:  O(n + m) where n = len(nums1), m = len(nums2)
    Space: O(m)
    """
    # Build next-greater map for all elements in nums2
    next_greater = {}
    stack = []

    for num in nums2:
        while stack and stack[-1] < num:
            next_greater[stack.pop()] = num
        stack.append(num)

    return [next_greater.get(num, -1) for num in nums1]
```

---

### 2.5 Largest Rectangle in Histogram

**Problem:** Given an array of bar heights, find the area of the largest rectangle that can
be formed in the histogram.

**Approach:** For each bar, find how far it can extend to the left and right (bounded by
shorter bars). Use a monotonic increasing stack: when a bar is shorter than the stack top,
the popped bar's right boundary is the current index and left boundary is the new stack top.

```python
def largest_rectangle_area(heights: list[int]) -> int:
    """
    Largest rectangle in histogram.

    Time:  O(n) -- each bar pushed and popped at most once
    Space: O(n)
    """
    stack = []  # stores indices; heights in stack are monotonically increasing
    max_area = 0

    for i, h in enumerate(heights):
        start = i
        while stack and stack[-1][1] > h:
            idx, height = stack.pop()
            max_area = max(max_area, height * (i - idx))
            start = idx  # current bar can extend back to popped bar's position
        stack.append((start, h))

    # Process remaining bars (they extend to the end)
    for idx, height in stack:
        max_area = max(max_area, height * (len(heights) - idx))

    return max_area
```

**Alternative approach (with sentinel):**

```python
def largest_rectangle_area_sentinel(heights: list[int]) -> int:
    """
    Using sentinel values to avoid post-loop processing.

    Time:  O(n)
    Space: O(n)
    """
    heights = [0] + heights + [0]  # add sentinels
    stack = [0]  # stack of indices
    max_area = 0

    for i in range(1, len(heights)):
        while heights[i] < heights[stack[-1]]:
            h = heights[stack.pop()]
            w = i - stack[-1] - 1
            max_area = max(max_area, h * w)
        stack.append(i)

    return max_area
```

```html preview title="Monotonic Stack & Deque Simulator: Histogram Rectangles & Sliding Window Max"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Monotonic Stack and Deque Simulator</title>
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
  select, .ctrl-btn {
    background: var(--panel-alt); color: var(--ink); border: 1px solid var(--border);
    border-radius: 6px; padding: 4px 9px; font-size: 12px; font-weight: 600; cursor: pointer;
    font-variant-numeric: tabular-nums;
  }
  select:hover, .ctrl-btn:hover { border-color: var(--accent); }
  .scrubber { display: flex; align-items: center; gap: 6px; flex: 1 1 150px; min-width: 140px; margin-left: auto; }
  input[type="range"] { flex: 1; accent-color: var(--accent); cursor: pointer; }
  .step-tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; font-weight: 700; min-width: 64px; text-align: right; font-variant-numeric: tabular-nums; }
  .stage { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px; }
  svg { display: block; width: 100%; height: auto; }
  .bottom { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 11px; }
  .metrics { display: flex; flex-wrap: wrap; gap: 12px; font-variant-numeric: tabular-nums; }
  .mk { font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; display: block; }
  .mv { font-size: 13.5px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .trace-h { font-size: 10.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
  .trace-b { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: var(--ink); }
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
      <button type="button" data-mode="hist" class="active">Histogram Stack (LC #84)</button>
      <button type="button" data-mode="deque">Sliding Window Deque (LC #239)</button>
    </div>
    <select id="presetSel" aria-label="Preset input"></select>
    <button type="button" class="ctrl-btn" id="prevBtn">&lt; Prev</button>
    <button type="button" class="ctrl-btn" id="nextBtn">Next &gt;</button>
    <div class="scrubber">
      <input type="range" id="stepRange" min="0" max="1" value="0" aria-label="Step scrubber" />
      <span class="step-tag" id="stepLabel">0 / 0</span>
    </div>
  </div>

  <div class="stage">
    <svg id="viz" viewBox="0 0 880 264" width="100%" height="auto" role="img" aria-label="Monotonic stack and deque step-by-step simulator"></svg>
  </div>

  <div class="bottom">
    <div class="card"><div class="metrics" id="metrics"></div></div>
    <div class="card">
      <div class="trace-h" id="traceTitle">Invariant Step Trace</div>
      <div class="trace-b" id="traceBody"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var histPresets = [
    { label: "[2, 1, 5, 6, 2, 3] (max=10)", arr: [2, 1, 5, 6, 2, 3], openStep: 6 },
    { label: "[6, 2, 5, 4, 5, 1, 6] (max=12)", arr: [6, 2, 5, 4, 5, 1, 6], openStep: 8 },
    { label: "[2, 4, 6, 8, 2] (max=12)", arr: [2, 4, 6, 8, 2], openStep: 5 }
  ];
  var dequePresets = [
    { label: "[1,3,-1,-3,5,3,6,7], k=3", arr: [1, 3, -1, -3, 5, 3, 6, 7], k: 3, openStep: 4 },
    { label: "[9,7,2,4,6,1,8], k=3", arr: [9, 7, 2, 4, 6, 1, 8], k: 3, openStep: 4 },
    { label: "[4,2,12,3,8,5,9], k=4", arr: [4, 2, 12, 3, 8, 5, 9], k: 4, openStep: 4 }
  ];

  var mode = "hist";
  var presetIdx = 0;
  var steps = [];
  var cur = 0;

  function buildHistSteps(arr) {
    var list = [];
    var stack = [-1];
    var maxArea = 0;
    var bestRect = null;
    var ext = arr.concat([0]); // right sentinel 0 at index n

    for (var i = 0; i < ext.length; i++) {
      var curH = ext[i];
      while (stack[stack.length - 1] !== -1 && arr[stack[stack.length - 1]] > curH) {
        var popIdx = stack.pop();
        var h = arr[popIdx];
        var leftBound = stack[stack.length - 1];
        var rightBound = i;
        var w = rightBound - leftBound - 1;
        var area = h * w;
        if (area > maxArea) {
          maxArea = area;
          bestRect = { l: leftBound + 1, r: rightBound - 1, h: h, area: area };
        }
        list.push({
          kind: "pop", i: i, curH: curH, stack: stack.slice(),
          popped: { idx: popIdx, h: h },
          rect: { left: leftBound, right: rightBound, w: w, h: h, area: area },
          maxArea: maxArea, bestRect: bestRect ? Object.assign({}, bestRect) : null,
          msg: "h[" + i + "]=" + curH + " < top h[" + popIdx + "]=" + h + " => POP idx " + popIdx + ": area = " + h + " * (" + rightBound + " - (" + leftBound + ") - 1) = " + h + " * " + w + " = " + area
        });
      }
      if (i < arr.length) {
        stack.push(i);
        list.push({
          kind: "push", i: i, curH: curH, stack: stack.slice(),
          popped: null, rect: null, maxArea: maxArea,
          bestRect: bestRect ? Object.assign({}, bestRect) : null,
          msg: "i=" + i + " (h=" + curH + ") >= stack top => PUSH idx " + i + "; stack remains monotonic non-decreasing."
        });
      }
    }
    return list;
  }

  function buildDequeSteps(arr, k) {
    var list = [];
    var dq = [];
    var res = [];
    for (var i = 0; i < arr.length; i++) {
      var expired = [];
      while (dq.length > 0 && dq[0] <= i - k) {
        expired.push(dq.shift());
      }
      var dominated = [];
      while (dq.length > 0 && arr[dq[dq.length - 1]] <= arr[i]) {
        dominated.push(dq.pop());
      }
      dq.push(i);
      if (i >= k - 1) {
        res.push(arr[dq[0]]);
      }
      var parts = [];
      if (expired.length) parts.push("popleft expired idx " + expired.join(","));
      if (dominated.length) parts.push("pop back dominated [" + dominated.map(function(d){return d + ":" + arr[d];}).join(", ") + "] <= " + arr[i]);
      parts.push("append " + i + ":" + arr[i]);
      if (i >= k - 1) parts.push("window [" + (i - k + 1) + ".." + i + "] max = nums[dq[0]] = " + arr[dq[0]]);
      else parts.push("warming window (" + (i + 1) + "/" + k + ")");

      list.push({
        i: i, k: k, dq: dq.slice(), expired: expired, dominated: dominated,
        res: res.slice(), winStart: Math.max(0, i - k + 1), formed: i >= k - 1,
        msg: parts.join(" | ")
      });
    }
    return list;
  }

  function renderHist(arr, s) {
    var svg = document.getElementById("viz");
    var n = arr.length;
    var maxH = Math.max(6, Math.max.apply(null, arr));
    var plotL = 56, plotR = 565, plotT = 28, plotB = 216;
    var plotW = plotR - plotL, plotH = plotB - plotT;
    var totalCols = n + 2; // col 0 is sentinel -1, cols 1..n are 0..n-1, col n+1 is sentinel n
    var stepX = plotW / totalCols;
    var barW = Math.min(46, stepX * 0.76);
    var padX = (stepX - barW) / 2;

    function xCol(idx) { return plotL + (idx + 1) * stepX; }
    function yVal(v) { return plotB - (v / (maxH + 0.8)) * plotH; }

    var out = [];
    for (var g = 0; g <= maxH; g += (maxH > 7 ? 2 : 1)) {
      var gy = yVal(g);
      out.push('<line x1="' + plotL + '" y1="' + gy + '" x2="' + plotR + '" y2="' + gy + '" stroke="var(--border)" stroke-width="' + (g === 0 ? 1.5 : 0.7) + '" stroke-dasharray="' + (g === 0 ? "" : "3 3") + '"/>');
      out.push('<text x="' + (plotL - 7) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10" font-family="monospace" fill="var(--muted)">' + g + '</text>');
    }

    // Best rectangle dashed outline
    if (s.bestRect) {
      var bx1 = xCol(s.bestRect.l) + padX;
      var bx2 = xCol(s.bestRect.r) + padX + barW;
      var by1 = yVal(s.bestRect.h);
      out.push('<rect x="' + bx1 + '" y="' + by1 + '" width="' + (bx2 - bx1) + '" height="' + (plotB - by1) + '" fill="none" stroke="var(--good)" stroke-width="1.6" stroke-dasharray="5 3"/>');
    }

    // Bars including sentinels -1 and n
    for (var idx = -1; idx <= n; idx++) {
      var cx = xCol(idx) + padX;
      var isSent = idx === -1 || idx === n;
      var h = isSent ? 0 : arr[idx];
      var inStack = s.stack.indexOf(idx) !== -1;
      var isScan = s.i === idx;
      var isPopped = s.popped && s.popped.idx === idx;

      if (!isSent && h > 0) {
        var by = yVal(h);
        var fillC = isPopped ? "var(--warn)" : (inStack ? "var(--accent)" : "var(--muted)");
        var fillOp = isPopped ? "0.48" : (inStack ? "0.32" : "0.2");
        var stC = isScan ? "var(--bad)" : (isPopped ? "var(--warn)" : (inStack ? "var(--accent)" : "var(--border)"));
        out.push('<rect x="' + cx + '" y="' + by + '" width="' + barW + '" height="' + (plotB - by) + '" rx="3" fill="' + fillC + '" fill-opacity="' + fillOp + '" stroke="' + stC + '" stroke-width="' + (isScan || isPopped || inStack ? 2 : 1.1) + '"/>');
        out.push('<text x="' + (cx + barW / 2) + '" y="' + (by - 5) + '" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--ink)">' + h + '</text>');
      } else {
        out.push('<rect x="' + cx + '" y="' + (plotB - 8) + '" width="' + barW + '" height="8" rx="2" fill="var(--panel-alt)" stroke="var(--muted)" stroke-dasharray="2 2"/>');
        out.push('<text x="' + (cx + barW / 2) + '" y="' + (plotB - 12) + '" text-anchor="middle" font-size="9.5" font-family="monospace" fill="var(--muted)">0</text>');
      }
      out.push('<text x="' + (cx + barW / 2) + '" y="' + (plotB + 15) + '" text-anchor="middle" font-size="10" font-family="monospace" fill="' + (isScan ? "var(--accent)" : "var(--muted)") + '">' + (idx === n ? "n(" + n + ")" : idx) + '</text>');
      if (isScan) {
        out.push('<text x="' + (cx + barW / 2) + '" y="' + (plotB + 29) + '" text-anchor="middle" font-size="10" font-weight="800" font-family="monospace" fill="var(--accent)">i=' + idx + '</text>');
      }
    }

    // Active popped area overlay: spans [left+1 .. right-1]
    if (s.rect) {
      var rx1 = xCol(s.rect.left + 1) + padX;
      var rx2 = xCol(s.rect.right - 1) + padX + barW;
      var ry = yVal(s.rect.h);
      out.push('<rect x="' + rx1 + '" y="' + ry + '" width="' + (rx2 - rx1) + '" height="' + (plotB - ry) + '" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" stroke-width="2.2"/>');
      out.push('<rect x="' + ((rx1 + rx2) / 2 - 64) + '" y="' + Math.max(8, ry + (plotB - ry) / 2 - 11) + '" width="128" height="22" rx="5" fill="var(--panel)" stroke="var(--accent)" stroke-width="1.5"/>');
      out.push('<text x="' + ((rx1 + rx2) / 2) + '" y="' + (Math.max(8, ry + (plotB - ry) / 2 - 11) + 15) + '" text-anchor="middle" font-size="11" font-weight="800" font-family="monospace" fill="var(--accent)">' + s.rect.h + ' * ' + s.rect.w + ' = ' + s.rect.area + '</text>');

      // Left & right boundary ticks
      var lxBound = xCol(s.rect.left) + padX + barW / 2;
      var rxBound = xCol(s.rect.right) + padX + barW / 2;
      out.push('<line x1="' + lxBound + '" y1="246" x2="' + rxBound + '" y2="246" stroke="var(--warn)" stroke-width="1.6"/>');
      out.push('<text x="' + ((lxBound + rxBound) / 2) + '" y="258" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="var(--warn)">left=' + s.rect.left + ', right=' + s.rect.right + ' => w = ' + s.rect.right + ' - (' + s.rect.left + ') - 1 = ' + s.rect.w + '</text>');
    } else {
      out.push('<text x="305" y="18" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="var(--muted)">Scan i=' + s.i + ': stack holds strictly increasing bar heights</text>');
    }

    // Right panel: Monotonic Increasing Stack
    out.push('<rect x="592" y="12" width="274" height="240" rx="8" fill="var(--panel-alt)" stroke="var(--border)"/>');
    out.push('<text x="729" y="30" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink)">MONOTONIC INCREASING STACK</text>');
    out.push('<text x="729" y="44" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--muted)">bottom (-1 sentinel) -> top</text>');

    var st = s.stack;
    var slotH = 24, slotGap = 4;
    var baseY = 218;
    for (var k = 0; k < st.length; k++) {
      var sIdx = st[k];
      var sVal = sIdx === -1 ? "0 (sentinel)" : String(arr[sIdx]);
      var sy = baseY - k * (slotH + slotGap);
      var isTop = k === st.length - 1;
      out.push('<rect x="614" y="' + sy + '" width="230" height="' + slotH + '" rx="5" fill="var(--panel)" stroke="' + (isTop ? "var(--accent)" : "var(--border)") + '" stroke-width="' + (isTop ? 1.8 : 1) + '"/>');
      out.push('<text x="626" y="' + (sy + 16) + '" font-size="11" font-weight="700" font-family="monospace" fill="var(--ink)">idx=' + sIdx + '</text>');
      out.push('<text x="834" y="' + (sy + 16) + '" text-anchor="end" font-size="11" font-family="monospace" fill="' + (isTop ? "var(--accent)" : "var(--muted)") + '">h=' + sVal + '</text>');
    }

    if (s.popped) {
      var py = Math.max(54, baseY - st.length * (slotH + slotGap) - 8);
      out.push('<rect x="614" y="' + py + '" width="230" height="26" rx="5" fill="var(--panel)" stroke="var(--warn)" stroke-width="2" stroke-dasharray="4 2"/>');
      out.push('<text x="729" y="' + (py + 17) + '" text-anchor="middle" font-size="11" font-weight="800" font-family="monospace" fill="var(--warn)">POPPED idx=' + s.popped.idx + ' (h=' + s.popped.h + ')</text>');
    }

    svg.innerHTML = out.join("");

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Scan Index i</span><span class="mv">' + (s.i === arr.length ? "n=" + s.i + " (sentinel 0)" : "i=" + s.i + " (h=" + s.curH + ")") + '</span></div>' +
      '<div><span class="mk">Action</span><span class="mv ' + (s.kind === "pop" ? "warn" : "acc") + '">' + s.kind.toUpperCase() + '</span></div>' +
      '<div><span class="mk">Candidate Area</span><span class="mv acc">' + (s.rect ? s.rect.area : "--") + '</span></div>' +
      '<div><span class="mk">Max Area</span><span class="mv good">' + s.maxArea + '</span></div>' +
      '<div><span class="mk">Amortized</span><span class="mv">O(n) time</span></div>';
    document.getElementById("traceBody").textContent = s.msg;
  }

  function renderDeque(arr, s) {
    var svg = document.getElementById("viz");
    var n = arr.length;
    var out = [];

    // 1. Input array + active window [winStart .. i]
    out.push('<text x="20" y="22" font-size="11" font-weight="700" fill="var(--muted)">INPUT ARRAY nums[]  —  Active Sliding Window [' + s.winStart + '..' + s.i + '] (k=' + s.k + ')</text>');
    var cellW = Math.min(88, (836 - (n - 1) * 6) / n);
    var startX = 22;
    for (var j = 0; j < n; j++) {
      var cx = startX + j * (cellW + 6);
      var inWin = j >= s.winStart && j <= s.i;
      var inDq = s.dq.indexOf(j) !== -1;
      var isMax = s.dq[0] === j;
      var stroke = isMax ? "var(--good)" : (inWin ? "var(--accent)" : "var(--border)");
      var op = j > s.i ? "0.42" : (inWin ? "1" : "0.52");
      out.push('<g opacity="' + op + '">');
      out.push('<rect x="' + cx + '" y="32" width="' + cellW + '" height="52" rx="6" fill="' + (inWin ? "var(--panel)" : "var(--panel-alt)") + '" stroke="' + stroke + '" stroke-width="' + (isMax ? 2.4 : (inWin ? 1.6 : 1)) + '"/>');
      out.push('<text x="' + (cx + 7) + '" y="46" font-size="9.5" font-family="monospace" fill="var(--muted)">[' + j + ']</text>');
      if (isMax) {
        out.push('<text x="' + (cx + cellW - 6) + '" y="46" text-anchor="end" font-size="9.5" font-weight="800" fill="var(--good)">MAX</text>');
      } else if (inDq) {
        out.push('<text x="' + (cx + cellW - 6) + '" y="46" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--accent)">in dq</text>');
      }
      out.push('<text x="' + (cx + cellW / 2) + '" y="72" text-anchor="middle" font-size="15" font-weight="800" font-family="monospace" fill="var(--ink)">' + arr[j] + '</text>');
      out.push('</g>');
    }

    // Window bracket
    var wx1 = startX + s.winStart * (cellW + 6) - 3;
    var wx2 = startX + s.i * (cellW + 6) + cellW + 3;
    out.push('<rect x="' + wx1 + '" y="29" width="' + (wx2 - wx1) + '" height="58" rx="8" fill="none" stroke="var(--accent)" stroke-width="1.6" stroke-dasharray="5 3"/>');

    // 2. Monotonic Decreasing Deque visualization
    out.push('<rect x="20" y="102" width="840" height="84" rx="8" fill="var(--panel-alt)" stroke="var(--border)"/>');
    out.push('<text x="32" y="120" font-size="11" font-weight="800" fill="var(--ink)">MONOTONIC DECREASING DEQUE  dq (stores indices; values strictly decreasing front -> back)</text>');

    // Expired badge on left
    var expTxt = s.expired.length ? ("popleft expired: idx " + s.expired.join(",")) : "front valid (> i - k)";
    out.push('<rect x="32" y="132" width="168" height="40" rx="6" fill="var(--panel)" stroke="' + (s.expired.length ? "var(--warn)" : "var(--border)") + '" stroke-dasharray="3 2"/>');
    out.push('<text x="116" y="149" text-anchor="middle" font-size="10" font-weight="700" fill="' + (s.expired.length ? "var(--warn)" : "var(--muted)") + '">FRONT GATE (age)</text>');
    out.push('<text x="116" y="164" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--ink)">' + expTxt + '</text>');

    // Active deque elements in center
    var dqStartX = 222;
    var dqSlotW = 104;
    for (var q = 0; q < s.dq.length; q++) {
      var dIdx = s.dq[q];
      var qx = dqStartX + q * (dqSlotW + 8);
      var qFront = q === 0;
      out.push('<rect x="' + qx + '" y="130" width="' + dqSlotW + '" height="44" rx="6" fill="var(--panel)" stroke="' + (qFront ? "var(--good)" : "var(--accent)") + '" stroke-width="' + (qFront ? 2.2 : 1.5) + '"/>');
      out.push('<text x="' + (qx + dqSlotW / 2) + '" y="146" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="' + (qFront ? "var(--good)" : "var(--muted)") + '">' + (qFront ? "dq[0] MAX" : "dq[" + q + "]") + '</text>');
      out.push('<text x="' + (qx + dqSlotW / 2) + '" y="166" text-anchor="middle" font-size="12.5" font-weight="800" font-family="monospace" fill="var(--ink)">idx ' + dIdx + ' : ' + arr[dIdx] + '</text>');
    }

    // Dominated badge on right
    var domTxt = s.dominated.length
      ? ("popped <= " + arr[s.i] + ": [" + s.dominated.map(function(d){return arr[d];}).join(",") + "]")
      : "0 dominated elements";
    out.push('<rect x="662" y="132" width="186" height="40" rx="6" fill="var(--panel)" stroke="' + (s.dominated.length ? "var(--bad)" : "var(--border)") + '" stroke-dasharray="3 2"/>');
    out.push('<text x="755" y="149" text-anchor="middle" font-size="10" font-weight="700" fill="' + (s.dominated.length ? "var(--bad)" : "var(--muted)") + '">BACK GATE (monotonic)</text>');
    out.push('<text x="755" y="164" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--ink)">' + domTxt + '</text>');

    // 3. Output result[] strip
    var totalOut = n - s.k + 1;
    out.push('<text x="20" y="208" font-size="11" font-weight="700" fill="var(--muted)">OUTPUT  result[] (recorded once i &gt;= k - 1 = ' + (s.k - 1) + '):</text>');
    for (var r = 0; r < totalOut; r++) {
      var ox = 22 + r * 74;
      var hasVal = r < s.res.length;
      var latest = r === s.res.length - 1 && s.formed;
      out.push('<rect x="' + ox + '" y="216" width="66" height="36" rx="6" fill="' + (hasVal ? "var(--panel)" : "var(--panel-alt)") + '" stroke="' + (latest ? "var(--good)" : "var(--border)") + '" stroke-width="' + (latest ? 2 : 1) + '"/>');
      out.push('<text x="' + (ox + 33) + '" y="239" text-anchor="middle" font-size="13" font-weight="800" font-family="monospace" fill="' + (hasVal ? "var(--ink)" : "var(--muted)") + '">' + (hasVal ? s.res[r] : "·") + '</text>');
    }

    svg.innerHTML = out.join("");

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Scan Index i</span><span class="mv">i=' + s.i + ' (val=' + arr[s.i] + ')</span></div>' +
      '<div><span class="mk">Deque Size</span><span class="mv acc">' + s.dq.length + ' / k=' + s.k + '</span></div>' +
      '<div><span class="mk">Front dq[0]</span><span class="mv good">idx ' + s.dq[0] + ' (' + arr[s.dq[0]] + ')</span></div>' +
      '<div><span class="mk">Evicted Back</span><span class="mv bad">' + s.dominated.length + '</span></div>' +
      '<div><span class="mk">Complexity</span><span class="mv">O(n) time, O(k) space</span></div>';
    document.getElementById("traceBody").textContent = s.msg;
  }

  function syncPresets() {
    var sel = document.getElementById("presetSel");
    var list = mode === "hist" ? histPresets : dequePresets;
    sel.innerHTML = list.map(function(p, idx) {
      return '<option value="' + idx + '">' + p.label + '</option>';
    }).join("");
    presetIdx = 0;
    loadData();
  }

  function loadData() {
    if (mode === "hist") {
      var hp = histPresets[presetIdx];
      steps = buildHistSteps(hp.arr);
      cur = Math.min(hp.openStep, steps.length - 1);
    } else {
      var dp = dequePresets[presetIdx];
      steps = buildDequeSteps(dp.arr, dp.k);
      cur = Math.min(dp.openStep, steps.length - 1);
    }
    renderAll();
  }

  function renderAll() {
    document.getElementById("stepRange").max = String(steps.length - 1);
    document.getElementById("stepRange").value = String(cur);
    document.getElementById("stepLabel").textContent = cur + " / " + (steps.length - 1);
    if (mode === "hist") {
      renderHist(histPresets[presetIdx].arr, steps[cur]);
    } else {
      renderDeque(dequePresets[presetIdx].arr, steps[cur]);
    }
  }

  document.getElementById("modeTabs").addEventListener("click", function(e) {
    var btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    mode = btn.getAttribute("data-mode");
    var btns = this.querySelectorAll("button[data-mode]");
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove("active");
    btn.classList.add("active");
    syncPresets();
  });

  document.getElementById("presetSel").addEventListener("change", function() {
    presetIdx = Number(this.value);
    loadData();
  });
  document.getElementById("prevBtn").addEventListener("click", function() {
    if (cur > 0) { cur--; renderAll(); }
  });
  document.getElementById("nextBtn").addEventListener("click", function() {
    if (cur < steps.length - 1) { cur++; renderAll(); }
  });
  document.getElementById("stepRange").addEventListener("input", function() {
    cur = Number(this.value);
    renderAll();
  });

  syncPresets();
})();
</script>
</body>
</html>
```

---

### 2.6 Sliding Window Maximum

**Problem:** Given an array and window size `k`, return the maximum element in each window
as the window slides from left to right.

**Approach:** Use a monotonic decreasing deque. The front of the deque always holds the
index of the current window's maximum. Remove elements that fall outside the window and
elements smaller than the incoming element.

```python
from collections import deque

def max_sliding_window(nums: list[int], k: int) -> list[int]:
    """
    Maximum element in each sliding window of size k.

    Time:  O(n) -- each element added and removed from deque at most once
    Space: O(k) -- deque holds at most k elements
    """
    dq = deque()  # stores indices; values are monotonically decreasing
    result = []

    for i in range(len(nums)):
        # Remove elements outside the window
        while dq and dq[0] < i - k + 1:
            dq.popleft()

        # Remove elements smaller than current (they can never be the max)
        while dq and nums[dq[-1]] < nums[i]:
            dq.pop()

        dq.append(i)

        # Window is fully formed starting at index k-1
        if i >= k - 1:
            result.append(nums[dq[0]])

    return result
```

**Why deque, not heap?** A heap gives O(n log k) because removing arbitrary elements is
expensive. The deque approach is O(n) because each element enters and exits at most once.

---

## 3. Additional Important Problems

### 3.1 Evaluate Reverse Polish Notation

```python
def eval_rpn(tokens: list[str]) -> int:
    """
    Evaluate expression in Reverse Polish Notation.

    Time:  O(n)
    Space: O(n)
    """
    stack = []
    ops = {
        '+': lambda a, b: a + b,
        '-': lambda a, b: a - b,
        '*': lambda a, b: a * b,
        '/': lambda a, b: int(a / b),  # truncate toward zero
    }

    for token in tokens:
        if token in ops:
            b = stack.pop()
            a = stack.pop()
            stack.append(ops[token](a, b))
        else:
            stack.append(int(token))

    return stack[0]
```

### 3.2 Generate Parentheses

```python
def generate_parenthesis(n: int) -> list[str]:
    """
    Generate all valid combinations of n pairs of parentheses.

    Time:  O(4^n / sqrt(n)) -- Catalan number
    Space: O(n) -- recursion depth
    """
    result = []

    def backtrack(current: list[str], open_count: int, close_count: int):
        if len(current) == 2 * n:
            result.append("".join(current))
            return

        if open_count < n:
            current.append("(")
            backtrack(current, open_count + 1, close_count)
            current.pop()

        if close_count < open_count:
            current.append(")")
            backtrack(current, open_count, close_count + 1)
            current.pop()

    backtrack([], 0, 0)
    return result
```

### 3.3 Implement Queue Using Stacks

```python
class MyQueue:
    """
    Queue implemented with two stacks.
    Amortized O(1) per operation.
    """

    def __init__(self):
        self.in_stack = []   # for push
        self.out_stack = []  # for pop/peek

    def push(self, x: int) -> None:
        self.in_stack.append(x)

    def pop(self) -> int:
        self._transfer()
        return self.out_stack.pop()

    def peek(self) -> int:
        self._transfer()
        return self.out_stack[-1]

    def empty(self) -> bool:
        return not self.in_stack and not self.out_stack

    def _transfer(self) -> None:
        if not self.out_stack:
            while self.in_stack:
                self.out_stack.append(self.in_stack.pop())
```

### 3.4 Car Fleet

```python
def car_fleet(target: int, position: list[int], speed: list[int]) -> int:
    """
    Count number of car fleets arriving at target.

    Time:  O(n log n) -- sorting
    Space: O(n)
    """
    # Sort by position descending (car closest to target first)
    cars = sorted(zip(position, speed), reverse=True)
    stack = []  # stack of arrival times

    for pos, spd in cars:
        arrival_time = (target - pos) / spd
        # If this car arrives later than the car ahead, it forms a new fleet
        if not stack or arrival_time > stack[-1]:
            stack.append(arrival_time)

    return len(stack)
```

---

## 4. Common Interview Questions

| #   | Problem                        | Difficulty | Pattern                         | Key Insight                   |
| --- | ------------------------------ | ---------- | ------------------------------- | ----------------------------- |
| 1   | Valid Parentheses              | Easy       | Stack matching                  | Push open, match close        |
| 2   | Min Stack                      | Medium     | Auxiliary stack                 | Track min at each level       |
| 3   | Evaluate Reverse Polish        | Medium     | Operand stack                   | Pop two, compute, push result |
| 4   | Daily Temperatures             | Medium     | Monotonic decreasing stack      | Pop when warmer day found     |
| 5   | Next Greater Element           | Medium     | Monotonic stack + hash map      | Build next-greater map        |
| 6   | Car Fleet                      | Medium     | Stack of arrival times          | Sort by position descending   |
| 7   | Generate Parentheses           | Medium     | Backtracking with stack concept | Track open/close counts       |
| 8   | Sliding Window Maximum         | Hard       | Monotonic decreasing deque      | Front = current max           |
| 9   | Largest Rectangle in Histogram | Hard       | Monotonic increasing stack      | Width = right - left boundary |
| 10  | Trapping Rain Water            | Hard       | Stack or two pointers           | See Arrays chapter            |

---

## 5. Gotchas

### 5.1 Stack Gotchas

- **Empty stack check**: Always check `if stack` before `stack[-1]` or `stack.pop()`.
- **Monotonic stack direction**: For "next greater," use decreasing stack. For "next smaller,"
  use increasing stack. Getting this backward is the most common mistake.
- **Store indices, not values**: In monotonic stack problems, store indices so you can
  compute distances (like in daily temperatures).

### 5.2 Queue Gotchas

- **Never use `list.pop(0)`**: It is O(n). Always use `collections.deque.popleft()`.
- **Deque is not a queue-only structure**: `deque` supports O(1) operations on both ends.
  Don't confuse it with a strict queue.
- **BFS level tracking**: Use `for _ in range(len(queue))` to process one level at a time.

### 5.3 Monotonic Stack Gotchas

- **When to use decreasing vs increasing:**
  - Next **greater** element: decreasing stack (pop smaller elements)
  - Next **smaller** element: increasing stack (pop larger elements)
- **Circular arrays**: For problems like "Next Greater Element II" (circular), iterate
  through the array twice: `for i in range(2 * n)` with `i % n`.
- **Post-processing**: Don't forget elements remaining in the stack after the loop.
  They have no next greater/smaller element (result stays at default, usually -1).

### 5.4 Sliding Window Deque Gotchas

- **Window boundary**: Remove from front when `dq[0] < i - k + 1`, not `i - k`.
- **Window fully formed**: Results start at index `k - 1`, not `k`.
- **Don't confuse with sliding window sum**: The deque pattern is specifically for
  max/min in window. For sum, use prefix sums or a running sum.

---

## 6. Quick Reference

| Pattern                    | When to Use                 | Time    | Space | Key Steps                                   |
| -------------------------- | --------------------------- | ------- | ----- | ------------------------------------------- |
| Stack matching             | Parentheses, brackets, tags | O(n)    | O(n)  | Push open, check close against top          |
| Monotonic decreasing stack | Next greater element        | O(n)    | O(n)  | Pop smaller, record answer for popped       |
| Monotonic increasing stack | Next smaller element        | O(n)    | O(n)  | Pop larger, record answer for popped        |
| Min stack                  | O(1) min retrieval          | O(1)/op | O(n)  | Parallel min stack tracking current min     |
| Deque sliding window       | Max/min in fixed window     | O(n)    | O(k)  | Remove out-of-window, remove dominated      |
| Two stacks as queue        | Queue with stack operations | O(1)\*  | O(n)  | In-stack for push, out-stack for pop        |
| Stack for expression eval  | Postfix/infix evaluation    | O(n)    | O(n)  | Numbers on stack, operators trigger compute |
| Histogram stack            | Largest rectangle           | O(n)    | O(n)  | Increasing stack, width = right - left      |

\*Amortized O(1)
