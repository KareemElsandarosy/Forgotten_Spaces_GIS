"""Convert docs/PROJECT_GUIDE_AR.md into a styled RTL Arabic PDF using Microsoft Edge."""

from __future__ import annotations

import html
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
MD_PATH = ROOT / "docs" / "PROJECT_GUIDE_AR.md"
HTML_PATH = ROOT / "docs" / "PROJECT_GUIDE_AR.html"
PDF_PATH = ROOT / "docs" / "PROJECT_GUIDE_AR.pdf"
EDGE_EXE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"


def inline_md(text: str) -> str:
    escaped = html.escape(text)
    escaped = re.sub(r"`([^`]+)`", r'<code dir="ltr">\1</code>', escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    return escaped


def md_to_html(md_text: str) -> str:
    lines = md_text.splitlines()
    out: list[str] = []
    in_ul = False
    in_ol = False
    in_table = False

    def close_lists():
        nonlocal in_ul, in_ol
        if in_ul:
            out.append("</ul>")
            in_ul = False
        if in_ol:
            out.append("</ol>")
            in_ol = False

    def close_table():
        nonlocal in_table
        if in_table:
            out.append("</tbody></table>")
            in_table = False

    for line in lines:
        s = line.strip()
        if not s:
            close_lists()
            close_table()
            continue
        if s == "---":
            close_lists()
            close_table()
            out.append("<hr/>")
            continue
        if s.startswith("|") and s.endswith("|"):
            close_lists()
            cells = [c.strip() for c in s.strip("|").split("|")]
            if all(re.match(r"^:?-{2,}:?$", c) for c in cells):
                continue
            if not in_table:
                out.append("<table><thead><tr>")
                for c in cells:
                    out.append(f"<th>{inline_md(c)}</th>")
                out.append("</tr></thead><tbody>")
                in_table = True
            else:
                out.append("<tr>")
                for c in cells:
                    out.append(f"<td>{inline_md(c)}</td>")
                out.append("</tr>")
            continue
        else:
            close_table()

        if s.startswith("### "):
            close_lists()
            out.append(f"<h3>{inline_md(s[4:])}</h3>")
        elif s.startswith("## "):
            close_lists()
            out.append(f"<h2>{inline_md(s[3:])}</h2>")
        elif s.startswith("# "):
            close_lists()
            out.append(f"<h1>{inline_md(s[2:])}</h1>")
        elif s.startswith("- "):
            if in_ol:
                out.append("</ol>")
                in_ol = False
            if not in_ul:
                out.append("<ul>")
                in_ul = True
            out.append(f"<li>{inline_md(s[2:])}</li>")
        elif re.match(r"^\d+\.\s+", s):
            if in_ul:
                out.append("</ul>")
                in_ul = False
            if not in_ol:
                out.append("<ol>")
                in_ol = True
            content = re.sub(r"^\d+\.\s+", "", s)
            out.append(f"<li>{inline_md(content)}</li>")
        else:
            close_lists()
            out.append(f"<p>{inline_md(s)}</p>")

    close_lists()
    close_table()
    return "\n".join(out)


def main() -> None:
    md_text = MD_PATH.read_text(encoding="utf-8")
    body = md_to_html(md_text)

    doc = f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"/>
<title>الدليل الشامل لمشروع المساحات المنسية</title>
<style>
  @page {{ size: A4; margin: 18mm 16mm; }}
  body {{
    font-family: "Segoe UI", Tahoma, Arial, sans-serif;
    color: #0f172a;
    line-height: 1.65;
    font-size: 12.5px;
  }}
  h1 {{ font-size: 22px; color: #0b1324; border-bottom: 3px solid #0284c7; padding-bottom: 6px; margin-bottom: 4px; }}
  h2 {{ font-size: 16px; color: #0369a1; margin-top: 20px; border-right: 4px solid #0284c7; padding-right: 10px; }}
  h3 {{ font-size: 13.5px; color: #0f172a; margin-top: 14px; }}
  p, li {{ margin: 5px 0; }}
  ul, ol {{ padding-right: 22px; }}
  code {{
    font-family: Consolas, "Courier New", monospace;
    background: #f1f5f9;
    color: #0f172a;
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 11px;
    border: 1px solid #cbd5e1;
    unicode-bidi: embed;
  }}
  hr {{ border: none; border-top: 1px solid #cbd5e1; margin: 16px 0; }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 11.5px;
  }}
  th, td {{
    border: 1px solid #cbd5e1;
    padding: 7px 9px;
    text-align: right;
    vertical-align: top;
  }}
  th {{
    background: #0f172a;
    color: #ffffff;
    font-weight: 600;
  }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
</style>
</head>
<body>
{body}
</body>
</html>
"""
    HTML_PATH.write_text(doc, encoding="utf-8")
    subprocess.run(
        [
            EDGE_EXE,
            "--headless",
            "--disable-gpu",
            "--no-pdf-header-footer",
            f"--print-to-pdf={PDF_PATH}",
            HTML_PATH.as_uri(),
        ],
        check=True,
    )
    HTML_PATH.unlink(missing_ok=True)
    print(f"Generated PDF: {PDF_PATH} ({PDF_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
