# Axiom Changelog

## 首頁底部行動區對比加強 — 2026-12-29

### Goal
首頁「從你卡住的那一步開始。」區塊在淺色模式下白字太淡，影響閱讀。

### Changes
- 淺色模式的深色玻璃面板改成較實的深色底，並降低白色反光
- 說明文字與「先解一題」按鈕改成較亮的白字
- 同一套深色面板也用在解題卡片，一併提高文字對比
- 關閉透明或缺少模糊效果時，面板仍維持深色底
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 首頁載入更多重新設計 — 2026-12-29

### Goal
首頁底部的「載入更多」改成比較清楚、可互動的入口。

### Changes
- 改成兩側細線加上圓角膠囊按鈕
- 顯示還剩幾則，按下後短暫顯示載入中
- 滑過會微微上浮，箭頭往下；按下有回饋
- 載入完剩餘貼文後，按鈕會收起來
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 貼文列拿掉重複標籤 — 2026-12-29

### Goal
貼文底下的標籤列太擠，拿掉和分頁、書卡重複的標籤。

### Changes
- 不再顯示「討論 / 打卡 / 提問 / 學長姐」，首頁分頁已經能篩這些類型
- 貼文已附書卡時，不再另外標科目，書卡上已有科目
- 沒有書卡的貼文仍保留科目；考題年份、題號、主題與 hashtag 仍會顯示
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 社群帳號拿掉 @ — 2026-12-29

### Goal
貼文列與個人頁的帳號不再顯示 `@`，看起來比較乾淨。

### Changes
- 首頁、討論、個人頁等貼文列改顯示 `an.reads`，不再寫 `@an.reads`
- 個人公開頁標題與帳號列同樣拿掉 `@`
- 「個人」頁的公開頁連結改成 `公開頁` 加上帳號，不加 `@`
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 學測對戰與意見回饋 — 2026-12-29

### Goal
在 Axiom community 加入可玩的學測限時對戰，以及可送出的意見回饋表。玩法接近常見的四選一搶答對戰，題目用 Axiom 自編練習，不做成付費道具遊戲。

### Changes
- 新增 `/tongjie/quiz`：國文、英文、數學A、數學B、社會、自然、混合七關
- 每場 6 題、每題 10 秒；答對且愈快分數愈高，連續答對有加成，最後一題翻倍
- 沒有即時對手時，先由關主應戰；打過一場後改用自己上次的差時紀錄
- 可用點選或 1–4 / A–D 作答；戰績寫入社群後端
- 新增 `/tongjie/feedback`：可選意見、問題、建議、其他，送出後留下自己的紀錄
- 入口放在側欄「對戰」、更多、設定、探索頁學習工具
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie/quiz`
- 後端已部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 探索頁書封停留放大 — 2026-12-29

### Goal
探索頁書榜前幾名的書封，滑鼠停留超過 1 秒後放大到適當尺寸，方便看封面。

### Changes
- `/tongjie/search` 書封列：滑鼠停留滿 1 秒後放大預覽
- 預覽約 196px 寬，離開或按下後收回
- 點擊仍進入原本書籍頁
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie/search`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 探索頁學習工具金屬掃光 — 2026-12-29

### Goal
探索頁「學習工具」四張卡片加上金屬閃痕掃過的效果。

### Changes
- `/tongjie/search` 的書榜、範文、考卷、今晚計畫加上斜向金屬掃光
- 掃光會輪流自動閃過；滑過、鍵盤焦點或按下時會再閃一次
- 淺色與深色都有對應亮度；減少動態效果時關閉掃光
- 卡片仍可點進原本頁面
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie/search`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 手機頁首 Axiom community 互動品牌 — 2026-12-29

### Goal
把手機版 Axiom community 頁首品牌做成可點的互動元件，方便回到頂端與切換社群頁。

### Changes
- 手機 `/tongjie` 頁首品牌改成按鈕：圖示、Axiom / community 字樣與 116 標籤
- 點擊後展開選單：回到頂端、探索、書榜、回 Axiom
- 懸停、按下、鍵盤焦點有回饋；圖示有掃光；Esc 或點外面會關閉
- 桌面版仍用左側欄品牌，不顯示這個手機選單
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie`
- 已寫入本機 git
- 尚未寫上 GitHub

---

## 新圖示與 Axiom community — 2026-12-29

### Goal
Axiom 改用新的金屬 A 圖示；原本的「同屆」改名為 Axiom community。

### Changes
- 介面標誌、瀏覽器分頁圖示與 Apple 圖示改用新的黑色圓角金屬 A
- 導覽、登入回跳、社群頁標題與說明，把「同屆」改成 Axiom community
- 路徑仍是 `/tongjie`
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已 commit，並已推上 GitHub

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
- 已 commit，並已推上 GitHub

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
- 已 commit，並已推上 GitHub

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
