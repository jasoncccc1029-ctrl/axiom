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

Note: timeline dates follow CHANGELOG / autonomous reports; remote git was compressed (large init + 2026-10-12 follow-up commits). Later 同屆 / Axiom community work was deployed to Vercel first, then pushed to GitHub on 2026-12-29.
