# Design a Content Moderation System (Facebook / YouTube / TikTok)

## Table of Contents

1. [Requirements Clarification](#requirements-clarification)
2. [API Design](#api-design)
3. [Data Model](#data-model)
4. [High-Level Architecture](#high-level-architecture)
5. [Deep Dive: Content Moderation Pipeline](#deep-dive-content-moderation-pipeline)
6. [Deep Dive: Content Types and Challenges](#deep-dive-content-types-and-challenges)
7. [Deep Dive: ML Classification Models](#deep-dive-ml-classification-models)
8. [Deep Dive: Confidence Tiers and Decision Logic](#deep-dive-confidence-tiers-and-decision-logic)
9. [Deep Dive: Hash-Based Matching](#deep-dive-hash-based-matching)
10. [Deep Dive: Human Review Queue](#deep-dive-human-review-queue)
11. [Deep Dive: Policy Engine](#deep-dive-policy-engine)
12. [Deep Dive: User Reporting System](#deep-dive-user-reporting-system)
13. [Deep Dive: Appeals Workflow](#deep-dive-appeals-workflow)
14. [Deep Dive: Real-Time Live Stream Moderation](#deep-dive-real-time-live-stream-moderation)
15. [Deep Dive: Abuse Pattern Detection](#deep-dive-abuse-pattern-detection)
16. [Deep Dive: LLM-Powered Moderation](#deep-dive-llm-powered-moderation)
17. [Deep Dive: Transparency and Moderator Well-being](#deep-dive-transparency-and-moderator-well-being)
18. [Scaling Strategy](#scaling-strategy)
19. [Trade-offs](#trade-offs)
20. [Common Interview Follow-ups](#common-interview-follow-ups)

---

## Requirements Clarification

### Clarifying Questions to Ask

- What content types do we need to moderate? (text, images, video, audio, live streams)
- Are we doing pre-publish screening, post-publish reactive moderation, or both?
- What violation categories are in scope? (CSAM, hate speech, violence, spam, misinformation)
- What are the legal/jurisdictional requirements? (GDPR, COPPA, DSA, local laws)
- How many human reviewers are available and in what time zones?
- Do we need appeals support? If so, how many tiers?
- What is the acceptable false positive rate? (removing legitimate content)
- Do we need to support live streaming moderation?

### Functional Requirements

| #   | Requirement             | Description                                                           |
| --- | ----------------------- | --------------------------------------------------------------------- |
| 1   | Pre-publish Screening   | Automatically screen content before it becomes publicly visible       |
| 2   | ML Classification       | Run content through text, image, video, and audio classifiers         |
| 3   | Hash-Based Matching     | Match against known bad content databases (PhotoDNA, pHash)           |
| 4   | Human Review Queue      | Route borderline content to human reviewers with priority ranking     |
| 5   | Policy Engine           | Apply rule-based and ML-hybrid policies, support policy versioning    |
| 6   | User Reporting          | Allow users to report content with categories; score report quality   |
| 7   | Content Actions         | Remove, reduce distribution, add label/warning, age-gate, demonetize  |
| 8   | Appeals Workflow        | Users can appeal decisions; multi-tier escalation to policy committee |
| 9   | Live Stream Moderation  | Monitor live streams with delay buffer and kill switch capability     |
| 10  | Abuse Pattern Detection | Detect coordinated inauthentic behavior, spam networks, ban evasion   |
| 11  | Transparency Reporting  | Export removal stats, false positive rates, appeal outcomes           |
| 12  | LLM-Powered Decisions   | Use large language models for nuanced, context-dependent policy calls |

### Non-Functional Requirements

| #   | Requirement                   | Target                                        |
| --- | ----------------------------- | --------------------------------------------- |
| 1   | Pre-publish screening latency | < 30 seconds end-to-end                       |
| 2   | ML inference latency          | < 500ms per content item                      |
| 3   | Hash matching latency         | < 100ms                                       |
| 4   | Availability                  | 99.99% (< 1 hour downtime/year)               |
| 5   | False positive rate           | < 1% (legitimate content incorrectly removed) |
| 6   | Human review SLA (standard)   | 24 hours                                      |
| 7   | Human review SLA (urgent)     | 1 hour                                        |
| 8   | Throughput                    | 500M posts/day screened                       |
| 9   | Report processing             | 10M user reports/day                          |
| 10  | Hash database size            | 1B stored content hashes                      |
| 11  | Reviewer capacity             | 50K human reviewers globally                  |
| 12  | Auto-action accuracy          | > 99% precision at auto-remove threshold      |

### Scale Estimation

```
Content volume:
  Posts/day:                500M posts/day
  Peak QPS (10x avg):       ~58,000 posts/second avg = 580,000 peak
  Content size distribution:
    Text only:              60% = 300M/day
    Image posts:            30% = 150M/day
    Video posts:             8% =  40M/day
    Audio posts:             2% =  10M/day

User reports:
  Reports/day:              10M reports/day
  Reports/second (avg):     ~116/sec
  Reports requiring review: ~20% = 2M/day

Hash matching:
  Hash DB size:             1B hashes
  Hash lookup time:         < 100ms (Redis bloom filter + exact match)
  Hash storage:             1B x 32 bytes (SHA-256) = 32GB (fits in RAM cluster)

ML inference:
  Text classifier:          300M items x 20ms batched = 6M CPU-core-seconds/day
  Image classifier:         150M items @ ~500 img/s/A100 = 0.3M GPU-seconds/day (~4 A100s avg, 8 w/ 2x headroom)
  Video classifier:         40M items x 60 frames @ ~200 fps/A100 = 12M GPU-seconds/day (~140 A100s avg, 280 w/ 2x headroom)

Human review:
  Reviewers:                50,000 globally (3 shifts, 24/7 coverage)
  Reviews/reviewer/hour:    ~200 for text, ~80 for video
  Daily capacity:           50K x 8h x 150 avg = 60M reviews/day
  Queue target:             Route ~1-3% of content to humans = 5-15M/day

Storage:
  Content metadata:         500M x 2KB = 1TB/day
  ML scores:                500M x 500 bytes = 250GB/day
  Audit logs:               500M x 1KB = 500GB/day
  Hash index:               1B x 64 bytes = 64GB (with metadata)
  Appeals data:             ~500K appeals/day x 5KB = 2.5GB/day

Bandwidth:
  Video ingestion:          40M videos/day x 50MB avg = 2PB/day ingress
  Frame sampling (1fps):    40M x 60 frames avg x 100KB/frame = 240TB/day
```

---

## API Design

### Content Submission and Moderation

```
POST /v1/content/submit
Content-Type: application/json

Request:
{
  "content_id": "cnt_abc123",
  "creator_id": "usr_xyz789",
  "content_type": "image",           // text | image | video | audio | live_stream
  "payload": {
    "text_body": "Check out this photo!",
    "media_url": "gs://raw-uploads/cnt_abc123/image.jpg",
    "media_hash_sha256": "d4e8f2a1..."
  },
  "metadata": {
    "platform": "mobile_ios",
    "ip_address": "203.0.113.42",
    "device_fingerprint": "fp_...",
    "geo_country": "US",
    "audience_setting": "public"      // public | friends | private
  },
  "publishing_target": "feed"        // feed | story | reel | comment | live
}

Response 200:
{
  "moderation_job_id": "mod_job_001",
  "status": "pending_review",        // approved | rejected | pending_review
  "estimated_review_time_seconds": 18,
  "content_id": "cnt_abc123"
}
```

```
GET /v1/moderation/status/{content_id}

Response 200:
{
  "content_id": "cnt_abc123",
  "moderation_job_id": "mod_job_001",
  "status": "approved",
  "ml_scores": {
    "toxicity": 0.02,
    "nsfw_explicit": 0.01,
    "violence": 0.03,
    "spam": 0.04,
    "overall_safe_confidence": 0.97
  },
  "hash_match": false,
  "action_taken": "approve",
  "reviewed_at": "2026-03-01T10:00:05Z",
  "review_type": "automated"         // automated | human
}
```

### User Reporting

```
POST /v1/reports
Content-Type: application/json

Request:
{
  "reporter_id": "usr_reporter1",
  "content_id": "cnt_abc123",
  "creator_id": "usr_xyz789",
  "report_category": "hate_speech",  // hate_speech | violence | nudity | spam | misinformation | harassment | csam | other
  "sub_category": "racial_slurs",
  "description": "This post contains racial slurs targeting...",
  "evidence_timestamps": [12, 45],   // For video: seconds where violation occurs
  "context_url": "https://platform.com/post/cnt_abc123"
}

Response 201:
{
  "report_id": "rpt_001",
  "status": "received",
  "estimated_review_hours": 24,
  "tracking_url": "https://platform.com/reports/rpt_001"
}
```

### Appeals

```
POST /v1/appeals
Content-Type: application/json

Request:
{
  "appellant_id": "usr_xyz789",
  "content_id": "cnt_abc123",
  "original_action": "remove",
  "appeal_reason": "context_misunderstood",
  "appeal_statement": "This image is educational content about...",
  "supporting_evidence_urls": ["https://..."],
  "desired_outcome": "reinstate_with_label"
}

Response 201:
{
  "appeal_id": "apl_001",
  "status": "submitted",
  "tier": 1,
  "estimated_resolution_hours": 72,
  "case_number": "CASE-2026-001234"
}
```

### Admin Policy Management

```
POST /v1/policies
Content-Type: application/json

Request:
{
  "policy_name": "hate_speech_v3",
  "version": "3.1.0",
  "content_types": ["text", "image"],
  "rules": [
    {
      "rule_id": "hs_slur_list",
      "type": "keyword_match",
      "action": "auto_reject",
      "priority": 100,
      "config": {
        "word_list_id": "slurs_global_v7",
        "match_mode": "exact_and_variants"
      }
    },
    {
      "rule_id": "hs_ml_threshold",
      "type": "ml_score",
      "classifier": "hate_speech_bert_v2",
      "action": "human_review",
      "threshold": 0.65,
      "priority": 50
    }
  ],
  "effective_date": "2026-04-01T00:00:00Z",
  "ab_test_config": {
    "enabled": true,
    "rollout_percentage": 10,
    "control_policy": "hate_speech_v2"
  }
}
```

### Hash Submission (Trust & Safety Tools)

```
POST /v1/hashes/submit
Content-Type: application/json

Request:
{
  "hash_type": "phash",              // phash | sha256 | photodna | video_fingerprint
  "hash_value": "f8e0c0808080c0e0",
  "content_category": "csam",       // csam | terrorism | copyright
  "source": "ncmec",                // ncmec | interpol | internal | partner
  "severity": "critical",
  "metadata": {
    "reported_date": "2026-01-15",
    "jurisdiction": "global"
  }
}
```

---

## Data Model

### Content Table

```sql
CREATE TABLE content (
  content_id        VARCHAR(36)   PRIMARY KEY,
  creator_id        VARCHAR(36)   NOT NULL,
  content_type      VARCHAR(20)   NOT NULL,        -- text | image | video | audio | live_stream
  publishing_target VARCHAR(20)   NOT NULL,
  text_body         TEXT,
  media_url         TEXT,
  media_hash_sha256 VARCHAR(64),
  geo_country       CHAR(2),
  audience_setting  VARCHAR(20)   NOT NULL,
  platform          VARCHAR(30),
  ip_address        INET,
  device_fingerprint VARCHAR(128),
  status            VARCHAR(30)   NOT NULL DEFAULT 'pending',
                                               -- pending | approved | rejected | under_review | appealing
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  published_at      TIMESTAMPTZ,
  removed_at        TIMESTAMPTZ
);

CREATE INDEX idx_content_creator ON content (creator_id, created_at);
CREATE INDEX idx_content_status ON content (status, created_at);
```

### Moderation Job Table

```sql
CREATE TABLE moderation_jobs (
  job_id            VARCHAR(36)   PRIMARY KEY,
  content_id        VARCHAR(36)   NOT NULL REFERENCES content(content_id),
  job_type          VARCHAR(20)   NOT NULL,        -- pre_publish | reactive | re_review
  status            VARCHAR(20)   NOT NULL DEFAULT 'queued',
                                               -- queued | processing | complete | failed
  priority          INT           NOT NULL DEFAULT 50,  -- 0 (lowest) to 100 (highest urgency)
  hash_match        BOOLEAN       NOT NULL DEFAULT FALSE,
  hash_match_detail JSONB,
  ml_scores         JSONB,                         -- {toxicity: 0.02, nsfw: 0.01, ...}
  ml_decision       VARCHAR(20),                   -- auto_approve | auto_reject | human_review
  final_decision    VARCHAR(20),                   -- approve | reject | label | age_gate | demonetize | reduce_distribution
  final_action_reason TEXT,
  reviewed_by       VARCHAR(36),                   -- NULL if automated
  review_type       VARCHAR(20)   DEFAULT 'automated', -- automated | human
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  completed_at      TIMESTAMPTZ,
  processing_time_ms INT
);

CREATE INDEX idx_mod_jobs_content ON moderation_jobs (content_id);
CREATE INDEX idx_mod_jobs_status_priority ON moderation_jobs (status, priority DESC, created_at);
```

### Human Review Queue Table

```sql
CREATE TABLE review_queue (
  queue_id          VARCHAR(36)   PRIMARY KEY,
  job_id            VARCHAR(36)   NOT NULL REFERENCES moderation_jobs(job_id),
  content_id        VARCHAR(36)   NOT NULL,
  priority_score    FLOAT         NOT NULL,        -- computed: severity x reach x urgency
  violation_category VARCHAR(50)  NOT NULL,
  assigned_reviewer VARCHAR(36),
  assignment_time   TIMESTAMPTZ,
  sla_deadline      TIMESTAMPTZ   NOT NULL,
  status            VARCHAR(20)   NOT NULL DEFAULT 'unassigned',
                                               -- unassigned | assigned | in_review | complete | escalated
  escalated_to      VARCHAR(36),
  region            CHAR(2),                       -- route to regional reviewers
  language          CHAR(5),                       -- route to language-capable reviewers
  sensitive_flag    BOOLEAN       NOT NULL DEFAULT FALSE, -- requires senior reviewer
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_review_queue_priority ON review_queue (status, priority_score DESC, created_at);
CREATE INDEX idx_review_queue_reviewer ON review_queue (assigned_reviewer, status);
CREATE INDEX idx_review_queue_sla ON review_queue (sla_deadline, status);
```

### Content Hash Table

```sql
CREATE TABLE content_hashes (
  hash_id           VARCHAR(36)   PRIMARY KEY,
  hash_type         VARCHAR(20)   NOT NULL,        -- phash | sha256 | photodna | video_fingerprint
  hash_value        VARCHAR(256)  NOT NULL,
  content_category  VARCHAR(30)   NOT NULL,        -- csam | terrorism | copyright
  severity          VARCHAR(20)   NOT NULL,        -- critical | high | medium | low
  source            VARCHAR(30)   NOT NULL,
  added_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),
  is_active         BOOLEAN       NOT NULL DEFAULT TRUE,
  match_count       BIGINT        NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX idx_content_hashes_type_val ON content_hashes (hash_type, hash_value);
```

### Reports Table

```sql
CREATE TABLE reports (
  report_id         VARCHAR(36)   PRIMARY KEY,
  reporter_id       VARCHAR(36)   NOT NULL,
  content_id        VARCHAR(36)   NOT NULL,
  creator_id        VARCHAR(36)   NOT NULL,
  report_category   VARCHAR(50)   NOT NULL,
  sub_category      VARCHAR(50),
  description       TEXT,
  evidence_data     JSONB,
  status            VARCHAR(20)   NOT NULL DEFAULT 'received',
                                               -- received | triaged | under_review | resolved | dismissed
  resolution        VARCHAR(30),               -- action_taken | no_violation | duplicate
  action_taken      VARCHAR(30),
  reporter_quality_score FLOAT,               -- tracks report accuracy over time
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  resolved_at       TIMESTAMPTZ
);

CREATE INDEX idx_reports_content ON reports (content_id, created_at);
CREATE INDEX idx_reports_reporter ON reports (reporter_id, created_at);
CREATE INDEX idx_reports_status ON reports (status, created_at);
```

### Appeals Table

```sql
CREATE TABLE appeals (
  appeal_id         VARCHAR(36)   PRIMARY KEY,
  appellant_id      VARCHAR(36)   NOT NULL,
  content_id        VARCHAR(36)   NOT NULL,
  original_job_id   VARCHAR(36)   NOT NULL REFERENCES moderation_jobs(job_id),
  original_action   VARCHAR(30)   NOT NULL,
  appeal_reason     VARCHAR(50)   NOT NULL,
  appeal_statement  TEXT,
  evidence_urls     TEXT[],
  tier              INT           NOT NULL DEFAULT 1,   -- 1 | 2 | 3 (policy committee)
  status            VARCHAR(20)   NOT NULL DEFAULT 'submitted',
                                               -- submitted | under_review | resolved | escalated
  outcome           VARCHAR(30),               -- upheld | overturned | modified | escalated
  reviewer_id       VARCHAR(36),
  resolution_notes  TEXT,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  resolved_at       TIMESTAMPTZ
);

CREATE INDEX idx_appeals_appellant ON appeals (appellant_id, created_at);
CREATE INDEX idx_appeals_content ON appeals (content_id);
CREATE INDEX idx_appeals_tier_status ON appeals (tier, status, created_at);
```

### Policy Table

```sql
CREATE TABLE policies (
  policy_id         VARCHAR(36)   PRIMARY KEY,
  policy_name       VARCHAR(100)  NOT NULL,
  version           VARCHAR(20)   NOT NULL,
  content_types     TEXT[]        NOT NULL,
  rules             JSONB         NOT NULL,
  status            VARCHAR(20)   NOT NULL DEFAULT 'draft',
                                               -- draft | testing | active | deprecated
  ab_test_config    JSONB,
  rollout_pct       INT           NOT NULL DEFAULT 0,
  effective_date    TIMESTAMPTZ,
  deprecated_at     TIMESTAMPTZ,
  created_by        VARCHAR(36)   NOT NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_policies_name_version ON policies (policy_name, version);
```

---

## High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
      max-width: 1204px;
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
    svg { display: block; width: 100%; min-width: 1204px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1204 1380" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="34-content-moderation-0-0-title 34-content-moderation-0-0-desc">
        <title id="34-content-moderation-0-0-title">High-Level Architecture</title>
        <desc id="34-content-moderation-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Mobile / Web Clients, Upload Service (pre-screen trigger), CDN / Storage (S3 / GCS), API Gateway / LB and 16 related components.</desc>
        <defs>
          <pattern id="34-content-moderation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="34-content-moderation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="34-content-moderation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="34-content-moderation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="34-content-moderation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#34-content-moderation-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 602,112 V 129 Q 602,132 599,132 H 599 Q 596,132 596,135 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 565,244 V 256 Q 565,264 557,264 H 514 Q 506,264 506,272 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 635,244 V 272 Q 635,280 643,280 H 720 Q 728,280 728,288 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 685,388 V 400 Q 685,408 677,408 H 218 Q 210,408 210,416 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 709,388 V 416 Q 709,424 701,424 H 432 Q 424,424 424,432 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 732,388 V 432 Q 732,440 724,440 H 632 Q 624,440 624,448 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 755,388 V 448 Q 755,456 763,456 H 816 Q 824,456 824,464 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 779,388 V 464 Q 779,472 787,472 H 818 a 6,6 0 0,1 12,0 H 1008 Q 1016,472 1016,480 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 214,580 V 592 Q 214,600 222,600 H 527 Q 535,600 535,608 V 708" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#34-content-moderation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 428,580 V 608 Q 428,616 436,616 H 529 a 6,6 0 0,1 12,0 H 563 Q 571,616 571,624 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 628,580 V 624 Q 628,632 620,632 H 616 Q 608,632 608,640 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 828,580 V 640 Q 828,648 820,648 H 653 Q 645,648 645,656 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1020,580 V 656 Q 1020,664 1012,664 H 689 Q 681,664 681,672 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 530,792 V 804 Q 530,812 522,812 H 230 Q 222,812 222,820 V 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 176,968 V 985 Q 176,992 169,992 H 169 Q 162,992 162,999 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 226,968 V 1000 Q 226,1008 234,1008 H 368 Q 376,1008 376,1016 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 276,968 V 1016 Q 276,1024 284,1024 H 370 a 6,6 0 0,1 12,0 H 582 Q 590,1024 590,1032 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 574,792 V 820 Q 574,828 566,828 H 482 Q 474,828 474,836 V 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 618,792 V 836 Q 618,844 626,844 H 728 Q 736,844 736,852 V 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 740,968 V 1032 Q 740,1040 748,1040 H 804 Q 812,1040 812,1048 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 662,792 V 852 Q 662,860 670,860 H 730 a 6,6 0 0,1 12,0 H 978 Q 986,860 986,868 V 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 990,968 V 1048 Q 990,1056 998,1056 H 1030 Q 1038,1056 1038,1064 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1042,1164 V 1180 Q 1042,1188 1034,1188 H 620 Q 612,1188 612,1196 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 214,580 V 592 Q 214,600 222,600 H 527 Q 535,600 535,608 V 708"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Mobile / Web Clients">
          <rect class="dd-mask" x="512" y="48" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="512" y="48" width="180" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="520" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="536" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="602" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile / Web Clients</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Upload Service (pre-screen trigger)">
          <rect class="dd-mask" x="488" y="176" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="176" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upload Service (pre-screen</text>
          <text class="dd-txt-ink" x="600" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">trigger)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CDN / Storage (S3 / GCS), API Gateway / LB">
          <rect class="dd-mask" x="400" y="324" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="400" y="324" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="408" y="330" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="426" y="339" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="506" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN / Storage (S3 / GCS)</text>
          <rect class="dd-mask" x="652" y="324" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="652" y="324" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="660" y="330" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="676" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="728" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway / LB</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Content Submit Service, Report Service, Hash Match Service">
          <rect class="dd-mask" x="112" y="516" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="112" y="516" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="120" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="134" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="210" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Submit Service</text>
          <rect class="dd-mask" x="348" y="516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="348" y="516" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="356" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="370" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="424" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Report Service</text>
          <rect class="dd-mask" x="540" y="516" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="516" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="624" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash Match Service</text>
          <rect class="dd-mask" x="748" y="516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="748" y="516" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="756" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="770" y="531" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="824" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Policy Engine</text>
          <rect class="dd-mask" x="940" y="516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="516" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="522" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="964" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1016" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Appeals Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Kafka Event Bus">
          <rect class="dd-mask" x="488" y="708" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="488" y="708" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="496" y="714" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="514" y="723" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="604" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Event Bus</text>
          <text class="dd-txt-muted" x="604" y="765" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: content.submitted,</text>
          <text class="dd-txt-muted" x="604" y="778" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">report.created, hash.matched, decisi…</text>
          <text class="dd-wm-accent" x="712" y="786" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: ML Pipeline Orchestrator, Hash Matching Service (Redis Bloom + Exact DB">
          <rect class="dd-mask" x="116" y="904" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="116" y="904" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="124" y="910" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="138" y="919" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="222" y="947" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ML Pipeline Orchestrator</text>
          <rect class="dd-mask" x="368" y="904" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="904" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="910" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="919" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="474" y="942" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash Matching Service</text>
          <text class="dd-txt-ink" x="474" y="957" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Redis Bloom + Exact DB)</text>
          <rect class="dd-mask" x="620" y="904" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="904" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="910" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="919" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="732" y="947" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Human Review Queue Service</text>
          <rect class="dd-mask" x="884" y="904" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="884" y="904" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="892" y="910" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="908" y="919" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="986" y="947" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Action Executor Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Text Classifier (BERT), Image Classifier (ResNet/CLIP), Video/Audio Cla">
          <rect class="dd-mask" x="64" y="1100" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="1100" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="1106" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="1115" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="162" y="1143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Text Classifier (BERT)</text>
          <rect class="dd-mask" x="300" y="1100" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="300" y="1100" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="308" y="1106" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="324" y="1115" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="376" y="1138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Image Classifier</text>
          <text class="dd-txt-ink" x="376" y="1153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(ResNet/CLIP)</text>
          <rect class="dd-mask" x="492" y="1100" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="1100" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="1106" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="1115" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="590" y="1143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Video/Audio Classifier</text>
          <rect class="dd-mask" x="728" y="1100" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="1100" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="736" y="1106" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="750" y="1115" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="812" y="1143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reviewer Dashboard</text>
          <rect class="dd-mask" x="936" y="1100" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="936" y="1100" width="204" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="944" y="1106" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="958" y="1115" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1038" y="1143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content DB (PostgreSQL)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Audit Log (ClickHouse)">
          <rect class="dd-mask" x="504" y="1232" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="1232" width="196" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="512" y="1238" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="528" y="1247" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="602" y="1275" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audit Log (ClickHouse)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1328" x2="1164" y2="1328" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1344" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1356" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1364" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1356" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1364" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1356" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1364" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="375" y="1356" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="395" y="1364" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="505" y="1356" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1364" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## Deep Dive: Content Moderation Pipeline

The moderation pipeline is the core of the system. Every piece of content flows through multiple stages before being published or rejected.

```html preview title="Deep Dive: Content Moderation Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deep Dive: Content Moderation Pipeline</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Deep Dive: Content Moderation Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1072" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="34-content-moderation-1-1-title 34-content-moderation-1-1-desc">
        <title id="34-content-moderation-1-1-title">Deep Dive: Content Moderation Pipeline</title>
        <desc id="34-content-moderation-1-1-desc">Architecture diagram for Deep Dive: Content Moderation Pipeline illustrating relationships across Content Submitted, Hash-Based Matching, AUTO-REJECT (CSAM/terrorism) + Law enforcement reporting, Policy Rule Pre-filter a</desc>
        <defs>
          <pattern id="34-content-moderation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="34-content-moderation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="34-content-moderation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="34-content-moderation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="34-content-moderation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#34-content-moderation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 124 H 484 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 453,232 V 244 Q 453,252 445,252 H 370 Q 362,252 362,260 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 507,232 V 260 Q 507,268 515,268 H 586 Q 594,268 594,276 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 563,384 V 400 Q 563,408 555,408 H 376 Q 368,408 368,416 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 625,384 V 416 Q 625,424 617,424 H 576 Q 568,424 568,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 572,540 V 552 Q 572,560 564,560 H 482 Q 474,560 474,568 V 604" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#34-content-moderation-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 422,668 V 680 Q 422,688 414,688 H 337 Q 329,688 329,696 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 470,668 V 696 Q 470,704 462,704 H 395 Q 387,704 387,712 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 518,668 V 712 Q 518,720 526,720 H 590 Q 598,720 598,728 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 358,836 V 848 Q 358,856 366,856 H 439 Q 447,856 447,864 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 590,836 V 864 Q 590,872 582,872 H 529 Q 521,872 521,880 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 572,540 V 552 Q 572,560 564,560 H 482 Q 474,560 474,568 V 604"/>
        <rect class="dd-mask" x="372" y="259" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="408" y="268" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MATCH FOUND</text>
        <rect class="dd-mask" x="522" y="249" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="258" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO MATCH</text>
        <rect class="dd-mask" x="416" y="415" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="466" y="424" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BLOCKLIST KEYWO…</text>
        <rect class="dd-mask" x="578" y="405" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="596" y="414" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS</text>
        <rect class="dd-mask" x="326" y="695" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="376" y="704" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SAFE SCORE &gt; 0.…</text>
        <rect class="dd-mask" x="378" y="711" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="428" y="720" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VIOLATION SCORE…</text>
        <rect class="dd-mask" x="508" y="701" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="558" y="710" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRAY ZONE (0.05…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Content Submitted">
          <rect class="dd-mask" x="400" y="48" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="48" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Submitted</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Hash-Based Matching">
          <rect class="dd-mask" x="392" y="168" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="168" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="420" y="183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash-Based Matching</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: AUTO-REJECT (CSAM/terrorism), Policy Rule Pre-filter">
          <rect class="dd-mask" x="268" y="312" width="188" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="312" width="188" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="362" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AUTO-REJECT</text>
          <text class="dd-txt-ink" x="362" y="354" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(CSAM/terrorism)</text>
          <text class="dd-txt-muted" x="362" y="372" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Law enforcement reporting</text>
          <rect class="dd-mask" x="496" y="320" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="496" y="320" width="196" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="504" y="326" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="524" y="335" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="594" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Policy Rule Pre-filter</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: AUTO-REJECT, ML Classification">
          <rect class="dd-mask" x="300" y="476" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="476" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="368" y="508" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AUTO-REJECT</text>
          <rect class="dd-mask" x="476" y="468" width="184" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="468" width="184" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="494" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ML Classification</text>
          <text class="dd-txt-muted" x="568" y="512" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Text, Image, Video, Audio</text>
          <text class="dd-txt-muted" x="568" y="525" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Classifiers)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Confidence Tier Routing">
          <rect class="dd-mask" x="376" y="604" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="604" width="204" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="610" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="619" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="647" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Confidence Tier Routing</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Action Executor, Human Review Queue">
          <rect class="dd-mask" x="264" y="764" width="188" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="764" width="188" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="358" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Action Executor</text>
          <text class="dd-txt-muted" x="358" y="808" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Approve / Reject / Label /</text>
          <text class="dd-txt-muted" x="358" y="821" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Age-gate)</text>
          <rect class="dd-mask" x="492" y="764" width="204" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="764" width="204" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="594" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Human Review Queue</text>
          <text class="dd-txt-muted" x="594" y="808" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Priority Scoring, Assignment,</text>
          <text class="dd-txt-muted" x="594" y="821" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Decision)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Outcome">
          <rect class="dd-mask" x="364" y="916" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="364" y="916" width="232" height="72" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="480" y="942" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Outcome</text>
          <text class="dd-txt-muted" x="480" y="960" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Notify creator, Update status, Emit</text>
          <text class="dd-txt-muted" x="480" y="973" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">audit event</text>
        </g>
        <line class="dd-rule" x1="40" y1="1020" x2="920" y2="1020" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1036" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1048" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="285" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="405" y="1048" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="425" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### Pipeline Stage Details

**Stage 1: Ingestion and Pre-screening**

- Content is written to raw object storage (S3/GCS) before any processing
- A unique `content_id` is assigned immediately
- Upload service publishes `content.submitted` event to Kafka
- Content is held in "pending" state — not yet visible to other users

**Stage 2: Hash Matching (< 100ms)**

- Parallel lookup against:
  - SHA-256 exact match (known bad files)
  - pHash (perceptual hash for near-duplicate images)
  - PhotoDNA (Microsoft CSAM database)
  - Video fingerprints (TMKL / Video DNA)
- Hash match on CSAM triggers automatic rejection + NCMEC reporting
- Hash match on terrorism triggers rejection + referral to GIFCT database

**Stage 3: ML Classification (< 500ms per classifier)**

- Classifiers run in parallel for applicable content types
- Each classifier returns a confidence score [0.0 - 1.0] per violation category
- Results aggregated into a composite safety score

**Stage 4: Policy Engine Evaluation**

- Policy rules applied on top of ML scores
- Rules can override ML (e.g., regional legal requirements)
- Result: auto-approve, auto-reject, or route to human review

**Stage 5: Action Execution**

- Actions applied atomically: status update + notification + distribution change
- All actions recorded in immutable audit log

---

## Deep Dive: Content Types and Challenges

Different content types require fundamentally different moderation approaches:

### Text Content (300M/day — 60%)

```
Challenges:
- Context dependency (sarcasm, satire, coded language)
- Multi-language support (100+ languages)
- Dog whistles and evolving slang
- Coordinated campaigns with innocent-looking individual posts

Approaches:
- Toxicity scoring (Perspective API / fine-tuned BERT)
- Named entity recognition (targeted harassment detection)
- Semantic similarity (evading keyword filters with synonyms)
- Cross-post correlation (same text from many accounts = spam)
- LLM for nuanced context analysis (GPT-4 / Claude for gray zone)
```

### Image Content (150M/day — 30%)

```
Challenges:
- NSFW spectrum (art vs. pornography vs. CSAM)
- Context without text (image meaning depends on caption/thread)
- Adversarial perturbations (slightly altered images to evade hash)
- Memes and screenshots (text in images bypasses text filters)

Approaches:
- ResNet/EfficientNet for NSFW classification
- CLIP for semantic image understanding (image + text joint)
- OCR on images to extract and classify embedded text
- pHash for near-duplicate detection
- PhotoDNA for CSAM matching (required by law in many jurisdictions)
- Object detection for weapons, symbols (e.g., Nazi imagery)
```

### Video Content (40M/day — 8%)

```
Challenges:
- Cannot process every frame at scale
- Audio track may contain violations independent of video
- Thumbnails may be clean but content is harmful
- Temporal context (content meaning changes over time in video)

Approaches:
- Frame sampling at 1 FPS for initial screening
- Key-frame extraction (scene change detection)
- Audio track extraction + speech-to-text + text classification
- Video fingerprinting (TMKL) for known bad video matching
- Thumbnail classifier (separate, always runs)
- Full frame-by-frame analysis only for high-suspicion items
```

### Audio Content (10M/day — 2%)

```
Challenges:
- Hate speech in songs/podcasts
- Voice-based harassment in audio messages
- Misuse of AI-generated voices

Approaches:
- Whisper / speech-to-text transcription
- Transcript fed to text classifier
- Speaker diarization for multi-speaker audio
- Audio fingerprinting for known illegal content
```

### Live Streams (Real-time)

```
Challenges:
- Cannot pre-screen (content is real-time)
- Delay buffer is only intervention point
- Cannot afford high false positives (live audience disruption)
- Evolving violations mid-stream

Approaches:
- 30-60 second delay buffer allows reactive moderation
- Continuous frame sampling during stream
- Real-time audio transcription
- Automated kill switch for CSAM or violence scoring above threshold
- Human reviewer on high-risk streams (pre-flagged accounts)
- Viewer report button with instant escalation path
```

---

## Deep Dive: ML Classification Models

### Text Toxicity Model

```
Architecture: Fine-tuned BERT / RoBERTa (multilingual mBERT for non-English)
Output: Scores for [toxicity, hate_speech, threats, harassment, sexual_explicit, spam]

Training Data:
  - CivilComments dataset
  - Internal labeled data from human reviewers
  - Synthetic data augmentation for low-resource languages

Serving:
  - ONNX Runtime for optimized CPU inference
  - GPU inference for batch processing
  - Latency target: < 50ms for 512-token text

Perspective API Integration:
  - Google's Perspective API as a fallback / ensemble member
  - Useful for bootstrapping when internal data is insufficient
  - API call: POST https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze
  - Returns: {toxicity: 0.85, severeToxicity: 0.6, identityAttack: 0.9, ...}
```

### Image NSFW Model

```
Architecture:
  Stage 1 - ResNet-50 / EfficientNet-B4 (fast binary NSFW classifier)
  Stage 2 - CLIP (OpenAI) for semantic image-text understanding
  Stage 3 - Custom fine-tuned model for policy-specific categories

Output Classes:
  - safe, suggestive, partially_nude, explicit_adult, graphic_violence,
    hate_symbols, weapons, self_harm, spam_graphic

CLIP Usage:
  - Embed image into CLIP space
  - Compute similarity to category text embeddings:
    e.g., sim(image, "explicit sexual content") → score
  - Particularly effective for novel content types not in training set

Training:
  - Backbone: ImageNet pretrained + domain fine-tuning
  - Internal human-labeled data (100M+ labeled images)
  - Hard negative mining (adversarial examples)
  - Regular retraining as policy evolves
```

### Video Classification Pipeline

```
+---------------+    +------------------+    +------------------+
| Video Upload  +--->+ Thumbnail Extract+--->+ Image Classifier |
+-------+-------+    +------------------+    +--------+---------+
        |                                             |
        v                                             v
+-------+-------+    +------------------+    +--------+---------+
| Frame Sampler +--->+ Image Classifier +--->+ Score Aggregator |
| (1 FPS)       |    | (per frame)      |    |                  |
+-------+-------+    +------------------+    +--------+---------+
        |                                             |
        v                                             v
+-------+-------+    +------------------+    +--------+---------+
| Audio Extract +--->+ Whisper STT      +--->+ Text Classifier  |
+-------+-------+    +------------------+    +--------+---------+
        |                                             |
        v                                             v
+-------+-------+                           +--------+---------+
| Video Hash    |                           | Final Video      |
| Fingerprint   |                           | Decision         |
+---------------+                           +------------------+

Score Aggregation:
  final_score = max(
    max(frame_scores),          # worst frame wins
    transcript_toxicity_score,
    thumbnail_score
  )

  If any frame > 0.99 CSAM → immediate auto-reject + hash store
```

---

## Deep Dive: Confidence Tiers and Decision Logic

The confidence tier system translates ML scores into moderation decisions, balancing automation speed against accuracy.

```
                     ML Score → Violation Probability

0.00    0.05                    0.65    0.95    0.99    1.00
 |-------|------------------------|-------|-------|--------|
 |                                                        |
 AUTO-APPROVE zone      HUMAN REVIEW zone      AUTO-REJECT
 (Score < 0.05)         (0.05 - 0.95)          (Score > 0.99)

                                         CRITICAL VIOLATIONS
                                         (CSAM, terrorism):
                                         Threshold > 0.90
```

### Tier Definitions

| Tier                   | Condition                      | Action                          | Rationale                         |
| ---------------------- | ------------------------------ | ------------------------------- | --------------------------------- |
| Auto-Approve           | Safe confidence > 0.95         | Publish immediately             | 95% of content; low risk of error |
| Auto-Reject (standard) | Violation score > 0.99         | Remove + notify creator         | Very high precision required      |
| Auto-Reject (critical) | CSAM/terrorism score > 0.90    | Remove + law enforcement + hash | Safety over false positives       |
| Human Review           | Gray zone 0.05–0.95            | Queue for human                 | Uncertain; human judgment needed  |
| Expedited Human        | Gray zone + high reach content | Priority queue (1hr SLA)        | Viral content needs faster review |

### Priority Scoring Formula for Human Review

```
priority_score = severity_weight × reach_score × urgency_factor

Where:
  severity_weight:
    CSAM          = 10.0
    Violence      =  8.0
    Hate Speech   =  7.0
    Harassment    =  6.0
    Misinformation=  5.0
    NSFW Adult    =  4.0
    Spam          =  2.0

  reach_score = log10(1 + follower_count × virality_rate)
    # Viral content with 1M followers → score ~7.0
    # New account with 10 followers → score ~1.0

  urgency_factor:
    Live content                   = 5.0
    Breaking news context          = 3.0
    Time since report (decay):     = 1.0 / (1 + hours_since_report / 6)

final_priority = min(100, priority_score × 0.3)
# 100 = highest urgency, 0 = lowest urgency (sorted DESC in review_queue)
```

### Auto-Reject Precision Requirements

To maintain < 1% false positive rate on auto-reject:

```
At 500M posts/day:
  ~5% violating content estimate = 25M violations/day
  Auto-reject catches 80% of clear violations = 20M auto-rejects
  1% false positive = 0.01 × 480M legitimate content = 4.8M incorrect removals/day

This is too high. The 1% FPR applies to the human review tier.
For auto-reject, we target:
  - Precision > 99.9% (< 0.1% FPR at auto-reject threshold)
  - At 20M auto-rejects: 0.001 × 20M = 20K incorrect auto-rejects
  - These users can appeal; appeals team reviews urgently
```

---

## Deep Dive: Hash-Based Matching

Hash matching is the fastest and most reliable method for detecting known illegal content.

### Hash Types

```
+------------------+--------+-------------------+--------------------+
| Hash Type        | Speed  | Use Case          | Collision Handling |
+------------------+--------+-------------------+--------------------+
| SHA-256          | < 1ms  | Exact file match  | None needed        |
| pHash            | ~5ms   | Near-duplicate    | Hamming distance   |
| PhotoDNA         | ~20ms  | CSAM (Microsoft)  | Proprietary        |
| Video TMKL       | ~50ms  | Video fingerprint | Similarity score   |
+------------------+--------+-------------------+--------------------+
```

### pHash Near-Duplicate Detection

```
Image → Resize to 32x32 → DCT transform → Take top-left 8x8 = 64 bits

Two images are "near duplicates" if Hamming distance < 10 bits (out of 64)
This tolerates: compression artifacts, minor crops, brightness changes

pHash Lookup Architecture:
  - Store all 64-bit pHashes in PostgreSQL with GiST index
  - Use BK-tree (Burkhard-Keller tree) for radius search
  - Query: find all hashes within Hamming distance 8 of query hash
  - Time: O(log n) with BK-tree, ~5ms for 1B hash database
```

### Bloom Filter for Fast Negative Screening

```
Before expensive hash lookup, use Redis Bloom Filter:

  Redis BLOOM module:
    BF.ADD  bad_hashes sha256:d4e8f2a1...
    BF.EXISTS bad_hashes sha256:<query_hash>

  Bloom filter: 1B items, 0.01% false positive rate
    Memory = -n × ln(p) / (ln 2)^2 = 1B × 9.6 / 0.48 = ~2.4 GB
    False positive: Triggers exact DB lookup (cheap, rare)
    False negative: Impossible by design

  If Bloom filter says "not present" → 100% definitely not in DB → skip
  If Bloom filter says "present" → 99.99% in DB → do exact lookup
```

### Hash Matching Flow

```
+----------+                                    +--------------------+
| Content  |                                    | NCMEC / GIFCT Feed |
| Submitted+---+                                +---------+----------+
+----------+   |                                          | (sync)
               |                                          v
               v                                +---------+----------+
         +-----+-----+                          | Hash Registry DB   |
         | Redis     |                          | (PostgreSQL +      |
         | Bloom     |                          |  BK-tree index)    |
         | Filter    |                          +---------+----------+
         +--+-----+--+                                    |
            |     |                                       |
   Not in   |     | In Bloom (possible match)             |
   Bloom    |     +-------------------+                   |
            |                         v                   |
            |                   +-----+-----+             |
            |                   | Exact     |<------------+
            |                   | Hash DB   |  Match!     +-------------------+
            |                   | Lookup    +------------>| Auto-Reject +     |
            |                   +-----+-----+             | Law Enforcement   |
            |                         |                   | Report (CSAM)     |
            |        False positive   |                   +-------------------+
            |        (No Match)       |
            +------------+------------+
                         |
                         v
               Proceed to ML pipeline
```

---

## Deep Dive: Human Review Queue

Human reviewers are the last line of defense for nuanced violations and the appeals backstop.

### Reviewer Dashboard Layout

```
+--------------------------------------------------------------------+
|  REVIEWER DASHBOARD - Jane Smith | Queue: Hate Speech | EN/ZH     |
+--------------------------------------------------------------------+
|  Queue Status: 847 items | SLA Critical: 12 | Assigned to me: 3   |
+--------------------------------------------------------------------+
|                                                                    |
|  CURRENT ITEM (Priority: 94/100 | Urgency: HIGH)                  |
|  Content ID: cnt_abc123 | Type: Image + Text | Reports: 7         |
|                                                                    |
|  +----------------------------------+  +--------------------------+|
|  | [IMAGE THUMBNAIL - BLURRED]      |  | ML Scores:               ||
|  |                                  |  |  Hate Speech:   0.82     ||
|  | Caption: "These [slur]s should   |  |  Toxicity:      0.79     ||
|  | [violent phrase]..."             |  |  Violence:      0.45     ||
|  |                                  |  |  Safe Score:    0.09     ||
|  +----------------------------------+  |                          ||
|                                        | Policy: hate_speech_v3   ||
|  Context:                              | Rule triggered: hs_ml    ||
|  - Account age: 3 days                 +--------------------------+|
|  - Follower count: 12,400                                          |
|  - Prior violations: 2                                             |
|  - Reach: 850 engagements in 2h                                    |
|                                                                    |
|  Similar reviewed items: [link1] [link2] [link3]                   |
|                                                                    |
|  [ REMOVE ]  [ LABEL + WARNING ]  [ REDUCE DIST ]  [ APPROVE ]    |
|  [ ESCALATE TO SENIOR ]  [ REQUEST CONTEXT ]  [ FLAG POLICY GAP ] |
|                                                                    |
|  Decision notes: ____________________________________________      |
|  Time on item: 00:01:23    Accuracy streak: 47/50 correct          |
+--------------------------------------------------------------------+
```

### Reviewer Assignment Strategy

```
Assignment Logic:
  1. Language routing: Match reviewer's certified languages to content language
  2. Expertise routing: Match reviewer's trained categories to violation type
  3. Sensitivity routing: Escalate to senior reviewer if content is:
     - Potential CSAM (always senior)
     - High-profile account (>1M followers)
     - Politically sensitive (election content, government criticism)
     - Prior appeal history on similar content
  4. Load balancing: Distribute across available reviewers (token bucket)
  5. Fatigue management: Max 2h continuous severe content, then rotation

Reviewer Tiers:
  Tier 1 (General): Handle spam, minor NSFW, duplicate reports (~70% of queue)
  Tier 2 (Specialist): Handle hate speech, harassment, borderline violence (~25%)
  Tier 3 (Senior): Handle escalations, CSAM adjacent, political speech (~4%)
  Tier 4 (Policy): Handle edge cases, policy interpretation, precedent-setting (~1%)
```

### Quality Audit System

```
Quality Control Flow:

10% of all decisions are randomly sampled for quality audit.
100% of appeals that are overturned feed back to reviewer scoring.

Reviewer Quality Score = (
  (correct_decisions / total_audited_decisions) × 0.6 +
  (appeals_upheld_rate ≤ 5% ? 1.0 : 0.5) × 0.3 +
  (consistency_with_peers) × 0.1
)

Actions based on quality score:
  Score > 0.90: Trusted reviewer (eligible for senior tier)
  Score 0.80-0.90: Standard reviewer
  Score 0.70-0.80: Additional training required
  Score < 0.70: Review assignment suspended + remediation program

Inter-Annotator Agreement (IAA):
  Controversial items sent to 3 independent reviewers
  Majority decision used; ties escalated to senior
  IAA tracked as calibration metric
```

---

## Deep Dive: Policy Engine

The policy engine translates community guidelines (human-readable) into executable rules applied at scale.

### Policy Rule Types

```
Rule Hierarchy (evaluated top to bottom, first match wins):

Priority 1: MANDATORY LEGAL RULES (override everything)
  - CSAM: auto-reject, report to NCMEC
  - Terrorism (GIFCT): auto-reject
  - Court-ordered removals: auto-reject
  - Geo-blocking (e.g., content illegal in Germany): region-specific reject

Priority 2: HASH-BASED RULES
  - Exact hash match to blocklist: auto-reject
  - Near-duplicate match > 0.95 similarity: auto-reject

Priority 3: KEYWORD/PATTERN RULES
  - Exact slur list match: auto-reject (hate speech)
  - Spam pattern (repeated URLs, link farms): auto-reject
  - Phone/email PII pattern: auto-label + contact info removal

Priority 4: ML THRESHOLD RULES
  - NSFW score > 0.99: auto-reject
  - NSFW score > 0.70: age-gate (18+ audiences only)
  - Toxicity score > 0.85: human review (expedited)
  - Misinformation cluster match: reduce distribution + label

Priority 5: CONTEXTUAL RULES
  - High-reach account + borderline content: escalated human review
  - New account (< 7 days) + suspicious pattern: additional scrutiny
  - Repeat offender: lower threshold for action (strike system)
```

### Policy Versioning

```
+-------------------+        +-------------------+
| Policy v2.1       |        | Policy v3.0       |
| (current active)  |        | (A/B test: 10%)   |
+-------------------+        +-------------------+
         |                            |
         +-------------+--------------+
                       |
                       v
               +-------+-------+
               | Policy Router |
               |  90% → v2.1   |
               |  10% → v3.0   |
               +-------+-------+
                       |
                       v
               +-------+-------+
               | Policy Eval   |
               | Engine        |
               +---------------+

A/B Test Tracking:
  - Track outcomes: FPR, FNR, appeal rate, user reports
  - Statistical significance: χ² test, p < 0.05 before rollout
  - Rollout stages: 1% → 10% → 50% → 100%
  - Automatic rollback if FPR increases > 0.5%
```

### Policy Engine Implementation

```
// Pseudocode: Policy evaluation
function evaluatePolicy(content, mlScores, policyVersion) {
  const rules = loadPolicy(policyVersion)

  for (const rule of rules.sortByPriority()) {
    const matches = rule.evaluate({
      content,
      mlScores,
      creatorProfile: content.creator,
      geoContext: content.geo_country
    })

    if (matches) {
      return {
        decision: rule.action,          // auto_approve | auto_reject | human_review
        reason: rule.rule_id,
        confidence: matches.confidence,
        policy_version: policyVersion,
        applicable_policy: rule.policy_name
      }
    }
  }

  // Default: human review if no rule matches with confidence
  return { decision: 'human_review', reason: 'no_confident_match' }
}
```

---

## Deep Dive: User Reporting System

User reports are a critical signal for reactive moderation and for improving proactive models.

### Report Processing Pipeline

```
User Files Report
      |
      v
+-----+--------+
| Dedup Check  |  Same user reporting same content twice → deduplicate
| Rate Limit   |  Max 50 reports/day per user (prevent spam reporting)
+-----+--------+
      |
      v
+-----+-----------+
| Reporter Quality |
| Score Check      |
|                  |
| High quality >0.8 → fast-track to human review
| New reporter 0.5  → standard queue
| Low quality <0.3  → deprioritize + shadow queue
+-----+-----------+
      |
      v
+-----+----------+
| Report Cluster |
| Aggregation    |  N reports on same content → escalate priority
+-----+----------+
      |
      v
+-----+----------+
| Report Triage  |
|                |
| CSAM → immediate → legal team
| Violence/threat → urgent queue (1hr SLA)
| Harassment → standard queue (24hr)
| Spam → automated processing
+-----+----------+
```

### Report Quality Scoring

```
Reporter quality score tracks the accuracy of a user's historical reports:

quality_score = (
  confirmed_violations / total_reports_resolved × 0.7 +
  appeal_reversal_rate_on_my_reports × -0.3 +  // Reports where action was overturned
  base_score (0.5 for new users)
)

High-quality reporters:
  - Trusted testers (platform partners)
  - NGO partners (NCMEC, IWF, Moonshot CVE)
  - Prior track record > 0.85 accuracy
  → Their reports trigger immediate expedited review

Low-quality reporters:
  - Harassment reporters (filing reports against political opponents)
  - Serial reporters with < 20% accuracy
  → Reports queued but deprioritized
  → User warned about misuse of reporting system
```

### Serial Reporter Detection

```
Patterns that indicate abuse of reporting system:
  1. Targeting: 80% of reports against accounts user interacted negatively with
  2. Velocity: > 200 reports/day (coordinated reporting brigade)
  3. Category abuse: Only uses vague categories like "other" to bypass scrutiny
  4. False positive pattern: < 10% of reports result in action

Responses:
  - Rate limit reporting capability
  - Shadow-queue (reports accepted but deprioritized)
  - Account warning
  - Suspend reporting capability (last resort)
```

---

## Deep Dive: Appeals Workflow

Appeals allow users to contest moderation decisions and are critical for maintaining trust.

### Three-Tier Appeals Structure

```
+-------------------------------------------------------------------+
|                    APPEALS WORKFLOW                               |
+-------------------------------------------------------------------+
|                                                                   |
|  TIER 1: AUTOMATED REVIEW (< 24 hours)                           |
|  +------------------------------------------------------------+   |
|  | ML re-evaluation with updated models                      |   |
|  | Check if policy changed since original decision           |   |
|  | Simple cases: spam, minor NSFW → automated overturn/uphold|   |
|  | ~60% of appeals resolved at Tier 1                        |   |
|  +-----------+------------------------------------------------+   |
|              |                                                    |
|              | Unresolved or complex                              |
|              v                                                    |
|  TIER 2: HUMAN SECONDARY REVIEW (< 72 hours)                     |
|  +------------------------------------------------------------+   |
|  | Senior reviewer (not the original reviewer)               |   |
|  | Full context review: creator history, thread context      |   |
|  | Can: uphold, overturn, modify (add label instead of remove)|  |
|  | Required to document reasoning in structured format       |   |
|  | ~30% of appeals resolved at Tier 2                        |   |
|  +-----------+------------------------------------------------+   |
|              |                                                    |
|              | Further disputed                                   |
|              v                                                    |
|  TIER 3: POLICY COMMITTEE (< 14 days)                            |
|  +------------------------------------------------------------+   |
|  | Panel: Legal, Policy, Trust & Safety leads                |   |
|  | Precedent-setting cases → published as policy guidance    |   |
|  | External oversight board referral (for major platforms)   |   |
|  | Decision is final (unless legal challenge)                |   |
|  | ~10% of appeals reach Tier 3                              |   |
|  +------------------------------------------------------------+   |
|                                                                   |
+-------------------------------------------------------------------+

Appeal Outcomes:
  UPHELD: Original action stands, creator notified with explanation
  OVERTURNED: Content reinstated, action reversed, quality signal sent to reviewer
  MODIFIED: Action changed (e.g., remove → label with warning)
  ESCALATED: Move to higher tier
```

### Appeals Data Flow

```
Appeal Filed
    |
    v
Eligibility Check:
  - Within 30-day appeal window?
  - Not previously appealed (max 2 appeals per decision)?
  - Account not terminated (terminated accounts: limited appeal path)?
    |
    v
Tier 1: Re-run ML + policy check
    |
    +----> Auto-overturn: Policy change or ML score now safe
    |      Auto-uphold: ML still high + strong policy match
    |
    v (ambiguous)
Tier 2: Assign to senior reviewer
         (never original reviewer — conflict of interest)
    |
    +----> Upheld / Overturned / Modified
    |
    v (further disputed)
Tier 3: Policy committee review
    |
    +----> Final decision + publish as case study (anonymized)
```

---

## Deep Dive: Real-Time Live Stream Moderation

Live streams cannot be pre-screened — violations happen in real time and require a different architecture.

### Delay Buffer Architecture

```
Streamer → RTMP Ingest → +---30-60 second delay buffer---+
                          |                               |
                          |  Frame Sampler (1 FPS) -----> ML Pipeline
                          |  Audio Extractor ---------> Whisper STT
                          |  Viewer Reports ---------> Escalation
                          |                               |
                          +-------------------------------+
                                          |
                              Decision: SAFE or VIOLATION
                                    /         \
                              SAFE             VIOLATION
                                |                   |
                         Release to           Kill Switch:
                         viewers              - Cut stream
                         (30-60s delay)       - Notify streamer
                                              - Log incident
```

### Live Stream Moderation Components

```
Real-time ML on live frames:
  - Frame sample every 1 second
  - Image classifier: NSFW, violence (< 200ms per frame on GPU)
  - Audio: Rolling 10-second window → Whisper STT → text classifier
  - Score rolling average over 30s window to avoid single-frame false positives

Kill Switch Triggers (automatic):
  - CSAM score > 0.90 on any frame → immediate termination
  - Violence score > 0.95 (sustained 5+ frames) → immediate termination
  - Viewer report rate > 50/minute on single stream → alert human reviewer

Human Monitor Assignment:
  - Streams from accounts with prior violations → assigned human monitor
  - Large events (>100K concurrent viewers) → assigned human monitor
  - Flagged by keyword in stream title → elevated monitoring

Delay Buffer Design:
  - Target: 30s for music/gaming streams (user experience vs. safety tradeoff)
  - Target: 60s for news/political content (higher scrutiny)
  - Implementation: HLS segmented streaming; hold segments before CDN push
  - CDN push only after moderation clearance
```

---

## Deep Dive: Abuse Pattern Detection

Sophisticated adversaries use coordinated tactics to evade individual-content moderation.

### Coordinated Inauthentic Behavior (CIB)

```
Detection Signals:
  Temporal clustering:
    - N accounts posting similar content within short window
    - Unusual posting frequency (bots post 24/7, humans don't)

  Behavioral correlation:
    - Accounts created at similar times
    - Similar device fingerprints / IP subnets
    - All accounts following the same seed accounts
    - Coordinated amplification: same content liked/shared by cluster

  Content similarity:
    - Near-duplicate text with minor variations (typos to avoid dedup)
    - Same image across many accounts (watermark removed)
    - Shared media hashes across disconnected accounts

Graph-based Detection:
  - Build interaction graph: nodes = accounts, edges = interactions
  - Detect dense subgraphs (cliques of coordinated accounts)
  - GNN (Graph Neural Network) for community detection at scale
  - Louvain algorithm for clustering in daily batch jobs
```

### Spam Network Detection

```
+------------------+      +------------------+      +------------------+
| Account Behavior |      | Content Patterns |      | Network Graph    |
| Analysis         |      | Analysis         |      | Analysis         |
|                  |      |                  |      |                  |
| - Post velocity  |      | - URL patterns   |      | - Follower graph |
| - Login patterns |      | - Text templates |      | - Interaction    |
| - Device changes |      | - Image reuse    |      |   clustering     |
+--------+---------+      +--------+---------+      +--------+---------+
         |                         |                         |
         +-------------+-----------+-----------+-------------+
                       |
                       v
               +-------+-------+
               | Ensemble      |
               | Spam Scorer   |
               +-------+-------+
                       |
                       v
          Spam Score > threshold → Account suspension
          Spam Score moderate    → Content suppression
          Spam Score low         → Watchlist + monitoring
```

### Ban Evasion Detection

```
When an account is banned, detect return via:

  Device fingerprinting:
    - Canvas fingerprint, WebGL fingerprint, audio context fingerprint
    - Browser extension signatures
    - Stored in encrypted device ID

  IP correlation:
    - IP address / /24 subnet flagged on ban
    - New accounts from same IP subnet → elevated scrutiny

  Behavioral fingerprinting:
    - Typing patterns, scroll behavior, mouse movement (bot vs. human)
    - Graph distance to banned account's social graph
    - Reuse of unique phrases, emoji patterns, writing style

  Velocity checks:
    - New account posting immediately without "new user" exploration behavior
    - Immediately following same accounts as banned account

Action on suspected evasion:
  - Shadow ban (content visible only to poster)
  - Require phone verification
  - Challenge with CAPTCHA
  - Manual review before any content is published
```

---

## Deep Dive: LLM-Powered Moderation

Large language models enable nuanced, context-aware moderation decisions that rule-based systems cannot make.

### LLM Use Cases in Moderation

```
1. GRAY ZONE CLASSIFICATION
   When ML confidence is in 0.4-0.8 range for hate speech:

   Prompt:
   """
   You are a content moderation expert. Review the following content
   and determine if it violates our hate speech policy.

   Policy: Content that attacks people based on race, ethnicity,
   national origin, religion, gender, sexual orientation, or disability.

   Context: The content was posted in a thread discussing immigration policy.
   Creator has 50K followers. 3 users reported it for hate speech.

   Content: "[content text]"

   Examples of violations: [few-shot examples]
   Examples of non-violations: [few-shot examples]

   Respond with:
   - decision: violates | does_not_violate | ambiguous
   - confidence: 0.0-1.0
   - reasoning: [2-3 sentences]
   - suggested_action: remove | label | human_review | approve
   """

2. POLICY INTERPRETATION FOR NOVEL CONTENT
   - New memes, cultural references not in training data
   - Cross-cultural context (gesture meaning varies by country)
   - Satire vs. genuine extremism

3. APPEAL LETTER ANALYSIS
   - Summarize appeal arguments for human reviewer
   - Compare appeal to similar historical cases
   - Flag if appeal reveals a genuine policy gap

4. TRANSPARENCY REPORT GENERATION
   - Summarize moderation stats into natural language
   - Identify trends and anomalies in removal patterns
```

### LLM Integration Architecture

```
+---------------------+
| Gray Zone Content   |
| (ML score 0.4-0.8)  |
+----------+----------+
           |
           v
+----------+----------+
| LLM Router          |
| - Rate limiting     |  Only 1-5% of content reaches LLM (cost control)
| - Cost tracking     |  ~$0.01-0.10 per LLM call
| - Model selection   |  Haiku for simple, Sonnet for complex, Opus for escalation
+----------+----------+
           |
           v
+----------+----------+
| Prompt Builder      |
| - Policy template   |
| - Few-shot examples |  Retrieved from policy example store (vector search)
| - Context assembly  |
+----------+----------+
           |
           v
+----------+----------+
| LLM Inference       |
| - Claude / GPT-4    |
| - Structured output |
| - JSON response     |
+----------+----------+
           |
           v
+----------+----------+
| Output Validator    |
| - Parse JSON        |
| - Validate fields   |
| - Sanity check      |
+----------+----------+
           |
           v
     Final Decision

Cost Control:
  500M posts/day × 1% LLM routing = 5M LLM calls/day
  Average cost $0.02/call = $100,000/day → LLM budget constraint
  Optimization: Cache identical/near-identical content LLM results (1h TTL)
```

### Few-Shot Prompt Management

```
Policy Example Store (Vector DB):
  - 10,000+ human-curated examples per violation category
  - Each example: {content, context, decision, reasoning, policy_section}
  - Retrieved by semantic similarity to incoming content
  - Updated weekly with new edge cases from human review

Few-Shot Retrieval:
  query_embedding = embed(incoming_content)
  relevant_examples = vector_search(
    query_embedding,
    collection="policy_examples",
    category=suspected_category,
    top_k=5
  )
  prompt = build_prompt(policy_text, relevant_examples, incoming_content)
```

---

## Deep Dive: Transparency and Moderator Well-being

### Transparency Reporting

```
Quarterly Transparency Report Metrics:
+-----------------------------------------------+--------+----------+
| Metric                                        | Q4 2025| Q1 2026  |
+-----------------------------------------------+--------+----------+
| Total content pieces evaluated                | 45B    | 47B      |
| Pieces removed                                | 45M    | 42M      |
| Removal rate                                  | 0.10%  | 0.089%   |
| Auto-removed (ML + hash)                      | 85%    | 87%      |
| Human-reviewed and removed                    | 15%    | 13%      |
| False positive rate (auto-remove)             | 0.08%  | 0.07%    |
| Appeals filed                                 | 2.1M   | 1.9M     |
| Appeals upheld (action overturned)            | 18%    | 16%      |
| CSAM removed + reported to NCMEC              | 1.2M   | 1.1M     |
| Terrorism content removed                     | 420K   | 380K     |
| Government removal requests                   | 55K    | 61K      |
| Government requests complied with             | 72%    | 70%      |
+-----------------------------------------------+--------+----------+
```

### Moderator Well-being System

```
Content Moderation is one of the most psychologically demanding jobs.
Exposure to graphic violence, CSAM, and extremism causes vicarious trauma.

Well-being Protections:
+----------------------------------+
| CONTENT EXPOSURE LIMITS          |
|                                  |
| Severe content (CSAM, violence): |
|   Max 2 hours/day                |
|   Mandatory break every 30 min   |
|   Mandatory rotation every 4h    |
|                                  |
| Moderate content:                |
|   Max 6 hours/day                |
|   Break every 2 hours            |
+----------------------------------+

+----------------------------------+
| RESILIENCE TOOLS                 |
|                                  |
| - Grayscale mode for images      |
|   (reduces emotional impact of   |
|    graphic content)              |
| - Blur + progressive reveal      |
|   (reviewer controls exposure)   |
| - Content warning headers        |
|   (before full content load)     |
| - "Skip" option for distressing  |
|   content (no penalty)           |
+----------------------------------+

+----------------------------------+
| PSYCHOLOGICAL SUPPORT            |
|                                  |
| - On-staff psychologists         |
| - Mandatory EAP (Employee        |
|   Assistance Program) access     |
| - Peer support network           |
| - Resilience training            |
| - Regular wellness check-ins     |
| - Anonymous mental health surveys|
+----------------------------------+

+----------------------------------+
| FAIR COMPENSATION                |
|                                  |
| - Hazard pay for severe content  |
| - Clear career advancement path  |
| - Performance not solely judged  |
|   by speed (quality matters)     |
+----------------------------------+
```

---

## Scaling Strategy

### Horizontal Scaling by Service

```
+------------------------+--------+----------------------------------+
| Service                | Scale  | Strategy                         |
+------------------------+--------+----------------------------------+
| Content Submit Service | 580K/s | Stateless, auto-scale on QPS     |
| Hash Matching Service  | 580K/s | Redis cluster + read replicas    |
| ML Text Classifier     | 300M/d | CPU pods, batch + streaming mode |
| ML Image Classifier    | 150M/d | GPU node pools (A100), queue     |
| ML Video Classifier    |  40M/d | GPU node pools, priority queue   |
| Human Review Queue     |  15M/d | PostgreSQL partitioned by date   |
| Report Service         | 116/s  | Stateless, rate-limited per user |
| Policy Engine          | 580K/s | In-memory rule evaluation        |
| Action Executor        | 580K/s | Idempotent, Kafka-backed         |
| Appeals Service        | 500K/d | Standard DB-backed service       |
+------------------------+--------+----------------------------------+
```

### Kafka Topic Design

```
Topics:
  content.submitted        (partitions: 200, retention: 7 days)
  content.hash_checked     (partitions: 200, retention: 3 days)
  content.ml_scored        (partitions: 200, retention: 3 days)
  content.decision_made    (partitions: 200, retention: 30 days)
  content.actioned         (partitions: 100, retention: 90 days)
  reports.received         (partitions: 50,  retention: 30 days)
  reports.triaged          (partitions: 50,  retention: 30 days)
  appeals.filed            (partitions: 20,  retention: 90 days)
  hashes.added             (partitions: 5,   retention: forever)
  policy.updated           (partitions: 5,   retention: forever)

Partitioning:
  Content topics: partition by content_id (even distribution)
  Report topics: partition by content_id (collocate report processing)
  Appeals topics: partition by appeal_id
```

### GPU Infrastructure for ML

```
ML GPU Cluster:

Image Classification (150M images/day):
  - Throughput needed: 150M / 86400s = 1736 images/second
  - Each A100 can process: ~500 images/second (batch size 64)
  - Required: 4 A100s (with 2× headroom = 8 A100s)
  - Spot instances for batch, on-demand for real-time SLA

Video Classification (40M videos/day × 60 frames avg):
  - Frame throughput: 40M × 60 / 86400 = 27,778 frames/second
  - Each A100: ~200 frames/second (larger model)
  - Required: 140 A100s (with 2× headroom = 280 A100s)
  - Queue-based processing with priority for pre-publish

Cost optimization:
  - Use smaller models (EfficientNet-B0 vs B4) for initial pass
  - Full model only for high-suspicion content
  - Batch processing during off-peak hours
  - Spot/preemptible VMs for non-time-sensitive batch
```

### Data Partitioning

```
Content Table: Partition by content_type + created_at (monthly)
  - partition_image_2026_01, partition_video_2026_01, etc.
  - Hot partitions (current month) on SSD
  - Cold partitions (older) on HDD / object storage

Moderation Jobs: Partition by created_at (daily)
  - Job history > 90 days → archive to ClickHouse for analytics
  - Active jobs always in PostgreSQL

Hash Database: Sharded by hash_value prefix
  - 16 shards (first hex character = shard key)
  - Each shard: ~60M hashes, ~2GB
  - All shards replicated 3× for durability

Review Queue: Partition by priority_score range + region
  - Critical (80-100): separate high-priority queue (1hr SLA)
  - Standard (20-80): main queue (24hr SLA)
  - Low (0-20): background queue
```

---

## Trade-offs

### False Positives vs. False Negatives

| Concern         | False Positives (Over-removal)   | False Negatives (Under-removal)      |
| --------------- | -------------------------------- | ------------------------------------ |
| Definition      | Legitimate content removed       | Harmful content remains up           |
| User impact     | Chilling effect on speech        | Harm to targets, platform trust      |
| Business impact | Creator exodus, press criticism  | Advertiser boycotts, legal liability |
| Measurement     | FPR = FP / (FP + TN)             | FNR = FN / (FN + TP)                 |
| Mitigation      | Lower auto-reject threshold      | Lower human review threshold         |
| Tension         | Tightening one loosens the other | —                                    |

**Decision: Optimize for low FPR on auto-reject (< 0.1%), accept higher human review volume**

### Automation vs. Human Review Tradeoff

| Dimension   | Full Automation      | Full Human Review   |
| ----------- | -------------------- | ------------------- |
| Speed       | Milliseconds         | Hours to days       |
| Cost        | $                    | $$$$$               |
| Accuracy    | Good for clear cases | Better for nuance   |
| Scalability | Unlimited            | 50K reviewers cap   |
| Bias        | ML model bias        | Human cultural bias |
| Consistency | Very consistent      | Variable            |

**Decision: 95%+ automated for clear cases, humans for gray zone; tiered by severity**

### Pre-publish vs. Post-publish

| Approach        | Pre-publish Screening      | Post-publish + Reactive   |
| --------------- | -------------------------- | ------------------------- |
| Safety          | Higher (prevents harm)     | Lower (harm may occur)    |
| Latency         | 30s delay before visible   | Immediate publish         |
| User experience | Frustrating for creators   | Better creator experience |
| Scale           | Must handle all traffic    | Only handle flagged       |
| Suitable for    | High-risk categories, CSAM | Low-risk content types    |

**Decision: Pre-publish for video/image (higher risk), post-publish for most text (lower risk)**

### Centralized vs. Federated Moderation

| Approach        | Centralized                    | Federated (community)  |
| --------------- | ------------------------------ | ---------------------- |
| Consistency     | Uniform standards globally     | Local norms respected  |
| Scale           | Needs large team               | Distributed effort     |
| Accountability  | Single point of responsibility | Diffuse accountability |
| Speed           | Slower (central bottleneck)    | Faster (local action)  |
| Abuse potential | Platform overreach             | Community harassment   |

**Decision: Centralized for illegal content (non-negotiable), federated for community standards (subreddits, groups)**

---

## Common Interview Follow-ups

**Q: How do you handle content that is legal in one country but illegal in another?**

Geo-based policy routing. Maintain a policy matrix: {violation_type × country_code → action}. When content is flagged, check creator's country and viewer's country. Apply the most restrictive applicable rule. Use IP geolocation for viewer-side blocking. Legal team maintains the matrix; updated per regulatory changes. Examples: Holocaust denial (illegal in Germany, legal in US), certain political content, LGBTQ+ content in countries criminalizing it.

**Q: How do you prevent your ML models from developing or encoding bias?**

Multi-pronged approach: (1) Diverse training data — audit for demographic representation in labeled datasets; (2) Fairness metrics — track false positive rates across demographic groups (race, gender, religion, political affiliation); set maximum allowed disparity ratio; (3) Red team exercises — adversarial testing by diverse teams; (4) External audit — annual third-party bias audit; (5) Bias bounty program — researchers report bias findings; (6) Policy transparency — publish what we moderate and why so bias can be externally spotted.

**Q: How would you design the system to handle a viral piece of harmful content spreading faster than moderation?**

Viral content circuit breaker: (1) Detect velocity anomaly: content receiving 10× expected engagement in first 10 minutes triggers high-priority flag; (2) Expedite ML: bump to front of ML queue within 30 seconds; (3) Suppress sharing while under review: temporarily disable "share" button while in expedited review; (4) Shadow remove: hide from non-original-poster feeds while reviewing; (5) Pre-position reviewers: on-call senior reviewer gets instant Slack alert; (6) Hash immediately: if removed, immediately compute and store hash so re-uploads are auto-blocked.

**Q: What is PhotoDNA and how does it work?**

PhotoDNA (developed by Microsoft, donated to National Center for Missing and Exploited Children) creates a "hash" of illegal images (primarily CSAM) using a robust hashing algorithm. Unlike SHA-256 (which changes completely with 1 pixel change), PhotoDNA's hash is stable across: resizing, color changes, minor crops, compression artifacts. Two images with the same PhotoDNA hash are the same image. NCMEC maintains the database. We submit our detected CSAM to NCMEC; they add to the hash database; all platforms using PhotoDNA then automatically block those images. We run PhotoDNA matching on every image upload as a non-negotiable step.

**Q: How do you handle appeals at scale — 500K appeals/day?**

Tiered automation: (1) Tier 0 (auto): Re-run ML + policy check — if scores changed (model updated) or policy changed since removal, auto-resolve; handles ~40% of appeals automatically; (2) Tier 1 (human): Simplified review interface, pre-summarized with ML confidence and policy citation, 200 reviews/hour throughput per reviewer; (3) Prioritization: High-reach creators (>1M followers) get 48h SLA; standard creators get 7-day SLA; (4) Batch similar cases: Group appeals on same content type + violation together for batch human review; (5) Quality feedback loop: Every overturned appeal sends signal to original reviewer's quality score.

**Q: How do you build a moderation system that works across 100+ languages?**

(1) Multilingual models: mBERT / XLM-RoBERTa for cross-lingual transfer learning — train on English-heavy data, fine-tune with translated examples for each language; (2) Language-specific models: Train dedicated models for top 20 languages where we have labeled data; (3) Machine translation fallback: Translate low-resource language content to English for scoring (adds latency but improves coverage); (4) Language-aware reviewers: Build a reviewer pool tagged with language certifications; route content to matching reviewers; (5) Policy localization: Hire local policy experts per region to adapt global policies to local context; (6) Community experts: Partner with local NGOs who understand cultural nuance.

**Q: What metrics would you use in your weekly operations review?**

Operational metrics: (1) Pre-publish latency P50/P95/P99 (target: P99 < 30s); (2) ML inference latency per classifier; (3) Hash matching latency; (4) Queue depth by priority tier + SLA breach rate; (5) Auto-action rate (trending up = better automation, trending down = model degradation). Quality metrics: (6) False positive rate (estimated from appeal overturn rate); (7) False negative rate (estimated from proactive vs. reactive discovery ratio); (8) Appeal overturn rate by violation category; (9) Reviewer inter-annotator agreement. Business metrics: (10) Content removal volume by category; (11) User appeals filed trend; (12) Moderator well-being scores (weekly survey); (13) Regulatory compliance: government requests fulfilled within deadline.
