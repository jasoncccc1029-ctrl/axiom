# 學測模擬考（自編）

本資料夾收錄自編練習用模擬考，**不是**大考中心官方試題。

## 範圍（對齊 116 學測／108 課綱）

| 考科 | 範圍 | 時間 | 份數 |
| --- | --- | --- | --- |
| 數學A | 10 年級必修數學、11 年級必修數學 A 類 | 100 分鐘 | 10 |
| 自然 | 必修物理、化學、生物、地球科學（含探究與實作） | 110 分鐘 | 10 |
| 英文 | 高中必修英文（115 學年度起題型） | 100 分鐘 | 10 |

## 使用方式

1. 先做試題，依正式考試時間作答。
2. 做完再看解答。
3. 接近正式題本閱讀與作答版面的 PDF 在 `pdf` 資料夾，目錄為 `pdf-index.html`。數學A、自然試題依正式題本留有計算空白。
4. 同一套自編練習卷也放在同屆「考卷 → 模擬考」，路徑為 `/tongjie/exams`。
5. 若要重產 PDF，執行：

```text
py -3.12 mock-exams/build_pdf.py
```

6. 若要重產網頁版，開啟 `index.html`，或執行：

```text
py -3.12 mock-exams/build_html.py
```

PDF 路徑：

```text
C:\Users\Jason\studyos\mock-exams\pdf\數學A\
C:\Users\Jason\studyos\mock-exams\pdf\自然\
C:\Users\Jason\studyos\mock-exams\pdf\英文\
C:\Users\Jason\studyos\mock-exams\pdf-index.html
```

## 題型摘要

- 數學A：單選 6 題、多選 6 題、選填 5 題、混合題 1 題組，滿分 100。
- 自然：選擇題 36 題 + 混合題，滿分 128。
- 英文：詞彙、綜合測驗、文意選填、篇章結構、閱讀、混合題、中譯英、作文，滿分 100。
