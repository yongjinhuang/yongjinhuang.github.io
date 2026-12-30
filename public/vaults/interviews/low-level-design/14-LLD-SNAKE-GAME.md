# Design a Snake Game

The Snake game is a popular LLD interview question that tests your ability to model a game loop,
use efficient data structures (deque for the snake body), implement collision detection, and
apply the State and Command patterns. It is deceptively simple -- the core is small, but there
are many edge cases around direction handling, food placement, and game state transitions.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [State Machine](#3-state-machine)
4. [Core Implementation](#4-core-implementation)
5. [Food and Scoring](#5-food-and-scoring)
6. [Command Pattern for Replay](#6-command-pattern-for-replay)
7. [Terminal UI with Curses](#7-terminal-ui-with-curses)
8. [Interview Walkthrough](#8-interview-walkthrough)
9. [Common Follow-Up Questions](#9-common-follow-up-questions)
10. [Gotchas](#10-gotchas)
11. [Quick Reference](#11-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement         | Details                                             |
| --- | ------------------- | --------------------------------------------------- |
| F1  | Game board          | Grid of configurable width and height               |
| F2  | Snake movement      | Moves one cell per tick in the current direction    |
| F3  | Direction control   | Up, down, left, right; prevent 180-degree turns     |
| F4  | Food spawning       | Random placement on empty cells (not on snake body) |
| F5  | Growth              | Snake grows by one segment when eating food         |
| F6  | Collision detection | Game over on wall hit or self-intersection          |
| F7  | Score tracking      | Points per food eaten, speed increases with score   |
| F8  | Game states         | Playing, Paused, GameOver                           |
| F9  | Move history        | Record all moves for replay                         |

### Non-Functional Requirements

| #   | Requirement                                        |
| --- | -------------------------------------------------- |
| NF1 | O(1) snake movement (deque: add head, remove tail) |
| NF2 | O(1) self-collision check (set of body positions)  |
| NF3 | Extensible for new food types and power-ups        |

### Clarifying Questions to Ask

- "What happens at the board edges?" (Game over -- wall collision)
- "Does the snake speed up over time?" (Yes, speed increases every N points)
- "Can there be multiple food items at once?" (Start with one, extend to multiple)
- "Is there a pause feature?" (Yes)

---

## 2. Class Diagram

```html preview title="Class Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Class Diagram</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">UML Class · Interviews</p>
    <h1>Class Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1088" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="14-lld-snake-game-0-0-title 14-lld-snake-game-0-0-desc">
        <title id="14-lld-snake-game-0-0-title">Class Diagram</title>
        <desc id="14-lld-snake-game-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across Direction, GameState, Position, Food and 4 related components.</desc>
        <defs>
          <pattern id="14-lld-snake-game-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="14-lld-snake-game-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="14-lld-snake-game-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="14-lld-snake-game-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="14-lld-snake-game-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="14-lld-snake-game-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="14-lld-snake-game-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#14-lld-snake-game-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 494,288 V 300 Q 494,308 502,308 H 804 Q 812,308 812,316 V 540 Q 812,548 804,548 H 328 Q 320,548 320,556 V 608" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 434,288 V 316 Q 434,324 442,324 H 460 Q 468,324 468,332 V 428" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 524,288 V 332 Q 524,340 532,340 H 820 Q 828,340 828,348 V 556 Q 828,564 820,564 H 584 Q 576,564 576,572 V 664" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 464,288 V 348 Q 464,356 472,356 H 688 Q 696,356 696,364 V 428" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 404,288 V 364 Q 404,372 396,372 H 240 Q 232,372 232,380 V 416" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 350,792 V 804 Q 350,812 358,812 H 572 Q 580,812 580,820 V 896" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 290,792 V 820 Q 290,828 298,828 H 336 Q 344,828 344,836 V 872" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#14-lld-snake-game-0-0-arrow-open)"/>
        <rect class="dd-mask" x="248" y="872" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="872" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="916" x2="440" y2="916" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="344" y="887" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="344" y="905" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Direction</text>
        <text class="dd-txt-ink" x="260" y="932" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UP</text>
        <text class="dd-txt-ink" x="260" y="950" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DOWN</text>
        <text class="dd-txt-ink" x="260" y="968" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">LEFT</text>
        <text class="dd-txt-ink" x="260" y="986" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">RIGHT</text>
        <rect class="dd-mask" x="136" y="416" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="416" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="460" x2="328" y2="460" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="232" y="431" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="232" y="449" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GameState</text>
        <text class="dd-txt-ink" x="148" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PLAYING</text>
        <text class="dd-txt-ink" x="148" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PAUSED</text>
        <text class="dd-txt-ink" x="148" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">GAME_OVER</text>
        <rect class="dd-mask" x="480" y="896" width="192" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="896" width="192" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="932" x2="672" y2="932" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="576" y="919" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Position</text>
        <text class="dd-txt-ink" x="492" y="948" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int row</text>
        <text class="dd-txt-ink" x="492" y="966" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int col</text>
        <rect class="dd-mask" x="368" y="428" width="192" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="428" width="192" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="464" x2="560" y2="464" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="464" y="451" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Food</text>
        <text class="dd-txt-ink" x="380" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Position position</text>
        <text class="dd-txt-ink" x="380" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int points</text>
        <rect class="dd-mask" x="600" y="428" width="192" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="428" width="192" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="464" x2="792" y2="464" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="696" y="451" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MoveCommand</text>
        <text class="dd-txt-ink" x="612" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Direction direction</text>
        <text class="dd-txt-ink" x="612" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int timestamp</text>
        <rect class="dd-mask" x="224" y="608" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="224" y="608" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="224" y1="644" x2="416" y2="644" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="320" y="631" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snake</text>
        <text class="dd-txt-ink" x="236" y="660" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Deque&lt;Position&gt; body</text>
        <text class="dd-txt-ink" x="236" y="678" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Set&lt;Position&gt; body_set</text>
        <text class="dd-txt-ink" x="236" y="696" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Direction direction</text>
        <line class="dd-rule" x1="224" y1="706" x2="416" y2="706" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="236" y="722" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+head() Position</text>
        <text class="dd-txt-ink" x="236" y="740" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+move(grew)</text>
        <text class="dd-txt-ink" x="236" y="758" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+change_direction(new_dir)</text>
        <text class="dd-txt-ink" x="236" y="776" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+collides_with_self() bool</text>
        <rect class="dd-mask" x="456" y="664" width="240" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="456" y="664" width="240" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="456" y1="700" x2="696" y2="700" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="576" y="687" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FoodSpawner</text>
        <text class="dd-txt-ink" x="468" y="716" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+spawn(board_w, board_h, snake) Food</text>
        <rect class="dd-mask" x="368" y="48" width="192" height="240" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="48" width="192" height="240" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="84" x2="560" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="464" y="71" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GameEngine</text>
        <text class="dd-txt-ink" x="380" y="100" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int board_width</text>
        <text class="dd-txt-ink" x="380" y="118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int board_height</text>
        <text class="dd-txt-ink" x="380" y="136" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Snake snake</text>
        <text class="dd-txt-ink" x="380" y="154" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Food food</text>
        <text class="dd-txt-ink" x="380" y="172" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int score</text>
        <line class="dd-rule" x1="368" y1="182" x2="560" y2="182" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="380" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+tick()</text>
        <text class="dd-txt-ink" x="380" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+change_direction(dir)</text>
        <text class="dd-txt-ink" x="380" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+pause()</text>
        <text class="dd-txt-ink" x="380" y="252" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+resume()</text>
        <text class="dd-txt-ink" x="380" y="270" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+replay()</text>
        <line class="dd-rule" x1="40" y1="1036" x2="920" y2="1036" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1052" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1062" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1070" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1062" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1070" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. State Machine

```html preview title="State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>State Machine</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 484" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="14-lld-snake-game-1-1-title 14-lld-snake-game-1-1-desc">
        <title id="14-lld-snake-game-1-1-title">State Machine</title>
        <desc id="14-lld-snake-game-1-1-desc">State Machine diagram for 3. State Machine illustrating relationships across [start], PLAYING, PAUSED, GAME_OVER.</desc>
        <defs>
          <pattern id="14-lld-snake-game-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="14-lld-snake-game-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="14-lld-snake-game-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="14-lld-snake-game-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="14-lld-snake-game-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#14-lld-snake-game-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 496,64 V 76 Q 496,84 504,84 H 527 Q 535,84 535,92 V 160" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#14-lld-snake-game-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 477,224 V 236 Q 477,244 469,244 H 435 Q 427,244 427,252 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-lld-snake-game-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 381,336 V 268 Q 381,260 373,260 H 316 Q 308,260 308,252 V 108 Q 308,100 316,100 H 457 Q 465,100 465,108 V 160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-lld-snake-game-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 523,224 V 268 Q 523,276 531,276 H 611 Q 619,276 619,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-lld-snake-game-1-1-arrow)"/>
        <path class="dd-line-link" d="M 573,336 V 300 Q 573,292 565,292 H 433 a 6,6 0 0,0 -12,0 H 387 a 6,6 0 0,0 -12,0 H 300 Q 292,292 292,284 V 124 Q 292,116 300,116 H 302 a 6,6 0 0,1 12,0 H 459 a 6,6 0 0,1 12,0 H 492 Q 500,116 500,124 V 160" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#14-lld-snake-game-1-1-arrow-link)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 496,64 V 76 Q 496,84 504,84 H 527 Q 535,84 535,92 V 160"/>
        <rect class="dd-mask" x="435" y="284" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="461" y="293" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAUSE()</text>
        <rect class="dd-mask" x="316" y="174" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="344" y="183" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESUME()</text>
        <rect class="dd-mask" x="521" y="257" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="571" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COLLISION (WALL…</text>
        <rect class="dd-mask" x="367" y="273" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="399" y="282" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTART()</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="496" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: PLAYING">
          <rect class="dd-mask" x="424" y="160" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="160" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="166" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="450" y="175" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="203" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PLAYING</text>
          <text class="dd-wm-accent" x="568" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: PAUSED, GAME_OVER">
          <rect class="dd-mask" x="328" y="336" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="336" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="354" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="404" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAUSED</text>
          <rect class="dd-mask" x="520" y="336" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="336" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="528" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="546" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="596" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GAME_OVER</text>
        </g>
        <line class="dd-rule" x1="40" y1="432" x2="920" y2="432" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="448" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="460" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="460" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

**Transitions:**

| From      | Event               | To        | Action                 |
| --------- | ------------------- | --------- | ---------------------- |
| PLAYING   | Tick (no collision) | PLAYING   | Move snake, check food |
| PLAYING   | Tick (collision)    | GAME_OVER | Record final score     |
| PLAYING   | Pause               | PAUSED    | Freeze game loop       |
| PAUSED    | Resume              | PLAYING   | Continue game loop     |
| GAME_OVER | Restart             | PLAYING   | Reset board and snake  |

---

## 4. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from collections import deque
import random
import time


class Direction(Enum):
    UP = (-1, 0)
    DOWN = (1, 0)
    LEFT = (0, -1)
    RIGHT = (0, 1)

    @property
    def opposite(self) -> "Direction":
        opposites = {
            Direction.UP: Direction.DOWN,
            Direction.DOWN: Direction.UP,
            Direction.LEFT: Direction.RIGHT,
            Direction.RIGHT: Direction.LEFT,
        }
        return opposites[self]


class GameState(Enum):
    PLAYING = "playing"
    PAUSED = "paused"
    GAME_OVER = "game_over"


@dataclass(frozen=True)
class Position:
    row: int
    col: int

    def move(self, direction: Direction) -> "Position":
        dr, dc = direction.value
        return Position(self.row + dr, self.col + dc)

    def __str__(self) -> str:
        return f"({self.row}, {self.col})"


@dataclass(frozen=True)
class MoveCommand:
    """Records a single move for replay."""
    direction: Direction
    timestamp: float
    ate_food: bool = False
```

### Snake

```python
class Snake:
    """The snake is a deque of positions.

    The head is at the front (index 0). Moving appends a new head and
    removes the tail -- both O(1) operations on a deque. A set mirrors
    the body for O(1) collision checks.
    """

    def __init__(self, start: Position, length: int = 3,
                 direction: Direction = Direction.RIGHT):
        self._direction = direction
        self._last_tick_direction = direction
        self._self_collision = False
        self._body: deque[Position] = deque()
        self._body_set: set[Position] = set()

        # Build initial snake going left from start position
        for i in range(length):
            pos = Position(start.row, start.col - i)
            self._body.append(pos)
            self._body_set.add(pos)

    @property
    def head(self) -> Position:
        return self._body[0]

    @property
    def body(self) -> deque[Position]:
        return self._body

    @property
    def body_set(self) -> set[Position]:
        return self._body_set

    @property
    def direction(self) -> Direction:
        return self._direction

    @property
    def last_tick_direction(self) -> Direction:
        return self._last_tick_direction

    @property
    def length(self) -> int:
        return len(self._body)

    def change_direction(self, new_direction: Direction) -> bool:
        """Change direction. Validates against last_tick_direction so rapid
        two-key inputs within one tick cannot cause a 180-degree reversal."""
        if new_direction == self._last_tick_direction.opposite:
            return False
        self._direction = new_direction
        return True

    def next_head_position(self) -> Position:
        return self.head.move(self._direction)

    def move(self, grew: bool = False) -> None:
        """Move one step. When not growing, vacate the tail BEFORE checking
        new_head so moving into the cell just vacated by the tail is valid."""
        new_head = self.next_head_position()

        if not grew:
            removed_tail = self._body.pop()
            self._body_set.discard(removed_tail)

        self._self_collision = new_head in self._body_set
        self._body.appendleft(new_head)
        self._body_set.add(new_head)
        self._last_tick_direction = self._direction

    def collides_with_self(self) -> bool:
        """Check if the head occupies the same cell as any remaining body segment."""
        return self._self_collision

    def occupies(self, pos: Position) -> bool:
        return pos in self._body_set

    def reset(self, start: Position, length: int = 3,
              direction: Direction = Direction.RIGHT) -> None:
        self._direction = direction
        self._last_tick_direction = direction
        self._self_collision = False
        self._body.clear()
        self._body_set.clear()
        for i in range(length):
            pos = Position(start.row, start.col - i)
            self._body.append(pos)
            self._body_set.add(pos)
```

### Food and Spawner

```python
@dataclass(frozen=True)
class Food:
    position: Position
    points: int = 10

    def __str__(self) -> str:
        return f"Food({self.position}, {self.points}pts)"


class FoodSpawner:
    """Spawns food on a random empty cell."""

    def __init__(self, board_width: int, board_height: int):
        self._width = board_width
        self._height = board_height

    def spawn(self, snake: Snake) -> Food | None:
        """Place food on a random cell not occupied by the snake.

        Returns None if the board is completely full (snake wins).
        """
        empty_cells = [
            Position(r, c)
            for r in range(self._height)
            for c in range(self._width)
            if not snake.occupies(Position(r, c))
        ]
        if not empty_cells:
            return None

        position = random.choice(empty_cells)
        return Food(position=position, points=10)
```

### Game Engine

```python
class GameEngine:
    """Main game orchestrator. Manages the game loop, state transitions,
    collision detection, and move history."""

    BASE_SPEED = 0.3          # Seconds per tick at score 0
    SPEED_INCREMENT = 0.02    # Seconds faster per food eaten
    MIN_SPEED = 0.05          # Fastest possible tick

    def __init__(self, width: int = 20, height: int = 15):
        self._width = width
        self._height = height
        self._spawner = FoodSpawner(width, height)
        self._snake = Snake(Position(height // 2, width // 2))
        self._food: Food | None = None
        self._score = 0
        self._state = GameState.PLAYING
        self._move_history: list[MoveCommand] = []
        self._tick_count = 0

        self._food = self._spawner.spawn(self._snake)

    @property
    def width(self) -> int:
        return self._width

    @property
    def height(self) -> int:
        return self._height

    @property
    def snake(self) -> Snake:
        return self._snake

    @property
    def food(self) -> Food | None:
        return self._food

    @property
    def score(self) -> int:
        return self._score

    @property
    def state(self) -> GameState:
        return self._state

    @property
    def tick_speed(self) -> float:
        """Current tick interval in seconds. Gets faster as score increases."""
        speed = self.BASE_SPEED - (self._score // 10) * self.SPEED_INCREMENT
        return max(speed, self.MIN_SPEED)

    @property
    def move_history(self) -> list[MoveCommand]:
        return list(self._move_history)

    def change_direction(self, direction: Direction) -> bool:
        """Change snake direction. Only valid in PLAYING state."""
        if self._state != GameState.PLAYING:
            return False
        return self._snake.change_direction(direction)

    def tick(self) -> str:
        """Advance the game by one step. Returns a status message."""
        if self._state != GameState.PLAYING:
            return f"Game is {self._state.value}. Score: {self._score}"

        self._tick_count += 1
        next_head = self._snake.next_head_position()

        # Check wall collision
        if not self._is_within_bounds(next_head):
            self._state = GameState.GAME_OVER
            self._record_move(ate_food=False)
            return f"Game Over! Hit wall at {next_head}. Score: {self._score}"

        # Check if food is at the next position (before moving)
        ate_food = self._food is not None and next_head == self._food.position

        # Move snake
        self._snake.move(grew=ate_food)

        # Check self collision (after moving)
        if self._snake.collides_with_self():
            self._state = GameState.GAME_OVER
            self._record_move(ate_food=False)
            return f"Game Over! Hit self at {next_head}. Score: {self._score}"

        # Handle food
        if ate_food:
            self._score += self._food.points
            self._food = self._spawner.spawn(self._snake)
            if self._food is None:
                self._state = GameState.GAME_OVER
                return f"You Win! Board full. Score: {self._score}"

        self._record_move(ate_food=ate_food)
        return f"Tick {self._tick_count}. Score: {self._score}"

    def pause(self) -> str:
        if self._state == GameState.PLAYING:
            self._state = GameState.PAUSED
            return "Game paused."
        return f"Cannot pause from state: {self._state.value}"

    def resume(self) -> str:
        if self._state == GameState.PAUSED:
            self._state = GameState.PLAYING
            return "Game resumed."
        return f"Cannot resume from state: {self._state.value}"

    def restart(self) -> str:
        self._snake.reset(Position(self._height // 2, self._width // 2))
        self._score = 0
        self._state = GameState.PLAYING
        self._move_history = []
        self._tick_count = 0
        self._food = self._spawner.spawn(self._snake)
        return "Game restarted."

    def render(self) -> str:
        """Render the board as an ASCII string."""
        # Build empty grid
        grid = [["." for _ in range(self._width)] for _ in range(self._height)]

        # Place food
        if self._food is not None:
            fp = self._food.position
            grid[fp.row][fp.col] = "*"

        # Place snake body
        for pos in self._snake.body:
            grid[pos.row][pos.col] = "#"

        # Place snake head
        head = self._snake.head
        grid[head.row][head.col] = "@"

        # Build border
        border = "+" + "-" * self._width + "+"
        lines = [border]
        for row in grid:
            lines.append("|" + "".join(row) + "|")
        lines.append(border)
        lines.append(f"Score: {self._score}  State: {self._state.value}  "
                     f"Speed: {self.tick_speed:.2f}s")
        return "\n".join(lines)

    def _is_within_bounds(self, pos: Position) -> bool:
        return 0 <= pos.row < self._height and 0 <= pos.col < self._width

    def _record_move(self, ate_food: bool) -> None:
        command = MoveCommand(
            direction=self._snake.direction,
            timestamp=time.time(),
            ate_food=ate_food,
        )
        self._move_history = [*self._move_history, command]
```

---

## 5. Food and Scoring

The food spawner avoids placing food on the snake body by building a list of empty cells
and choosing randomly. The scoring system awards 10 points per food item.

```
Speed Progression:

Score    Tick Speed (seconds)
  0      0.30s
 10      0.28s
 20      0.26s
 50      0.20s
100      0.10s
150      0.05s (minimum)

Formula: speed = max(0.05, 0.30 - (score // 10) * 0.02)
```

**Food placement efficiency:** Building the empty cell list is O(W \* H) per spawn. For a
typical 20x15 board (300 cells), this is negligible. For very large boards, you could
maintain a running set of occupied cells and sample randomly until hitting an empty cell.

---

## 6. Command Pattern for Replay

The `MoveCommand` records each direction + timestamp + whether food was eaten. This enables
full game replay by re-executing the command sequence.

```python
class GameReplay:
    """Replays a recorded game from move history."""

    def __init__(self, width: int, height: int, commands: list[MoveCommand]):
        self._engine = GameEngine(width, height)
        self._commands = commands
        self._current_index = 0

    def step(self) -> str | None:
        """Execute the next recorded command. Returns render or None if done."""
        if self._current_index >= len(self._commands):
            return None

        command = self._commands[self._current_index]
        self._engine.change_direction(command.direction)
        result = self._engine.tick()
        self._current_index += 1
        return self._engine.render()

    def replay_all(self) -> list[str]:
        """Execute all commands and return all frames."""
        frames = []
        while True:
            frame = self.step()
            if frame is None:
                break
            frames.append(frame)
        return frames

    @property
    def is_complete(self) -> bool:
        return self._current_index >= len(self._commands)
```

### Usage

```python
# Play a game
engine = GameEngine(20, 15)
engine.change_direction(Direction.DOWN)
for _ in range(5):
    engine.tick()
engine.change_direction(Direction.RIGHT)
for _ in range(3):
    engine.tick()

# Save history and replay
history = engine.move_history
replay = GameReplay(20, 15, history)
frames = replay.replay_all()
for frame in frames:
    print(frame)
    print()
```

---

## 7. Terminal UI with Curses

A bonus implementation using Python's `curses` library for a playable terminal version.

```python
import curses


def run_snake_game(stdscr) -> None:
    """Run the Snake game in a terminal using curses."""
    curses.curs_set(0)          # Hide cursor
    stdscr.nodelay(True)        # Non-blocking input
    stdscr.timeout(300)         # Initial refresh rate (ms)

    max_y, max_x = stdscr.getmaxyx()
    board_w = min(40, max_x - 2)
    board_h = min(20, max_y - 4)
    engine = GameEngine(board_w, board_h)

    key_map = {
        curses.KEY_UP: Direction.UP,
        curses.KEY_DOWN: Direction.DOWN,
        curses.KEY_LEFT: Direction.LEFT,
        curses.KEY_RIGHT: Direction.RIGHT,
        ord("w"): Direction.UP,
        ord("s"): Direction.DOWN,
        ord("a"): Direction.LEFT,
        ord("d"): Direction.RIGHT,
    }

    while True:
        # Handle input
        key = stdscr.getch()

        if key == ord("q"):
            break
        elif key == ord("p"):
            if engine.state == GameState.PLAYING:
                engine.pause()
            elif engine.state == GameState.PAUSED:
                engine.resume()
        elif key == ord("r") and engine.state == GameState.GAME_OVER:
            engine.restart()
        elif key in key_map and engine.state == GameState.PLAYING:
            engine.change_direction(key_map[key])

        # Tick the game
        if engine.state == GameState.PLAYING:
            engine.tick()

        # Render
        stdscr.clear()
        render_output = engine.render()
        for i, line in enumerate(render_output.split("\n")):
            if i < max_y - 1:
                stdscr.addstr(i, 0, line[:max_x - 1])

        # Controls help
        help_y = board_h + 3
        if help_y < max_y - 1:
            stdscr.addstr(help_y, 0,
                          "Controls: WASD/Arrows=Move  P=Pause  R=Restart  Q=Quit")

        stdscr.refresh()

        # Adjust speed based on score
        timeout_ms = int(engine.tick_speed * 1000)
        stdscr.timeout(timeout_ms)


# To run: curses.wrapper(run_snake_game)
```

**How the curses UI works:**

1. `stdscr.nodelay(True)` makes `getch()` non-blocking so the game loop runs continuously.
2. `stdscr.timeout(ms)` controls the tick rate, which decreases as the score increases.
3. The key map translates both arrow keys and WASD to `Direction` enums.
4. The game engine is completely decoupled from rendering -- `engine.render()` returns a plain
   string that curses displays.

---

## 8. Interview Walkthrough

### Step 1: Clarify (3 min)

- "Grid size?" (Configurable, default 20x15)
- "Wall collision behavior?" (Game over, not wrap-around)
- "Speed progression?" (Faster every 10 points)
- "Need a UI or just the engine?" (Engine + ASCII render, mention curses as bonus)

### Step 2: Design (5 min)

Draw the class diagram. Key insight: the Snake is a deque (O(1) head/tail operations) paired
with a set (O(1) collision checks). Separate the GameEngine from rendering.

### Step 3: Implement (25 min)

Start with Position, Direction, Snake. Add GameEngine with tick(). Then food spawning and
collision detection. Render last.

### Step 4: Discuss (5 min)

Command pattern for replay. Curses UI. Power-ups and obstacles as extensions.

---

## 9. Common Follow-Up Questions

### "How would you add obstacles?"

Add a `set[Position]` for obstacles in `GameEngine`. Collision with an obstacle is treated
the same as a wall. Obstacles are avoided during food placement.

### "How would you add power-ups?"

Create a `PowerUp` base class with subclasses like `SpeedBoost`, `ScoreMultiplier`, and
`Shrink`. Each power-up has a duration and an `apply(engine)` method. Spawn power-ups
alongside food with lower probability.

### "How would you add multiplayer?"

Two snakes on the same board. Each snake has its own direction and move input. Collision
with the other snake is game over for the collider. Use separate input handlers (e.g.,
WASD for player 1, arrows for player 2).

### "How would you handle wrap-around walls?"

Instead of returning GAME_OVER on wall collision, wrap the position: `new_row % height`,
`new_col % width`. This is a one-line change in `_is_within_bounds` or in `next_head_position`.

### "How would you implement an AI snake?"

Use BFS/A\* to find the shortest path from the snake head to the food, avoiding the body
and walls. For a smarter AI, also consider trapping (ensure a path to the tail exists after
eating the food).

---

## 10. Gotchas

- **180-degree turn kills instantly.** If the snake is moving RIGHT and the player presses
  UP then LEFT within a single tick, validating against the pending `direction` instead of
  `last_tick_direction` would allow a 180-degree reversal into the neck. Always validate
  `change_direction` against `last_tick_direction`.

- **Self-collision detection timing.** When `not grew`, always pop and discard the vacated
  tail _before_ checking `new_head` against `_body_set` and adding `new_head`. Otherwise,
  moving onto the cell just vacated by the tail falsely triggers a collision and corrupts
  `_body_set` when `discard(removed_tail)` deletes the new head.

- **Food on snake body.** The spawner must exclude all cells occupied by the snake. Without
  this, food can appear under the snake and be "eaten" without the player seeing it.

- **Deque vs list for the body.** Using a list requires O(n) to prepend the head or remove
  the tail. A deque provides O(1) for both `appendleft` and `pop`. This matters as the snake
  grows long.

- **Speed increases are subtle.** The tick speed formula must have a minimum bound. Without
  `MIN_SPEED`, the game becomes unplayable at high scores.

- **Replay requires seeded randomness.** The `GameReplay` creates a new engine with different
  random food placement. For exact replay, either record food positions in the command log or
  seed the random generator. The `ate_food` flag in `MoveCommand` helps, but the food position
  itself is not recorded in this simplified version.

---

## 11. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Position (frozen)          | Immutable (row, col) coordinate        |
| Direction (Enum)           | Movement delta + opposite detection    |
| Snake                      | Deque body + set for O(1) operations   |
| Food (frozen)              | Position + point value                 |
| FoodSpawner                | Random placement avoiding snake body   |
| MoveCommand (frozen)       | Recorded direction + timestamp         |
| GameEngine                 | Orchestrator: tick, state, collisions  |
| GameReplay                 | Replay from recorded commands          |
+----------------------------+----------------------------------------+

Data Structure Choices:
+-----------+---------------------+---------------------------+
| Structure | Used For            | Why                       |
+-----------+---------------------+---------------------------+
| deque     | Snake body          | O(1) head add, tail pop   |
| set       | Body positions      | O(1) collision check      |
| list      | Move history        | Append-only command log   |
+-----------+---------------------+---------------------------+

Patterns used:
- State          -> GameState (Playing, Paused, GameOver)
- Command        -> MoveCommand for replay / undo
- Composition    -> GameEngine has Snake, FoodSpawner
- Immutability   -> Position, Food, MoveCommand are frozen
- Strategy       -> FoodSpawner (swappable spawning logic)
- MVC separation -> Engine (model) decoupled from curses (view)
```
