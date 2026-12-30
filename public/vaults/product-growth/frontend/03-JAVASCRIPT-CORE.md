# JavaScript Core Concepts

## Overview

JavaScript is the foundation of every frontend interview. Even if the role is "React Developer," interviewers will probe your understanding of the language itself -- closures, the event loop, prototypal inheritance, asynchronous patterns, and the `this` keyword. These concepts are tested because they reveal whether you truly understand the code you write or merely copy patterns from documentation.

This guide covers the topics that appear most frequently in interviews, with emphasis on the _why_ behind each concept, not just the _what_. Understanding these fundamentals will make you more effective at debugging, optimizing, and architecting JavaScript applications.

---

## Core Concepts

### Closures

A closure is a function that retains access to its lexical scope even when executed outside that scope. Every function in JavaScript creates a closure.

```javascript
function createCounter(initialValue) {
  let count = initialValue;

  return {
    increment() {
      return ++count;
    },
    decrement() {
      return --count;
    },
    getCount() {
      return count;
    },
  };
}

const counter = createCounter(0);
counter.increment(); // 1
counter.increment(); // 2
counter.getCount(); // 2

// 'count' is not accessible directly -- it is enclosed
// The returned methods "close over" the variable
```

#### Practical Uses of Closures

```javascript
// 1. Data privacy (module pattern)
function createWallet(balance) {
  // 'balance' is private, only accessible through the returned interface
  return {
    deposit(amount) {
      if (amount <= 0) throw new Error('Amount must be positive');
      balance += amount;
      return balance;
    },
    getBalance() {
      return balance;
    },
  };
}

// 2. Function factories
function createMultiplier(factor) {
  return (number) => number * factor;
}
const double = createMultiplier(2);
const triple = createMultiplier(3);
double(5); // 10
triple(5); // 15

// 3. Memoization
function memoize(fn) {
  const cache = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}

const expensiveCalc = memoize((n) => {
  // Simulate expensive computation
  let result = 0;
  for (let i = 0; i < n; i++) result += Math.sqrt(i);
  return result;
});
```

#### The Classic Closure Trap

```javascript
// PROBLEM: All callbacks share the same 'i'
for (var i = 0; i < 5; i++) {
  setTimeout(() => {
    // When this runs, the loop is done. i = 5 for all callbacks.
  }, 100);
}
// Logs: 5, 5, 5, 5, 5

// FIX 1: Use let (block scoping)
for (let i = 0; i < 5; i++) {
  setTimeout(() => {
    // Each iteration gets its own 'i'
  }, 100);
}
// Logs: 0, 1, 2, 3, 4

// FIX 2: IIFE (pre-ES6)
for (var i = 0; i < 5; i++) {
  (function (j) {
    setTimeout(() => {
      // 'j' is a new variable per iteration
    }, 100);
  })(i);
}
```

### Scope Chain and Hoisting

JavaScript has three types of scope: global, function, and block. When a variable is referenced, the engine searches up the scope chain from the current scope to the global scope.

#### Hoisting

Hoisting is JavaScript's behavior of moving declarations to the top of their scope during compilation.

```javascript
// What you write:
greet('Alice');

function greet(name) {
  return `Hello, ${name}`;
}

// What the engine sees (conceptually):
function greet(name) {
  return `Hello, ${name}`;
}
greet('Alice'); // Works: function declarations are fully hoisted
```

```javascript
// var is hoisted (declaration only, not initialization)
console.log(x); // undefined (not ReferenceError)
var x = 10;

// let and const are hoisted but NOT initialized (Temporal Dead Zone)
console.log(y); // ReferenceError: Cannot access 'y' before initialization
let y = 20;

// The TDZ exists from the start of the block until the declaration
{
  // TDZ for 'z' starts here
  const fn = () => z; // OK: not called yet
  // TDZ continues...
  let z = 30; // TDZ ends
  fn(); // 30: works now
}
```

#### Scope Types

```javascript
// Global scope
var globalVar = 'global';

function outer() {
  // Function scope
  var functionVar = 'function';

  if (true) {
    // Block scope (let and const only)
    let blockLet = 'block-let';
    const blockConst = 'block-const';
    var blockVar = 'still-function-scoped'; // var ignores block scope
  }

  console.log(blockVar); // "still-function-scoped"
  console.log(blockLet); // ReferenceError
}
```

### Prototypal Inheritance

JavaScript uses prototypal inheritance, not classical inheritance. Every object has an internal `[[Prototype]]` link to another object, forming a prototype chain.

```javascript
// Object.create: explicit prototype chain
const animal = {
  speak() {
    return `${this.name} makes a sound.`;
  },
};

const dog = Object.create(animal);
dog.name = 'Rex';
dog.bark = function () {
  return `${this.name} barks!`;
};

dog.speak(); // "Rex makes a sound." (inherited from animal)
dog.bark(); // "Rex barks!" (own method)

// Prototype chain: dog -> animal -> Object.prototype -> null
```

#### ES6 Classes (Syntactic Sugar)

```javascript
class Animal {
  constructor(name) {
    this.name = name;
  }

  speak() {
    return `${this.name} makes a sound.`;
  }
}

class Dog extends Animal {
  constructor(name, breed) {
    super(name); // MUST call super before using 'this'
    this.breed = breed;
  }

  bark() {
    return `${this.name} barks!`;
  }

  // Override parent method
  speak() {
    return `${this.name} barks loudly!`;
  }
}

const rex = new Dog('Rex', 'Labrador');
rex.speak(); // "Rex barks loudly!"
rex.bark(); // "Rex barks!"

// Under the hood, this is still prototypal:
// rex -> Dog.prototype -> Animal.prototype -> Object.prototype -> null
rex instanceof Dog; // true
rex instanceof Animal; // true
```

#### Prototype Chain Lookup

```javascript
const obj = { a: 1 };

// Property lookup walks the chain
obj.a; // 1 (found on obj itself)
obj.toString(); // "[object Object]" (found on Object.prototype)
obj.nonExistent; // undefined (reached null, not found)

// hasOwnProperty vs. in
obj.hasOwnProperty('a'); // true
obj.hasOwnProperty('toString'); // false
'a' in obj; // true
'toString' in obj; // true (checks prototype chain)
```

### The `this` Keyword

`this` in JavaScript is determined by _how a function is called_, not where it is defined (with one exception: arrow functions).

#### Rules of `this` (in order of precedence)

```javascript
// 1. new binding: this = new object
function Person(name) {
  this.name = name; // this = newly created object
}
const alice = new Person('Alice');

// 2. Explicit binding: call, apply, bind
function greet() {
  return `Hello, ${this.name}`;
}
const user = { name: 'Bob' };
greet.call(user); // "Hello, Bob"
greet.apply(user); // "Hello, Bob"
const bound = greet.bind(user);
bound(); // "Hello, Bob"

// 3. Implicit binding: method call (dot notation)
const obj = {
  name: 'Charlie',
  greet() {
    return `Hello, ${this.name}`;
  },
};
obj.greet(); // "Hello, Charlie"

// 4. Default binding: standalone function call
function standalone() {
  return this; // global object (or undefined in strict mode)
}
standalone();

// 5. Arrow functions: lexical this (inherits from enclosing scope)
const team = {
  name: 'Engineering',
  members: ['Alice', 'Bob'],
  listMembers() {
    // Arrow function inherits 'this' from listMembers()
    return this.members.map((member) => `${member} from ${this.name}`);
  },
};
team.listMembers(); // ["Alice from Engineering", "Bob from Engineering"]
```

#### Common `this` Pitfalls

```javascript
// PROBLEM: Lost context when extracting a method
const obj = {
  name: 'Dave',
  greet() {
    return `Hello, ${this.name}`;
  },
};
const fn = obj.greet;
fn(); // "Hello, undefined" (default binding)

// FIX: bind the method
const boundFn = obj.greet.bind(obj);
boundFn(); // "Hello, Dave"

// PROBLEM: this in event handlers
class Button {
  constructor(label) {
    this.label = label;
  }
  handleClick() {
    // 'this' is the DOM element, not the Button instance
  }
}
const btn = new Button('Submit');
// element.addEventListener("click", btn.handleClick);  // wrong this

// FIX 1: Arrow function in class field
class ButtonFixed {
  constructor(label) {
    this.label = label;
  }
  handleClick = () => {
    // Arrow function: 'this' is always the instance
  };
}

// FIX 2: Bind in constructor
class ButtonFixed2 {
  constructor(label) {
    this.label = label;
    this.handleClick = this.handleClick.bind(this);
  }
  handleClick() {
    // Now 'this' is the instance
  }
}
```

### The Event Loop

JavaScript is single-threaded. The event loop is the mechanism that allows asynchronous operations by coordinating the call stack, the task queues, and the microtask queue.

```html preview title="The Event Loop"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Event Loop</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The Event Loop</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 396" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-javascript-core-0-0-title 03-javascript-core-0-0-desc">
        <title id="03-javascript-core-0-0-title">The Event Loop</title>
        <desc id="03-javascript-core-0-0-desc">Architecture diagram for The Event Loop illustrating relationships across Call Stack (Executes synchronous code, one frame at a time), Event Loop 1. Execute all code on Call Stack 2. Drain ENTIRE Microtask Queue 3. Rende</desc>
        <defs>
          <pattern id="03-javascript-core-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-javascript-core-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-javascript-core-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-javascript-core-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-javascript-core-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-javascript-core-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 210,132 V 144 Q 210,152 218,152 H 417 Q 425,152 425,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-javascript-core-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 472,132 V 164 Q 472,168 476,168 H 476 Q 480,168 480,172 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-javascript-core-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 742,132 V 176 Q 742,184 734,184 H 543 Q 535,184 535,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-javascript-core-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 210,132 V 144 Q 210,152 218,152 H 417 Q 425,152 425,160 V 228"/>
        <rect class="dd-mask" x="488" y="192" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="201" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DRAINED COMPLET…</text>
        <rect class="dd-mask" x="588" y="165" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="638" y="174" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ONE TASK PER TI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Call Stack, Microtask Queue, Macrotask (Task) Queue">
          <rect class="dd-mask" x="104" y="48" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="104" y="48" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="112" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="126" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="210" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Call Stack</text>
          <text class="dd-txt-muted" x="210" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Executes synchronous code, one</text>
          <text class="dd-txt-muted" x="210" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">frame at a time)</text>
          <rect class="dd-mask" x="356" y="48" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="48" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Microtask Queue</text>
          <text class="dd-txt-muted" x="472" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Promise.then / catch / finally · -</text>
          <text class="dd-txt-muted" x="472" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">queueMicrotask() · - MutationObserve…</text>
          <rect class="dd-mask" x="628" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="48" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="742" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Macrotask (Task) Queue</text>
          <text class="dd-txt-muted" x="742" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- setTimeout / setInterval · - I/O</text>
          <text class="dd-txt-muted" x="742" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">callbacks · - UI rendering events</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Event Loop">
          <rect class="dd-mask" x="364" y="228" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="228" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="234" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Loop</text>
          <text class="dd-txt-muted" x="480" y="285" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1. Execute all code on Call Stack ·</text>
          <text class="dd-txt-muted" x="480" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2. Drain ENTIRE Microtask Queue · 3.…</text>
          <text class="dd-wm-accent" x="588" y="306" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="344" x2="920" y2="344" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="360" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="372" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="380" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="372" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="380" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

_Note: `requestAnimationFrame` runs before the next repaint, which is between macrotask cycles._

#### Microtasks vs. Macrotasks

```javascript
console.log('1: synchronous');

setTimeout(() => {
  console.log('2: macrotask (setTimeout)');
}, 0);

Promise.resolve().then(() => {
  console.log('3: microtask (Promise.then)');
});

queueMicrotask(() => {
  console.log('4: microtask (queueMicrotask)');
});

console.log('5: synchronous');

// Output order:
// 1: synchronous
// 5: synchronous
// 3: microtask (Promise.then)
// 4: microtask (queueMicrotask)
// 2: macrotask (setTimeout)
```

#### Why This Matters

```javascript
// Microtasks can starve the event loop
function badIdea() {
  Promise.resolve().then(badIdea);
  // This creates an infinite microtask loop
  // The browser NEVER gets to render or process macrotasks
  // The page freezes
}

// Use macrotasks for non-urgent work
function processLargeArray(items) {
  let index = 0;
  function processChunk() {
    const end = Math.min(index + 100, items.length);
    for (; index < end; index++) {
      // Process item
    }
    if (index < items.length) {
      setTimeout(processChunk, 0); // Yield to the event loop
    }
  }
  processChunk();
}
```

### Promises and Async/Await

#### Promise States

A Promise is in one of three states:

- **Pending**: Initial state, not yet resolved or rejected
- **Fulfilled**: Operation completed successfully
- **Rejected**: Operation failed

```javascript
// Creating a Promise
const fetchUser = (id) => {
  return new Promise((resolve, reject) => {
    if (!id) {
      reject(new Error('User ID is required'));
      return;
    }
    // Simulate async operation
    setTimeout(() => {
      resolve({ id, name: 'Alice' });
    }, 1000);
  });
};

// Consuming with .then/.catch
fetchUser(1)
  .then((user) => {
    return fetchProfile(user.id); // Returns another Promise
  })
  .then((profile) => {
    // Handle profile
  })
  .catch((error) => {
    // Handles errors from ANY step in the chain
  })
  .finally(() => {
    // Always runs, regardless of success or failure
  });
```

#### Async/Await

```javascript
// Async/await is syntactic sugar over Promises
async function getUserProfile(id) {
  try {
    const user = await fetchUser(id);
    const profile = await fetchProfile(user.id);
    return { ...user, ...profile };
  } catch (error) {
    throw new Error(`Failed to load profile: ${error.message}`);
  }
}

// Parallel execution
async function loadDashboard(userId) {
  // WRONG: Sequential (slow)
  const user = await fetchUser(userId);
  const posts = await fetchPosts(userId);
  const notifications = await fetchNotifications(userId);
  // Total time: sum of all three

  // CORRECT: Parallel (fast)
  const [user2, posts2, notifications2] = await Promise.all([
    fetchUser(userId),
    fetchPosts(userId),
    fetchNotifications(userId),
  ]);
  // Total time: max of the three
}
```

#### Promise Combinators

```javascript
// Promise.all: resolves when ALL resolve, rejects if ANY rejects
const results = await Promise.all([p1, p2, p3]);

// Promise.allSettled: waits for ALL to settle (resolve or reject)
const outcomes = await Promise.allSettled([p1, p2, p3]);
// outcomes: [
//   { status: "fulfilled", value: ... },
//   { status: "rejected", reason: ... },
//   { status: "fulfilled", value: ... }
// ]

// Promise.race: resolves/rejects with the FIRST to settle
const fastest = await Promise.race([p1, p2, p3]);

// Promise.any: resolves with the FIRST to fulfill (ignores rejections)
const firstSuccess = await Promise.any([p1, p2, p3]);
// Throws AggregateError only if ALL reject
```

### Generators

Generators are functions that can pause execution and resume later, yielding multiple values over time.

```javascript
function* range(start, end, step = 1) {
  for (let i = start; i < end; i += step) {
    yield i;
  }
}

const gen = range(0, 10, 2);
gen.next(); // { value: 0, done: false }
gen.next(); // { value: 2, done: false }
gen.next(); // { value: 4, done: false }

// Iterate with for...of
for (const num of range(0, 5)) {
  // 0, 1, 2, 3, 4
}

// Spread into array
const numbers = [...range(0, 5)]; // [0, 1, 2, 3, 4]
```

#### Generators for Lazy Evaluation

```javascript
// Infinite sequence (only generates values on demand)
function* fibonacci() {
  let a = 0;
  let b = 1;
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

// Take first N values
function take(n, iterable) {
  const result = [];
  for (const item of iterable) {
    result.push(item);
    if (result.length === n) break;
  }
  return result;
}

take(8, fibonacci()); // [0, 1, 1, 2, 3, 5, 8, 13]
```

#### Async Generators

```javascript
async function* fetchPages(url) {
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(`${url}?page=${page}`);
    const data = await response.json();
    yield data.items;
    hasMore = data.hasNextPage;
    page++;
  }
}

// Consume with for-await-of
async function getAllItems(url) {
  const allItems = [];
  for await (const items of fetchPages(url)) {
    allItems.push(...items);
  }
  return allItems;
}
```

### WeakMap and WeakSet

`WeakMap` and `WeakSet` hold _weak_ references to their keys/values, allowing garbage collection when there are no other references.

```javascript
// WeakMap: keys must be objects, keys are weakly held
const metadata = new WeakMap();

function processElement(element) {
  // Store metadata about a DOM element
  metadata.set(element, {
    clickCount: 0,
    lastInteraction: Date.now(),
  });
}

// When the DOM element is removed and no other references exist,
// the WeakMap entry is automatically garbage collected.
// This prevents memory leaks.

// WeakSet: values must be objects, weakly held
const visited = new WeakSet();

function trackVisit(user) {
  if (visited.has(user)) return;
  visited.add(user);
  // Process first visit
}
```

#### Key Differences from Map/Set

| Feature            | Map/Set         | WeakMap/WeakSet   |
| ------------------ | --------------- | ----------------- |
| Keys/Values        | Any type        | Objects only      |
| Enumerable         | Yes (iterable)  | No (not iterable) |
| `.size`            | Yes             | No                |
| Garbage collection | Prevents GC     | Allows GC         |
| Use case           | General storage | Metadata, caching |

### Proxy and Reflect

`Proxy` creates a wrapper around an object that intercepts fundamental operations. `Reflect` provides methods that correspond 1:1 with Proxy traps.

```javascript
const handler = {
  get(target, property, receiver) {
    if (property in target) {
      return Reflect.get(target, property, receiver);
    }
    throw new Error(`Property "${String(property)}" does not exist`);
  },

  set(target, property, value, receiver) {
    if (typeof value !== 'number') {
      throw new TypeError(`Expected number, got ${typeof value}`);
    }
    return Reflect.set(target, property, value, receiver);
  },

  deleteProperty(target, property) {
    if (property.startsWith('_')) {
      throw new Error('Cannot delete private properties');
    }
    return Reflect.deleteProperty(target, property);
  },
};

const scores = new Proxy({}, handler);
scores.math = 95; // OK
scores.math; // 95
scores.english = 'A'; // TypeError: Expected number
scores.physics; // Error: Property "physics" does not exist
```

#### Practical Proxy Use Cases

```javascript
// 1. Observable objects (reactive systems)
function makeObservable(target, onChange) {
  return new Proxy(target, {
    set(obj, prop, value, receiver) {
      const oldValue = obj[prop];
      const result = Reflect.set(obj, prop, value, receiver);
      if (oldValue !== value) {
        onChange(prop, value, oldValue);
      }
      return result;
    },
  });
}

const state = makeObservable({ count: 0 }, (prop, newVal, oldVal) => {
  // Re-render or notify subscribers
});

// 2. Validation
function withValidation(target, schema) {
  return new Proxy(target, {
    set(obj, prop, value) {
      if (schema[prop]) {
        const isValid = schema[prop](value);
        if (!isValid) throw new Error(`Invalid value for ${String(prop)}`);
      }
      return Reflect.set(obj, prop, value);
    },
  });
}
```

### Modules: ESM vs. CommonJS

```javascript
// ===== ES Modules (ESM) =====
// Static imports (hoisted, analyzed at compile time)
import { useState, useEffect } from 'react';
import defaultExport from './module.js';
import * as utils from './utils.js';

// Named exports
export function add(a, b) {
  return a + b;
}
export const PI = 3.14159;

// Default export
export default class Calculator {}

// Dynamic import (lazy loading)
const module = await import('./heavy-module.js');

// ===== CommonJS (CJS) =====
// Dynamic requires (evaluated at runtime)
const fs = require('fs');
const { join } = require('path');

// Exports
module.exports = function add(a, b) {
  return a + b;
};
module.exports = { add, subtract };
exports.helper = function () {};
```

#### Key Differences

| Feature          | ESM                        | CommonJS                           |
| ---------------- | -------------------------- | ---------------------------------- |
| Syntax           | `import` / `export`        | `require()` / `module.exports`     |
| Loading          | Static (compile-time)      | Dynamic (runtime)                  |
| Binding          | Live bindings (reference)  | Value copy (snapshot)              |
| Top-level `this` | `undefined`                | `module.exports`                   |
| Tree-shakeable   | Yes                        | No (dynamic, hard to analyze)      |
| Async            | Supports top-level `await` | Synchronous only                   |
| Circular deps    | Handled (live bindings)    | Partial (snapshot at require time) |
| Browser support  | Native                     | Needs bundler                      |

---

## Common Interview Questions

### 1. "Explain closures and give a practical use case."

**Answer**: A closure is formed when a function retains access to variables from its outer (enclosing) scope, even after the outer function has returned. This happens because JavaScript functions carry a reference to their lexical environment.

Practical example -- a rate limiter:

```javascript
function createRateLimiter(maxCalls, windowMs) {
  const calls = [];

  return function rateLimited(fn) {
    const now = Date.now();
    // Remove calls outside the time window
    while (calls.length > 0 && calls[0] <= now - windowMs) {
      calls.shift();
    }
    if (calls.length >= maxCalls) {
      throw new Error('Rate limit exceeded');
    }
    calls.push(now);
    return fn();
  };
}

const limiter = createRateLimiter(5, 1000); // 5 calls per second
```

### 2. "What is the output of this code and why?"

```javascript
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
```

**Answer**: It logs `3, 3, 3`. Because `var` is function-scoped (not block-scoped), there is only one `i` variable shared across all iterations. By the time the setTimeout callbacks execute (after the loop completes), `i` is `3`. Using `let` instead of `var` would create a new `i` for each iteration, logging `0, 1, 2`.

### 3. "Explain the difference between `==` and `===`."

**Answer**: `===` (strict equality) compares value and type without coercion. `==` (loose equality) performs type coercion before comparison using a complex set of rules.

```javascript
0 == ''; // true  (both coerce to 0)
0 === ''; // false (number vs string)
null == undefined; // true  (special case in the spec)
null === undefined; // false (different types)
NaN == NaN; // false (NaN is not equal to anything)
NaN === NaN; // false

// Always use === unless you specifically need coercion
// The one acceptable use of == is checking for null/undefined:
if (value == null) {
  // Matches both null and undefined (and nothing else)
}
```

### 4. "What is the event loop? Explain the execution order."

```javascript
console.log('A');

setTimeout(() => console.log('B'), 0);

Promise.resolve()
  .then(() => console.log('C'))
  .then(() => console.log('D'));

console.log('E');
```

**Answer**: Output is `A, E, C, D, B`.

1. `A` logs immediately (synchronous)
2. `setTimeout` callback is added to the macrotask queue
3. `Promise.then` callbacks are added to the microtask queue
4. `E` logs immediately (synchronous)
5. Call stack is empty; event loop drains microtask queue: `C` then `D`
6. Event loop picks next macrotask: `B`

### 5. "How does `this` work in arrow functions vs. regular functions?"

**Answer**: Regular functions determine `this` based on how they are called (dynamic binding). Arrow functions capture `this` from their enclosing lexical scope at the time they are defined (lexical binding). Arrow functions cannot have their `this` changed with `call`, `apply`, or `bind`.

```javascript
const obj = {
  value: 42,
  regular() {
    return this.value; // this = obj (implicit binding)
  },
  arrow: () => {
    return this.value; // this = enclosing scope (likely global/undefined)
  },
  delayed() {
    setTimeout(function () {
      // this = global (default binding in setTimeout)
    }, 100);
    setTimeout(() => {
      // this = obj (lexical, inherited from delayed())
    }, 100);
  },
};
```

### 6. "Implement Promise.all from scratch."

```javascript
function promiseAll(promises) {
  return new Promise((resolve, reject) => {
    const results = [];
    let settledCount = 0;
    const promiseArray = Array.from(promises);

    if (promiseArray.length === 0) {
      resolve([]);
      return;
    }

    promiseArray.forEach((promise, index) => {
      Promise.resolve(promise)
        .then((value) => {
          results[index] = value;
          settledCount++;
          if (settledCount === promiseArray.length) {
            resolve(results);
          }
        })
        .catch(reject); // First rejection rejects the whole Promise
    });
  });
}
```

### 7. "What is the Temporal Dead Zone?"

**Answer**: The Temporal Dead Zone (TDZ) is the period between entering a scope and the point where a `let` or `const` variable is declared. During this period, accessing the variable throws a `ReferenceError`. This prevents the confusing behavior of `var` hoisting where variables are `undefined` before their declaration.

```javascript
{
  // TDZ starts
  typeof myVar; // ReferenceError (not undefined!)
  // TDZ continues...
  let myVar = 10; // TDZ ends
  typeof myVar; // "number"
}

// Compare with var:
{
  typeof myVar; // "undefined" (hoisted, no TDZ)
  var myVar = 10;
}
```

### 8. "Explain prototypal inheritance. How is it different from classical inheritance?"

**Answer**: In classical inheritance (Java, C++), classes are blueprints that create instances. Inheritance creates a copy of the parent class structure. In JavaScript's prototypal inheritance, objects inherit directly from other objects via the prototype chain. There is no copying -- objects delegate to their prototype at runtime.

Key differences:

- **No classes**: ES6 `class` is syntactic sugar over prototypes
- **Dynamic**: You can modify prototypes at runtime and all instances reflect the change
- **Delegation, not copying**: Property lookups walk the chain until found or `null`
- **Multiple inheritance**: Not supported natively (but achievable via mixins)

---

## Code Examples

### Implementing Debounce with Leading/Trailing Options

```javascript
function debounce(fn, delay, options = {}) {
  const { leading = false, trailing = true } = options;
  let timeoutId = null;
  let lastArgs = null;

  function debounced(...args) {
    const isFirstCall = timeoutId === null;

    lastArgs = args;
    clearTimeout(timeoutId);

    if (leading && isFirstCall) {
      fn.apply(this, args);
    }

    timeoutId = setTimeout(() => {
      if (trailing && lastArgs) {
        fn.apply(this, lastArgs);
      }
      timeoutId = null;
      lastArgs = null;
    }, delay);
  }

  debounced.cancel = () => {
    clearTimeout(timeoutId);
    timeoutId = null;
    lastArgs = null;
  };

  return debounced;
}

// Usage
const search = debounce((query) => fetch(`/api/search?q=${query}`), 300, {
  leading: false,
  trailing: true,
});
```

### Event Emitter (Pub/Sub Pattern)

```javascript
function createEventEmitter() {
  const listeners = new Map();

  return {
    on(event, callback) {
      if (!listeners.has(event)) {
        listeners.set(event, new Set());
      }
      listeners.get(event).add(callback);

      // Return unsubscribe function
      return () => {
        listeners.get(event).delete(callback);
      };
    },

    once(event, callback) {
      const unsubscribe = this.on(event, (...args) => {
        unsubscribe();
        callback(...args);
      });
      return unsubscribe;
    },

    emit(event, ...args) {
      const eventListeners = listeners.get(event);
      if (!eventListeners) return;
      for (const callback of eventListeners) {
        callback(...args);
      }
    },

    off(event, callback) {
      const eventListeners = listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
      }
    },
  };
}

const emitter = createEventEmitter();
const unsub = emitter.on('data', (payload) => {
  // Handle data
});
emitter.emit('data', { id: 1, name: 'test' });
unsub(); // Clean up
```

### Deep Equality Check

```javascript
function deepEqual(a, b) {
  // Same reference or both primitives with same value
  if (a === b) return true;

  // If either is null/undefined or not an object
  if (a == null || b == null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return false;

  // Handle Date
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  // Handle RegExp
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.toString() === b.toString();
  }

  // Handle Arrays
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);

  if (keysA.length !== keysB.length) return false;

  return keysA.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key])
  );
}
```

### Async Retry with Exponential Backoff

```javascript
async function retry(fn, options = {}) {
  const {
    maxAttempts = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    backoffFactor = 2,
    shouldRetry = () => true,
  } = options;

  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts || !shouldRetry(error, attempt)) {
        throw error;
      }

      const delay = Math.min(
        baseDelay * Math.pow(backoffFactor, attempt - 1),
        maxDelay
      );
      // Add jitter to prevent thundering herd
      const jitter = delay * 0.1 * Math.random();

      await new Promise((resolve) => setTimeout(resolve, delay + jitter));
    }
  }

  throw lastError;
}

// Usage
const data = await retry(
  () =>
    fetch('/api/data').then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }),
  {
    maxAttempts: 3,
    baseDelay: 1000,
    shouldRetry: (error) => !error.message.includes('401'),
  }
);
```

---

## Gotchas & Edge Cases

### 1. typeof Quirks

```javascript
typeof null; // "object"    (historical bug, never fixed)
typeof undefined; // "undefined"
typeof NaN; // "number"    (NaN is a numeric type)
typeof []; // "object"    (arrays are objects)
typeof function () {}; // "function"  (special case)

// Use these for reliable type checking:
Array.isArray([]); // true
Number.isNaN(NaN); // true
Object.prototype.toString.call(null); // "[object Null]"
```

### 2. Floating Point Precision

```javascript
0.1 + 0.2 === 0.3; // false (0.30000000000000004)

// Fix: compare with epsilon
Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON; // true

// Or use integer arithmetic
(0.1 * 10 + 0.2 * 10) / 10 === 0.3; // true
```

### 3. Implicit Coercion Surprises

```javascript
[] + []              // ""       (both coerce to empty string)
[] + {}              // "[object Object]"
{} + []              // 0        ({} is parsed as empty block, +[] = 0)
true + true          // 2
"5" - 3              // 2        (- only works with numbers)
"5" + 3              // "53"     (+ prefers string concatenation)
```

### 4. Arguments Object vs. Rest Parameters

```javascript
function classic() {
  // arguments is array-like, NOT an array
  arguments.forEach; // undefined
  const arr = Array.from(arguments); // convert to real array
}

// Prefer rest parameters
function modern(...args) {
  // args is a real array
  args.forEach((arg) => {
    /* works */
  });
}

// Arrow functions do NOT have their own arguments
const arrow = () => {
  arguments; // refers to enclosing function's arguments (or ReferenceError)
};
```

### 5. Object Property Order

```javascript
const obj = { 2: 'b', 1: 'a', c: 'c', a: 'a' };
Object.keys(obj);
// ["1", "2", "c", "a"]
// Integer-like keys are sorted numerically FIRST,
// then string keys in insertion order
```

### 6. Promise Error Handling Gaps

```javascript
// PROBLEM: Unhandled rejection
async function fetchData() {
  const data = await fetch('/api'); // If this throws, nothing catches it
  return data.json();
}
fetchData(); // No .catch(), no try/catch around the call

// PROBLEM: Swallowed errors in Promise.all
const results = await Promise.all([
  fetch('/api/a'),
  fetch('/api/b'), // If this rejects, we lose the result of /api/a
]);

// FIX: Use Promise.allSettled when you need all results
const outcomes = await Promise.allSettled([fetch('/api/a'), fetch('/api/b')]);
const successes = outcomes
  .filter((o) => o.status === 'fulfilled')
  .map((o) => o.value);
```

### 7. Symbols Are Not Enumerable by Default

```javascript
const sym = Symbol('id');
const obj = { [sym]: 123, name: 'Alice' };

Object.keys(obj); // ["name"]     (no symbol)
JSON.stringify(obj); // '{"name":"Alice"}'  (no symbol)
Object.getOwnPropertySymbols(obj); // [Symbol(id)]
Reflect.ownKeys(obj); // ["name", Symbol(id)]  (everything)
```

---

## Quick Reference

### Equality Comparison Table

| Expression            | `==`  | `===` | `Object.is()` |
| --------------------- | ----- | ----- | ------------- |
| `NaN` vs `NaN`        | false | false | **true**      |
| `+0` vs `-0`          | true  | true  | **false**     |
| `null` vs `undefined` | true  | false | false         |
| `""` vs `false`       | true  | false | false         |
| `""` vs `0`           | true  | false | false         |
| `"0"` vs `false`      | true  | false | false         |

### Array Method Cheat Sheet

| Method              | Returns              | Mutates? | Purpose                                    |
| ------------------- | -------------------- | -------- | ------------------------------------------ |
| `map()`             | New array            | No       | Transform each element                     |
| `filter()`          | New array            | No       | Select elements by condition               |
| `reduce()`          | Single value         | No       | Accumulate to one value                    |
| `forEach()`         | undefined            | No       | Side effects only                          |
| `find()`            | Element or undefined | No       | First match                                |
| `findIndex()`       | Index or -1          | No       | Index of first match                       |
| `some()`            | boolean              | No       | At least one matches                       |
| `every()`           | boolean              | No       | All match                                  |
| `flat()`            | New array            | No       | Flatten nested arrays                      |
| `flatMap()`         | New array            | No       | Map then flatten (1 level)                 |
| `sort()`            | Same array           | **Yes**  | Sort in place                              |
| `splice()`          | Removed items        | **Yes**  | Add/remove elements                        |
| `push()/pop()`      | Length/element       | **Yes**  | Add/remove from end                        |
| `shift()/unshift()` | Element/length       | **Yes**  | Add/remove from start                      |
| `toSorted()`        | New array            | No       | Sort without mutation (ES2023)             |
| `toSpliced()`       | New array            | No       | Splice without mutation (ES2023)           |
| `with()`            | New array            | No       | Replace at index without mutation (ES2023) |

### `this` Binding Rules (Precedence Order)

| Rule        | Example        | `this` Value                            |
| ----------- | -------------- | --------------------------------------- |
| 1. `new`    | `new Foo()`    | New object                              |
| 2. Explicit | `fn.call(obj)` | `obj`                                   |
| 3. Implicit | `obj.fn()`     | `obj`                                   |
| 4. Default  | `fn()`         | `globalThis` (or `undefined` in strict) |
| 5. Arrow    | `() => {}`     | Enclosing scope's `this`                |

### Promise Combinator Reference

| Combinator           | Resolves When  | Rejects When  | Use Case         |
| -------------------- | -------------- | ------------- | ---------------- |
| `Promise.all`        | All fulfill    | Any rejects   | All-or-nothing   |
| `Promise.allSettled` | All settle     | Never         | Get all outcomes |
| `Promise.race`       | First settles  | First settles | Timeout pattern  |
| `Promise.any`        | First fulfills | All reject    | First success    |

### ES6+ Feature Reference

| Feature                   | Version | Example                        |
| ------------------------- | ------- | ------------------------------ | --- | ---- |
| Arrow functions           | ES6     | `(x) => x * 2`                 |
| Template literals         | ES6     | `` `Hello ${name}` ``          |
| Destructuring             | ES6     | `const { a, b } = obj`         |
| Spread/Rest               | ES6     | `[...arr]`, `(...args)`        |
| Promises                  | ES6     | `new Promise((resolve) => {})` |
| Classes                   | ES6     | `class Foo extends Bar {}`     |
| Modules                   | ES6     | `import / export`              |
| `let`/`const`             | ES6     | Block-scoped variables         |
| Symbols                   | ES6     | `Symbol("id")`                 |
| async/await               | ES2017  | `async function() { await p }` |
| Optional chaining         | ES2020  | `obj?.prop?.method?.()`        |
| Nullish coalescing        | ES2020  | `value ?? fallback`            |
| Logical assignment        | ES2021  | `a ??= b`, `a                  |     | = b` |
| Top-level await           | ES2022  | `await import("./mod.js")`     |
| `structuredClone`         | ES2022  | `structuredClone(obj)`         |
| Array grouping            | ES2024  | `Object.groupBy(arr, fn)`      |
| `toSorted/toSpliced/with` | ES2023  | Immutable array methods        |
