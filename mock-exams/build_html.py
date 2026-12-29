# -*- coding: utf-8 -*-
"""Convert mock-exam Markdown files to printable HTML."""
from __future__ import annotations

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent

CSS = """
:root { color-scheme: light; }
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #f4f1ea;
  color: #1b1b1b;
  font-family: "Noto Serif TC", "PMingLiU", "MingLiU", "Times New Roman", serif;
  line-height: 1.7;
}
.wrap { max-width: 860px; margin: 24px auto 64px; padding: 0 16px; }
.sheet {
  background: #fff;
  border: 1px solid #d7d1c4;
  padding: 36px 42px 48px;
  box-shadow: 0 8px 24px rgba(40, 32, 16, 0.08);
}
h1 { font-size: 1.55rem; text-align: center; margin: 0 0 8px; }
h2 { font-size: 1.2rem; margin: 1.6em 0 0.6em; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
h3 { font-size: 1.05rem; margin: 1.2em 0 0.4em; }
p, li { font-size: 1.02rem; }
.meta { text-align: center; color: #444; margin-bottom: 12px; }
.note {
  background: #f7f3ea;
  border-left: 4px solid #8a6a2f;
  padding: 8px 12px;
  margin: 12px 0 20px;
  font-size: 0.95rem;
}
table { border-collapse: collapse; width: 100%; margin: 12px 0 18px; font-size: 0.95rem; }
th, td { border: 1px solid #bbb; padding: 6px 8px; vertical-align: top; }
th { background: #f3efe6; }
hr { border: 0; border-top: 1px dashed #bbb; margin: 24px 0; }
.nav { margin: 0 0 16px; font-family: "Noto Sans TC", "Microsoft JhengHei", sans-serif; }
.nav a { color: #3b4d8a; }
@media print {
  body { background: #fff; }
  .wrap { max-width: none; margin: 0; padding: 0; }
  .sheet { border: 0; box-shadow: none; padding: 0; }
  .nav { display: none; }
}
"""


def inline(text: str) -> str:
    text = html.escape(text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", text)
    return text


def md_to_html(md: str) -> str:
    lines = md.replace("\r\n", "\n").split("\n")
    out: list[str] = []
    i = 0
    in_ul = in_ol = in_table = False

    def close_lists() -> None:
        nonlocal in_ul, in_ol
        if in_ul:
            out.append("</ul>")
            in_ul = False
        if in_ol:
            out.append("</ol>")
            in_ol = False

    def close_table() -> None:
        nonlocal in_table
        if in_table:
            out.append("</tbody></table>")
            in_table = False

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("|") and stripped.endswith("|"):
            close_lists()
            cells = [c.strip() for c in stripped.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", c.replace(" ", "")) for c in cells):
                i += 1
                continue
            if not in_table:
                out.append("<table><tbody>")
                in_table = True
                tag = "th" if i + 1 < len(lines) and re.match(r"^\s*\|?\s*:?-{3,}", lines[i + 1]) else "td"
            else:
                tag = "td"
            out.append("<tr>" + "".join(f"<{tag}>{inline(c)}</{tag}>" for c in cells) + "</tr>")
            i += 1
            continue
        close_table()

        if not stripped:
            close_lists()
            i += 1
            continue
        if stripped == "---":
            close_lists()
            out.append("<hr>")
            i += 1
            continue
        if stripped.startswith("# "):
            close_lists()
            out.append(f"<h1>{inline(stripped[2:])}</h1>")
            i += 1
            continue
        if stripped.startswith("## "):
            close_lists()
            out.append(f"<h2>{inline(stripped[3:])}</h2>")
            i += 1
            continue
        if stripped.startswith("### "):
            close_lists()
            out.append(f"<h3>{inline(stripped[4:])}</h3>")
            i += 1
            continue
        m_ul = re.match(r"^[-*] (.+)$", stripped)
        if m_ul:
            if in_ol:
                out.append("</ol>")
                in_ol = False
            if not in_ul:
                out.append("<ul>")
                in_ul = True
            out.append(f"<li>{inline(m_ul.group(1))}</li>")
            i += 1
            continue
        m_ol = re.match(r"^(\d+)[\.、] (.+)$", stripped)
        if m_ol:
            if in_ul:
                out.append("</ul>")
                in_ul = False
            if not in_ol:
                out.append("<ol>")
                in_ol = True
            out.append(f"<li>{inline(m_ol.group(2))}</li>")
            i += 1
            continue
        close_lists()
        cls = ' class="note"' if stripped.startswith("本卷為自編") else ""
        out.append(f"<p{cls}>{inline(stripped)}</p>")
        i += 1

    close_lists()
    close_table()
    return "\n".join(out)


def page(title: str, body: str, nav: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
  <div class="nav">{nav}</div>
  <article class="sheet">
{body}
  </article>
</div>
</body>
</html>
"""


SUBJECTS = [
    ("math-a", "數學A"),
    ("natural", "自然"),
    ("english", "英文"),
]


def convert_all() -> None:
    index_items: list[str] = []
    for folder, label in SUBJECTS:
        src_dir = ROOT / folder
        html_dir = src_dir / "html"
        html_dir.mkdir(exist_ok=True)
        papers = []
        for n in range(1, 11):
            stem = f"{n:02d}"
            q = src_dir / f"{stem}-試題.md"
            a = src_dir / f"{stem}-解答.md"
            if not q.exists():
                continue
            q_html = html_dir / f"{stem}-試題.html"
            nav = f'<a href="../../index.html">回目錄</a>'
            if a.exists():
                nav += f' · <a href="{stem}-解答.html">看解答</a>'
            q_html.write_text(
                page(f"{label}模擬考第{n}回試題", md_to_html(q.read_text(encoding="utf-8")), nav),
                encoding="utf-8",
            )
            links = [f'<a href="{folder}/html/{stem}-試題.html">第{n}回試題</a>']
            if a.exists():
                a_html = html_dir / f"{stem}-解答.html"
                a_nav = f'<a href="../../index.html">回目錄</a> · <a href="{stem}-試題.html">回試題</a>'
                a_html.write_text(
                    page(f"{label}模擬考第{n}回解答", md_to_html(a.read_text(encoding="utf-8")), a_nav),
                    encoding="utf-8",
                )
                links.append(f'<a href="{folder}/html/{stem}-解答.html">解答</a>')
            papers.append(" · ".join(links))
        if papers:
            index_items.append(f"<h2>{label}</h2><ul>" + "".join(f"<li>{p}</li>" for p in papers) + "</ul>")

    index_body = """
<h1>學測模擬考（自編）</h1>
<p class="meta">數學A、自然、英文　各 10 回　範圍依 116 學測／108 課綱部定必修</p>
<p class="note">本套試題為練習用自編模擬考，非大考中心官方試題。建議依正式考試時間作答：數學A、英文 100 分鐘，自然 110 分鐘。作答後再對照解答。PDF 題本請見 <a href="pdf-index.html">pdf-index.html</a>。</p>
""" + "\n".join(index_items)
    (ROOT / "index.html").write_text(page("學測模擬考目錄", index_body, ""), encoding="utf-8")


if __name__ == "__main__":
    convert_all()
    print("HTML built:", ROOT / "index.html")
