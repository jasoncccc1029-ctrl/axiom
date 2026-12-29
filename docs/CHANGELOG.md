# Axiom Changelog

## 新圖示與 Axiom community — 2026-12-29

### Goal
Axiom 改用新的金屬 A 圖示；原本的「同屆」改名為 Axiom community。

### Changes
- 介面標誌、瀏覽器分頁圖示與 Apple 圖示改用新的黑色圓角金屬 A
- 導覽、登入回跳、社群頁標題與說明，把「同屆」改成 Axiom community
- 路徑仍是 `/tongjie`
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 尚未 commit，也尚未推上 GitHub

---

## 書榜改依蝦皮已售排序 — 2026-12-29

### Goal
書榜預設改依蝦皮已售數量排，每本書都能連到蝦皮購買。

### Changes
- `/tongjie/books` 預設「熱銷」，依蝦皮已售由高到低排；「推薦」仍可切回星等
- 書榜列表、前三名與書籍頁加上「蝦皮購買」，連到蝦皮搜尋該書
- 探索頁「書榜前幾名」改跟已售排序
- 已售數字仍是先前賣家頁紀錄，只作參考
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie/books`
- 尚未 commit，也尚未推上 GitHub

---

## 同屆介面與正式站 — 2026-12-28

### Goal
把 `/tongjie` 收成比較像 Threads 的閱讀版面，並修正示範標示、書封、捲動與頁首遮擋。

### Changes
- 同屆改為窄圖示左欄、中欄動態、預設收起右欄；發文改為加號
- 首頁頁首收成一列；動態加寬到 880px；貼文資訊收斂
- 書榜只留星等，拿掉「高義／高義大叔」字樣
- 示範同學標「示意」，避免看起來像真人
- 補上缺漏書封
- 往下捲時隱藏頁首，往回捲再出現
- 同屆捲軸隱藏，仍可上下滑
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie`
- 上述改動尚未 commit，也尚未推上 GitHub

---

## 同屆社群 — 2026-11-21

### Goal
在 Axiom 裡加上 116 學測同屆站 `/tongjie`。

### Changes
- 獨立路徑 `/tongjie`；舊 `/community` 轉到對應同屆頁
- 書榜、範文、考卷、成績與登入回跳
- 詳見 `docs/TONGJIE_REPORT.md`

---

## Major personalization pass — 2026-10-11 (continued)

### Goal
Close remaining gaps so every Brain call is honest about learner understanding.

### Changes
- Agent: `problem_id` on run/outcome; resolve subject/topic from material + lean state; scope mastery/mistakes by subject; orchestrator only consults student model with focus or status/memory intent
- Context: explicit “no invent mastery” note when no scoped learner state
- Tutor: gate on `text_brain` (not Ollama-only); practice without materials; slim `next-problem` fetch; pass `problem_id`; empty-state CTAs
- Progress: Error DNA queried with top recommendation focus; practice link always resolvable
- Dashboard: mistake rows deep-link to Tutor

---

## Product-intent optimization — 2026-10-11

### Goal
Align the system with Axiom’s 初衷: understand the learner, then decide how to use the Brain — not a chatbot wrapper.

### Changes
- Solver: lean Context Policy + `StudentLearningState` / student model slice; request `topic`; `personalized` flag
- Shared `normalize_learning_label` (strip `general` etc.) for Agent + Solver
- UI: Solver focus fields + URL deep links; RecommendationCard → Tutor / Solver; Progress / Dashboard “為什麼”
- Health: canonical `text_brain` (+ legacy `ollama` alias)
- Docs: README → v1.3.2 product framing
- Tests: `test_problem_solver_context.py`, alias normalize, health `text_brain`

---

## Gemini Brain — 2026-10-04

### Goal
Add Google Gemini as a cloud text Brain (faster than local CPU Ollama).

### Changes
- `ProviderId.GEMINI` + `GeminiProvider` (generateContent via httpx)
- Factory / health / config: `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`
- Tests: `test_provider_gemini.py`

---

## Optimization round — 2026-10-04 (continued)

### Goal
Outcome clarity in chat, fix polluted attempt answers, align subjects across evaluation/solver/mastery, connect materials → tutor.

### Changes
- Chat: inline outcome chips（已自動／手動記錄、需標記、無法記錄）
- Tutor: manual outcome uses **user** message as answer; evaluation session banner; `material_id` / `session_id` URL support
- Subject aliases helper + Agent entry canonicalize (`mathematics` → `高二數學`); UI defaults use Chinese subjects
- Evaluation: Chinese subjects, deep link to Tutor with session, warn before posttest
- Materials: practice link, empty copy, delete confirm, subject union
- Solver / TeachingMode: Chinese labels & subjects
- Tests: `test_subject_aliases.py`

---

## Autonomous optimization hour — 2026-10-04

### Goal
Close personalization friction: stop `"general"` topic pollution, make recommendations actionable, improve empty/error UX.

### Changes
- Backend: `_normalize_learning_label` — `topic/subject=general` treated as unspecified (`agent/service.py`)
- Tutor: focus subject/topic from URL + practice resolution; chat no longer defaults to `"general"`
- RecommendationCard / WeakTopicCard → deep link `/tutor?subject=&topic=`
- Dashboard / Progress: empty recommendation states with guidance
- Tutor: empty materials state; practice loading/error/message clarity; show current focus
- Solver: prefills subject from top recommendation; error panel; “在教學中繼續”
- Tests: general-topic does not auto-record Attempt

### Verification
- pytest + frontend build (see AUTONOMOUS report update)

---

## Autonomous session — 2026-10-02 (after Phase 4.1)

### Goal
Make Axiom act more like a personalized Learning Agent by **using** existing Student Model / Error DNA / Adaptive signals in Tutor context and making “why” visible in the UI — without rewriting the Learning Loop or adding new providers.

### Changes

#### Learning Agent capability
- **Context Policy (Phase 7-lite)** in `backend/app/agent/context.py`
  - Caps field sizes (weak/strong/mastery/errors/patterns)
  - Injects `topic_state`, adaptive `why`, `last_mistake_pattern`
  - Injects lean `[TRUSTED LEARNING STATE]` (mastery, recent performance, Error DNA slice)
- **AgentService** loads `StudentLearningStateService.get()` before chat when subject/topic present

#### UI / UX
- `RecommendationCard` shows **為什麼** + evidence (mastery / consecutive errors / difficulty)
- Dashboard “下一步” explains recommendations are state-driven
- Tutor practice strip shows **為什麼出這題** from `selection_reason`
- Tutor chat binds subject/topic from practice preview when available (less `"general"`)
- Progress page: Error DNA + recommendations with why + clearer section copy
- `LearningTrace` appends recommendation why next to action

#### Docs / tests
- `docs/AXIOM_PRODUCT_ARCHITECTURE.md` — Context Policy note
- `tests/test_context_builder.py` — context policy coverage

### Not changed
- Learning Loop / Mastery / Error DNA / AQE core write paths
- Provider layer (Ollama default, OpenAI available)
- No Anthropic / Phase 5
- No DB schema rewrite

### Verification
- See `docs/AUTONOMOUS_DEVELOPMENT_REPORT.md`
