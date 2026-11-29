# Binary Search

Binary search is deceptively simple but notoriously tricky to get right. Off-by-one errors
in boundary conditions are the most common source of bugs. Master the templates here and
you will handle any binary search variant with confidence. Beyond sorted arrays, binary search
applies to any monotonic function -- this includes "search on answer" problems.

---

## 1. Core Concepts

### 1.1 Standard Binary Search

Divide the search space in half each iteration. Requires a **sorted** or **monotonic** input.

**Time:** O(log n)
**Space:** O(1)

### 1.2 Three Templates

**Template 1: Find exact target**

```python
def binary_search(nums: list[int], target: int) -> int:
    """Returns index of target, or -1 if not found."""
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1
```

**Template 2: Find left boundary (first occurrence)**

```python
def search_left(nums: list[int], target: int) -> int:
    """
    Returns index of first element >= target.
    Equivalent to bisect.bisect_left.
    """
    left, right = 0, len(nums)

    while left < right:
        mid = left + (right - left) // 2
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid

    return left
```

**Template 3: Find right boundary (last occurrence)**

```python
def search_right(nums: list[int], target: int) -> int:
    """
    Returns index of first element > target.
    Equivalent to bisect.bisect_right.
    """
    left, right = 0, len(nums)

    while left < right:
        mid = left + (right - left) // 2
        if nums[mid] <= target:
            left = mid + 1
        else:
            right = mid

    return left
```

### 1.3 When to Use Each Template

| Goal                          | Template        | Condition                    | Returns         |
| ----------------------------- | --------------- | ---------------------------- | --------------- |
| Find exact match              | `left <= right` | `== target`                  | Index or -1     |
| First element >= target       | `left < right`  | `< target -> left = mid+1`   | Insertion point |
| Last element <= target        | `left < right`  | `<= target -> left = mid+1`  | `left - 1`      |
| Minimize x where f(x) is True | `left < right`  | `not f(mid) -> left = mid+1` | First True      |

### 1.4 Python's bisect Module

```python
import bisect

nums = [1, 3, 5, 5, 5, 7, 9]

bisect.bisect_left(nums, 5)   # 2 -- first index where 5 could be inserted
bisect.bisect_right(nums, 5)  # 5 -- last index where 5 could be inserted
bisect.insort(nums, 6)        # insert 6 in sorted position
```

---

## 2. Classic Problems

### 2.1 Search in Rotated Sorted Array

**Problem:** A sorted array is rotated at an unknown pivot. Find the target's index in
O(log n).

**Approach:** At each step, one half is always sorted. Determine which half is sorted and
whether the target lies within it.

```python
def search_rotated(nums: list[int], target: int) -> int:
    """
    Search in rotated sorted array (no duplicates).

    Time:  O(log n)
    Space: O(1)
    """
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2

        if nums[mid] == target:
            return mid

        # Left half is sorted
        if nums[left] <= nums[mid]:
            if nums[left] <= target < nums[mid]:
                right = mid - 1
            else:
                left = mid + 1
        # Right half is sorted
        else:
            if nums[mid] < target <= nums[right]:
                left = mid + 1
            else:
                right = mid - 1

    return -1
```

**With duplicates:** When `nums[left] == nums[mid]`, we can't determine which half is sorted.
Shrink: `left += 1`. Worst case becomes O(n).

```python
def search_rotated_dupes(nums: list[int], target: int) -> bool:
    """
    Search in rotated sorted array WITH duplicates.

    Time:  O(log n) average, O(n) worst case
    Space: O(1)
    """
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2

        if nums[mid] == target:
            return True

        # Handle duplicates: can't determine sorted half
        if nums[left] == nums[mid]:
            left += 1
            continue

        if nums[left] <= nums[mid]:
            if nums[left] <= target < nums[mid]:
                right = mid - 1
            else:
                left = mid + 1
        else:
            if nums[mid] < target <= nums[right]:
                left = mid + 1
            else:
                right = mid - 1

    return False
```

---

### 2.2 Find Minimum in Rotated Sorted Array

**Problem:** Find the minimum element in a rotated sorted array (no duplicates).

**Approach:** Binary search for the inflection point where the sorted order breaks.

```python
def find_min(nums: list[int]) -> int:
    """
    Find minimum in rotated sorted array.

    Time:  O(log n)
    Space: O(1)
    """
    left, right = 0, len(nums) - 1

    while left < right:
        mid = left + (right - left) // 2

        if nums[mid] > nums[right]:
            # Minimum is in the right half
            left = mid + 1
        else:
            # Minimum is in the left half (including mid)
            right = mid

    return nums[left]
```

**Why compare with right, not left?** Comparing with `nums[left]` fails for the non-rotated
case (sorted array). Comparing with `nums[right]` works in all cases.

---

### 2.3 Search a 2D Matrix

**Problem:** Search for a target in an m x n matrix where each row is sorted and the first
element of each row is greater than the last element of the previous row.

**Approach:** Treat the 2D matrix as a 1D sorted array. Map index `mid` to `(mid // n, mid % n)`.

```python
def search_matrix(matrix: list[list[int]], target: int) -> bool:
    """
    Binary search on a sorted 2D matrix.

    Time:  O(log(m * n))
    Space: O(1)
    """
    if not matrix or not matrix[0]:
        return False

    m, n = len(matrix), len(matrix[0])
    left, right = 0, m * n - 1

    while left <= right:
        mid = left + (right - left) // 2
        val = matrix[mid // n][mid % n]

        if val == target:
            return True
        elif val < target:
            left = mid + 1
        else:
            right = mid - 1

    return False
```

---

### 2.4 Koko Eating Bananas (Binary Search on Answer)

**Problem:** Koko has `n` piles of bananas. She has `h` hours. Find the minimum eating speed
`k` (bananas/hour) to eat all bananas within `h` hours.

**Approach:** Binary search on the answer `k`. For each candidate speed, check if Koko can
finish in time. The search space is `[1, max(piles)]`.

```python
import math

def min_eating_speed(piles: list[int], h: int) -> int:
    """
    Minimum speed to eat all bananas in h hours.

    Time:  O(n * log(max(piles))) where n = len(piles)
    Space: O(1)
    """
    def can_finish(speed: int) -> bool:
        hours_needed = sum(math.ceil(pile / speed) for pile in piles)
        return hours_needed <= h

    left, right = 1, max(piles)

    while left < right:
        mid = left + (right - left) // 2
        if can_finish(mid):
            right = mid  # try slower speed
        else:
            left = mid + 1  # need faster speed

    return left
```

**Pattern recognition:** "Find the minimum/maximum value that satisfies a condition" almost
always maps to binary search on the answer.

---

### 2.5 Median of Two Sorted Arrays

**Problem:** Given two sorted arrays, find the median of the merged array in O(log(min(m,n))).

**Approach:** Binary search on the shorter array to find the correct partition point.

```python
def find_median_sorted_arrays(
    nums1: list[int], nums2: list[int]
) -> float:
    """
    Find median of two sorted arrays.

    Time:  O(log(min(m, n)))
    Space: O(1)
    """
    # Ensure nums1 is the shorter array
    if len(nums1) > len(nums2):
        nums1, nums2 = nums2, nums1

    m, n = len(nums1), len(nums2)
    half = (m + n + 1) // 2

    left, right = 0, m

    while left <= right:
        i = left + (right - left) // 2  # partition in nums1
        j = half - i                     # partition in nums2

        # Edge cases: partition at the boundary
        left1 = nums1[i - 1] if i > 0 else float('-inf')
        right1 = nums1[i] if i < m else float('inf')
        left2 = nums2[j - 1] if j > 0 else float('-inf')
        right2 = nums2[j] if j < n else float('inf')

        if left1 <= right2 and left2 <= right1:
            # Correct partition found
            if (m + n) % 2 == 1:
                return max(left1, left2)
            return (max(left1, left2) + min(right1, right2)) / 2
        elif left1 > right2:
            right = i - 1
        else:
            left = i + 1
```

**Key insight:** We partition both arrays such that all elements on the left side are less
than or equal to all elements on the right side. The partition in one array determines the
partition in the other.

```html preview title="Binary Search Partition Cut (Median of Two Sorted Arrays) & Rotated Half Explorer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Binary Search Partition Cut and Rotated Half Explorer</title>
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
  .btn.primary { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  .scrubber { display: flex; align-items: center; gap: 6px; flex: 1 1 150px; min-width: 140px; margin-left: auto; }
  input[type="range"] { flex: 1; accent-color: var(--accent); cursor: pointer; }
  .tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; font-weight: 700; min-width: 78px; text-align: right; font-variant-numeric: tabular-nums; }
  .stage { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px; }
  svg { display: block; width: 100%; height: auto; }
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
      <button type="button" data-mode="part" class="active">Partition Cut (LC #4)</button>
      <button type="button" data-mode="rot">Rotated Half Finder (LC #33)</button>
    </div>
    <select id="presetSel" aria-label="Preset"></select>
    <button type="button" class="btn" id="prevBtn">&lt;</button>
    <button type="button" class="btn" id="nextBtn">&gt;</button>
    <button type="button" class="btn primary" id="autoBtn">BS Step</button>
    <div class="scrubber">
      <input type="range" id="slider" min="0" max="5" value="2" aria-label="Cut or step scrubber" />
      <span class="tag" id="sliderTag">i=2, j=4</span>
    </div>
  </div>

  <div class="stage">
    <svg id="viz" viewBox="0 0 880 264" width="100%" height="auto" role="img" aria-label="Binary search partition cross-inequality and rotated sorted half diagram"></svg>
  </div>

  <div class="bottom">
    <div class="card"><div class="metrics" id="metrics"></div></div>
    <div class="card">
      <div class="th" id="traceHead">Cross-Inequality Verdict</div>
      <div class="tb" id="traceBody"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var partPresets = [
    { label: "Odd (11): A=[1,3,8,9,15], B=[7,11,18,19,21,25]", a: [1, 3, 8, 9, 15], b: [7, 11, 18, 19, 21, 25], initI: 2 },
    { label: "Even (10): A=[1,2,6,10], B=[3,4,7,8,12,14]", a: [1, 2, 6, 10], b: [3, 4, 7, 8, 12, 14], initI: 2 },
    { label: "Boundary i=m: A=[2,3], B=[1,4,5,6,7,8]", a: [2, 3], b: [1, 4, 5, 6, 7, 8], initI: 1 },
    { label: "Boundary i=0: A=[12,16], B=[1,3,5,7,9]", a: [12, 16], b: [1, 3, 5, 7, 9], initI: 1 }
  ];

  var rotPresets = [
    { label: "[11,13,15,17,2,5,7,9], target=5", nums: [11, 13, 15, 17, 2, 5, 7, 9], target: 5 },
    { label: "[4,5,6,7,0,1,2], target=0", nums: [4, 5, 6, 7, 0, 1, 2], target: 0 },
    { label: "[6,7,8,1,2,3,4,5], target=8", nums: [6, 7, 8, 1, 2, 3, 4, 5], target: 8 },
    { label: "[4,5,6,7,0,1,2], target=3 (miss)", nums: [4, 5, 6, 7, 0, 1, 2], target: 3 }
  ];

  var mode = "part";
  var pIdx = 0;
  var cutI = 2;
  var bsLo = 0, bsHi = 5;
  var rotSteps = [];
  var rotCur = 0;

  function fmtVal(v) {
    if (v === -Infinity) return "-inf";
    if (v === Infinity) return "+inf";
    return String(v);
  }

  function buildRotSteps(nums, target) {
    var list = [];
    var l = 0, r = nums.length - 1;
    while (l <= r) {
      var mid = l + Math.floor((r - l) / 2);
      var leftSorted = nums[l] <= nums[mid];
      var found = nums[mid] === target;
      var goLeft = false;
      var reason = "";
      if (found) {
        reason = "nums[mid=" + mid + "] == " + target + " => FOUND at index " + mid + "!";
      } else if (leftSorted) {
        if (nums[l] <= target && target < nums[mid]) {
          goLeft = true;
          reason = "Left [" + l + ".." + mid + "] sorted (" + nums[l] + " <= " + nums[mid] + ") & target " + target + " in [" + nums[l] + ", " + nums[mid] + ") => right = mid - 1";
        } else {
          goLeft = false;
          reason = "Left [" + l + ".." + mid + "] sorted (" + nums[l] + ".." + nums[mid] + "), target " + target + " outside => left = mid + 1";
        }
      } else {
        if (nums[mid] < target && target <= nums[r]) {
          goLeft = false;
          reason = "Right [" + mid + ".." + r + "] sorted (" + nums[mid] + ".." + nums[r] + ") & target " + target + " in (" + nums[mid] + ", " + nums[r] + "] => left = mid + 1";
        } else {
          goLeft = true;
          reason = "Right [" + mid + ".." + r + "] sorted (" + nums[mid] + ".." + nums[r] + "), target " + target + " outside => right = mid - 1";
        }
      }
      list.push({ l: l, r: r, mid: mid, leftSorted: leftSorted, found: found, goLeft: goLeft, reason: reason });
      if (found) break;
      if (goLeft) r = mid - 1;
      else l = mid + 1;
    }
    if (!list.length || (!list[list.length - 1].found)) {
      var last = list[list.length - 1];
      list.push({
        l: l, r: r, mid: -1, leftSorted: true, found: false, goLeft: false, miss: true,
        reason: "Search window exhausted (left=" + l + " > right=" + r + ") => return -1 (target " + target + " not in array)."
      });
    }
    return list;
  }

  function renderPartition() {
    var d = partPresets[pIdx];
    var a = d.a, b = d.b;
    var m = a.length, n = b.length;
    var half = Math.floor((m + n + 1) / 2);
    var i = cutI;
    var j = half - i;

    var L1 = i > 0 ? a[i - 1] : -Infinity;
    var R1 = i < m ? a[i] : Infinity;
    var L2 = j > 0 ? b[j - 1] : -Infinity;
    var R2 = j < n ? b[j] : Infinity;

    var ok1 = L1 <= R2;
    var ok2 = L2 <= R1;
    var valid = ok1 && ok2;

    var svg = document.getElementById("viz");
    var out = [];
    out.push('<defs>');
    out.push('<marker id="mk-good" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--good)"/></marker>');
    out.push('<marker id="mk-bad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M1,1 L9,5 L1,9 z" fill="var(--bad)"/></marker>');
    out.push('</defs>');

    var cellW = 54, cellGap = 5;
    var startX = 24;

    function drawRow(arr, cut, yTop, name, lTag, rTag) {
      var totalCells = arr.length + 2; // [-inf, ...arr, +inf]
      var rowCoords = {};
      out.push('<text x="' + startX + '" y="' + (yTop - 8) + '" font-size="11" font-weight="800" fill="var(--ink)">' + name + ' (len=' + arr.length + ', left take=' + cut + ')</text>');
      for (var c = 0; c < totalCells; c++) {
        var idx = c - 1; // -1 .. arr.length
        var cx = startX + c * (cellW + cellGap) + (c > cut ? 14 : 0);
        var isLeft = c <= cut;
        var isSent = idx === -1 || idx === arr.length;
        var valStr = idx === -1 ? "-inf" : (idx === arr.length ? "+inf" : String(arr[idx]));
        var isBoundaryL = idx === cut - 1;
        var isBoundaryR = idx === cut;

        var fillC = isLeft ? "var(--accent)" : "var(--panel)";
        var fillOp = isLeft ? (isSent ? "0.08" : "0.18") : "1";
        var stC = isBoundaryL || isBoundaryR ? (valid ? "var(--good)" : "var(--accent)") : "var(--border)";
        var stW = isBoundaryL || isBoundaryR ? "2" : "1";
        var dash = isSent ? ' stroke-dasharray="3 2"' : "";

        out.push('<rect x="' + cx + '" y="' + yTop + '" width="' + cellW + '" height="48" rx="6" fill="' + fillC + '" fill-opacity="' + fillOp + '" stroke="' + stC + '" stroke-width="' + stW + '"' + dash + '/>');
        out.push('<text x="' + (cx + cellW / 2) + '" y="' + (yTop + 29) + '" text-anchor="middle" font-size="13" font-weight="800" font-family="monospace" fill="' + (isSent ? "var(--muted)" : "var(--ink)") + '">' + valStr + '</text>');

        if (isBoundaryL) {
          rowCoords.L = { x: cx + cellW / 2, yBottom: yTop + 48, yTop: yTop };
          out.push('<text x="' + (cx + cellW / 2) + '" y="' + (yTop + 43) + '" text-anchor="middle" font-size="9.5" font-weight="800" font-family="monospace" fill="var(--accent)">' + lTag + '</text>');
        }
        if (isBoundaryR) {
          rowCoords.R = { x: cx + cellW / 2, yBottom: yTop + 48, yTop: yTop };
          out.push('<text x="' + (cx + cellW / 2) + '" y="' + (yTop + 43) + '" text-anchor="middle" font-size="9.5" font-weight="800" font-family="monospace" fill="var(--warn)">' + rTag + '</text>');
        }
      }
      // Cut line right after c == cut
      var cutX = startX + (cut + 1) * (cellW + cellGap) + 4.5;
      out.push('<line x1="' + cutX + '" y1="' + (yTop - 6) + '" x2="' + cutX + '" y2="' + (yTop + 55) + '" stroke="' + (valid ? "var(--good)" : "var(--accent)") + '" stroke-width="2.5" stroke-dasharray="4 2"/>');
      return rowCoords;
    }

    var rowA = drawRow(a, i, 28, "Array A (binary search i in [" + bsLo + ".." + bsHi + "])", "L1", "R1");
    var rowB = drawRow(b, j, 192, "Array B (coupled j = half(" + half + ") - i = " + j + ")", "L2", "R2");

    // Cross-inequality diagonal connectors
    if (rowA.L && rowB.R) {
      var c1 = ok1 ? "var(--good)" : "var(--bad)";
      var m1 = ok1 ? "url(#mk-good)" : "url(#mk-bad)";
      out.push('<line x1="' + rowA.L.x + '" y1="' + (rowA.L.yBottom + 3) + '" x2="' + rowB.R.x + '" y2="' + (rowB.R.yTop - 4) + '" stroke="' + c1 + '" stroke-width="2.2" marker-end="' + m1 + '"/>');
      var mx1 = (rowA.L.x + rowB.R.x) / 2 - 44;
      out.push('<rect x="' + (mx1 - 54) + '" y="110" width="108" height="20" rx="4" fill="var(--panel)" stroke="' + c1 + '"/>');
      out.push('<text x="' + mx1 + '" y="124" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="' + c1 + '">L1(' + fmtVal(L1) + ')' + (ok1 ? "<=" : ">") + 'R2(' + fmtVal(R2) + ')</text>');
    }
    if (rowB.L && rowA.R) {
      var c2 = ok2 ? "var(--good)" : "var(--bad)";
      var m2 = ok2 ? "url(#mk-good)" : "url(#mk-bad)";
      out.push('<line x1="' + rowB.L.x + '" y1="' + (rowB.L.yTop - 3) + '" x2="' + rowA.R.x + '" y2="' + (rowA.R.yBottom + 4) + '" stroke="' + c2 + '" stroke-width="2.2" marker-end="' + m2 + '"/>');
      var mx2 = (rowB.L.x + rowA.R.x) / 2 + 44;
      out.push('<rect x="' + (mx2 - 54) + '" y="138" width="108" height="20" rx="4" fill="var(--panel)" stroke="' + c2 + '"/>');
      out.push('<text x="' + mx2 + '" y="152" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="' + c2 + '">L2(' + fmtVal(L2) + ')' + (ok2 ? "<=" : ">") + 'R1(' + fmtVal(R1) + ')</text>');
    }

    // Right Verdict Panel inside SVG
    var vx = 584, vy = 20, vw = 282, vh = 224;
    out.push('<rect x="' + vx + '" y="' + vy + '" width="' + vw + '" height="' + vh + '" rx="8" fill="var(--panel-alt)" stroke="' + (valid ? "var(--good)" : "var(--border)") + '" stroke-width="' + (valid ? 2 : 1) + '"/>');
    out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 22) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--ink)">PARTITION INVARIANT CHECK</text>');
    out.push('<text x="' + (vx + 16) + '" y="' + (vy + 46) + '" font-size="11" font-family="monospace" fill="var(--muted)">Left size: i(' + i + ') + j(' + j + ') = ' + half + ' / ' + (m + n) + '</text>');
    out.push('<text x="' + (vx + 16) + '" y="' + (vy + 70) + '" font-size="11.5" font-weight="700" font-family="monospace" fill="' + (ok1 ? "var(--good)" : "var(--bad)") + '">1) L1 <= R2 : ' + fmtVal(L1) + ' <= ' + fmtVal(R2) + ' [' + (ok1 ? "PASS" : "FAIL") + ']</text>');
    out.push('<text x="' + (vx + 16) + '" y="' + (vy + 92) + '" font-size="11.5" font-weight="700" font-family="monospace" fill="' + (ok2 ? "var(--good)" : "var(--bad)") + '">2) L2 <= R1 : ' + fmtVal(L2) + ' <= ' + fmtVal(R1) + ' [' + (ok2 ? "PASS" : "FAIL") + ']</text>');

    out.push('<line x1="' + (vx + 14) + '" y1="' + (vy + 108) + '" x2="' + (vx + vw - 14) + '" y2="' + (vy + 108) + '" stroke="var(--border)"/>');
    if (valid) {
      var maxL = Math.max(L1, L2);
      var minR = Math.min(R1, R2);
      var isOdd = (m + n) % 2 === 1;
      var med = isOdd ? maxL : (maxL + minR) / 2;
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 132) + '" text-anchor="middle" font-size="12" font-weight="800" fill="var(--good)">VALID MEDIAN PARTITION</text>');
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 156) + '" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--ink)">max(L1, L2) = ' + maxL + (isOdd ? "" : ", min(R1, R2) = " + minR) + '</text>');
      out.push('<rect x="' + (vx + 46) + '" y="' + (vy + 170) + '" width="' + (vw - 92) + '" height="36" rx="6" fill="var(--good)"/>');
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 193) + '" text-anchor="middle" font-size="14" font-weight="800" font-family="monospace" fill="#ffffff">Median = ' + med + '</text>');
    } else if (!ok1) {
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 140) + '" text-anchor="middle" font-size="12" font-weight="800" fill="var(--bad)">TOO MANY FROM A (L1 &gt; R2)</text>');
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 165) + '" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--ink)">Shift cut i LEFT: right = i - 1 = ' + (i - 1) + '</text>');
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 188) + '" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--muted)">(automatically shifts j RIGHT to ' + (j + 1) + ')</text>');
    } else {
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 140) + '" text-anchor="middle" font-size="12" font-weight="800" fill="var(--bad)">TOO FEW FROM A (L2 &gt; R1)</text>');
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 165) + '" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--ink)">Shift cut i RIGHT: left = i + 1 = ' + (i + 1) + '</text>');
      out.push('<text x="' + (vx + vw / 2) + '" y="' + (vy + 188) + '" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--muted)">(automatically shifts j LEFT to ' + (j - 1) + ')</text>');
    }

    svg.innerHTML = out.join("");

    document.getElementById("slider").max = String(m);
    document.getElementById("slider").value = String(i);
    document.getElementById("sliderTag").textContent = "i=" + i + ", j=" + j;

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Cut (i, j)</span><span class="mv acc">(' + i + ', ' + j + ')</span></div>' +
      '<div><span class="mk">L1 / R1</span><span class="mv">' + fmtVal(L1) + ' / ' + fmtVal(R1) + '</span></div>' +
      '<div><span class="mk">L2 / R2</span><span class="mv">' + fmtVal(L2) + ' / ' + fmtVal(R2) + '</span></div>' +
      '<div><span class="mk">BS Window</span><span class="mv">[' + bsLo + '..' + bsHi + ']</span></div>' +
      '<div><span class="mk">Complexity</span><span class="mv">O(log(min(m,n)))</span></div>';

    document.getElementById("traceHead").textContent = "Cross-Inequality Verdict";
    document.getElementById("traceBody").textContent = valid
      ? "Both L1 <= R2 and L2 <= R1 hold: every element in Left_A U Left_B is <= every element in Right_A U Right_B."
      : (!ok1 ? "L1 (" + fmtVal(L1) + ") > R2 (" + fmtVal(R2) + "): decrease i (hi = " + (i - 1) + ") to move large A elements right."
              : "L2 (" + fmtVal(L2) + ") > R1 (" + fmtVal(R1) + "): increase i (lo = " + (i + 1) + ") to pull larger A elements left.");
  }

  function renderRotated() {
    var d = rotPresets[pIdx];
    var nums = d.nums, target = d.target;
    var s = rotSteps[rotCur];
    var n = nums.length;
    var maxV = Math.max.apply(null, nums.concat([target]));
    var minV = Math.min(0, Math.min.apply(null, nums.concat([target])));

    var svg = document.getElementById("viz");
    var plotL = 56, plotR = 844, plotT = 42, plotB = 206;
    var stepX = (plotR - plotL) / n;
    function yVal(v) { return plotB - ((v - minV) / Math.max(1, maxV - minV + 2)) * (plotB - plotT); }

    var out = [];

    // Highlight sorted half vs pivot half when active
    if (!s.miss && s.l <= s.r) {
      var lx1 = plotL + s.l * stepX + 4;
      var mx = plotL + s.mid * stepX + stepX / 2;
      var rx2 = plotL + (s.r + 1) * stepX - 4;
      var leftCol = s.leftSorted ? "var(--good)" : "var(--warn)";
      var rightCol = s.leftSorted ? "var(--warn)" : "var(--good)";
      out.push('<rect x="' + lx1 + '" y="' + plotT + '" width="' + (mx - lx1) + '" height="' + (plotB - plotT) + '" rx="6" fill="' + leftCol + '" fill-opacity="0.10" stroke="' + leftCol + '" stroke-dasharray="' + (s.leftSorted ? "" : "4 3") + '"/>');
      out.push('<rect x="' + mx + '" y="' + plotT + '" width="' + (rx2 - mx) + '" height="' + (plotB - plotT) + '" rx="6" fill="' + rightCol + '" fill-opacity="0.10" stroke="' + rightCol + '" stroke-dasharray="' + (!s.leftSorted ? "" : "4 3") + '"/>');
      out.push('<text x="' + ((lx1 + mx) / 2) + '" y="26" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="' + leftCol + '">' + (s.leftSorted ? "SORTED HALF [" + nums[s.l] + ".." + nums[s.mid] + "]" : "CONTAINS PIVOT") + '</text>');
      out.push('<text x="' + ((mx + rx2) / 2) + '" y="26" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="' + rightCol + '">' + (!s.leftSorted ? "SORTED HALF [" + nums[s.mid] + ".." + nums[s.r] + "]" : "CONTAINS PIVOT") + '</text>');
    }

    // Target horizontal reference line
    var ty = yVal(target);
    out.push('<line x1="' + plotL + '" y1="' + ty + '" x2="' + plotR + '" y2="' + ty + '" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 3"/>');
    out.push('<text x="' + (plotL - 6) + '" y="' + (ty + 4) + '" text-anchor="end" font-size="10.5" font-weight="800" font-family="monospace" fill="var(--accent)">T=' + target + '</text>');

    // Baseline
    out.push('<line x1="' + plotL + '" y1="' + plotB + '" x2="' + plotR + '" y2="' + plotB + '" stroke="var(--border)" stroke-width="1.4"/>');

    // Connect ascending runs and draw posts
    for (var k = 0; k < n; k++) {
      var cx = plotL + k * stepX + stepX / 2;
      var cy = yVal(nums[k]);
      var active = !s.miss && k >= s.l && k <= s.r;
      var isMid = k === s.mid;
      if (k + 1 < n && nums[k] <= nums[k + 1]) {
        var nx = plotL + (k + 1) * stepX + stepX / 2;
        var ny = yVal(nums[k + 1]);
        out.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + nx + '" y2="' + ny + '" stroke="var(--muted)" stroke-width="1.6" opacity="' + (active ? "0.7" : "0.22") + '"/>');
      }
      var col = isMid ? (s.found ? "var(--good)" : "var(--accent)") : (active ? "var(--ink)" : "var(--muted)");
      var op = active ? "1" : "0.28";
      out.push('<g opacity="' + op + '">');
      out.push('<line x1="' + cx + '" y1="' + plotB + '" x2="' + cx + '" y2="' + cy + '" stroke="' + col + '" stroke-width="' + (isMid ? 3.5 : 2) + '"/>');
      out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (isMid ? 7 : 5) + '" fill="' + (isMid ? col : "var(--panel)") + '" stroke="' + col + '" stroke-width="2.2"/>');
      out.push('<text x="' + cx + '" y="' + (cy - 10) + '" text-anchor="middle" font-size="11.5" font-weight="800" font-family="monospace" fill="var(--ink)">' + nums[k] + '</text>');
      out.push('<text x="' + cx + '" y="' + (plotB + 16) + '" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--muted)">[' + k + ']</text>');
      out.push('</g>');
    }

    // L, M, R badges
    if (!s.miss) {
      var badges = [["L", s.l, "var(--good)"], ["M", s.mid, "var(--accent)"], ["R", s.r, "var(--warn)"]];
      for (var b = 0; b < badges.length; b++) {
        var bx = plotL + badges[b][1] * stepX + stepX / 2 + (b - 1) * 14;
        out.push('<rect x="' + (bx - 13) + '" y="230" width="26" height="18" rx="4" fill="' + badges[b][2] + '"/>');
        out.push('<text x="' + bx + '" y="243" text-anchor="middle" font-size="10" font-weight="800" font-family="monospace" fill="#ffffff">' + badges[b][0] + '</text>');
      }
    }

    svg.innerHTML = out.join("");

    document.getElementById("slider").max = String(rotSteps.length - 1);
    document.getElementById("slider").value = String(rotCur);
    document.getElementById("sliderTag").textContent = "Step " + rotCur + "/" + (rotSteps.length - 1);

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Window [L..R]</span><span class="mv">[' + s.l + '..' + s.r + ']</span></div>' +
      '<div><span class="mk">Mid</span><span class="mv acc">' + (s.mid >= 0 ? s.mid + ' (val=' + nums[s.mid] + ')' : '--') + '</span></div>' +
      '<div><span class="mk">Sorted Half</span><span class="mv good">' + (s.miss ? 'Done' : (s.leftSorted ? 'Left [L..M]' : 'Right [M..R]')) + '</span></div>' +
      '<div><span class="mk">Target</span><span class="mv">' + target + '</span></div>' +
      '<div><span class="mk">Time</span><span class="mv">O(log n)</span></div>';

    document.getElementById("traceHead").textContent = "Rotated Sorted-Half Invariant";
    document.getElementById("traceBody").textContent = s.reason;
  }

  function syncUI() {
    var sel = document.getElementById("presetSel");
    var list = mode === "part" ? partPresets : rotPresets;
    sel.innerHTML = list.map(function(p, idx) {
      return '<option value="' + idx + '">' + p.label + '</option>';
    }).join("");
    pIdx = 0;
    document.getElementById("autoBtn").style.display = mode === "part" ? "" : "none";
    loadPreset();
  }

  function loadPreset() {
    if (mode === "part") {
      var d = partPresets[pIdx];
      bsLo = 0;
      bsHi = d.a.length;
      cutI = Math.floor((bsLo + bsHi) / 2);
      renderPartition();
    } else {
      var r = rotPresets[pIdx];
      rotSteps = buildRotSteps(r.nums, r.target);
      rotCur = 0;
      renderRotated();
    }
  }

  document.getElementById("modeTabs").addEventListener("click", function(e) {
    var btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    mode = btn.getAttribute("data-mode");
    var btns = this.querySelectorAll("button[data-mode]");
    for (var k = 0; k < btns.length; k++) btns[k].classList.remove("active");
    btn.classList.add("active");
    syncUI();
  });

  document.getElementById("presetSel").addEventListener("change", function() {
    pIdx = Number(this.value);
    loadPreset();
  });

  document.getElementById("prevBtn").addEventListener("click", function() {
    if (mode === "part") {
      if (cutI > 0) { cutI--; renderPartition(); }
    } else if (rotCur > 0) {
      rotCur--; renderRotated();
    }
  });

  document.getElementById("nextBtn").addEventListener("click", function() {
    if (mode === "part") {
      if (cutI < partPresets[pIdx].a.length) { cutI++; renderPartition(); }
    } else if (rotCur < rotSteps.length - 1) {
      rotCur++; renderRotated();
    }
  });

  document.getElementById("autoBtn").addEventListener("click", function() {
    var d = partPresets[pIdx];
    var a = d.a, b = d.b;
    var m = a.length, n = b.length;
    var half = Math.floor((m + n + 1) / 2);
    var j = half - cutI;
    var L1 = cutI > 0 ? a[cutI - 1] : -Infinity;
    var R1 = cutI < m ? a[cutI] : Infinity;
    var L2 = j > 0 ? b[j - 1] : -Infinity;
    var R2 = j < n ? b[j] : Infinity;
    if (L1 <= R2 && L2 <= R1) {
      bsLo = 0; bsHi = m;
      cutI = 0;
    } else if (L1 > R2) {
      bsHi = Math.max(0, cutI - 1);
      cutI = Math.floor((bsLo + bsHi) / 2);
    } else {
      bsLo = Math.min(m, cutI + 1);
      cutI = Math.floor((bsLo + bsHi) / 2);
    }
    renderPartition();
  });

  document.getElementById("slider").addEventListener("input", function() {
    if (mode === "part") {
      cutI = Number(this.value);
      renderPartition();
    } else {
      rotCur = Number(this.value);
      renderRotated();
    }
  });

  syncUI();
})();
</script>
</body>
</html>
```

---

## 3. Additional Important Problems

### 3.1 First Bad Version

```python
def first_bad_version(n: int) -> int:
    """
    Find first bad version using binary search.
    Time:  O(log n)
    Space: O(1)
    """
    left, right = 1, n
    while left < right:
        mid = left + (right - left) // 2
        if is_bad_version(mid):
            right = mid
        else:
            left = mid + 1
    return left
```

### 3.2 Find Peak Element

```python
def find_peak_element(nums: list[int]) -> int:
    """
    Find any peak element (greater than neighbors).
    Time:  O(log n)
    Space: O(1)
    """
    left, right = 0, len(nums) - 1

    while left < right:
        mid = left + (right - left) // 2
        if nums[mid] < nums[mid + 1]:
            left = mid + 1  # peak is on the right
        else:
            right = mid  # peak is on the left (or at mid)

    return left
```

### 3.3 Time Based Key-Value Store

```python
from collections import defaultdict
import bisect

class TimeMap:
    """
    Key-value store with timestamps. Get returns value at or before given time.

    set:  O(1)
    get:  O(log n)
    """

    def __init__(self):
        self.store = defaultdict(list)  # key -> [(timestamp, value)]

    def set(self, key: str, value: str, timestamp: int) -> None:
        self.store[key].append((timestamp, value))

    def get(self, key: str, timestamp: int) -> str:
        values = self.store[key]
        if not values:
            return ""

        # Binary search for largest timestamp <= given timestamp
        idx = bisect.bisect_right(values, (timestamp, chr(127))) - 1
        return values[idx][1] if idx >= 0 else ""
```

### 3.4 Split Array Largest Sum (Binary Search on Answer)

```python
def split_array(nums: list[int], k: int) -> int:
    """
    Minimize the largest sum among k subarrays.

    Time:  O(n * log(sum(nums)))
    Space: O(1)
    """
    def can_split(max_sum: int) -> bool:
        splits = 1
        current_sum = 0
        for num in nums:
            current_sum += num
            if current_sum > max_sum:
                splits += 1
                current_sum = num
                if splits > k:
                    return False
        return True

    left, right = max(nums), sum(nums)

    while left < right:
        mid = left + (right - left) // 2
        if can_split(mid):
            right = mid
        else:
            left = mid + 1

    return left
```

---

## 4. Common Interview Questions

| #   | Problem                     | Difficulty | Variant          | Key Insight                    |
| --- | --------------------------- | ---------- | ---------------- | ------------------------------ |
| 1   | Binary Search               | Easy       | Standard         | `left <= right`, shrink by 1   |
| 2   | First Bad Version           | Easy       | Left boundary    | Find first True                |
| 3   | Search Insert Position      | Easy       | Left boundary    | `bisect_left` equivalent       |
| 4   | Find Peak Element           | Medium     | Modified search  | Compare `mid` with `mid+1`     |
| 5   | Search Rotated Array        | Medium     | Two-phase        | Identify sorted half           |
| 6   | Find Min in Rotated Array   | Medium     | Inflection point | Compare `mid` with `right`     |
| 7   | Search a 2D Matrix          | Medium     | Flatten matrix   | `mid // n, mid % n`            |
| 8   | Koko Eating Bananas         | Medium     | Search on answer | Binary search on speed         |
| 9   | Time Based Key-Value Store  | Medium     | bisect_right     | Largest timestamp <= target    |
| 10  | Split Array Largest Sum     | Hard       | Search on answer | Binary search on max sum       |
| 11  | Median of Two Sorted Arrays | Hard       | Partition        | Binary search on shorter array |

---

## 5. Gotchas

### 5.1 Off-by-One Errors

- **`left <= right` vs `left < right`**: Use `<=` when searching for exact match. Use `<` when
  searching for a boundary (left/right template).
- **`right = mid` vs `right = mid - 1`**: With `left < right`, use `right = mid`. With
  `left <= right`, use `right = mid - 1`.
- **Integer overflow**: `mid = left + (right - left) // 2` avoids overflow. Python handles big
  integers natively, but this is critical in Java/C++.

### 5.2 Infinite Loops

- If `left = mid` (not `mid + 1`) with `while left < right`, you risk infinite loops when
  `left == right - 1` and the condition keeps choosing `left = mid`.
- **Fix**: Use `mid = left + (right - left + 1) // 2` (ceiling division) when `left = mid`.

### 5.3 Rotated Array Gotchas

- **Duplicates change complexity**: With duplicates, worst case is O(n) because you can't
  determine the sorted half.
- **Compare with right, not left**: For `findMin`, comparing `nums[mid]` with `nums[right]`
  handles the non-rotated case correctly.

### 5.4 Binary Search on Answer Gotchas

- **Search space**: Make sure `left` and `right` cover all possible answers.
- **Monotonic condition**: The condition must be monotonic (once True, stays True; or once
  False, stays False). Otherwise binary search doesn't work.
- **Feasibility function**: Implement it correctly. This is where most bugs are.

### 5.5 Python-Specific

- `//` is floor division (rounds toward negative infinity). For positive numbers, same as
  truncation. For negative, `-7 // 2 = -4` (not -3).
- `bisect_left` and `bisect_right` assume the list is sorted. They return insertion points.
- `math.ceil(a / b)` can also be written as `(a + b - 1) // b` for integers.

---

## 6. Quick Reference

| Pattern              | When to Use                        | Time              | Template        | Key Decision                          |
| -------------------- | ---------------------------------- | ----------------- | --------------- | ------------------------------------- |
| Standard search      | Find exact target                  | O(log n)          | `left <= right` | `== target` returns                   |
| Left boundary        | First occurrence / insert position | O(log n)          | `left < right`  | `nums[mid] < target -> left = mid+1`  |
| Right boundary       | Last occurrence                    | O(log n)          | `left < right`  | `nums[mid] <= target -> left = mid+1` |
| Rotated array        | Search in rotated sorted           | O(log n)          | `left <= right` | Identify sorted half                  |
| Find minimum         | Min in rotated array               | O(log n)          | `left < right`  | Compare mid with right                |
| Search on answer     | Min/max satisfying condition       | O(n \* log range) | `left < right`  | Feasibility check function            |
| 2D matrix search     | Sorted matrix                      | O(log(m\*n))      | `left <= right` | `mid // n, mid % n`                   |
| Median of two arrays | Two sorted arrays                  | O(log min(m,n))   | Partition-based | Binary search on partition            |
