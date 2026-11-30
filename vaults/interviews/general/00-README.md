# General Interview & Production Case-Study Hub

Central index for production architecture reviews, 0-to-1 AI SaaS system design deep-dives (`Suppr` & `wilddata-module-pay`), infrastructure/operations runbooks, and HR/recruiter screen preparation.

---

## Document Index (All 9 Files)

| # | Document | Language | Primary Focus & Interview Signal |
| :- | :--- | :--- | :--- |
| **01** | [hr-interview-checklist.md](./hr-interview-checklist.md) | English | **HR & Recruiter Triage**: 9+ YoE self-intro, candid vs. interview-ready transition narratives (Huawei -> Shopee -> Tarro -> WildData -> Kunpeng/Fuyao), STAR quick answers, and quantified metrics cheat sheet |
| **02** | [SUPPR_SYSTEM_DESIGN_ANALYSIS.md](./SUPPR_SYSTEM_DESIGN_ANALYSIS.md) | English | **System Design Deep-Dive**: End-to-end architecture of the `Suppr` AI research platform (`api` vs. `consumer` Spring profiles, Kafka deferred commit, SSE + Redis Pub/Sub relay, two-phase `Freeze -> Consume -> Rollback` point ledger, bottlenecks & Resilience4j roadmap) |
| **03** | [SUPPR_CORE_FEATURES.md](./SUPPR_CORE_FEATURES.md) | Chinese | **Backend Implementation Spec**: Module-by-module source walkthrough covering JWT/API-key auth, WeChat OAuth, FIFO credit tables, LLM literature search, Deep Research SSE resume (`last_event_id`), file translation dedup, and ShedLock crons |
| **04** | [OPERATIONS_ANALYSIS.md](./OPERATIONS_ANALYSIS.md) | English | **Cloud & K8s Infrastructure Review**: Tencent Cloud TKE topology, EdgeOne WAF + dedicated immutable asset CDN, Jenkins -> Coding Registry -> Orbit CD / Helm (`values-production.yaml`), container-aware JVM flags, and DR/backup gap analysis |
| **05** | [CLOUD_SERVICES_GUIDE.md](./CLOUD_SERVICES_GUIDE.md) | English | **Day-2 Operations Runbook**: Tactical troubleshooting and CLI recipes across Xinnet DNS, EdgeOne WAF/cache purge, Tencent CDN, CLB, TKE `kubectl`, COS, CLS log queries, and Docker Compose stateful servers |
| **06** | [PAY_MODULE_ARCHITECTURE_REVIEW.md](./PAY_MODULE_ARCHITECTURE_REVIEW.md) | Chinese | **Payment Gateway Architecture Critique**: Code & reliability audit of `wilddata-module-pay` (Strategy + Template Method across 12 WeChat/Alipay channels, Quartz + Redisson webhook retries, concurrent refund TOCTOU race fix, and state machine hardening) |
| **07** | [suppr_interview_keywords.md](./suppr_interview_keywords.md) | English | **Tech Stack Rapid Checklist**: Pre-interview concept checklist spanning Spring Boot 3.5 / Java 21 virtual threads, Undertow, MyBatis, Kafka manual ACK, SSE, JJWT, WeChat/Alipay callbacks, MinIO, Gotenberg, and ShedLock |
| **08** | [suppr_external_dependencies.md](./suppr_external_dependencies.md) | English | **Middleware & Storage Internals Q&A**: Deep interview Q&A on HikariCP pool sizing & InnoDB locking/MVCC, MinIO/S3 pre-signed URLs, Kafka consumer groups & rebalances, MongoDB 3B-document indexing, and Redis Lettuce/Pub-Sub/Lua atomicity |
| **09** | [SUPPR_INTERVIEW_QA.md](./SUPPR_INTERVIEW_QA.md) | Chinese | **Adversarial Mock Interview Defense**: High-probability interviewer follow-ups with "candidly surface trade-offs + propose concrete production fixes" scripts across architecture, billing consistency, Kafka, SSE, and K8s ops |

---

## Recommended Study Order

```mermaid
flowchart LR
    P1["Phase 1: Triage & Story Alignment<br/>1. hr-interview-checklist.md"] --> P2["Phase 2: Architecture & Billing Core<br/>2. SUPPR_SYSTEM_DESIGN_ANALYSIS.md<br/>3. SUPPR_CORE_FEATURES.md<br/>6. PAY_MODULE_ARCHITECTURE_REVIEW.md"]
    P2 --> P3["Phase 3: Infra, K8s & Day-2 Ops<br/>4. OPERATIONS_ANALYSIS.md<br/>5. CLOUD_SERVICES_GUIDE.md"]
    P3 --> P4["Phase 4: Rapid Drill & Mock Q&amp;A<br/>7. suppr_interview_keywords.md<br/>8. suppr_external_dependencies.md<br/>9. SUPPR_INTERVIEW_QA.md"]
```

### Track A — 45-Minute Recruiter / Hiring Manager Screen
1. Read **[hr-interview-checklist.md](./hr-interview-checklist.md)** to lock in your 90-second 9+ YoE arc, role transition framing, and core metrics (`4k -> 1k` DB connections, `2k -> 5k` QPS, `-67%` / `3x faster` payment module integration, Fuyao multi-agent gateway).
2. Skim Sections 1, 3, and 4 of **[SUPPR_SYSTEM_DESIGN_ANALYSIS.md](./SUPPR_SYSTEM_DESIGN_ANALYSIS.md)** so you can crisply explain how your 0-to-1 commercial AI SaaS handles async tasks and two-phase credit reservations.

### Track B — 60-Minute Architecture Deep-Dive / Project Defense
1. Study **[SUPPR_SYSTEM_DESIGN_ANALYSIS.md](./SUPPR_SYSTEM_DESIGN_ANALYSIS.md)** alongside **[OPERATIONS_ANALYSIS.md](./OPERATIONS_ANALYSIS.md)** to reconcile code-level defaults (`application.yml`) with production Helm sizing (`values-production.yaml`: 7 API replicas, HikariCP `max=60`, 128 Undertow workers).
2. Review **[SUPPR_CORE_FEATURES.md](./SUPPR_CORE_FEATURES.md)** (Sections 4, 12, 13) and **[PAY_MODULE_ARCHITECTURE_REVIEW.md](./PAY_MODULE_ARCHITECTURE_REVIEW.md)** to defend transactional boundaries (`TransactionSynchronizationManager.afterCommit`), FIFO point freezing, and optimistic-lock refund protection.
3. Drill **[SUPPR_INTERVIEW_QA.md](./SUPPR_INTERVIEW_QA.md)** and **[suppr_external_dependencies.md](./suppr_external_dependencies.md)** for adversarial "what breaks at 10x load?" follow-ups, then use **[suppr_interview_keywords.md](./suppr_interview_keywords.md)** and **[CLOUD_SERVICES_GUIDE.md](./CLOUD_SERVICES_GUIDE.md)** for final 15-minute recall.

---

## Cross-Vault Navigation

- **2027 Staff & AI Platform Loop**: [../ai-staff-interview-prep/00-README.md](../ai-staff-interview-prep/00-README.md) — Connects `Suppr` and `Shopee Billing` into the `Fuyao` multi-agent LLM gateway Staff narrative.
- **Staff Engineering Leadership**: [../staff-leadership/00-README.md](../staff-leadership/00-README.md) — Technical strategy, influencing without authority, and execution rubrics.
- **Behavioral STAR Series**: [../behavioral/00-FRAMEWORK.md](../behavioral/00-FRAMEWORK.md) — 10-part behavioral framework and reusable story bank.
