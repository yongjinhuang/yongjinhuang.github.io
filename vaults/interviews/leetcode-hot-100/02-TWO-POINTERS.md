# Two Pointers

The **Two Pointers** pattern uses two references that traverse a data structure in a coordinated way. This eliminates the need for nested loops, reducing O(n^2) brute force to O(n) in many cases.

---

## When to Use Two Pointers

- Sorted array or string problems
- Finding pairs or triplets that satisfy a condition
- Comparing elements from both ends
- Partitioning or rearranging elements in-place
- Problems involving palindromes or symmetric structures

## Common Templates

### Opposite-Direction Pointers (Converging)

Used when you need to compare or combine elements from both ends of a sorted array.

```python
def two_pointer_converging(arr: list[int]) -> None:
    left, right = 0, len(arr) - 1
    while left < right:
        if condition(arr[left], arr[right]):
            left += 1
        else:
            right -= 1
```

### Same-Direction Pointers (Fast/Slow)

Used for partitioning, removing duplicates, or cycle detection.

```python
def two_pointer_same_direction(arr: list[int]) -> int:
    slow = 0
    for fast in range(len(arr)):
        if condition(arr[fast]):
            arr[slow] = arr[fast]
            slow += 1
    return slow
```

### Shrinking Window for Optimization

Used when you want to maximize/minimize some quantity by choosing where to shrink.

```python
def shrinking_window(arr: list[int]) -> int:
    left, right = 0, len(arr) - 1
    result = 0
    while left < right:
        result = max(result, compute(arr, left, right))
        if arr[left] < arr[right]:
            left += 1
        else:
            right -= 1
    return result
```

---

## Problem 1. Valid Palindrome (LC #125) - Easy

**Problem**: Given a string `s`, return `true` if it is a palindrome after converting all uppercase letters to lowercase and removing all non-alphanumeric characters.

**Pattern**: Opposite-direction (converging) pointers

### Approach

Place one pointer at the start and one at the end. Skip non-alphanumeric characters. Compare the lowercase versions of the characters at each pointer. If they ever differ, the string is not a palindrome.

### Solution

```python
class Solution:
    def isPalindrome(self, s: str) -> bool:
        left, right = 0, len(s) - 1

        while left < right:
            while left < right and not s[left].isalnum():
                left += 1
            while left < right and not s[right].isalnum():
                right -= 1

            if s[left].lower() != s[right].lower():
                return False

            left += 1
            right -= 1

        return True
```

**Time**: O(n) - single pass through the string
**Space**: O(1) - no extra space used
**Edge Cases**:

- Empty string or single character returns `True`
- String with only non-alphanumeric characters (e.g., `" "`) returns `True`
- Mixed case: `"Aa"` is a palindrome
- Strings with numbers: `"0P"` is not a palindrome

---

## Problem 2. Two Sum II - Input Array Is Sorted (LC #167) - Medium

**Problem**: Given a 1-indexed sorted array `numbers`, find two numbers that add up to `target`. Return their 1-indexed positions as `[index1, index2]`. Exactly one solution is guaranteed.

**Pattern**: Opposite-direction (converging) pointers on a sorted array

### Approach

Start with pointers at both ends. If the sum is too large, move the right pointer left to decrease it. If the sum is too small, move the left pointer right to increase it. The sorted order guarantees convergence to the answer.

### Solution

```python
class Solution:
    def twoSum(self, numbers: list[int], target: int) -> list[int]:
        left, right = 0, len(numbers) - 1

        while left < right:
            current_sum = numbers[left] + numbers[right]

            if current_sum == target:
                return [left + 1, right + 1]
            elif current_sum < target:
                left += 1
            else:
                right -= 1

        return []  # unreachable given problem constraints
```

**Time**: O(n) - each pointer moves at most n times
**Space**: O(1) - constant extra space
**Edge Cases**:

- Minimum array length of 2
- Negative numbers in the array
- Duplicate values (e.g., `[1, 1, 2]`, target `2`)
- Target requires the first and last elements

---

## Problem 3. 3Sum (LC #15) - Medium

**Problem**: Given an integer array `nums`, return all unique triplets `[nums[i], nums[j], nums[k]]` such that `i != j != k` and `nums[i] + nums[j] + nums[k] == 0`.

**Pattern**: Sort + fix one element + two-pointer search for the remaining pair

### Approach

Sort the array first. For each element `nums[i]`, use two pointers on the remaining subarray to find pairs that sum to `-nums[i]`. Skip duplicates at every level to avoid repeated triplets.

### Solution

```python
class Solution:
    def threeSum(self, nums: list[int]) -> list[list[int]]:
        nums.sort()
        result: list[list[int]] = []

        for i in range(len(nums) - 2):
            # Skip duplicate values for the first element
            if i > 0 and nums[i] == nums[i - 1]:
                continue

            # Early termination: smallest possible sum is too large
            if nums[i] > 0:
                break

            left, right = i + 1, len(nums) - 1
            target = -nums[i]

            while left < right:
                current_sum = nums[left] + nums[right]

                if current_sum == target:
                    result.append([nums[i], nums[left], nums[right]])

                    # Skip duplicates for the second element
                    while left < right and nums[left] == nums[left + 1]:
                        left += 1
                    # Skip duplicates for the third element
                    while left < right and nums[right] == nums[right - 1]:
                        right -= 1

                    left += 1
                    right -= 1
                elif current_sum < target:
                    left += 1
                else:
                    right -= 1

        return result
```

**Time**: O(n^2) - sorting is O(n log n), two-pointer loop inside a for loop is O(n^2)
**Space**: O(1) - excluding the output array (sort is in-place)
**Edge Cases**:

- Array with fewer than 3 elements returns `[]`
- All zeros: `[0, 0, 0]` returns `[[0, 0, 0]]`
- No valid triplet exists
- Many duplicate values (e.g., `[-1, -1, -1, 2, 2, 2]`)

---

## Problem 4. Container With Most Water (LC #11) - Medium

**Problem**: Given `n` non-negative integers `height[0..n-1]` where each represents a vertical line at position `i`, find two lines that together with the x-axis form a container holding the most water.

**Pattern**: Opposite-direction (converging) pointers with greedy shrinking

### Approach

Start with the widest container (pointers at both ends). The area is `min(height[left], height[right]) * (right - left)`. Always move the pointer pointing to the shorter line inward, because keeping the shorter line and shrinking width can never increase area. Moving the taller line inward would only decrease or maintain the height constraint while reducing width.

### Solution

```python
class Solution:
    def maxArea(self, height: list[int]) -> int:
        left, right = 0, len(height) - 1
        max_water = 0

        while left < right:
            width = right - left
            water = min(height[left], height[right]) * width
            max_water = max(max_water, water)

            if height[left] <= height[right]:
                left += 1
            else:
                right -= 1

        return max_water
```

**Time**: O(n) - each pointer moves at most n times
**Space**: O(1) - constant extra space
**Edge Cases**:

- Two elements: area is `min(h[0], h[1]) * 1`
- All heights equal: first iteration gives the max area
- Strictly increasing or decreasing heights
- One height is 0: that side contributes zero area

---

## Problem 5. Move Zeroes (LC #283) - Easy

**Problem**: Given an integer array `nums`, move all `0`s to the end while maintaining the relative order of the non-zero elements. Must be done in-place.

**Pattern**: Same-direction (fast/slow) pointers for partitioning

### Approach

Use a slow pointer to track where the next non-zero element should be placed. The fast pointer scans through the array. When the fast pointer finds a non-zero element, swap it with the position at the slow pointer and advance both. This preserves relative order of non-zero elements and pushes zeros to the end.

### Solution

```python
class Solution:
    def moveZeroes(self, nums: list[int]) -> None:
        slow = 0

        for fast in range(len(nums)):
            if nums[fast] != 0:
                nums[slow], nums[fast] = nums[fast], nums[slow]
                slow += 1
```

**Time**: O(n) - single pass through the array
**Space**: O(1) - in-place swaps
**Edge Cases**:

- No zeros in the array (no swaps happen, order preserved)
- All zeros (slow pointer never advances)
- Single element array
- Zeros only at the beginning: `[0, 0, 1]` becomes `[1, 0, 0]`

---

## Problem 6. Trapping Rain Water (LC #42) - Hard

**Problem**: Given `n` non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.

**Pattern**: Opposite-direction pointers tracking running max heights from each side

### Approach

Water above each bar is determined by `min(max_left, max_right) - height[i]`. Instead of precomputing both arrays, use two pointers from each end. Track `left_max` and `right_max` as the pointers converge. Process whichever side has the smaller max, because we know the other side has a wall at least as tall, so the water level at that position is determined by the smaller side.

```html preview title="Trapping Rain Water: Converging Two-Pointer Invariant Explorer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Trapping Rain Water Explorer</title>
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
  .lbl { font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  select, button {
    background: var(--panel-alt); color: var(--ink); border: 1px solid var(--border);
    border-radius: 6px; padding: 4px 9px; font-size: 12px; font-weight: 600; cursor: pointer;
    font-variant-numeric: tabular-nums;
  }
  button:hover, select:hover { border-color: var(--accent); }
  button.primary { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  .scrubber { display: flex; align-items: center; gap: 7px; flex: 1 1 180px; min-width: 150px; margin-left: auto; }
  input[type="range"] { flex: 1; accent-color: var(--accent); cursor: pointer; }
  .step-tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; font-weight: 700; min-width: 68px; text-align: right; font-variant-numeric: tabular-nums; }
  .stage { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px; }
  svg { display: block; width: 100%; height: auto; }
  .bottom { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 11px; }
  .metrics { display: flex; flex-wrap: wrap; gap: 12px; font-variant-numeric: tabular-nums; }
  .mk { font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; display: block; }
  .mv { font-size: 13.5px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .proof-title { font-size: 10.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
  .proof-body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: var(--ink); }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .acc { color: var(--accent); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <span class="lbl">Preset</span>
    <select id="presetSel" aria-label="Elevation preset">
      <option value="0">LC #42 Classic [0,1,0,2,1,0,1,3,2,1,2,1] (6)</option>
      <option value="1">Twin Basins [4,2,0,3,2,5] (9)</option>
      <option value="2">Canyon Wall [3,0,1,0,4,0,2] (10)</option>
      <option value="3">Mountain Peak [1,2,3,4,3,1] (0)</option>
    </select>
    <button type="button" id="firstBtn">|&lt;</button>
    <button type="button" id="prevBtn">&lt; Prev</button>
    <button type="button" id="playBtn" class="primary">Play</button>
    <button type="button" id="nextBtn">Next &gt;</button>
    <button type="button" id="lastBtn">&gt;|</button>
    <div class="scrubber">
      <input type="range" id="stepRange" min="0" max="1" value="0" aria-label="Step scrubber" />
      <span class="step-tag" id="stepLabel">0 / 0</span>
    </div>
  </div>

  <div class="stage">
    <svg id="viz" viewBox="0 0 880 258" width="100%" height="auto" role="img" aria-label="Trapping Rain Water two-pointer elevation and water-level lock diagram"></svg>
  </div>

  <div class="bottom">
    <div class="card">
      <div class="metrics" id="metrics"></div>
    </div>
    <div class="card">
      <div class="proof-title">Water-Level Lock Invariant</div>
      <div class="proof-body" id="proofText"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var presets = [
    [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
    [4, 2, 0, 3, 2, 5],
    [3, 0, 1, 0, 4, 0, 2],
    [1, 2, 3, 4, 3, 1]
  ];
  var heights = presets[0];
  var frames = [];
  var cur = 0;
  var timer = null;

  function buildFrames(arr) {
    var n = arr.length;
    var list = [];
    var l = 0, r = n - 1;
    var lMax = arr[l], rMax = arr[r];
    var water = 0;
    var waterCols = new Array(n).fill(0);
    var settled = new Array(n).fill(false);
    settled[l] = true;
    settled[r] = true;

    list.push({
      l: l, r: r, lMax: lMax, rMax: rMax, prevLMax: lMax, prevRMax: rMax,
      activeIdx: null, side: "init", delta: 0, total: 0,
      waterCols: waterCols.slice(), settled: settled.slice(),
      note: "Init: left=0 (left_max=" + lMax + "), right=" + r + " (right_max=" + rMax + "). Boundary bars hold 0 water."
    });

    while (l < r) {
      var pL = lMax, pR = rMax;
      if (lMax <= rMax) {
        l++;
        lMax = Math.max(lMax, arr[l]);
        var dL = lMax - arr[l];
        water += dL;
        waterCols[l] = dL;
        settled[l] = true;
        list.push({
          l: l, r: r, lMax: lMax, rMax: rMax, prevLMax: pL, prevRMax: pR,
          activeIdx: l, side: "left", delta: dL, total: water,
          waterCols: waterCols.slice(), settled: settled.slice(),
          note: "prev left_max (" + pL + ") <= right_max (" + pR + ") => right wall >= " + pL + " guaranteed! Move L->" + l + ", lock level=" + lMax + ", +" + dL + " water."
        });
      } else {
        r--;
        rMax = Math.max(rMax, arr[r]);
        var dR = rMax - arr[r];
        water += dR;
        waterCols[r] = dR;
        settled[r] = true;
        list.push({
          l: l, r: r, lMax: lMax, rMax: rMax, prevLMax: pL, prevRMax: pR,
          activeIdx: r, side: "right", delta: dR, total: water,
          waterCols: waterCols.slice(), settled: settled.slice(),
          note: "prev left_max (" + pL + ") > right_max (" + pR + ") => left wall > " + pR + " guaranteed! Move R->" + r + ", lock level=" + rMax + ", +" + dR + " water."
        });
      }
    }
    return list;
  }

  function stopPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
      document.getElementById("playBtn").textContent = "Play";
    }
  }

  function render() {
    var f = frames[cur];
    var n = heights.length;
    var maxH = Math.max(4, Math.max.apply(null, heights));
    var svg = document.getElementById("viz");

    var plotL = 52, plotR = 852, plotT = 34, plotB = 208;
    var plotW = plotR - plotL;
    var plotH = plotB - plotT;
    var colStep = plotW / n;
    var barW = Math.min(54, colStep * 0.74);
    var barPad = (colStep - barW) / 2;

    function yOf(val) { return plotB - (val / (maxH + 0.6)) * plotH; }

    var out = [];

    // Unscanned interior highlight (between l and r exclusive)
    if (f.r - f.l > 1) {
      var ux1 = plotL + (f.l + 1) * colStep;
      var ux2 = plotL + f.r * colStep;
      out.push('<rect x="' + ux1 + '" y="' + plotT + '" width="' + (ux2 - ux1) + '" height="' + plotH + '" fill="var(--panel-alt)" opacity="0.7"/>');
      out.push('<text x="' + ((ux1 + ux2) / 2) + '" y="' + (plotT + 13) + '" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--muted)">unscanned [' + (f.l + 1) + '..' + (f.r - 1) + ']</text>');
    }

    // Horizontal elevation gridlines
    for (var g = 0; g <= maxH; g++) {
      var gy = yOf(g);
      out.push('<line x1="' + plotL + '" y1="' + gy + '" x2="' + plotR + '" y2="' + gy + '" stroke="var(--border)" stroke-width="' + (g === 0 ? 1.5 : 0.8) + '" stroke-dasharray="' + (g === 0 ? "" : "3 3") + '"/>');
      out.push('<text x="' + (plotL - 8) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10.5" font-family="monospace" fill="var(--muted)">' + g + '</text>');
    }

    // Bars and confirmed water columns
    for (var i = 0; i < n; i++) {
      var bx = plotL + i * colStep + barPad;
      var h = heights[i];
      var w = f.waterCols[i];
      var by = yOf(h);
      var bh = plotB - by;
      var isActive = f.activeIdx === i;
      var isL = f.l === i;
      var isR = f.r === i;

      // Water column above bar
      if (w > 0) {
        var wy = yOf(h + w);
        var wh = by - wy;
        out.push('<rect x="' + bx + '" y="' + wy + '" width="' + barW + '" height="' + wh + '" fill="var(--accent)" fill-opacity="' + (isActive ? "0.52" : "0.28") + '"/>');
        out.push('<line x1="' + bx + '" y1="' + wy + '" x2="' + (bx + barW) + '" y2="' + wy + '" stroke="var(--accent)" stroke-width="2"/>');
        out.push('<text x="' + (bx + barW / 2) + '" y="' + (wy - 5) + '" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="var(--accent)">+' + w + '</text>');
      }

      // Terrain bar
      var strokeC = isActive ? "var(--accent)" : (isL ? "var(--good)" : (isR ? "var(--warn)" : "var(--border)"));
      var strokeW = (isActive || isL || isR) ? "2" : "1";
      if (h > 0) {
        out.push('<rect x="' + bx + '" y="' + by + '" width="' + barW + '" height="' + bh + '" rx="2" fill="var(--muted)" fill-opacity="' + (f.settled[i] ? "0.48" : "0.24") + '" stroke="' + strokeC + '" stroke-width="' + strokeW + '"/>');
        out.push('<text x="' + (bx + barW / 2) + '" y="' + Math.min(plotB - 5, by + 14) + '" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--ink)">' + h + '</text>');
      } else {
        out.push('<line x1="' + bx + '" y1="' + plotB + '" x2="' + (bx + barW) + '" y2="' + plotB + '" stroke="' + strokeC + '" stroke-width="2.5"/>');
      }

      // X-axis index
      out.push('<text x="' + (bx + barW / 2) + '" y="' + (plotB + 15) + '" text-anchor="middle" font-size="10.5" font-family="monospace" fill="var(--muted)">' + i + '</text>');
    }

    // left_max & right_max reference lines
    var lLineX2 = plotL + (f.l + 1) * colStep;
    var lMaxY = yOf(f.lMax);
    out.push('<line x1="' + plotL + '" y1="' + lMaxY + '" x2="' + lLineX2 + '" y2="' + lMaxY + '" stroke="var(--good)" stroke-width="2" stroke-dasharray="5 3"/>');
    out.push('<rect x="' + (plotL + 4) + '" y="6" width="118" height="20" rx="4" fill="var(--panel-alt)" stroke="var(--good)"/>');
    out.push('<text x="' + (plotL + 63) + '" y="20" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="var(--good)">left_max = ' + f.lMax + '</text>');

    var rLineX1 = plotL + f.r * colStep;
    var rMaxY = yOf(f.rMax);
    out.push('<line x1="' + rLineX1 + '" y1="' + rMaxY + '" x2="' + plotR + '" y2="' + rMaxY + '" stroke="var(--warn)" stroke-width="2" stroke-dasharray="5 3"/>');
    out.push('<rect x="' + (plotR - 126) + '" y="6" width="122" height="20" rx="4" fill="var(--panel-alt)" stroke="var(--warn)"/>');
    out.push('<text x="' + (plotR - 65) + '" y="20" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="var(--warn)">right_max = ' + f.rMax + '</text>');

    // Decision badge at top center
    var badgeTxt = f.l === f.r
      ? "Pointers converged at idx " + f.l + " — Total Trapped Water = " + f.total
      : ("Next compare: left_max (" + f.lMax + ") " + (f.lMax <= f.rMax ? "<=" : ">") + " right_max (" + f.rMax + ")  =>  advance " + (f.lMax <= f.rMax ? "LEFT" : "RIGHT"));
    out.push('<text x="452" y="20" text-anchor="middle" font-size="11.5" font-weight="700" font-family="monospace" fill="var(--ink)">' + badgeTxt + '</text>');

    // L and R pointer badges under indices
    var lx = plotL + f.l * colStep + colStep / 2;
    var rx = plotL + f.r * colStep + colStep / 2;
    if (f.l === f.r) {
      out.push('<rect x="' + (lx - 26) + '" y="229" width="52" height="20" rx="4" fill="var(--accent)"/>');
      out.push('<text x="' + lx + '" y="243" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="#ffffff">L==R</text>');
    } else {
      out.push('<rect x="' + (lx - 20) + '" y="229" width="40" height="20" rx="4" fill="var(--good)"/>');
      out.push('<text x="' + lx + '" y="243" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="#ffffff">L=' + f.l + '</text>');
      out.push('<rect x="' + (rx - 20) + '" y="229" width="40" height="20" rx="4" fill="var(--warn)"/>');
      out.push('<text x="' + rx + '" y="243" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="#ffffff">R=' + f.r + '</text>');
    }

    svg.innerHTML = out.join("");

    document.getElementById("stepRange").max = String(frames.length - 1);
    document.getElementById("stepRange").value = String(cur);
    document.getElementById("stepLabel").textContent = cur + " / " + (frames.length - 1);

    document.getElementById("metrics").innerHTML =
      '<div><span class="mk">Left Ptr</span><span class="mv good">L=' + f.l + ' (h=' + heights[f.l] + ')</span></div>' +
      '<div><span class="mk">Right Ptr</span><span class="mv warn">R=' + f.r + ' (h=' + heights[f.r] + ')</span></div>' +
      '<div><span class="mk">left_max / right_max</span><span class="mv"><span class="good">' + f.lMax + '</span> / <span class="warn">' + f.rMax + '</span></span></div>' +
      '<div><span class="mk">Step Water</span><span class="mv acc">+' + f.delta + '</span></div>' +
      '<div><span class="mk">Total Water</span><span class="mv acc">' + f.total + '</span></div>';

    document.getElementById("proofText").textContent = f.note;
  }

  function loadPreset(idx) {
    stopPlay();
    heights = presets[idx];
    frames = buildFrames(heights);
    cur = Math.min(5, frames.length - 1); // open mid-scan so locked water + invariant are immediately visible
    render();
  }

  document.getElementById("presetSel").addEventListener("change", function() {
    loadPreset(Number(this.value));
  });
  document.getElementById("firstBtn").addEventListener("click", function() { stopPlay(); cur = 0; render(); });
  document.getElementById("prevBtn").addEventListener("click", function() { stopPlay(); if (cur > 0) { cur--; render(); } });
  document.getElementById("nextBtn").addEventListener("click", function() { stopPlay(); if (cur < frames.length - 1) { cur++; render(); } });
  document.getElementById("lastBtn").addEventListener("click", function() { stopPlay(); cur = frames.length - 1; render(); });
  document.getElementById("stepRange").addEventListener("input", function() {
    stopPlay();
    cur = Number(this.value);
    render();
  });
  document.getElementById("playBtn").addEventListener("click", function() {
    if (timer) { stopPlay(); return; }
    if (cur >= frames.length - 1) cur = 0;
    this.textContent = "Pause";
    timer = setInterval(function() {
      if (cur < frames.length - 1) {
        cur++;
        render();
      } else {
        stopPlay();
      }
    }, 650);
  });

  loadPreset(0);
})();
</script>
</body>
</html>
```

### Solution

```python
class Solution:
    def trap(self, height: list[int]) -> int:
        if len(height) < 3:
            return 0

        left, right = 0, len(height) - 1
        left_max, right_max = height[left], height[right]
        water = 0

        while left < right:
            if left_max <= right_max:
                left += 1
                left_max = max(left_max, height[left])
                water += left_max - height[left]
            else:
                right -= 1
                right_max = max(right_max, height[right])
                water += right_max - height[right]

        return water
```

**Time**: O(n) - single pass with converging pointers
**Space**: O(1) - only tracking two max values
**Edge Cases**:

- Fewer than 3 bars: impossible to trap water
- Flat elevation (all same height): no water trapped
- Strictly ascending or descending: no water trapped
- Single peak (mountain shape): water fills both sides
- Valley shape `[3, 0, 3]`: traps 3 units

---

## Summary

| #   | Problem                   | Difficulty | Pattern                       | Time   | Space |
| --- | ------------------------- | ---------- | ----------------------------- | ------ | ----- |
| 125 | Valid Palindrome          | Easy       | Converging pointers           | O(n)   | O(1)  |
| 167 | Two Sum II                | Medium     | Converging on sorted array    | O(n)   | O(1)  |
| 15  | 3Sum                      | Medium     | Sort + fix one + two pointers | O(n^2) | O(1)  |
| 11  | Container With Most Water | Medium     | Greedy converging             | O(n)   | O(1)  |
| 283 | Move Zeroes               | Easy       | Fast/slow partitioning        | O(n)   | O(1)  |
| 42  | Trapping Rain Water       | Hard       | Converging with running max   | O(n)   | O(1)  |
