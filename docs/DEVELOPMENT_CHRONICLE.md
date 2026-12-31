# Axiom Development Chronicle

This folder powers the **GitHub Pages** site (`index.html`) that documents the
real development process and project history of Axiom.

## Where to read

| Surface | URL / path |
|---------|------------|
| GitHub Pages | `https://jasoncccc1029-ctrl.github.io/axiom/` |
| This chronicle (HTML) | [`index.html`](./index.html) |
| Changelog | [`CHANGELOG.md`](./CHANGELOG.md) |
| Autonomous report | [`AUTONOMOUS_DEVELOPMENT_REPORT.md`](./AUTONOMOUS_DEVELOPMENT_REPORT.md) |
| Product principles | [`AXIOM_PRODUCT_ARCHITECTURE.md`](./AXIOM_PRODUCT_ARCHITECTURE.md) |

## How Pages is configured

- Source: branch `master` · folder `/docs`
- `.nojekyll` disables Jekyll so static HTML is served as-is

## Timeline summary

1. **Repo landing (`8a0a0ce`)** — full core (not empty scaffold); repo was private, later public for Pages  
2. **Phase 3–4.1** — `ModelProvider` (Ollama → OpenAI), lazy key / health  
3. **Personalization** — Context Policy, “why” UI, stop `general` pollution  
4. **UX / closed loop** — outcomes, deep links, vision→solver, tutor layout  
5. **Gemini + speed** — optional cloud Brain; Ollama generation caps  
6. **Product-intent pass** — Solver context, honest agent consult, `text_brain`  
7. **This Pages site** — public chronicle of the above  
8. **同屆 `/tongjie`（2026-11-21）** — 116 學測社群、書榜、範文、考卷  
9. **同屆介面（2026-12-28）** — Threads 版面、示意標示、書封、捲動時收起頁首、隱藏捲軸；已部屬 Vercel，並於 2026-12-29 推上 GitHub  
10. **書榜蝦皮排序（2026-12-29）** — 書榜預設依蝦皮已售排，每本書可連到蝦皮購買；已部屬 Vercel，並已推上 GitHub  
11. **新圖示與 Axiom community（2026-12-29）** — Axiom 改用金屬 A 圖示，同屆改名為 Axiom community；已部屬 Vercel，並已推上 GitHub  
12. **手機頁首 Axiom community 互動品牌（2026-12-29）** — 手機頁首品牌改成可點選單，含回到頂端、探索、書榜、回 Axiom；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
13. **探索頁學習工具金屬掃光（2026-12-29）** — 書榜、範文、考卷、今晚計畫加上金屬閃痕掃過；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
14. **探索頁書封停留放大（2026-12-29）** — 書榜前幾名書封滑鼠停留超過 1 秒後放大預覽；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
15. **學測對戰與意見回饋（2026-12-29）** — Axiom community 新增學測限時對戰與意見回饋表；已部屬 Vercel 與 Railway，已寫入本機 git，已推上 GitHub  
16. **社群帳號拿掉 @（2026-12-29）** — 貼文列與個人頁帳號不再顯示 `@`；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
17. **貼文列拿掉重複標籤（2026-12-29）** — 貼文不再重複顯示類型與書卡已有的科目；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
18. **首頁載入更多重新設計（2026-12-29）** — 「載入更多」改成顯示剩餘則數的膠囊按鈕；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
19. **首頁底部行動區對比加強（2026-12-29）** — 淺色模式深色玻璃面板改成較實的深色底，白字與次要按鈕更清楚；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
20. **側欄 Axiom community 改用 A 標誌（2026-12-29）** — 側欄與指令列的 Axiom community 改用 Axiom 標誌；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
21. **首頁套用金屬黑新版（2026-12-29）** — 首頁曾改成深色金屬版面；後來改成 Antigravity 風格開場，正式站目前是後者；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
22. **加載動畫改成金屬 A 標誌（2026-12-29）** — 換頁與資料載入改顯示金屬 A 標誌動畫與掃光骨架；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
23. **設定可切換英文介面（2026-12-29）** — 設定可選繁體中文或 English，介面導覽與主要頁面會跟著切換；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
24. **考場改名為學測試題（2026-12-29）** — 側欄、頁首、探索與設定入口改顯示學測試題；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
25. **首頁開場改成 Antigravity 風格（2026-12-29）** — 首頁開場改成淺色天空底、置中大標與膠囊按鈕，底部探出產品畫面；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
26. **首頁開場藍色緩緩流動（2026-12-29）** — 開場藍色光暈改成慢速流動；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
27. **本機更新部屬到正式站（2026-12-29）** — 上述本機前端更新已部屬到 Vercel 正式站；這次沒有新的後端程式；已寫入本機 git，已推上 GitHub  
28. **本機提交推上 GitHub（2026-12-29）** — 已把本機 git 提交推上 GitHub；已寫入本機 git，已推上 GitHub  
29. **首頁藍色可移動、視窗三色鍵與互動字母（2026-12-29）** — 首頁藍色可跟著游標移動，產品窗改用蘋果三色鍵並在滑過時放大，頁尾加上可互動的 AXIOM 大字母；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
30. **首頁其餘方框改成同一套視窗設計（2026-12-29）** — 工具卡、步驟卡與底部行動區改成與產品示意窗相同的深色視窗、三色鍵與滑過放大；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
31. **導覽登入鈕停止閃爍（2026-12-29）** — 頁首登入位置不再顯示會閃的載入骨架，改為先顯示登入；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
32. **首頁藍色背景改成明顯流動（2026-12-29）** — 藍色光暈改鋪滿整頁並加大流動幅度，背景位置也會漂移；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
33. **本機首頁更新部屬到正式站（2026-12-29）** — 上述本機前端更新已部屬到 Vercel 正式站；這次沒有新的後端程式；已寫入本機 git，已推上 GitHub  
34. **本機首頁提交推上 GitHub（2026-12-29）** — 已把本機 git 提交推上 GitHub；已寫入本機 git，已推上 GitHub  
35. **首頁三色鍵只留在產品示意窗（2026-12-29）** — 紅黃綠視窗鍵只留在開場產品示意窗，工具卡、步驟卡與底部行動區拿掉三色鍵；已部屬 Vercel，已寫入本機 git，已推上 GitHub  
36. **首頁三色鍵調整部屬到正式站（2026-12-29）** — 上述前端更新已部屬到 Vercel 正式站；這次沒有新的後端程式；已寫入本機 git，已推上 GitHub  
37. **首頁開場加上草寫進場動畫（2026-12-29）** — 進入首頁先播放白底開場，Axiom 圖示浮現後草寫 AXIOM COMMUNITY 並搭配咖啷聲，再 zoom in 到現有首頁；已部屬正式站，已寫入本機 git，已推上 GitHub  
38. **首頁拿掉右側捲軸（2026-12-29）** — 首頁與開場右側不再顯示灰色捲軸，頁面仍可捲動；已部屬正式站，已寫入本機 git，已推上 GitHub  
39. **載入動畫重新設計（2026-12-29）** — 載入改成 A 標誌搭配金屬弧線、繞行光點、呼吸光暈、掃光與細進度條；已部屬正式站，已寫入本機 git，已推上 GitHub  
40. **Axiom 金屬品牌動畫（2026-12-29）** — 載入改成金屬 A 輕轉、繞行光點、掃光與逐一亮起的 AXIOM 字母；首頁開場的 A 標誌加上浮現光暈與掃光；已部屬正式站，已寫入本機 git，已推上 GitHub  
41. **首頁草寫加快並避免裁切（2026-12-29）** — 開場草寫改成較小字級並加快書寫，拿掉過窄寬度上限與裁切，完整顯示 AXIOM COMMUNITY；已部屬正式站，已寫入本機 git，已推上 GitHub  
42. **頁首品牌滑過不再出現深色底（2026-12-29）** — 滑鼠放到頁首 AXIOM 品牌時不再出現深色背景；已部屬正式站，已寫入本機 git，已推上 GitHub  
43. **首頁過場改成 AXIOM COMMUNITY 品牌畫面（2026-12-29）** — 開場改成白底、置中 A 標誌與細線夾住的 AXIOM COMMUNITY，再 zoom in 進入首頁；已部屬正式站，已寫入本機 git，已推上 GitHub  
44. **更多頁改成分組卡片，側欄只留常用入口（2026-12-29）** — 左側只留首頁、探索、討論、書榜、更多、個人、設定；其餘入口改到更多頁的分組卡片；已部屬正式站，已寫入本機 git，已推上 GitHub  
45. **教學對話拿掉技術詳情（2026-12-29）** — 教學回覆下方不再顯示工具步驟、驗證狀態與 JSON；已部屬正式站，已寫入本機 git，已推上 GitHub  
46. **本機更新部屬到正式站（2026-12-29）** — 上述本機前端更新已部屬到 Vercel 正式站；這次沒有新的後端程式；已寫入本機 git，已推上 GitHub  
47. **Agent Workflow 架構規格 V2（2026-12-29）** — 完成第二輪架構規格：SQLite 佇列與 Lease 恢復、Role 介面、三層驗證、DAG 資料模型與 Context Budget；沒有改程式、沒有部署；已寫入本機 git，已推上 GitHub  
48. **Agent Workflow P0 引擎（2026-12-29）** — 完成 SQLite 佇列、Lease、Heartbeat、Checkpoint、暫停取消與行程崩潰恢復；只用假步驟、不呼叫 LLM；沒有部署；已寫入本機 git，已推上 GitHub  
49. **Agent Workflow P1 三角函數教材（2026-12-29）** — 完成 Role 介面、Context Budget 與 lesson_pack 分章生成；本機 Ollama 已產出教材範例；沒有做 P2 驗證、沒有前端、沒有部署；已寫入本機 git，已推上 GitHub  
50. **Agent Workflow P2 教材驗證（2026-12-29）** — 完成數學、結構、教學三層驗證與失敗章節局部重試；已攔截 P1 範例中的錯誤公式；沒有做 P3、沒有前端、沒有部署；已寫入本機 git，已推上 GitHub  
51. **Agent Workflow 部屬到正式站（2026-12-29）** — 把 P0／P1／P2 Workflow 部屬到 Railway；Postgres 佇列改用 `FOR UPDATE SKIP LOCKED`；正式站已確認 health、workflow 模板、Tutor 與 Solver；前端維持既有 Vercel 正式站；已寫入本機 git，已推上 GitHub  
52. **本機 Workflow 與前端更新推上 GitHub（2026-12-29）** — 已把 Workflow P0–P2、驗證、正式站部屬紀錄與前端更新寫入本機 git 並推上 GitHub；正式站維持既有 Vercel 與 Railway 部屬；已寫入本機 git，已推上 GitHub  
53. **社群與首頁載入加速（2026-12-30）** — 減少社群查詢與重複請求，壓縮書封，書榜先顯示 24 本，同一工作階段再次進入首頁時略過開場；已部屬正式站，已寫入本機 git，已推上 GitHub  
54. **載入動畫改成簡潔轉圈（2026-12-30）** — 載入改成靜態 A 標誌加細環轉動，拿掉光暈、軌道光點、掃光與字母進場；已部屬正式站，已寫入本機 git，已推上 GitHub  
55. **同屆動態補上更多示意貼文（2026-12-30）** — 新增 24 則示意同學貼文；正式站動態共 52 則，可再載入；已部屬正式站，已寫入本機 git，已推上 GitHub  
56. **本機載入加速、載入動畫與示意貼文部屬到正式站（2026-12-30）** — 後端部屬 Railway，前端部屬 Vercel；正式站已確認健康檢查、52 則貼文、載入更多、簡潔轉圈與書榜 24 本；已寫入本機 git，已推上 GitHub  
57. **書封不再被裁切（2026-12-30）** — 封面不再被文字列拉高後裁切，改為維持比例並完整顯示；已部屬正式站，已寫入本機 git，已推上 GitHub  
58. **教學確認題目框打字看得到（2026-12-30）** — 深色模式下確認題目框改為深色底配淺色字，打字不再幾乎看不見；已部屬正式站，已寫入本機 git，已推上 GitHub  
59. **更多頁卡片滑過有金屬閃痕（2026-12-30）** — 更多頁入口卡片滑過時加上金屬掃光；已部屬正式站，已寫入本機 git，已推上 GitHub  
60. **書封、教學打字與更多頁閃痕部屬到正式站（2026-12-30）** — 前端部屬 Vercel；正式站已確認書封完整顯示、教學確認框打字可見、更多頁滑過閃痕；已寫入本機 git，已推上 GitHub  
61. **範文改成知性題 01～04（2026-12-30）** — 原本 24 篇短練習文改成國寫知性題第一批四篇，主題為人工智慧、資訊判讀、社群媒體與刻板印象；已部屬正式站，已寫入本機 git，已推上 GitHub  
62. **範文補齊知性 24 與情意 24（2026-12-30）** — 同一份國寫高分素材庫補上知性題 05～24 與感性題 01～24，感性題放在情意分類，範文頁共 48 篇；本機已看過列表、分類與抽樣內頁；已部屬正式站，已寫入本機 git，已推上 GitHub  
63. **範文 48 篇部屬到正式站（2026-12-30）** — 前端部屬 Vercel；正式站已確認 48 篇列表、知性與情意分類、抽樣內頁與舊連結找不到；已寫入本機 git，已推上 GitHub  
64. **首頁底部 AXIOM 字母不再被切斷（2026-12-30）** — 頁尾巨大字母不再溢出頁底，背景也不再橫向切開；本機已看過完整字母與滑過浮起；已部屬正式站，已寫入本機 git，已推上 GitHub  
65. **首頁底部 AXIOM 字母修正部屬到正式站（2026-12-30）** — 前端部屬 Vercel；正式站已確認頁尾字母完整顯示；已寫入本機 git，已推上 GitHub  
66. **書封滑過放大（2026-12-30）** — 滑鼠放到書封上會在 0.3 秒內放大；本機已看過書榜、探索頁、首頁貼文書卡與書籍內頁；已部屬正式站，已寫入本機 git，已推上 GitHub  
67. **書封滑過放大部屬到正式站（2026-12-30）** — 前端部屬 Vercel；正式站已確認書榜、探索頁與書籍內頁滑過放大，停留 1 秒預覽仍可用；已寫入本機 git，已推上 GitHub  
68. **來訪與使用紀錄（2026-12-30）** — 開始記錄誰來過、訪客或登入、回訪日期、常用頁、停留與離開頁、裝置、語言與深淺色；意見回饋確認只存在資料庫、不會寄信；本機已看過站主摘要頁；已部屬正式站，已寫入本機 git，已推上 GitHub  
69. **首頁藍色背景接到頁尾（2026-12-30）** — 首頁藍色不再在頁尾淡成白底，AXIOM 字母回到同一塊藍底上；本機已看過電腦與手機的開頭、中段與頁尾；已部屬正式站，已寫入本機 git，已推上 GitHub  
70. **首頁藍色背景修正部屬到正式站（2026-12-30）** — 前端部屬 Vercel；正式站已確認電腦與手機頁尾字母後面是同一塊藍底；已寫入本機 git，已推上 GitHub  
71. **來訪與使用紀錄部屬到正式站（2026-12-30）** — 後端部屬 Railway；正式站已寫入來訪，站主可用查看碼打開使用紀錄頁；已寫入本機 git，已推上 GitHub  
72. **使用紀錄顯示來訪時間（2026-12-30）** — 原本只看得到日期或世界標準時間，現在每次來訪與回饋都顯示台灣時間，精確到分鐘，列表上限提高到 100 筆；已部屬 Railway 與 Vercel 正式站，已寫入本機 git，已推上 GitHub  
73. **修正學測試題連結並補齊使用紀錄（2026-12-31）** — 多數訪客都在用學測試題頁，因此修好 25 個打不開的模擬考連結、移除歷屆試題的無關檔案、歸位補考卷，並讓空白的考題討論頁可以直接發問；使用紀錄新增試題分類、考卷排行、來訪來源與更準的停留時間；已部屬正式站，已寫入本機 git，已推上 GitHub  
74. **試題修正與使用紀錄更新部屬到正式站（2026-12-31）** — 為了讓訪客用到修好的試題頁並開始收集新紀錄，後端部屬 Railway、前端部屬 Vercel；正式站已確認試題修正與來源記錄；已寫入本機 git，已推上 GitHub  
75. **修正解題驗證與發文表單（2026-12-31）** — 全站檢查發現答對的解題被標成「未通過」、拍照辨識回傳假內容、發文表單容易出錯，因此解題驗證只判讀明確的數學題並保留完整過程，暫時隱藏圖片上傳入口，題型改成選單、成績必填，並整理更多頁文字與重複的匿名標籤；已部屬正式站，已寫入本機 git，已推上 GitHub  
76. **解題驗證與發文表單修正部屬到正式站（2026-12-31）** — 為了讓使用者看到正確的解題驗證並用上修好的發文表單，後端部屬到 Railway、前端部屬到 Vercel；正式站已確認解題驗證、上傳入口隱藏與更多頁文字；已部屬正式站，已寫入本機 git，已推上 GitHub  
77. **新增編輯個人檔案與管理貼文（2026-12-31）** — 原本無法修改個人檔案或管理已發出的貼文，因此新增編輯個人檔案、編輯與刪除自己的貼文、刪除自己的留言，並讓個人頁列出較舊的貼文和收藏；已部屬正式站，已寫入本機 git，已推上 GitHub  
78. **編輯個人檔案與管理貼文部屬到正式站（2026-12-31）** — 為了讓使用者修改自己的個人檔案和貼文，後端部屬到 Railway、前端部屬到 Vercel；正式站已確認貼文讀取正常，新功能已上線且需要登入；已部屬到正式站，已寫入本機 git，已推上 GitHub  
79. **社群、使用紀錄與解題更新推上 GitHub（2026-12-31）** — 為了讓倉庫與正式站對得上，把範文、使用紀錄、試題修正、解題驗證與個人檔案及貼文編輯等更新寫入本機 git 並推上 GitHub；已部屬到正式站，已寫入本機 git，已推上 GitHub  

Note: timeline dates follow CHANGELOG / autonomous reports; remote git was compressed (large init + 2026-10-12 follow-up commits). Later 同屆 / Axiom community work was deployed to Vercel first, then pushed to GitHub on 2026-12-29. The 2026-12-29 interactive brand menu, learning-tool shine, book-cover hold preview, quiz battle, feedback form, handle display without `@`, simplified post tags, redesigned load-more button, and landing CTA contrast fix were deployed to Vercel on 2026-12-29; quiz and feedback were also deployed to Railway. These updates were pushed to GitHub on 2026-12-29. The 2026-12-29 sidebar Axiom community mark change, metallic-black landing redesign, metallic loading animation, language switch with English UI, exams rename to 學測試題, Antigravity-style landing opening, and slowly flowing landing blue were deployed to Vercel on 2026-12-29 and pushed to GitHub. The 2026-12-29 pointer-follow landing blue, Apple traffic-light window controls, hover enlarge on the product window and icons, interactive AXIOM footer letters, matching window treatment for the remaining landing cards, nav login flash fix, and stronger full-page landing blue flow were deployed to Vercel on 2026-12-29 and pushed to GitHub. The 2026-12-29 change that keeps traffic-light window controls only on the product mock window was deployed to Vercel on 2026-12-29 and pushed to GitHub. The 2026-12-29 landing intro, hidden landing scrollbar, loading animation redesign, metallic brand animation, faster cursive, header brand hover fix, AXIOM COMMUNITY lockup transition, more-page grouped cards with slimmer sidebar, and tutor technical-details removal were deployed to Vercel on 2026-12-29 and pushed to GitHub. The 2026-12-29 Agent Workflow architecture spec V2 was written locally and pushed to GitHub. The 2026-12-29 Agent Workflow P0 engine, P1 lesson_pack, and P2 verifier were implemented locally, deployed to Railway on 2026-12-29, and pushed to GitHub. The 2026-12-30 community and landing load-speed work, the simpler loading animation, and the extra demo posts were deployed to Railway and Vercel on 2026-12-30. They are not committed and not pushed to GitHub. The 2026-12-30 book-cover crop fix, the tutor confirmation-box contrast fix, and the more-page hover shine were deployed to Vercel on 2026-12-30. They are not committed and not pushed to GitHub. The 2026-12-30 essay replacement with 24 intellectual and 24 emotional essays was deployed to Vercel on 2026-12-30. It is not committed and not pushed to GitHub. The 2026-12-30 landing footer AXIOM letters overflow fix was deployed to Vercel on 2026-12-30. It is not committed and not pushed to GitHub. The 2026-12-30 book-cover hover enlarge was deployed to Vercel on 2026-12-30. It is not committed and not pushed to GitHub. The 2026-12-30 visit and usage tracking was deployed to Railway on 2026-12-30. Production is recording visits, and the owner usage page can be opened with the view key. It is not committed and not pushed to GitHub. The 2026-12-30 landing blue background fix that keeps the wash continuous behind the footer AXIOM letters was deployed to Vercel on 2026-12-30. It is not committed and not pushed to GitHub. The 2026-12-30 change that shows Taipei visit times on the usage page was deployed to Railway and Vercel on 2026-12-30. It is not committed and not pushed to GitHub. The 2026-12-31 exam page fixes and usage tracking update were deployed to Railway and Vercel on 2026-12-31. They are not committed and not pushed to GitHub.
