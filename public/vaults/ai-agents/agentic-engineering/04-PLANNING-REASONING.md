# Planning and Reasoning for AI Agents

## Table of Contents

1. [Why Planning Matters](#1-why-planning-matters)
2. [Chain-of-Thought (CoT)](#2-chain-of-thought-cot)
3. [Tree-of-Thought (ToT)](#3-tree-of-thought-tot)
4. [Graph-of-Thought](#4-graph-of-thought)
5. [Task Decomposition](#5-task-decomposition)
6. [Plan-and-Execute](#6-plan-and-execute)
7. [Self-Reflection and Critique](#7-self-reflection-and-critique)
8. [Structured Output for Planning](#8-structured-output-for-planning)
9. [Replanning Strategies](#9-replanning-strategies)
10. [Reasoning Under Uncertainty](#10-reasoning-under-uncertainty)
11. [Planning for Code Tasks](#11-planning-for-code-tasks)
12. [Common Interview Questions](#12-common-interview-questions)
13. [Quick Reference](#13-quick-reference)

---

## 1. Why Planning Matters

### Reactive vs Deliberative Agents

AI agents exist on a spectrum from purely reactive to fully deliberative:

```
Spectrum of Agent Planning

  Reactive                                              Deliberative
  |----------------------------------------------------------|
  |                    |                    |                  |
  Simple              ReAct              Plan-and-          Multi-step
  Prompt/Response     (Reason+Act)       Execute            Hierarchical
                                                            Planning

  - No memory         - Step-by-step     - Upfront plan     - Goal decomposition
  - No planning       - Observe-think-   - Explicit steps   - Dependency graphs
  - Single turn         act loop         - Replan on fail   - Parallel execution
  - Fast but brittle  - Flexible         - More robust      - Most robust
```

**Reactive agents** respond directly to inputs without maintaining an internal model of the world. They work well for simple, stateless tasks but fail on multi-step problems.

**Deliberative agents** build an internal plan before acting. They reason about goals, break them into subgoals, anticipate obstacles, and adjust plans dynamically.

### When Planning Helps

| Scenario                      | Planning Needed? | Why                                                  |
| ----------------------------- | ---------------- | ---------------------------------------------------- |
| Single Q&A                    | No               | Direct retrieval is sufficient                       |
| Multi-step research           | Yes              | Need to coordinate search, synthesis, and validation |
| Code refactoring across files | Yes              | Must understand dependency order                     |
| Data pipeline construction    | Yes              | Steps have prerequisites and side effects            |
| Ambiguous user request        | Yes              | Need to clarify goals before acting                  |
| Simple text transformation    | No               | Single tool call suffices                            |
| Debugging a complex bug       | Yes              | Hypothesize, test, narrow down systematically        |

### Cost-Benefit Analysis

```
Planning Overhead vs Task Complexity

  Value of       |                                    ___________
  Planning       |                               ___/
                 |                           ___/
                 |                       ___/
                 |                   ___/
                 |               ___/ <-- Sweet spot: moderate planning
                 |           ___/        for moderate complexity
                 |       ___/
                 |   ___/
                 |__/
                 |__________________________________
                 Simple              Complex
                          Task Complexity

  - Simple tasks: planning overhead > benefit
  - Complex tasks: planning saves total tokens and reduces errors
  - Sweet spot: plan enough to avoid dead ends, not so much that
    you waste tokens on plans that won't survive contact with reality
```

### Planning in Production Agent Systems

```python
from enum import Enum
from dataclasses import dataclass, field


class AgentMode(Enum):
    REACTIVE = "reactive"          # Direct response, no planning
    REASON_ACT = "reason_act"      # ReAct-style step-by-step
    PLAN_EXECUTE = "plan_execute"  # Full upfront planning


@dataclass(frozen=True)
class TaskAnalysis:
    estimated_steps: int
    requires_multiple_tools: bool
    has_dependencies: bool
    ambiguity_level: float  # 0.0 to 1.0


def select_agent_mode(analysis: TaskAnalysis) -> AgentMode:
    """Select the appropriate planning mode based on task complexity."""
    if analysis.estimated_steps <= 1 and not analysis.requires_multiple_tools:
        return AgentMode.REACTIVE

    if analysis.has_dependencies or analysis.estimated_steps > 5:
        return AgentMode.PLAN_EXECUTE

    return AgentMode.REASON_ACT
```

---

## 2. Chain-of-Thought (CoT)

### Core Concept

Chain-of-Thought prompting elicits step-by-step reasoning from an LLM before arriving at a final answer. Rather than jumping to a conclusion, the model "shows its work."

```
Standard Prompting vs Chain-of-Thought

  Standard:
  Q: "How many tennis balls fit in a school bus?"
  A: "500,000"  <-- no reasoning, likely wrong

  Chain-of-Thought:
  Q: "How many tennis balls fit in a school bus?"
  A: "Let me think step by step.
      1. School bus interior: ~2.4m x 2.1m x 12m = ~60 m^3
      2. Subtract seats (~40%): ~36 m^3 usable
      3. Tennis ball diameter: ~6.7 cm, volume ~157 cm^3
      4. Packing efficiency ~64%: effective volume per ball ~245 cm^3
      5. 36 m^3 / 245 cm^3 = ~147,000 tennis balls"
```

### Zero-Shot CoT

Simply append "Let's think step by step" to the prompt. No examples needed.

```python
def zero_shot_cot_prompt(question: str) -> str:
    """Create a zero-shot chain-of-thought prompt."""
    return f"""{question}

Let's think step by step."""


def zero_shot_cot_with_structure(question: str) -> str:
    """Zero-shot CoT with structured reasoning stages."""
    return f"""{question}

Let's approach this systematically:
1. First, identify what we know and what we need to find.
2. Then, break the problem into smaller parts.
3. Solve each part carefully.
4. Finally, combine the results and verify the answer."""
```

### Few-Shot CoT

Provide worked examples demonstrating the reasoning pattern you want.

```python
def few_shot_cot_prompt(question: str, examples: list[dict]) -> str:
    """Create a few-shot chain-of-thought prompt with examples."""
    prompt_parts = []

    for ex in examples:
        prompt_parts.append(
            f"Q: {ex['question']}\n"
            f"A: Let's think step by step.\n{ex['reasoning']}\n"
            f"Therefore, the answer is {ex['answer']}.\n"
        )

    prompt_parts.append(
        f"Q: {question}\n"
        f"A: Let's think step by step."
    )

    return "\n".join(prompt_parts)


# Example usage for an agent planning task
PLANNING_EXAMPLES = [
    {
        "question": "Find the average salary of engineers in our database and email a report.",
        "reasoning": (
            "1. I need to query the database for engineer salaries.\n"
            "2. I need to compute the average from the results.\n"
            "3. I need to format a report with the findings.\n"
            "4. I need to send the report via email.\n"
            "Dependencies: Step 2 depends on Step 1. "
            "Step 3 depends on Step 2. Step 4 depends on Step 3."
        ),
        "answer": "Execute steps 1-4 sequentially",
    }
]
```

### CoT for Agent Reasoning

In agentic systems, CoT manifests as the LLM's internal reasoning before deciding which tool to call.

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class ReasoningStep:
    thought: str
    action: str
    action_input: dict
    observation: str = ""


class CoTAgent:
    """Agent that uses chain-of-thought reasoning before each action."""

    def __init__(self, llm, tools: dict):
        self._llm = llm
        self._tools = tools

    def _build_react_prompt(self, query: str, history: tuple[ReasoningStep, ...]) -> str:
        tool_descriptions = "\n".join(
            f"- {name}: {tool.description}"
            for name, tool in self._tools.items()
        )

        history_text = ""
        for step in history:
            history_text += (
                f"Thought: {step.thought}\n"
                f"Action: {step.action}\n"
                f"Action Input: {step.action_input}\n"
                f"Observation: {step.observation}\n\n"
            )

        return f"""Answer the following question using the available tools.

Tools:
{tool_descriptions}

Question: {query}

{history_text}Thought:"""

    def run(self, query: str, max_steps: int = 10) -> str:
        history: list[ReasoningStep] = []

        for _ in range(max_steps):
            prompt = self._build_react_prompt(query, tuple(history))
            response = self._llm.generate(prompt)

            thought, action, action_input = self._parse_response(response)

            if action == "finish":
                return action_input.get("answer", "")

            observation = self._tools[action].run(**action_input)

            history.append(ReasoningStep(
                thought=thought,
                action=action,
                action_input=action_input,
                observation=observation,
            ))

        return "Max steps reached without finding an answer."

    def _parse_response(self, response: str) -> tuple[str, str, dict]:
        """Parse LLM response into thought, action, and input."""
        # Implementation depends on output format
        raise NotImplementedError
```

### Strengths and Limitations of CoT

| Aspect       | Strength                            | Limitation                                         |
| ------------ | ----------------------------------- | -------------------------------------------------- |
| Accuracy     | Improves on math, logic, multi-step | Does not help on simple recall tasks               |
| Transparency | Makes reasoning visible             | Reasoning may be post-hoc rationalization          |
| Token cost   | --                                  | Uses more tokens per request                       |
| Faithfulness | --                                  | Model may "reason" to wrong conclusion confidently |
| Scaling      | Better with larger models           | Minimal benefit for small models (<10B params)     |

---

## 3. Tree-of-Thought (ToT)

### Core Concept

Tree-of-Thought extends CoT by exploring **multiple reasoning paths** simultaneously, evaluating them, and pruning unpromising branches. Think of it as a search tree over thought sequences.

```html preview title="Core Concept"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Core Concept</title>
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
      --motion-total: 3360ms;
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
      max-width: 1188px;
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
    svg { display: block; width: 100%; min-width: 1188px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Core Concept</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1188 1260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-0-0-title 04-planning-reasoning-0-0-desc">
        <title id="04-planning-reasoning-0-0-title">Core Concept</title>
        <desc id="04-planning-reasoning-0-0-desc">Architecture diagram for Core Concept illustrating relationships across Start, Step 1, Step 2, Step 3 and 15 related components.</desc>
        <defs>
          <pattern id="04-planning-reasoning-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 492,140 V 168 Q 492,176 484,176 H 296 Q 288,176 288,184 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 292,356 V 384 Q 292,392 284,392 H 172 Q 164,392 164,400 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 168,588 V 616 Q 168,624 176,624 H 276 Q 284,624 284,632 V 740" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 296,804 V 832 Q 296,840 304,840 H 380 Q 388,840 388,848 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 661,140 V 184 Q 661,192 653,192 H 504 Q 496,192 496,200 V 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 696,140 V 208 H 700 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 731,140 V 216 Q 731,224 739,224 H 892 Q 900,224 900,232 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 469,356 V 400 Q 469,408 461,408 H 376 Q 368,408 368,416 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,356 V 416 Q 515,424 523,424 H 564 Q 572,424 572,432 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 692,356 V 432 Q 692,440 700,440 H 768 Q 776,440 776,448 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 904,356 V 448 Q 904,456 912,456 H 994 Q 1002,456 1002,464 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 372,588 V 632 Q 372,640 380,640 H 480 Q 488,640 488,648 V 740" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 500,804 V 848 Q 500,856 508,856 H 584 Q 592,856 592,864 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,1004 V 1037 Q 596,1040 599,1040 H 599 Q 602,1040 602,1043 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 576,588 V 648 Q 576,656 584,656 H 696 Q 704,656 704,664 V 740" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 780,588 V 664 Q 780,672 788,672 H 888 Q 896,672 896,680 V 740" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 908,804 V 864 Q 908,872 900,872 H 804 Q 796,872 796,880 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 661,140 V 184 Q 661,192 653,192 H 504 Q 496,192 496,200 V 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Start, Start">
          <rect class="dd-mask" x="416" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="492" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Start</text>
          <rect class="dd-mask" x="620" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="620" y="76" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="628" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="644" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="696" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Start</text>
          <text class="dd-wm-accent" x="764" y="134" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Step 1, S1a, S1b">
          <rect class="dd-mask" x="212" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 1</text>
          <rect class="dd-mask" x="416" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="492" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S1a</text>
          <rect class="dd-mask" x="620" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="642" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="696" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S1b</text>
          <rect class="dd-mask" x="824" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="824" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="832" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="846" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="900" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S1c</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Step 2, S2a, S2b">
          <rect class="dd-mask" x="88" y="524" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="524" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 2</text>
          <rect class="dd-mask" x="292" y="524" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="524" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S2a</text>
          <rect class="dd-mask" x="496" y="524" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="524" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S2b</text>
          <rect class="dd-mask" x="700" y="524" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="524" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="722" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="776" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S2c</text>
          <rect class="dd-mask" x="904" y="524" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="524" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="926" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1002" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pruned (Score too low)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Step 3, S3a, Pruned">
          <rect class="dd-mask" x="212" y="740" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="740" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="746" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="755" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="783" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 3</text>
          <rect class="dd-mask" x="416" y="740" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="416" y="740" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="424" y="746" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="442" y="755" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="492" y="783" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3a</text>
          <rect class="dd-mask" x="620" y="740" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="740" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="746" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="642" y="755" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="696" y="783" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pruned</text>
          <rect class="dd-mask" x="824" y="740" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="824" y="740" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="832" y="746" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="850" y="755" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="900" y="783" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3b</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Answer, Answer_A, Answer_B">
          <rect class="dd-mask" x="312" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="388" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Answer</text>
          <rect class="dd-mask" x="516" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="538" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="592" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Answer_A</text>
          <rect class="dd-mask" x="720" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="720" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="728" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="742" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="796" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Answer_B</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: BEST">
          <rect class="dd-mask" x="508" y="1108" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="1108" width="172" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="1114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="1123" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="594" y="1145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BEST</text>
          <text class="dd-txt-muted" x="594" y="1163" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Highest-scoring answer)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1208" x2="1148" y2="1208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### Exploration Strategies

**Breadth-First Search (BFS):** Explore all branches at each level before going deeper.

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class ThoughtNode:
    content: str
    score: float
    depth: int
    parent_id: str
    node_id: str


class TreeOfThought:
    """Tree-of-Thought reasoning with BFS or DFS exploration."""

    def __init__(self, llm, evaluator, branch_factor: int = 3, max_depth: int = 4):
        self._llm = llm
        self._evaluator = evaluator
        self._branch_factor = branch_factor
        self._max_depth = max_depth

    def solve_bfs(self, problem: str) -> str:
        """Breadth-first exploration of thought tree."""
        root = ThoughtNode(
            content=problem,
            score=1.0,
            depth=0,
            parent_id="",
            node_id="root",
        )
        current_level = [root]

        for depth in range(1, self._max_depth + 1):
            candidates = []

            for node in current_level:
                # Generate multiple next thoughts
                next_thoughts = self._generate_thoughts(
                    problem, node, self._branch_factor
                )
                candidates.extend(next_thoughts)

            # Evaluate and prune: keep top-k candidates
            scored = tuple(
                ThoughtNode(
                    content=t.content,
                    score=self._evaluate_thought(problem, t),
                    depth=t.depth,
                    parent_id=t.parent_id,
                    node_id=t.node_id,
                )
                for t in candidates
            )

            # Keep only promising branches
            current_level = sorted(scored, key=lambda t: t.score, reverse=True)[
                :self._branch_factor
            ]

        # Return the best final thought
        best = max(current_level, key=lambda t: t.score)
        return best.content

    def solve_dfs(self, problem: str, node: ThoughtNode | None = None) -> str:
        """Depth-first exploration with backtracking."""
        if node is None:
            node = ThoughtNode(
                content=problem, score=1.0, depth=0,
                parent_id="", node_id="root"
            )

        if node.depth >= self._max_depth:
            return node.content

        next_thoughts = self._generate_thoughts(problem, node, self._branch_factor)

        # Sort by score and explore best-first
        scored = sorted(
            (
                ThoughtNode(
                    content=t.content,
                    score=self._evaluate_thought(problem, t),
                    depth=t.depth,
                    parent_id=t.parent_id,
                    node_id=t.node_id,
                )
                for t in next_thoughts
            ),
            key=lambda t: t.score,
            reverse=True,
        )

        for thought in scored:
            if thought.score < 0.3:  # Prune low-scoring branches
                continue
            result = self.solve_dfs(problem, thought)
            if self._is_solution(result):
                return result

        return node.content  # Backtrack

    def _generate_thoughts(
        self, problem: str, parent: ThoughtNode, n: int
    ) -> list[ThoughtNode]:
        """Generate n candidate next thoughts from parent."""
        prompt = f"""Problem: {problem}
Current reasoning: {parent.content}

Generate {n} distinct next steps for solving this problem.
Each step should explore a different approach or angle.
Format: one step per line, numbered 1-{n}."""

        response = self._llm.generate(prompt)
        thoughts = self._parse_thoughts(response)

        return [
            ThoughtNode(
                content=f"{parent.content}\n-> {t}",
                score=0.0,
                depth=parent.depth + 1,
                parent_id=parent.node_id,
                node_id=f"{parent.node_id}_{i}",
            )
            for i, t in enumerate(thoughts[:n])
        ]

    def _evaluate_thought(self, problem: str, thought: ThoughtNode) -> float:
        """Score a thought on [0, 1] for how promising it is."""
        prompt = f"""Problem: {problem}
Proposed reasoning path:
{thought.content}

Rate this reasoning path from 0.0 to 1.0:
- 0.0: Completely wrong or irrelevant
- 0.5: Partially correct but has issues
- 1.0: Correct and leads toward the solution

Score:"""
        response = self._llm.generate(prompt)
        try:
            return float(response.strip())
        except ValueError:
            return 0.5

    def _parse_thoughts(self, response: str) -> list[str]:
        raise NotImplementedError

    def _is_solution(self, result: str) -> bool:
        raise NotImplementedError
```

### DFS vs BFS for ToT

```
BFS (Breadth-First):
  Level 0:   [A]
  Level 1:   [B, C, D]        evaluate all 3, keep top 2
  Level 2:   [E, F, G, H]     evaluate all 4, keep top 2
  Level 3:   [I, J, K, L]     pick best

  + Compares alternatives at each level
  + Less likely to miss the best path
  - More LLM calls per level (expensive)
  - Good when: evaluation is reliable, problem has many traps


DFS (Depth-First):
  Path 1:   A -> B -> E -> I  (score 0.8) ACCEPT
  Path 2:   A -> B -> F -> J  (score 0.3) PRUNE at F
  Path 3:   A -> C -> G -> K  (never explored, already found solution)

  + Fewer LLM calls (finds answer faster)
  + Uses less memory
  - May get stuck in suboptimal path
  - Good when: solutions are deep, evaluation is expensive
```

### When to Use ToT Over CoT

| Factor          | Use CoT              | Use ToT                                     |
| --------------- | -------------------- | ------------------------------------------- |
| Problem type    | Linear, step-by-step | Requires exploration or creativity          |
| Cost budget     | Tight                | Can afford 3-10x more LLM calls             |
| Error tolerance | Low stakes           | High stakes, need best answer               |
| Latency         | Real-time            | Can tolerate seconds of delay               |
| Examples        | Q&A, summarization   | Puzzle solving, code architecture, strategy |

---

## 4. Graph-of-Thought

### Core Concept

Graph-of-Thought (GoT) extends ToT by allowing **non-linear reasoning**: thoughts can merge, reference earlier thoughts, form cycles, and create parallel branches that later converge.

```html preview title="Core Concept"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Core Concept</title>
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
      --motion-total: 2800ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Core Concept</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 1096" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-1-1-title 04-planning-reasoning-1-1-desc">
        <title id="04-planning-reasoning-1-1-title">Core Concept</title>
        <desc id="04-planning-reasoning-1-1-desc">Architecture diagram for Core Concept illustrating relationships across A, B, C, D and 9 related components.</desc>
        <defs>
          <pattern id="04-planning-reasoning-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 693,140 V 168 Q 693,176 701,176 H 708 Q 716,176 716,184 V 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 739,140 V 184 Q 739,192 747,192 H 912 Q 920,192 920,200 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 697,356 V 384 Q 697,392 705,392 H 848 Q 856,392 856,400 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 743,356 V 400 Q 743,408 751,408 H 850 a 6,6 0 0,1 12,0 H 1052 Q 1060,408 1060,416 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 924,356 V 416 Q 924,424 932,424 H 1054 a 6,6 0 0,1 12,0 H 1148 Q 1156,424 1156,432 V 652 Q 1156,660 1148,660 H 620 Q 612,660 612,668 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 489,140 V 200 Q 489,208 481,208 H 316 Q 308,208 308,216 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 535,140 V 216 Q 535,224 527,224 H 520 Q 512,224 512,232 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 285,356 V 432 Q 285,440 277,440 H 172 Q 164,440 164,448 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 331,356 V 448 Q 331,456 339,456 H 363 Q 371,456 371,464 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 493,356 V 464 Q 493,472 485,472 H 453 Q 445,472 445,480 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 539,356 V 480 Q 539,488 547,488 H 644 Q 652,488 652,496 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 408,624 V 668 Q 408,676 416,676 H 606 a 6,6 0 0,1 12,0 H 1164 Q 1172,676 1172,684 V 852 Q 1172,860 1164,860 H 583 Q 575,860 575,868 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 656,620 V 684 Q 656,692 664,692 H 1180 Q 1188,692 1188,700 V 868 Q 1188,876 1180,876 H 657 Q 649,876 649,884 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 693,140 V 168 Q 693,176 701,176 H 708 Q 716,176 716,184 V 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: A, A">
          <rect class="dd-mask" x="640" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="640" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="648" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="662" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="716" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">A</text>
          <rect class="dd-mask" x="436" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="512" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">A</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: B, C, B">
          <rect class="dd-mask" x="640" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="640" y="292" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="648" y="298" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="664" y="307" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="716" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">B</text>
          <text class="dd-wm-accent" x="784" y="350" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="844" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="844" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="852" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="866" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="920" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">C</text>
          <rect class="dd-mask" x="232" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="240" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="254" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="308" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">B</text>
          <rect class="dd-mask" x="436" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="512" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">C</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: D, E, D">
          <rect class="dd-mask" x="780" y="556" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="556" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="562" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="571" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="599" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">D</text>
          <rect class="dd-mask" x="984" y="556" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="984" y="556" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="992" y="562" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1006" y="571" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1060" y="599" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E</text>
          <rect class="dd-mask" x="88" y="556" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="556" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="562" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="571" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="599" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">D</text>
          <rect class="dd-mask" x="292" y="556" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="556" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="562" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="571" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="408" y="594" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E (Merges insights from B &amp;</text>
          <text class="dd-txt-ink" x="408" y="609" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">C)</text>
          <rect class="dd-mask" x="576" y="556" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="556" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="562" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="571" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="652" y="599" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">F</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: F">
          <rect class="dd-mask" x="536" y="760" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="760" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">F</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: G (Merges insights from E &amp; F)">
          <rect class="dd-mask" x="496" y="944" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="944" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="950" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="959" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="982" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">G (Merges insights from E &amp;</text>
          <text class="dd-txt-ink" x="612" y="997" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">F)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1044" x2="1240" y2="1044" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1060" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1072" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1080" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1072" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1080" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### Why Graphs Beat Trees

Real reasoning is not strictly hierarchical. Consider debugging:

```html preview title="Why Graphs Beat Trees"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Graphs Beat Trees</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Why Graphs Beat Trees</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1208" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-2-2-title 04-planning-reasoning-2-2-desc">
        <title id="04-planning-reasoning-2-2-title">Why Graphs Beat Trees</title>
        <desc id="04-planning-reasoning-2-2-desc">Architecture diagram for Why Graphs Beat Trees illustrating relationships across Bug Report, Read Stacktrace, Identify File, Check Logs and 7 related components.</desc>
        <defs>
          <pattern id="04-planning-reasoning-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 449,112 V 124 Q 449,132 441,132 H 384 Q 376,132 376,140 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 380,256 V 270 Q 380,276 374,276 H 374 Q 368,276 368,282 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 495,112 V 140 Q 495,148 503,148 H 560 Q 568,148 568,156 V 192" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 545,256 V 284 Q 545,292 553,292 H 564 Q 572,292 572,300 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 372,416 V 428 Q 372,436 380,436 H 433 Q 441,436 441,444 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 564,416 V 444 Q 564,452 556,452 H 507 Q 499,452 499,460 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 591,256 V 300 Q 591,308 599,308 H 664 Q 672,308 672,316 V 572 Q 672,580 664,580 H 514 Q 506,580 506,588 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,560 V 588 Q 470,596 462,596 H 442 Q 434,596 434,604 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 474,708 V 725 Q 474,728 477,728 H 477 Q 480,728 480,731 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 445,836 V 848 Q 445,856 437,856 H 392 Q 384,856 384,864 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 491,836 V 864 Q 491,872 499,872 H 568 Q 576,872 576,880 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 388,980 V 992 Q 388,1000 396,1000 H 449 Q 457,1000 457,1008 V 1060" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 560,980 V 1008 Q 560,1016 552,1016 H 511 Q 503,1016 503,1024 V 1060" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 495,112 V 140 Q 495,148 503,148 H 560 Q 568,148 568,156 V 192"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Bug Report">
          <rect class="dd-mask" x="396" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bug Report</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Read Stacktrace, Check Logs">
          <rect class="dd-mask" x="300" y="192" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="300" y="192" width="152" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="308" y="198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="326" y="207" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="376" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Stacktrace</text>
          <rect class="dd-mask" x="492" y="192" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="492" y="192" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="500" y="198" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="516" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="568" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check Logs</text>
          <text class="dd-wm-accent" x="636" y="250" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Identify File, Find Error Pattern">
          <rect class="dd-mask" x="292" y="352" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="352" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Identify File</text>
          <rect class="dd-mask" x="484" y="352" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="352" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="568" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Find Error Pattern</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Root Cause Hypothesis">
          <rect class="dd-mask" x="376" y="496" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="496" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Root Cause Hypothesis</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Reproduce Bug">
          <rect class="dd-mask" x="356" y="640" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="640" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="646" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="382" y="655" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="470" y="677" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reproduce Bug</text>
          <text class="dd-txt-muted" x="470" y="695" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Merges log analysis + hypothesis)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Test Fix">
          <rect class="dd-mask" x="396" y="772" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="772" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="778" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="787" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="815" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Test Fix</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Verify Fix, Edge Cases">
          <rect class="dd-mask" x="300" y="916" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="916" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="922" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="931" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="376" y="959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Verify Fix</text>
          <rect class="dd-mask" x="492" y="916" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="916" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="922" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="931" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="568" y="959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge Cases</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Final Solution">
          <rect class="dd-mask" x="396" y="1060" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1060" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="1066" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="1075" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Final Solution</text>
        </g>
        <line class="dd-rule" x1="40" y1="1156" x2="920" y2="1156" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1172" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1184" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1192" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="1184" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="1192" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="1184" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1192" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="400" y="1184" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="1192" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Implementation

```python
from dataclasses import dataclass, field
from enum import Enum


class ThoughtOperation(Enum):
    GENERATE = "generate"     # Create new thoughts
    AGGREGATE = "aggregate"   # Merge multiple thoughts
    REFINE = "refine"         # Improve existing thought
    SCORE = "score"           # Evaluate a thought


@dataclass(frozen=True)
class GraphThought:
    thought_id: str
    content: str
    score: float
    predecessors: tuple[str, ...]  # IDs of parent thoughts
    operation: ThoughtOperation


class GraphOfThought:
    """
    Graph-based reasoning that supports merging, parallel branches,
    and iterative refinement of thoughts.
    """

    def __init__(self, llm, max_thoughts: int = 20):
        self._llm = llm
        self._max_thoughts = max_thoughts
        # Using dict for the graph structure, but treating thoughts as immutable
        self._thoughts: dict[str, GraphThought] = {}
        self._counter = 0

    def _next_id(self) -> str:
        self._counter += 1
        return f"t{self._counter}"

    def generate(self, context: str, n: int = 3) -> tuple[GraphThought, ...]:
        """Generate n parallel thoughts from a context."""
        prompt = f"""Given this context:
{context}

Generate {n} distinct approaches or insights. Each should explore
a different angle. Number them 1-{n}."""

        response = self._llm.generate(prompt)
        lines = [l.strip() for l in response.split("\n") if l.strip()]

        results = []
        for line in lines[:n]:
            thought_id = self._next_id()
            thought = GraphThought(
                thought_id=thought_id,
                content=line,
                score=0.0,
                predecessors=(),
                operation=ThoughtOperation.GENERATE,
            )
            self._thoughts[thought_id] = thought
            results.append(thought)

        return tuple(results)

    def aggregate(self, thought_ids: tuple[str, ...]) -> GraphThought:
        """Merge multiple thoughts into a unified insight."""
        source_thoughts = tuple(self._thoughts[tid] for tid in thought_ids)
        combined = "\n".join(
            f"- [{t.thought_id}]: {t.content}" for t in source_thoughts
        )

        prompt = f"""Synthesize these separate insights into a single,
coherent understanding:

{combined}

Provide a unified analysis that combines the best elements of each."""

        response = self._llm.generate(prompt)
        thought_id = self._next_id()

        merged = GraphThought(
            thought_id=thought_id,
            content=response.strip(),
            score=0.0,
            predecessors=thought_ids,
            operation=ThoughtOperation.AGGREGATE,
        )
        self._thoughts[thought_id] = merged
        return merged

    def refine(self, thought_id: str, feedback: str) -> GraphThought:
        """Refine an existing thought based on feedback."""
        original = self._thoughts[thought_id]

        prompt = f"""Original thought:
{original.content}

Feedback:
{feedback}

Produce an improved version that addresses the feedback."""

        response = self._llm.generate(prompt)
        new_id = self._next_id()

        refined = GraphThought(
            thought_id=new_id,
            content=response.strip(),
            score=0.0,
            predecessors=(thought_id,),
            operation=ThoughtOperation.REFINE,
        )
        self._thoughts[new_id] = refined
        return refined

    def score(self, thought_id: str, criteria: str) -> GraphThought:
        """Score a thought against given criteria."""
        thought = self._thoughts[thought_id]

        prompt = f"""Evaluate this thought against the criteria.

Thought: {thought.content}
Criteria: {criteria}

Score from 0.0 to 1.0 and explain briefly.
Format: SCORE: <number>"""

        response = self._llm.generate(prompt)
        try:
            score_val = float(
                response.split("SCORE:")[1].strip().split()[0]
            )
        except (IndexError, ValueError):
            score_val = 0.5

        scored = GraphThought(
            thought_id=thought.thought_id,
            content=thought.content,
            score=score_val,
            predecessors=thought.predecessors,
            operation=ThoughtOperation.SCORE,
        )
        self._thoughts[thought.thought_id] = scored
        return scored


def solve_with_graph_of_thought(llm, problem: str) -> str:
    """
    Example: Use GoT to solve a complex problem.

    Strategy:
    1. Generate parallel initial approaches
    2. Score each approach
    3. Refine top approaches
    4. Aggregate the best refined thoughts
    5. Score and return the final answer
    """
    got = GraphOfThought(llm)

    # Step 1: Generate initial approaches
    initial_thoughts = got.generate(problem, n=4)

    # Step 2: Score each
    scored = tuple(
        got.score(t.thought_id, "correctness, completeness, feasibility")
        for t in initial_thoughts
    )

    # Step 3: Keep top 2 and refine
    top_two = sorted(scored, key=lambda t: t.score, reverse=True)[:2]
    refined = tuple(
        got.refine(t.thought_id, "Make this more concrete and actionable.")
        for t in top_two
    )

    # Step 4: Aggregate the refined thoughts
    final = got.aggregate(tuple(r.thought_id for r in refined))

    # Step 5: Final scoring
    result = got.score(final.thought_id, "overall quality and completeness")
    return result.content
```

### GoT vs ToT Comparison

```
                    CoT         ToT            GoT
Topology:          Chain       Tree           DAG (Directed Acyclic Graph)
Merging:           No          No             Yes
Parallel paths:    No          Yes            Yes
Refinement:        No          Limited        Full cycle
LLM calls:        1           O(b^d)         Flexible, controlled
Best for:         Simple       Exploration    Complex synthesis
                  reasoning    problems       and integration
```

---

## 5. Task Decomposition

### Core Concept

Task decomposition breaks a complex goal into a hierarchy of manageable subtasks. This is the foundation of planning in agent systems.

```
Task Decomposition Hierarchy:

  Goal: "Build a web scraping pipeline for price monitoring"
  |
  +-- Phase 1: Setup
  |   +-- 1.1 Identify target websites
  |   +-- 1.2 Analyze page structure (HTML/CSS selectors)
  |   +-- 1.3 Set up HTTP client with retry logic
  |
  +-- Phase 2: Extraction
  |   +-- 2.1 Build URL generator for product pages
  |   +-- 2.2 Write parser for each site format
  |   +-- 2.3 Handle pagination
  |   +-- 2.4 Extract price, title, availability
  |
  +-- Phase 3: Storage
  |   +-- 3.1 Design database schema
  |   +-- 3.2 Implement data insertion
  |   +-- 3.3 Add deduplication logic
  |
  +-- Phase 4: Monitoring
      +-- 4.1 Schedule periodic scraping
      +-- 4.2 Detect price changes
      +-- 4.3 Send alerts on significant changes
```

### Decomposition Strategies

```python
from dataclasses import dataclass
from enum import Enum


class DecompositionStrategy(Enum):
    LLM_BASED = "llm_based"           # Ask LLM to break down the task
    TEMPLATE_BASED = "template_based"   # Use predefined templates
    RECURSIVE = "recursive"             # Recursively decompose until atomic
    DEPENDENCY_AWARE = "dependency"      # Decompose respecting dependencies


@dataclass(frozen=True)
class Subtask:
    task_id: str
    description: str
    dependencies: tuple[str, ...]  # IDs of tasks that must complete first
    estimated_complexity: str       # "low", "medium", "high"
    tools_needed: tuple[str, ...]


@dataclass(frozen=True)
class TaskPlan:
    goal: str
    subtasks: tuple[Subtask, ...]

    @property
    def execution_order(self) -> list[list[Subtask]]:
        """Return subtasks grouped into parallelizable waves."""
        completed: set[str] = set()
        remaining = list(self.subtasks)
        waves: list[list[Subtask]] = []

        while remaining:
            # Find tasks whose dependencies are all completed
            ready = [
                t for t in remaining
                if all(dep in completed for dep in t.dependencies)
            ]
            if not ready:
                raise ValueError(
                    f"Circular dependency detected. Remaining: "
                    f"{[t.task_id for t in remaining]}"
                )
            waves.append(ready)
            for t in ready:
                completed.add(t.task_id)
                remaining.remove(t)

        return waves


class TaskDecomposer:
    """Decomposes complex goals into structured subtask plans."""

    def __init__(self, llm):
        self._llm = llm

    def decompose(self, goal: str, context: str = "") -> TaskPlan:
        prompt = f"""Break down this goal into concrete subtasks.

Goal: {goal}
Context: {context}

For each subtask provide:
- ID (e.g., "1.1")
- Description (one sentence)
- Dependencies (list of IDs that must be done first, or "none")
- Complexity: low / medium / high
- Tools needed (e.g., "web_search", "code_editor", "file_system")

Format as structured list. Aim for 5-15 subtasks.
Ensure tasks are atomic enough to be done in a single agent step."""

        response = self._llm.generate(prompt)
        return self._parse_plan(goal, response)

    def decompose_recursive(
        self, goal: str, max_depth: int = 3, current_depth: int = 0
    ) -> TaskPlan:
        """Recursively decompose until all subtasks are atomic."""
        plan = self.decompose(goal)

        if current_depth >= max_depth:
            return plan

        refined_subtasks = []
        for subtask in plan.subtasks:
            if subtask.estimated_complexity == "high":
                # Further decompose complex subtasks
                sub_plan = self.decompose_recursive(
                    subtask.description,
                    max_depth=max_depth,
                    current_depth=current_depth + 1,
                )
                refined_subtasks.extend(sub_plan.subtasks)
            else:
                refined_subtasks.append(subtask)

        return TaskPlan(
            goal=plan.goal,
            subtasks=tuple(refined_subtasks),
        )

    def _parse_plan(self, goal: str, response: str) -> TaskPlan:
        raise NotImplementedError
```

### Dependency Graph Visualization

```html preview title="Dependency Graph Visualization"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dependency Graph Visualization</title>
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
      --motion-total: 3360ms;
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
      max-width: 1936px;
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
    svg { display: block; width: 100%; min-width: 1936px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Dependency Graph Visualization</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1936 536" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-3-3-title 04-planning-reasoning-3-3-desc">
        <title id="04-planning-reasoning-3-3-title">Dependency Graph Visualization</title>
        <desc id="04-planning-reasoning-3-3-desc">Architecture diagram for Dependency Graph Visualization illustrating relationships across [1] Train model, [2] Write unit tests, [3] Build API, [4] Write Dockerfile and 4 related components.</desc>
        <defs>
          <pattern id="04-planning-reasoning-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="52" width="532" height="308" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="56" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="134" y="65" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">WAVE 1 (PARALLEL / IN…</text>
        <path class="dd-line-accent" d="M 240,112 H 280 Q 288,112 288,120 V 372 Q 288,380 296,380 H 600 Q 608,380 608,372 V 208 Q 608,200 616,200 H 728" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 252,212 H 296 Q 304,212 304,220 V 388 Q 304,396 312,396 H 616 Q 624,396 624,388 V 228 Q 624,220 632,220 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 240,312 H 282 a 6,6 0 0,1 12,0 H 312 Q 320,312 320,320 V 404 Q 320,412 328,412 H 632 Q 640,412 640,404 V 249 Q 640,241 648,241 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 572,216 H 602 a 6,6 0 0,1 12,0 H 648 Q 656,216 656,208 V 187 Q 656,179 664,179 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 908,206 H 944 V 203 H 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 1228,210 H 1360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 1536,210 H 1668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 240,112 H 280 Q 288,112 288,120 V 372 Q 288,380 296,380 H 600 Q 608,380 608,372 V 208 Q 608,200 616,200 H 728"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: [1] Train model, [2] Write unit tests, [3] Build API">
          <rect class="dd-mask" x="88" y="80" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="80" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="164" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[1] Train model</text>
          <rect class="dd-mask" x="72" y="180" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="180" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="162" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[2] Write unit tests</text>
          <rect class="dd-mask" x="88" y="280" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="280" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="164" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[3] Build API</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: [4] Write Dockerfile">
          <rect class="dd-mask" x="392" y="180" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="180" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[4] Write Dockerfile</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: [5] Integration test">
          <rect class="dd-mask" x="728" y="152" width="180" height="116" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="728" y="152" width="180" height="116" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="736" y="158" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="752" y="167" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="818" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[5] Integration test</text>
          <text class="dd-txt-muted" x="818" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Wave 2)</text>
          <text class="dd-wm-accent" x="900" y="262" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: [6] Deploy to staging">
          <rect class="dd-mask" x="1040" y="176" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1040" y="176" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1048" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1062" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1134" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[6] Deploy to staging</text>
          <text class="dd-txt-muted" x="1134" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Wave 3)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: [7] Run smoke tests">
          <rect class="dd-mask" x="1360" y="176" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1360" y="176" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1368" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1382" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1448" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[7] Run smoke tests</text>
          <text class="dd-txt-muted" x="1448" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Wave 4)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: [8] Deploy to production">
          <rect class="dd-mask" x="1668" y="176" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1668" y="176" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1676" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1690" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1774" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[8] Deploy to production</text>
          <text class="dd-txt-muted" x="1774" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Wave 5)</text>
        </g>
        <line class="dd-rule" x1="40" y1="484" x2="1896" y2="484" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="500" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="512" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="512" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### Decomposition Anti-Patterns

| Anti-Pattern         | Problem                                   | Fix                                     |
| -------------------- | ----------------------------------------- | --------------------------------------- |
| Too coarse           | "Build the backend" is not actionable     | Break into API routes, DB schema, auth  |
| Too granular         | "Import os module" wastes planning tokens | Group trivial steps into logical chunks |
| Missing dependencies | Steps fail because prereqs not done       | Explicitly model dependency edges       |
| Linear-only          | No parallelism, slower execution          | Identify independent subtasks           |
| No validation step   | Don't know if subtasks achieve the goal   | Add a verification subtask at the end   |

---

## 6. Plan-and-Execute

### Core Concept

The Plan-and-Execute pattern separates planning from execution into distinct phases. An LLM first generates a complete plan, then a (potentially different) LLM or agent executes each step, with optional replanning when things go wrong.

```html preview title="Core Concept"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Core Concept</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Core Concept</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1048" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-4-4-title 04-planning-reasoning-4-4-desc">
        <title id="04-planning-reasoning-4-4-title">Core Concept</title>
        <desc id="04-planning-reasoning-4-4-desc">Architecture diagram for Core Concept illustrating relationships across User Query, PLANNER (LLM) 'Given this goal, produce a step-by-step plan', Structured Plan: [Step 1] -&gt; [Step 2] -&gt; [Step 3] -&gt; [Step 4], EXECUTOR (A</desc>
        <defs>
          <pattern id="04-planning-reasoning-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,112 V 129 Q 472,132 469,132 H 469 Q 466,132 466,135 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 478,260 V 280 H 482 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 462,408 V 422 Q 462,428 468,428 H 469 Q 475,428 475,434 V 472" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 499,540 V 552 Q 499,560 507,560 H 600 Q 608,560 608,568 V 700 Q 608,708 600,708 H 511 Q 503,708 503,716 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 445,540 V 568 Q 445,576 453,576 H 461 Q 469,576 469,584 V 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 472,688 V 716 Q 472,724 464,724 H 445 Q 437,724 437,732 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 458,836 V 849 Q 458,856 465,856 H 465 Q 472,856 472,863 V 900" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-4-4-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 462,408 V 422 Q 462,428 468,428 H 469 Q 475,428 475,434 V 472"/>
        <rect class="dd-mask" x="616" y="628" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="658" y="637" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP SUCCEEDS</text>
        <rect class="dd-mask" x="477" y="592" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="511" y="601" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP FAILS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User Query">
          <rect class="dd-mask" x="396" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="420" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="472" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Query</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: PLANNER (LLM)">
          <rect class="dd-mask" x="376" y="176" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="176" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="470" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PLANNER (LLM)</text>
          <text class="dd-txt-muted" x="470" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Given this goal, produce a</text>
          <text class="dd-txt-muted" x="470" y="246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">step-by-step plan&#x27;</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Structured Plan:">
          <rect class="dd-mask" x="356" y="324" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="324" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Structured Plan:</text>
          <text class="dd-txt-muted" x="472" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Step 1] -&gt; [Step 2] -&gt; [Step 3] -&gt;</text>
          <text class="dd-txt-muted" x="472" y="394" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Step 4]</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: EXECUTOR (Agent)">
          <rect class="dd-mask" x="384" y="472" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="472" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="478" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="406" y="487" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="472" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EXECUTOR (Agent)</text>
          <text class="dd-txt-muted" x="472" y="527" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Executes steps one by one</text>
          <text class="dd-wm-accent" x="552" y="534" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: REPLANNER (LLM)">
          <rect class="dd-mask" x="372" y="620" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="620" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="626" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="635" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="472" y="657" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">REPLANNER (LLM)</text>
          <text class="dd-txt-muted" x="472" y="675" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Generate new / modified steps</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Record Result &amp; Continue Execution">
          <rect class="dd-mask" x="364" y="768" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="768" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="774" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="806" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Record Result &amp; Continue</text>
          <text class="dd-txt-ink" x="470" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execution</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Final Result">
          <rect class="dd-mask" x="396" y="900" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="900" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="906" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="915" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="943" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Final Result</text>
        </g>
        <line class="dd-rule" x1="40" y1="996" x2="920" y2="996" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1012" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1024" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1032" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1024" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1032" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1024" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1032" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### Implementation

```python
from dataclasses import dataclass
from enum import Enum
from typing import Any


class StepStatus(Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    SKIPPED = "skipped"


@dataclass(frozen=True)
class PlanStep:
    step_id: int
    description: str
    expected_output: str
    tools: tuple[str, ...]
    status: StepStatus = StepStatus.PENDING
    result: str = ""
    error: str = ""


@dataclass(frozen=True)
class ExecutionPlan:
    goal: str
    steps: tuple[PlanStep, ...]
    current_step: int = 0


class PlanAndExecuteAgent:
    """
    Two-phase agent: first plan, then execute.
    Supports replanning on failure.
    """

    def __init__(self, planner_llm, executor_llm, tools: dict, max_replans: int = 3):
        self._planner = planner_llm
        self._executor = executor_llm
        self._tools = tools
        self._max_replans = max_replans

    def run(self, goal: str) -> str:
        # Phase 1: Generate plan
        plan = self._create_plan(goal)
        replan_count = 0

        # Phase 2: Execute steps
        step_index = 0
        completed_results: list[tuple[int, str]] = []

        while step_index < len(plan.steps):
            step = plan.steps[step_index]

            # Update status to in-progress
            updated_step = PlanStep(
                step_id=step.step_id,
                description=step.description,
                expected_output=step.expected_output,
                tools=step.tools,
                status=StepStatus.IN_PROGRESS,
            )

            try:
                result = self._execute_step(updated_step, tuple(completed_results))
                completed_results.append((step.step_id, result))
                step_index += 1

            except Exception as e:
                if replan_count >= self._max_replans:
                    return f"Failed after {replan_count} replans. Last error: {e}"

                # Replan from the failed step onward
                plan = self._replan(
                    plan, step_index, str(e), tuple(completed_results)
                )
                replan_count += 1
                # Don't increment step_index -- retry the current step

        return self._synthesize_results(goal, tuple(completed_results))

    def _create_plan(self, goal: str) -> ExecutionPlan:
        prompt = f"""Create a step-by-step plan to achieve this goal.

Goal: {goal}

Available tools: {list(self._tools.keys())}

For each step provide:
1. A clear description of what to do
2. What output to expect
3. Which tools to use

Format each step as:
Step N: [description]
Expected: [expected output]
Tools: [tool1, tool2]"""

        response = self._planner.generate(prompt)
        steps = self._parse_steps(response)
        return ExecutionPlan(goal=goal, steps=tuple(steps))

    def _execute_step(
        self, step: PlanStep, prior_results: tuple[tuple[int, str], ...]
    ) -> str:
        context = "\n".join(
            f"Step {sid} result: {res}" for sid, res in prior_results
        )

        prompt = f"""Execute this step using the available tools.

Step: {step.description}
Expected output: {step.expected_output}
Available tools: {list(step.tools)}

Prior results:
{context}

Respond with the tool to call and its arguments."""

        response = self._executor.generate(prompt)
        tool_name, args = self._parse_tool_call(response)
        return self._tools[tool_name].run(**args)

    def _replan(
        self,
        original_plan: ExecutionPlan,
        failed_step_index: int,
        error: str,
        completed_results: tuple[tuple[int, str], ...],
    ) -> ExecutionPlan:
        completed_steps = original_plan.steps[:failed_step_index]
        failed_step = original_plan.steps[failed_step_index]

        prompt = f"""A plan step failed. Create a revised plan for the remaining work.

Original goal: {original_plan.goal}
Completed steps: {[s.description for s in completed_steps]}
Failed step: {failed_step.description}
Error: {error}

Completed results so far:
{chr(10).join(f"Step {sid}: {res}" for sid, res in completed_results)}

Create new steps to achieve the original goal, working around the failure.
You may retry the failed step with a different approach or skip it if possible."""

        response = self._planner.generate(prompt)
        new_steps = self._parse_steps(response)

        return ExecutionPlan(
            goal=original_plan.goal,
            steps=tuple(list(completed_steps) + new_steps),
            current_step=failed_step_index,
        )

    def _synthesize_results(
        self, goal: str, results: tuple[tuple[int, str], ...]
    ) -> str:
        prompt = f"""Synthesize the results of all completed steps into a final answer.

Goal: {goal}
Step results:
{chr(10).join(f"Step {sid}: {res}" for sid, res in results)}

Provide a clear, complete answer to the original goal."""

        return self._planner.generate(prompt)

    def _parse_steps(self, response: str) -> list[PlanStep]:
        raise NotImplementedError

    def _parse_tool_call(self, response: str) -> tuple[str, dict]:
        raise NotImplementedError
```

### Plan-and-Execute vs ReAct

```
ReAct (interleaved reasoning + acting):

  Think -> Act -> Observe -> Think -> Act -> Observe -> ... -> Answer

  + Highly adaptive, adjusts each step
  + Works well with uncertain environments
  - Can wander, no global plan
  - Hard to estimate progress or total cost


Plan-and-Execute (separated phases):

  Plan: [S1, S2, S3, S4, S5]
  Execute: S1 -> S2 -> S3 (fail) -> Replan -> S3' -> S4' -> Answer

  + Clear progress tracking
  + Can estimate cost upfront
  + Easier to debug and audit
  - Planning overhead for simple tasks
  - Plan may be wrong (need replanning)


Hybrid (LangGraph-style):

  Plan -> Execute S1 -> Evaluate -> Maybe Replan -> Execute S2 -> ...

  Combines benefits of both approaches.
```

### When to Use Plan-and-Execute

- Multi-tool workflows with 5+ steps
- Tasks where order matters (e.g., create DB before inserting data)
- When you need cost estimation before execution
- When audit trails and reproducibility matter
- Long-running tasks where partial progress should be preserved

---

## 7. Self-Reflection and Critique

### Core Concept

Self-reflection enables agents to evaluate their own outputs, identify mistakes, and iteratively improve. This creates a feedback loop that catches errors before they reach the user.

```html preview title="Core Concept"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Core Concept</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Core Concept</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-5-5-title 04-planning-reasoning-5-5-desc">
        <title id="04-planning-reasoning-5-5-title">Core Concept</title>
        <desc id="04-planning-reasoning-5-5-desc">Architecture diagram for Core Concept illustrating relationships across Task, Execute, Evaluate, Output and 1 related components.</desc>
        <defs>
          <pattern id="04-planning-reasoning-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 184,164 H 198 Q 204,164 204,170 V 171 Q 204,177 210,177 H 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-5-5-arrow)"/>
        <path class="dd-line-accent" d="M 412,170 H 432 V 174 H 504" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 656,159 H 668 Q 676,159 676,151 V 116 Q 676,108 684,108 H 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 656,181 H 684 Q 692,181 692,189 V 213 Q 692,221 700,221 H 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 756,199 H 716 Q 708,199 708,191 V 68 Q 708,60 700,60 H 228 Q 220,60 220,68 V 147 Q 220,155 228,155 H 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-5-5-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 412,170 H 432 V 174 H 504"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Task">
          <rect class="dd-mask" x="48" y="136" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="136" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="116" y="168" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Execute">
          <rect class="dd-mask" x="276" y="128" width="136" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="276" y="128" width="136" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execute</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Evaluate">
          <rect class="dd-mask" x="504" y="128" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="504" y="128" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="512" y="134" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="532" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="580" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluate</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Output, Improve">
          <rect class="dd-mask" x="756" y="80" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="756" y="80" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="824" y="112" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Output</text>
          <rect class="dd-mask" x="756" y="172" width="136" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="756" y="172" width="136" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="824" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Improve</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="920" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### The Reflexion Pattern

Reflexion (Shinn et al., 2023) adds persistent memory of past failures to prevent repeating mistakes.

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class ReflexionMemory:
    attempt_number: int
    action_taken: str
    result: str
    reflection: str
    should_retry: bool


class ReflexionAgent:
    """
    Agent that reflects on failures and accumulates wisdom
    across attempts.
    """

    def __init__(self, llm, tools: dict, max_attempts: int = 5):
        self._llm = llm
        self._tools = tools
        self._max_attempts = max_attempts

    def run(self, task: str) -> str:
        memories: list[ReflexionMemory] = []

        for attempt in range(1, self._max_attempts + 1):
            # Generate action informed by past reflections
            action, result = self._attempt(task, tuple(memories))

            # Evaluate the result
            evaluation = self._evaluate(task, result)

            if evaluation["success"]:
                return result

            # Reflect on the failure
            reflection = self._reflect(task, result, evaluation, tuple(memories))

            memories.append(ReflexionMemory(
                attempt_number=attempt,
                action_taken=action,
                result=result,
                reflection=reflection,
                should_retry=True,
            ))

        return f"Failed after {self._max_attempts} attempts. Last result: {result}"

    def _attempt(self, task: str, memories: tuple[ReflexionMemory, ...]) -> tuple[str, str]:
        memory_context = ""
        if memories:
            memory_context = "Previous attempts and reflections:\n"
            for m in memories:
                memory_context += (
                    f"\nAttempt {m.attempt_number}:\n"
                    f"  Action: {m.action_taken}\n"
                    f"  Result: {m.result}\n"
                    f"  Reflection: {m.reflection}\n"
                )

        prompt = f"""Complete this task. Learn from any previous failed attempts.

Task: {task}
{memory_context}

Based on the above reflections, what is the best approach now?
Provide your action and execute it."""

        response = self._llm.generate(prompt)
        action = self._extract_action(response)
        result = self._execute_action(action)
        return action, result

    def _evaluate(self, task: str, result: str) -> dict:
        prompt = f"""Evaluate whether this result successfully completes the task.

Task: {task}
Result: {result}

Respond in this format:
SUCCESS: true/false
ISSUES: [list any problems]
SCORE: 0.0 to 1.0"""

        response = self._llm.generate(prompt)
        return self._parse_evaluation(response)

    def _reflect(
        self,
        task: str,
        result: str,
        evaluation: dict,
        memories: tuple[ReflexionMemory, ...],
    ) -> str:
        prompt = f"""Reflect on why this attempt failed and what to do differently.

Task: {task}
Result: {result}
Issues: {evaluation.get('issues', [])}

Previous reflections:
{chr(10).join(m.reflection for m in memories) if memories else 'None'}

Provide a specific, actionable reflection:
1. What went wrong?
2. What should be done differently next time?
3. What new information or approach should be tried?"""

        return self._llm.generate(prompt)

    def _extract_action(self, response: str) -> str:
        raise NotImplementedError

    def _execute_action(self, action: str) -> str:
        raise NotImplementedError

    def _parse_evaluation(self, response: str) -> dict:
        raise NotImplementedError
```

### Self-Critique Pattern

A lighter-weight pattern where the LLM critiques its own output immediately.

```python
class SelfCritiqueChain:
    """Generate -> Critique -> Revise pipeline."""

    def __init__(self, llm, max_revisions: int = 3):
        self._llm = llm
        self._max_revisions = max_revisions

    def run(self, task: str) -> str:
        # Initial generation
        output = self._generate(task)

        for _ in range(self._max_revisions):
            critique = self._critique(task, output)

            if critique["is_satisfactory"]:
                return output

            output = self._revise(task, output, critique["feedback"])

        return output

    def _generate(self, task: str) -> str:
        return self._llm.generate(
            f"Complete this task thoroughly:\n{task}"
        )

    def _critique(self, task: str, output: str) -> dict:
        prompt = f"""Critically evaluate this output for the given task.

Task: {task}
Output: {output}

Check for:
1. Correctness: Are there any factual errors?
2. Completeness: Does it fully address the task?
3. Quality: Is it well-structured and clear?
4. Edge cases: Are edge cases handled?

Format:
IS_SATISFACTORY: true/false
FEEDBACK: [specific issues to fix]"""

        response = self._llm.generate(prompt)
        return self._parse_critique(response)

    def _revise(self, task: str, output: str, feedback: str) -> str:
        prompt = f"""Revise this output based on the feedback.

Original task: {task}
Current output: {output}
Feedback: {feedback}

Provide an improved version that addresses all feedback points."""

        return self._llm.generate(prompt)

    def _parse_critique(self, response: str) -> dict:
        raise NotImplementedError
```

### Reflection Strategies Comparison

| Strategy                 | LLM Calls                     | Memory | Best For                   |
| ------------------------ | ----------------------------- | ------ | -------------------------- |
| Single self-critique     | 2 (generate + critique)       | None   | Quick quality check        |
| Generate-critique-revise | 3-6                           | None   | Medium quality needs       |
| Reflexion                | 3N (attempt + eval + reflect) | Yes    | Tasks with trial-and-error |
| Constitutional AI style  | 2-4 per principle             | None   | Safety and alignment       |
| Debate (multi-agent)     | 4-10                          | Shared | High-stakes decisions      |

---

## 8. Structured Output for Planning

### Why Structure Matters

Unstructured plans are ambiguous. Structured plans are parseable, validatable, and executable by code.

```
Unstructured:
  "First, search the web for the latest data. Then analyze it.
   After that, write a report and email it."

  Problems:
  - What does "latest data" mean?
  - What kind of analysis?
  - Who gets the email?
  - What if search returns nothing?

Structured:
  {
    "steps": [
      {
        "id": 1,
        "action": "web_search",
        "params": {"query": "Q3 2025 revenue data ACME Corp"},
        "expected_output": "revenue_figures",
        "on_failure": "retry_with_alternative_query"
      },
      ...
    ]
  }
```

### JSON Plan Schema

```python
from dataclasses import dataclass
from enum import Enum


class FailureStrategy(Enum):
    RETRY = "retry"
    SKIP = "skip"
    REPLAN = "replan"
    ABORT = "abort"


# This schema is used both for validation and as the prompt template
PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "goal": {"type": "string", "description": "The high-level objective"},
        "steps": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "step_id": {"type": "integer"},
                    "description": {"type": "string"},
                    "action": {
                        "type": "string",
                        "enum": [
                            "web_search", "code_execute", "file_read",
                            "file_write", "api_call", "llm_generate",
                            "human_input",
                        ],
                    },
                    "parameters": {"type": "object"},
                    "dependencies": {
                        "type": "array",
                        "items": {"type": "integer"},
                        "description": "step_ids that must complete first",
                    },
                    "expected_output": {
                        "type": "string",
                        "description": "What this step should produce",
                    },
                    "on_failure": {
                        "type": "string",
                        "enum": ["retry", "skip", "replan", "abort"],
                    },
                    "max_retries": {"type": "integer", "default": 2},
                },
                "required": [
                    "step_id", "description", "action",
                    "dependencies", "on_failure",
                ],
            },
        },
        "success_criteria": {
            "type": "string",
            "description": "How to verify the goal is achieved",
        },
    },
    "required": ["goal", "steps", "success_criteria"],
}


@dataclass(frozen=True)
class StructuredStep:
    step_id: int
    description: str
    action: str
    parameters: dict
    dependencies: tuple[int, ...]
    expected_output: str
    on_failure: FailureStrategy
    max_retries: int = 2


@dataclass(frozen=True)
class StructuredPlan:
    goal: str
    steps: tuple[StructuredStep, ...]
    success_criteria: str

    def validate(self) -> list[str]:
        """Validate plan for common issues."""
        errors = []
        step_ids = {s.step_id for s in self.steps}

        for step in self.steps:
            # Check dependency references are valid
            for dep in step.dependencies:
                if dep not in step_ids:
                    errors.append(
                        f"Step {step.step_id} depends on non-existent step {dep}"
                    )
                if dep >= step.step_id:
                    errors.append(
                        f"Step {step.step_id} depends on later step {dep} "
                        f"(forward dependency)"
                    )

        # Check for cycles (simple topological sort check)
        visited: set[int] = set()
        temp: set[int] = set()
        step_map = {s.step_id: s for s in self.steps}

        def has_cycle(sid: int) -> bool:
            if sid in temp:
                return True
            if sid in visited:
                return False
            temp.add(sid)
            for dep in step_map[sid].dependencies:
                if has_cycle(dep):
                    return True
            temp.discard(sid)
            visited.add(sid)
            return False

        for s in self.steps:
            if has_cycle(s.step_id):
                errors.append("Circular dependency detected in plan")
                break

        return errors

    def topological_order(self) -> list[list[StructuredStep]]:
        """Return steps grouped into parallelizable waves."""
        completed: set[int] = set()
        remaining = list(self.steps)
        waves: list[list[StructuredStep]] = []

        while remaining:
            ready = [
                s for s in remaining
                if all(d in completed for d in s.dependencies)
            ]
            if not ready:
                raise ValueError("Cannot resolve dependencies")
            waves.append(ready)
            for s in ready:
                completed.add(s.step_id)
                remaining.remove(s)

        return waves
```

### Generating Structured Plans from LLMs

````python
import json


class StructuredPlanner:
    """Generate validated, structured plans using LLM with JSON output."""

    def __init__(self, llm, schema: dict = PLAN_SCHEMA):
        self._llm = llm
        self._schema = schema

    def create_plan(self, goal: str, context: str = "") -> StructuredPlan:
        prompt = f"""Create a detailed execution plan as JSON.

Goal: {goal}
Context: {context}

You must follow this JSON schema exactly:
{json.dumps(self._schema, indent=2)}

Important rules:
1. Each step_id must be unique and sequential starting from 1.
2. Dependencies must reference earlier step_ids only.
3. Choose the most appropriate action for each step.
4. Set on_failure based on whether the step is critical.
5. Be specific in descriptions and parameters.

Respond with ONLY valid JSON, no other text."""

        response = self._llm.generate(prompt)
        plan_dict = json.loads(self._extract_json(response))
        plan = self._dict_to_plan(plan_dict)

        # Validate
        errors = plan.validate()
        if errors:
            # Ask LLM to fix the plan
            return self._fix_plan(plan, errors)

        return plan

    def _fix_plan(self, plan: StructuredPlan, errors: list[str]) -> StructuredPlan:
        prompt = f"""This plan has validation errors. Fix them.

Current plan: {json.dumps(self._plan_to_dict(plan), indent=2)}
Errors: {errors}

Respond with the corrected JSON plan only."""

        response = self._llm.generate(prompt)
        plan_dict = json.loads(self._extract_json(response))
        return self._dict_to_plan(plan_dict)

    def _extract_json(self, text: str) -> str:
        """Extract JSON from LLM response that may include markdown fences."""
        if "```json" in text:
            return text.split("```json")[1].split("```")[0].strip()
        if "```" in text:
            return text.split("```")[1].split("```")[0].strip()
        return text.strip()

    def _dict_to_plan(self, d: dict) -> StructuredPlan:
        steps = tuple(
            StructuredStep(
                step_id=s["step_id"],
                description=s["description"],
                action=s["action"],
                parameters=s.get("parameters", {}),
                dependencies=tuple(s.get("dependencies", [])),
                expected_output=s.get("expected_output", ""),
                on_failure=FailureStrategy(s.get("on_failure", "replan")),
                max_retries=s.get("max_retries", 2),
            )
            for s in d["steps"]
        )
        return StructuredPlan(
            goal=d["goal"],
            steps=steps,
            success_criteria=d.get("success_criteria", ""),
        )

    def _plan_to_dict(self, plan: StructuredPlan) -> dict:
        return {
            "goal": plan.goal,
            "steps": [
                {
                    "step_id": s.step_id,
                    "description": s.description,
                    "action": s.action,
                    "parameters": s.parameters,
                    "dependencies": list(s.dependencies),
                    "expected_output": s.expected_output,
                    "on_failure": s.on_failure.value,
                    "max_retries": s.max_retries,
                }
                for s in plan.steps
            ],
            "success_criteria": plan.success_criteria,
        }
````

---

## 9. Replanning Strategies

### When to Replan

```html preview title="When to Replan"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>When to Replan</title>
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
      --motion-total: 2800ms;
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
      max-width: 1244px;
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
    svg { display: block; width: 100%; min-width: 1244px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>When to Replan</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1244 860" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-6-6-title 04-planning-reasoning-6-6-desc">
        <title id="04-planning-reasoning-6-6-title">When to Replan</title>
        <desc id="04-planning-reasoning-6-6-desc">Architecture diagram for When to Replan illustrating relationships across Step Failed?, Continue to next step, Retries remaining?, Retry same step and 9 related components.</desc>
        <defs>
          <pattern id="04-planning-reasoning-6-6-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-6-6-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-6-6-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-6-6-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-6-6-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-6-6-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 559,104 V 116 Q 559,124 551,124 H 258 Q 250,124 250,132 V 220" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-6-6-arrow-accent)"/>
        <path class="dd-line-muted" d="M 584,104 V 132 Q 584,140 576,140 H 476 Q 468,140 468,148 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 442,280 V 292 Q 442,300 434,300 H 144 Q 136,300 136,308 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 494,280 V 308 Q 494,316 486,316 H 336 Q 328,316 328,324 V 424" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 303,488 V 500 Q 303,508 311,508 H 1136 Q 1144,508 1144,516 V 652 Q 1144,660 1136,660 H 516 Q 508,660 508,668 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 353,488 V 516 Q 353,524 361,524 H 1152 Q 1160,524 1160,532 V 668 Q 1160,676 1152,676 H 712 Q 704,676 704,684 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 608,104 V 148 Q 608,156 616,156 H 674 Q 682,156 682,164 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 654,280 V 324 Q 654,332 646,332 H 562 Q 554,332 554,340 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 710,280 V 340 Q 710,348 718,348 H 790 Q 798,348 798,356 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 633,104 V 164 Q 633,172 641,172 H 676 a 6,6 0 0,1 12,0 H 916 Q 924,172 924,180 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 889,280 V 356 Q 889,364 897,364 H 1022 Q 1030,364 1030,372 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 959,280 V 372 Q 959,380 967,380 H 1024 a 6,6 0 0,1 12,0 H 1168 Q 1176,380 1176,388 V 532 Q 1176,540 1168,540 H 1166 a 6,6 0 0,0 -12,0 H 1150 a 6,6 0 0,0 -12,0 H 602 Q 594,540 594,548 V 584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-6-6-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 559,104 V 116 Q 559,124 551,124 H 258 Q 250,124 250,132 V 220"/>
        <rect class="dd-mask" x="392" y="105" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="404" y="114" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="510" y="121" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="130" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="273" y="281" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="289" y="290" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="399" y="297" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="411" y="306" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="712" y="489" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="724" y="498" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="740" y="505" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="756" y="514" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="629" y="137" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="645" y="146" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="588" y="313" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="604" y="322" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="742" y="329" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="754" y="338" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="762" y="153" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="778" y="162" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="944" y="345" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="960" y="354" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="873" y="521" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="885" y="530" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Step Failed?">
          <rect class="dd-mask" x="528" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="528" y="48" width="136" height="56" rx="20" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="596" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step Failed?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Continue to next step, Retries remaining?, Environment changed?">
          <rect class="dd-mask" x="156" y="220" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="156" y="220" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="250" y="252" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Continue to next step</text>
          <rect class="dd-mask" x="384" y="216" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="216" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="222" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="231" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="468" y="259" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retries remaining?</text>
          <rect class="dd-mask" x="592" y="216" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="216" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="222" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="620" y="231" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="682" y="259" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Environment changed?</text>
          <rect class="dd-mask" x="812" y="216" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="812" y="216" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="820" y="222" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="840" y="231" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="924" y="259" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New information available?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Retry same step, Is step critical?, Full replan (assumptions invalidate">
          <rect class="dd-mask" x="64" y="428" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="428" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="136" y="460" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retry same step</text>
          <rect class="dd-mask" x="248" y="424" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="424" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="256" y="430" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="276" y="439" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="328" y="467" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is step critical?</text>
          <rect class="dd-mask" x="448" y="428" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="428" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="554" y="453" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Full replan (assumptions</text>
          <text class="dd-txt-ink" x="554" y="468" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">invalidated)</text>
          <rect class="dd-mask" x="700" y="428" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="428" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="798" y="453" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partial replan (adjust</text>
          <text class="dd-txt-ink" x="798" y="468" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">remaining steps)</text>
          <rect class="dd-mask" x="936" y="428" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="936" y="428" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1030" y="453" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incorporate &amp; partial</text>
          <text class="dd-txt-ink" x="1030" y="468" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">replan</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Retry with different approach">
          <rect class="dd-mask" x="504" y="584" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="584" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="594" y="609" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retry with different</text>
          <text class="dd-txt-ink" x="594" y="624" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">approach</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Skip step, continue, Full replan">
          <rect class="dd-mask" x="420" y="720" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="720" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="508" y="752" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Skip step, continue</text>
          <rect class="dd-mask" x="636" y="720" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="720" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="704" y="752" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Full replan</text>
        </g>
        <line class="dd-rule" x1="40" y1="808" x2="1204" y2="808" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="824" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="836" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="836" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### Replanning Strategies

```python
from dataclasses import dataclass
from enum import Enum
from typing import Any


class ReplanTrigger(Enum):
    STEP_FAILURE = "step_failure"
    TIMEOUT = "timeout"
    NEW_INFORMATION = "new_information"
    ENVIRONMENT_CHANGE = "environment_change"
    USER_FEEDBACK = "user_feedback"
    COST_OVERRUN = "cost_overrun"


@dataclass(frozen=True)
class ReplanContext:
    trigger: ReplanTrigger
    failed_step_index: int
    error_message: str
    completed_steps: tuple[dict, ...]  # {step_id, result} pairs
    remaining_steps: tuple[dict, ...]
    total_cost_so_far: float
    budget_remaining: float


class AdaptivePlanner:
    """Planner with multiple replanning strategies."""

    def __init__(self, llm, tools: dict):
        self._llm = llm
        self._tools = tools

    def replan(self, original_goal: str, context: ReplanContext) -> list[dict]:
        """Select and apply the appropriate replanning strategy."""
        strategy = self._select_strategy(context)

        strategy_handlers = {
            "retry_modified": self._retry_with_modification,
            "partial_replan": self._partial_replan,
            "full_replan": self._full_replan,
            "skip_and_continue": self._skip_and_continue,
            "abort": self._abort,
        }

        handler = strategy_handlers[strategy]
        return handler(original_goal, context)

    def _select_strategy(self, context: ReplanContext) -> str:
        """Decide which replanning strategy to use."""
        # Cost guard: if we've used > 80% of budget, be conservative
        if context.budget_remaining < context.total_cost_so_far * 0.25:
            return "abort"

        # If only 1-2 steps remain, just retry with modification
        if len(context.remaining_steps) <= 2:
            return "retry_modified"

        # Environment change invalidates assumptions -- full replan
        if context.trigger == ReplanTrigger.ENVIRONMENT_CHANGE:
            return "full_replan"

        # New information might only affect some steps
        if context.trigger == ReplanTrigger.NEW_INFORMATION:
            return "partial_replan"

        # Step failure with retries exhausted
        if context.trigger == ReplanTrigger.STEP_FAILURE:
            return "partial_replan"

        return "full_replan"

    def _retry_with_modification(
        self, goal: str, context: ReplanContext
    ) -> list[dict]:
        """Retry the failed step with a modified approach."""
        prompt = f"""A step failed. Suggest a modified approach.

Goal: {goal}
Failed step: {context.remaining_steps[0] if context.remaining_steps else 'N/A'}
Error: {context.error_message}

What is an alternative way to accomplish this step?
Keep the same output format but change the approach."""

        response = self._llm.generate(prompt)
        return self._parse_steps(response)

    def _partial_replan(self, goal: str, context: ReplanContext) -> list[dict]:
        """Replan only the remaining steps, keeping completed work."""
        completed_summary = "\n".join(
            f"  Step {s['step_id']}: {s.get('result', 'done')}"
            for s in context.completed_steps
        )

        prompt = f"""Replan the remaining steps. Keep completed work intact.

Goal: {goal}
Completed so far:
{completed_summary}

Failed at: {context.error_message}

Create new steps to complete the goal from this point forward.
You have these results available from completed steps."""

        response = self._llm.generate(prompt)
        return self._parse_steps(response)

    def _full_replan(self, goal: str, context: ReplanContext) -> list[dict]:
        """Create an entirely new plan, informed by what was learned."""
        lessons = "\n".join(
            f"- Step {s['step_id']}: {s.get('result', 'completed')}"
            for s in context.completed_steps
        )

        prompt = f"""Create a completely new plan. The previous approach failed.

Goal: {goal}
What we learned from the previous attempt:
{lessons}
Failure: {context.error_message}

Create a new plan that avoids the previous failure mode.
You may reuse results from completed steps if still valid."""

        response = self._llm.generate(prompt)
        return self._parse_steps(response)

    def _skip_and_continue(
        self, goal: str, context: ReplanContext
    ) -> list[dict]:
        """Skip the failed step and continue with remaining."""
        return [s for s in context.remaining_steps[1:]]

    def _abort(self, goal: str, context: ReplanContext) -> list[dict]:
        """Return empty plan, signaling abort."""
        return []

    def _parse_steps(self, response: str) -> list[dict]:
        raise NotImplementedError
```

### Partial vs Full Replanning

```
Partial Replan (preserves completed work):

  Original:  [S1:done] [S2:done] [S3:FAIL] [S4] [S5]
  After:     [S1:done] [S2:done] [S3':new] [S4':new] [S5':new]

  + Saves tokens (don't re-plan completed steps)
  + Preserves useful intermediate results
  - May miss that earlier assumptions were wrong


Full Replan (start from scratch):

  Original:  [S1:done] [S2:done] [S3:FAIL] [S4] [S5]
  After:     [S1':new] [S2':new] [S3':new] [S4':new]

  + Can take a completely different approach
  + Catches flawed assumptions from early steps
  - More expensive (re-does completed work)
  - Wastes already-computed results
```

### Budget-Aware Replanning

```python
@dataclass(frozen=True)
class CostEstimate:
    llm_tokens: int
    tool_calls: int
    estimated_cost_usd: float


def should_replan_given_budget(
    estimated_replan_cost: CostEstimate,
    budget_remaining: float,
    completion_percentage: float,
    importance: str,  # "critical", "important", "nice_to_have"
) -> bool:
    """Decide whether replanning is worth the cost."""
    if importance == "critical":
        # Always replan critical tasks if budget allows
        return estimated_replan_cost.estimated_cost_usd <= budget_remaining

    if importance == "important":
        # Replan if we're less than 70% done and have budget
        return (
            completion_percentage < 0.7
            and estimated_replan_cost.estimated_cost_usd <= budget_remaining * 0.5
        )

    # Nice-to-have: only replan if cheap and early
    return (
        completion_percentage < 0.3
        and estimated_replan_cost.estimated_cost_usd <= budget_remaining * 0.2
    )
```

---

## 10. Reasoning Under Uncertainty

### Core Challenge

Agents must make decisions with incomplete information, unreliable tool outputs, and ambiguous user intent. Good agents quantify their uncertainty and act accordingly.

```html preview title="Core Challenge"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Core Challenge</title>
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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Core Challenge</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 412" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-7-7-title 04-planning-reasoning-7-7-desc">
        <title id="04-planning-reasoning-7-7-title">Core Challenge</title>
        <desc id="04-planning-reasoning-7-7-desc">Architecture diagram for Core Challenge illustrating relationships across User Intent - Ambiguous query - Missing context - Implicit goals, Tool Reliability - API failures - Partial results - Wrong formats, World State -</desc>
        <defs>
          <pattern id="04-planning-reasoning-7-7-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-7-7-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-7-7-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-7-7-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-7-7-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-7-7-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 212,132 V 144 Q 212,152 220,152 H 419 Q 427,152 427,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-7-7-arrow-accent)"/>
        <path class="dd-line-muted" d="M 466,132 V 161 Q 466,168 473,168 H 473 Q 480,168 480,175 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-7-7-arrow)"/>
        <path class="dd-line-muted" d="M 734,132 V 176 Q 734,184 726,184 H 541 Q 533,184 533,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-7-7-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 212,132 V 144 Q 212,152 220,152 H 419 Q 427,152 427,160 V 228"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: User Intent, Tool Reliability, World State">
          <rect class="dd-mask" x="112" y="48" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="112" y="48" width="200" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="120" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="136" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="212" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Intent</text>
          <text class="dd-txt-muted" x="212" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Ambiguous query · - Missing</text>
          <text class="dd-txt-muted" x="212" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">context · - Implicit goals</text>
          <rect class="dd-mask" x="352" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="48" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="466" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tool Reliability</text>
          <text class="dd-txt-muted" x="466" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- API failures · - Partial results ·</text>
          <text class="dd-txt-muted" x="466" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Wrong formats</text>
          <rect class="dd-mask" x="620" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="620" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="628" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="646" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="734" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">World State</text>
          <text class="dd-txt-muted" x="734" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Stale data · - Race conditions · -</text>
          <text class="dd-txt-muted" x="734" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Changing env</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Agent Reasoning Under Uncertainty">
          <rect class="dd-mask" x="368" y="228" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="228" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="480" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Reasoning Under</text>
          <text class="dd-txt-ink" x="480" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Uncertainty</text>
          <text class="dd-txt-muted" x="480" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Estimate confidence -&gt; Act</text>
          <text class="dd-txt-muted" x="480" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">accordingly) · - High confidence…</text>
          <text class="dd-wm-accent" x="584" y="322" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="360" x2="920" y2="360" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="376" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="388" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="396" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="388" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="396" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="388" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="396" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="388" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="396" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Confidence Estimation

```python
from dataclasses import dataclass
from enum import Enum


class ConfidenceLevel(Enum):
    HIGH = "high"        # > 0.8
    MEDIUM = "medium"    # 0.5 - 0.8
    LOW = "low"          # 0.2 - 0.5
    VERY_LOW = "very_low"  # < 0.2


@dataclass(frozen=True)
class ConfidenceAssessment:
    score: float  # 0.0 to 1.0
    level: ConfidenceLevel
    reasoning: str
    uncertainties: tuple[str, ...]
    suggested_action: str


class UncertaintyAwareAgent:
    """Agent that estimates and acts on its uncertainty."""

    def __init__(self, llm, tools: dict):
        self._llm = llm
        self._tools = tools

    def assess_confidence(self, task: str, context: str) -> ConfidenceAssessment:
        """Ask the LLM to assess its confidence before acting."""
        prompt = f"""Before acting on this task, assess your confidence.

Task: {task}
Available context: {context}

Rate your confidence from 0.0 to 1.0 and explain:
1. CONFIDENCE_SCORE: (0.0 to 1.0)
2. UNCERTAINTIES: (list what you're unsure about)
3. SUGGESTED_ACTION: One of:
   - "execute" (confident enough to proceed)
   - "execute_and_verify" (proceed but double-check)
   - "clarify" (ask user for more info)
   - "fallback" (use a safer, simpler approach)"""

        response = self._llm.generate(prompt)
        return self._parse_assessment(response)

    def act_with_uncertainty(self, task: str, context: str = "") -> str:
        """Execute a task with uncertainty-aware decision making."""
        assessment = self.assess_confidence(task, context)

        if assessment.level == ConfidenceLevel.HIGH:
            return self._execute_directly(task, context)

        if assessment.level == ConfidenceLevel.MEDIUM:
            result = self._execute_directly(task, context)
            verification = self._verify_result(task, result)
            if verification["is_correct"]:
                return result
            return self._execute_with_fallback(task, context)

        if assessment.level == ConfidenceLevel.LOW:
            clarification = self._request_clarification(task, assessment.uncertainties)
            if clarification:
                return self.act_with_uncertainty(task, f"{context}\n{clarification}")
            return self._execute_with_fallback(task, context)

        # VERY_LOW: refuse or use safest possible approach
        return (
            f"I'm not confident enough to proceed with this task. "
            f"Uncertainties: {', '.join(assessment.uncertainties)}"
        )

    def _execute_directly(self, task: str, context: str) -> str:
        raise NotImplementedError

    def _verify_result(self, task: str, result: str) -> dict:
        raise NotImplementedError

    def _execute_with_fallback(self, task: str, context: str) -> str:
        raise NotImplementedError

    def _request_clarification(
        self, task: str, uncertainties: tuple[str, ...]
    ) -> str:
        raise NotImplementedError

    def _parse_assessment(self, response: str) -> ConfidenceAssessment:
        raise NotImplementedError
```

### Fallback Strategies

```python
@dataclass(frozen=True)
class FallbackChain:
    """Chain of increasingly conservative strategies."""
    strategies: tuple[str, ...]

    # Example chains for different scenarios:
    # Code generation: ("generate", "generate_with_tests", "generate_skeleton", "ask_human")
    # Search: ("semantic_search", "keyword_search", "browse_manually", "ask_human")
    # API call: ("call_api", "call_backup_api", "use_cached_data", "return_error")


class FallbackExecutor:
    """Execute with automatic fallback through a chain of strategies."""

    def __init__(self, llm, strategies: dict):
        self._llm = llm
        self._strategies = strategies

    def execute_with_fallbacks(
        self, task: str, fallback_chain: FallbackChain
    ) -> tuple[str, str]:
        """Try each strategy in order until one succeeds.

        Returns:
            Tuple of (result, strategy_used).
        """
        errors = []

        for strategy_name in fallback_chain.strategies:
            strategy = self._strategies.get(strategy_name)
            if strategy is None:
                continue

            try:
                result = strategy.execute(task)
                return result, strategy_name
            except Exception as e:
                errors.append(f"{strategy_name}: {e}")
                continue

        error_summary = "; ".join(errors)
        raise RuntimeError(
            f"All fallback strategies exhausted. Errors: {error_summary}"
        )
```

### Handling Ambiguous User Intent

```python
class IntentDisambiguator:
    """Detect and resolve ambiguous user requests."""

    def __init__(self, llm):
        self._llm = llm

    def analyze_intent(self, user_query: str) -> dict:
        prompt = f"""Analyze this user request for ambiguity.

Request: "{user_query}"

Identify:
1. CLEAR_INTENT: What the user most likely wants (best guess)
2. ALTERNATIVE_INTENTS: Other possible interpretations (list 2-3)
3. AMBIGUITY_SCORE: 0.0 (perfectly clear) to 1.0 (very ambiguous)
4. CLARIFYING_QUESTIONS: Questions that would resolve ambiguity

Format as structured response."""

        response = self._llm.generate(prompt)
        return self._parse_intent_analysis(response)

    def should_clarify(self, analysis: dict, threshold: float = 0.4) -> bool:
        """Determine if we should ask for clarification."""
        return analysis.get("ambiguity_score", 0.0) > threshold

    def generate_clarification(self, analysis: dict) -> str:
        """Generate a user-friendly clarification request."""
        questions = analysis.get("clarifying_questions", [])
        if not questions:
            return ""

        formatted = "\n".join(f"- {q}" for q in questions[:3])
        return (
            f"I want to make sure I understand your request correctly. "
            f"Could you clarify:\n{formatted}"
        )

    def _parse_intent_analysis(self, response: str) -> dict:
        raise NotImplementedError
```

---

## 11. Planning for Code Tasks

### File-Level Planning

Before modifying code, agents should create a file-level plan that identifies which files to read, modify, create, or delete.

```
Code Task Planning Pipeline:

  User Request: "Add authentication to the API"
      |
      v
  [1. Codebase Analysis]
      - Scan project structure
      - Identify relevant files
      - Understand existing patterns
      |
      v
  [2. Impact Analysis]
      - Which files need changes?
      - What are the dependencies?
      - Are there tests to update?
      |
      v
  [3. Edit Plan]
      - Order of file modifications
      - Specific changes per file
      - New files needed
      |
      v
  [4. Execution]
      - Apply changes in dependency order
      - Run tests after each change
      - Verify build still passes
```

```python
from dataclasses import dataclass
from enum import Enum


class FileAction(Enum):
    READ = "read"
    MODIFY = "modify"
    CREATE = "create"
    DELETE = "delete"
    RENAME = "rename"


@dataclass(frozen=True)
class FileChange:
    file_path: str
    action: FileAction
    description: str
    dependencies: tuple[str, ...]  # File paths that must be changed first
    estimated_lines_changed: int
    risk_level: str  # "low", "medium", "high"


@dataclass(frozen=True)
class CodePlan:
    task_description: str
    files_to_read: tuple[str, ...]      # Read for context
    file_changes: tuple[FileChange, ...]  # Ordered changes
    tests_to_run: tuple[str, ...]
    verification_steps: tuple[str, ...]


class CodeTaskPlanner:
    """Plans code modifications by analyzing codebase structure."""

    def __init__(self, llm, codebase_index: dict):
        self._llm = llm
        self._index = codebase_index  # Pre-built index of files and symbols

    def plan_code_change(self, task: str, relevant_files: tuple[str, ...]) -> CodePlan:
        # Step 1: Understand the codebase context
        file_summaries = self._summarize_files(relevant_files)

        # Step 2: Generate the plan
        prompt = f"""Plan the code changes needed for this task.

Task: {task}

Relevant files and their contents:
{file_summaries}

For each file that needs changing, specify:
1. File path
2. Action: read / modify / create / delete
3. What changes to make (be specific)
4. Dependencies (which files must be changed first)
5. Risk level: low (formatting) / medium (logic) / high (breaking change)

Also specify:
- Which test files to update or create
- What verification steps to run after changes

Order the changes so dependencies are satisfied."""

        response = self._llm.generate(prompt)
        return self._parse_code_plan(task, response)

    def _analyze_dependencies(
        self, file_changes: tuple[FileChange, ...]
    ) -> tuple[FileChange, ...]:
        """Analyze and correct dependency ordering."""
        # Build dependency graph
        change_by_path = {fc.file_path: fc for fc in file_changes}

        # Topological sort
        visited: set[str] = set()
        ordered: list[FileChange] = []

        def visit(path: str) -> None:
            if path in visited:
                return
            visited.add(path)
            fc = change_by_path.get(path)
            if fc is None:
                return
            for dep in fc.dependencies:
                visit(dep)
            ordered.append(fc)

        for fc in file_changes:
            visit(fc.file_path)

        return tuple(ordered)

    def _summarize_files(self, file_paths: tuple[str, ...]) -> str:
        raise NotImplementedError

    def _parse_code_plan(self, task: str, response: str) -> CodePlan:
        raise NotImplementedError
```

### Edit Planning with Diff Preview

```python
@dataclass(frozen=True)
class EditOperation:
    file_path: str
    operation: str  # "insert", "replace", "delete"
    target: str     # Line number, function name, or search string
    old_code: str   # What's currently there (for replace/delete)
    new_code: str   # What to put there (for insert/replace)
    rationale: str


class EditPlanner:
    """Plans specific code edits before execution."""

    def __init__(self, llm):
        self._llm = llm

    def plan_edits(
        self, file_content: str, file_path: str, change_description: str
    ) -> tuple[EditOperation, ...]:
        prompt = f"""Plan specific edits to this file.

File: {file_path}
Current content:
```

{file_content}

```

Required change: {change_description}

For each edit, specify:
1. Operation: insert / replace / delete
2. Target: The exact code to find (for replace/delete) or location (for insert)
3. Old code: Current code (for replace/delete, empty for insert)
4. New code: New code (for insert/replace, empty for delete)
5. Rationale: Why this change is needed

List edits in the order they should be applied.
Be precise about the target -- use enough context to uniquely identify the location."""

        response = self._llm.generate(prompt)
        return self._parse_edits(file_path, response)

    def preview_edits(
        self, file_content: str, edits: tuple[EditOperation, ...]
    ) -> str:
        """Generate a unified diff preview of planned edits."""
        lines = file_content.split("\n")
        result_lines = list(lines)  # Working copy

        # Apply edits in reverse order to preserve line numbers
        for edit in reversed(edits):
            if edit.operation == "replace":
                old_lines = edit.old_code.split("\n")
                new_lines = edit.new_code.split("\n")
                # Find the old code in result_lines
                for i in range(len(result_lines) - len(old_lines) + 1):
                    if result_lines[i:i + len(old_lines)] == old_lines:
                        result_lines[i:i + len(old_lines)] = new_lines
                        break

        # Generate diff
        import difflib
        diff = difflib.unified_diff(
            lines, result_lines,
            fromfile=f"a/{edits[0].file_path}" if edits else "a/file",
            tofile=f"b/{edits[0].file_path}" if edits else "b/file",
            lineterm="",
        )
        return "\n".join(diff)

    def _parse_edits(self, file_path: str, response: str) -> tuple[EditOperation, ...]:
        raise NotImplementedError
```

### Dependency Analysis for Code Changes

```
Dependency Analysis Example:

  Task: "Add user authentication middleware"

  File Dependency Graph:

  models/user.py  --------+
       |                   |
       v                   v
  auth/jwt_utils.py   auth/middleware.py
       |                   |
       v                   v
  routes/auth.py      routes/protected.py
       |                   |
       v                   v
  tests/test_auth.py  tests/test_routes.py

  Execution Order (waves):
    Wave 1: models/user.py          (no dependencies)
    Wave 2: auth/jwt_utils.py       (depends on user model)
    Wave 3: auth/middleware.py      (depends on jwt_utils)
    Wave 4: routes/auth.py,         (depend on middleware,
            routes/protected.py      can run in parallel)
    Wave 5: tests/test_auth.py,     (depend on routes,
            tests/test_routes.py     can run in parallel)
```

```python
class CodeDependencyAnalyzer:
    """Analyze dependencies between code changes."""

    def __init__(self, llm):
        self._llm = llm

    def analyze_import_dependencies(
        self, file_changes: tuple[FileChange, ...]
    ) -> dict[str, tuple[str, ...]]:
        """Build a dependency map based on imports."""
        dependency_map: dict[str, list[str]] = {}

        for change in file_changes:
            prompt = f"""Given this file change:
File: {change.file_path}
Description: {change.description}

Which other files from this list would this file import from or depend on?
Files: {[c.file_path for c in file_changes]}

List only direct dependencies, one per line."""

            response = self._llm.generate(prompt)
            deps = [
                line.strip()
                for line in response.strip().split("\n")
                if line.strip() in {c.file_path for c in file_changes}
            ]
            dependency_map[change.file_path] = deps

        return {k: tuple(v) for k, v in dependency_map.items()}

    def find_safe_execution_order(
        self, dependency_map: dict[str, tuple[str, ...]]
    ) -> list[list[str]]:
        """Topological sort into parallelizable waves."""
        completed: set[str] = set()
        remaining = set(dependency_map.keys())
        waves: list[list[str]] = []

        while remaining:
            ready = [
                f for f in remaining
                if all(dep in completed for dep in dependency_map.get(f, ()))
            ]
            if not ready:
                raise ValueError(
                    f"Circular dependency among: {remaining}"
                )
            waves.append(sorted(ready))
            for f in ready:
                completed.add(f)
                remaining.discard(f)

        return waves
```

---

## 12. Common Interview Questions

### Q1: "How would you implement planning in an AI agent? Walk through the tradeoffs."

**Model Answer:**

Planning in an agent can range from no planning (reactive) to full upfront planning (deliberative). The key tradeoffs:

**Reactive (ReAct-style):** The agent reasons one step at a time -- think, act, observe, repeat. This is simple and adaptive but can wander, has no global progress tracking, and is hard to estimate cost for.

**Upfront Planning (Plan-and-Execute):** A planner LLM generates a structured plan (JSON with step IDs, descriptions, dependencies, and failure strategies). An executor agent then runs each step. Benefits include progress tracking, cost estimation, and auditability. Downsides: planning overhead, plans may be wrong.

**Hybrid:** Plan first, then execute with periodic re-evaluation. After each step (or every N steps), check if the plan is still valid. If not, replan from the current state. This gives you the structure of upfront planning with the adaptability of reactive approaches.

In production, I would use a structured JSON plan schema with dependency tracking, failure strategies per step (retry, skip, replan, abort), and budget guards to prevent runaway replanning. The planner and executor can use different models -- a stronger model for planning and a faster, cheaper model for execution.

---

### Q2: "Explain Chain-of-Thought vs Tree-of-Thought. When would you use each?"

**Model Answer:**

**Chain-of-Thought (CoT)** is linear reasoning: the model produces one step-by-step reasoning chain before answering. It is cheap (1 LLM call), effective on math and logic, and works with both zero-shot ("Let's think step by step") and few-shot approaches.

**Tree-of-Thought (ToT)** explores multiple reasoning paths in parallel, evaluates them, prunes bad branches, and selects the best. It uses BFS or DFS over a tree of partial reasoning sequences.

**When to use CoT:** For most tasks. It is the default. Use it when the problem has a single clear solution path and cost matters.

**When to use ToT:** For creative or exploratory problems where the first reasoning path might be wrong -- puzzle solving, architectural decisions, complex debugging. The cost is 3-10x more LLM calls, so only use ToT when the stakes justify it.

**Key insight for interviews:** ToT is essentially a search algorithm (BFS/DFS) where the nodes are partial reasoning chains and the evaluation function is another LLM call. The branching factor and max depth are hyperparameters you tune for cost vs quality.

---

### Q3: "How would you handle a situation where an agent's plan fails midway through execution?"

**Model Answer:**

I would implement a layered failure handling strategy:

1. **Step-level retry:** Each step has a `max_retries` and an `on_failure` strategy. For transient errors (API timeouts, rate limits), retry with exponential backoff.

2. **Step-level skip:** If the step is non-critical and has no downstream dependencies, skip it and continue. Mark the result as "skipped" so downstream steps can handle missing data.

3. **Partial replan:** If the step is critical but the overall approach is sound, replan only the remaining steps. Pass the completed results and the error to the planner. This preserves completed work and is cheaper than a full replan.

4. **Full replan:** If the failure reveals a flawed assumption (e.g., an API doesn't exist, data format changed), do a full replan informed by what was learned. Include "lessons learned" from the failed attempt.

5. **Budget guard:** Before any replan, check remaining budget. If replanning would cost more than the remaining budget allows, abort gracefully and return partial results with an explanation.

6. **Human escalation:** For high-stakes tasks, if confidence drops below a threshold after replanning, surface the situation to the user with the current state and ask for guidance.

---

### Q4: "How do you ensure an agent's reasoning is faithful and not just post-hoc rationalization?"

**Model Answer:**

This is a fundamental challenge. LLMs can produce plausible-sounding reasoning that doesn't actually reflect how they arrived at their answer. Several strategies help:

1. **Process verification:** Instead of just checking the final answer, verify each intermediate step. Use a separate "verifier" LLM call to check whether each reasoning step follows logically from the previous one.

2. **Outcome-based testing:** Run the plan. If CoT reasoning says "Step 2 depends on Step 1's output X," verify that X was actually produced and used. Ground truth testing catches unfaithful reasoning.

3. **Diverse reasoning:** Generate multiple independent reasoning chains (like in self-consistency or ToT) and check whether they converge. If three independent chains reach the same conclusion via different paths, the reasoning is more likely faithful.

4. **Structured output:** Force the model to produce structured plans (JSON with explicit dependencies) rather than free-text reasoning. This makes it harder to hide sloppy reasoning behind fluent prose.

5. **Reflexion:** Have the agent reflect on its reasoning after getting results. If the results don't match the predictions from the reasoning, flag the reasoning as potentially unfaithful.

The honest answer is that we cannot fully guarantee faithfulness today. The best we can do is design systems where unfaithful reasoning is caught by downstream verification before it causes harm.

---

### Q5: "Design a planning system for a coding agent that needs to refactor a large codebase."

**Model Answer:**

I would build a three-phase system:

**Phase 1: Analysis (read-only)**

- Scan the project structure and build a file dependency graph
- Identify the scope of the refactoring (which files, functions, and symbols are affected)
- Analyze test coverage to know which changes have safety nets
- Output: a JSON analysis document with affected files, dependencies, and risk levels

**Phase 2: Planning (no writes)**

- Generate a structured plan with ordered file changes
- Group changes into parallelizable waves based on dependency analysis
- For each file change, specify the exact edit operations (replace, insert, delete)
- Add verification steps after each wave (run tests, type check, lint)
- Include rollback strategy (git stash/branch) for each wave
- Output: a JSON execution plan with steps, dependencies, and verification gates

**Phase 3: Execution (with verification)**

- Create a feature branch
- Execute each wave of changes
- After each wave: run relevant tests, type checker, linter
- If any verification fails: either auto-fix or replan the remaining waves
- After all waves: run the full test suite
- Generate a summary of all changes for code review

Key design decisions:

- Use a stronger model (e.g., Claude Opus) for the analysis and planning phases, and a faster model (e.g., Claude Sonnet) for executing individual edits
- Plan at the edit-operation level (not just file level) to make execution deterministic
- Always verify after each wave, not just at the end, to catch issues early
- Keep a running context of completed changes so replanning is informed

---

### Q6: "What is the Reflexion pattern and how does it differ from simple retry?"

**Model Answer:**

**Simple retry** repeats the exact same action hoping for a different result (useful for transient errors like network timeouts, but useless for logic errors).

**Reflexion** adds a reflection step between attempts. After a failure, the agent:

1. Evaluates what went wrong
2. Generates a textual reflection explaining the failure and what to do differently
3. Stores this reflection in a persistent memory
4. On the next attempt, includes all prior reflections in the prompt

The key difference is **learning from mistakes**. Each subsequent attempt is informed by accumulated wisdom from prior failures. The reflection memory prevents the agent from making the same mistake twice.

Example: An agent tries to write code that passes a test suite. Attempt 1 fails because it missed an edge case. The reflection notes "the function doesn't handle empty input." Attempt 2 includes this reflection and adds the edge case handling.

Reflexion is especially effective for:

- Code generation (learn from test failures)
- Tool use (learn which parameters work)
- Multi-step reasoning (learn which approaches are dead ends)

Limitation: Reflexion adds 3 LLM calls per attempt (execute, evaluate, reflect) vs 1 for simple retry. After 3-5 attempts, the reflection history gets long and may degrade performance. Cap the number of attempts and summarize old reflections to keep context manageable.

---

### Q7: "How would you implement confidence-aware decision making in an agent?"

**Model Answer:**

I would have the agent assess its confidence at three points:

1. **Before planning:** Analyze the user request for ambiguity. If ambiguity score is above a threshold, ask for clarification instead of guessing. This prevents wasted effort on the wrong task.

2. **Before each action:** Ask the LLM to rate its confidence (0-1) in the proposed action and list specific uncertainties. Route to different strategies:

   - High confidence (>0.8): execute directly
   - Medium (0.5-0.8): execute with verification
   - Low (0.2-0.5): use a safer fallback approach or ask the user
   - Very low (<0.2): refuse and explain uncertainties

3. **After getting results:** Verify whether the result matches expectations. If it doesn't, lower confidence and potentially trigger replanning.

Implementation-wise, I would use a `FallbackChain` pattern where each task type has an ordered list of strategies from most capable to most conservative. The system tries the first strategy, and if confidence is too low or execution fails, it falls back to the next.

Calibrating confidence is hard -- LLMs tend to be overconfident. I would use empirical calibration: run the agent on a test set, record its confidence scores vs actual success rates, and apply a calibration function (e.g., Platt scaling) to map raw confidence scores to calibrated probabilities.

---

## 13. Quick Reference

### Planning Pattern Comparison

| Pattern          | LLM Calls       | Latency     | Cost      | Adaptability        | Best For                      |
| ---------------- | --------------- | ----------- | --------- | ------------------- | ----------------------------- |
| Direct (no plan) | 1               | Lowest      | Lowest    | None                | Simple, single-step tasks     |
| Chain-of-Thought | 1               | Low         | Low       | None                | Math, logic, step-by-step     |
| ReAct            | 3-15            | Medium      | Medium    | High                | Interactive tool use          |
| Plan-and-Execute | 5-20            | Medium-High | Medium    | Medium (replanning) | Multi-step workflows          |
| Tree-of-Thought  | 10-50           | High        | High      | Medium              | Creative/exploratory problems |
| Graph-of-Thought | 10-30           | High        | High      | High                | Complex synthesis tasks       |
| Reflexion        | 3N (N attempts) | Very High   | Very High | Very High           | Trial-and-error tasks         |

### Decision Flowchart

```html preview title="Decision Flowchart"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Decision Flowchart</title>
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
      --motion-total: 2800ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Decision Flowchart</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 764" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-planning-reasoning-8-8-title 04-planning-reasoning-8-8-desc">
        <title id="04-planning-reasoning-8-8-title">Decision Flowchart</title>
        <desc id="04-planning-reasoning-8-8-desc">Architecture diagram for Decision Flowchart illustrating relationships across Is the task a single step?, Direct execution (no planning), Requires exploration of alternatives?, Tree-of-Thought or Graph-of-Thought and 5 r</desc>
        <defs>
          <pattern id="04-planning-reasoning-8-8-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-planning-reasoning-8-8-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-planning-reasoning-8-8-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-planning-reasoning-8-8-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-planning-reasoning-8-8-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-planning-reasoning-8-8-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 445,104 V 116 Q 445,124 437,124 H 366 Q 358,124 358,132 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path class="dd-line-accent" d="M 515,104 V 132 Q 515,140 523,140 H 582 Q 590,140 590,148 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-planning-reasoning-8-8-arrow-accent)"/>
        <path class="dd-line-muted" d="M 558,252 V 264 Q 558,272 550,272 H 352 Q 344,272 344,280 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path class="dd-line-muted" d="M 622,252 V 280 Q 622,288 614,288 H 592 Q 584,288 584,296 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path class="dd-line-muted" d="M 551,396 V 408 Q 551,416 543,416 H 382 Q 374,416 374,424 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path class="dd-line-muted" d="M 625,396 V 424 Q 625,432 617,432 H 604 Q 596,432 596,440 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path class="dd-line-muted" d="M 566,544 V 556 Q 566,564 558,564 H 360 Q 352,564 352,572 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path class="dd-line-muted" d="M 618,544 V 572 Q 618,580 610,580 H 580 Q 572,580 572,588 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-planning-reasoning-8-8-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 515,104 V 132 Q 515,140 523,140 H 582 Q 590,140 590,148 V 184"/>
        <rect class="dd-mask" x="386" y="131" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="140" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="540" y="121" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="552" y="130" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="435" y="253" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="451" y="262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="592" y="304" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="604" y="313" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="446" y="423" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="462" y="432" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="604" y="448" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="616" y="457" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="443" y="545" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="459" y="554" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="583" y="561" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="595" y="570" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Is the task a single step?">
          <rect class="dd-mask" x="368" y="48" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="48" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is the task a single step?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Direct execution (no planning), Requires exploration of alternatives?">
          <rect class="dd-mask" x="268" y="192" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="192" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="358" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Direct execution (no</text>
          <text class="dd-txt-ink" x="358" y="232" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">planning)</text>
          <rect class="dd-mask" x="488" y="184" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="488" y="184" width="204" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="496" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="516" y="199" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="590" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Requires exploration of</text>
          <text class="dd-txt-ink" x="590" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">alternatives?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tree-of-Thought or Graph-of-Thought, Dependencies between steps?">
          <rect class="dd-mask" x="260" y="336" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="260" y="336" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tree-of-Thought or</text>
          <text class="dd-txt-ink" x="344" y="376" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graph-of-Thought</text>
          <rect class="dd-mask" x="468" y="332" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="332" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="476" y="338" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="496" y="347" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="584" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dependencies between steps?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Plan-and-Execute with dependency graph, Is the environment unpredictabl">
          <rect class="dd-mask" x="280" y="484" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="484" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Plan-and-Execute with</text>
          <text class="dd-txt-ink" x="374" y="524" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">dependency graph</text>
          <rect class="dd-mask" x="508" y="476" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="476" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="482" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="536" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="592" y="514" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is the environment</text>
          <text class="dd-txt-ink" x="592" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">unpredictable?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: ReAct (adaptive step-by-step), Plan-and-Execute (upfront plan)">
          <rect class="dd-mask" x="280" y="624" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="624" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="352" y="649" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ReAct (adaptive</text>
          <text class="dd-txt-ink" x="352" y="664" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">step-by-step)</text>
          <rect class="dd-mask" x="464" y="624" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="624" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="572" y="649" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Plan-and-Execute (upfront</text>
          <text class="dd-txt-ink" x="572" y="664" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">plan)</text>
        </g>
        <line class="dd-rule" x1="40" y1="712" x2="920" y2="712" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="728" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="740" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="748" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="740" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="748" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### Key Formulas and Heuristics

```
Cost estimation:
  Total cost = (planning_calls * planner_cost) +
               (execution_calls * executor_cost) +
               (replan_probability * replan_cost)

When to stop replanning:
  Stop when: replan_cost > (budget_remaining * urgency_factor)
  Where urgency_factor: 0.2 (nice-to-have) to 1.0 (critical)

Branching factor for ToT:
  b = 3 is a good default
  Increase for creative tasks (b=5)
  Decrease for constrained tasks (b=2)

Reflexion attempt limit:
  Max attempts = min(5, budget / cost_per_attempt)
  Diminishing returns after attempt 3 in most cases

Confidence calibration:
  calibrated_confidence = sigmoid(a * raw_confidence + b)
  Where a, b are fit on validation data
```

### Production Checklist

Before deploying a planning-based agent:

- [ ] **Budget guards**: Maximum total LLM calls capped
- [ ] **Timeout per step**: No single step runs forever
- [ ] **Replan limit**: Maximum number of replans capped (typically 3)
- [ ] **Structured plans**: All plans are JSON-serializable and validatable
- [ ] **Dependency validation**: No circular dependencies, no forward references
- [ ] **Failure strategies**: Every step has an `on_failure` strategy
- [ ] **Observability**: All plans, steps, and results are logged
- [ ] **Human escalation**: Agent can hand off to humans for low-confidence decisions
- [ ] **Idempotency**: Steps can be safely retried without side effects
- [ ] **Rollback plan**: Critical operations have undo/rollback procedures

### Key Papers and References

| Paper                                   | Year | Key Contribution                     |
| --------------------------------------- | ---- | ------------------------------------ |
| Chain-of-Thought Prompting (Wei et al.) | 2022 | Step-by-step reasoning in LLMs       |
| Tree of Thoughts (Yao et al.)           | 2023 | Branching exploration over thoughts  |
| Graph of Thoughts (Besta et al.)        | 2023 | Non-linear reasoning with merging    |
| Reflexion (Shinn et al.)                | 2023 | Learning from verbal self-reflection |
| ReAct (Yao et al.)                      | 2022 | Interleaved reasoning and acting     |
| Plan-and-Solve (Wang et al.)            | 2023 | Zero-shot planning decomposition     |
| Self-Refine (Madaan et al.)             | 2023 | Iterative self-feedback refinement   |
| LLM+P (Liu et al.)                      | 2023 | LLMs with classical planning         |

---

_This guide covers the core planning and reasoning patterns used in production AI agent systems. Master these patterns and you will be well-prepared for agentic engineering interviews._
