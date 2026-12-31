# Axiom Changelog

## 社群、使用紀錄與解題更新推上 GitHub — 2026-12-31

### Goal
把 12 月 30 日以來已部屬的更新寫進本機 git 並推上 GitHub，讓倉庫與正式站對得上。

### Changes
- 已寫入本機 git：`aa94e3d` `feat: ship profile and post editing, usage tracking, and solver fixes`
- 已推上 GitHub：`https://github.com/jasoncccc1029-ctrl/axiom`
- 已部屬到正式站，正式站維持這次的 Vercel 與 Railway 部屬
- 本機除錯筆記與暫存抓取檔沒有納入這次提交

---

## 編輯個人檔案與管理貼文部屬到正式站 — 2026-12-31

### Goal
讓正式站使用者可以修改自己的個人檔案，並編輯或刪除自己的貼文。

### Changes
- 後端部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 正式站資料庫已加上編輯時間欄位，貼文與公開頁讀取正常，新的編輯功能需要登入才能使用
- 新功能已包含在正式站程式中；為避免留下測試內容，沒有在正式站實際發文或修改資料
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 新增編輯個人檔案與管理貼文 — 2026-12-31

### Goal
使用者原本無法在社群頁面修改個人檔案，貼文發出後也不能編輯或刪除，個人頁還會漏掉較舊的貼文和收藏。

### Changes
- 個人頁和自己的公開頁新增「編輯個人檔案」，可修改名字、年級、縣市和自我介紹
- 自己的貼文新增「編輯」和「刪除」選單；編輯過的貼文標示「已編輯」，主題和匿名設定發布後固定不變
- 自己的留言可以刪除，別人的回覆會保留；刪除貼文或留言前都會先確認
- 修正被收藏的貼文在正式資料庫可能無法刪除的問題
- 個人頁直接讀取自己的貼文和收藏，不再只從全站最新 80 則裡找
- 公開頁的貼文數不再計入匿名或被隱藏的貼文
- 本機瀏覽器已確認編輯個人檔案、編輯與刪除貼文、刪除留言和收藏列表
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 解題驗證與發文表單修正部屬到正式站 — 2026-12-31

### Goal
讓正式站使用者看到正確的解題驗證結果，並用上修好的發文表單與文字。

### Changes
- 後端部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 正式站已確認方程式解題顯示「已驗證」與完整過程、解題頁和教學頁的上傳入口已隱藏、更多頁文字已更新
- 發文表單的修正已包含在正式站程式中；為避免留下測試內容，沒有在正式站實際發文
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 修正解題驗證與發文表單 — 2026-12-31

### Goal
全站檢查發現：解題答對也會被標成「未通過」、拍照辨識在正式站回傳測試用的假內容、考題題型自由輸入容易被拒絕、成績留空會記成 0，另外還有開發用語和重複標籤。

### Changes
- 解題驗證只檢查能明確判讀的數學題（四則運算、單一未知數方程式、二次函數頂點、因式分解、展開、微分），其他題目標示「尚無法驗證」
- 解題頁保留 AI 的完整解題過程；AI 答案和驗算結果不同時會提示
- 沒有可用的圖片辨識時，隱藏解題頁與教學頁的上傳入口，教材上傳只接受 PDF；接上可用的辨識後會自動恢復
- 考題發問的題型改成選單
- 成績分享必須填寫級分才能送出
- 更新更多頁的說明文字，移除匿名貼文重複的「匿名」標籤
- 本機瀏覽器已確認解題、發文、匿名貼文、更多頁與上傳入口
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 試題修正與使用紀錄更新部屬到正式站 — 2026-12-31

### Goal
讓正式站訪客用到修好的學測試題頁，並開始收集考卷點擊與來訪來源。

### Changes
- 後端部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 正式站健康檢查正常，資料庫已加上新欄位，舊的試題頁瀏覽已歸到「學測試題」
- 正式站已確認模擬考分組、無關檔案移除、考題討論入口與返回流程，新的來訪已記錄來源
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 修正學測試題連結並補齊使用紀錄 — 2026-12-31

### Goal
約九成來訪落在學測試題頁，但部分模擬考連結打不開、歷屆試題混入無關檔案，「去考題討論」也通往空頁。原本的使用紀錄看不出大家打開哪份考卷、從哪裡來，停留時間也容易漏記或多算。

### Changes
- 模擬考 25 個被當成檔案的雲端子資料夾，改成直接列出裡面的 67 個檔案，並依子資料夾分組；長檔名會換行
- 3 個沒有副檔名的圖片補上正確格式；更新雲端清單的腳本會展開子資料夾，讀取失敗時保留舊清單
- 歷屆試題移除 19 個年度裡的 76 筆無關檔案（資通安全政策、商標專區、英聽常見問題）
- 91、92 年國文補考從錯放的自然科移回正確年度的國文
- 沒有考題討論時，入口改為邀請發問；考題討論頁加上發問按鈕、返回試題頁，並列出社群裡的其他提問
- 發問時自動帶入年度與科目，登入後回到原本的發問畫面；載入失敗可重新載入
- 使用紀錄把學測試題獨立成一類，舊紀錄也一併重新分類
- 新增打開的考卷排行與來訪來源；來源只記錄網域或 utm_source
- 停留時間只計算畫面開著的時間，閒置 5 分鐘暫停，切走畫面時立即回報；離開超過 30 分鐘算新的一次來訪
- 本機已用手機尺寸確認試題列表、模擬考分組、登入後發問與使用紀錄頁
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 使用紀錄顯示來訪時間 — 2026-12-30

### Goal
「哪一天回來」原本只有日期，「最近來訪」的時間是世界標準時間，不容易看出訪客幾點幾分來過。

### Changes
- 「哪一天回來」在日期後面列出每次來訪的起訖時間，精確到分鐘
- 「最近來訪」改用同樣的台灣時間格式，回饋也加上送出時間
- 已經記下的來訪也會顯示時間
- 兩份列表上限從 40 筆提高到 100 筆；來訪天數相同時，最近來過的排前面
- 後端部屬到 Railway，前端部屬到 Vercel；正式站已確認每位訪客都有來訪時間
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 來訪與使用紀錄部屬到正式站 — 2026-12-30

### Goal
讓正式站開始記錄來訪，並讓站主能用查看碼打開使用紀錄頁。

### Changes
- 後端部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 正式站已設定查看碼
- 正式站健康檢查正常，書榜 API 正常
- 正式站已寫入來訪，`/internal/usage` 可用查看碼看到來訪人數、常用頁、離開頁、裝置、語言與深淺色
- 錯誤查看碼仍無法讀取
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁藍色背景修正部屬到正式站 — 2026-12-30

### Goal
把本機已完成的首頁藍色背景修正放到正式站。

### Changes
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 這次沒有新的後端程式；正式站 API 健康檢查正常
- 正式站已看過電腦與手機的首頁開頭、中段與頁尾，AXIOM 字母後面是同一塊藍底
- 這次前端部屬也帶上了來訪紀錄畫面；正式站 API 還沒有來訪寫入，所以正式站仍不會留下使用紀錄
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁藍色背景接到頁尾 — 2026-12-30

### Goal
首頁藍色背景在頁尾被橫向切開，AXIOM 字母落在偏白的底色上。要讓整頁藍色接到字母後面。

### Changes
- 首頁底色改成整頁淺藍，頁尾不再淡成白底
- 深色模式不再蓋掉首頁的淺色底
- 頁尾列改回透明，字母仍可滑過浮起
- 本機已看過電腦與手機的首頁開頭、中段與頁尾字母
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 來訪與使用紀錄 — 2026-12-30

### Goal
要知道誰來過、訪客還是登入、哪一天回來、常用哪一頁、停留多久、從哪一頁離開，以及裝置、語言、深淺色。也要知道意見回饋寄到哪裡。

### Changes
- 網站開始記錄來訪：訪客或登入、回訪日期、教學／解題／社群／書榜／範文等頁面、停留時間、離開頁、手機或電腦、介面語言、深色或淺色
- 資料存在自己的資料庫，不送到第三方
- 站主可用查看碼打開 `/internal/usage` 看摘要與全部回饋
- 意見回饋原本就只寫進資料庫 `feedback_notes`，不會寄到信箱；送出的人只能看到自己的紀錄
- 本機已看來訪寫入、常用頁、離開頁，以及站主頁的回饋列表
- 前端部屬時已帶上追蹤畫面
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 書封滑過放大 — 2026-12-30

### Goal
滑鼠放到書封上時，要有放大的感覺，動畫 0.3 秒。

### Changes
- 書封滑過時以 0.3 秒放大，並加上較深的陰影
- 書榜前三名的名次圓標維持在放大書封上方
- 探索頁書列上下留白加大，放大時比較不容易被裁切
- 原本停留 1 秒的放大預覽仍可用
- 本機已看過書榜、探索頁、首頁貼文書卡與書籍內頁的滑過放大
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 書封滑過放大部屬到正式站 — 2026-12-30

### Goal
把本機已完成的書封滑過放大放到正式站。

### Changes
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 這次沒有新的後端程式；正式站 API 健康檢查正常
- 正式站已看過書榜、探索頁與書籍內頁的滑過放大，停留 1 秒的放大預覽仍可用
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁底部 AXIOM 字母修正部屬到正式站 — 2026-12-30

### Goal
把本機已完成的頁尾字母切斷修正放到正式站。

### Changes
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 這次沒有新的後端程式；正式站 API 健康檢查正常
- 正式站已看過頁尾 AXIOM 字母完整顯示，沒有再被橫向切開
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁底部 AXIOM 字母不再被切斷 — 2026-12-30

### Goal
首頁底部巨大 AXIOM 字母看起來被橫向切開，上半與下半落在不同底色上。要把字母完整放回同一塊背景裡。

### Changes
- 字母行高與上下留白加大，字本身不再溢出頁面底部
- 首頁底色接到字母下方，避免出現一條切開的色帶
- 本機已看過頁尾字母完整顯示，滑過仍會浮起
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 範文 48 篇部屬到正式站 — 2026-12-30

### Goal
把本機已完成的知性題 24 篇與情意題 24 篇放到正式站，取代原本的短練習文。

### Changes
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 這次沒有新的後端程式；正式站 API 健康檢查正常
- 正式站已看過 48 篇列表、知性與情意分類、隱私題與沒有掌聲的日子內頁、最後一篇會回到第一篇，以及舊連結找不到
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 範文補齊知性 24 與情意 24 — 2026-12-30

### Goal
先前只放了知性題 01～04。同一份國寫高分素材庫還有知性題 05～24 與感性題 01～24，要把 48 篇都放進範文頁。感性題沿用既有的情意分類。

### Changes
- 範文頁改成知性題 24 篇、情意題 24 篇，共 48 篇
- 知性題涵蓋人工智慧、競爭合作、隱私、教育、公平與選擇等題目
- 情意題涵蓋沒有掌聲的日子、時間倒流、告別、等待、低潮與相遇等題目
- 設定頁說明改成知性與情意高分寫作素材；搜尋提示改成人工智慧、掌聲
- 本機已看過 48 篇列表、知性與情意分類、隱私題與沒有掌聲的日子內頁、最後一篇會回到第一篇，以及舊連結找不到
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 範文改成知性題 01～04 — 2026-12-30

### Goal
原本範文頁是 24 篇短練習文。改成 116 學測國寫高分素材庫第一批，先完成知性題 01～04，每篇約 700～800 字。

### Changes
- 拿掉原本 24 篇範文，改放知性題 01～04
- 主題分別是人工智慧、資訊判讀、社群媒體與刻板印象
- 四篇字數約 762、795、767、778 字，並附核心論證與考場轉化方向
- 設定頁範文說明改成知性題高分寫作素材；搜尋提示改成人工智慧、標籤
- 本機已看過列表、四篇內頁、舊連結找不到，以及情意分類目前沒有文章
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 書封、教學打字與更多頁閃痕部屬到正式站 — 2026-12-30

### Goal
把已在本機完成的書封完整顯示、教學確認框打字可見，以及更多頁滑過金屬閃痕放到正式站。

### Changes
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 這次沒有新的後端程式；正式站 API 健康檢查正常
- 正式站已看過書榜封面維持 3:4 並完整顯示、教學確認框深色模式打字看得到、更多頁學測試題卡片滑過有金屬閃痕
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 更多頁卡片滑過有金屬閃痕 — 2026-12-30

### Goal
更多頁的學測試題、書榜等卡片滑鼠經過時沒有金屬閃痕。探索頁學習工具已有這效果，更多頁入口也要在滑過時閃一次。

### Changes
- `/tongjie/more` 的入口卡片加上斜向金屬掃光
- 滑過、鍵盤焦點或按下時閃一次；更多頁卡片較多，所以平常不會輪流自動閃
- 淺色與深色都有對應亮度；減少動態效果時關閉掃光
- 本機已看過深色與淺色的學測試題卡片閃痕，並確認仍可點進學測試題
- 探索頁學習工具維持原本的自動掃光與滑過再閃
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 教學確認題目框打字看得到 — 2026-12-30

### Goal
深色模式下，上傳題目圖後出現的確認框是白底，字卻沿用深色模式的白字，打字幾乎看不見。讓確認框在淺色與深色模式都能清楚看到輸入內容。

### Changes
- 確認題目框改為明確指定文字、游標與提示文字顏色
- 深色模式改為深色底配淺色字，淺色模式維持白底深色字
- 本機已在教學頁上傳圖片後，於深色與淺色模式打字確認看得到
- 解題頁與登入頁的輸入框在深色模式下也可看見字
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 書封不再被裁切 — 2026-12-30

### Goal
書榜、書籍頁與討論串裡的封面被拉高後左右裁掉，看起來像切到。讓封面維持原本比例並顯示完整畫面。

### Changes
- 封面不再跟著文字列被拉高，維持 3:4
- 封面改為完整顯示，正方形商品圖也不再裁掉上下
- 封面改為直接載入，避免延遲載入時只看到空白框
- 本機已看過書榜列表、書籍頁、探索頁前幾名與討論串書卡
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 本機載入加速、載入動畫與示意貼文部屬到正式站 — 2026-12-30

### Goal
把已在本機完成的社群載入加速、簡潔載入動畫與更多示意貼文放到正式站。

### Changes
- 後端部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 前端部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 正式站健康檢查正常；貼文由 28 則變成 52 則
- 正式站已看過動態載入更多、簡潔轉圈樣式、書榜先顯示 24 本與再看 24 本
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 同屆動態補上更多示意貼文 — 2026-12-30

### Goal
動態原本大約 29 則，載入完就到底。補上更多示意同學的貼文，讓打卡、提問、學長姐與書榜討論可以繼續往下看。

### Changes
- 新增 24 則示意貼文，涵蓋國文、英文、數學、社會、自然、心情與升學
- 動態現在共 53 則；先顯示 20 則，之後可再載入兩次
- 打卡、提問、學長姐分頁與單則留言都已在本機看過
- 這些帳號仍標示為示意，不計入真實分數
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 載入動畫改成簡潔轉圈 — 2026-12-30

### Goal
原本的載入動畫疊了光暈、軌道光點、掃光與字母進場，看起來太重。改成較短、較乾淨的等待畫面。

### Changes
- 載入改成靜態 A 標誌，外圈一條細環轉動，下方只留載入文字
- 拿掉呼吸光暈、繞行光點、金屬掃光、AXIOM 字母逐一亮起與進度掃光
- 載入更多改用同一套精簡轉圈
- 本機已看過淺色與深色動態載入、進度頁載入、載入更多與書榜骨架
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 社群與首頁載入加速 — 2026-12-30

### Goal
正式站社群頁載入偏慢。減少資料庫來回、重複請求與過大封面，讓討論串、書榜與首頁更快出現內容。

### Changes
- 貼文查詢改為一次載入作者、書本與按讚／留言數；匿名讀取快取 20 秒，寫入後清除
- Postgres 連線加上 `pool_pre_ping` 與連線回收
- 前端社群 GET 合併進行中的相同請求，並快取 20 秒；右側欄改讀倒數資料，不再重打首頁彙總
- Next 代理對匿名貼文、書榜、倒數快取 15 秒
- 書榜先顯示 24 本，封面壓到最寬 480、JPEG 品質 78；302 張封面由 45.39 MB 降到 15.30 MB
- 同一工作階段再次進入首頁時略過開場動畫
- 本機已驗證討論串、分頁、載入更多、書榜篩選、書籍詳情、倒數頁與首頁略過開場
- 已部屬到正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 本機 Workflow 與前端更新推上 GitHub — 2026-12-29

### Goal
把已部屬的 Workflow、驗證與前端更新寫進本機 git，並推上 GitHub，讓倉庫與正式站對得上。

### Changes
- 已寫入本機 git：`8e07f71` `feat: ship recoverable lesson workflow and landing polish`
- 已推上 GitHub：`https://github.com/jasoncccc1029-ctrl/axiom`
- 正式站維持既有 Vercel 與 Railway 部屬
- 本機除錯筆記與暫存抓取檔沒有納入這次提交

---

## Agent Workflow 部屬到正式站 — 2026-12-29

### Goal
把已驗收的 P0／P1／P2 Workflow 放到正式站，讓 Railway 後端也能跑 `/api/workflows`，同時不改 Tutor / Solver。

### Changes
- 後端部屬到 Railway：`https://axiom-api-production-f4e2.up.railway.app`
- 正式站 Postgres 任務佇列改用 `FOR UPDATE SKIP LOCKED`；本機 SQLite 仍用 `BEGIN IMMEDIATE`
- 正式站已確認 health、`p0_probe`、30 步 `lesson_pack` 模板、Tutor 與 Solver
- 前端部屬維持既有 Vercel 正式站：`https://axiom-seven-zeta.vercel.app`；教學對話沒有技術詳情，更多頁仍是分組卡片
- 已部屬到正式站
- 已寫入本機 git
- 已寫上 GitHub

---

## Agent Workflow P2 教材驗證 — 2026-12-29

### Goal
在既有 lesson_pack 上建立三層驗證，攔截錯誤公式與不完整章節，而不是再增加更多 Agent。

### Changes
- 新增 Mathematical Verifier：從教材抽取 math_claims，經 SafeSympyParser 與 SymPy 驗證，結果為 VERIFIED / FAILED / NOT_VERIFIABLE
- 新增 Structural Verifier：用確定性規則檢查學習目標、例題題目／解題過程／答案、章節完整性與 Markdown 結構
- 新增 Pedagogical Critic：沿用既有 Provider 與 Context Budget Manager；不能覆蓋數學 FAILED
- lesson_pack 改為 content → math_verify → structural_verify → critic → assemble → final_verify → deliver
- 數學或 Critic 失敗只重做該章；每個 Step 最多 2 次
- 交付條件：結構通過、數學無 FAILED、Critic 為 pass 或 pass_with_warnings；NOT_VERIFIABLE 可交付但必須標示
- 已用 P1 真實 Ollama 教材證明錯誤公式會被攔截
- 沒有做 P3 SVG，沒有前端，沒有部署
- 已寫入本機 git
- 已寫上 GitHub

---

## Agent Workflow P1 三角函數教材 — 2026-12-29

### Goal
做出第一個真正的 AI Workflow：用 Role 介面與 Context Budget，分章生成高中數學三角函數教材。

### Changes
- 實作標準 Role 介面：`get_context_requirements` / `execute` / `validate` / `retry`
- 新增 Context Budget Manager；Ollama Workflow 使用獨立 640 輸出上限，Tutor 仍維持 384
- 新增 `lesson_pack` 模板：understand → plan → research → 分章 content → assemble → deliver
- Research 只使用內建課綱與本地教材
- 失敗只重試該 Step；已成功且 input_hash 相同的章節不重寫
- 修正 `test_agent_run_and_trace_api_are_service_driven` 的 mock，使其對準實際 Tutor 呼叫路徑
- 本機已用 Ollama 產出一份三角函數教材範例
- 沒有做 P2 Verifier，沒有前端，沒有部署
- 已寫入本機 git
- 已寫上 GitHub

---

## Agent Workflow P0 引擎 — 2026-12-29

### Goal
先把可恢復的 Workflow 骨架跑起來：SQLite 佇列、Lease、Heartbeat、Checkpoint、暫停取消與行程崩潰恢復。這階段只用假步驟，不呼叫 LLM。

### Changes
- 新增 Workflow 資料表與 `011_agent_workflow` migration
- SQLite 啟用 WAL 與 busy timeout
- 單一 in-process Worker；Heartbeat 與步驟執行分開，阻塞工作放到 thread
- Artifact、額度帳本、Delivery 使用資料庫唯一鍵
- 新增 `/api/workflows`，不改 `/api/agent/run` 與 `/api/problems/solve`
- 測試含強制終止 FastAPI 後重啟恢復
- 沒有部署
- 已寫入本機 git
- 已寫上 GitHub

---

## Agent Workflow 架構規格 V2 — 2026-12-29

### Goal
把 AXIOM 從單回合 Tutor 推進到可恢復、可驗證的 Agent Workflow 前，先完成第二輪架構規格，避免直接改程式。

### Changes
- 新增 `docs/AXIOM_AGENT_WORKFLOW_V2.md`：SQLite 任務佇列、Lease 恢復、Role 介面、三層驗證、DAG 資料模型、Context Budget、狀態機與 P0–P5 路線
- 這次沒有改前後端程式，沒有新增資料表，沒有部署
- 已寫入本機 git
- 已寫上 GitHub

---

## 本機更新部屬到正式站 — 2026-12-29

### Goal
把尚未上線的首頁、載入、社群更多頁與教學對話更新放到網路上，讓正式站看得到。

### Changes
- 前端部屬到 Vercel 正式站：`https://axiom-seven-zeta.vercel.app`
- 正式站已看過教學對話不再出現技術詳情、更多頁分組卡片與精簡側欄、學測試題、首頁、登入註冊切換
- 這次沒有新的後端程式，Railway 維持原正式站
- 已寫入本機 git
- 已寫上 GitHub

---

## 教學對話拿掉技術詳情 — 2026-12-29

### Goal
教學回覆下方不要再出現工具步驟、驗證狀態與 JSON 這類技術詳情。

### Changes
- 教學對話不再顯示「技術詳情」
- 回覆內容、模型名稱，以及需要時的對錯標記仍保留
- 本機已看過既有斜率對話、新對話送出「你好」後的回覆，以及解題頁
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 更多頁改成分組卡片，側欄只留常用入口 — 2026-12-29

### Goal
更多頁的入口要比較精緻，左側導覽不要再塞太多項目。

### Changes
- 左側只留首頁、探索、討論、書榜、更多、個人、設定
- 資源、學測試題、讀書會、對戰、挑戰、熱門改從更多頁進入
- 更多頁改成分組卡片：學習、一起準備、練習、社群、其他，每張卡有圖示、標題與說明
- 進入次要頁時，側欄的更多會保持選取
- 本機已看過更多頁分組卡片、精簡側欄、學測試題、書榜、討論、學測對戰，以及手機個人頁的更多入口
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 首頁過場改成 AXIOM COMMUNITY 品牌畫面 — 2026-12-29

### Goal
首頁過場動畫改成參考畫面：白底、置中 A 標誌，下方細線夾著 AXIOM COMMUNITY。

### Changes
- 開場不再草寫，改成白底品牌過場
- 角落加上淡灰色曲線，標誌浮現後出現「— AXIOM COMMUNITY —」
- 停留後再 zoom in 進入現有首頁；點一下或按 Escape 可略過
- 本機已看過過場品牌畫面、手機寬度、zoom in 後首頁、開始學習、登入註冊切換與 Axiom community
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 頁首品牌滑過不再出現深色底 — 2026-12-29

### Goal
滑鼠放到頁首 AXIOM 品牌時，不要再出現深色背景。

### Changes
- 首頁頁首品牌滑過時不再套用導覽連結的深色底
- 品牌仍可點回首頁，其他導覽連結維持原本滑過樣式
- 本機已看過首頁品牌滑過、登入頁品牌、登入註冊切換與 Axiom community
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 首頁草寫加快並避免裁切 — 2026-12-29

### Goal
開場草寫 AXIOM COMMUNITY 要寫得更快，字比較小、比較優美，而且筆畫與花體不要被切到。

### Changes
- 草寫改成較小字級，桌機最大約 34px，手機約 22px
- 書寫時間從約 2.4 秒縮到約 0.64 秒，寫完後較快進入 zoom in
- 拿掉過窄的字寬上限，並加大上下左右留白，避免 Great Vibes 花體被 clip-path 切到
- 寫完後拿掉裁切與筆尖，完整顯示 AXIOM COMMUNITY
- 本機已看過開場書寫、完整草寫、手機寬度、zoom in 後首頁、開始學習與登入註冊切換
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## Axiom 金屬品牌動畫 — 2026-12-29

### Goal
做一段更有 Axiom 感覺的品牌動畫，讓開場與載入都更有金屬標誌的動態。

### Changes
- 載入時金屬 A 會輕輕轉動，外圈有繞行光點，標誌上有掃光
- AXIOM 字母會逐一亮起，下方有來回移動的光線
- 首頁開場的 A 標誌改成從模糊中浮現，並加上光暈與金屬掃光，之後仍寫出 AXIOM COMMUNITY 再 zoom in
- 載入更多仍用精簡版標誌動畫
- 本機已看過淺色與深色載入、首頁開場、解題、動態、登入註冊切換與 Axiom community
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 載入動畫重新設計 — 2026-12-29

### Goal
換頁與資料載入時的動畫要更清楚、更有 Axiom 的感覺。

### Changes
- 載入動畫改成 A 標誌搭配金屬弧線、繞行光點、呼吸光暈與掃光
- 下方加上 AXIOM 字樣與來回移動的細進度條
- 載入更多改用同一套精簡版標誌軌道
- 淺色、深色與首頁都會跟著目前畫面調整顏色
- 本機已看過淺色與深色載入、教學頁載入、動態、載入更多、解題、首頁、登入註冊切換與 Axiom community
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 首頁拿掉右側捲軸 — 2026-12-29

### Goal
首頁與開場右側不要再出現灰色捲軸側條，畫面維持滿版。

### Changes
- 首頁與開場隱藏右側捲軸
- 頁面仍可用滾輪、觸控與鍵盤捲動
- 本機已看過開場、首頁捲動、開始學習、登入註冊切換與 Axiom community
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 首頁開場加上草寫進場動畫 — 2026-12-29

### Goal
進入首頁時先播放沉浸式開場：白底、Axiom 圖示、草寫 AXIOM COMMUNITY 與咖啷聲，再 zoom in 到現有首頁。

### Changes
- 首頁進入時先出現白底開場，Axiom 圖示浮現後以草寫寫出 AXIOM COMMUNITY
- 圖示出現、每個字母寫出與寫完時播放咖啷聲
- 寫完後 zoom in 進入現有淺藍色首頁；點一下或按 Escape 可略過
- 系統若開啟減少動態效果，會直接進入首頁
- 本機已看過開場書寫、zoom in、開始學習、登入註冊切換與 Axiom community
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 首頁三色鍵調整部屬到正式站 — 2026-12-29

### Goal
把首頁三色鍵只留在產品示意窗的更新放到網路上，讓正式站看得到。

### Changes
- 前端部屬到 Vercel 正式站：`https://axiom-seven-zeta.vercel.app`
- 正式站已看過產品示意窗三色鍵、工具卡、步驟卡、底部行動區、教學頁、登入頁與 Axiom community
- 這次沒有新的後端程式，Railway 維持原正式站
- 已寫入本機 git
- 已寫上 GitHub

---

## 首頁三色鍵只留在產品示意窗 — 2026-12-29

### Goal
紅黃綠視窗鍵只留在開場的產品示意窗，其他方框不再重複出現。

### Changes
- 產品示意窗左上角仍保留蘋果三色鍵
- 工具卡、步驟卡與底部行動區拿掉三色鍵，只留標題列
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已寫上 GitHub

---

## 本機首頁提交推上 GitHub — 2026-12-29

### Goal
把已部屬到正式站的首頁更新寫上 GitHub，讓遠端倉庫與正式站進度一致。

### Changes
- 已推上 GitHub：`https://github.com/jasoncccc1029-ctrl/axiom`
- 包含首頁藍色流動、視窗三色鍵、深色方框、頁尾互動字母與登入鈕修正
- 正式站先前已部屬到 Vercel；這次是把同一批程式寫上 GitHub
- 已寫入本機 git
- 已推上 GitHub

---

## 本機首頁更新部屬到正式站 — 2026-12-29

### Goal
把目前本機已完成的首頁互動、方框設計、登入鈕與藍色流動放到網路上，讓正式站看得到。

### Changes
- 前端部屬到 Vercel 正式站：`https://axiom-seven-zeta.vercel.app`
- 正式站已看過首頁藍色流動、蘋果三色鍵、深色視窗方框、頁尾 AXIOM 字母、登入鈕、教學頁與 Axiom community
- 這次沒有新的後端程式，Railway 維持原正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁藍色背景改成明顯流動 — 2026-12-29

### Goal
首頁藍色背景看起來沒有流動，要讓整頁藍色都能看出在慢慢移動。

### Changes
- 藍色光暈改鋪滿整頁，不再只停在開場區塊
- 加大流動幅度與藍色濃度，背景位置也會跟著漂移
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 導覽登入鈕停止閃爍 — 2026-12-29

### Goal
頁首「開始學習」旁邊的登入位置一直閃爍，要改成穩定顯示。

### Changes
- 登入位置不再顯示會閃的載入骨架
- 尚未確認登入前先顯示「登入」，確認後若已登入再改成「總覽」
- 登入狀態查詢超過 4 秒會結束等待，避免骨架一直停住
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁其餘方框改成同一套視窗設計 — 2026-12-29

### Goal
產品示意窗的深色視窗樣式很好，要把首頁其他方框也做成同一套。

### Changes
- 三個工具卡、三個步驟卡與底部行動區都改成深色視窗
- 每張方框都有紅、黃、綠三色鍵與標題列
- 滑鼠放到這些方框會放大，三色鍵也會跟著放大
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁藍色可移動、視窗三色鍵與互動字母 — 2026-12-29

### Goal
讓首頁藍色背景可以跟著游標移動，產品示意窗改成蘋果視窗按鈕，滑過時放大，並在頁尾放上可互動的大字母。

### Changes
- 首頁藍色光暈會緩緩流動，也會跟著滑鼠位置移動
- 產品示意窗左上角改成紅、黃、綠三色視窗鍵
- 滑鼠放到產品示意窗會放大；導覽 A 標誌、主題圖示、三色鍵與提示圓點也會放大
- 頁尾加上巨大 AXIOM 字母，滑過或靠近時會浮起、傾斜
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 本機提交推上 GitHub — 2026-12-29

### Goal
把已寫入本機 git 的更新推上 GitHub，讓遠端倉庫與正式站進度一致。

### Changes
- 已推上 GitHub：`https://github.com/jasoncccc1029-ctrl/axiom`
- 包含學測對戰、意見回饋、首頁開場、英文介面、加載動畫與學測試題改名等本機提交
- 正式站先前已部屬到 Vercel；這次是把同一批程式寫上 GitHub
- 已寫入本機 git
- 已推上 GitHub

---

## 本機更新部屬到正式站 — 2026-12-29

### Goal
把目前本機已完成的首頁開場與介面更新放到網路上，讓正式站看得到。

### Changes
- 前端部屬到 Vercel 正式站：`https://axiom-seven-zeta.vercel.app`
- 正式站已看過首頁開場、流動藍色、開始學習、先解一題、學測試題、設定語言切換
- 這次沒有新的後端程式，Railway 維持原正式站
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁開場藍色緩緩流動 — 2026-12-29

### Goal
開場的藍色底要慢慢流動，看起來像天空在動。

### Changes
- 首頁開場的藍色光暈改成兩層慢速流動
- 整頁淺藍底也會慢慢換位置
- 本機已看過桌機與手機開場，藍色會持續移動
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁開場改成 Antigravity 風格 — 2026-12-29

### Goal
首頁開場改成像 Google Antigravity 那樣：淺色天空底、置中大標、膠囊按鈕，以及底部探出的產品畫面。

### Changes
- 首頁開場改成淺藍色漸層、置中公告膠囊、大字主標「先讀懂你，再教你。」
- 主按鈕改成黑色膠囊「開始學習」，旁邊是「先解一題」
- 開場下方探出深色產品畫面，往下捲仍可看教學、解題與 Axiom community
- 英文介面同步套用同一開場
- 本機已看過桌機與手機開場、英文開場，以及開始學習、先解一題、社群公告入口
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 考場改名為學測試題 — 2026-12-29

### Goal
考場這個入口改叫學測試題，名稱直接對上頁面內容。

### Changes
- 側欄、頁首、探索頁學習工具與設定入口都改顯示「學測試題」
- 英文介面同步改為 GSAT papers
- 本機已看過學測試題頁、展開側欄、探索頁與設定入口
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie/exams`
- 已寫入本機 git
- 已推上 GitHub

---

## 設定可切換英文介面 — 2026-12-29

### Goal
設定頁可以改語言，並提供英文版介面。

### Changes
- Axiom community 設定與學習端設定都可選繁體中文或 English
- 語言選擇會記在這台裝置，重新整理與換頁後仍維持
- 導覽、首頁、登入、總覽、教學、解題與社群頁標題會跟著切換
- 貼文、範文、考題與書名等學習內容維持原文
- 本機已看過設定切到英文、換頁與重新整理後仍是英文，再切回繁體中文
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie/settings`
- 已寫入本機 git
- 已推上 GitHub

---

## 加載動畫改成金屬 A 標誌 — 2026-12-29

### Goal
頁面與資料載入時不再只顯示空白或靜止灰條，改成與金屬黑風格一致的加載動畫。

### Changes
- 新增金屬 A 標誌加載動畫：旋轉高光、掃光與底部進度線
- 換頁、教學、總覽、解題與 Axiom community 動態載入都會顯示這組動畫
- 骨架條改成金屬掃光
- 「載入更多」進行中改用同一標誌
- 本機已看過社群動態、總覽與教學的載入畫面，載入完成後內容會正常出現
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 首頁套用金屬黑新版 — 2026-12-29

### Goal
把先前看過的深色首頁設計套進 Axiom，並做成金屬黑質感。

### Changes
- 首頁改成深色金屬版面：細格線、拉絲卡片、銀色主按鈕
- 主標改為「先讀懂你，再教你。」，並加上產品示意、三個工具、三步說明與底部行動區
- 導覽與頁尾同步成金屬黑；社群入口維持 Axiom community
- 本機已用桌面與手機寬度看過首頁，並確認「先解一題」「開始學習」「逛逛 Axiom community」可進入對應頁
- 這版金屬黑首頁後來改成 Antigravity 風格開場，正式站目前是後者
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app`
- 已寫入本機 git
- 已推上 GitHub

---

## 側欄 Axiom community 改用 A 標誌 — 2026-12-29

### Goal
側欄的 Axiom community 入口改用 Axiom 的 A 標誌，不再用畢業帽圖示。

### Changes
- 手機選單、桌面側欄與收合側欄的 Axiom community 改顯示 Axiom 標誌
- 指令列裡的 Axiom community 也改用同一標誌
- 深色底加上細邊，標誌比較清楚
- 點擊仍進入 `/tongjie`
- 正式站已部屬到 Vercel：`https://axiom-seven-zeta.vercel.app/tongjie`
- 已寫入本機 git
- 已推上 GitHub

---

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
- 已推上 GitHub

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
- 已推上 GitHub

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
- 已推上 GitHub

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
- 已推上 GitHub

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
- 已推上 GitHub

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
- 已推上 GitHub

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
- 已推上 GitHub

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
- 已推上 GitHub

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
