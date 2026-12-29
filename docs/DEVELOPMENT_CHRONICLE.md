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

Note: timeline dates follow CHANGELOG / autonomous reports; remote git was compressed (large init + 2026-10-12 follow-up commits). Later 同屆 / Axiom community work was deployed to Vercel first, then pushed to GitHub on 2026-12-29. The 2026-12-29 interactive brand menu, learning-tool shine, book-cover hold preview, quiz battle, feedback form, handle display without `@`, simplified post tags, redesigned load-more button, and landing CTA contrast fix were deployed to Vercel on 2026-12-29; quiz and feedback were also deployed to Railway. These updates were pushed to GitHub on 2026-12-29. The 2026-12-29 sidebar Axiom community mark change, metallic-black landing redesign, metallic loading animation, language switch with English UI, exams rename to 學測試題, Antigravity-style landing opening, and slowly flowing landing blue were deployed to Vercel on 2026-12-29 and pushed to GitHub. The 2026-12-29 pointer-follow landing blue, Apple traffic-light window controls, hover enlarge on the product window and icons, interactive AXIOM footer letters, matching window treatment for the remaining landing cards, nav login flash fix, and stronger full-page landing blue flow were deployed to Vercel on 2026-12-29 and pushed to GitHub.
