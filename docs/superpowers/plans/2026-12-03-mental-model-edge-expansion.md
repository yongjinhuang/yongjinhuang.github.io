# Mental-Model Vault Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 4 plain-English, high-agency mental-model folders (`6 / 5 / 4 / 6` = 21 Markdown essays + 4 Cambridge glossaries) to `public/vaults/mental-model/` and register them in `lib/docs/vaults.ts`.

**Architecture:** Author all 21 Markdown essays across 4 independent folders using varied, non-formulaic narrative formats and bespoke self-contained `html preview` simulators; compile and verify a folder-level `glossary.json` per folder; run perspective-diverse adversarial reviews (Plain-Language/Anti-Formula + HTML/Technical Integrity) with targeted repair; finish with full repo typecheck, lint, format, glossary, and static export build verification.

**Tech Stack:** Next.js 16 Static Export, TypeScript, Tailwind CSS v4, GFM Markdown + Mermaid + sandboxed `html preview`, Node.js glossary validator (`scripts/verify-glossaries.mjs`), `pnpm`.

**Spec:** `docs/superpowers/specs/2026-12-03-mental-model-edge-expansion-design.md`

## Global Constraints

- **Plain English ("说人话"):** Zero academic jargon (_reify_, _isomorphic_, _semilattice_, _epistemological_, _orthogonal_, _combinatorial explosion_, _amortize_, _bitemporal_, _canonical_). Every piece connects tech/product reality with career/business/life decisions and gives a concrete execution trigger.
- **Anti-Formulaic Variety:** Organic folder counts (`6 / 5 / 4 / 6`); no two sibling essays in a folder share the same structural template.
- **Sandboxed HTML Preview Contract:** `<!doctype html>`, responsive down to `320px` with zero horizontal overflow, zero external scripts/fonts/URLs, light + dark CSS tokens (`:root`, `@media (prefers-color-scheme: dark)` guarded by `:root:not([data-theme="light"])`, and `:root[data-theme="dark"], .dark`), transparent body background.
- **Valid Card Icons Only:** `cpu | bolt | sparkles | code | shield | book | chart | globe | beaker | check | warning | rocket | clock | heart | info | tip`.
- **Glossary Verification Contract:** `category` === directory name, `entries.length >= 25` (target `30–42`), unique kebab-case `id`, non-empty `forms`, `/.../` `ukIpa` & `usIpa`, `enDef >= 12` chars, `zhDef` has CJK, `example >= 12` chars, `docQuote >= 8` chars, `sourceModule` stem matches `.md` file, every `.md` file has `>= 3` entries, and `forms`/`term` passes word-boundary match in `<sourceModule>.md`.
- **Package Manager & Quality Gates:** `pnpm` only; must pass `node scripts/verify-glossaries.mjs`, `pnpm run format:check`, `pnpm run typecheck`, `pnpm run lint`, and `pnpm run build`. Never touch `.pdf` files.

## Review Focus

- **Silent Jargon Creep & Preachy Fluff:** Writers drifting into textbook phrasing or motivational platitudes without concrete mechanics — caught by dedicated Voice & Anti-Formula Critic per folder.
- **Cookie-Cutter Structural Clones:** Sibling docs repeating identical section numbering/callouts/tables — prevented by explicit per-essay narrative format assignments and verified by Voice Critic.
- **Broken Interactive HTML / Dark-Mode Contrast / Mobile Overflow:** Unescaped template tags, JS runtime typos, invisible dark-mode labels, or fixed-width overflow at `320px` — caught by dedicated HTML & Technical Integrity Critic per folder.
- **Glossary Word-Boundary Mismatches or Low-Value A2 Words:** Entries failing regex match in `<sourceModule>.md` or defining trivial words like _problem_/_decision_ — caught by `node scripts/verify-glossaries.mjs --only=<folder>` AND Critic inspection.
- **Broken Relative Links or Invalid `<card icon>` Names:** Typos in `href="./..."` or unsupported icon slugs breaking `/docs` navigation — checked by Technical Critic and `pnpm run build`.

---

### Task 1: Register Vault Label & 4 New Category Labels

**Files:**

- Modify: `lib/docs/vaults.ts:28-66`

**Interfaces:**

- Produces: `VAULT_META['mental-model'].label` and `CATEGORY_LABELS` entries for `bets-luck-and-power-laws`, `incentives-games-and-signals`, `leverage-deletion-and-focus`, `reality-checks-and-ai-taste`.

- [ ] **Step 1:** Update `VAULT_META['mental-model'].label` to `'Mental Models: Code, Decisions & Leverage'` and insert the 4 new `CATEGORY_LABELS` entries in `lib/docs/vaults.ts`.
- [ ] **Step 2:** Verify `pnpm run typecheck` passes cleanly.

---

### Task 2: Author Folder 1 — `bets-luck-and-power-laws` (6 Essays + Glossary + Review)

**Files:**

- Create:
  - `public/vaults/mental-model/bets-luck-and-power-laws/00-README.md`
  - `public/vaults/mental-model/bets-luck-and-power-laws/01-NORMAL-GAMES-VS-POWER-LAW-GAMES.md`
  - `public/vaults/mental-model/bets-luck-and-power-laws/02-BARBELL-STRATEGY-IRON-FLOOR-UNCAPPED-UPSIDE.md`
  - `public/vaults/mental-model/bets-luck-and-power-laws/03-CHECK-THE-GRAVEYARD-FIRST-BASE-RATES.md`
  - `public/vaults/mental-model/bets-luck-and-power-laws/04-SUNK-COST-ZERO-TEST.md`
  - `public/vaults/mental-model/bets-luck-and-power-laws/05-NEVER-BET-THE-FARM-WIPEOUT-MATH.md`
  - `public/vaults/mental-model/bets-luck-and-power-laws/glossary.json`

- [ ] **Step 1:** Author all 6 essays with distinct narrative structures and bespoke interactive HTML labs per spec.
- [ ] **Step 2:** Build `glossary.json` (`34–42` idiomatic entries, `>= 5` per essay) and verify `node scripts/verify-glossaries.mjs --only=bets-luck-and-power-laws` exits `0`.
- [ ] **Step 3:** Run Voice/Anti-Formula + HTML/Integrity adversarial critics and repair any confirmed issues.

---

### Task 3: Author Folder 2 — `incentives-games-and-signals` (5 Essays + Glossary + Review)

**Files:**

- Create:
  - `public/vaults/mental-model/incentives-games-and-signals/00-README.md`
  - `public/vaults/mental-model/incentives-games-and-signals/01-SKIN-IN-THE-GAME-WHO-GETS-PAGED-AT-3AM.md`
  - `public/vaults/mental-model/incentives-games-and-signals/02-EVERY-SOLO-KPI-GETS-GAMED-GOODHARTS-LAW.md`
  - `public/vaults/mental-model/incentives-games-and-signals/03-COSTLY-SIGNALS-BEAT-CHEAP-TALK.md`
  - `public/vaults/mental-model/incentives-games-and-signals/04-DEFAULTS-AND-SECOND-ORDER-DOMINOES.md`
  - `public/vaults/mental-model/incentives-games-and-signals/glossary.json`

- [ ] **Step 1:** Author all 5 essays with distinct narrative structures and bespoke interactive HTML labs per spec.
- [ ] **Step 2:** Build `glossary.json` (`30–38` idiomatic entries, `>= 5` per essay) and verify `node scripts/verify-glossaries.mjs --only=incentives-games-and-signals` exits `0`.
- [ ] **Step 3:** Run Voice/Anti-Formula + HTML/Integrity adversarial critics and repair any confirmed issues.

---

### Task 4: Author Folder 3 — `leverage-deletion-and-focus` (4 Essays + Glossary + Review)

**Files:**

- Create:
  - `public/vaults/mental-model/leverage-deletion-and-focus/00-README.md`
  - `public/vaults/mental-model/leverage-deletion-and-focus/01-DELETE-BEFORE-YOU-OPTIMIZE.md`
  - `public/vaults/mental-model/leverage-deletion-and-focus/02-INVERT-THE-PROBLEM-PRE-MORTEMS.md`
  - `public/vaults/mental-model/leverage-deletion-and-focus/03-WHY-DOING-IT-YOURSELF-SLOWS-YOU-DOWN.md`
  - `public/vaults/mental-model/leverage-deletion-and-focus/glossary.json`

- [ ] **Step 1:** Author all 4 lean, punchy essays with distinct narrative structures and bespoke interactive HTML labs per spec.
- [ ] **Step 2:** Build `glossary.json` (`28–36` idiomatic entries, `>= 6` per essay) and verify `node scripts/verify-glossaries.mjs --only=leverage-deletion-and-focus` exits `0`.
- [ ] **Step 3:** Run Voice/Anti-Formula + HTML/Integrity adversarial critics and repair any confirmed issues.

---

### Task 5: Author Folder 4 — `reality-checks-and-ai-taste` (6 Essays + Glossary + Review)

**Files:**

- Create:
  - `public/vaults/mental-model/reality-checks-and-ai-taste/00-README.md`
  - `public/vaults/mental-model/reality-checks-and-ai-taste/01-THIRTY-SECOND-NAPKIN-MATH.md`
  - `public/vaults/mental-model/reality-checks-and-ai-taste/02-WRITE-YOUR-KILL-SWITCH-BEFORE-YOU-START.md`
  - `public/vaults/mental-model/reality-checks-and-ai-taste/03-DONT-REBUILD-THE-HOUSE-OVER-ONE-SPLINTER.md`
  - `public/vaults/mental-model/reality-checks-and-ai-taste/04-AI-SUPERPOWER-IS-FAST-GRADING-NOT-PROMPT-MAGIC.md`
  - `public/vaults/mental-model/reality-checks-and-ai-taste/05-TASTE-IS-SAYING-NO-TO-GOOD-ENOUGH.md`
  - `public/vaults/mental-model/reality-checks-and-ai-taste/glossary.json`

- [ ] **Step 1:** Author all 6 essays with distinct narrative structures and bespoke interactive HTML labs per spec.
- [ ] **Step 2:** Build `glossary.json` (`34–42` idiomatic entries, `>= 5` per essay) and verify `node scripts/verify-glossaries.mjs --only=reality-checks-and-ai-taste` exits `0`.
- [ ] **Step 3:** Run Voice/Anti-Formula + HTML/Integrity adversarial critics and repair any confirmed issues.

---

### Task 6: Final Cross-Repo Verification & Static Export Build

- [ ] **Step 1:** Run `node scripts/verify-glossaries.mjs` across all vaults — Expected: `0` errors.
- [ ] **Step 2:** Run `pnpm run format` (if needed on new JSON/MD/TS files) followed by `pnpm run format:check`, `pnpm run typecheck`, `pnpm run lint`, and `pnpm run build` — Expected: all pass cleanly and `out/` builds without error.
