# Patterns & Cheat Sheet

This is the master reference for DSA interviews. It summarizes every major pattern, when to
use each data structure, Big-O complexities, and Python-specific tips. Keep this open during
practice sessions and review it before interviews.

---

## 1. Pattern Recognition Guide

### 1.1 Sliding Window

**Trigger words:** "contiguous subarray," "substring," "window of size k," "longest/shortest
subarray satisfying..."

**Template:**

```python
def sliding_window(arr, condition):
    left = 0
    window_state = {}
    result = 0

    for right in range(len(arr)):
        # Expand: add arr[right] to window
        update(window_state, arr[right])

        # Contract: while window is invalid
        while not condition(window_state):
            remove(window_state, arr[left])
            left += 1

        # Update result
        result = max(result, right - left + 1)

    return result
```

**Variants:**

- Fixed window size: no contraction needed, slide of size k
- Variable window: expand/contract
- Minimum window: shrink while valid, track minimum

| Problem                          | Window Type    | Time |
| -------------------------------- | -------------- | ---- |
| Max sum subarray of size k       | Fixed          | O(n) |
| Longest substring without repeat | Variable       | O(n) |
| Minimum window substring         | Variable (min) | O(n) |
| Sliding window maximum           | Fixed + deque  | O(n) |

---

### 1.2 Two Pointers

**Trigger words:** "sorted array," "pair with target sum," "remove duplicates," "container,"
"palindrome."

**Patterns:**

```python
# Opposite ends (sorted input)
left, right = 0, len(arr) - 1
while left < right:
    if condition_met:
        return result
    elif need_larger:
        left += 1
    else:
        right -= 1

# Same direction (fast-slow)
slow = 0
for fast in range(len(arr)):
    if condition:
        arr[slow] = arr[fast]
        slow += 1
```

| Problem                   | Pointer Type   | Time   |
| ------------------------- | -------------- | ------ |
| Two Sum (sorted)          | Opposite       | O(n)   |
| Container With Most Water | Opposite       | O(n)   |
| Remove Duplicates         | Same direction | O(n)   |
| Palindrome Check          | Opposite       | O(n)   |
| Merge Sorted Arrays       | Same direction | O(n+m) |

---

### 1.3 Fast-Slow Pointers

**Trigger words:** "cycle detection," "middle of linked list," "palindrome linked list."

```python
slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
    # If they meet: cycle exists
```

| Problem          | Usage                         | Time     |
| ---------------- | ----------------------------- | -------- |
| Detect cycle     | Meet = cycle                  | O(n)     |
| Find cycle start | Reset to head after meeting   | O(n)     |
| Find middle      | When fast ends, slow = middle | O(n)     |
| Happy number     | Cycle in digit sum sequence   | O(log n) |

---

### 1.4 Merge Intervals

**Trigger words:** "overlapping intervals," "merge," "insert interval," "meeting rooms."

```python
intervals.sort(key=lambda x: x[0])
merged = [intervals[0]]

for start, end in intervals[1:]:
    if start <= merged[-1][1]:
        merged[-1][1] = max(merged[-1][1], end)
    else:
        merged.append([start, end])
```

---

### 1.5 Cyclic Sort

**Trigger words:** "numbers in range [0, n]," "missing number," "duplicate in [1, n]."

```python
def cyclic_sort(nums):
    i = 0
    while i < len(nums):
        correct_idx = nums[i]  # where nums[i] should go
        if nums[i] != nums[correct_idx]:
            nums[i], nums[correct_idx] = nums[correct_idx], nums[i]
        else:
            i += 1
```

| Problem          | Find                         | Time |
| ---------------- | ---------------------------- | ---- |
| Missing Number   | `nums[i] != i` after sort    | O(n) |
| Find Duplicate   | `nums[i] != i` during sort   | O(n) |
| Find All Missing | All `i` where `nums[i] != i` | O(n) |

---

### 1.6 Top-K Elements

**Trigger words:** "k largest," "k most frequent," "k closest."

```python
import heapq

# K largest: use min-heap of size k
def top_k(nums, k):
    return heapq.nlargest(k, nums)

# K smallest: use max-heap of size k (negate)
# K most frequent: heap on frequency
```

---

### 1.7 Modified Binary Search

**Trigger words:** "sorted," "rotated sorted," "search for boundary," "minimum that satisfies."

```python
# Standard: left <= right, return mid
# Boundary: left < right, shrink to boundary
# On answer: binary search over solution space
```

---

### 1.8 BFS / DFS Patterns

**Use BFS for:** shortest path (unweighted), level-order, nearest neighbor.
**Use DFS for:** exhaustive search, cycle detection, topological sort, path finding.

```python
# BFS template
from collections import deque
queue = deque([start])
visited = {start}
while queue:
    node = queue.popleft()
    for neighbor in graph[node]:
        if neighbor not in visited:
            visited.add(neighbor)
            queue.append(neighbor)

# DFS template (recursive)
def dfs(node, visited):
    visited.add(node)
    for neighbor in graph[node]:
        if neighbor not in visited:
            dfs(neighbor, visited)
```

---

### 1.9 Subsets / Backtracking

**Trigger words:** "all subsets," "all permutations," "all combinations," "generate all."

```python
def backtrack(start, current):
    result.append(current[:])
    for i in range(start, len(nums)):
        current.append(nums[i])
        backtrack(i + 1, current)
        current.pop()
```

---

### 1.10 Dynamic Programming Identification

**Trigger words:** "minimum cost," "maximum profit," "number of ways," "can you achieve,"
"longest/shortest sequence."

**Decision framework:**

```
Can you make a greedy choice?
  YES -> Greedy (prove exchange argument)
  NO  -> Does it have overlapping subproblems?
    YES -> DP
    NO  -> Divide and conquer / backtracking
```

---

## 2. Data Structure Selection Guide

### When to Use Each Data Structure

| Data Structure     | Use When                              | Python                | Operations                      |
| ------------------ | ------------------------------------- | --------------------- | ------------------------------- |
| Array/List         | Ordered collection, index access      | `list`                | O(1) access, O(n) insert/delete |
| Hash Map           | Key-value lookup, counting            | `dict`, `defaultdict` | O(1) avg lookup/insert          |
| Hash Set           | Membership testing, uniqueness        | `set`                 | O(1) avg lookup/insert          |
| Stack              | LIFO, matching, monotonic problems    | `list`                | O(1) push/pop                   |
| Queue              | FIFO, BFS                             | `deque`               | O(1) append/popleft             |
| Heap               | Top-K, priority scheduling            | `heapq`               | O(log n) push/pop, O(1) peek    |
| Linked List        | Frequent insert/delete at head        | Custom class          | O(1) head insert, O(n) access   |
| Binary Search Tree | Sorted data with dynamic updates      | `sortedcontainers`    | O(log n) ops                    |
| Trie               | Prefix matching, autocomplete         | Custom class          | O(m) per operation              |
| Union-Find         | Connected components, cycle detection | Custom class          | O(alpha(n)) per op              |
| Deque              | Sliding window max/min                | `deque`               | O(1) both ends                  |

---

## 3. Big-O Complexity Reference

### 3.1 Time Complexity Comparison

| Complexity | Name         | Example             | n=1000               |
| ---------- | ------------ | ------------------- | -------------------- |
| O(1)       | Constant     | Hash lookup         | 1                    |
| O(log n)   | Logarithmic  | Binary search       | 10                   |
| O(n)       | Linear       | Single pass         | 1,000                |
| O(n log n) | Linearithmic | Merge sort          | 10,000               |
| O(n^2)     | Quadratic    | Nested loops        | 1,000,000            |
| O(n^3)     | Cubic        | Triple nested loops | 1,000,000,000        |
| O(2^n)     | Exponential  | Subsets             | 10^301               |
| O(n!)      | Factorial    | Permutations        | Astronomically large |

### 3.2 Sorting Algorithms

| Algorithm                | Best        | Average     | Worst       | Space    | Stable |
| ------------------------ | ----------- | ----------- | ----------- | -------- | ------ |
| Timsort (Python default) | O(n)        | O(n log n)  | O(n log n)  | O(n)     | Yes    |
| Merge Sort               | O(n log n)  | O(n log n)  | O(n log n)  | O(n)     | Yes    |
| Quick Sort               | O(n log n)  | O(n log n)  | O(n^2)      | O(log n) | No     |
| Heap Sort                | O(n log n)  | O(n log n)  | O(n log n)  | O(1)     | No     |
| Counting Sort            | O(n+k)      | O(n+k)      | O(n+k)      | O(k)     | Yes    |
| Radix Sort               | O(d\*(n+k)) | O(d\*(n+k)) | O(d\*(n+k)) | O(n+k)   | Yes    |
| Bucket Sort              | O(n+k)      | O(n+k)      | O(n^2)      | O(n)     | Yes    |

### 3.3 Data Structure Operations

| Structure      | Access   | Search   | Insert   | Delete   |
| -------------- | -------- | -------- | -------- | -------- |
| Array          | O(1)     | O(n)     | O(n)     | O(n)     |
| Linked List    | O(n)     | O(n)     | O(1)\*   | O(1)\*   |
| Hash Table     | N/A      | O(1) avg | O(1) avg | O(1) avg |
| BST (balanced) | O(log n) | O(log n) | O(log n) | O(log n) |
| Heap           | N/A      | O(n)     | O(log n) | O(log n) |
| Trie           | N/A      | O(m)     | O(m)     | O(m)     |

\*Given a reference to the node

### 3.4 Graph Algorithms

| Algorithm              | Time               | Space  | Use Case                          |
| ---------------------- | ------------------ | ------ | --------------------------------- |
| BFS                    | O(V+E)             | O(V)   | Shortest path (unweighted)        |
| DFS                    | O(V+E)             | O(V)   | Cycle detection, topo sort        |
| Dijkstra (binary heap) | O((V+E) log V)     | O(V)   | Shortest path (weighted, non-neg) |
| Bellman-Ford           | O(V\*E)            | O(V)   | Shortest path (negative edges)    |
| Floyd-Warshall         | O(V^3)             | O(V^2) | All-pairs shortest path           |
| Kruskal (MST)          | O(E log E)         | O(V)   | Minimum spanning tree             |
| Prim (MST)             | O((V+E) log V)     | O(V)   | Minimum spanning tree (dense)     |
| Topological Sort       | O(V+E)             | O(V)   | Dependency ordering               |
| Union-Find             | O(alpha(n)) per op | O(V)   | Connected components              |

---

## 4. Python-Specific Tips

### 4.1 Collections Module

```python
from collections import (
    defaultdict,   # dict with default factory
    Counter,       # frequency counting
    deque,         # double-ended queue
    OrderedDict,   # dict that remembers insertion order
)

# defaultdict: auto-initialize missing keys
graph = defaultdict(list)
graph['a'].append('b')  # no KeyError

# Counter: frequency counting powerhouse
nums = [1, 2, 2, 3, 3, 3]
count = Counter(nums)           # Counter({3: 3, 2: 2, 1: 1})
count.most_common(2)            # [(3, 3), (2, 2)]
count['missing']                # 0 (not KeyError)
Counter('abc') + Counter('bcd') # Counter({'b': 2, 'c': 2, 'a': 1, 'd': 1})

# deque: O(1) operations on both ends
dq = deque([1, 2, 3])
dq.appendleft(0)  # [0, 1, 2, 3]
dq.popleft()       # 0
dq.rotate(1)       # [3, 1, 2] -- rotate right
dq.rotate(-1)      # [1, 2, 3] -- rotate left
```

### 4.2 heapq Module

```python
import heapq

# Min-heap operations
heap = [3, 1, 4, 1, 5]
heapq.heapify(heap)          # O(n) -- in-place
heapq.heappush(heap, 2)      # O(log n)
smallest = heapq.heappop(heap)  # O(log n)

# Max-heap: negate values
max_heap = [-x for x in [3, 1, 4]]
heapq.heapify(max_heap)
largest = -heapq.heappop(max_heap)  # 4

# Top-K
heapq.nlargest(3, iterable)   # 3 largest
heapq.nsmallest(3, iterable)  # 3 smallest
```

### 4.3 bisect Module

```python
import bisect

# Sorted list operations
arr = [1, 3, 5, 5, 5, 7, 9]

bisect.bisect_left(arr, 5)    # 2 -- leftmost position for 5
bisect.bisect_right(arr, 5)   # 5 -- rightmost position for 5
bisect.bisect(arr, 5)         # 5 -- same as bisect_right

bisect.insort_left(arr, 4)    # insert 4 at position 2
bisect.insort_right(arr, 6)   # insert 6 at position 6
```

### 4.4 itertools Module

```python
from itertools import (
    combinations,    # C(n, k) combinations
    permutations,    # P(n, k) permutations
    product,         # Cartesian product
    accumulate,      # prefix sums
    chain,           # flatten iterables
    groupby,         # group consecutive equal elements
)

list(combinations([1,2,3], 2))  # [(1,2), (1,3), (2,3)]
list(permutations([1,2,3], 2))  # [(1,2), (1,3), (2,1), (2,3), (3,1), (3,2)]
list(accumulate([1,2,3,4]))     # [1, 3, 6, 10] -- prefix sums
```

### 4.5 Useful Builtins and Tricks

```python
# Infinity
float('inf'), float('-inf')

# Divmod
quotient, remainder = divmod(17, 5)  # (3, 2)

# Enumerate with start index
for i, val in enumerate(arr, start=1):
    pass

# Zip for parallel iteration
for a, b in zip(list1, list2):
    pass

# Sorted with key
sorted(arr, key=lambda x: x[1])           # sort by second element
sorted(arr, key=lambda x: (-x[0], x[1]))  # sort by first desc, second asc

# List comprehension with condition
evens = [x for x in range(10) if x % 2 == 0]

# Dictionary comprehension
squares = {x: x*x for x in range(5)}

# Set operations
a = {1, 2, 3}
b = {2, 3, 4}
a & b  # intersection: {2, 3}
a | b  # union: {1, 2, 3, 4}
a - b  # difference: {1}
a ^ b  # symmetric difference: {1, 4}

# String methods
'abc'.isalpha()     # True
'123'.isdigit()     # True
'abc'.isalnum()     # True
'abc def'.split()   # ['abc', 'def']
','.join(['a','b']) # 'a,b'
'abc'[::-1]         # 'cba' -- reverse string

# Default values with get
val = d.get(key, default_value)

# Swap without temp
a, b = b, a

# Min/max with default
min(arr, default=0)

# All/any
all(x > 0 for x in arr)  # True if all positive
any(x > 0 for x in arr)  # True if any positive
```

### 4.6 Recursion Tips

```python
import sys
sys.setrecursionlimit(10000)  # increase for deep recursion

from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

# Clear cache when needed
fib.cache_clear()
```

---

## 5. Problem-Solving Framework

### Step 1: Understand the Problem (2-3 minutes)

- Restate the problem in your own words
- Clarify edge cases: empty input, single element, duplicates, negative numbers
- Ask about constraints: input size, value range, time/space requirements

### Step 2: Identify the Pattern (2-3 minutes)

- What data structure fits naturally?
- What pattern does the problem match?
- Can I reduce it to a known problem?

### Step 3: Plan the Approach (3-5 minutes)

- Write pseudocode or explain the algorithm
- Identify the time and space complexity
- Discuss trade-offs if multiple approaches exist

### Step 4: Code (15-20 minutes)

- Write clean, readable code
- Use meaningful variable names
- Handle edge cases
- Add brief comments for non-obvious logic

### Step 5: Test (3-5 minutes)

- Walk through with a small example
- Test edge cases: empty, single, large
- Verify time and space complexity claims

---

## 6. Decision Tree for Common Problems

```html preview title="Decision Tree for Common Problems"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Decision Tree for Common Problems</title>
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
      max-width: 1332px;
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
    svg { display: block; width: 100%; min-width: 1332px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Decision Tree for Common Problems</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1332 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-patterns-cheatsheet-0-0-title 12-patterns-cheatsheet-0-0-desc">
        <title id="12-patterns-cheatsheet-0-0-title">Decision Tree for Common Problems</title>
        <desc id="12-patterns-cheatsheet-0-0-desc">Architecture diagram for 6. Decision Tree for Common Problems illustrating relationships across Problem Asks For..., Shortest Path / Min Steps - Unweighted -&gt; BFS - Non-negative weights -&gt; Dijkstra - Negative weights -&gt; </desc>
        <defs>
          <pattern id="12-patterns-cheatsheet-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-patterns-cheatsheet-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-patterns-cheatsheet-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-patterns-cheatsheet-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-patterns-cheatsheet-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-patterns-cheatsheet-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 224,138 H 236 Q 244,138 244,130 V 100 Q 244,92 252,92 H 392" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-patterns-cheatsheet-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 224,159 H 252 Q 260,159 260,167 V 196 Q 260,204 268,204 H 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-patterns-cheatsheet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,180 H 268 Q 276,180 276,188 V 300 Q 276,308 284,308 H 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-patterns-cheatsheet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,200 H 284 Q 292,200 292,208 V 364 Q 292,372 300,372 H 632 Q 640,372 640,364 V 104 Q 640,96 648,96 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-patterns-cheatsheet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,220 H 270 a 6,6 0 0,1 12,0 H 300 Q 308,220 308,228 V 380 Q 308,388 316,388 H 648 Q 656,388 656,380 V 216 Q 656,208 664,208 H 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-patterns-cheatsheet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,241 H 270 a 6,6 0 0,1 12,0 H 286 a 6,6 0 0,1 12,0 H 316 Q 324,241 324,249 V 396 Q 324,404 332,404 H 664 Q 672,404 672,396 V 324 Q 672,316 680,316 H 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-patterns-cheatsheet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,262 H 270 a 6,6 0 0,1 12,0 H 286 a 6,6 0 0,1 12,0 H 302 a 6,6 0 0,1 12,0 H 332 Q 340,262 340,270 V 412 Q 340,420 348,420 H 964 Q 972,420 972,412 V 204 Q 972,196 980,196 H 1044" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-patterns-cheatsheet-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,138 H 236 Q 244,138 244,130 V 100 Q 244,92 252,92 H 392"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Problem Asks For...">
          <rect class="dd-mask" x="48" y="112" width="176" height="176" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="112" width="176" height="176" rx="20" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="136" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Problem Asks For...</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Shortest Path / Min Steps, Find / Count Subarrays, Find Pairs / Triplet">
          <rect class="dd-mask" x="392" y="56" width="224" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="56" width="224" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="504" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shortest Path / Min Steps</text>
          <text class="dd-txt-muted" x="504" y="100" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Unweighted -&gt; BFS · -</text>
          <text class="dd-txt-muted" x="504" y="113" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Non-negative weights -&gt; Dijkstra…</text>
          <rect class="dd-mask" x="388" y="164" width="228" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="164" width="228" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="502" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Find / Count Subarrays</text>
          <text class="dd-txt-muted" x="502" y="208" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Contiguous -&gt; Sliding Window · -</text>
          <text class="dd-txt-muted" x="502" y="221" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sum == K -&gt; Prefix Sum + Hash Map…</text>
          <rect class="dd-mask" x="388" y="272" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="272" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="504" y="298" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Find Pairs / Triplets</text>
          <text class="dd-txt-muted" x="504" y="316" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Sorted -&gt; Two Pointers · - Unsorted</text>
          <text class="dd-txt-muted" x="504" y="329" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">-&gt; Hash Map · - Target sum -&gt; Sort +…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Optimization (Min / Max / Count), String Matching, Sorted Data &amp; Top-K">
          <rect class="dd-mask" x="728" y="48" width="216" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="48" width="216" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="836" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optimization (Min / Max /</text>
          <text class="dd-txt-ink" x="836" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Count)</text>
          <text class="dd-txt-muted" x="836" y="107" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Greedy property -&gt; Greedy · -</text>
          <text class="dd-txt-muted" x="836" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Overlapping subproblems -&gt; DP…</text>
          <rect class="dd-mask" x="720" y="172" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="720" y="172" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="836" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">String Matching</text>
          <text class="dd-txt-muted" x="836" y="216" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Exact -&gt; Hash Map / Two Pointers ·</text>
          <text class="dd-txt-muted" x="836" y="229" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Prefix / Wildcard -&gt; Trie (+ DFS)…</text>
          <rect class="dd-mask" x="720" y="280" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="720" y="280" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="836" y="306" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sorted Data &amp; Top-K</text>
          <text class="dd-txt-muted" x="836" y="324" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Search -&gt; Binary Search · - Dynamic</text>
          <text class="dd-txt-muted" x="836" y="337" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">insert/delete -&gt; BST · - Merge K / S…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Graphs &amp; Combinatorics">
          <rect class="dd-mask" x="1044" y="164" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1044" y="164" width="232" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1160" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graphs &amp; Combinatorics</text>
          <text class="dd-txt-muted" x="1160" y="208" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Connected components -&gt; Union-Find</text>
          <text class="dd-txt-muted" x="1160" y="221" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/ BFS / DFS · - Dependencies -&gt; Topo…</text>
        </g>
        <line class="dd-rule" x1="40" y1="488" x2="1292" y2="488" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="504" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="516" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="516" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="516" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 7. Quick Complexity Reference

### Interview Constraint Guidelines

| Input Size (n)  | Expected Complexity                   | Common Patterns                        |
| --------------- | ------------------------------------- | -------------------------------------- |
| n <= 10         | O(n!), O(2^n)                         | Backtracking, brute force              |
| n <= 20         | O(2^n), O(n \* 2^n)                   | Bitmask DP, backtracking               |
| n <= 100        | O(n^3)                                | Floyd-Warshall, interval DP            |
| n <= 1,000      | O(n^2)                                | DP, nested loops                       |
| n <= 10,000     | O(n^2) possible, O(n log n) preferred | Sort-based, DP                         |
| n <= 100,000    | O(n log n)                            | Sort, binary search, heap              |
| n <= 1,000,000  | O(n) or O(n log n)                    | Hash map, two pointers, sliding window |
| n <= 10,000,000 | O(n)                                  | Linear scan, counting sort             |
| n > 10^8        | O(log n), O(1)                        | Math, binary search on answer          |

### Space Complexity Guidelines

| Approach              | Space           | Notes                   |
| --------------------- | --------------- | ----------------------- |
| In-place modification | O(1)            | Modify input directly   |
| Two pointers          | O(1)            | Constant extra space    |
| Hash set/map          | O(n)            | Trading space for time  |
| Recursion             | O(h) or O(n)    | Call stack depth        |
| DP table              | O(n) or O(n\*m) | Often reducible to O(n) |
| BFS queue             | O(w) or O(n)    | Width of tree/graph     |
| Sorting (Timsort)     | O(n)            | Python's built-in sort  |
