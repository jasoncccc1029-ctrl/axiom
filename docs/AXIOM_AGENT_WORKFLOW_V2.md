# AXIOM Agent Workflow — Architecture Proposal V2

**日期：** 2026-12-29  
**狀態：** V2 已批准。P0、P1、P2 已在本機實作，並已部屬到 Railway 正式站。尚未寫入 git / GitHub。  
**範圍：** P2 已完成三層驗證與有限重試。P3 SVG 尚未開始。

本文件取代 V1 提案中過於簡略的 Worker、驗證與上下文設計。V1 的產品方向維持不變：先做可恢復的 Workflow Engine，再用 `lesson_pack` 跑通「高中數學三角函數完整教材」。現有 Tutor / Solver API 維持原樣。

---

## 0. 審查結論

V2 要求合理，而且應該是最後一輪架構擴張。

必須補上的缺口：

1. SQLite 任務佇列、Lease、重啟恢復、At-least-once 與冪等副作用。
2. 與學科無關的 Agent Role 介面。
3. 數學 / 結構 / 教學三層驗證，數學正確性不以 LLM 為準。
4. DAG 資料模型；第一版仍循序執行。
5. 獨立 Context Budget，配合 Ollama `num_ctx=2048`。

刻意不做的事：

- Redis、Celery、Kubernetes、微服務、大型 Agent Framework。
- 第一版平行執行。
- 現在就做 Biology / Physics / English / Writing Agent。
- 開放網路 Research。
- 把 Workflow 塞進現有 `/api/agent/run`。

V2 通過後應進入 P0，把第一個 Workflow 跑起來。

---

## 1. 現況約束（實作時不得假裝不存在）

| 項目 | 現況 |
|---|---|
| Frontend | Next.js，正式站 Vercel |
| Backend | FastAPI，可能重啟 |
| Database | SQLite `database/axiom.db`，`check_same_thread=False`，目前未開 WAL |
| AI | Ollama 預設；另有 OpenAI / Gemini / Groq / DeepSeek |
| Ollama | `num_ctx=2048`，chat `num_predict=384`，solve `640` |
| GeneratePurpose | 目前只有 `chat` / `solve` / `generate` |
| Tutor | `POST /api/agent/run`，單回合，規則 Planner，最多 6 步 |
| Solver | `POST /api/problems/solve` |
| Math Tool | 安全 AST + SymPy；函式目前只有 `sin/cos/tan/exp/log/sqrt/abs` |
| 既有 Verifier | 只驗證工具輸出；LLM 主張不算 verified |
| Quota | UTC 每日訪客 3、登入 40 |
| 硬體 | 本機無獨立 NVIDIA GPU |

---

## 2. 設計原則

1. Workflow Engine 與學科無關。
2. Agent Role 可替換、可註冊。
3. Workflow Template 定義步驟、依賴、條件與重試邊。
4. Artifact 可保存、讀取、驗證、重用。
5. Verifier 與生成 Role 分離。
6. 長任務必須能恢復。
7. Token、LLM 次數、執行時間都有上限。
8. 不破壞現有 Tutor 與 Solver。

執行語意：

- **Step execution = At-least-once。** Worker 可能重跑同一步。
- **LLM call ≠ Exactly-once。** 模型呼叫無法保證只發生一次。
- **Side effects = Exactly-once。** Artifact、額度入帳、交付寫入 Materials，必須靠冪等鍵只生效一次。

---

## 3. Job Queue Architecture

第一階段用 **SQLite 當佇列**。FastAPI 行程內一個 asyncio Worker 輪詢。不引入外部 broker。

### 3.1 為什麼不用「只靠 asyncio Task」

V1 的 in-process worker 在後端重啟後會消失。V2 把「該做什麼」寫進資料庫：

- `workflow_jobs`：可被領取的工作
- `workflow_runs` / `workflow_steps`：業務狀態
- Lease：誰正在做、做到何時

行程重啟後，新 Worker 掃描過期 Lease，從最後一個成功 Step 的下一個 ready Step 繼續。

### 3.2 實際執行方式

啟動：

1. FastAPI lifespan 啟動單一 Worker loop。
2. Worker 每 1 秒嘗試領取一筆 job。第一版同時只跑 1 個 Workflow step，避免本機 Ollama 被打滿。
3. 領取使用 SQLite `BEGIN IMMEDIATE`，避免兩個連線同時改同一列。

領取條件：

```text
status IN ('queued', 'retry_wait')
OR (status = 'leased' AND lease_until < now)
ORDER BY priority DESC, created_at ASC
LIMIT 1
```

領取成功後寫入：

```text
status = leased
lease_owner = worker_id
lease_until = now + 45s
attempt = attempt + 1
```

執行中每 10 秒 heartbeat，把 `lease_until` 往後延。Step 若可能超過 45 秒（Ollama CPU 常見），heartbeat 必須在 LLM 等待期間繼續。

完成：

```text
job.status = succeeded
step.status = succeeded
run.checkpoint_seq += 1
lease 清空
```

失敗且可重試：`retry_wait`，`available_at = now + backoff`。  
失敗且不可重試：job / step / run 進入 `failed`，已完成 Artifact 保留。

### 3.3 資料流

```text
POST /api/workflows
  → 寫入 run + steps + edges + job(queued)
  → 立即回 run_id

Worker
  → claim job
  → 若該 step 已有成功 Artifact 且 input_hash 相同：直接標記成功，不呼叫 LLM
  → 否則執行 Role
  → 同一交易寫入 Artifact + step 成功 + checkpoint
  → 依 DAG 把下游 step 標成 ready，必要時插入下一筆 job
```

### 3.4 失敗處理

| 情況 | 處理 |
|---|---|
| Worker 重啟 | 過期 Lease 可被重新領取；從最後成功 Step 繼續 |
| Step 做到一半當機 | 該 Step 重跑；已成功的上游 Artifact 不重做 |
| Lease 過期 | 其他 Worker 可領取；舊 Worker 若稍後醒來，寫入前必須核對 `lease_owner` 與 `lease_token`，不符則丟棄結果 |
| 兩個 Worker 搶同一 Step | `BEGIN IMMEDIATE` + `lease_token`；寫入時比對 token |
| LLM 已完成但 DB 未提交 | 視為 At-least-once：恢復後若沒有成功 Artifact，允許再呼叫一次 LLM |
| LLM 已完成且 Artifact 已提交 | 恢復時看到成功 Artifact，跳過生成 |
| 使用者取消 | run=`cancelled`；不再領新 job；已提交 Artifact 保留 |
| 超過 LLM / 時間上限 | run=`failed` 或 `succeeded_with_warnings`，交付已完成部分 |

### 3.5 LLM 完成但尚未入庫

這是最容易重複扣額度、重複產教材的窗口。處理順序固定為：

1. 先寫 `workflow_llm_calls`：`status=started`，含 `request_hash`、`step_id`、`attempt`。
2. 呼叫 ModelProvider。
3. 在**同一個 SQLite 交易**寫入：LLM 原文 Artifact、解析後 Artifact、`llm_call.status=completed`、step 成功。
4. 交易成功後才記額度。

若當機發生在步驟 2 之後、步驟 3 之前：

- 資料庫沒有成功 Artifact。
- 恢復後允許重呼叫 LLM。
- 這會多花一次模型呼叫；系統接受這件事，並把它算進 `workflow_max_llm_calls`。
- 不把「可能已生成的記憶體結果」當成已交付成果。

若步驟 3 已提交：恢復時重用 Artifact，不再呼叫 LLM，也不再扣額度。

### 3.6 冪等鍵

```text
artifact_key = run_id + step_key + artifact_kind + input_hash
quota_key    = run_id + step_id + llm_call_id
delivery_key = run_id + "material"
```

同一 `artifact_key` 只保留一份成功內容。重跑若 `input_hash` 改變（例如大綱被使用者改過），才產生新版本。

### 3.7 SQLite 實務

P0 實作時才改連線設定，本階段不動：

- `PRAGMA journal_mode=WAL`
- `PRAGMA busy_timeout=5000`
- 短交易；LLM 等待期間不握著寫鎖
- 第一版假設後端單實例；Lease 欄位先留好，之後多實例也不必改資料模型

---

## 4. Agent Role Interface Specification

Engine 只認識 Role 介面與 Template，不認識「三角函數」或「英文作文」。

### 4.1 共用型別

```text
RoleContext
  run_id, step_id, step_key, role_id
  goal, template_id
  artifacts: 只含本步宣告需要的 Artifact 參照
  budget: ContextBudget
  tools: allow-listed ToolRouter
  provider: ModelProvider
  limits: remaining llm calls / deadline

RoleResult
  status: succeeded | failed | needs_retry | skipped
  artifacts: list[ArtifactDraft]
  metrics: tokens_in, tokens_out, llm_calls, latency_ms
  error_code, error_message
  retry_hint: optional

ValidationReport
  ok: bool
  layer: contract | structural
  issues: list[{code, message, path}]
```

### 4.2 四個方法

每個 Role 必須實作：

| 方法 | 責任 | 不做的事 |
|---|---|---|
| `get_context_requirements()` | 宣告需要哪些 Artifact、科目包、工具、預算檔 | 不讀完整對話、不讀整份教材 |
| `execute()` | 依 Context 產出 Artifact | 不改 run 狀態、不自己重試到成功 |
| `validate()` | 檢查自己輸出是否符合契約（欄位、型別、非空） | 不判定數學對錯、不取代獨立 Verifier |
| `retry()` | 在 Engine 允許的次數內，帶著上次失敗報告再執行一次 | 不無限迴圈；次數由 Engine 扣 |

Engine 負責：領 job、組 Context、呼叫 Role、呼叫獨立 Verifier、決定重試或前進、寫 checkpoint。

### 4.3 錯誤處理

Role 只回傳標準錯誤碼：

```text
provider_timeout
provider_unavailable
invalid_output
budget_exceeded
tool_failed
cancelled
```

可重試：timeout、unavailable、invalid_output（在次數內）。  
不可重試：budget_exceeded、cancelled。  
tool_failed：若該步必要工具失敗，Step failed；若是可選工具，Artifact 標記 `NOT_VERIFIABLE`。

### 4.4 註冊與擴充

```text
RoleRegistry
  research
  planner
  content
  assessment
  visual
  critic
  tutor_bridge    # 轉呼叫既有 AgentService，不改 /api/agent/run
```

新增學科時只加 **Subject Pack**，不改 Engine：

```text
SubjectPack
  subject_id          # mathematics
  curriculum          # 知識點與先備
  prompt_fragments    # 該科寫作約束
  math_claim_extract  # 若該科需要確定性驗證
  visual_recipes      # 可選
```

未來的 Mathematics / Physics / Biology / English / Writing Agent，實作為「Role + Subject Pack」組合。例如 Content Role + `mathematics` pack。Engine 核心不出現學科分支。

第一版只註冊 `mathematics` pack，以及三角函數 curriculum。其他學科只保留介面，不實作。

### 4.5 Tutor 的位置

既有 Tutor 繼續服務 `/tutor`。Workflow 若需要依學生弱點改寫某段，透過 `tutor_bridge` 呼叫既有 `AgentService`，不改其 HTTP 契約。

---

## 5. Verifier Architecture

驗證與生成分離。Content Role 不能宣布自己的公式正確。

### 5.1 三層責任

**Mathematical Verifier**

- 責任：驗證可被確定性工具處理的公式、方程、數值答案。
- 工具：現有 Math Tool（SymPy）與之後必要的小型擴充。
- 輸入：從 Artifact 抽出的 `math_claims[]`，每筆含 expression、expected、operation。
- 輸出：`VERIFIED` / `FAILED` / `NOT_VERIFIABLE`。
- 限制：
  - 抽不出結構化 claim 的段落，不能標成數學已驗證。
  - 現有 parser 沒有 `asin/acos/atan`，反三角第一版只能 `NOT_VERIFIABLE` 或先擴充 allow-list（擴充屬 P2，且仍走安全 AST）。
  - 文字證明、教學比喻、應用題語意，不在本層判定。
- 規則：數學正確性不得只靠 LLM。

**Structural Verifier**

- 責任：章節、題目、答案、必要欄位、格式、引用的 Artifact 是否存在。
- 工具：確定性 schema / 規則，不呼叫 LLM。
- 例：每章有標題、講解、至少 2 題、每題有答案；交付包有大綱所列全部章節。
- 限制：不判斷講得好不好，不判斷公式對不對。

**Pedagogical Critic**

- 責任：完整度、教學順序、難度梯度、解釋是否對準目標學生。
- 工具：LLM，使用獨立 prompt 與獨立 Artifact，不回寫生成 Role 的內部狀態。
- 輸出：分數、缺漏清單、建議重做的 `step_key`。
- 限制：
  - 不能把 `FAILED` 的數學題改判為正確。
  - 不能在數學層失敗時單獨放行交付。
  - 最多觸發每章 2 次修正。
  - Ollama 上 Critic 只看該章摘要與結構報告，不看整份教材。

### 5.2 通過規則

```text
交付允許條件：
  Structural = pass
  Mathematical = 無 FAILED
  Pedagogical = pass 或 pass_with_warnings

數學 NOT_VERIFIABLE：
  可交付，但該 claim 必須標示未驗證

數學 FAILED：
  不得進入 Delivery；走 retry edge 回到對應 Content / Assessment step
```

### 5.3 與既有 Verifier 的關係

現有 `app.agent.verifier.Verifier` 繼續服務 Tutor / Solver。Workflow 使用新的三層驗證模組，內部重用 Math Tool。不改舊 Verifier 的對外狀態語意。

---

## 6. DAG-ready Data Model

第一版 Engine **循序執行**：每次只跑一個 ready step。資料模型從第一天就是圖，避免以後為了平行而重做表。

### 6.1 Template 編譯結果

Template 產出：

- nodes：steps
- edges：dependencies
- retry edges
- conditional edges

`lesson_pack` 第一版線性為主，但驗證失敗會回到指定章節，這已經是圖，不是單純陣列。

### 6.2 Step Dependencies

每個 step 有：

```text
step_key
role_id
depends_on[]          # 全部成功才 ready
run_if                # 可選條件，例如 include_visuals == true
retry_of              # 可選，指向被修正的 step
max_attempts
checkpoint_required
```

### 6.3 Dependency Resolution

Step 成為 `ready` 的條件：

1. 所有 hard dependency 為 `succeeded` 或允許的 `skipped`
2. `run_if` 為真；為假則 `skipped`
3. run 狀態為 `running`
4. 未超過全域上限

Engine 每次挑選 **一個** ready step。挑選順序：拓撲序，同層依 `step_key` 穩定排序。這保證第一版行為可重現。未來平行時，同一套 ready 集合可一次取出多個無共享寫入的 step。

### 6.4 Conditional Branching

例：

```text
visual.unit_circle  run_if = include_visuals AND section.unit_circle.verified
confirm_plan        run_if = require_plan_confirm
```

條件只讀 run.input 與已提交 Artifact 的結構化欄位，不讀 LLM 自由文字。

### 6.5 Retry Edges

```text
math_verify.section_k  --fail, attempts<2-->  content.section_k
structure_verify.pack  --fail, attempts<2-->  assemble
critic.section_k       --fail, attempts<2-->  content.section_k
```

重試會增加該 step `attempt`，舊 Artifact 保留為舊版本，新成功版本成為 current。超過次數則該分支 failed，run 進入 `succeeded_with_warnings` 或 `failed`，由 Template 的 `fail_policy` 決定。`lesson_pack` 預設：核心章節失敗則整份 `failed`；可選視覺失敗則警告後繼續。

### 6.6 Checkpoint

每個成功 step 提交後寫 checkpoint：

```text
run.checkpoint_seq
run.current_step_key
step.status
current artifact versions
llm_calls_used
```

恢復時從 checkpoint 重建 ready 集合，不重跑已成功且 input_hash 相同的 step。

### 6.7 Future Parallel Execution

資料模型已允許：多個 step 同時 `ready`、各自 Lease。  
第一版排程器加一條限制：`max_parallel_steps = 1`。  
之後若改平行，只改排程器，不改 Template 與表。  
平行時仍禁止兩個 step 寫同一個 `artifact_key`。

---

## 7. Context Budget Manager

獨立模組。Role 不得自行拼接完整歷史或整份教材。

### 7.1 每個 Step 的四類預算

| 預算 | 內容 |
|---|---|
| System Prompt Budget | Role 系統指示、輸出 schema、學科短約束 |
| Input Context Budget | 使用者目標、本步任務、必要結構化欄位 |
| Retrieved Context Budget | RAG 片段、課綱知識點、上游 Artifact 摘要 |
| Output Token Budget | 本步允許生成的上限 |

另留 Safety Margin，避免估算出錯直接爆窗。

### 7.2 Ollama 預設檔（2048）

中文保守估算：1 個漢字 ≈ 1 token。寧可少給，不可超窗。

```text
profile: ollama_2048_workflow
system:     280
input:      360
retrieved:  420
output:     640
margin:     348
total:     2048
```

說明：

- 現有 Tutor chat 仍用 `num_predict=384`，本預算只給 Workflow。
- Workflow 需要獨立 generate purpose 與較高 `num_predict`，否則一章教材會被 384 截斷。這是 P1 才改 provider 參數，且不得改變 Tutor 預設。
- 若估算後輸入超過預算：先丟 retrieved 的次要片段，再摘要上游 Artifact，仍超過則 Step `budget_exceeded`，不送出請求。

### 7.3 OpenAI 預設檔

OpenAI `gpt-4o-mini` 窗比較大，但仍設上限，避免費用失控：

```text
profile: openai_workflow
system:     600
input:      1200
retrieved:  1800
output:     1600
```

同一 Role、同一 Artifact，只是裁切較寬。Role 不依 provider 寫兩套業務邏輯。

### 7.4 組裝規則

允許放入 prompt 的內容：

- 本步 `get_context_requirements()` 列出的 Artifact
- 結構化 JSON / 摘要
- 最多 N 筆 RAG chunk，每筆有字數上限

禁止：

- 完整 conversation history
- 整份已生成教材
- 其他 run 的內容
- 未裁切的上傳 PDF 全文

上游長文先做成 `summary` Artifact。後續步驟預設讀摘要；只有 Content 重做該章時才讀該章全文。

### 7.5 失敗處理

- 預算不足：不呼叫模型，記錄 `budget_exceeded`。
- 模型回傳被截斷：Structural Verifier 視為 `invalid_output`，在次數內重試，並可要求更短輸出。
- Provider 切換：同一 step 重跑時重新套用新 provider 的預算檔。

---

## 8. Failure Recovery Sequence Diagram

```mermaid
sequenceDiagram
  participant API as FastAPI
  participant DB as SQLite
  participant W as Worker
  participant LLM as ModelProvider

  API->>DB: insert run, steps, edges, job queued
  W->>DB: BEGIN IMMEDIATE claim job, set lease
  W->>DB: insert llm_call started
  W->>LLM: generate
  LLM-->>W: content
  Note over W,DB: 若此時當機，DB 尚無成功 Artifact
  W->>DB: transaction: artifacts + step succeeded + checkpoint
  W->>DB: enqueue next ready step

  Note over W,DB: 後端重啟
  W->>DB: find leased jobs with lease_until < now
  W->>DB: reclaim with new lease_token
  W->>DB: load checkpoint and current artifacts
  alt Artifact already committed
    W->>DB: skip LLM, mark step succeeded if needed
  else No successful artifact
    W->>LLM: generate again (at-least-once)
    W->>DB: commit artifacts once (idempotent key)
  end
```

恢復不變條件：

1. 已成功 Step 不因重啟而重做，除非 `input_hash` 改變。
2. 未成功 Step 可以重跑。
3. 寫入必須持有當前 `lease_token`。
4. 交付 Materials 使用 `delivery_key`，重跑 Delivery 不會建立第二份教材。

---

## 9. Updated Database ER Diagram

本階段不建表。以下是批准後 P0 才落地的模型。

```mermaid
erDiagram
  users ||--o{ workflow_runs : owns
  workflow_runs ||--o{ workflow_steps : contains
  workflow_runs ||--o{ workflow_edges : contains
  workflow_runs ||--o{ workflow_jobs : queues
  workflow_runs ||--o{ workflow_artifacts : stores
  workflow_runs ||--o{ workflow_events : logs
  workflow_steps ||--o{ workflow_llm_calls : attempts
  workflow_steps ||--o{ workflow_artifacts : produces
  workflow_runs ||--o| materials : delivers

  workflow_runs {
    int id
    string run_id
    int user_id
    string template_id
    string status
    string checkpoint_seq
    int llm_calls_used
    string input_json
  }

  workflow_steps {
    int id
    string run_id
    string step_key
    string role_id
    string status
    int attempt
    string input_hash
    string run_if
  }

  workflow_edges {
    int id
    string run_id
    string from_step
    string to_step
    string edge_type
    string condition_json
  }

  workflow_jobs {
    int id
    string run_id
    string step_key
    string status
    string lease_owner
    string lease_token
    datetime lease_until
    datetime available_at
  }

  workflow_artifacts {
    int id
    string run_id
    string artifact_key
    int version
    string kind
    string content_text
    string checksum
    bool is_current
  }

  workflow_llm_calls {
    int id
    string run_id
    string step_key
    string request_hash
    string status
    string quota_key
  }

  workflow_events {
    int id
    string run_id
    string event_type
    string payload_json
  }
```

`edge_type`：`depends` / `retry` / `conditional`。  
既有 `agent_traces` 繼續只服務單回合 Tutor。

---

## 10. Updated Workflow State Machine

### 10.1 Run

```text
queued
  → running
      → waiting_user
      → paused
      → succeeded
      → succeeded_with_warnings
      → failed
      → cancelled
waiting_user → running | cancelled
paused → running | cancelled
```

`paused`：使用者暫停，或 provider 長時間不可用。  
`waiting_user`：大綱確認關卡。  
`succeeded_with_warnings`：核心內容完成，但有未驗證 claim 或可選步驟失敗。

### 10.2 Step

```text
pending → ready → leased → running → succeeded
                                 → retry_wait → ready
                                 → failed
                                 → skipped
                                 → cancelled
```

### 10.3 Job

```text
queued → leased → succeeded
               → retry_wait → queued
               → failed
               → cancelled
leased + lease expired → queued   # 可被重新領取
```

### 10.4 三角函數教材主路徑

```text
understand
  → plan
  → confirm_plan? 
  → research
  → content.section_k          # 逐章，循序
  → assessment.section_k
  → math_verify.section_k
  → structure_verify.section_k
  → critic.section_k
  → visual.section_k?          # P3
  → assemble
  → final_verify
  → deliver
```

驗證失敗走 retry edge 回該章 `content` 或 `assessment`，最多 2 次。

---

## 11. Updated API（仍不實作）

新前綴維持 `/api/workflows`。舊 API 不改。

```text
POST   /api/workflows
GET    /api/workflows
GET    /api/workflows/{run_id}
GET    /api/workflows/{run_id}/events
GET    /api/workflows/{run_id}/artifacts
GET    /api/workflows/{run_id}/artifacts/{artifact_id}
POST   /api/workflows/{run_id}/pause
POST   /api/workflows/{run_id}/resume
POST   /api/workflows/{run_id}/cancel
POST   /api/workflows/{run_id}/confirm-plan
GET    /api/workflows/templates
```

查詢需包含：`status`、`checkpoint_seq`、`current_step_key`、`llm_calls_used`、各 step 狀態、驗證摘要。前端第一版輪詢。

---

## 12. Updated P0–P5 Development Roadmap

**P0 — 可恢復佇列**  
建表、Job claim、Lease、heartbeat、checkpoint、取消、重啟續跑。用假 Role 跑通，不呼叫 LLM。Tutor / Solver 回歸。

**P1 — Role 介面 + lesson_pack 主路徑**  
RoleRegistry、Context Budget、三角函數 curriculum、逐章 Content / Assessment、Markdown 交付。Ollama 分段生成。尚無視覺。

**P2 — 三層驗證與有限重試**  
Math / Structural / Critic、retry edges、每章最多 2 次、呼叫上限。必要時擴充 Math Tool 反三角 allow-list。

**P3 — Visual recipes**  
單位圓與函數圖 SVG。驗證通過才產圖。

**P4 — 接回學習系統**  
交付寫入 Materials；Tutor 可引用；Planner 可寫入既有 study tasks。

**P5 — 其他 Subject Pack**  
先數學其他單元，再物理。Biology / English / Writing 只在介面穩定後再做。

P0 完成的定義：殺掉後端再啟動，未完成的假 Workflow 能從最後成功 Step 繼續，且不會寫出重複 Artifact。

---

## 13. 風險

- 本機 Ollama 慢，Lease 必須靠 heartbeat，不能用固定 45 秒且不續約。
- At-least-once 會造成偶發重複模型呼叫；用 Artifact 冪等避免重複教材，用呼叫上限避免費用失控。
- 數學抽取失敗時只能 `NOT_VERIFIABLE`，交付頁必須顯示驗證狀態。
- SQLite 單寫入者；第一版單 Worker、單 step，符合現況。
- 訪客每日 3 次額度不夠跑完整教材；完整 Workflow 預設只開放登入使用者。

---

## 14. 批准後才做的事

在你批准 V2 之前：

- 不開始 P0
- 不建表
- 不改 API
- 不改 Tutor / Solver / 前端

批准後第一刀只做 P0：佇列、Lease、恢復、假步驟。
