# Mental-Model Vault Expansion: High-Agency & Asymmetric Thinking in Plain English

- **Date:** 2026-12-03
- **Status:** Approved
- **Content Scope:** `public/vaults/mental-model/` — 4 new cross-domain folders (21 Markdown essays across organic 6 / 5 / 4 / 6 folder sizes + 4 `glossary.json` files)
- **Registry Scope:** `lib/docs/vaults.ts` (`VAULT_META` label update + 4 `CATEGORY_LABELS` entries)

---

## 1. Intent & Why

`public/vaults/mental-model/` currently has 12 folders (60 Markdown docs) that explain **how software, frameworks, networks, databases, and SaaS domains work**. Those 12 folders separate strong engineers from syntax memorizers, yet they leave out the deeper mental models that separate **high-agency builders, sharp decision-makers, and asymmetric thinkers from ordinary people**—not only when writing code or shipping products, but also when making bets, reading incentives, choosing leverage, sanity-checking numbers, and working with AI.

Above all, **a mental model only works if it is spoken in plain human language and easy to execute in real time**. Academic jargon defeats the entire point of a mental model. Every piece in this expansion must pass two tests:

1. **Plain-spoken clarity ("说人话"):** Can a smart reader grasp the core mechanism in 5–10 seconds through everyday words and a tactile analogy, with zero pretentious vocabulary?
2. **Immediate actionability ("好执行"):** Does it give a concrete real-world trigger (_"When you notice X in code, product, or life → immediately ask/do Y"_) rather than vague philosophy?

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals

- **Dual-Domain Transfer (Tech/Product + Business/Career/Life):** Every mental model connects **engineering/product reality** (architecture choices, metrics, AI workflows, debugging, shipping) and **real-world human decisions** (career bets, office politics/incentives, money/time trade-offs, avoiding foolish traps) as two sides of the same underlying rule.
- **Plain-English Prose + Bilingual Cambridge Glossaries:** Author prose in vivid, natural, conversational English (matching the accessible register of `engineering-judgment-and-evolution`), paired with a complete `glossary.json` per folder (`>= 30` entries each, UK/US IPA, plain English learner definition, idiomatic Simplified Chinese `zhDef` explanation, dictionary example, and exact `docQuote` + `sourceModule`).
- **Non-Formulaic Structure & Organic Folder Sizes:** Avoid forcing every folder into a rigid 5-file grid or cloning the exact same `## 1 / ## 2 / ## 3 / ## 4` skeleton across every article. Let each folder contain the exact number of essays its substance deserves (**6, 5, 4, and 6 files = 21 Markdown files**), and vary narrative flow and interactive formats naturally per topic.
- **Tactile Interactive HTML Labs (`html preview`):** Include self-contained, theme-aware (`light` + `dark` via `:root` tokens and `prefers-color-scheme` / `[data-theme="dark"]` / `.dark`) interactive micro-simulations, games, or calculators where seeing and clicking makes the counterintuitive truth click faster than reading paragraphs.

### Non-Goals

- Rewriting or deleting any of the existing 12 folders (60 Markdown files + 12 glossaries) in `public/vaults/mental-model/`.
- Modifying `/docs` viewer React components, glossary parser logic, or PDF resume generation.
- Duplicating textbook macroeconomic formulas already covered in `public/vaults/sciences-and-arts/economics-logic-and-world-models/`.

### Anti-Goals (Failure Modes to Prevent)

- **Jargon Fog & Pretentious Academic Prose:** Words like _reify_, _epistemological_, _join-semilattice_, _orthogonal isomorphism_, or _combinatorial explosion_ in plain explanations. If a concept sounds like a textbook, rewrite it until it sounds like a sharp mentor talking over coffee.
- **Cookie-Cutter Repetition ("套路化"):** Every article starting with the exact same callout wording, exact same 4 numbered headings, exact same table layout, and exact same quiz template. Each essay's structure should fit its specific insight (a post-mortem story, a side-by-side twin comparison, a hands-on simulation lab, a rapid red-flag field guide, etc.).
- **Preachy Self-Help Fluff Without Mechanics:** Vague motivational platitudes (_"work smarter, be bold, focus on what matters"_) with no concrete mechanism, failure mode, or Monday-morning trigger.
- **Glossary Christmas-Tree Noise:** Adding basic A2/B1 words (_problem_, _important_, _decision_) to `glossary.json`. Harvest genuine idioms, phrasal verbs, vivid metaphors, and crisp decision terms (_skin in the game_, _good money after bad_, _move the goalposts_, _back of the envelope_, _rubber-stamp_, _penny-wise and pound-foolish_, etc.).

---

## 3. Constraints

- **Static Export Compatibility:** All content lives as static `.md` and `glossary.json` files under `public/vaults/mental-model/<folder>/` and registers display titles in `lib/docs/vaults.ts`.
- **Interactive Preview Sandboxing:** Every ` ```html preview title="..." ` block must:
  - Support both light and dark modes seamlessly (`@media (prefers-color-scheme: dark)` guarded by `:root:not([data-theme="light"])` AND `:root[data-theme="dark"], .dark`),
  - Work cleanly at narrow mobile widths (`>= 320px`) with zero horizontal overflow,
  - Use zero external network requests, external fonts, or CDN scripts,
  - Keep compact vertical height so readers don't scroll past giant empty boxes.
- **Glossary Verification Contract (`scripts/verify-glossaries.mjs`):**
  - `category` matches directory name exactly,
  - `entries.length >= 25` per folder (target `30–42` entries proportional to folder doc count),
  - Unique kebab-case `id`, non-empty `forms`, valid `/.../` `ukIpa` and `usIpa`, `enDef.length >= 12`, `zhDef` containing CJK characters, `example.length >= 12`, `docQuote.length >= 8`,
  - `sourceModule` equals the `.md` filename stem (without `.md`), every `.md` file in the folder is represented by `>= 3` entries, and at least one surface in `forms`/`term` matches word-boundary regex inside `<sourceModule>.md`.
- **Repo Quality Gates:** Pass `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check`, `node scripts/verify-glossaries.mjs`, and `pnpm run build`.

---

## 4. Approaches Considered

1. **Approach 1 — Add 4 Cross-Domain Plain-English Folders with Organic File Counts (Chosen):**
   - Adds 4 focused folders covering probabilistic/power-law bets, incentives/signaling, leverage/deletion/inversion, and quantitative reality-checks/AI taste, with natural per-folder lengths (6, 5, 4, 6 docs) and varied article layouts.
   - _Trade-off:_ Delivers maximum high-signal new mental models across both tech/product and career/life without risking churn across the existing 60 docs; leaves older academic-toned folders untouched for a separate future pass if desired.
2. **Approach 2 — Add 2 Condensed Folders + Rewrite All 6 Earlier Academic Folders:**
   - Unifies prose tone across the entire vault immediately, but cuts new high-leverage cross-domain mental models in half and introduces a massive 30-file rewrite diff.
3. **Approach 3 — Split into 1 Pure-Tech Add-On + 1 Pure-Life Folder & Append to `engineering-judgment`:**
   - Smallest folder count increase, but artificial separation destroys the core insight that engineering trade-offs and real-life decisions obey the exact same underlying mechanics.

---

## 5. Folder & Content Design

### Registry Updates (`lib/docs/vaults.ts`)

- **Builder Call — Vault Label:** Update `VAULT_META['mental-model'].label` from `'Mental Models: Code, Frameworks & Business'` to `'Mental Models: Code, Decisions & Leverage'` so the picker reflects both technical intuition and high-agency decision models.
- **`CATEGORY_LABELS` Additions:**
  - `'bets-luck-and-power-laws': 'Bets, Luck & Power Laws: Stop Playing for Averages'`
  - `'incentives-games-and-signals': 'Incentives, Games & Signals: Why People Do Weird Things'`
  - `'leverage-deletion-and-focus': 'Leverage, Deletion & Inversion: Do 10x Less, Win 10x More'`
  - `'reality-checks-and-ai-taste': 'Reality Checks, Napkin Math & AI Taste'`

---

### Folder 1: `bets-luck-and-power-laws` (6 Files)

_Theme: Ordinary people crave 100% certainty, judge choices by single outcomes, and play every game like a school exam; sharp thinkers price odds, cap downside, and hunt uncapped upside._

1. **`00-README.md` — Good Decision $\neq$ Lucky Outcome (Stop Judging Bets by the Scoreboard)**
   - _Core Insight:_ Poker vs chess (`Resulting`). Running a red light safely doesn't make it smart; shipping a high-EV experiment that flops doesn't make it a mistake. Separate decision quality at $t_0$ from dice rolls at $t_1$.
   - _Interactive Lab:_ 2x2 Decision-vs-Outcome Matrix Simulator — play 10 realistic tech & life hands (skipping backups and getting away with it vs running a clean canary deploy that hits a rare bug) and watch short-term scoreboard noise vs 50-round cumulative EV.
2. **`01-NORMAL-GAMES-VS-POWER-LAW-GAMES.md` — School Exams vs Jackpot Games: Know Which World You're In**
   - _Core Insight:_ In normal-curve games (airline safety, database migrations, salaried chores), avoiding mistakes wins because upside is capped. In power-law games (products, open-source, writing, AI prototypes, angel bets, meeting great partners), 1 outlier dwarfs 99 misses—so perfectionism kills you and cheap shots on goal win.
   - _Interactive Lab:_ Two-World Simulator — run 20 rounds in "Capped Normal World" vs "Power-Law World" comparing "Careful Perfectionist (2 slow tries)" against "Fast Tinkerer (15 cheap tries)".
3. **`02-BARBELL-STRATEGY-IRON-FLOOR-UNCAPPED-UPSIDE.md` — The Barbell Rule: 90% Boring Safety, 10% Wild Upside**
   - _Core Insight:_ Skip lukewarm "medium risk, medium reward" traps. Pair an unbreakable 90% floor (boring Postgres/monolith core, 12-month cash runway, rock-solid day job/health) with 10% tiny, capped-downside swings that can 50x (weekend AI tools, bold cold emails, experimental spikes).
   - _Interactive Lab:_ Barbell Allocator — compare Fragile All-In, Mediocre Middle, and 90/10 Barbell across calm weather, a sudden storm, and a breakout wave.
4. **`03-CHECK-THE-GRAVEYARD-FIRST-BASE-RATES.md` — Count the Quiet Graveyard Before Copying Winners**
   - _Core Insight:_ Survivorship bias & outside-view base rates. Before copying "We rewrote everything in Rust/microservices and grew 10x!" or quitting to copy a viral indie hacker, look at the denominator sitting silently in the graveyard. Start with the outside base rate, then adjust modestly.
   - _Interactive Lab:_ Invisible Graveyard Toggle — reveal the hidden failed clones behind famous tech & business "success recipes" (Abraham Wald's bomber bullet holes translated to startups & rewrites).
5. **`04-SUNK-COST-ZERO-TEST.md` — Past Effort Is Gone: Ask the "Hired This Morning" Question**
   - _Core Insight:_ Money, months, and pride already spent are gone either way. Throwing three more months at a doomed custom framework, bad vendor, or miserable job just to avoid admitting a loss is paying twice for the same mistake. Andy Grove's replacement test: _"If I arrived fresh today with zero history, would I start this?"_
   - _Format Variation:_ Short diagnostic clinic + interactive "Pull the Plug or Double Down?" real-scenario triage (legacy internal framework, half-built feature nobody wants, dead-end career track) — no filler sections.
6. **`05-NEVER-BET-THE-FARM-WIPEOUT-MATH.md` — Any Game With a 1% Wipeout Eventually Hits Zero**
   - _Core Insight:_ Why "100 strangers playing once" and "you playing 100 times in a row" have totally different math. Even if a shortcut wins +50% nine times out of ten (running `DROP` without backups, 10x crypto leverage, burning your reputation or health for one launch), a single `x 0` erases every prior win forever. Survival comes before optimization.
   - _Interactive Lab:_ Ensemble vs Time-Series Wealth Simulator — watch 100 players' "average wealth" skyrocket while 95% of individual timelines go bankrupt.

---

### Folder 2: `incentives-games-and-signals` (5 Files)

_Theme: Ordinary people explain weird behavior by calling others "stupid" or "lazy" and trusting polite words; sharp thinkers trace the reward board, who eats the downside, and what cannot be faked._

1. **`00-README.md` — Show Me the Reward, I'll Show You the Mess**
   - _Core Insight:_ Charlie Munger's #1 rule. Why engineers invent Resume-Driven microservices for a 200-user app (promotions reward "launched complex system," not "kept boring code simple"), why agencies drag projects out, and why lecturing people never beats fixing the scoreboard.
   - _Interactive Lab:_ Incentive X-Ray Board — switch the reward rule on an engineering org / sales team / contractor and watch rational humans immediately produce either clean outcomes or absurd dysfunctions.
2. **`01-SKIN-IN-THE-GAME-WHO-GETS-PAGED-AT-3AM.md` — Never Take Advice From Someone Who Doesn't Eat the Downside**
   - _Core Insight:_ Principal-agent split & skin in the game. When the architect who mandates a shiny stack never carries the 3 AM pager—or a consultant/influencer gets paid whether you win or lose—their incentives diverge from yours. Close the loop ("you build it, you run it").
   - _Format Variation:_ Paired real-world case comparisons (Ivory-Tower Architect vs On-Call Owner; Commission Advisor vs Co-Investor) + quick interactive accountability loop builder.
3. **`02-EVERY-SOLO-KPI-GETS-GAMED-GOODHARTS-LAW.md` — Any Single Target Gets Gamed: Always Pair Gas With Brakes**
   - _Core Insight:_ Goodhart's Law in plain words. Reward lines of code $\to$ bloated spaghetti; reward ticket close speed $\to$ premature closes; reward raw sign-ups $\to$ dark-pattern spam. The fix isn't "no metrics"—it's **paired tension metrics** (Speed $\leftrightarrow$ Defect/Rollback Rate; Conversion $\leftrightarrow$ 30-Day Refund/Churn).
   - _Interactive Lab:_ KPI Gaming Sandbox — push a single metric slider to 100% and watch the hidden business health collapse, then lock on a Counter-Metric brake to reach healthy equilibrium.
4. **`03-COSTLY-SIGNALS-BEAT-CHEAP-TALK.md` — Why Anyone Can Say "Passionate," and Nobody Can Fake a Working Demo**
   - _Core Insight:_ Signaling theory without math headaches. Words are free (especially when AI writes cover letters, PRDs, and vendor pitches in 3 seconds), so rational listeners discount cheap talk to zero. Trust flows instantly to **proof that costs real skill, risk, or honesty**—a live clickable prototype, a warranty, a post-mortem that admits fault, or specific numbers.
   - _Format Variation:_ Direct side-by-side translator ("Cheap Talk Claim" $\to$ "Unfakeable Signal") across code reviews, hiring/portfolios, product trust, and personal promises, plus an interactive Signal Detector.
5. **`04-DEFAULTS-AND-SECOND-ORDER-DOMINOES.md` — Defaults Rule 90% of Behavior—and Always Ask "And Then What?"**
   - _Core Insight:_ Two twin game-board levers: (1) 90% of humans never touch settings, so making the safe path the zero-click default (`lint` on save, auto-savings, safe timeouts, opt-out dark mode) beats 50 wiki reminders; (2) First-order fixes often plant second-order disasters (cobra effect: paying for bug bounties among teammates, adding retries without backoff, banning mistakes so people hide outages).
   - _Interactive Lab:_ Domino Chain Simulator — trace Step 1 ("Feels Great Today") $\to$ Step 2 ("People Adapt") $\to$ Step 3 ("Boomerang Disaster") across 4 classic tech & life policies.

---

### Folder 3: `leverage-deletion-and-focus` (4 Files — Deliberately Lean)

_Theme: Ordinary people trade more hours for linear output and optimize things that shouldn't exist; sharp thinkers delete first, invert failure, delegate even what they're better at, and build assets that work while they sleep._

1. **`00-README.md` — Stop Renting Only Your Hours: Build Things That Run While You Sleep**
   - _Core Insight:_ Naval's leverage ladder in plain words. Renting hours (manual deploys, repeating the same Slack answer 20 times, trading overtime for linear pay) resets to zero the moment you stop. Code, reusable scripts, clear docs/media, and autonomous AI workflows replicate your best judgment 10,000 times at near-zero extra effort.
   - _Interactive Lab:_ 12-Month Compounding Curve — compare "Heroic Firefighter (60h/wk manual grind)" vs "Lazy Toolbuilder (spends 20% turning repeated pain into scripts, templates & agents)".
2. **`01-DELETE-BEFORE-YOU-OPTIMIZE.md` — The Dumbest Mistake Smart People Make: Optimizing Something That Shouldn't Exist**
   - _Core Insight:_ Before speeding up a CI job, automating a form, or building a microservice, run the strict 4-step sequence: **1. Question the requirement** (name the human, not "Legal/Product") $\to$ **2. Delete the part** (if you don't add back 10%, you didn't cut enough) $\to$ **3. Simplify** $\to$ **4. Only then automate/accelerate**.
   - _Interactive Lab:_ Interactive Feature/Process Surgery — take a bloated 6-step engineering/product workflow, try optimizing it first (tiny gain, high maintenance) vs cutting 4 unnecessary steps at the root.
3. **`02-INVERT-THE-PROBLEM-PRE-MORTEMS.md` — Flip the Question Upside Down: "How Could We Guarantee This Fails?"**
   - _Core Insight:_ Brains freeze when asked _"How do I build a great architecture / happy marriage / thriving product?"_ Flip it (Jacobi's Inversion + Gary Klein's Pre-Mortem): _"Imagine it's 6 months from now and this launch crashed in flames—what stupid, predictable things killed it?"_ Avoiding obvious stupidity beats chasing cleverness.
   - _Format Variation:_ Hands-on Pre-Mortem Workshop — flip 4 fuzzy goals (launching an AI feature, running a database migration, solo SaaS pricing, burnout prevention) into concrete "Guaranteed Disaster Checklists" you cross off in 5 minutes.
4. **`03-WHY-DOING-IT-YOURSELF-SLOWS-YOU-DOWN.md` — Even If You're 2x Faster at Everything, Doing Everything Yourself Loses**
   - _Core Insight:_ Comparative advantage + opportunity cost in plain numbers. A senior engineer or founder who does $30/hr admin/migration chores because _"I'm faster than the junior / script / AI agent"_ silently burns their $500/hr architecture/product breakthroughs. Measure cost by **what your finite focus could have built instead**.
   - _Interactive Lab:_ Focus Budget Slider — allocate 40 hours between high-leverage breakthroughs and routine tasks you're "slightly faster at," watching total team/personal output jump when you hand off your lower-ratio work.

---

### Folder 4: `reality-checks-and-ai-taste` (6 Files)

_Theme: Ordinary people fall for averages, skip 30-second math, never define what proves them wrong, panic over single anecdotes, and treat AI like a slot machine; sharp thinkers check tails, napkin-math physics, kill switches, and automated graders._

1. **`00-README.md` — Averages Lie: Why "Average Latency 40ms" Still Loses Your Best Customers**
   - _Core Insight:_ Bill Gates walks into a bar and the "average" patron is a billionaire. In software and business, averages hide bimodal reality, `p99` tail pain (power users click 20 times and hit a `p99` freeze almost every session!), and Simpson's Paradox (overall conversion goes up while both mobile and desktop conversion actually dropped because traffic mix shifted).
   - _Interactive Lab:_ Lie-of-the-Average Explorer — toggle between Mean Bar Chart and True Distribution / Cohort Split to uncover hidden `p99` disasters and a live Simpson's Paradox reversal.
2. **`01-THIRTY-SECOND-NAPKIN-MATH.md` — Back-of-the-Napkin Math: Kill Impossible Ideas in 30 Seconds**
   - _Core Insight:_ Most bad architectures and doomed side-projects die on a napkin before writing line 1—if you know 6 anchor numbers (RAM `~100ns`, SSD `~0.1ms`, cross-ocean packet `~150ms`, 1M req/day $\approx$ `12 req/sec`, 1 Postgres box easily handles `5,000+ simple reads/sec`, LLM token unit cost vs $9/mo flat plan).
   - _Interactive Lab:_ 30-Second Napkin Sanity Calculator — test popular pitches (_"We need Kafka + Kubernetes for 50k daily users!"_, _"Unlimited GPT-5 agent loops on a $10/mo plan!"_, _"50 sequential microservice hops in <50ms!"_) and watch physics or unit economics turn green or red instantly.
3. **`02-WRITE-YOUR-KILL-SWITCH-BEFORE-YOU-START.md` — Write Down What Proves You Wrong _Before_ You Fall in Love With Your Idea**
   - _Core Insight:_ Confirmation bias turns smart builders into cult members once they start coding. Before starting an experiment, refactor, or side business, write a 1-sentence **Kill Criterion**: _"If X doesn't reach Y by [date], our guess was wrong and we pivot or kill it."_
   - _Format Variation:_ Concise field guide + interactive "Vague Wish vs Falsifiable Bet" rewriter across product launches, performance refactors, and career experiments.
4. **`03-DONT-REBUILD-THE-HOUSE-OVER-ONE-SPLINTER.md` — Signal vs Noise: Stop Overreacting to Sample Size One (`N = 1`)**
   - _Core Insight:_ One loud customer tweet, one weird Tuesday traffic dip, or one fluky bug triggers panic rewrites, new bureaucracy, and 3-layer approval processes that punish everyone forever. Distinguish a repeatable pattern from random noise + regression to the mean.
   - _Interactive Lab:_ Panic vs Patience Simulator — observe noisy daily metrics & incident blips, compare the "Knee-Jerk Process Adder" (who piles on rules after every `N=1` blip) against the "Signal Filter" who waits for pattern confirmation.
5. **`04-AI-SUPERPOWER-IS-FAST-GRADING-NOT-PROMPT-MAGIC.md` — When AI Writes 10 Drafts in 5 Seconds, _Automatic Grading_ Is the Real Superpower**
   - _Core Insight:_ Verification Asymmetry. AI looks like a genius wherever mistakes can be caught automatically in milliseconds (typecheckers, deterministic tests, SQL/schema invariants, visual diffs) and hallucinates wildly wherever checking takes 30 minutes of human squint-reading. Stop tweaking magic prompt adjectives—build **tight verification loops** so agents self-correct.
   - _Interactive Lab:_ Slot-Machine Prompting vs Closed-Loop Grader Simulator — watch 5 AI attempts with human eyeballs vs an automated invariant harness.
6. **`05-TASTE-IS-SAYING-NO-TO-GOOD-ENOUGH.md` — When Generation Costs Zero, _Taste_ Is What Separates Masters From Spam**
   - _Core Insight:_ When writing code, UI, and prose was slow, "being able to produce it" was the moat. Now anyone can generate 5,000 lines of plausible slop before lunch. **Taste** isn't mysterious art—it's specific sensitivity to friction, edge-case honesty, latency, visual calm, and the ruthlessness to delete 80% of "almost okay" output.
   - _Format Variation:_ Concrete side-by-side "AI Slop Default vs High-Taste Craft" anatomy (UI micro-friction, error messages, API ergonomics, writing) + a 5-check Taste Filter you run before shipping anything.

---

## 6. What's Left to the Builder

- Exact everyday metaphors, micro-stories, and visual styling details inside each `html preview` widget (keeping light/dark theme tokens consistent with existing `mental-model` docs).
- Curating the exact `30–42` idiomatic English expressions per folder's `glossary.json` and verifying 100% word-boundary matches via `node scripts/verify-glossaries.mjs`.
- Cross-linking related essays naturally where genuine connections exist (e.g., linking One-Way Doors or Little's Law without forced boilerplate footer grids).
