# Conflict Resolution

[Back to Framework](./00-FRAMEWORK.md) | [Previous: Leadership & Ownership](./01-LEADERSHIP-OWNERSHIP.md)

---

## What Interviewers Are Looking For

Conflict is inevitable on engineering teams. Interviewers are not looking for people who avoid conflict or people who thrive on it. They are looking for signals that you:

- **Address conflict directly** rather than avoiding it or letting it fester
- **Separate the person from the problem** by focusing on ideas, not personalities
- **Seek to understand first** by listening to the other person's perspective and reasoning
- **Use data and evidence** to resolve disagreements rather than relying on seniority or volume
- **Find solutions that serve the team and the product** rather than "winning" the argument
- **Maintain relationships** through and after disagreements
- **Escalate appropriately** when you cannot resolve the conflict at your level
- **Know when to disagree and commit** by supporting the decision even when you do not fully agree

### What They Are NOT Looking For

- Stories where you never have conflict (unbelievable or shows avoidance)
- Stories where you "won" by overpowering someone
- Stories where you gave in immediately to avoid confrontation
- Badmouthing colleagues, managers, or companies

---

## Sample Questions

1. Tell me about a time you had a disagreement with a coworker. How did you handle it?
2. Describe a situation where you and a teammate could not agree on a technical approach.
3. Tell me about a time you received pushback from your manager on something you felt strongly about.
4. Give me an example of a code review that became contentious. How did you navigate it?
5. Tell me about a time you had to work with someone whose working style was very different from yours.
6. Describe a conflict between two teams that you helped resolve.
7. Tell me about a time you had to push back on a product requirement.
8. Give me an example of when you disagreed with a decision but had to commit to it anyway.
9. Tell me about a difficult conversation you had with a colleague. What made it difficult, and what was the outcome?
10. Describe a situation where miscommunication led to conflict and how you resolved it.

---

## How to Structure Your Answer

Conflict stories require extra care because they reveal your character. The interviewer is watching how you describe the other person as much as what you did.

### STAR Tailored for Conflict Resolution

**Situation:**
Establish the context and the relationship. Make the other person's position understandable and reasonable, even if you disagreed.

> "I was working with a senior backend engineer on integrating our frontend with a new API. He wanted to implement a GraphQL layer, while I believed a REST approach would be simpler and faster for our use case. Both of us had valid technical reasons for our positions."

**Task:**
Clarify what needed to happen and why the conflict mattered. This is not about who was right; it is about what was best for the project.

> "We needed to make a decision within the week because the feature was blocking our sprint goal. The team was starting to split along lines of personal preference rather than evaluating the trade-offs objectively."

**Action:**
This is where you show emotional intelligence and conflict resolution skills:

- How you listened and sought to understand
- How you de-escalated tension
- How you moved toward a resolution
- How you communicated your position respectfully
- Whether you compromised, persuaded, or deferred

> "I suggested we step back from the debate and write down our evaluation criteria: development speed, team familiarity, performance requirements, and long-term maintainability. We each scored the two approaches against these criteria independently, then compared notes. It turned out we agreed on three out of four criteria. The disagreement was really about long-term maintainability..."

**Result:**
Show the outcome for the project AND the relationship. A conflict story where the relationship suffered is a red flag.

> "We went with a REST approach for the initial release with an abstraction layer that would make a future migration to GraphQL straightforward if needed. The feature shipped on time. More importantly, the evaluation framework we created became our team's standard for making technical decisions. My relationship with that engineer actually strengthened because we had both felt heard."

---

## Strong Answer Examples

### Example 1: Technical Disagreement with a Peer

**Question:** Tell me about a time you disagreed with a teammate on a technical approach.

**Situation:**
"I was a frontend engineer on a team building a real-time collaboration feature, similar to Google Docs. A senior engineer on the team, who had more experience than me, strongly advocated for using Operational Transformation (OT) as the conflict resolution algorithm. I had been researching CRDTs (Conflict-free Replicated Data Types) and believed they were a better fit for our distributed architecture because they did not require a central server to resolve conflicts."

**Task:**
"We needed to align on an approach quickly because the feature was our top priority for the quarter. The disagreement was creating tension in our planning meetings, and other team members were unsure which direction to prepare for."

**Action:**
"I realized that arguing in meetings was not productive, so I asked my colleague if we could schedule a dedicated hour to work through the decision together, just the two of us. Before the meeting, I prepared a comparison document with specific criteria: complexity of implementation, latency characteristics, offline support, and server resource requirements. I also read three papers he had shared about OT to make sure I fully understood his perspective.

During our one-on-one, I started by asking him to walk me through his reasoning. It turned out his primary concern was that CRDTs would produce larger document sizes over time and that garbage collection of tombstones was an unsolved problem for our scale. That was a legitimate concern I had not fully addressed in my initial proposal.

I acknowledged that concern directly and suggested we prototype both approaches with a realistic document size. We spent two days building minimal prototypes and ran benchmarks. The results showed that CRDTs had a 15% storage overhead but 40% lower latency and could handle offline editing natively, which was a feature our PM had flagged as a differentiator.

I presented the benchmark data to my colleague and said, 'Your concern about storage was valid, and here is how I would address it,' and I proposed a compaction strategy that kept the overhead under 5%. He reviewed the compaction approach, suggested two improvements, and agreed that CRDTs were the right choice given the latency and offline benefits."

**Result:**
"We implemented the CRDT approach and launched the collaboration feature on schedule. Offline editing became our most-praised feature in user feedback, with 34% of users reporting they used it regularly. The compaction strategy my colleague improved worked even better than expected, keeping storage overhead under 3%. What I valued most from this experience was that the final solution was better than what either of us had proposed independently. My colleague and I continued to pair on architecture decisions after that, and our 'prototype and benchmark' approach became the team norm for resolving technical disagreements."

**Why this is strong:**

- Acknowledges the other person's expertise and valid concerns
- Moves the discussion from meetings to a structured 1:1
- Prepares by understanding the other perspective first
- Uses data (benchmarks) to resolve the disagreement
- Incorporates the colleague's feedback into the solution
- Shows the relationship improved, not just the technical outcome

---

### Example 2: Pushback from a Product Manager

**Question:** Tell me about a time you pushed back on a product requirement.

**Situation:**
"Our product manager came to the engineering team with a requirement to add real-time search-as-you-type functionality to our admin dashboard. The dashboard was used by about 200 internal users. The PM had received a request from the VP of Sales, who wanted the feature for a demo to a potential enterprise client happening in three weeks."

**Task:**
"As the engineer who would implement the feature, I was concerned about the scope. Real-time search would require a new search index, websocket connections for live updates, and significant changes to our query layer. I estimated at least five weeks of work, which did not fit the three-week timeline. I needed to push back on the timeline or the scope without simply saying 'no.'"

**Action:**
"I scheduled a meeting with the PM and brought two things: a breakdown of the work required for real-time search, and an alternative proposal. I walked through the technical requirements honestly, showing that cutting corners on the implementation would create reliability issues for the existing dashboard features that all 200 users depended on daily.

Then I presented the alternative: a fast, debounced search with client-side filtering that would feel nearly instantaneous for the 200-user dataset. I mocked up a quick demo using our existing API with a 300ms debounce. It looked and felt like real-time search to the user. I estimated this approach at four days of work.

The PM's initial reaction was hesitation because the VP had specifically said 'real-time.' I asked if we could set up a five-minute call with the VP to show them the prototype. On the call, the VP interacted with the debounced search and said, 'This is exactly what I wanted.' The 'real-time' requirement had been about user experience, not a technical specification.

I also proposed that we add the full real-time search to the next quarter's roadmap, so we would not lose sight of the more robust solution as the user base grew."

**Result:**
"We shipped the debounced search in three days, well ahead of the demo. The enterprise demo went well and resulted in a signed contract. The PM thanked me for not just pushing back but offering a solution that met the actual need. She started including me in early requirement discussions for future features, which improved our planning process significantly. We did eventually build the full real-time search the following quarter when we had the time to do it properly."

**Why this is strong:**

- Does not just say "no" but offers an alternative
- Understands the actual need behind the requirement
- Brings a working prototype, not just objections
- Involves the stakeholder directly to validate the approach
- Proposes a path to the full solution later
- Strengthens the working relationship

---

### Example 3: Cross-Team Friction

**Question:** Describe a conflict between two teams that you helped resolve.

**Situation:**
"I was on the platform team responsible for shared APIs, and the mobile team was building a new version of our app. The mobile team was frustrated because our API response times were too slow for mobile networks, and they had been asking for optimized endpoints for months. My team had deprioritized the request because we had 15 other consumers of the same API and could not create custom endpoints for each one. Both teams had started writing frustrated messages in Slack, and the engineering directors were getting pulled in."

**Task:**
"I was not the tech lead on either team, but I had good relationships with engineers on both sides. I decided to try to find a solution before the conflict escalated further and became a political issue between the directors."

**Action:**
"I started by having coffee with the mobile team's lead engineer. I asked him to show me the specific performance issues on a real device. Watching the app load on a 3G connection was eye-opening. Screens that loaded in 500ms on WiFi took 8 seconds on 3G because our API returned large payloads with fields the mobile app did not use.

Then I went back to my platform team and analyzed our API responses. I found that for the three endpoints the mobile team used most, 70% of the response payload was unused by their app. The issue was not speed; it was payload size.

I proposed a field selection parameter, similar to GraphQL's field selection but for our REST API. Consumers could specify which fields they needed, and the API would return only those fields. This was not a custom endpoint for mobile; it was an improvement for all consumers. I wrote a one-page proposal, got feedback from both teams, and volunteered to implement it. I built the field selection feature over a week and a half, including documentation and migration guides.

I set up a joint demo with both teams where the mobile lead tested the optimized calls on a throttled connection. Load times dropped from 8 seconds to 1.2 seconds."

**Result:**
"The mobile team's load times improved by 85%. Three other consumer teams adopted field selection within the next month, reducing their bandwidth costs. The Slack tension between the teams disappeared. Our engineering director mentioned this in a company all-hands as an example of cross-team collaboration. The experience taught me that many cross-team conflicts come from not fully understanding each other's constraints, and that a small investment in empathy and investigation can prevent weeks of political maneuvering."

**Why this is strong:**

- Takes initiative without being asked
- Starts by understanding the other team's perspective (literally watching the problem)
- Finds a root cause that reframes the problem
- Proposes a solution that benefits everyone, not just one side
- Does the work to implement the solution
- Resolves both the technical issue and the interpersonal tension

---

## Weak Answer Examples

### Weak Example 1: Avoiding the Conflict

**Question:** Tell me about a disagreement with a coworker.

> "I tend to get along with everyone. I can't really think of a time I had a serious disagreement. If someone suggests something different from what I think, I usually just go with it to keep the peace. I think teamwork means being flexible."

**Why this is weak:**

- Unbelievable. Everyone has disagreements.
- Shows conflict avoidance, not resolution.
- "Keeping the peace" by never voicing opinions is not a strength.
- Interviewers interpret this as either dishonest or lacking conviction.

### Weak Example 2: Winning the Argument

**Question:** Tell me about a technical disagreement.

> "My coworker wanted to use MongoDB for our project, but I knew PostgreSQL was the right choice. I explained to him multiple times why he was wrong. I showed him benchmark after benchmark. Eventually, he came around and we used PostgreSQL. I was right, and the project went fine."

**Why this is weak:**

- Framed as winning vs. losing, not problem-solving.
- "Showed him why he was wrong" shows poor emotional intelligence.
- No effort to understand the other person's reasoning.
- "I was right" is not a good conclusion; it shows arrogance.
- No mention of how the relationship was affected.

### Weak Example 3: Badmouthing

**Question:** Describe a conflict with a difficult colleague.

> "I had this coworker who was really hard to work with. He was always late to meetings, his code was terrible, and he never listened to feedback. I tried to talk to him, but he was so stubborn. Eventually, I just went to our manager and told her about all the problems. She talked to him, and things got a little better, but honestly, he was just a difficult person."

**Why this is weak:**

- Characterizes the person rather than describing specific behaviors.
- Shows no self-reflection about your own role.
- Going straight to the manager without attempting direct resolution is poor form.
- "He was just a difficult person" shows you gave up on the relationship.
- No positive outcome or learning.

---

## Your Stories Template

### Template 1: Disagreement with a Peer

**Situation:**
"I was working with [colleague's role] on [project]. We disagreed about [specific topic]. Their position was [their view and reasoning], while I believed [your view and reasoning]."

**Task:**
"We needed to [resolve/decide] by [deadline/constraint] because [why it mattered]. The disagreement was affecting [team dynamics, timeline, etc.]."

**Action:**
"I [how you initiated resolution: scheduled a 1:1, suggested a structured comparison, etc.]. First, I [how you sought to understand their perspective]. Then I [how you presented your perspective: data, prototype, etc.]. When [specific point of contention], we [how you found common ground]. I [specific compromise or resolution approach]."

**Result:**
"We decided to [outcome]. The result was [measurable impact]. Our working relationship [how it was affected]. I learned [key takeaway about conflict resolution]."

### Template 2: Pushback from a Manager or PM

**Situation:**
"[Manager/PM] wanted to [their decision/requirement]. I was concerned because [your specific concern with evidence]."

**Task:**
"I needed to [express my concerns/propose alternative] while [maintaining the relationship/respecting their authority]."

**Action:**
"Rather than [what you did NOT do: complain to others, silently comply], I [your approach]. I prepared [data, prototype, alternative proposal]. I framed the conversation as [how you positioned it]. When they [their response], I [how you adjusted]. We ultimately [how the decision was made]."

**Result:**
"The outcome was [what happened]. [If they accepted your input:] The alternative saved [time, money, risk]. [If you disagreed and committed:] I fully supported the decision and [how you executed]. I learned [insight about working with authority]."

### Template 3: Cross-Team Conflict

**Situation:**
"[Team A] and [Team B] were in conflict over [issue]. [Team A's perspective]. [Team B's perspective]. The conflict was [how it was manifesting: Slack messages, escalations, blocked work]."

**Task:**
"I decided to [get involved/mediate] because [your reason]. My goal was [what you hoped to achieve]."

**Action:**
"I started by [how you understood both sides]. I discovered that [root cause or misunderstanding]. I proposed [solution that addressed both teams' concerns]. I [how you implemented or facilitated the resolution]. I made sure to [how you addressed the interpersonal tension, not just the technical issue]."

**Result:**
"[Technical outcome with metrics]. [Relationship outcome]. [Process change that prevented similar conflicts]. The experience taught me [lasting insight]."

---

## Quick Reference

### Key Principles for Conflict Stories

| Principle                        | What It Looks Like                                                  |
| -------------------------------- | ------------------------------------------------------------------- |
| **Seek to understand first**     | "I asked her to walk me through her reasoning"                      |
| **Separate person from problem** | "The disagreement was about the approach, not about us"             |
| **Use data over opinions**       | "I built a prototype to test both approaches"                       |
| **Find the underlying need**     | "The real concern was reliability, not the specific technology"     |
| **Preserve the relationship**    | "We continued working well together afterward"                      |
| **Know when to commit**          | "I disagreed, but once the decision was made, I fully supported it" |
| **Escalate as a last resort**    | "I tried to resolve it directly first before involving our manager" |

### Do's and Don'ts

| Do                                                | Don't                                                  |
| ------------------------------------------------- | ------------------------------------------------------ |
| Acknowledge the other person's valid points       | Describe the other person as unreasonable              |
| Show empathy for their position and constraints   | Focus only on being right                              |
| Describe specific behaviors, not character traits | Say things like "they were difficult" or "stubborn"    |
| Demonstrate active listening                      | Skip straight to your counterargument                  |
| Show how you de-escalated tension                 | Describe how you "won" the argument                    |
| Include the relationship outcome                  | End the story at the technical resolution              |
| Take responsibility for your part                 | Blame the conflict entirely on the other person        |
| Show what you learned about handling disagreement | Present yourself as always handling conflict perfectly |

### Conflict Resolution Escalation Ladder

Use this framework to show appropriate escalation in your stories:

```html preview title="Conflict Resolution Escalation Ladder"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Conflict Resolution Escalation Ladder</title>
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
    <p class="eyebrow">Steps · Interviews</p>
    <h1>Conflict Resolution Escalation Ladder</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-conflict-resolution-0-0-title 02-conflict-resolution-0-0-desc">
        <title id="02-conflict-resolution-0-0-title">Conflict Resolution Escalation Ladder</title>
        <desc id="02-conflict-resolution-0-0-desc">Steps diagram for Conflict Resolution Escalation Ladder illustrating relationships across Level 1: Direct conversation (always start here), Level 2: Structured comparison with data / prototypes, Level 3: Involve a neutra</desc>
        <defs>
          <pattern id="02-conflict-resolution-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-conflict-resolution-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-conflict-resolution-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-conflict-resolution-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-conflict-resolution-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-conflict-resolution-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Level 1: Direct conversati…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Level 1: Direct conversati…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Level 2: Structured compar…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Level 2: Structured compar…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Level 3: Involve a neutral…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Level 3: Involve a neutral…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Level 4: Escalate to manag…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Level 4: Escalate to manag…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Level 5: Disagree and comm…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Level 5: Disagree and comm…</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

---

_Next: [03 - Technical Decisions](./03-TECHNICAL-DECISIONS.md)_
