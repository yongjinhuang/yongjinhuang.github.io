# Data Model: AI Agent Orchestration Platform

An AI agent orchestration platform manages the lifecycle of autonomous agents that use LLMs and tools to complete complex tasks. The data model must track agent configurations, task execution with full step-level observability, tool invocations, vector-based memory, and safety guardrails -- all while maintaining token and cost accounting.

## High-Level Architecture

```mermaid
graph TD
    User[User / Client] -->|Submit Task| API[API Gateway]
    API --> Orchestrator[Agent Orchestrator]

    Orchestrator --> AgentCfg[(agents<br/>PostgreSQL)]
    Orchestrator --> Guardrails[(guardrails<br/>PostgreSQL)]
    Orchestrator --> ToolReg[(tools Registry<br/>PostgreSQL)]

    Orchestrator --> LLM[LLM Service<br/>Primary / Fallback Model]

    subgraph ReActLoop["ReAct Loop"]
        Think[Think Step] --> ToolCall[Tool Call Step]
        ToolCall --> ToolExec[Tool Execution<br/>function / api / sandbox]
        ToolExec --> ToolResult[Tool Result Step]
        ToolResult --> Think
    end

    LLM --> Think
    Orchestrator --> ReActLoop

    Orchestrator --> VectorDB[(memory_chunks<br/>Vector DB / pgvector)]
    Orchestrator --> TaskDB[(tasks + task_steps<br/>PostgreSQL)]

    VectorDB -->|Similarity Search| Orchestrator
```

---

## Table Responsibilities

| Table             | Purpose                                                   | Storage                        | Key Characteristic                                            |
| ----------------- | --------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------- |
| **agents**        | Versioned agent blueprints, model routing, and budgets    | PostgreSQL                     | Immutable per `(agent_id, version)` for reproducible A/B runs |
| **tools**         | Reusable tool definitions, JSON schemas, and rate limits  | PostgreSQL                     | Shared registry decoupled from individual agent definitions   |
| **guardrails**    | Input/output safety policies (PII, injection, toxicity)   | PostgreSQL                     | Evaluated synchronously before LLM entry and before return    |
| **tasks**         | Top-level user task lifecycle, token usage, and cost      | PostgreSQL                     | State-machine driven with rolled-up token/cost accounting     |
| **task_steps**    | Append-only ReAct execution trace (`think`/`tool_call`)   | PostgreSQL (partitioned)       | Immutable step-by-step observability for replay and debugging |
| **memory_chunks** | Short-term, episodic, and semantic agent memory vectors   | PostgreSQL (`pgvector`) / Milvus | HNSW vector index filtered by `agent_id` and `memory_type`  |

---

## Detailed Field Descriptions

### agents (PostgreSQL)

| Column          | Type         | Constraints                  | Why It Exists                                                                                                 |
| --------------- | ------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| agent_id        | UUID         | PK (composite with version)  | Stable logical identifier across prompt and tool iterations.                                                  |
| version         | INT          | PK (composite), NOT NULL     | Enables side-by-side A/B testing of prompt/model changes without mutating in-flight tasks.                    |
| name            | VARCHAR(255) | NOT NULL                     | Human-readable agent name shown in orchestration dashboards.                                                  |
| system_prompt   | TEXT         | NOT NULL                     | Core instructions and persona injected at the start of every task context window.                             |
| primary_model   | VARCHAR(100) | NOT NULL                     | Default frontier LLM (e.g., `claude-sonnet-4-5`) used while estimated usage stays within `token_budget`.      |
| fallback_model  | VARCHAR(100) | NOT NULL                     | Lower-cost or higher-quota model selected when context approaches `token_budget` or primary model rate-limits.|
| tool_ids        | `UUID[]`     | NOT NULL, DEFAULT `'{}'`     | Whitelist of tools from the `tools` registry this agent version is permitted to invoke.                       |
| memory_config   | JSONB        | NOT NULL                     | Controls retrieval `top_k`, similarity threshold, and retention TTLs per `memory_type`.                       |
| guardrail_id    | UUID         | FK -> guardrails.guardrail_id| Links the safety policy applied to both user inputs and final agent responses.                                |
| token_budget    | INT          | NOT NULL, CHECK (`> 0`)      | Hard ceiling on cumulative tokens per task before switching to `fallback_model` or halting the ReAct loop.    |
| is_active       | BOOLEAN      | NOT NULL, DEFAULT true       | Allows deprecating an agent version without breaking historical `tasks` references.                           |
| created_at      | TIMESTAMP    | NOT NULL                     | Audit timestamp for version rollout tracking.                                                                 |

**Why composite `(agent_id, version)` instead of overwriting prompts in place?** Prompt tweaks routinely alter tool-calling behavior and cost by 2-5x. Immutable versions let `tasks` pin the exact configuration they started with and allow offline evaluation across versions.

### tools (PostgreSQL)

| Column             | Type                                | Constraints        | Why It Exists                                                                                            |
| ------------------ | ----------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| tool_id            | UUID                                | PK                 | Globally unique identifier referenced by `agents.tool_ids` and `task_steps.tool_id`.                     |
| name               | VARCHAR(128)                        | UNIQUE, NOT NULL   | Function identifier exposed to the LLM tool-use API (e.g., `web_search`, `sql_read_query`).              |
| execution_type     | ENUM('function', 'api', 'sandbox')  | NOT NULL           | Determines runtime isolation: in-process function, outbound HTTP call, or isolated microVM/container.    |
| endpoint_or_ref    | VARCHAR(512)                        | NOT NULL           | Target URL, internal RPC target, or sandbox image digest invoked by the executor.                        |
| input_schema_json  | JSONB                               | NOT NULL           | JSON Schema sent to the LLM and used by the orchestrator to validate tool arguments before execution.    |
| output_schema_json | JSONB                               | NULLABLE           | Expected return shape used to truncate or sanitize oversized tool outputs before context injection.      |
| timeout_ms         | INT                                 | NOT NULL           | Prevents a hung external API from blocking an agent worker indefinitely.                                 |
| rate_limit         | INT                                 | NOT NULL           | Max invocations per minute (enforced via Redis) so a looping agent cannot DoS downstream services.       |
| requires_approval  | BOOLEAN                             | DEFAULT false      | Pauses the task (`waiting_human`) before executing side-effecting tools such as sending emails or writes.|

### guardrails (PostgreSQL)

| Column            | Type                                               | Constraints | Why It Exists                                                                                      |
| ----------------- | -------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| guardrail_id      | UUID                                               | PK          | Unique policy identifier shared across agents in the same trust tier.                              |
| name              | VARCHAR(128)                                       | NOT NULL    | Policy name (e.g., `customer-facing-strict`, `internal-dev-permissive`).                           |
| input_rules_json  | JSONB                                              | NOT NULL    | Prompt-injection classifiers, blocked topics, and max input length validated prior to step 1.      |
| output_rules_json | JSONB                                              | NOT NULL    | PII regex/NER detectors, toxicity score thresholds, and groundedness checks run before completion. |
| fallback_action   | ENUM('reject', 'retry', 'redact', 'safe_response') | NOT NULL    | Deterministic remediation strategy when an input or output rule trips.                             |
| updated_at        | TIMESTAMP                                          | NOT NULL    | Tracks policy updates for compliance audits.                                                       |

### tasks (PostgreSQL)

| Column        | Type                                                                       | Constraints              | Why It Exists                                                                                           |
| ------------- | -------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| task_id       | UUID                                                                       | PK                       | Correlation ID returned immediately (`202 Accepted`) to the caller for polling or SSE streaming.        |
| user_id       | UUID                                                                       | NOT NULL, INDEX          | Tenant/user owner for per-user cost caps and memory scoping.                                            |
| agent_id      | UUID                                                                       | FK -> agents, NOT NULL   | Target agent family executing this task.                                                                |
| agent_version | INT                                                                        | FK -> agents, NOT NULL   | Exact agent version pinned at task submission time.                                                     |
| status        | ENUM('queued', 'running', 'waiting_human', 'completed', 'failed', 'cancelled') | NOT NULL, INDEX      | Lifecycle state machine driving worker scheduling and UI status indicators.                             |
| input_json    | JSONB                                                                      | NOT NULL                 | Structured user prompt, attachments, and runtime variables.                                             |
| output_json   | JSONB                                                                      | NULLABLE                 | Final validated response and structured artifacts; null until `completed`.                              |
| total_tokens  | INT                                                                        | NOT NULL, DEFAULT 0      | Sum of `prompt_tokens + completion_tokens` across all `task_steps` for budget enforcement.              |
| total_cost    | DECIMAL(10,6)                                                              | NOT NULL, DEFAULT 0      | Exact USD cost computed from per-step model pricing; supports sub-cent accounting without float drift.  |
| created_at    | TIMESTAMP                                                                  | NOT NULL, INDEX          | Submission timestamp used for queue latency SLAs.                                                       |
| completed_at  | TIMESTAMP                                                                  | NULLABLE                 | Terminal timestamp used to calculate end-to-end wall-clock duration.                                    |

### task_steps (PostgreSQL, Append-Only)

| Column            | Type                                                                 | Constraints            | Why It Exists                                                                                            |
| ----------------- | -------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| step_id           | UUID                                                                 | PK                     | Unique identifier for each atomic event in the ReAct loop.                                               |
| task_id           | UUID                                                                 | FK -> tasks, INDEX     | Groups all steps of an execution; composite index `(task_id, step_index)` reconstructs the trace fast.   |
| step_index        | INT                                                                  | NOT NULL               | Strict 0-based ordering within a task (`think` -> `tool_call` -> `tool_result` -> ...).                  |
| step_type         | ENUM('think', 'tool_call', 'tool_result', 'guardrail', 'final_answer') | NOT NULL             | Distinguishes LLM reasoning turns from external tool I/O and guardrail verdicts.                         |
| model_used        | VARCHAR(100)                                                         | NULLABLE               | Records whether `primary_model` or `fallback_model` served this step; null for pure `tool_result` rows.  |
| tool_id           | UUID                                                                 | FK -> tools, NULLABLE  | Populated on `tool_call` and `tool_result` steps for per-tool latency/error analytics.                   |
| payload_json      | JSONB                                                                | NOT NULL               | Immutable capture of reasoning text, validated tool arguments, or raw tool output.                       |
| prompt_tokens     | INT                                                                  | NOT NULL, DEFAULT 0    | Input tokens billed on LLM steps; grows across turns as conversation history accumulates.                |
| completion_tokens | INT                                                                  | NOT NULL, DEFAULT 0    | Output tokens billed on LLM steps (weighted higher in model pricing).                                    |
| latency_ms        | INT                                                                  | NOT NULL               | Step duration in milliseconds to pinpoint whether slowness comes from LLM inference or slow tools.       |
| created_at        | TIMESTAMP                                                            | NOT NULL               | Timestamp for timeline waterfall rendering.                                                              |

**Why separate `task_steps` from `tasks`?** A single agent task can execute 5 to 40 ReAct iterations. Storing each step as an append-only row allows live streaming of intermediate thoughts/tool calls to the UI, crash recovery from the last completed `step_index`, and granular attribution of token spikes.

### memory_chunks (Vector DB / `pgvector`)

| Column           | Type                                        | Constraints            | Why It Exists                                                                                           |
| ---------------- | ------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| chunk_id         | UUID                                        | PK                     | Unique memory record identifier.                                                                        |
| agent_id         | UUID                                        | NOT NULL, INDEX        | Pre-filter key so an agent only recalls memories belonging to its own domain.                           |
| user_id          | UUID                                        | NOT NULL, INDEX        | Isolates memories per end-user to prevent cross-tenant context leakage.                                 |
| source_task_id   | UUID                                        | FK -> tasks, NULLABLE  | Provenance link back to the task that distilled and wrote this memory.                                  |
| memory_type      | ENUM('short_term', 'episodic', 'semantic')  | NOT NULL, INDEX        | Separates ephemeral session context (`short_term`), past task summaries (`episodic`), and facts (`semantic`).|
| content          | TEXT                                        | NOT NULL               | Plaintext summary injected into the LLM prompt when retrieved.                                          |
| embedding        | VECTOR(1536)                                | NOT NULL, HNSW INDEX   | Dense vector representation queried via cosine similarity during step 4 (memory retrieval).             |
| importance_score | FLOAT                                       | NOT NULL, DEFAULT 0.5  | Combines with cosine similarity and recency decay to rank top-k memories.                               |
| expires_at       | TIMESTAMP                                   | NULLABLE               | Auto-evicts `short_term` working memories while keeping `semantic` facts persistent (`NULL`).           |
| created_at       | TIMESTAMP                                   | NOT NULL               | Used for time-decay weighting so recent episodic memories outrank stale ones.                           |

---

## ER Diagram

```mermaid
erDiagram
    guardrails ||--o{ agents : "governs input and output"
    agents ||--o{ tasks : "executes as (agent_id, version)"
    tasks ||--o{ task_steps : "records ordered ReAct steps"
    tools ||--o{ task_steps : "invoked in tool_call steps"
    tasks ||--o{ memory_chunks : "distills episodic and short_term memory"
    agents ||..o{ memory_chunks : "recalls scoped vector memories"

    agents {
        UUID agent_id PK
        INT version PK
        VARCHAR name
        TEXT system_prompt
        VARCHAR primary_model
        VARCHAR fallback_model
        ARRAY tool_ids
        JSONB memory_config
        UUID guardrail_id FK
        INT token_budget
        BOOLEAN is_active
        TIMESTAMP created_at
    }
    tools {
        UUID tool_id PK
        VARCHAR name UK
        ENUM execution_type
        VARCHAR endpoint_or_ref
        JSONB input_schema_json
        JSONB output_schema_json
        INT timeout_ms
        INT rate_limit
        BOOLEAN requires_approval
    }
    guardrails {
        UUID guardrail_id PK
        VARCHAR name
        JSONB input_rules_json
        JSONB output_rules_json
        ENUM fallback_action
        TIMESTAMP updated_at
    }
    tasks {
        UUID task_id PK
        UUID user_id
        UUID agent_id FK
        INT agent_version FK
        ENUM status
        JSONB input_json
        JSONB output_json
        INT total_tokens
        DECIMAL total_cost
        TIMESTAMP created_at
        TIMESTAMP completed_at
    }
    task_steps {
        UUID step_id PK
        UUID task_id FK
        INT step_index
        ENUM step_type
        VARCHAR model_used
        UUID tool_id FK
        JSONB payload_json
        INT prompt_tokens
        INT completion_tokens
        INT latency_ms
        TIMESTAMP created_at
    }
    memory_chunks {
        UUID chunk_id PK
        UUID agent_id
        UUID user_id
        UUID source_task_id FK
        ENUM memory_type
        TEXT content
        VECTOR embedding
        FLOAT importance_score
        TIMESTAMP expires_at
        TIMESTAMP created_at
    }
```

---

## Data Flow

1. **User submits task** -- A new row is inserted into `tasks` with status=queued, capturing input_json and linking to the target agent_id.

2. **Agent initialization** -- The orchestrator loads the agent config (system_prompt, tool_ids, memory_config) and the associated guardrails.

3. **Input guardrail check** -- The user's input is validated against `guardrails.input_rules_json` (prompt injection detection, topic filtering). Rejected inputs fail the task immediately.

4. **Memory retrieval** -- The system queries `memory_chunks` using vector similarity search on the input embedding, filtered by agent_id and memory_type. Top-k results are injected into the context window.

5. **Model selection** -- If the estimated token usage fits within `token_budget`, use `primary_model`. Otherwise, fall back to `fallback_model`. This is logged in each task_step.

6. **ReAct loop execution** -- The agent enters a think-act-observe loop:

   - **Think**: Model reasons about the next action → logged as task_step (step_type=think)
   - **Tool call**: Model selects a tool and provides arguments → logged as task_step (step_type=tool_call), validated against tool's input_schema_json
   - **Tool result**: Tool executes and returns result → logged as task_step (step_type=tool_result)
   - Loop repeats until the agent decides to respond

7. **Output guardrail check** -- The final response is validated against `guardrails.output_rules_json` (toxicity, PII detection). Failed checks trigger retry or safe fallback.

8. **Memory storage** -- Key information from the task is embedded and stored in `memory_chunks` (short_term for session context, episodic as a task summary).

9. **Task completion** -- The task row is updated with output_json, total_tokens (summed from all task_steps), total_cost (computed from tokens x model pricing), and status=completed.

```mermaid
flowchart TD
    A[User submits task] --> B[Insert task row<br/>status=queued]
    B --> C[Load agent config<br/>system_prompt, tool_ids, memory_config]
    C --> D[Load guardrails]
    D --> E{Input guardrail<br/>check passes?}
    E -->|No| F[Fail task immediately]
    E -->|Yes| G[Query memory_chunks<br/>via vector similarity search]
    G --> H{Token usage within<br/>token_budget?}
    H -->|Yes| I[Use primary_model]
    H -->|No| J[Use fallback_model]
    I --> K[ReAct Loop]
    J --> K
    K --> L[Think: model reasons<br/>log task_step type=think]
    L --> M[Tool Call: select tool + args<br/>validate against input_schema<br/>log task_step type=tool_call]
    M --> N[Tool Execution + Result<br/>log task_step type=tool_result]
    N --> O{Agent ready<br/>to respond?}
    O -->|No| L
    O -->|Yes| P{Output guardrail<br/>check passes?}
    P -->|No| Q[Retry or safe fallback]
    Q --> L
    P -->|Yes| R[Store memory chunks<br/>short_term + episodic]
    R --> S[Update task: output_json,<br/>total_tokens, total_cost,<br/>status=completed]
```

---

## Interview Discussion Points

**Q: Why not embed the tool definitions directly in the agent record?**
Decoupling tools from agents enables tool reuse across agents, independent versioning, and centralized rate limiting. A "web_search" tool used by 50 agents should have one definition, not 50 copies.

**Q: How do you handle agent versioning for A/B tests?**
The `version` field on agents allows multiple versions to coexist. Tasks reference a specific agent_id+version, so you can compare performance metrics (tokens, latency, success rate) across versions.

**Q: Why use a vector database for memory instead of a relational table?**
Memory retrieval is fundamentally a similarity search problem ("find memories relevant to this query"), not an exact-match lookup. Vector databases with ANN indexes (HNSW, IVF) provide sub-millisecond retrieval at scale.

**Q: How do you prevent runaway costs?**
Three layers: (1) token_budget per task triggers model fallback, (2) rate_limit per tool prevents excessive tool calls, (3) total_cost tracking on tasks enables per-user spending alerts and hard caps.
