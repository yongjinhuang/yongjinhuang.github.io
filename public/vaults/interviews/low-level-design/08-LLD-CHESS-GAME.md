# Design a Chess Game

Chess is an excellent LLD interview problem because it requires a clean class hierarchy for pieces,
polymorphic move validation, game state management, and check/checkmate detection. It tests
whether you can decompose a complex domain into well-defined objects. This guide also covers
brief designs for Tic-Tac-Toe and Snake.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Board and Position](#3-board-and-position)
4. [Piece Hierarchy](#4-piece-hierarchy)
5. [Move Validation](#5-move-validation)
6. [Game State Management](#6-game-state-management)
7. [Check and Checkmate Detection](#7-check-and-checkmate-detection)
8. [Bonus: Tic-Tac-Toe](#8-bonus-tic-tac-toe)
9. [Bonus: Snake Game](#9-bonus-snake-game)
10. [Interview Walkthrough](#10-interview-walkthrough)
11. [Common Follow-Up Questions](#11-common-follow-up-questions)
12. [Gotchas](#12-gotchas)
13. [Quick Reference](#13-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement         | Details                                        |
| --- | ------------------- | ---------------------------------------------- |
| F1  | Standard 8x8 board  | Initialize with standard piece positions       |
| F2  | All piece types     | King, Queen, Rook, Bishop, Knight, Pawn        |
| F3  | Move validation     | Each piece type has unique movement rules      |
| F4  | Turn management     | Alternating white/black turns                  |
| F5  | Capture logic       | Moving to opponent's square captures the piece |
| F6  | Check detection     | Detect when a king is threatened               |
| F7  | Checkmate/stalemate | End game conditions                            |
| F8  | Move history        | Track all moves for replay                     |

### Non-Functional Requirements

| #   | Requirement                                                  |
| --- | ------------------------------------------------------------ |
| NF1 | Adding new piece types should not modify existing code (OCP) |
| NF2 | Move validation should be polymorphic                        |
| NF3 | Game state should be immutable-friendly                      |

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
      <svg viewBox="0 0 960 1364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-lld-chess-game-0-0-title 08-lld-chess-game-0-0-desc">
        <title id="08-lld-chess-game-0-0-title">Class Diagram</title>
        <desc id="08-lld-chess-game-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across Color, GameStatus, Position, Piece and 9 related components.</desc>
        <defs>
          <pattern id="08-lld-chess-game-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-lld-chess-game-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-lld-chess-game-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-lld-chess-game-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-lld-chess-game-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="08-lld-chess-game-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="08-lld-chess-game-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-lld-chess-game-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 192,100 V 112 Q 192,120 200,120 H 788 Q 796,120 796,128 V 784 Q 796,792 788,792 H 371 Q 363,792 363,800 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 428,100 V 128 Q 428,136 436,136 H 804 Q 812,136 812,144 V 800 Q 812,808 804,808 H 402 Q 394,808 394,816 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 656,100 V 144 Q 656,152 664,152 H 790 a 6,6 0 0,1 12,0 H 820 Q 828,152 828,160 V 816 Q 828,824 820,824 H 432 Q 424,824 424,832 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 196,248 V 260 Q 196,268 204,268 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 836 Q 844,268 844,276 V 832 Q 844,840 836,840 H 462 Q 454,840 454,848 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 420,248 V 276 Q 420,284 428,284 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 822 a 6,6 0 0,1 12,0 H 852 Q 860,284 860,292 V 848 Q 860,856 852,856 H 493 Q 485,856 485,864 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 660,248 V 292 Q 660,300 668,300 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 822 a 6,6 0 0,1 12,0 H 838 a 6,6 0 0,1 12,0 H 868 Q 876,300 876,308 V 864 Q 876,872 868,872 H 524 Q 516,872 516,880 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 489,528 V 540 Q 489,548 497,548 H 644 Q 652,548 652,556 V 632" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 383,528 V 556 Q 383,564 375,564 H 176 Q 168,564 168,572 V 624" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 436,528 V 572 Q 436,580 428,580 H 408 Q 400,580 400,588 V 636" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 664,764 V 880 Q 664,888 656,888 H 522 a 6,6 0 0,0 -12,0 H 491 a 6,6 0 0,0 -12,0 H 460 a 6,6 0 0,0 -12,0 H 430 a 6,6 0 0,0 -12,0 H 400 a 6,6 0 0,0 -12,0 H 369 a 6,6 0 0,0 -12,0 H 340 Q 332,888 332,896 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 469,1088 V 1100 Q 469,1108 477,1108 H 536 Q 544,1108 544,1116 V 1168" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 387,1088 V 1116 Q 387,1124 379,1124 H 320 Q 312,1124 312,1132 V 1176" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-lld-chess-game-0-0-arrow-open)"/>
        <rect class="dd-mask" x="216" y="1176" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="216" y="1176" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="216" y1="1220" x2="408" y2="1220" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="312" y="1191" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="312" y="1209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Color</text>
        <text class="dd-txt-ink" x="228" y="1236" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">WHITE</text>
        <text class="dd-txt-ink" x="228" y="1254" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BLACK</text>
        <rect class="dd-mask" x="72" y="624" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="72" y="624" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="72" y1="668" x2="264" y2="668" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="168" y="639" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="168" y="657" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GameStatus</text>
        <text class="dd-txt-ink" x="84" y="684" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ACTIVE</text>
        <text class="dd-txt-ink" x="84" y="702" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">WHITE_WINS</text>
        <text class="dd-txt-ink" x="84" y="720" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BLACK_WINS</text>
        <text class="dd-txt-ink" x="84" y="738" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STALEMATE</text>
        <text class="dd-txt-ink" x="84" y="756" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">RESIGNED</text>
        <rect class="dd-mask" x="448" y="1168" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="448" y="1168" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="448" y1="1204" x2="640" y2="1204" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="544" y="1191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Position</text>
        <text class="dd-txt-ink" x="460" y="1220" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int row</text>
        <text class="dd-txt-ink" x="460" y="1238" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int col</text>
        <line class="dd-rule" x1="448" y1="1248" x2="640" y2="1248" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="460" y="1264" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+is_valid() bool</text>
        <rect class="dd-mask" x="296" y="932" width="256" height="156" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="296" y="932" width="256" height="156" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="296" y1="976" x2="552" y2="976" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="424" y="947" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="424" y="965" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Piece</text>
        <text class="dd-txt-ink" x="308" y="992" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Color color</text>
        <text class="dd-txt-ink" x="308" y="1010" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Position position</text>
        <text class="dd-txt-ink" x="308" y="1028" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+bool has_moved</text>
        <line class="dd-rule" x1="296" y1="1038" x2="552" y2="1038" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="308" y="1054" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_valid_moves(board)* List&lt;Position&gt;</text>
        <text class="dd-txt-ink" x="308" y="1072" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+symbol()* str</text>
        <rect class="dd-mask" x="96" y="48" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="48" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="84" x2="288" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="192" y="71" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">King</text>
        <rect class="dd-mask" x="328" y="48" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="48" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="84" x2="520" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="424" y="71" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queen</text>
        <rect class="dd-mask" x="560" y="48" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="560" y="48" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="560" y1="84" x2="752" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="656" y="71" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rook</text>
        <rect class="dd-mask" x="96" y="196" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="196" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="232" x2="288" y2="232" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="192" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bishop</text>
        <rect class="dd-mask" x="328" y="196" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="196" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="232" x2="520" y2="232" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="424" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Knight</text>
        <rect class="dd-mask" x="560" y="196" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="560" y="196" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="560" y1="232" x2="752" y2="232" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="656" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pawn</text>
        <rect class="dd-mask" x="304" y="636" width="192" height="124" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="304" y="636" width="192" height="124" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="304" y1="672" x2="496" y2="672" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="400" y="659" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Move</text>
        <text class="dd-txt-ink" x="316" y="688" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Piece piece</text>
        <text class="dd-txt-ink" x="316" y="706" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Position from_pos</text>
        <text class="dd-txt-ink" x="316" y="724" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Position to_pos</text>
        <text class="dd-txt-ink" x="316" y="742" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Piece captured_piece</text>
        <rect class="dd-mask" x="536" y="632" width="240" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="536" y="632" width="240" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="536" y1="668" x2="776" y2="668" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="656" y="655" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Board</text>
        <text class="dd-txt-ink" x="548" y="684" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Piece[][] grid</text>
        <line class="dd-rule" x1="536" y1="694" x2="776" y2="694" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="548" y="710" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_piece(pos) Piece</text>
        <text class="dd-txt-ink" x="548" y="728" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+move_piece(from_pos, to_pos) Move</text>
        <text class="dd-txt-ink" x="548" y="746" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+is_under_attack(pos, by_color) bool</text>
        <rect class="dd-mask" x="312" y="344" width="224" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="312" y="344" width="224" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="312" y1="380" x2="536" y2="380" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="424" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ChessGame</text>
        <text class="dd-txt-ink" x="324" y="396" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Board board</text>
        <text class="dd-txt-ink" x="324" y="414" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Color current_turn</text>
        <text class="dd-txt-ink" x="324" y="432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+GameStatus status</text>
        <text class="dd-txt-ink" x="324" y="450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;Move&gt; move_history</text>
        <line class="dd-rule" x1="312" y1="460" x2="536" y2="460" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="324" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+make_move(from_pos, to_pos) bool</text>
        <text class="dd-txt-ink" x="324" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+is_check(color) bool</text>
        <text class="dd-txt-ink" x="324" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+is_checkmate(color) bool</text>
        <line class="dd-rule" x1="40" y1="1312" x2="920" y2="1312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1338" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1346" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1338" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1346" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. Board and Position

```python
from __future__ import annotations
from dataclasses import dataclass, field
from enum import Enum
from abc import ABC, abstractmethod


class Color(Enum):
    WHITE = "white"
    BLACK = "black"

    @property
    def opponent(self) -> Color:
        return Color.BLACK if self == Color.WHITE else Color.WHITE


class GameStatus(Enum):
    ACTIVE = "active"
    WHITE_WINS = "white_wins"
    BLACK_WINS = "black_wins"
    STALEMATE = "stalemate"
    RESIGNED = "resigned"


@dataclass(frozen=True)
class Position:
    row: int  # 0-7 (0 = rank 1 for white)
    col: int  # 0-7 (0 = file 'a')

    def is_valid(self) -> bool:
        return 0 <= self.row <= 7 and 0 <= self.col <= 7

    def __add__(self, delta: tuple[int, int]) -> Position:
        return Position(self.row + delta[0], self.col + delta[1])

    def to_notation(self) -> str:
        """Convert to chess notation (e.g., 'e4')."""
        return chr(ord('a') + self.col) + str(self.row + 1)


@dataclass
class Move:
    piece: Piece
    from_pos: Position
    to_pos: Position
    captured_piece: Piece | None = None
```

### Board

```python
class Board:
    def __init__(self):
        self._grid: list[list[Piece | None]] = [
            [None for _ in range(8)] for _ in range(8)
        ]

    def get_piece(self, pos: Position) -> Piece | None:
        if not pos.is_valid():
            return None
        return self._grid[pos.row][pos.col]

    def place_piece(self, piece: Piece, pos: Position) -> None:
        self._grid[pos.row][pos.col] = piece
        piece.position = pos

    def remove_piece(self, pos: Position) -> Piece | None:
        piece = self._grid[pos.row][pos.col]
        self._grid[pos.row][pos.col] = None
        return piece

    def move_piece(self, from_pos: Position, to_pos: Position) -> Piece | None:
        """Move piece from one position to another. Returns captured piece."""
        piece = self.remove_piece(from_pos)
        if piece is None:
            raise ValueError(f"No piece at {from_pos.to_notation()}")
        captured = self.remove_piece(to_pos)
        self.place_piece(piece, to_pos)
        piece.has_moved = True
        return captured

    def find_king(self, color: Color) -> Position | None:
        """Find the position of the king of the given color."""
        for row in range(8):
            for col in range(8):
                piece = self._grid[row][col]
                if isinstance(piece, King) and piece.color == color:
                    return Position(row, col)
        return None

    def get_all_pieces(self, color: Color) -> list[Piece]:
        pieces = []
        for row in range(8):
            for col in range(8):
                piece = self._grid[row][col]
                if piece is not None and piece.color == color:
                    pieces.append(piece)
        return pieces

    def is_position_under_attack(self, pos: Position, by_color: Color) -> bool:
        """Check if a position is attacked by any piece of the given color."""
        for piece in self.get_all_pieces(by_color):
            if pos in piece.get_valid_moves(self, ignore_check=True):
                return True
        return False

    def display(self) -> str:
        lines = []
        for row in range(7, -1, -1):
            rank = f"{row + 1} "
            for col in range(8):
                piece = self._grid[row][col]
                rank += piece.symbol() + " " if piece else ". "
            lines.append(rank)
        lines.append("  a b c d e f g h")
        return "\n".join(lines)
```

---

## 4. Piece Hierarchy

### Base Piece

```python
class Piece(ABC):
    def __init__(self, color: Color, position: Position):
        self._color = color
        self._position = position
        self._has_moved = False

    @property
    def color(self) -> Color:
        return self._color

    @property
    def position(self) -> Position:
        return self._position

    @position.setter
    def position(self, pos: Position) -> None:
        self._position = pos

    @property
    def has_moved(self) -> bool:
        return self._has_moved

    @has_moved.setter
    def has_moved(self, value: bool) -> None:
        self._has_moved = value

    @abstractmethod
    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        pass

    @abstractmethod
    def symbol(self) -> str:
        pass

    def _is_valid_target(self, pos: Position, board: Board) -> bool:
        """Check if a position is on the board and not occupied by a friendly piece."""
        if not pos.is_valid():
            return False
        piece = board.get_piece(pos)
        return piece is None or piece.color != self._color

    def _get_sliding_moves(self, board: Board,
                           directions: list[tuple[int, int]]) -> list[Position]:
        """Get moves for sliding pieces (rook, bishop, queen)."""
        moves = []
        for dr, dc in directions:
            current = self._position
            while True:
                next_pos = current + (dr, dc)
                if not next_pos.is_valid():
                    break
                target = board.get_piece(next_pos)
                if target is None:
                    moves.append(next_pos)
                elif target.color != self._color:
                    moves.append(next_pos)  # Can capture
                    break
                else:
                    break  # Blocked by friendly piece
                current = next_pos
        return moves
```

### Concrete Pieces

```python
class King(Piece):
    DELTAS = [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]

    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        moves = []
        for delta in self.DELTAS:
            pos = self._position + delta
            if self._is_valid_target(pos, board):
                moves.append(pos)
        return moves

    def symbol(self) -> str:
        return "K" if self._color == Color.WHITE else "k"


class Queen(Piece):
    DIRECTIONS = [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]

    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        return self._get_sliding_moves(board, self.DIRECTIONS)

    def symbol(self) -> str:
        return "Q" if self._color == Color.WHITE else "q"


class Rook(Piece):
    DIRECTIONS = [(-1,0),(1,0),(0,-1),(0,1)]

    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        return self._get_sliding_moves(board, self.DIRECTIONS)

    def symbol(self) -> str:
        return "R" if self._color == Color.WHITE else "r"


class Bishop(Piece):
    DIRECTIONS = [(-1,-1),(-1,1),(1,-1),(1,1)]

    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        return self._get_sliding_moves(board, self.DIRECTIONS)

    def symbol(self) -> str:
        return "B" if self._color == Color.WHITE else "b"


class Knight(Piece):
    DELTAS = [(-2,-1),(-2,1),(-1,-2),(-1,2),(1,-2),(1,2),(2,-1),(2,1)]

    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        moves = []
        for delta in self.DELTAS:
            pos = self._position + delta
            if self._is_valid_target(pos, board):
                moves.append(pos)
        return moves

    def symbol(self) -> str:
        return "N" if self._color == Color.WHITE else "n"


class Pawn(Piece):
    def get_valid_moves(self, board: Board, ignore_check: bool = False) -> list[Position]:
        moves = []
        direction = 1 if self._color == Color.WHITE else -1
        start_row = 1 if self._color == Color.WHITE else 6

        # Forward one
        one_ahead = self._position + (direction, 0)
        if one_ahead.is_valid() and board.get_piece(one_ahead) is None:
            moves.append(one_ahead)

            # Forward two (from starting position)
            if self._position.row == start_row:
                two_ahead = self._position + (2 * direction, 0)
                if two_ahead.is_valid() and board.get_piece(two_ahead) is None:
                    moves.append(two_ahead)

        # Diagonal captures
        for dc in [-1, 1]:
            capture_pos = self._position + (direction, dc)
            if capture_pos.is_valid():
                target = board.get_piece(capture_pos)
                if target is not None and target.color != self._color:
                    moves.append(capture_pos)

        return moves

    def symbol(self) -> str:
        return "P" if self._color == Color.WHITE else "p"
```

---

## 5. Move Validation

```python
class MoveValidator:
    """Validates that a move does not leave the player's own king in check."""

    @staticmethod
    def is_legal_move(board: Board, piece: Piece,
                      from_pos: Position, to_pos: Position) -> bool:
        """A move is legal if: the piece can reach that square AND
        making the move does not leave the player's king in check."""
        if to_pos not in piece.get_valid_moves(board, ignore_check=True):
            return False

        # Simulate the move
        captured = board.get_piece(to_pos)
        board.remove_piece(from_pos)
        if captured:
            board.remove_piece(to_pos)
        board.place_piece(piece, to_pos)

        # Check if own king is in check after the move
        king_pos = board.find_king(piece.color)
        in_check = board.is_position_under_attack(king_pos, piece.color.opponent)

        # Undo the move
        board.remove_piece(to_pos)
        board.place_piece(piece, from_pos)
        if captured:
            board.place_piece(captured, to_pos)

        return not in_check

    @staticmethod
    def get_all_legal_moves(board: Board, color: Color) -> list[tuple[Position, Position]]:
        """Get all legal moves for a color."""
        legal_moves = []
        for piece in board.get_all_pieces(color):
            for target in piece.get_valid_moves(board, ignore_check=True):
                if MoveValidator.is_legal_move(board, piece, piece.position, target):
                    legal_moves.append((piece.position, target))
        return legal_moves
```

---

## 6. Game State Management

```python
class ChessGame:
    def __init__(self):
        self._board = Board()
        self._current_turn = Color.WHITE
        self._status = GameStatus.ACTIVE
        self._move_history: list[Move] = []
        self._setup_board()

    @property
    def status(self) -> GameStatus:
        return self._status

    @property
    def current_turn(self) -> Color:
        return self._current_turn

    def make_move(self, from_pos: Position, to_pos: Position) -> Move:
        """Make a move. Raises ValueError if move is illegal."""
        if self._status != GameStatus.ACTIVE:
            raise ValueError(f"Game is over: {self._status.value}")

        piece = self._board.get_piece(from_pos)
        if piece is None:
            raise ValueError(f"No piece at {from_pos.to_notation()}")
        if piece.color != self._current_turn:
            raise ValueError(f"It is {self._current_turn.value}'s turn")

        if not MoveValidator.is_legal_move(self._board, piece, from_pos, to_pos):
            raise ValueError(
                f"Illegal move: {from_pos.to_notation()} -> {to_pos.to_notation()}"
            )

        captured = self._board.move_piece(from_pos, to_pos)
        move = Move(piece=piece, from_pos=from_pos, to_pos=to_pos,
                    captured_piece=captured)
        self._move_history = [*self._move_history, move]

        # Switch turns
        self._current_turn = self._current_turn.opponent

        # Check game status
        self._update_status()
        return move

    def resign(self) -> None:
        self._status = GameStatus.RESIGNED

    def display(self) -> str:
        return self._board.display()

    def _update_status(self) -> None:
        legal_moves = MoveValidator.get_all_legal_moves(self._board, self._current_turn)

        if not legal_moves:
            king_pos = self._board.find_king(self._current_turn)
            if king_pos and self._board.is_position_under_attack(
                king_pos, self._current_turn.opponent
            ):
                # Checkmate
                winner = self._current_turn.opponent
                self._status = (
                    GameStatus.WHITE_WINS if winner == Color.WHITE
                    else GameStatus.BLACK_WINS
                )
            else:
                # Stalemate
                self._status = GameStatus.STALEMATE

    def _setup_board(self) -> None:
        """Place all pieces in standard starting positions."""
        piece_order = [Rook, Knight, Bishop, Queen, King, Bishop, Knight, Rook]

        for col, piece_class in enumerate(piece_order):
            self._board.place_piece(piece_class(Color.WHITE, Position(0, col)), Position(0, col))
            self._board.place_piece(piece_class(Color.BLACK, Position(7, col)), Position(7, col))

        for col in range(8):
            self._board.place_piece(Pawn(Color.WHITE, Position(1, col)), Position(1, col))
            self._board.place_piece(Pawn(Color.BLACK, Position(6, col)), Position(6, col))
```

---

## 7. Check and Checkmate Detection

The logic is integrated into `_update_status()` above. Here is the algorithm explained:

```
IS IN CHECK?
  1. Find the current player's king position
  2. For each opponent piece, check if king's position is in its valid moves
  3. If any opponent piece can reach the king -> CHECK

IS CHECKMATE?
  1. Current player is in check (from above)
  2. Try every legal move for every piece of the current player
  3. If NO legal move gets out of check -> CHECKMATE
  4. If at least one move exists -> just check, not checkmate

IS STALEMATE?
  1. Current player is NOT in check
  2. Current player has NO legal moves
  3. -> STALEMATE (draw)
```

---

## 8. Bonus: Tic-Tac-Toe

A simplified game to show the same patterns at a smaller scale.

```python
class TicTacToe:
    def __init__(self, size: int = 3):
        self._size = size
        self._board = [["." for _ in range(size)] for _ in range(size)]
        self._current = "X"
        self._winner: str | None = None
        self._moves = 0

    def make_move(self, row: int, col: int) -> str:
        if self._winner:
            return f"Game over! {self._winner} wins."
        if not (0 <= row < self._size and 0 <= col < self._size):
            raise ValueError("Position out of bounds")
        if self._board[row][col] != ".":
            raise ValueError("Position already taken")

        self._board[row][col] = self._current
        self._moves += 1

        if self._check_winner(row, col):
            self._winner = self._current
            return f"{self._current} wins!"

        if self._moves == self._size * self._size:
            return "Draw!"

        self._current = "O" if self._current == "X" else "X"
        return f"{self._current}'s turn"

    def _check_winner(self, row: int, col: int) -> bool:
        s = self._size
        player = self._board[row][col]

        # Check row
        if all(self._board[row][c] == player for c in range(s)):
            return True
        # Check column
        if all(self._board[r][col] == player for r in range(s)):
            return True
        # Check diagonals
        if row == col and all(self._board[i][i] == player for i in range(s)):
            return True
        if row + col == s - 1 and all(self._board[i][s-1-i] == player for i in range(s)):
            return True
        return False

    def display(self) -> str:
        return "\n".join(" ".join(row) for row in self._board)
```

---

## 9. Bonus: Snake Game

A grid-based game using the State pattern for direction and a deque for the snake body.

```python
from collections import deque
import random


class SnakeGame:
    def __init__(self, width: int = 20, height: int = 10):
        self._width = width
        self._height = height
        self._snake = deque([(height // 2, width // 2)])
        self._direction = (0, 1)  # Moving right
        self._food: tuple[int, int] | None = None
        self._score = 0
        self._game_over = False
        self._place_food()

    def change_direction(self, direction: str) -> None:
        directions = {
            "UP": (-1, 0), "DOWN": (1, 0),
            "LEFT": (0, -1), "RIGHT": (0, 1),
        }
        new_dir = directions.get(direction.upper())
        if new_dir is None:
            return
        # Prevent 180-degree turns
        if (new_dir[0] + self._direction[0] == 0 and
                new_dir[1] + self._direction[1] == 0):
            return
        self._direction = new_dir

    def step(self) -> str:
        if self._game_over:
            return f"Game Over! Score: {self._score}"

        head_r, head_c = self._snake[0]
        new_head = (head_r + self._direction[0], head_c + self._direction[1])

        # Wall collision
        if not (0 <= new_head[0] < self._height and 0 <= new_head[1] < self._width):
            self._game_over = True
            return f"Game Over! Hit wall. Score: {self._score}"

        # Self collision
        if new_head in self._snake:
            self._game_over = True
            return f"Game Over! Hit self. Score: {self._score}"

        self._snake.appendleft(new_head)

        if new_head == self._food:
            self._score += 1
            self._place_food()
        else:
            self._snake.pop()

        return f"Score: {self._score}"

    def _place_food(self) -> None:
        empty = [
            (r, c) for r in range(self._height) for c in range(self._width)
            if (r, c) not in self._snake
        ]
        if empty:
            self._food = random.choice(empty)
```

---

## 10. Interview Walkthrough

### Step 1: Clarify (3 min)

- "Full chess with all rules, or simplified?" (Start with basic moves, add castling/en passant as extensions)
- "Do I need to render the board?" (ASCII display is fine)
- "Should I implement an AI opponent?" (No, just the rules engine)

### Step 2: Design Classes (5 min)

Draw the hierarchy: Piece (ABC) -> King, Queen, Rook, Bishop, Knight, Pawn. Board holds
the grid. ChessGame manages turns and state.

### Step 3: Implement (25 min)

Start with Position, Board, and the Piece ABC. Then implement 2-3 piece types (King, Rook, Knight
cover most patterns). Add ChessGame for turn management.

### Step 4: Discuss (5 min)

How to add castling, en passant, pawn promotion, 50-move rule.

---

## 11. Common Follow-Up Questions

### "How would you add castling?"

Check: king has not moved, rook has not moved, no pieces between them, king does not pass
through check. Implement as a special case in King's `get_valid_moves`.

### "How would you add pawn promotion?"

When a pawn reaches the last rank, prompt the player to choose a piece type (Queen, Rook,
Bishop, Knight). Replace the pawn with the chosen piece on the board.

### "How would you implement an AI?"

Minimax algorithm with alpha-beta pruning. Evaluate board positions using a scoring function
(material count, piece position tables, king safety). This is a separate concern from the
game rules -- use the Strategy pattern for `Player` (HumanPlayer vs AIPlayer).

### "How would you add a move timer?"

Each player gets a total time budget (e.g., 10 minutes). Start a timer on turn start,
pause on turn end. If time runs out, the player loses.

---

## 12. Gotchas

- **The king cannot move into check.** Filter the king's valid moves through
  `is_position_under_attack`. This is the trickiest part of the implementation.

- **Infinite recursion in check detection.** When computing if a king is in check, you call
  `get_valid_moves` on opponent pieces. If those pieces also check for check, you get infinite
  recursion. The `ignore_check` parameter breaks this cycle.

- **Pawn direction is color-dependent.** White pawns move up (row+1), black pawns move down
  (row-1). Forgetting this is a common bug.

- **Knight is the only piece that jumps.** All other pieces are blocked by pieces in their path.
  The sliding move helper handles this, but do not forget Knight is different.

- **Board coordinates vs chess notation.** Decide early whether row 0 is rank 1 (white's side)
  or rank 8. Be consistent. Off-by-one errors here are extremely common.

---

## 13. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Position (frozen)          | Immutable (row, col) with validation   |
| Piece (ABC)                | Color, position, get_valid_moves()     |
| Board                      | 8x8 grid, piece placement, attack check|
| ChessGame                  | Turn management, check/checkmate, state|
| MoveValidator              | Legal move check (no self-check)       |
| Move                       | Record of from, to, captured piece     |
+----------------------------+----------------------------------------+

Piece Movement Patterns:
+---------+---------------------------------------------+
| Piece   | Movement                                    |
+---------+---------------------------------------------+
| King    | 1 square any direction                      |
| Queen   | Any distance: horizontal, vertical, diagonal|
| Rook    | Any distance: horizontal, vertical          |
| Bishop  | Any distance: diagonal                      |
| Knight  | L-shape: 2+1, jumps over pieces             |
| Pawn    | Forward 1 (2 from start), diagonal capture  |
+---------+---------------------------------------------+

Patterns used:
- Inheritance     -> Piece hierarchy with polymorphic moves
- Template Method -> _get_sliding_moves() shared by Queen, Rook, Bishop
- Composition     -> Board has Pieces, Game has Board
- Immutability    -> Position is frozen dataclass
- Strategy        -> MoveValidator separable from Game logic
```
