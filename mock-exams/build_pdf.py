# -*- coding: utf-8 -*-
"""Build GSAT mock-exam PDFs in a booklet layout close to CEEC papers."""
from __future__ import annotations

import html
import re
import subprocess
import tempfile
import time
from io import BytesIO
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parent
KATEX = ROOT / "vendor" / "katex"
PDF_ROOT = ROOT / "pdf"
HTML_ROOT = ROOT / "pdf-src"
KAI_FONT = Path(r"C:\Windows\Fonts\kaiu.ttf")
CHROME_CANDIDATES = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
]

SUBJECTS = [
    {
        "folder": "math-a",
        "label": "數學A",
        "code": "數學A考科",
        "minutes": 100,
        "score": 100,
        "kind": "math",
    },
    {
        "folder": "natural",
        "label": "自然",
        "code": "自然考科",
        "minutes": 110,
        "score": 128,
        "kind": "natural",
    },
    {
        "folder": "english",
        "label": "英文",
        "code": "英文考科",
        "minutes": 100,
        "score": 100,
        "kind": "english",
    },
]

BLANK_TOKEN = re.compile(r"@@B(\d{1,2}-\d)@@")
OPTION_RE = re.compile(r"^[\(（]([1-5A-Ja-j])[\)）]\s*(.*)$")
QUESTION_RE = re.compile(r"^(?:\*\*)?(\d+)\.(?:\*\*)?\s*(.*)$")
KAI_URI = KAI_FONT.as_uri()

CSS = rf"""
@font-face {{
  font-family: "ExamKai";
  src: url("{KAI_URI}") format("truetype");
}}
@page {{
  size: A4;
  margin: 20mm 16mm 16mm 16mm;
}}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; padding: 0; }}
body {{
  font-family: "ExamKai", "DFKai-SB", "標楷體", "KaiTi", serif;
  color: #000;
  font-size: 12pt;
  line-height: 1.62;
}}
.cover {{ page-break-after: always; padding-top: 10mm; }}
.cover h1, .cover h2, .cover h3, .cover .paper-no {{
  text-align: center;
  margin: 0.18em 0;
  font-weight: 700;
}}
.cover h1 {{ font-size: 20pt; letter-spacing: 0.16em; }}
.cover h2 {{ font-size: 16pt; letter-spacing: 0.08em; }}
.cover h3 {{ font-size: 22pt; margin-top: 0.85em; letter-spacing: 0.22em; }}
.cover .paper-no {{ font-size: 14pt; margin: 0.35em 0 0.7em; }}
.signbar {{
  text-align: center;
  font-weight: 700;
  background: #d9d9d9;
  padding: 5px 8px;
  margin: 10px 0 12px;
  font-size: 12.5pt;
}}
.coverbox {{
  border: 1.8px solid #000;
  padding: 10px 16px 12px;
  margin: 0 4px;
}}
.rule {{ text-align: center; font-weight: 700; margin: 4px 0 8px; }}
.coverbox p, .coverbox li {{ font-size: 11.5pt; }}
.disclaimer {{
  border: 1px solid #000;
  padding: 7px 10px;
  margin: 12px 4px 0;
  font-size: 10.5pt;
}}
h1.sec, h2.sec, h3.sec {{ font-size: 13.5pt; margin: 0.85em 0 0.3em; font-weight: 700; }}
h2.sec {{ font-size: 13pt; }}
h3.sec {{ font-size: 12.5pt; }}
p {{ margin: 0.22em 0; }}
ol, ul {{ margin: 0.2em 0 0.4em 1.3em; padding: 0; }}
li {{ margin: 0.12em 0; }}
table.content {{ border-collapse: collapse; width: 100%; margin: 8px 0 12px; font-size: 11pt; }}
table.content th, table.content td {{ border: 1px solid #000; padding: 4px 6px; vertical-align: top; }}
table.content th {{ background: #f2f2f2; }}
pre {{
  font-family: "ExamKai", "DFKai-SB", serif;
  border: 1px solid #000;
  padding: 8px;
  white-space: pre-wrap;
}}
.hint {{
  border: 1px solid #000;
  padding: 3px 8px;
  margin: 0.35em 0 0.7em;
}}
.q {{ margin: 0.78em 0 1.05em; page-break-inside: avoid; }}
.stem {{ padding-left: 1.7em; text-indent: -1.7em; line-height: 1.85; }}
.calc-space {{ display: block; width: 100%; }}
body.exam.math .q {{ margin: 0.45em 0 0.15em; }}
body.exam.math .calc-space.single {{ height: 22mm; }}
body.exam.math .calc-space.multi {{ height: 22mm; }}
body.exam.math .calc-space.fill {{ height: 18mm; }}
body.exam.math .calc-space.mixed {{ height: 10mm; }}
body.exam.math .formula-line {{ margin: 0.55em 0; line-height: 1.75; }}
body.exam.math .q.qn-5,
body.exam.math .q.qn-9,
body.exam.math .q.qn-11,
body.exam.math .q.qn-17,
body.exam.math h2.fillsec,
body.exam.math h3.fillsec {{ page-break-before: always; }}
body.exam.natural .q {{ margin: 0.45em 0 0.15em; }}
body.exam.natural .calc-space {{ height: 18mm; }}
h1.formula, h2.formula, h3.formula {{ page-break-before: always; }}
.opts-row {{
  display: flex;
  flex-wrap: wrap;
  gap: 0.15em 1.8em;
  margin: 0.2em 0 0.15em 1.7em;
}}
.opts-row .opt {{ white-space: nowrap; }}
.opts-col {{ margin: 0.12em 0 0.1em 1.7em; }}
.opts-col p {{ margin: 0.08em 0; }}
.blank {{
  display: inline-block;
  min-width: 2.55em;
  height: 1.7em;
  padding: 0 0.32em;
  border: 1.2px solid #000;
  border-radius: 50%;
  font-size: 8.5pt;
  line-height: 1.55em;
  text-align: center;
  vertical-align: middle;
  margin: 0 4px;
  white-space: nowrap;
}}
table.fillkeep, table.fillfrac, table.sqrtbox {{
  display: inline-table;
  border-collapse: collapse;
  vertical-align: middle;
}}
table.fillkeep {{
  margin: 0.08em 0.2em;
}}
table.fillkeep td, table.fillfrac td, table.sqrtbox td {{
  border: 0;
  background: transparent;
  padding: 0;
  vertical-align: middle;
  white-space: nowrap;
}}
table.fillfrac {{
  margin: 0.1em 0.25em;
}}
table.fillfrac td {{
  text-align: center;
  padding: 3px 8px;
}}
table.fillfrac td.fillnum {{
  border-bottom: 1.15px solid #000;
  padding-bottom: 4px;
}}
table.fillfrac td.fillden {{
  padding-top: 4px;
}}
.mathhtml {{
  margin: 0 0.12em;
}}
table.sqrtbox {{
  margin: 0 0.15em 0 0.3em;
}}
table.sqrtbox td.rad {{
  font-size: 15pt;
  line-height: 1;
  padding: 0 1px 0 0;
}}
table.sqrtbox td.sqrt-in {{
  border-top: 1.15px solid #000;
  padding: 1px 0.25em 0 0.18em;
}}
.sub {{ margin: 0.12em 0 0.12em 1.7em; }}
.sheet-title {{ text-align: center; font-size: 16pt; font-weight: 700; margin-bottom: 8px; }}
.grid {{ display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 18px; }}
.bubble-row {{ display: flex; align-items: center; gap: 8px; margin: 2px 0; }}
.bubble {{
  display: inline-block;
  width: 16px; height: 16px;
  border: 1.4px solid #000;
  border-radius: 50%;
  text-align: center;
  font-size: 9pt;
  line-height: 14px;
}}
.boxline {{ border: 1px solid #000; min-height: 28px; margin: 4px 0 10px; }}
.essay {{ border: 1px solid #000; min-height: 420px; margin-top: 8px; background-image: repeating-linear-gradient(#fff, #fff 27px, #bbb 28px); }}
.small {{ font-size: 10.5pt; }}
hr {{ border: 0; border-top: 1px solid #000; margin: 10px 0; }}
.katex {{ font-size: 1.05em; }}
.sign {{
  text-align: center;
  font-weight: 700;
  margin: 12px 0 10px;
  font-size: 12.5pt;
}}
"""


def chrome_path() -> Path:
    for path in CHROME_CANDIDATES:
        if path.exists():
            return path
    raise FileNotFoundError("找不到 Chrome 或 Edge，無法輸出 PDF。")


def blank_html(label: str) -> str:
    return f'<span class="blank">{html.escape(label)}</span>'


def preprocess_blanks(md: str) -> str:
    md = re.sub(r"\\bigcirc\\text\{(\d{1,2}-\d)\}", r"@@B\1@@", md)
    md = re.sub(r"\\\(\\bigcirc\\\)\s*(\d{1,2}-\d)", r"@@B\1@@", md)
    md = re.sub(r"\\bigcirc\s*(\d{1,2}-\d)", r"@@B\1@@", md)
    md = re.sub(r"○\s*(\d{1,2}-\d)", r"@@B\1@@", md)
    md = re.sub(
        r"@@B(\d{1,2}-\d)@@\s*\\\(\\sqrt\{@@B(\d{1,2}-\d)@@\}\\\)",
        r"\\(@@B\1@@\\sqrt{@@B\2@@}\\)",
        md,
    )
    return md


def extract_braced(text: str, start: int) -> tuple[str, int]:
    depth = 0
    for i in range(start, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                return text[start + 1 : i], i + 1
    return text[start + 1 :], len(text)


def replace_fracs(text: str) -> str:
    for cmd in (r"\dfrac", r"\frac"):
        while True:
            i = text.find(cmd)
            if i < 0:
                break
            j = i + len(cmd)
            while j < len(text) and text[j] == " ":
                j += 1
            if j >= len(text) or text[j] != "{":
                break
            num, j = extract_braced(text, j)
            while j < len(text) and text[j] == " ":
                j += 1
            if j >= len(text) or text[j] != "{":
                break
            den, end = extract_braced(text, j)
            piece = (
                '<table class="fillfrac"><tr><td class="fillnum">'
                + replace_fracs(num)
                + '</td></tr><tr><td class="fillden">'
                + replace_fracs(den)
                + "</td></tr></table>"
            )
            text = text[:i] + piece + text[end:]
    return text


def replace_sqrts(text: str) -> str:
    while True:
        i = text.find(r"\sqrt")
        if i < 0:
            break
        j = i + 5
        while j < len(text) and text[j] == " ":
            j += 1
        if j >= len(text) or text[j] != "{":
            break
        inner, end = extract_braced(text, j)
        piece = (
            '<table class="sqrtbox"><tr><td class="rad">√</td><td class="sqrt-in">'
            + replace_sqrts(inner)
            + "</td></tr></table>"
        )
        text = text[:i] + piece + text[end:]
    return text


def unwrap_math(tex: str) -> str:
    raw = tex.strip()
    if raw.startswith(r"\(") and raw.endswith(r"\)"):
        return raw[2:-2]
    if raw.startswith(r"\[") and raw.endswith(r"\]"):
        return raw[2:-2]
    if raw.startswith("$$") and raw.endswith("$$"):
        return raw[2:-2]
    if raw.startswith("$") and raw.endswith("$"):
        return raw[1:-1]
    return raw


LATEX_TEXT = [
    (r"\sin", "sin"),
    (r"\cos", "cos"),
    (r"\tan", "tan"),
    (r"\log", "log"),
    (r"\ln", "ln"),
    (r"\theta", "θ"),
    (r"\alpha", "α"),
    (r"\beta", "β"),
    (r"\gamma", "γ"),
    (r"\pi", "π"),
    (r"\cdot", "·"),
    (r"\times", "×"),
    (r"\leq", "≤"),
    (r"\geq", "≥"),
    (r"\neq", "≠"),
    (r"\pm", "±"),
    (r"\infty", "∞"),
    (r"\cap", "∩"),
    (r"\cup", "∪"),
    (r"\mid", "∣"),
    (r"\left", ""),
    (r"\right", ""),
    (r"\bigl", ""),
    (r"\bigr", ""),
]


def latex_leftovers_to_text(text: str) -> str:
    for src, dst in LATEX_TEXT:
        text = text.replace(src, dst)
    text = text.replace(r"\bigcirc", "○")
    text = re.sub(r"\\text\{([^{}]*)\}", r"\1", text)
    text = text.replace("{", "").replace("}", "")
    return text


def blank_math_to_html(tex: str) -> str:
    inner = unwrap_math(tex)
    inner = BLANK_TOKEN.sub(lambda m: blank_html(m.group(1)), inner)
    inner = replace_fracs(inner)
    inner = replace_sqrts(inner)
    inner = latex_leftovers_to_text(inner)
    return (
        '<span class="mathhtml"><table class="fillkeep"><tr><td>'
        + inner
        + "</td></tr></table></span>"
    )


def protect_math(text: str) -> tuple[str, list[str]]:
    slots: list[str] = []

    def keep(match: re.Match[str]) -> str:
        raw = match.group(0)
        if "@@B" in raw:
            slots.append(blank_math_to_html(raw))
        else:
            slots.append(raw)
        return f"@@MATH{len(slots) - 1}@@"

    text = re.sub(r"\$\$.*?\$\$", keep, text, flags=re.S)
    text = re.sub(r"\\\[.*?\\\]", keep, text, flags=re.S)
    text = re.sub(r"\\\(.*?\\\)", keep, text, flags=re.S)
    text = re.sub(r"(?<!\$)\$(?!\$)(.+?)(?<!\$)\$(?!\$)", keep, text, flags=re.S)
    return text, slots


def restore_math(text: str, slots: list[str]) -> str:
    for i, raw in enumerate(slots):
        if raw.startswith("<"):
            text = text.replace(f"@@MATH{i}@@", raw)
        else:
            text = text.replace(f"@@MATH{i}@@", html.escape(raw))
    return text


def break_before_fill_answer(text: str) -> str:
    if "fillfrac" not in text and "sqrtbox" not in text:
        return text
    return re.sub(
        r'(<span class="mathhtml">|<table class="(?:fillkeep|fillfrac|sqrtbox)")',
        r"<br>\1",
        text,
        count=1,
    )


def inline(text: str) -> str:
    text, slots = protect_math(text)
    text = html.escape(text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", text)
    text = restore_math(text, slots)
    text = BLANK_TOKEN.sub(lambda m: blank_html(m.group(1)), text)
    text = stack_slash_blanks(text)
    return text


def stack_slash_blanks(text: str) -> str:
    pattern = re.compile(
        r"((?:<span class=\"blank\">\d{1,2}-\d</span>\s*)+)\s*/\s*((?:<span class=\"blank\">\d{1,2}-\d</span>\s*)+)"
    )
    return pattern.sub(
        lambda m: (
            '<table class="fillkeep"><tr><td><table class="fillfrac"><tr><td class="fillnum">'
            + m.group(1).strip()
            + '</td></tr><tr><td class="fillden">'
            + m.group(2).strip()
            + "</td></tr></table></td></tr></table>"
        ),
        text,
    )


def option_plain(text: str) -> str:
    plain = re.sub(r"<[^>]+>", "", text)
    plain = re.sub(r"\\\(.*?\\\)", "xx", plain)
    plain = re.sub(r"\$[^$]+\$", "xx", plain)
    return re.sub(r"\s+", "", plain)


def is_choice_options(options: list[tuple[str, str]]) -> bool:
    plains = [option_plain(body) for _, body in options]
    if any("分）" in body or "分)" in body for _, body in options):
        return False
    if any(p.startswith(("求", "試", "寫", "列", "證", "說明", "判斷")) for p in plains):
        return False
    return True


def render_options(options: list[tuple[str, str]]) -> str:
    if not is_choice_options(options):
        return "".join(
            f'<p class="sub">({html.escape(label)}) {body}</p>' for label, body in options
        )
    plains = [option_plain(body) for _, body in options]
    longest = max((len(p) for p in plains), default=0)
    items = [
        f'<span class="opt">({html.escape(label)}) {body}</span>'
        if longest <= 28
        else f"<p>({html.escape(label)}) {body}</p>"
        for label, body in options
    ]
    if longest <= 28:
        return '<div class="opts-row">' + "".join(items) + "</div>"
    return '<div class="opts-col">' + "".join(items) + "</div>"


def join_display_math(md: str) -> str:
    md = re.sub(
        r"\\\[\s*\n(.*?)\n\s*\\\]",
        lambda m: r"\[" + " ".join(m.group(1).split()) + r"\]",
        md,
        flags=re.S,
    )
    md = re.sub(
        r"\$\$\s*\n(.*?)\n\s*\$\$",
        lambda m: "$$" + " ".join(m.group(1).split()) + "$$",
        md,
        flags=re.S,
    )
    return md


def md_to_html(md: str, layout: str = "") -> str:
    lines = join_display_math(preprocess_blanks(md)).replace("\r\n", "\n").split("\n")
    out: list[str] = []
    i = 0
    in_ul = in_ol = in_table = in_code = in_q = False
    code_buf: list[str] = []
    section = "single"
    in_formula = False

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

    def close_q() -> None:
        nonlocal in_q
        if in_q:
            if layout == "math":
                out.append(f'<div class="calc-space {section}"></div>')
            elif layout == "natural":
                out.append('<div class="calc-space natural"></div>')
            out.append("</div>")
            in_q = False

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("```"):
            close_lists()
            close_table()
            if not in_q:
                close_q()
            if not in_code:
                in_code = True
                code_buf = []
            else:
                out.append("<pre>" + html.escape("\n".join(code_buf)) + "</pre>")
                in_code = False
            i += 1
            continue
        if in_code:
            code_buf.append(line)
            i += 1
            continue

        if stripped.startswith("|") and stripped.endswith("|"):
            close_lists()
            close_q()
            cells = [c.strip() for c in stripped.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", c.replace(" ", "")) for c in cells):
                i += 1
                continue
            if not in_table:
                out.append('<table class="content"><tbody>')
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
            close_q()
            if not layout:
                out.append("<hr>")
            i += 1
            continue
        if stripped.startswith("#"):
            close_lists()
            close_q()
            title = stripped.lstrip("#").strip()
            if "多選" in title:
                section = "multi"
            elif "選填" in title:
                section = "fill"
            elif "單選" in title or "選擇題" in title:
                section = "single"
            elif "混合" in title or "非選擇" in title:
                section = "mixed"
            level = "h1" if stripped.startswith("# ") else "h2" if stripped.startswith("## ") else "h3"
            cls = "sec formula" if "參考公式" in title else "sec"
            if layout == "math" and "選填" in title:
                cls += " fillsec"
            if "參考公式" in title:
                in_formula = True
            out.append(f'<{level} class="{cls}">{inline(title)}</{level}>')
            i += 1
            continue
        if stripped.startswith("說明：") or stripped.startswith("說明:"):
            close_lists()
            close_q()
            out.append(f'<div class="hint">{inline(stripped)}</div>')
            i += 1
            continue

        m_opt = OPTION_RE.match(stripped)
        if m_opt:
            close_lists()
            options: list[tuple[str, str]] = []
            while i < len(lines):
                cur = lines[i].strip()
                m_cur = OPTION_RE.match(cur)
                if not m_cur:
                    break
                options.append((m_cur.group(1).upper(), inline(m_cur.group(2))))
                i += 1
            out.append(render_options(options))
            continue

        m_q = QUESTION_RE.match(stripped)
        if in_formula and m_q:
            close_lists()
            out.append(f'<p class="formula-line">{inline(stripped)}</p>')
            i += 1
            continue
        if m_q and not stripped.startswith("第"):
            close_lists()
            close_q()
            out.append(f'<div class="q qn-{m_q.group(1)}">')
            in_q = True
            stem = break_before_fill_answer(inline(m_q.group(2)))
            out.append(f'<p class="stem"><span class="qn">{m_q.group(1)}.</span> {stem}</p>')
            i += 1
            continue

        m_ul = re.match(r"^[-*] (.+)$", stripped)
        if m_ul:
            close_q()
            if in_ol:
                out.append("</ol>")
                in_ol = False
            if not in_ul:
                out.append("<ul>")
                in_ul = True
            out.append(f"<li>{inline(m_ul.group(1))}</li>")
            i += 1
            continue
        close_lists()
        cleaned = stripped[2:].strip() if stripped.startswith("> ") else stripped
        cls = ' class="stem"' if in_q else ""
        body = break_before_fill_answer(inline(cleaned)) if in_q else inline(cleaned)
        out.append(f"<p{cls}>{body}</p>")
        i += 1

    close_lists()
    close_table()
    close_q()
    return "\n".join(out)


def strip_front_matter(md: str) -> str:
    lines = md.replace("\r\n", "\n").split("\n")
    for i, line in enumerate(lines):
        if re.match(r"^#{0,3}\s*第壹部分", line.strip()):
            return "\n".join(lines[i:]).strip()
    return md


def cover_html(subject: dict, paper_no: int, kind: str) -> str:
    minutes = subject["minutes"]
    score = subject["score"]
    title_kind = "試題" if kind == "exam" else "參考答案"
    extra = ""
    if kind == "exam" and subject["kind"] == "math":
        extra = """
<p>選擇（填）題計分方式：</p>
<ul>
<li>單選題：每題有 n 個選項，其中只有一個是正確或最適當的選項。各題答對者，得該題的分數；答錯、未作答或劃記多於一個選項者，該題以零分計算。</li>
<li>多選題：每題有 n 個選項，其中至少有一個是正確的選項。各題之選項獨立判定，所有選項均答對者，得該題全部的分數；答錯 k 個選項者，得該題 (n−2k)/n 的分數；但得分低於零分或所有選項均未作答者，該題以零分計算。</li>
<li>選填題每題有 n 個空格，須全部答對才給分，答錯不倒扣。</li>
</ul>
<p>※試題中參考的附圖均為示意圖，試題後附有參考公式及數值。</p>
<p>選填題考生必須依各題的格式填答。例如答案為 3/8 時，應分別填入對應空格。</p>
"""
    elif kind == "exam" and subject["kind"] == "natural":
        extra = """
<p>選擇題計分方式：</p>
<ul>
<li>單選題：每題有 n 個選項，其中只有一個是正確或最適當的選項。各題答對者，得該題的分數；答錯、未作答或劃記多於一個選項者，該題以零分計算。</li>
<li>多選題：每題有 n 個選項，其中至少有一個是正確的選項。各題之選項獨立判定，所有選項均答對者，得該題全部的分數；答錯 k 個選項者，得該題 (n−2k)/n 的分數；但得分低於零分或所有選項均未作答者，該題以零分計算。</li>
</ul>
"""
    elif kind == "exam":
        extra = """
<p>選擇題計分方式：</p>
<ul>
<li>單選題：每題有 n 個選項，其中只有一個是正確或最適當的選項。各題答對者，得該題的分數；答錯、未作答或劃記多於一個選項者，該題以零分計算。</li>
<li>多選題：每題有 n 個選項，其中至少有一個是正確的選項。各題之選項獨立判定，所有選項均答對者，得該題全部的分數；答錯 k 個選項者，得該題 (n−2k)/n 的分數；但得分低於零分或所有選項均未作答者，該題以零分計算。</li>
</ul>
"""
    if kind == "answer":
        extra = "<p>本冊提供選擇題答案、非選擇題參考答案與評分說明，供練習後核對。考試時請勿翻閱。</p>"
    book = "模擬考試題（自編練習）" if kind == "exam" else "模擬考參考答案（自編練習）"
    return f"""
<section class="cover">
  <h1>116 學年度學科能力測驗</h1>
  <h2>{book}</h2>
  <h3>{html.escape(subject["code"])}</h3>
  <p class="paper-no">第 {paper_no} 回　{title_kind}</p>
  <p class="signbar">請於考試開始鈴響起，在答題卷簽名欄位以正楷簽全名</p>
  <div class="coverbox">
    <p class="rule">—作答注意事項—</p>
    <p>考試時間：{minutes} 分鐘</p>
    <p>作答方式：</p>
    <ul>
      <li>選擇（填）題用 2B 鉛筆在「答題卷」上作答；更正時以橡皮擦擦拭，切勿使用修正帶（液）。</li>
      <li>除題目另有規定外，非選擇題用筆尖較粗之黑色墨水的筆在「答題卷」上作答；更正時，可以使用修正帶（液）。</li>
      <li>考生須依上述規定劃記或作答，若未依規定而導致答案難以辨識或評閱時，恐將影響成績。</li>
      <li>答題卷每人一張，不得要求增補。</li>
    </ul>
    {extra}
  </div>
  <div class="disclaimer">
    本卷為自編練習用模擬考，格式參考大學入學考試中心學科能力測驗題本，但<strong>不是</strong>大考中心官方試題，亦非由大考中心命題或審定。範圍依 116 學測／108 課綱部定必修。
  </div>
</section>
"""


def page_shell(title: str, body: str, body_class: str = "") -> str:
    katex_css = (KATEX / "katex.min.css").as_uri()
    katex_js = (KATEX / "katex.min.js").as_uri()
    render_js = (KATEX / "contrib" / "auto-render.min.js").as_uri()
    mhchem = (KATEX / "contrib" / "mhchem.min.js").as_uri()
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<title>{html.escape(title)}</title>
<link rel="stylesheet" href="{katex_css}">
<style>{CSS}</style>
</head>
<body class="{html.escape(body_class)}">
{body}
<script src="{katex_js}"></script>
<script src="{mhchem}"></script>
<script src="{render_js}"></script>
<script>
document.addEventListener("DOMContentLoaded", function () {{
  renderMathInElement(document.body, {{
    delimiters: [
      {{left: "$$", right: "$$", display: true}},
      {{left: "\\\\[", right: "\\\\]", display: true}},
      {{left: "\\\\(", right: "\\\\)", display: false}},
      {{left: "$", right: "$", display: false}}
    ],
    throwOnError: false
  }});
}});
</script>
</body>
</html>
"""


def exam_document(subject: dict, paper_no: int, md: str) -> str:
    body = cover_html(subject, paper_no, "exam")
    body += md_to_html(strip_front_matter(md), layout=subject["kind"])
    return page_shell(
        f"{subject['label']}模擬考第{paper_no}回試題",
        body,
        f"exam {subject['kind']}",
    )


def answer_document(subject: dict, paper_no: int, md: str) -> str:
    body = cover_html(subject, paper_no, "answer")
    body += md_to_html(md)
    return page_shell(f"{subject['label']}模擬考第{paper_no}回答案", body)


def bubbles(options: list[str]) -> str:
    return "".join(f'<span class="bubble">{html.escape(opt)}</span>' for opt in options)


def answer_sheet_html(subject: dict) -> str:
    rows = []
    if subject["kind"] == "math":
        for n in range(1, 13):
            rows.append(
                f'<div class="bubble-row"><strong>{n}</strong>{bubbles(["1", "2", "3", "4", "5"])}</div>'
            )
        fill = "".join(
            "<p>第 "
            + str(n)
            + " 題："
            + "".join(f'<span class="blank">{n}-{k}</span>' for k in range(1, 5))
            + "</p>"
            for n in range(13, 18)
        )
        extra = f"""
<h2 class="sec">第壹部分、選擇（填）題</h2>
<div class="grid">{''.join(rows)}</div>
<h3 class="sec">選填題（第 13 至 17 題）</h3>
{fill}
<h2 class="sec" style="page-break-before: always">第貳部分、混合題或非選擇題</h2>
<div class="bubble-row"><strong>18</strong>{bubbles(["1", "2", "3", "4", "5"])}</div>
<p>第 19 題</p><div class="boxline" style="min-height:180px"></div>
<p>第 20 題</p><div class="boxline" style="min-height:240px"></div>
"""
    elif subject["kind"] == "natural":
        for n in range(1, 37):
            rows.append(
                f'<div class="bubble-row"><strong>{n:02d}</strong>{bubbles(["A", "B", "C", "D", "E"])}</div>'
            )
        extra = f"""
<h2 class="sec">第壹部分、選擇題（第 1 至 36 題）</h2>
<p class="small">單選題請只劃記一個選項；多選題可劃記一個以上選項。</p>
<div class="grid">{''.join(rows)}</div>
<h2 class="sec">第貳部分、混合題</h2>
<p>選擇子題請依題本劃記；非選擇題請寫在下方作答區，並標明題號。</p>
<div class="boxline" style="min-height:520px"></div>
"""
    else:
        for n in range(1, 47):
            rows.append(
                f'<div class="bubble-row"><strong>{n:02d}</strong>{bubbles(["A", "B", "C", "D"])}</div>'
            )
        extra = f"""
<h2 class="sec">第壹部分、選擇題（第 1 至 46 題）</h2>
<div class="grid">{''.join(rows)}</div>
<h2 class="sec">第貳部分、混合題（第 47 至 50 題）</h2>
<div class="boxline" style="min-height:140px"></div>
<h2 class="sec">第參部分、非選擇題</h2>
<p>一、中譯英</p>
<p>1.</p><div class="boxline"></div>
<p>2.</p><div class="boxline"></div>
<p>二、英文作文</p>
<div class="essay"></div>
"""
    body = f"""
<p class="sheet-title">學科能力測驗模擬考　答題卷</p>
<p class="sign">{html.escape(subject["code"])}</p>
<p class="signbar">請記得在答題卷簽名欄位以正楷簽全名</p>
<p>簽名欄：____________________　　模擬考回次：第　　回</p>
<div class="disclaimer">本答題卷為自編練習用，格式參考學測答題卷，非正式考試用卷。</div>
{extra}
"""
    return page_shell(f"{subject['label']}模擬考答題卷", body)


def write_html(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def html_to_pdf(html_path: Path, pdf_path: Path) -> None:
    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="mockpdf-") as tmp:
        cmd = [
            str(chrome_path()),
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--allow-file-access-from-files",
            "--virtual-time-budget=8000",
            f"--user-data-dir={tmp}",
            f"--print-to-pdf={pdf_path}",
            html_path.as_uri(),
        ]
        result = subprocess.run(cmd, capture_output=True)
        if result.returncode != 0:
            err = (result.stderr or result.stdout or b"").decode("utf-8", errors="replace")
            raise RuntimeError(err or f"Chrome 失敗：{html_path}")
    if not pdf_path.exists() or pdf_path.stat().st_size < 1000:
        raise RuntimeError(f"PDF 產出失敗：{pdf_path}")


def stamp_booklet(pdf_path: Path, subject_code: str, center: str, has_cover: bool) -> None:
    if not KAI_FONT.exists():
        raise FileNotFoundError("找不到標楷體 kaiu.ttf")
    pdfmetrics.registerFont(TTFont("ExamKai", str(KAI_FONT)))
    reader = PdfReader(str(pdf_path))
    writer = PdfWriter()
    total = len(reader.pages)
    content_total = total - 1 if has_cover else total
    width, height = 595.27, 841.89
    for index, page in enumerate(reader.pages):
        packet = BytesIO()
        c = canvas.Canvas(packet, pagesize=(width, height))
        c.setFont("ExamKai", 10)
        if not (has_cover and index == 0):
            content_no = index if has_cover else index + 1
            odd = content_no % 2 == 1
            page_label_1 = f"第 {content_no} 頁"
            page_label_2 = f"共 {content_total} 頁"
            year_1 = "116年學測模擬"
            year_2 = subject_code
            left_1, left_2 = (page_label_1, page_label_2) if odd else (year_1, year_2)
            right_1, right_2 = (year_1, year_2) if odd else (page_label_1, page_label_2)
            top = height - 28
            c.drawString(42, top, left_1)
            c.drawString(42, top - 13, left_2)
            c.drawRightString(width - 42, top, right_1)
            c.drawRightString(width - 42, top - 13, right_2)
            c.setFont("ExamKai", 11)
            c.drawCentredString(width / 2, top - 4, center)
            c.setFont("ExamKai", 10)
            c.drawCentredString(width / 2, 26, f"- {content_no} -")
        c.save()
        packet.seek(0)
        overlay_reader = PdfReader(packet)
        if overlay_reader.pages:
            page.merge_page(overlay_reader.pages[0])
        writer.add_page(page)
    tmp_out = pdf_path.with_suffix(".stamp.pdf")
    with tmp_out.open("wb") as fh:
        writer.write(fh)
    tmp_out.replace(pdf_path)


def build_one(html_path: Path, pdf_path: Path, subject_code: str, center: str, has_cover: bool) -> None:
    html_to_pdf(html_path, pdf_path)
    stamp_booklet(pdf_path, subject_code, center, has_cover)


def build_all() -> None:
    PDF_ROOT.mkdir(exist_ok=True)
    HTML_ROOT.mkdir(exist_ok=True)
    index_links: list[str] = []
    for subject in SUBJECTS:
        folder = subject["folder"]
        label = subject["label"]
        pdf_dir = PDF_ROOT / label
        html_dir = HTML_ROOT / folder
        items = []
        for n in range(1, 11):
            stem = f"{n:02d}"
            q_md = ROOT / folder / f"{stem}-試題.md"
            a_md = ROOT / folder / f"{stem}-解答.md"
            q_html = html_dir / f"{stem}-試題.html"
            a_html = html_dir / f"{stem}-解答.html"
            q_pdf = pdf_dir / f"第{stem}回-試題.pdf"
            a_pdf = pdf_dir / f"第{stem}回-解答.pdf"
            write_html(q_html, exam_document(subject, n, q_md.read_text(encoding="utf-8")))
            write_html(a_html, answer_document(subject, n, a_md.read_text(encoding="utf-8")))
            build_one(q_html, q_pdf, subject["code"], "請記得在答題卷簽名欄位以正楷簽全名", True)
            build_one(a_html, a_pdf, subject["code"], "參考答案　請勿在考試時翻閱", True)
            items.append(
                f'<li>第{n}回　<a href="pdf/{label}/第{stem}回-試題.pdf">試題 PDF</a>　'
                f'<a href="pdf/{label}/第{stem}回-解答.pdf">解答 PDF</a></li>'
            )
            print("wrote", label, q_pdf.name, a_pdf.name, flush=True)
        sheet_html = html_dir / "答題卷.html"
        sheet_pdf = pdf_dir / "答題卷.pdf"
        write_html(sheet_html, answer_sheet_html(subject))
        build_one(sheet_html, sheet_pdf, subject["code"], "請記得在答題卷簽名欄位以正楷簽全名", False)
        items.append(f'<li><a href="pdf/{label}/答題卷.pdf">答題卷 PDF</a></li>')
        print("wrote", label, sheet_pdf.name, flush=True)
        index_links.append(f"<h2>{label}</h2><ul>{''.join(items)}</ul>")

    index = f"""<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>學測模擬考 PDF 目錄</title>
<style>
body {{ font-family: "DFKai-SB", "標楷體", serif; max-width: 820px; margin: 32px auto; line-height: 1.7; }}
a {{ color: #1a3d8f; }}
</style></head><body>
<h1>學測模擬考 PDF（接近正式題本版面）</h1>
<p>本套為自編練習卷，非大考中心官方試題。每回含試題 PDF 與解答 PDF，各科另附答題卷。數學A、自然試題留有計算空白。</p>
{''.join(index_links)}
</body></html>
"""
    (ROOT / "pdf-index.html").write_text(index, encoding="utf-8")
    print("PDF index:", ROOT / "pdf-index.html")


if __name__ == "__main__":
    t0 = time.time()
    build_all()
    print(f"done in {time.time() - t0:.1f}s")
