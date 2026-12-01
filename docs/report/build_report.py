# -*- coding: utf-8 -*-
"""
Sinh tài liệu Word tổng hợp phục vụ viết báo cáo đồ án Chùa Linh Ứng.
Chỉ đọc dữ liệu/hình ảnh đã có trong docs/report, KHÔNG sửa mã nguồn ứng dụng.
Chạy: python docs/report/build_report.py
"""
import os
import sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION, WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.image.image import Image as DocxImage

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "BaoCao_TongHop_ChuaLinhUng.docx")
IMG = os.path.join(BASE, "images")
DIA = os.path.join(BASE, "diagrams")
DOCS = os.path.dirname(BASE)

DOC = None
COUNT = {"table": 0, "figure": 0}

INK = RGBColor(0x2B, 0x2B, 0x2B)
ACCENT = RGBColor(0x7A, 0x2E, 0x1F)
MUTED = RGBColor(0x6B, 0x6B, 0x6B)
HEADER_FILL = "7A2E1F"
ZEBRA_FILL = "FBF7F2"

# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def set_run(run, size=13, bold=False, italic=False, color=None, font="Times New Roman"):
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    if color is not None:
        run.font.color.rgb = color
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), font)


def style_font(style, name="Times New Roman", size=13, bold=None, color=None):
    style.font.name = name
    style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    if color is not None:
        style.font.color.rgb = color
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), name)


def setup_styles(doc):
    normal = doc.styles["Normal"]
    style_font(normal, size=13)
    pf = normal.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(6)
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    for name, size, before, after in (("Heading 1", 17, 0, 14), ("Heading 2", 14, 12, 8), ("Heading 3", 13, 10, 6)):
        st = doc.styles[name]
        style_font(st, size=size, bold=True, color=ACCENT)
        st.font.italic = False
        st.paragraph_format.space_before = Pt(before)
        st.paragraph_format.space_after = Pt(after)
        st.paragraph_format.line_spacing = 1.25
        st.paragraph_format.keep_with_next = True
        st.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT


def para(text="", indent=1.0, size=13, bold=False, italic=False, align=None, space_after=6,
         space_before=0, line=1.5, color=None, keep_next=False):
    p = DOC.add_paragraph()
    pf = p.paragraph_format
    pf.first_line_indent = Cm(indent)
    pf.left_indent = Cm(0)
    pf.space_after = Pt(space_after)
    pf.space_before = Pt(space_before)
    pf.line_spacing = line
    pf.keep_with_next = keep_next
    p.alignment = align if align is not None else WD_ALIGN_PARAGRAPH.JUSTIFY
    if text:
        r = p.add_run(text)
        set_run(r, size=size, bold=bold, italic=italic, color=color)
    return p


def rich(parts, indent=1.0, size=13, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_after=6, line=1.5):
    """parts: list of (text, bold, italic)"""
    p = DOC.add_paragraph()
    pf = p.paragraph_format
    pf.first_line_indent = Cm(indent)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    p.alignment = align
    for text, b, i in parts:
        r = p.add_run(text)
        set_run(r, size=size, bold=b, italic=i, color=INK)
    return p


def h1(text):
    p = DOC.add_heading(text, level=1)
    p.paragraph_format.page_break_before = True
    p.paragraph_format.space_before = Pt(0)
    return p


def h2(text):
    return DOC.add_heading(text, level=2)


def h3(text):
    return DOC.add_heading(text, level=3)


def bullets(items, indent=0.9, size=13, bullet="•"):
    for it in items:
        p = DOC.add_paragraph()
        pf = p.paragraph_format
        pf.left_indent = Cm(indent + 0.5)
        pf.first_line_indent = Cm(-0.5)
        pf.space_after = Pt(3)
        pf.line_spacing = 1.5
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        r = p.add_run(f"{bullet} ")
        set_run(r, size=size, bold=False)
        if isinstance(it, tuple):
            lead, rest = it
            r1 = p.add_run(lead)
            set_run(r1, size=size, bold=True)
            r2 = p.add_run(rest)
            set_run(r2, size=size)
        else:
            r = p.add_run(it)
            set_run(r, size=size)


def numbered(items, indent=0.8, size=13):
    for i, it in enumerate(items, 1):
        p = DOC.add_paragraph()
        pf = p.paragraph_format
        pf.left_indent = Cm(indent + 0.6)
        pf.first_line_indent = Cm(-0.6)
        pf.space_after = Pt(3)
        pf.line_spacing = 1.5
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        r = p.add_run(f"{i}. ")
        set_run(r, size=size, bold=True)
        if isinstance(it, tuple):
            lead, rest = it
            r1 = p.add_run(lead)
            set_run(r1, size=size, bold=True)
            r2 = p.add_run(rest)
            set_run(r2, size=size)
        else:
            r = p.add_run(it)
            set_run(r, size=size)


def shade_paragraph(p, fill="F5F2EE"):
    pPr = p._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    pPr.append(shd)


def code_block(text, size=9):
    p = DOC.add_paragraph()
    pf = p.paragraph_format
    pf.left_indent = Cm(0.6)
    pf.right_indent = Cm(0.3)
    pf.space_before = Pt(4)
    pf.space_after = Pt(8)
    pf.line_spacing = 1.0
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    shade_paragraph(p)
    lines = text.split("\n")
    for i, line in enumerate(lines):
        r = p.add_run(line)
        set_run(r, size=size, font="Consolas", color=RGBColor(0x33, 0x33, 0x33))
        if i < len(lines) - 1:
            r.add_break()
    return p


def add_field(paragraph, instr, placeholder="", size=9, bold=False):
    r1 = paragraph.add_run()
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "begin")
    r1._r.append(fc)

    r2 = paragraph.add_run()
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = f" {instr} "
    r2._r.append(it)

    r3 = paragraph.add_run()
    fc2 = OxmlElement("w:fldChar")
    fc2.set(qn("w:fldCharType"), "separate")
    r3._r.append(fc2)

    r4 = paragraph.add_run(placeholder)
    set_run(r4, size=size, bold=bold)

    r5 = paragraph.add_run()
    fc3 = OxmlElement("w:fldChar")
    fc3.set(qn("w:fldCharType"), "end")
    r5._r.append(fc3)
    return r4


def table_caption(text):
    COUNT["table"] += 1
    p = DOC.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = p.paragraph_format
    pf.space_before = Pt(10)
    pf.space_after = Pt(4)
    pf.keep_with_next = True
    pf.line_spacing = 1.15
    r = p.add_run("Bảng ")
    set_run(r, size=11, bold=True)
    add_field(p, "SEQ Bảng \\* ARABIC", str(COUNT["table"]), size=11, bold=True)
    r = p.add_run(". " + text)
    set_run(r, size=11, bold=True)
    return p


def figure_caption(text):
    COUNT["figure"] += 1
    p = DOC.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = p.paragraph_format
    pf.space_before = Pt(4)
    pf.space_after = Pt(10)
    pf.line_spacing = 1.15
    r = p.add_run("Hình ")
    set_run(r, size=11, italic=True)
    add_field(p, "SEQ Hình \\* ARABIC", str(COUNT["figure"]), size=11)
    r = p.add_run(". " + text)
    set_run(r, size=11, italic=True)
    return p


def set_cell_margins(cell, top=50, bottom=50, left=80, right=80):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for tag, val in (("top", top), ("bottom", bottom), ("start", left), ("end", right)):
        node = OxmlElement(f"w:{tag}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def cell_shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def table_borders(table, color="C9B8A8", sz=6):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    tblPr.append(borders)


def table_layout_fixed(table, widths):
    tblPr = table._tbl.tblPr
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)
    total = sum(widths)
    tblW = OxmlElement("w:tblW")
    tblW.set(qn("w:w"), str(int(total * 567)))
    tblW.set(qn("w:type"), "dxa")
    tblPr.append(tblW)
    for row in table.rows:
        for i, w in enumerate(widths):
            row.cells[i].width = Cm(w)
    for i, w in enumerate(widths):
        table.columns[i].width = Cm(w)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    el.set(qn("w:val"), "true")
    trPr.append(el)
    cant = OxmlElement("w:cantSplit")
    trPr.append(cant)


def fill_cell(cell, text, size=9.5, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT, mono=False):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(1)
    pf.space_after = Pt(1)
    pf.line_spacing = 1.12
    pf.first_line_indent = Cm(0)
    txt = "" if text is None else str(text)
    lines = txt.split("\n")
    for i, line in enumerate(lines):
        r = p.add_run(line)
        set_run(r, size=size, bold=bold, font=("Consolas" if mono else "Times New Roman"))
        if i < len(lines) - 1:
            r.add_break()


def table(headers, rows, widths, size=9.5, header_size=None, align_center=None, first_col_bold=False):
    headers = list(headers)
    ncols = len(headers)
    aligns = align_center if align_center else [False] * ncols
    t = DOC.add_table(rows=1, cols=ncols)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    table_borders(t)
    table_layout_fixed(t, widths)
    hdr = t.rows[0]
    repeat_header(hdr)
    for i, htext in enumerate(headers):
        c = hdr.cells[i]
        cell_shade(c, HEADER_FILL)
        set_cell_margins(c)
        fill_cell(c, htext, size=header_size or size, bold=True,
                  align=WD_ALIGN_PARAGRAPH.CENTER)
        for p in c.paragraphs:
            for r in p.runs:
                r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    for ridx, row in enumerate(rows):
        cells = t.add_row().cells
        trPr = t.rows[-1]._tr.get_or_add_trPr()
        cant = OxmlElement("w:cantSplit")
        trPr.append(cant)
        for i, val in enumerate(row):
            c = cells[i]
            if ridx % 2 == 1:
                cell_shade(c, ZEBRA_FILL)
            set_cell_margins(c)
            fill_cell(c, val, size=size,
                      bold=(first_col_bold and i == 0),
                      align=WD_ALIGN_PARAGRAPH.CENTER if aligns[i] else WD_ALIGN_PARAGRAPH.LEFT)
    # khoảng trống sau bảng
    sp = DOC.add_paragraph()
    sp.paragraph_format.space_before = Pt(0)
    sp.paragraph_format.space_after = Pt(0)
    sp.paragraph_format.line_spacing = 1.0
    r = sp.add_run("")
    set_run(r, size=6)
    return t


def figure(path, caption, width_cm=16.0, max_height=20.0):
    img = DocxImage.from_file(path)
    ratio = img.px_height / img.px_width
    w = width_cm
    h = w * ratio
    if h > max_height:
        h = max_height
        w = h / ratio
    p = DOC.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    run = p.add_run()
    run.add_picture(path, width=Cm(w))
    figure_caption(caption)


def page_break():
    p = DOC.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run()
    r.add_break(6)  # WD_BREAK.PAGE == 6


def md_tables(path):
    with open(path, encoding="utf-8") as f:
        lines = f.read().splitlines()
    blocks, cur = [], []
    for ln in lines:
        if ln.strip().startswith("|"):
            cur.append(ln)
        else:
            if cur:
                blocks.append(cur)
                cur = []
    if cur:
        blocks.append(cur)
    out = []
    for block in blocks:
        rows = []
        for i, ln in enumerate(block):
            cells = [c.strip() for c in ln.strip().strip("|").split("|")]
            if i == 1 and all(set(c) <= set("-: ") and c for c in cells):
                continue
            rows.append(cells)
        out.append(rows)
    return out


def clean_md(text):
    return (text.replace("**", "")
                .replace("`", "")
                .replace("<br>", "\n")
                .replace("<br/>", "\n")
                .replace("\\|", "|"))


def md_table(headers, rows, widths, size=9.5, center=None):
    rows = [[clean_md(c) for c in r] for r in rows]
    return table(headers, rows, widths, size=size, align_center=center)


# --------------------------------------------------------------------------
# Trang bìa + phần đầu
# --------------------------------------------------------------------------

def cover(doc):
    def line(text, size=13, bold=False, before=0, after=0, italic=False, color=INK):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        p.paragraph_format.line_spacing = 1.2
        p.paragraph_format.first_line_indent = Cm(0)
        r = p.add_run(text)
        set_run(r, size=size, bold=bold, italic=italic, color=color)
        return p

    line("TRƯỜNG ĐẠI HỌC ................................", 13, True, before=10)
    line("KHOA ................................", 13, True, after=30)

    line("BÁO CÁO ĐỒ ÁN", 16, True, before=20, after=18, color=ACCENT)
    line("ỨNG DỤNG THUYẾT MINH TỰ ĐỘNG", 26, True, after=2)
    line("TẠI CHÙA LINH ỨNG – SƠN TRÀ, ĐÀ NẴNG", 20, True, after=10)
    line("(Tài liệu tổng hợp nội dung phục vụ viết báo cáo)", 13, False, italic=True, after=40)

    # Khung thông tin
    t = doc.add_table(rows=0, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    table_layout_fixed(t, [5.0, 8.5])
    info = [
        ("Sinh viên thực hiện", "............................................................"),
        ("Lớp / Khoá", "............................................................"),
        ("Giảng viên hướng dẫn", "............................................................"),
        ("Thời gian thực hiện", "Tháng 11 năm 2026"),
        ("Địa điểm", "Đà Nẵng"),
    ]
    for k, v in info:
        cells = t.add_row().cells
        fill_cell(cells[0], k, size=13, bold=True)
        fill_cell(cells[1], v, size=13)
        for c in cells:
            c.paragraphs[0].paragraph_format.space_before = Pt(4)
            c.paragraphs[0].paragraph_format.space_after = Pt(4)
    line("", 13, after=30)
    line("Đà Nẵng, tháng 11 năm 2026", 14, True, before=40)
    line("", 10)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Tài liệu được tổng hợp từ mã nguồn và dữ liệu thực tế của dự án – không chỉnh sửa mã nguồn.")
    set_run(r, size=10, italic=True, color=MUTED)


def front_matter(doc):
    # MỤC LỤC
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(10)
    p.paragraph_format.first_line_indent = Cm(0)
    r = p.add_run("MỤC LỤC")
    set_run(r, size=16, bold=True, color=ACCENT)

    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = 1.3
    p.paragraph_format.space_after = Pt(6)
    add_field(p, 'TOC \\o "1-3" \\h \\z \\u',
              "Mục lục sẽ được cập nhật tự động trong Microsoft Word (Ctrl+A rồi F9).", size=12)

    note = doc.add_paragraph()
    note.paragraph_format.left_indent = Cm(0.5)
    note.paragraph_format.space_before = Pt(4)
    note.paragraph_format.space_after = Pt(16)
    r = note.add_run("Ghi chú: mở file bằng Microsoft Word, nhấn Ctrl+A rồi F9 và chọn “Update entire table” "
                     "để cập nhật mục lục, danh mục hình/bảng và số trang.")
    set_run(r, size=10, italic=True, color=MUTED)

    # DANH MỤC HÌNH VẼ
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.first_line_indent = Cm(0)
    r = p.add_run("DANH MỤC HÌNH VẼ")
    set_run(r, size=14, bold=True, color=ACCENT)
    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = 1.3
    add_field(p, 'TOC \\h \\z \\c "Hình"',
              "Danh mục hình vẽ sẽ được cập nhật tự động (Ctrl+A rồi F9).", size=11)

    # DANH MỤC BẢNG BIỂU
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(20)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.first_line_indent = Cm(0)
    r = p.add_run("DANH MỤC BẢNG BIỂU")
    set_run(r, size=14, bold=True, color=ACCENT)
    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = 1.3
    add_field(p, 'TOC \\h \\z \\c "Bảng"',
              "Danh mục bảng biểu sẽ được cập nhật tự động (Ctrl+A rồi F9).", size=11)


def executive_summary(doc):
    h1("TÓM TẮT NỘI DUNG")
    rich([("Tài liệu này tổng hợp lại toàn bộ nội dung của đồ án ", False, False),
          ("“Ứng dụng thuyết minh tự động tại Chùa Linh Ứng”", True, False),
          (" nhằm làm nguồn tư liệu trực tiếp cho việc viết báo cáo: bối cảnh – mục tiêu, yêu cầu, "
           "kiến trúc, thiết kế cơ sở dữ liệu, thiết kế chức năng, thiết kế API, kết quả kiểm thử và "
           "định hướng phát triển. Nội dung được đối chiếu với mã nguồn, cơ sở dữ liệu và hệ thống đang "
           "chạy thực tế, không phải tài liệu mô tả theo kế hoạch.", False, False)])

    rich([("Sản phẩm là một ứng dụng đa nền tảng (React Native/Expo, có bản web) dành cho khách tham quan "
           "chùa. Khi khách đi vào vùng bán kính của một điểm tham quan, ứng dụng tự động mở popup và phát "
           "bài thuyết minh đúng ngôn ngữ đang chọn, không cần thao tác. Hệ thống gồm 7 điểm tham quan "
           "(POI) với 28 bản thuyết minh ở 4 ngôn ngữ (vi, en, zh, ko), mỗi bản có file audio riêng; "
           "kèm một tuyến đi bộ 45 phút và một trang quản trị nội dung (CMS) 7 tab.", False, False)])

    rich([("Về kỹ thuật, đồ án triển khai bốn ý tưởng chính: ", False, False),
          ("(1)", True, False), (" geofence có phân cấp ưu tiên, chống rung (debounce) và thời gian chờ "
           "(cooldown); ", False, False),
          ("(2)", True, False), (" kiến trúc ưu tiên ngoại tuyến (offline-first) với gói nội dung "
           "`/api/sync`, cache SQLite/AsyncStorage và hàng đợi gửi lại; ", False, False),
          ("(3)", True, False), (" hàng đợi công việc (job queue) xử lý dịch và tổng hợp giọng nói chạy nền; ", False, False),
          ("(4)", True, False), (" tách nội dung khỏi mã nguồn để ban quản lý tự cập nhật qua CMS.", False, False)])

    table_caption("Thông tin nhanh về đồ án")
    table(
        ["Hạng mục", "Nội dung"],
        [
            ["Tên đề tài", "Ứng dụng thuyết minh tự động tại Chùa Linh Ứng (bán đảo Sơn Trà, Đà Nẵng)"],
            ["Loại sản phẩm", "Ứng dụng di động đa nền tảng (iOS/Android) + bản web; trang quản trị nội dung"],
            ["Đối tượng dùng", "Khách tham quan (ẩn danh, không đăng nhập) và quản trị viên nội dung"],
            ["Phạm vi dữ liệu", "1 ngôi chùa, 7 POI, 28 bản dịch (vi/en/zh/ko), 1 tuyến tham quan, 28 file audio"],
            ["Công nghệ chính", "Expo SDK 58 / React Native 0.88 / React 19; Express 5; PostgreSQL 16; Docker Compose; GitHub Actions"],
            ["Thành phần chạy", "5 dịch vụ Docker: db, api (:3001), worker, narration-service (:3003), adminer (:8080)"],
            ["API", "9 route công khai + 2 route xác thực + 20 route quản trị + /api/health"],
            ["Mã nguồn", "95 file, khoảng 6.339 dòng (backend, frontend, narration-service, database)"],
            ["Kiểm thử", "Backend: 13/13 unit test đạt, lint 48 file hợp lệ; Frontend: 41 file JSX hợp lệ, 124 import hợp lệ"],
            ["Trạng thái", "33/34 yêu cầu chức năng đạt, 1 yêu cầu ở mức “một phần” (theo dõi nền trên thiết bị thật)"],
        ],
        [4.2, 11.8], size=10, first_col_bold=True)

    rich([("Cấu trúc tài liệu: ", True, False),
          ("Chương 1 giới thiệu bối cảnh và mục tiêu; Chương 2 phân tích yêu cầu và phạm vi MVP; "
           "Chương 3 trình bày kiến trúc và công nghệ; Chương 4 thiết kế cơ sở dữ liệu; Chương 5 thiết kế "
           "chức năng kèm sơ đồ use case/activity và giao diện thực tế; Chương 6 thiết kế API; Chương 7 "
           "trình bày kiểm thử và kết quả đo được; Chương 8 đánh giá và hướng phát triển. Phần phụ lục chứa "
           "bảng yêu cầu đầy đủ, kịch bản kiểm thử chấp nhận, hướng dẫn chạy, gợi ý phân bổ báo cáo và "
           "checklist bảo vệ.", False, False)])


# --------------------------------------------------------------------------
# Chương 1
# --------------------------------------------------------------------------

def chapter1(doc):
    h1("Chương 1. GIỚI THIỆU ĐỀ TÀI")

    h2("1.1. Bối cảnh")
    para("Chùa Linh Ứng (còn gọi là Linh Ứng Bãi Bụt) nằm trên bán đảo Sơn Trà, thành phố Đà Nẵng. "
         "Chùa được khởi công năm 2004 và khánh thành tháng 7 năm 2010, là một trong những ngôi chùa có "
         "quy mô lớn nhất khu vực. Khuôn viên chùa gồm nhiều hạng mục kiến trúc độc lập: cổng Tam Quan, "
         "chánh điện, vườn tượng La Hán, tháp Xá Lợi, tượng Quan Thế Âm, hồ sen và điểm ngắm vịnh Đà Nẵng. "
         "Vị trí ven biển, không gian rộng và giá trị tâm linh – kiến trúc giúp chùa thu hút đông đảo khách "
         "hành hương trong nước cùng du khách quốc tế.", indent=1.0)

    para("Phần lớn khách tham quan đi tự do theo nhóm nhỏ. Thông tin tại chùa hiện được cung cấp chủ yếu "
         "qua biển bảng, loa phát thanh chung hoặc hướng dẫn viên. Cách tiếp cận này không đáp ứng được nhu cầu "
         "nghe – hiểu theo từng vị trí và từng ngôn ngữ của khách, đặc biệt khi lượng khách tăng cao vào "
         "cuối tuần, ngày lễ, mùa du lịch.")

    h2("1.2. Vấn đề cần giải quyết")
    bullets([
        ("Khách không biết mình đang ở đâu: ", "khuôn viên rộng, nhiều hạng mục, khách đi tự do khó xác định "
         "điểm đang đứng tương ứng với bài thuyết minh nào."),
        ("Nội dung không cá nhân hoá: ", "biển bảng và loa phát chung không phục vụ riêng từng người, không "
         "đổi được ngôn ngữ và không phát lại theo nhu cầu."),
        ("Rào cản ngôn ngữ: ", "khách quốc tế không đọc được tiếng Việt; nội dung lịch sử – tôn giáo cần "
         "bản dịch chính xác, có kiểm duyệt."),
        ("Hạ tầng mạng không ổn định: ", "sóng di động trong khu vực không đồng đều, ảnh hưởng đến các ứng "
         "dụng phụ thuộc hoàn toàn vào máy chủ."),
        ("Chi phí vận hành nội dung: ", "mỗi lần sửa nội dung phải can thiệp mã nguồn hoặc in lại biển bảng, "
         "không phù hợp với ban quản lý chùa."),
    ])

    h2("1.3. Mục tiêu của đồ án")
    numbered([
        ("Tự động phát thuyết minh đúng điểm ", "khi khách đến gần, không cần bấm tìm."),
        ("Hỗ trợ 4 ngôn ngữ ", "(Tiếng Việt, English, 中文, 한국어) cho cả giao diện và nội dung."),
        ("Hoạt động được khi mạng yếu hoặc mất mạng ", "nhờ gói nội dung và audio tải sẵn."),
        ("Cho phép ban quản lý tự cập nhật ", "điểm tham quan, bản dịch, audio và tuyến tham quan qua CMS."),
        ("Đo lường được hiệu quả ", "bằng lượt nghe, tỉ lệ nghe hết, phân bố ngôn ngữ và bản đồ nhiệt vị trí."),
    ])

    h2("1.4. Phạm vi thực hiện")
    para("Đồ án tập trung vào một ngôi chùa với 7 điểm tham quan và 4 ngôn ngữ đã có nội dung. Sản phẩm "
         "gồm hai khu vực tách biệt trong cùng mã nguồn frontend: khu vực khách (không đăng nhập) và khu vực "
         "quản trị (đăng nhập bằng tài khoản admin). Bản web đã được export và kiểm chứng; bản native chạy "
         "qua Expo Go trên thiết bị thật.")
    bullets([
        ("Trong phạm vi: ", "danh sách và chi tiết POI; phát audio/TTS; bản đồ; geofence tự động; cài đặt "
         "độ nhạy – bán kính – tốc độ đọc; gói offline; ghi lượt nghe và toạ độ ẩn danh; CMS POI, bản dịch, "
         "tuyến, audio; dashboard và thống kê."),
        ("Ngoài phạm vi: ", "QR code (đã loại bỏ khỏi DB, API và giao diện), tài khoản cho khách, thanh toán, "
         "đặt vé, AR, chỉ đường turn-by-turn, chatbot, nội dung ja/fr, phát hành lên App Store/Google Play."),
    ])

    h2("1.5. Người dùng và nhu cầu")
    table_caption("Các nhóm người dùng chính")
    table(
        ["Persona", "Nhu cầu", "Điều làm họ hài lòng"],
        [
            ["Khách nội địa đi tự túc", "Biết mình đang ở đâu, nghe ngay không thao tác",
             "Tự phát trong 2–8 giây khi vào vùng, tiếng Việt chuẩn"],
            ["Khách quốc tế", "Nội dung đúng ngôn ngữ, không phải đọc biển",
             "en/zh/ko có audio riêng, chọn một lần là ghi nhớ"],
            ["Khách đi nhóm đông, mạng yếu", "Không phụ thuộc 4G", "Gói offline + audio tải sẵn"],
            ["Ban quản lý chùa", "Tự sửa nội dung, biết khách nghe gì",
             "CMS 4 nhóm chức năng + dashboard, không cần lập trình viên"],
        ],
        [4.2, 5.6, 6.2], size=10)

    h2("1.6. Điểm nổi bật của giải pháp")
    numbered([
        ("Tự động hoá theo ngữ cảnh: ", "kết hợp bán kính kích hoạt, độ ưu tiên, thời gian xác nhận "
         "(debounce) và thời gian chờ (cooldown) để hạn chế phát sai và phát lặp."),
        ("Ưu tiên ngoại tuyến: ", "gói nội dung có phiên bản, lưu trên thiết bị; audio được tải trước; "
         "lượt nghe và toạ độ xếp hàng chờ gửi lại."),
        ("Nội dung tách khỏi mã nguồn: ", "CMS cập nhật trực tiếp cơ sở dữ liệu, app khách nhận qua "
         "`/api/sync` mà không cần phát hành phiên bản mới."),
        ("Xử lý bất đồng bộ: ", "dịch và tổng hợp giọng nói chạy qua job queue, API phản hồi ngay, "
         "worker tự retry khi lỗi."),
        ("Đo lường hành vi ẩn danh: ", "lượt nghe có thời lượng, trạng thái hoàn thành; toạ độ gom thành "
         "bản đồ nhiệt mà không gắn với tài khoản."),
        ("Quy trình kiểm soát chất lượng: ", "lint, unit test, kiểm tra frontend, export web và build image "
         "được tự động hoá bằng GitHub Actions."),
    ])

    h2("1.7. Bố cục tài liệu")
    para("Tài liệu được tổ chức thành 8 chương và 6 phụ lục. Các chương 2–6 tương ứng với phần phân tích – "
         "thiết kế trong báo cáo; chương 7 cung cấp minh chứng kiểm thử; chương 8 là đánh giá và định hướng. "
         "Phụ lục A chứa bảng yêu cầu đầy đủ 34 mục để đưa vào báo cáo mà không cần chép lại; Phụ lục B là "
         "kịch bản kiểm thử chấp nhận; Phụ lục C–F hỗ trợ triển khai, phân bổ nội dung và bảo vệ.")


# --------------------------------------------------------------------------
# Chương 2
# --------------------------------------------------------------------------

def chapter2(doc):
    h1("Chương 2. PHÂN TÍCH YÊU CẦU VÀ PHẠM VI MVP")

    h2("2.1. Tác nhân của hệ thống")
    table_caption("Tác nhân và trách nhiệm")
    table(
        ["Tác nhân", "Loại", "Quyền / trách nhiệm"],
        [
            ["Khách tham quan", "Người dùng ẩn danh", "Xem nội dung, nghe thuyết minh, xem bản đồ, chỉnh cài đặt; không đăng nhập"],
            ["Quản trị viên", "Người dùng có tài khoản", "Đăng nhập JWT; quản lý POI, bản dịch, tuyến, audio; xem dashboard và thống kê"],
            ["GPS thiết bị", "Hệ thống", "Cung cấp toạ độ foreground và background cho geofence"],
            ["narration-service", "Hệ thống", "Dịch nội dung và tổng hợp giọng nói qua Gemini/Google TTS"],
        ],
        [4.0, 4.4, 7.6], size=10)

    h2("2.2. Yêu cầu chức năng")
    para("Yêu cầu chức năng được mã hoá từ PR-01 đến PR-34, chia theo bốn nhóm: nội dung – thuyết minh, "
         "định vị – tự động phát, bản đồ – offline – cài đặt, và quản trị. Mức ưu tiên theo MoSCoW: "
         "Must (bắt buộc cho MVP), Should (nên có), Could (tuỳ chọn). Trạng thái được xác định theo nguyên tắc: "
         "“Đạt” khi đã có trong mã nguồn và kiểm chứng trên bản web export; “Một phần” khi đã có mã nguồn "
         "nhưng chưa kiểm chứng đủ (thường là phần native); “Chưa” khi chưa triển khai.")

    table_caption("Tổng hợp yêu cầu chức năng theo nhóm")
    table(
        ["Nhóm", "Mã PR", "Số lượng", "Must / Should / Could", "Trạng thái"],
        [
            ["A. Nội dung & thuyết minh", "PR-01 → PR-10", "10", "7 / 2 / 1", "10 Đạt"],
            ["B. Định vị & tự động phát", "PR-11 → PR-16", "6", "2 / 4 / 0", "5 Đạt, 1 Một phần"],
            ["C. Bản đồ, offline, cài đặt", "PR-17 → PR-24", "8", "2 / 5 / 1", "8 Đạt"],
            ["D. Quản trị (admin)", "PR-25 → PR-34", "10", "4 / 5 / 1", "10 Đạt"],
            ["Tổng cộng", "PR-01 → PR-34", "34", "15 / 16 / 3", "33 Đạt, 1 Một phần"],
        ],
        [5.0, 3.4, 2.0, 3.0, 2.6], size=10, align_center=[False, True, True, True, True])

    para("Bảng đầy đủ 34 yêu cầu (nội dung, tiêu chí chấp nhận, nguồn đối chiếu) được đặt trong Phụ lục A để "
         "thuận tiện đưa nguyên bảng vào báo cáo. Một số yêu cầu cốt lõi:")
    bullets([
        ("PR-03 – Phát audio thuyết minh: ", "ưu tiên file audio từ `audio_url`; nếu thiếu hoặc lỗi thì đọc "
         "bằng TTS thiết bị. Đây là cơ chế bảo đảm luôn có tiếng nói kể cả khi file chưa sinh xong."),
        ("PR-12 – Geofence theo bán kính và ưu tiên: ", "chọn POI trong `trigger_radius_m`; khi các vùng "
         "chồng nhau, chọn theo `priority` cao hơn, sau đó theo khoảng cách tới tâm."),
        ("PR-13 – Debounce và cooldown: ", "phải ở trong vùng liên tục 2–8 giây mới phát; sau khi phát, "
         "POI bị khoá 10 phút để tránh lặp."),
        ("PR-19 – Gói nội dung offline: ", "`GET /api/sync` trả một gói có phiên bản, lưu vào SQLite (native) "
         "hoặc AsyncStorage (web)."),
        ("PR-25 – Đăng nhập quản trị: ", "mật khẩu băm bcrypt trong PostgreSQL, JWT hạn 12 giờ."),
        ("PR-27 – CRUD điểm tham quan: ", "ràng buộc toạ độ, bán kính 5–2000 m, priority 0–100, mã chuẩn hoá."),
    ])

    h2("2.3. Yêu cầu phi chức năng")
    table_caption("Bảy yêu cầu phi chức năng")
    table(
        ["Mã", "Yêu cầu", "Phạm vi / hành vi", "Ưu tiên", "Trạng thái"],
        [
            ["NF-01", "Bảo mật cơ bản", "Mật khẩu bcrypt; JWT và requireRole('admin'); validate toạ độ, bán kính, priority", "Must", "Đạt"],
            ["NF-02", "Hiệu năng API", "Dịch/TTS chạy nền; API trả ngay; index cho pois, poi_listens, location_tracks, job_queue", "Must", "Đạt"],
            ["NF-03", "Chịu lỗi mạng", "Cache nội dung + audio; hàng đợi gửi lại; fallback dữ liệu rút gọn", "Must", "Đạt"],
            ["NF-04", "Triển khai", "Docker Compose 5 dịch vụ; health check cho db và narration", "Should", "Đạt"],
            ["NF-05", "CI", "Lint + unit test backend; check + export web; build image; publish GHCR", "Should", "Đạt"],
            ["NF-06", "Tài liệu API", "Postman collection + README backend/frontend", "Could", "Đạt"],
            ["NF-07", "Tương thích", "Web + iOS + Android (Expo); web đã kiểm chứng, native cần thiết bị thật", "Must", "Một phần"],
        ],
        [1.5, 3.6, 7.6, 1.5, 1.8], size=9.5, align_center=[True, False, False, True, True])

    h2("2.4. Phạm vi bắt buộc của MVP")
    table_caption("Các hạng mục bắt buộc của MVP")
    table(
        ["Module", "Hạng mục", "PR"],
        [
            ["Khách – nội dung", "Danh sách + chi tiết 7 POI; phát audio/TTS; 4 ngôn ngữ; thuyết minh 8–10 câu", "PR-01 → PR-07"],
            ["Khách – tự động", "Quyền vị trí; geofence + priority; debounce/cooldown; lọc GPS nhiễu; popup mới thay cũ", "PR-09, PR-11 → PR-14"],
            ["Khách – bản đồ", "Bản đồ có vị trí hiện tại, marker, vòng bán kính", "PR-17"],
            ["Khách – offline", "Gói `/api/sync`, lưu thiết bị, dùng lại khi mất mạng", "PR-19"],
            ["Quản trị", "Đăng nhập; dashboard; CRUD POI; CMS bản dịch", "PR-25 → PR-28"],
            ["Phi chức năng", "Bảo mật JWT/validate; API phản hồi nhanh; chịu lỗi mạng; web + native", "NF-01 → NF-03, NF-07"],
        ],
        [3.6, 9.8, 2.6], size=10)

    h2("2.5. User story")
    table_caption("Mười user story của MVP")
    table(
        ["Mã", "User story", "Ưu tiên", "Tiêu chí chấp nhận"],
        [
            ["US-01", "Là khách, tôi muốn nghe thuyết minh ngay khi đến gần một điểm mà không phải bấm gì", "Must", "Vào vùng POI, sau debounce popup mở và audio phát; không lặp trong 10 phút"],
            ["US-02", "Là khách quốc tế, tôi muốn chọn ngôn ngữ và nghe đúng tiếng đó", "Must", "Chọn EN → tiêu đề, mô tả, audio đều tiếng Anh"],
            ["US-03", "Là khách, tôi muốn xem bản đồ để biết các điểm và khoảng cách", "Must", "Marker + vòng bán kính đúng; chạm marker mở chi tiết"],
            ["US-04", "Là khách ở nơi sóng yếu, tôi vẫn muốn nghe được", "Must", "Sau một lần đồng bộ, tắt mạng vẫn mở app và phát audio cache"],
            ["US-05", "Là khách, tôi muốn âm thanh không chồng khi đi qua nhiều điểm", "Must", "Popup mới dừng bản đang đọc"],
            ["US-06", "Là admin, tôi muốn đăng nhập an toàn", "Must", "Sai mật khẩu bị từ chối; token 12 giờ"],
            ["US-07", "Là admin, tôi muốn thêm/sửa điểm và nghe thử ngay", "Must", "CRUD POI + audio; app khách cập nhật sau đồng bộ"],
            ["US-08", "Là admin, tôi muốn sửa bản dịch từng ngôn ngữ", "Must", "Lưu bản dịch → `/api/sync` trả nội dung mới"],
            ["US-09", "Là admin, tôi muốn biết điểm nào được nghe nhiều, nghe hết hay bỏ giữa chừng", "Should", "Dashboard + tab Thống kê hiển thị top POI, tỉ lệ hoàn thành"],
            ["US-10", "Là admin, tôi muốn theo dõi khách đang truy cập", "Should", "Số online và phân bố ngôn ngữ"],
        ],
        [1.5, 6.6, 1.5, 6.4], size=9.5, align_center=[True, False, True, False])

    h2("2.6. Ngoài phạm vi MVP")
    table_caption("Các hạng mục chủ động loại khỏi phạm vi")
    table(
        ["Hạng mục", "Lý do"],
        [
            ["QR code / quét mã tại điểm", "Đã bị loại khỏi phạm vi đồ án; đã xoá khỏi DB, API và giao diện"],
            ["Đăng nhập / tài khoản cho khách", "Khách dùng ẩn danh bằng deviceId, giảm ma sát khi sử dụng"],
            ["Thanh toán, đặt vé, thương mại điện tử", "Không thuộc mục tiêu thuyết minh"],
            ["Nhiều chùa / nhiều địa điểm trong một app", "Dữ liệu hỗ trợ mở rộng nhưng MVP chỉ 1 chùa, 7 POI"],
            ["AR, chỉ đường turn-by-turn, chatbot", "Giá trị cao nhưng không cần để chứng minh vòng lặp cốt lõi"],
            ["Nội dung ja/fr", "DB khai báo sẵn nhưng chưa có bản dịch/audio và chưa có giao diện"],
            ["Phát hành App Store / Google Play", "MVP demo bằng Expo Go và bản web export"],
            ["Đa ngôn ngữ cho trang admin", "Trang quản trị dùng tiếng Việt"],
        ],
        [6.2, 9.8], size=10)

    h2("2.7. Kế hoạch thực hiện")
    table_caption("Bốn sprint thực hiện đồ án")
    table(
        ["Sprint", "Mục tiêu", "Hạng mục chính", "Kết quả"],
        [
            ["Sprint 0", "Dựng khung và dữ liệu", "Docker Compose, schema 10 bảng, seed POI/ngôn ngữ/admin, API public + auth, 2 khu vực route", "API + DB chạy, đăng nhập admin"],
            ["Sprint 1", "Vòng lặp nghe cơ bản", "Danh sách, chi tiết, phát audio/TTS, ghi lượt nghe, i18n 4 ngôn ngữ, chống trùng", "Nghe thủ công được 7 POI"],
            ["Sprint 2", "Tự động & offline", "Geofence, debounce/cooldown, background task, `/api/sync`, cache audio, hàng đợi, bản đồ, Cài đặt", "Core loop hoàn chỉnh, demo không mạng"],
            ["Sprint 3", "Quản trị & vận hành", "CMS POI/bản dịch/tuyến/audio, dashboard, lịch sử + CSV, phân tích + heatmap, job queue, CI/CD", "Sản phẩm đủ bàn giao và bảo vệ"],
        ],
        [2.0, 3.8, 7.0, 3.2], size=9.5)

    h2("2.8. Định nghĩa “MVP đạt”")
    numbered([
        "7/7 POI hiển thị đủ 4 ngôn ngữ, mỗi ngôn ngữ có audio.",
        "Đứng trong bán kính một POI, sau debounce app tự mở popup và phát; đi sang POI khác không chồng tiếng.",
        "Tắt mạng sau khi đã đồng bộ: app mở bình thường, phát được audio đã tải, lượt nghe được xếp hàng và gửi lại.",
        "Admin đăng nhập, tạo/sửa POI và bản dịch; thay đổi hiển thị trên app sau khi đồng bộ.",
        "Dashboard hiển thị số online, tổng lượt nghe, lượt nghe theo POI/ngôn ngữ, tỉ lệ nghe hết và heatmap.",
        "`npm run check` + `npm run export:web` (frontend), `npm run lint` + `npm test` (backend) đạt; CI xanh.",
        "Không còn thành phần QR trong DB, API và giao diện.",
    ])
    para("Các tiêu chí trên được dùng làm cơ sở đối chiếu ở Chương 7. Kết quả thực tế: 6/7 tiêu chí đạt hoàn "
         "toàn, riêng tiêu chí liên quan đến theo dõi nền (background) mới kiểm chứng ở mức mã nguồn và cần "
         "thử thêm trên thiết bị thật.")


# --------------------------------------------------------------------------
# Chương 3
# --------------------------------------------------------------------------

def chapter3(doc):
    h1("Chương 3. KIẾN TRÚC HỆ THỐNG VÀ CÔNG NGHỆ")

    h2("3.1. Kiến trúc tổng thể")
    para("Hệ thống theo mô hình client – server, triển khai bằng Docker Compose với năm dịch vụ: cơ sở dữ "
         "liệu PostgreSQL, API Express, worker xử lý hàng đợi, narration-service (dịch và tổng hợp giọng nói) "
         "và Adminer phục vụ phát triển. Ứng dụng khách là một project Expo duy nhất, đóng gói được cho web, "
         "iOS và Android; bên trong chia hai khu vực route tách biệt là `/user` và `/admin`.")
    figure(os.path.join(DIA, "architecture.png"),
           "Kiến trúc triển khai của hệ thống", width_cm=16.0, max_height=19)

    para("Luồng dữ liệu chính đi theo bốn trục: (1) ứng dụng gọi REST API qua HTTPS/JSON; (2) API đọc – ghi "
         "nội dung, phiên, lượt nghe và toạ độ trong PostgreSQL, đồng thời phục vụ file trong volume audio và "
         "uploads; (3) API và worker gọi narration-service qua HTTP nội bộ để dịch và sinh audio; (4) "
         "narration-service gọi Gemini API/Google TTS rồi ghi file WAV vào volume dùng chung. Việc tách "
         "narration-service khỏi API giúp phần gọi AI (chậm, dễ lỗi, tốn chi phí) không chặn các request "
         "nghiệp vụ và có thể thay nhà cung cấp mà không sửa API.")

    table_caption("Thành phần hệ thống và vai trò")
    table(
        ["Thành phần", "Vai trò", "Công nghệ"],
        [
            ["Ứng dụng (frontend)", "Hai khu vực `/user` (khách) và `/admin` (quản trị); xử lý geofence, phát audio, cache offline", "Expo SDK 58, React Native 0.88, react-native-web 0.21, expo-router"],
            ["API (backend)", "REST công khai + quản trị; xác thực JWT; validate; điều phối job", "Node.js, Express 5, pg"],
            ["Cơ sở dữ liệu", "Nội dung, tài khoản, phiên ẩn danh, lượt nghe, toạ độ, hàng đợi job", "PostgreSQL 16 + pgcrypto"],
            ["narration-service", "Dịch nội dung và tổng hợp giọng nói, tách khỏi API", "Express, Gemini API, Google Translate TTS"],
            ["Worker", "Lấy job trong `job_queue` bằng `FOR UPDATE SKIP LOCKED`, gọi narration-service, retry khi lỗi", "Node.js"],
            ["Lưu trữ audio", "File `.wav`/`.mp3` phục vụ qua `/audio/*`", "Volume Docker"],
            ["Lưu trữ upload", "Ảnh POI và file audio do admin tải lên (≤ 20 MB)", "Volume Docker + multer"],
            ["Adminer", "Xem và thao tác cơ sở dữ liệu khi phát triển", "Adminer (:8080)"],
            ["CI/CD", "Lint, test, export web, build/publish image, deploy SSH", "GitHub Actions, GHCR"],
        ],
        [3.4, 8.2, 4.4], size=9.5)

    h2("3.2. Công nghệ sử dụng")
    table_caption("Ngăn xếp công nghệ theo từng lớp")
    table(
        ["Lớp", "Công nghệ chính"],
        [
            ["Frontend", "Expo SDK 58, React Native 0.88, React 19, expo-router, react-native-web"],
            ["Vị trí", "expo-location (foreground + background), expo-task-manager"],
            ["Âm thanh", "expo-audio (phát file), expo-speech (TTS thiết bị)"],
            ["Lưu offline", "expo-sqlite (native), AsyncStorage (web và fallback), expo-file-system (cache audio)"],
            ["Bản đồ", "Leaflet (web), react-native-maps (native)"],
            ["Backend", "Express 5, jsonwebtoken (12 giờ), bcrypt qua pgcrypto, multer (≤ 20 MB)"],
            ["Dữ liệu", "PostgreSQL 16, pgcrypto, ENUM, JSONB, partial unique index"],
            ["AI", "Gemini API (dịch, TTS), Google Translate TTS cho giọng tiếng Việt"],
            ["Hạ tầng", "Docker Compose (db, api, worker, narration, adminer), GitHub Actions, GHCR"],
        ],
        [3.2, 12.8], size=10, first_col_bold=True)

    h2("3.3. Các luồng nghiệp vụ chính")
    h3("3.3.1. Chuẩn bị nội dung (quản trị viên)")
    numbered([
        "Tạo POI kèm bản dịch tiếng Việt bắt buộc (tiêu đề và nội dung thuyết minh).",
        "Hệ thống xếp job dịch cho các ngôn ngữ còn thiếu (`poi.translate`).",
        "Khi có bản dịch, xếp job tổng hợp giọng nói (`poi.tts`) và ghi file vào volume audio.",
        "Quản trị viên kiểm tra trong tab Bản dịch/Audio, nghe thử và duyệt nội dung.",
    ])
    h3("3.3.2. Sử dụng tại chùa (khách tham quan)")
    numbered([
        "Mở ứng dụng, đồng bộ gói nội dung qua `/api/sync` (có phiên bản và thời điểm tạo).",
        "Cấp quyền vị trí; ứng dụng theo dõi GPS ở foreground với sai số cao, mỗi 5 m hoặc 3 giây.",
        "Geofence chọn POI trong bán kính, ưu tiên theo `priority` rồi khoảng cách.",
        "Sau thời gian debounce, ứng dụng dừng bản đang phát, mở popup và phát đúng ngôn ngữ.",
        "Ghi lượt nghe `source=auto`; nếu mất mạng thì đưa vào hàng đợi cục bộ.",
    ])
    h3("3.3.3. Ngoại tuyến")
    numbered([
        "Gói nội dung và danh sách audio được lưu trên thiết bị sau lần đồng bộ đầu tiên.",
        "Khi mất mạng, ứng dụng đọc bundle trong SQLite/AsyncStorage và phát audio đã tải.",
        "Lượt nghe (tối đa 300) và toạ độ (tối đa 1000) được xếp hàng chờ.",
        "Khi có mạng, ứng dụng gửi lại theo lô; server chống trùng bằng `client_id`.",
    ])
    h3("3.3.4. Đo lường")
    numbered([
        "Heartbeat 30 giây/lần cập nhật `app_sessions.last_seen` để đếm số đang truy cập.",
        "Mỗi lượt nghe lưu POI, ngôn ngữ, nguồn (auto/manual), thời lượng và trạng thái hoàn thành.",
        "Toạ độ ẩn danh gom thành bản đồ nhiệt theo ô khoảng 110 m (`round(lat,3)`, `round(lng,3)`).",
        "Dashboard và tab Thống kê tổng hợp top POI, phân bố ngôn ngữ, tỉ lệ nghe hết.",
    ])

    h2("3.4. Cơ chế hàng đợi công việc")
    para("Bảng `job_queue` lưu các job dịch và TTS. API chỉ ghi job rồi trả ngay; worker chạy tiến trình "
         "riêng, lấy job theo thứ tự ưu tiên thời gian và giữ job bằng `FOR UPDATE SKIP LOCKED` để nhiều "
         "worker có thể chạy song song mà không tranh nhau. Mỗi job có `dedupe_key` duy nhất theo POI và "
         "ngôn ngữ, nên bấm “dịch lại” nhiều lần không sinh thêm job trùng. Khi lỗi, job được trả về trạng "
         "thái chờ với thời gian chạy lùi 30 giây × số lần thử.")
    table_caption("Bốn trạng thái của một job")
    table(
        ["Trạng thái", "Ý nghĩa", "Điều kiện chuyển", "Ghi chú"],
        [
            ["pending", "Đang chờ xử lý", "Được worker chọn", "`run_after` quyết định thời điểm được lấy"],
            ["processing", "Worker đang giữ", "Thành công → done; lỗi → failed/pending", "Có `locked_at` để phát hiện job treo"],
            ["done", "Hoàn thành", "—", "Bản dịch/audio đã ghi vào DB hoặc volume"],
            ["failed", "Thất bại", "Hết `max_attempts`", "Lưu `last_error` để chẩn đoán"],
        ],
        [2.2, 4.2, 5.2, 4.4], size=9.5)

    h2("3.5. Kiểm soát chất lượng và triển khai (CI/CD)")
    para("Quy trình tích hợp được khai báo trong `.github/workflows/ci.yml`, kích hoạt khi push hoặc tạo pull "
         "request lên nhánh chính. Bốn nhóm job chạy độc lập:")
    bullets([
        ("Backend: ", "`npm ci`, `npm run lint` (kiểm tra cú pháp toàn bộ file JS) và `npm test` (unit test "
         "validate/geofence)."),
        ("Narration service: ", "cài dependency và `node --check` file entry."),
        ("Frontend: ", "`node scripts/check.cjs` (cú pháp JSX và import tương đối) và `npx expo export "
         "--platform web` để bảo đảm bản web build được."),
        ("Docker: ", "build image API/frontend, publish lên GHCR khi chạy trên nhánh chính; bước deploy SSH "
         "là tuỳ chọn và chỉ chạy khi cấu hình đủ secret."),
    ])
    para("Cách làm này giúp phát hiện sớm lỗi cú pháp, import sai đường dẫn hoặc lỗi build – những lỗi rất dễ "
         "xuất hiện trong dự án React Native nhiều file.")

    h2("3.6. Cấu trúc mã nguồn")
    code_block(
        "Chua_Linh_Ung-deku-Call_API_POI/\n"
        "├─ backend/                  Express API + worker\n"
        "│  ├─ src/routes/            publicRoute, adminRoute, authRoute\n"
        "│  ├─ src/controllers/       public, admin, auth\n"
        "│  ├─ src/services/          Content, public, admin, jobs, narration, uploads\n"
        "│  ├─ src/repositories/      truy vấn SQL theo bảng\n"
        "│  ├─ src/model/             định nghĩa 10 bảng\n"
        "│  ├─ src/jobs/worker.js     tiến trình xử lý job_queue\n"
        "│  └─ test/validate.test.js  13 unit test\n"
        "├─ database/\n"
        "│  ├─ initdb/                01_schema, 02_seed, 03_pagoda_pois\n"
        "│  └─ migrations/            4 migration (job queue, nội dung chùa, thuyết minh dài)\n"
        "├─ narration-service/        dịch + TTS qua HTTP\n"
        "├─ frontend/\n"
        "│  ├─ app/user/              Khám phá, Bản đồ, Cài đặt\n"
        "│  ├─ app/poi/[id].js        chi tiết điểm tham quan\n"
        "│  ├─ app/admin/             đăng nhập + 7 tab quản trị\n"
        "│  └─ src/shared, src/user/  api, i18n, geofence, narrator, offline, UI\n"
        "├─ docs/                     tài liệu 01–06, sơ đồ, báo cáo\n"
        "├─ docker-compose.yml\n"
        "└─ .github/workflows/ci.yml")

    table_caption("Thống kê mã nguồn theo thư mục")
    table(
        ["Thư mục", "Số file", "Số dòng", "Ghi chú"],
        [
            ["backend/src", "44", "2.076", "API, service, repository, model, worker"],
            ["backend/test", "1", "75", "Unit test validate/geofence"],
            ["frontend/app", "18", "1.717", "Route và màn hình user/admin"],
            ["frontend/src", "23", "1.874", "Thư viện dùng chung và logic người dùng"],
            ["narration-service/src", "2", "116", "Dịch và tổng hợp giọng nói"],
            ["database", "7", "481", "Schema, seed, migration"],
            ["Tổng", "95", "6.339", "Không tính node_modules và file sinh tự động"],
        ],
        [4.6, 2.4, 2.4, 6.6], size=10, align_center=[False, True, True, False])

    h2("3.7. Các quyết định thiết kế quan trọng")
    table_caption("Quyết định thiết kế và đánh đổi")
    table(
        ["Quyết định", "Lý do", "Đánh đổi"],
        [
            ["Geofence chạy phía client", "Không phụ thuộc mạng, phản hồi nhanh, không gửi toạ độ liên tục lên server", "Logic nằm trong app nên khó cập nhật tức thời; phải giữ gói nội dung đồng bộ"],
            ["Tách narration-service", "Cô lập phần gọi AI chậm/lỗi; dễ thay nhà cung cấp", "Thêm một dịch vụ và một chặng HTTP nội bộ"],
            ["Job queue trong PostgreSQL", "Không cần thêm Redis/RabbitMQ; giao dịch và job cùng một DB", "Không phù hợp nếu tải job rất lớn"],
            ["Nội dung tách khỏi mã nguồn", "Ban quản lý tự sửa, không cần phát hành app", "Phải quản lý phiên bản gói và đồng bộ hai chiều"],
            ["Ẩn danh bằng deviceId", "Giảm ma sát, phù hợp khách vãng lai; tránh dữ liệu cá nhân", "Không có lịch sử theo tài khoản; chống trùng chỉ tương đối"],
        ],
        [4.4, 6.6, 5.0], size=9.5)


# --------------------------------------------------------------------------
# Chương 4
# --------------------------------------------------------------------------

def chapter4(doc):
    h1("Chương 4. THIẾT KẾ CƠ SỞ DỮ LIỆU")

    h2("4.1. Lựa chọn PostgreSQL")
    para("Cơ sở dữ liệu là PostgreSQL 16, khởi tạo bằng các script SQL trong `database/initdb` và bốn "
         "migration. Lý do lựa chọn:")
    bullets([
        ("Kiểu dữ liệu phong phú: ", "ENUM cho vai trò và loại POI; JSONB cho payload job; NUMERIC cho toạ độ."),
        ("Ràng buộc mạnh: ", "khoá ngoại, CHECK, unique một phần (partial unique index) bảo vệ tính toàn vẹn."),
        ("Hàng đợi nhẹ: ", "`FOR UPDATE SKIP LOCKED` cho phép nhiều worker lấy job song song mà không cần "
         "hệ thống message queue riêng."),
        ("Mã hoá mật khẩu tại DB: ", "extension `pgcrypto` cung cấp `crypt()` và `gen_salt('bf')`, tránh "
         "phải cài thêm thư viện bcrypt ở tầng Node."),
        ("Truy vấn phân tích thuận lợi: ", "các hàm `date_trunc`, `round`, `avg`, `count` phục vụ dashboard "
         "và heatmap."),
    ])

    h2("4.2. Sơ đồ thực thể – liên kết (ERD)")
    figure(os.path.join(DIA, "erd.png"),
           "Sơ đồ ERD với 10 bảng nghiệp vụ", width_cm=16.4, max_height=17)
    para("Sơ đồ gồm bốn nhóm bảng: nhóm nội dung (`pois`, `poi_translations`, `tours`, "
         "`tour_translations`, `tour_pois`), nhóm danh mục (`languages`, `accounts`), nhóm đo lường "
         "(`app_sessions`, `poi_listens`, `location_tracks`) và bảng hạ tầng `job_queue`. Các bảng đo lường "
         "được thiết kế để ghi nhanh, hạn chế ràng buộc khoá ngoại không cần thiết.")

    h2("4.3. Danh mục các bảng")
    table_caption("Mười bảng trong cơ sở dữ liệu")
    table(
        ["STT", "Bảng", "Vai trò", "Khoá chính"],
        [
            ["1", "accounts", "Tài khoản quản trị", "id"],
            ["2", "languages", "Danh mục ngôn ngữ", "code"],
            ["3", "pois", "Điểm tham quan và cấu hình geofence", "id"],
            ["4", "poi_translations", "Bản dịch, nội dung thuyết minh, audio", "(poi_id, language_code)"],
            ["5", "tours", "Tuyến tham quan", "id"],
            ["6", "tour_translations", "Tên/mô tả tuyến theo ngôn ngữ", "(tour_id, language_code)"],
            ["7", "tour_pois", "Thứ tự điểm dừng trong tuyến", "(tour_id, poi_id)"],
            ["8", "app_sessions", "Phiên thiết bị ẩn danh, heartbeat", "device_id"],
            ["9", "poi_listens", "Lượt nghe và tiến độ", "id"],
            ["10", "location_tracks", "Toạ độ ẩn danh cho heatmap", "id"],
            ["—", "job_queue", "Hàng đợi dịch/TTS", "id"],
        ],
        [1.2, 3.6, 8.2, 3.0], size=10, align_center=[True, False, False, False])
    para("Ghi chú: `job_queue` là bảng hạ tầng, không thuộc mô hình nội dung, nhưng được liệt kê cùng để đủ "
         "bức tranh vận hành. Như vậy tổng số bảng vật lý là 11; tài liệu dùng cách gọi “10 bảng nghiệp vụ + "
         "1 bảng hàng đợi”.", indent=1.0, italic=True, size=11)

    h2("4.4. Quan hệ và hành vi xoá")
    table_caption("Các quan hệ khoá ngoại")
    table(
        ["Quan hệ", "Bản số", "Khoá ngoại", "Hành vi xoá"],
        [
            ["languages – poi_translations", "1 : N", "poi_translations.language_code", "Không cascade (ngôn ngữ là danh mục)"],
            ["pois – poi_translations", "1 : N", "poi_translations.poi_id", "ON DELETE CASCADE"],
            ["languages – tour_translations", "1 : N", "tour_translations.language_code", "Không cascade"],
            ["tours – tour_translations", "1 : N", "tour_translations.tour_id", "ON DELETE CASCADE"],
            ["pois – tour_pois", "1 : N", "tour_pois.poi_id", "ON DELETE CASCADE"],
            ["tours – tour_pois", "1 : N", "tour_pois.tour_id", "ON DELETE CASCADE"],
            ["pois – poi_listens", "1 : N", "poi_listens.poi_id", "ON DELETE CASCADE"],
        ],
        [5.0, 2.0, 5.6, 3.4], size=9.5, align_center=[False, True, False, False])

    para("Ngoài các khoá ngoại khai báo, có bốn quan hệ logic được cố ý bỏ ràng buộc để bảo vệ dữ liệu lịch "
         "sử và giảm chi phí ghi:")
    bullets([
        "`poi_listens.language_code` ↔ `languages.code`: bản ghi lịch sử vẫn còn nếu ngôn ngữ bị tắt.",
        "`poi_listens.device_id` ↔ `app_sessions.device_id`: cùng một thiết bị ẩn danh nhưng không chặn ghi "
        "lượt nghe nếu phiên chưa tồn tại.",
        "`location_tracks.device_id`: toạ độ ẩn danh, không liên kết tài khoản.",
        "`job_queue` độc lập: payload JSONB tự mô tả (`{poiId, lang}`), tránh phụ thuộc cứng vào bảng nội dung.",
    ])

    h2("4.5. Từ điển dữ liệu")
    para("Phần này mô tả các cột quan trọng của từng bảng, kèm kiểu dữ liệu và ràng buộc. Đây là nguồn trực "
         "tiếp để viết mục “Thiết kế cơ sở dữ liệu” trong báo cáo.")

    h3("4.5.1. accounts – tài khoản quản trị")
    table_caption("Cấu trúc bảng accounts")
    table(
        ["Cột", "Kiểu", "Ràng buộc", "Mô tả"],
        [
            ["id", "BIGINT", "PK, identity", "Khoá chính"],
            ["email", "VARCHAR(150)", "NOT NULL, UNIQUE", "Tên đăng nhập"],
            ["password_hash", "TEXT", "NOT NULL", "`crypt(password, gen_salt('bf'))` – bcrypt"],
            ["full_name", "VARCHAR(100)", "NOT NULL", "Tên hiển thị"],
            ["role", "account_role", "NOT NULL", "Enum hiện chỉ có `admin`"],
            ["is_active", "BOOLEAN", "DEFAULT TRUE", "Khoá tài khoản"],
            ["created_at", "TIMESTAMPTZ", "DEFAULT now()", "Thời điểm tạo"],
        ],
        [3.4, 3.4, 4.2, 5.0], size=9.5)

    h3("4.5.2. languages – danh mục ngôn ngữ")
    table_caption("Cấu trúc bảng languages")
    table(
        ["Cột", "Kiểu", "Ràng buộc", "Mô tả"],
        [
            ["code", "VARCHAR(5)", "PK", "`vi`, `en`, `zh`, `ko`, `ja`, `fr`"],
            ["name", "VARCHAR(50)", "NOT NULL", "Tên hiển thị"],
            ["is_active", "BOOLEAN", "DEFAULT TRUE", "Bật/tắt ngôn ngữ"],
        ],
        [3.4, 3.4, 4.2, 5.0], size=9.5)

    h3("4.5.3. pois – điểm tham quan")
    table_caption("Cấu trúc bảng pois")
    table(
        ["Cột", "Kiểu", "Ràng buộc", "Mô tả"],
        [
            ["id", "BIGINT", "PK", "Khoá chính"],
            ["code", "VARCHAR(40)", "NOT NULL, UNIQUE", "Mã chuẩn hoá, ví dụ `CONG_TAM_QUAN`"],
            ["category", "poi_category", "DEFAULT other", "gate, statue, hall, garden, viewpoint, other"],
            ["latitude", "NUMERIC(9,6)", "NOT NULL, CHECK −90…90", "Vĩ độ"],
            ["longitude", "NUMERIC(9,6)", "NOT NULL, CHECK −180…180", "Kinh độ"],
            ["trigger_radius_m", "INT", "DEFAULT 10, CHECK > 0", "Bán kính kích hoạt (API cho 5–2000 m)"],
            ["priority", "INT", "DEFAULT 0", "Ưu tiên khi vùng chồng nhau"],
            ["image_url", "TEXT", "", "Ảnh đại diện POI"],
            ["map_url", "TEXT", "", "Link Google Maps/chỉ đường"],
            ["sort_order", "INT", "DEFAULT 0", "Thứ tự trong danh sách"],
            ["is_active", "BOOLEAN", "DEFAULT TRUE", "Ẩn khỏi app khách"],
            ["created_at", "TIMESTAMPTZ", "DEFAULT now()", "Thời điểm tạo"],
        ],
        [3.2, 3.0, 4.4, 5.4], size=9.5)
    para("Index `idx_pois_active (is_active, priority DESC)` phục vụ truy vấn danh sách POI đang hoạt động "
         "theo thứ tự ưu tiên.", indent=0.5, size=11, italic=True)

    h3("4.5.4. poi_translations – bản dịch và thuyết minh")
    table_caption("Cấu trúc bảng poi_translations")
    table(
        ["Cột", "Kiểu", "Ràng buộc", "Mô tả"],
        [
            ["poi_id", "BIGINT", "PK, FK → pois.id CASCADE", "POI được dịch"],
            ["language_code", "VARCHAR(5)", "PK, FK → languages.code", "Khoá chính ghép (POI, ngôn ngữ)"],
            ["title", "VARCHAR(200)", "NOT NULL", "Tiêu đề POI"],
            ["short_description", "TEXT", "", "Một dòng mô tả"],
            ["narration_text", "TEXT", "NOT NULL", "Nội dung đọc (8–10 câu)"],
            ["audio_url", "TEXT", "", "`/audio/poi_<id>_<lang>.wav` do TTS sinh hoặc upload"],
            ["is_auto_translated", "BOOLEAN", "DEFAULT FALSE", "Đánh dấu bản dịch máy, cần duyệt"],
            ["updated_at", "TIMESTAMPTZ", "DEFAULT now()", "Lần cập nhật gần nhất"],
        ],
        [3.2, 3.0, 4.8, 5.0], size=9.5)

    h3("4.5.5. tours, tour_translations, tour_pois – tuyến tham quan")
    table_caption("Cấu trúc nhóm bảng tuyến tham quan")
    table(
        ["Bảng", "Cột chính", "Ghi chú"],
        [
            ["tours", "id PK, code UNIQUE, duration_minutes, is_active", "Tuyến mẫu 45 phút"],
            ["tour_translations", "(tour_id, language_code) PK, name, description", "Tên/mô tả tuyến theo ngôn ngữ"],
            ["tour_pois", "(tour_id, poi_id) PK, stop_order CHECK > 0", "Thứ tự điểm dừng; mỗi POI xuất hiện một lần trong tuyến"],
        ],
        [3.8, 6.6, 5.6], size=9.5)

    h3("4.5.6. app_sessions – phiên thiết bị ẩn danh")
    table_caption("Cấu trúc bảng app_sessions")
    table(
        ["Cột", "Kiểu", "Ghi chú"],
        [
            ["device_id", "VARCHAR(64) PK", "Sinh phía client, không gắn tài khoản"],
            ["lang", "VARCHAR(5)", "Ngôn ngữ đang dùng"],
            ["platform", "VARCHAR(20)", "ios / android / web"],
            ["first_seen", "TIMESTAMPTZ", "Lần đầu truy cập"],
            ["last_seen", "TIMESTAMPTZ", "Heartbeat 30 giây; “online” = trong 30 giây gần nhất"],
        ],
        [3.8, 3.8, 8.4], size=9.5)

    h3("4.5.7. poi_listens – lượt nghe")
    table_caption("Cấu trúc bảng poi_listens")
    table(
        ["Cột", "Kiểu", "Ràng buộc", "Mô tả"],
        [
            ["id", "BIGINT", "PK", "Khoá chính"],
            ["poi_id", "BIGINT", "NOT NULL, FK → pois CASCADE", "POI được nghe"],
            ["language_code", "VARCHAR(5)", "NOT NULL", "Ngôn ngữ đã nghe"],
            ["device_id", "VARCHAR(64)", "", "Thiết bị ẩn danh"],
            ["source", "VARCHAR(10)", "DEFAULT manual", "`auto` (geofence) hoặc `manual`"],
            ["duration_ms", "INT", "DEFAULT 0", "Thời lượng thực nghe"],
            ["completed", "BOOLEAN", "DEFAULT FALSE", "Nghe hết bản thuyết minh"],
            ["client_id", "VARCHAR(48)", "UNIQUE", "Chống ghi trùng khi app gửi lại"],
            ["created_at", "TIMESTAMPTZ", "DEFAULT now()", "Thời điểm ghi nhận"],
        ],
        [3.2, 3.0, 4.4, 5.4], size=9.5)
    para("Index `idx_listens_poi (poi_id, language_code)` và `idx_listens_time (created_at)` phục vụ thống kê "
         "theo điểm, theo ngôn ngữ và theo khoảng ngày.", indent=0.5, size=11, italic=True)

    h3("4.5.8. location_tracks – tuyến di chuyển ẩn danh")
    table_caption("Cấu trúc bảng location_tracks")
    table(
        ["Cột", "Kiểu", "Ghi chú"],
        [
            ["id", "BIGINT PK", "Khoá chính"],
            ["device_id", "VARCHAR(64) NOT NULL", "Cùng deviceId của phiên"],
            ["latitude, longitude", "NUMERIC(9,6)", "Không CHECK để ghi nhanh; API lọc toạ độ hợp lệ"],
            ["accuracy", "NUMERIC(8,2)", "Sai số mét"],
            ["recorded_at", "TIMESTAMPTZ", "Thời điểm ghi nhận"],
        ],
        [4.4, 4.0, 7.6], size=9.5)
    para("Index `idx_tracks_time` và `idx_tracks_device (device_id, recorded_at)`. Heatmap gom ô khoảng 110 m "
         "bằng `round(lat,3), round(lng,3)`.", indent=0.5, size=11, italic=True)

    h3("4.5.9. job_queue – hàng đợi dịch/TTS")
    table_caption("Cấu trúc bảng job_queue")
    table(
        ["Cột", "Kiểu", "Ràng buộc", "Mô tả"],
        [
            ["id", "BIGINT", "PK", "Khoá chính"],
            ["type", "VARCHAR(40)", "NOT NULL", "`poi.translate`, `poi.tts`"],
            ["payload", "JSONB", "DEFAULT {}", "`{poiId, lang}`"],
            ["status", "VARCHAR(12)", "CHECK", "pending / processing / done / failed"],
            ["attempts, max_attempts", "INT", "DEFAULT 0 / 3", "TTS đặt tối đa 5"],
            ["dedupe_key", "VARCHAR(120)", "UNIQUE một phần", "`translate:<poiId>:<lang>`, `tts:<poiId>:<lang>`"],
            ["last_error", "TEXT", "", "Lỗi gần nhất"],
            ["run_after", "TIMESTAMPTZ", "DEFAULT now()", "Thời điểm được chạy (retry lùi giờ)"],
            ["locked_at", "TIMESTAMPTZ", "", "Worker giữ job"],
            ["created_at, updated_at", "TIMESTAMPTZ", "DEFAULT now()", "Thời điểm tạo/cập nhật"],
        ],
        [3.4, 3.2, 4.2, 5.2], size=9.5)
    para("Index `idx_job_queue_pick (status, run_after)` phục vụ `FOR UPDATE SKIP LOCKED`; "
         "`idx_job_queue_dedupe` là unique một phần trên `dedupe_key` để tránh xếp trùng.",
         indent=0.5, size=11, italic=True)

    h2("4.6. Ràng buộc nghiệp vụ quan trọng")
    numbered([
        ("Bản dịch tiếng Việt là bắt buộc ", "khi tạo POI mới (`parseTranslations` yêu cầu `requireVietnamese`)."),
        ("Bán kính 5–2000 m, priority kẹp 0–100, ", "toạ độ phải hợp lệ; kiểm tra ở service chứ không chỉ ở DB."),
        ("Mã POI được chuẩn hoá: ", "chữ hoa, chỉ A–Z, 0–9 và dấu gạch dưới, tối đa 40 ký tự."),
        ("Chống trùng lượt nghe: ", "`client_id` UNIQUE; với `source='auto'`, server bỏ qua nếu cùng thiết bị, "
         "POI và ngôn ngữ trong 30 giây."),
        ("Audio chỉ sinh khi đã có đúng bản dịch ngôn ngữ đó ", "(`translation.language_code === lang`)."),
        ("Job dịch/TTS có `dedupe_key` ", "nên bấm nhiều lần không tạo nhiều job; worker retry lùi 30 giây × số lần."),
        ("Xoá POI cascade ", "bản dịch, điểm dừng tuyến và lịch sử lượt nghe của POI đó."),
    ])

    h2("4.7. Dữ liệu hiện có")
    para("Số liệu dưới đây được truy vấn trực tiếp từ cơ sở dữ liệu đang chạy (`linhung_pagoda`) ngày "
         "17/11/2026, không lấy từ tài liệu kế hoạch:")
    table_caption("Dữ liệu thực tế trong cơ sở dữ liệu")
    table(
        ["Dữ liệu", "Số lượng", "Ghi chú"],
        [
            ["POI", "7", "Đủ 4 ngôn ngữ vi/en/zh/ko, mỗi ngôn ngữ có audio"],
            ["Bản dịch POI", "28", "7 POI × 4 ngôn ngữ; nội dung 8–10 câu/POI"],
            ["Ngôn ngữ có nội dung", "4", "vi, en, zh, ko"],
            ["Ngôn ngữ khai báo", "6", "Thêm ja, fr nhưng chưa có nội dung/audio"],
            ["Tuyến tham quan", "1", "Tuyến đi bộ 45 phút, có thứ tự điểm dừng"],
            ["Lượt nghe", "11", "Dữ liệu mẫu phục vụ dashboard"],
            ["Điểm toạ độ", "122", "Dữ liệu mẫu cho heatmap"],
            ["Job trong hàng đợi", "36", "Chủ yếu là job dịch/TTS đã hoàn thành"],
            ["Audio URL", "28", "100% bản dịch có audio"],
            ["Tài khoản admin", "1", "`admin1@demo.com` (mật khẩu demo, chỉ dùng khi trình diễn)"],
        ],
        [4.6, 2.6, 8.8], size=10, align_center=[False, True, False])
    para("Toạ độ 7 POI trong seed là tương đối, phục vụ demo; cần khảo sát thực địa và hiệu chỉnh trong CMS "
         "trước khi dùng chính thức. Đây là hạn chế đã được ghi rõ trong README và là việc cần làm đầu tiên "
         "khi triển khai thật.", indent=1.0, italic=True)


# --------------------------------------------------------------------------
# Chương 5
# --------------------------------------------------------------------------

def chapter5(doc):
    h1("Chương 5. THIẾT KẾ CHỨC NĂNG")

    h2("5.1. Sơ đồ use case tổng quát")
    para("Hệ thống có hai tác nhân người dùng là khách tham quan (ẩn danh) và quản trị viên; hai tác nhân hệ "
         "thống là GPS thiết bị và narration-service. Sơ đồ dưới đây bao phủ 16 use case, chia thành hai nhóm: "
         "trải nghiệm tại chùa (UC-01 → UC-08) và vận hành nội dung (UC-09 → UC-16).")
    figure(os.path.join(DIA, "usecase.png"),
           "Sơ đồ use case tổng quát", width_cm=15.4, max_height=21)

    h2("5.2. Danh sách use case")
    uc_tables = md_tables(os.path.join(DOCS, "05-usecase.md"))
    uc_rows = uc_tables[1][1:]
    table_caption("Mười sáu use case của hệ thống")
    md_table(
        ["Mã", "Use case", "Tác nhân chính", "Mức độ", "PR", "Màn hình / API"],
        uc_rows,
        [1.5, 4.9, 2.0, 2.5, 1.9, 3.2], size=9,
        center=[True, False, False, False, False, False])

    h2("5.3. Đặc tả UC-03 – Tự động phát thuyết minh theo vị trí")
    para("Đây là use case cốt lõi, quyết định trải nghiệm chính của sản phẩm. Đặc tả dưới đây tập trung vào "
         "các quy tắc xử lý và các trường hợp ngoại lệ đã được cài đặt trong mã nguồn.")
    table_caption("Thông tin chung của UC-03")
    table(
        ["Hạng mục", "Nội dung"],
        [
            ["Tác nhân", "Khách tham quan, GPS thiết bị"],
            ["Mục tiêu", "Phát thuyết minh đúng POI khi khách đến gần mà không cần thao tác"],
            ["Tiền điều kiện", "Đã có gói nội dung (online hoặc cache); đã cấp quyền vị trí foreground"],
            ["Hậu điều kiện", "Popup mở, audio/TTS phát đúng ngôn ngữ; một lượt nghe `source=auto` được ghi hoặc xếp hàng"],
            ["Kích hoạt", "Có điểm GPS mới từ `watchPositionAsync` hoặc background task"],
        ],
        [4.2, 11.8], size=10, first_col_bold=True)

    para("Luồng chính:", indent=0.0, bold=True, space_after=2)
    numbered([
        "Nhận điểm GPS, kiểm tra tính dùng được (sai số ≤ ngưỡng; tốc độ suy ra ≤ 35 m/s).",
        "Chọn POI đang hoạt động trong `trigger_radius_m × radiusScale`, ưu tiên `priority` cao nhất, sau đó gần tâm nhất.",
        "Nếu POI trùng ứng viên trước và đã ở trong vùng ≥ debounce (2–8 giây theo cài đặt) thì xác nhận vào vùng.",
        "Kiểm tra cooldown 10 phút cho POI đó (lưu bền trong AsyncStorage).",
        "Dừng bản đang phát, mở popup và phát thuyết minh theo ngôn ngữ hiện tại.",
        "Ghi lượt nghe `source=auto`; nếu mất mạng thì đưa vào hàng đợi.",
    ])
    para("Luồng thay thế / ngoại lệ:", indent=0.0, bold=True, space_after=2)
    bullets([
        "Chưa đủ thời gian debounce → giữ ứng viên, chờ điểm GPS tiếp theo.",
        "Còn trong cooldown → bỏ qua để không phát lặp.",
        "Không có POI trong vùng → reset trạng thái “đang ở trong vùng”.",
        "GPS sai số lớn hoặc toạ độ nhảy → bỏ điểm, không đổi trạng thái.",
        "App ở nền: background task kiểm tra bằng gói offline, phát TTS best effort và lưu POI chờ; khi mở lại "
        "app, popup được mở nhưng không đọc lại nếu vừa phát dưới 45 giây.",
        "Không có quyền vị trí: chỉ dùng nghe thủ công từ danh sách hoặc bản đồ.",
    ])

    h2("5.4. Đặc tả UC-04 – Nghe thuyết minh thủ công")
    table_caption("Tóm tắt UC-04")
    table(
        ["Hạng mục", "Nội dung"],
        [
            ["Tác nhân", "Khách tham quan"],
            ["Mục tiêu", "Nghe thuyết minh một POI do khách chủ động chọn"],
            ["Tiền điều kiện", "Đã mở được danh sách hoặc bản đồ"],
            ["Hậu điều kiện", "Audio/TTS phát; lượt nghe được ghi kèm tiến độ và trạng thái hoàn thành"],
            ["Kích hoạt", "Khách bấm “Nghe thuyết minh” hoặc chạm marker"],
        ],
        [4.2, 11.8], size=10, first_col_bold=True)
    para("Luồng chính: khách chọn POI từ danh sách, thẻ gần nhất, marker hoặc popup → gọi "
         "`GET /api/pois/:id/narration?lang=xx` → server trả bản dịch và `audioUrl` nếu có → client phát file, "
         "nếu thiếu thì đọc bằng TTS thiết bị → ghi lượt nghe với `clientId` chống trùng → khi phát hết hoặc "
         "khách dừng, gửi `POST /api/listens/:id/finish` kèm `durationMs`, `completed`.")
    para("Các nhánh đáng chú ý: mất mạng thì dùng `getCachedNarration`; thiếu bản dịch thì server xếp job dịch "
         "và trả bản gần nhất; thiếu audio thì xếp job TTS và client đọc tạm bằng TTS thiết bị; ghi lượt nghe "
         "lỗi mạng thì đưa vào hàng đợi; khách dừng giữa chừng thì ghi `completed = false`.")

    h2("5.5. Đặc tả UC-09 và UC-11")
    table_caption("Tóm tắt UC-09 (đăng nhập) và UC-11 (quản lý POI)")
    table(
        ["Hạng mục", "UC-09 – Đăng nhập quản trị", "UC-11 – Quản lý điểm tham quan"],
        [
            ["Tác nhân", "Quản trị viên", "Quản trị viên"],
            ["Tiền điều kiện", "Có tài khoản `is_active = true`", "Đã đăng nhập admin"],
            ["Luồng chính", "Kiểm tra token đã lưu → hiển thị form → `POST /api/auth/login` → so khớp bcrypt → ký JWT 12 giờ → lưu token", "Nhập mã, category, toạ độ, bán kính, priority, ảnh → nhập bản dịch vi → `POST/PUT` → validate → transaction → xếp job dịch/TTS"],
            ["Ngoại lệ", "Sai email/mật khẩu → 401; thiếu trường → 400; token hết hạn → tự đăng xuất", "Dữ liệu sai → 400 và rollback; thiếu bản dịch vi → từ chối; xoá POI → cascade"],
            ["Hậu điều kiện", "Token được lưu, vào được `/admin`", "DB cập nhật; app khách nhận qua `/api/sync`"],
        ],
        [3.0, 6.6, 6.4], size=9.5, first_col_bold=True)

    h2("5.6. Sơ đồ activity")
    para("Hai luồng phức tạp nhất được mô hình hoá bằng sơ đồ activity: tự động phát theo vị trí và đồng bộ "
         "khi mất mạng. Sơ đồ giúp thấy rõ các điểm quyết định và các vòng lặp xử lý.")
    figure(os.path.join(DIA, "activity-auto.png"),
           "Activity – Tự động phát thuyết minh theo vị trí", width_cm=13.6, max_height=22)
    figure(os.path.join(DIA, "activity-offline.png"),
           "Activity – Đồng bộ nội dung và gửi lại dữ liệu khi mất mạng", width_cm=14.2, max_height=21)
    para("Điểm đáng lưu ý trong sơ đồ thứ nhất là vòng lặp GPS không bao giờ kết thúc trong phiên sử dụng: mỗi "
         "điểm GPS mới đều đi qua cùng một chuỗi kiểm tra, nhưng chỉ khi hội đủ bốn điều kiện (điểm dùng được, "
         "có POI trong vùng, đủ debounce, hết cooldown) thì mới phát. Sơ đồ thứ hai cho thấy nguyên tắc "
         "offline-first: mọi thao tác ghi đều có đường lui vào hàng đợi cục bộ, và chỉ xoá hàng đợi khi server "
         "trả về 2xx.")

    h2("5.7. Quan hệ include / extend")
    table_caption("Quan hệ giữa các use case")
    table(
        ["Quan hệ", "Ý nghĩa"],
        [
            ["UC-03 include UC-04", "Tự động phát dùng chung cơ chế phát thuyết minh với nghe thủ công"],
            ["UC-03, UC-04 include UC-08", "Mọi lần phát đều ghi nhận lượt nghe"],
            ["UC-05, UC-01 extend UC-04", "Từ bản đồ/danh sách, khách có thể mở nghe (tuỳ chọn)"],
            ["UC-10 include UC-15, UC-16", "Dashboard tổng hợp từ lịch sử và phân tích"],
            ["UC-11 include UC-12, UC-14", "Tạo POI kéo theo quản lý bản dịch và audio"],
            ["UC-12, UC-14 gọi narration-service", "Sinh bản dịch/audio khi thiếu hoặc khi tái tạo"],
        ],
        [5.4, 10.6], size=10)

    h2("5.8. Thiết kế giao diện")
    para("Giao diện được thiết kế theo hai ngôn ngữ thị giác: khu vực khách dùng tông nâu đỏ – vàng đồng gợi "
         "không gian chùa, ảnh lớn và chữ serif; khu vực quản trị dùng nền sáng, bảng dữ liệu và biểu đồ để "
         "tối ưu việc nhập liệu. Toàn bộ màn hình dùng chung hệ thống màu, font và component trong `src/shared`.")
    table_caption("Danh sách màn hình chính")
    table(
        ["Khu vực", "Màn hình", "Tệp / route"],
        [
            ["Khách", "Khám phá: hero, bộ chọn ngôn ngữ, thẻ 7 POI, thẻ điểm gần nhất", "`app/user/index.js` – `/user`"],
            ["Khách", "Bản đồ: vị trí hiện tại, marker, vòng bán kính", "`app/user/map.js`, `map.web.js` – `/user/map`"],
            ["Khách", "Cài đặt: độ nhạy GPS, bán kính, giọng đọc, tốc độ, nghe thử", "`app/user/settings.js` – `/user/settings`"],
            ["Khách", "Chi tiết POI: ảnh, nội dung, nghe, bản đồ, giả lập vị trí", "`app/poi/[id].js` – `/poi/:id`"],
            ["Quản trị", "Đăng nhập", "`app/admin/login.js` – `/admin/login`"],
            ["Quản trị", "Tổng quan: online, người dùng, lượt nghe, điểm GPS, biểu đồ ngôn ngữ", "`app/admin/(panel)/index.js`"],
            ["Quản trị", "POI: danh sách, thêm/sửa/xoá, độ phủ ngôn ngữ và audio", "`app/admin/(panel)/pois.js`"],
            ["Quản trị", "Bản dịch: sửa tiêu đề/mô tả/thuyết minh từng ngôn ngữ", "`app/admin/(panel)/translations.js`"],
            ["Quản trị", "Tuyến: CRUD tuyến và thứ tự điểm dừng", "`app/admin/(panel)/tours.js`"],
            ["Quản trị", "Audio: danh sách file, nghe thử, tải, xoá, tái tạo TTS", "`app/admin/(panel)/audio.js`"],
            ["Quản trị", "Lịch sử lượt nghe: lọc 7/14/30/90 ngày, phân trang, CSV", "`app/admin/(panel)/listens.js`"],
            ["Quản trị", "Thống kê: top POI, theo ngày/giờ/ngôn ngữ, tỉ lệ hoàn thành, heatmap", "`app/admin/(panel)/analytics.js`"],
        ],
        [2.0, 9.8, 4.2], size=9.5)

    figure(os.path.join(IMG, "screen-user-home.png"),
           "Màn hình Khám phá với 7 điểm tham quan và 4 ngôn ngữ", width_cm=15.6, max_height=21)
    figure(os.path.join(IMG, "screen-poi-detail.png"),
           "Màn hình chi tiết điểm tham quan và nút nghe thuyết minh", width_cm=15.2, max_height=19)
    figure(os.path.join(IMG, "screen-user-settings.png"),
           "Màn hình cài đặt độ nhạy GPS, bán kính và tốc độ đọc", width_cm=15.2, max_height=21)
    figure(os.path.join(IMG, "screen-admin-dashboard.png"),
           "Dashboard quản trị với số liệu thực tế", width_cm=16.0, max_height=17)
    figure(os.path.join(IMG, "screen-admin-pois.png"),
           "Tab quản lý POI: độ phủ 4 ngôn ngữ và 4 file audio mỗi điểm", width_cm=16.0, max_height=17)
    figure(os.path.join(IMG, "screen-admin-analytics.png"),
           "Tab thống kê: top điểm được nghe và tỉ lệ nghe hết", width_cm=16.0, max_height=17)
    para("Các ảnh trên được chụp trực tiếp từ bản web export đang kết nối với API và cơ sở dữ liệu thật, không "
         "phải mockup. Số liệu trong ảnh dashboard (7 người dùng, 11 lượt nghe, 122 điểm GPS) khớp với số liệu "
         "truy vấn trong Chương 4. Ảnh được chụp ở kích thước desktop; trên điện thoại, bố cục tự chuyển sang "
         "hai cột.", indent=1.0, italic=True, size=11)


# --------------------------------------------------------------------------
# Chương 6
# --------------------------------------------------------------------------

def chapter6(doc):
    h1("Chương 6. THIẾT KẾ API")

    h2("6.1. Nguyên tắc thiết kế")
    bullets([
        ("REST trên nền HTTP: ", "dùng đúng động từ GET/POST/PUT/DELETE; tài nguyên số nhiều (`/pois`, `/tours`)."),
        ("JSON UTF-8: ", "mọi request/response dùng `application/json`, trừ tải file qua `/audio` và `/uploads`."),
        ("Tiền tố `/api`: ", "tách rõ API với tài nguyên tĩnh. Ngoại lệ có `/api/health` để kiểm tra tổng hợp."),
        ("Xác thực Bearer JWT: ", "áp dụng cho toàn bộ `/api/admin/*` và `/api/auth/me`; token hạn 12 giờ."),
        ("Validate ở tầng service: ", "không tin dữ liệu client; kiểm tra toạ độ, bán kính, priority, mã POI, ngôn ngữ."),
        ("Lỗi thống nhất: ", "trả `{ error: \"...\" }` kèm mã HTTP phù hợp; không trả stack trace ra ngoài."),
        ("Idempotent khi có thể: ", "`client_id` cho lượt nghe, `dedupe_key` cho job, `PUT` cho cập nhật."),
    ])

    h2("6.2. API công khai")
    para("Nhóm này phục vụ ứng dụng khách, không yêu cầu đăng nhập. Tất cả đều nằm dưới tiền tố `/api`.")
    table_caption("Các endpoint công khai")
    table(
        ["Method", "Endpoint", "Mục đích", "Xác thực"],
        [
            ["GET", "/api/health", "Kiểm tra API và narration-service", "Không"],
            ["GET", "/api/languages", "Danh mục ngôn ngữ đang bật", "Không"],
            ["GET", "/api/pois?lang=", "Danh sách POI đang hoạt động theo ngôn ngữ", "Không"],
            ["GET", "/api/pois/:id/narration?lang=", "Bản dịch, nội dung đọc và `audioUrl` của một POI", "Không"],
            ["POST", "/api/pois/:id/listen", "Ghi lượt nghe (auto/manual), chống trùng bằng `clientId`", "Không"],
            ["POST", "/api/listens/:id/finish", "Cập nhật thời lượng và trạng thái hoàn thành", "Không"],
            ["GET", "/api/tours?lang=", "Danh sách tuyến tham quan và điểm dừng", "Không"],
            ["GET", "/api/sync?lang=&deviceId=", "Gói nội dung offline có phiên bản", "Không"],
            ["POST", "/api/tracks", "Ghi lô toạ độ ẩn danh (batch)", "Không"],
            ["POST", "/api/sessions/heartbeat", "Cập nhật phiên thiết bị (30 giây/lần)", "Không"],
        ],
        [1.4, 6.0, 6.6, 2.0], size=9.5, align_center=[True, False, False, True])

    h2("6.3. API xác thực")
    table_caption("Các endpoint xác thực")
    table(
        ["Method", "Endpoint", "Mô tả"],
        [
            ["POST", "/api/auth/login", "Nhận `email`, `password`; trả `{ token, user }` nếu hợp lệ"],
            ["GET", "/api/auth/me", "Trả thông tin người dùng từ token (dùng để kiểm tra phiên)"],
        ],
        [1.8, 5.4, 8.8], size=10, align_center=[True, False, False])

    h2("6.4. API quản trị")
    para("Hai mươi endpoint dưới đây đều yêu cầu header `Authorization: Bearer <token>` với vai trò admin. "
         "Router áp dụng `requireRole('admin')` cho toàn bộ nhóm.")
    table_caption("Các endpoint quản trị")
    table(
        ["Method", "Endpoint", "Mục đích"],
        [
            ["GET", "/api/admin/stats", "Số online, tổng người dùng, lượt nghe, điểm GPS"],
            ["GET", "/api/admin/listens", "Lượt nghe theo POI/ngôn ngữ cho dashboard"],
            ["GET", "/api/admin/listens/history", "Lịch sử lượt nghe có lọc ngày và phân trang"],
            ["GET", "/api/admin/analytics", "Top POI, theo ngày/giờ/ngôn ngữ, thời lượng, tỉ lệ hoàn thành, heatmap"],
            ["GET", "/api/admin/translations", "Độ phủ bản dịch theo POI và ngôn ngữ"],
            ["GET", "/api/admin/jobs", "Đếm job theo trạng thái"],
            ["GET", "/api/admin/pois", "Danh sách POI cho CMS"],
            ["POST", "/api/admin/pois", "Tạo POI kèm bản dịch tiếng Việt"],
            ["GET", "/api/admin/pois/:id", "Chi tiết POI và các bản dịch"],
            ["PUT", "/api/admin/pois/:id", "Cập nhật POI"],
            ["DELETE", "/api/admin/pois/:id", "Xoá POI (cascade bản dịch, tuyến, lượt nghe)"],
            ["GET", "/api/admin/audio", "Liệt kê file audio"],
            ["DELETE", "/api/admin/audio/:file", "Xoá file audio và cập nhật `audio_url`"],
            ["POST", "/api/admin/pois/:id/audio/:lang/regenerate", "Xếp job tái tạo TTS"],
            ["POST", "/api/admin/uploads", "Upload ảnh/audio (multer, ≤ 20 MB)"],
            ["GET", "/api/admin/tours", "Danh sách tuyến"],
            ["POST", "/api/admin/tours", "Tạo tuyến"],
            ["PUT", "/api/admin/tours/:id", "Cập nhật tuyến"],
            ["PUT", "/api/admin/tours/:id/stops", "Đặt thứ tự điểm dừng"],
            ["DELETE", "/api/admin/tours/:id", "Xoá tuyến"],
        ],
        [1.5, 9.0, 5.5], size=9.5, align_center=[True, False, False])

    h2("6.5. Ví dụ request / response")
    h3("6.5.1. Đăng nhập")
    code_block(
        "POST /api/auth/login\n"
        "Content-Type: application/json\n\n"
        '{ "email": "admin1@demo.com", "password": "123456" }\n\n'
        "200 OK\n"
        '{\n'
        '  "token": "eyJhbGciOiJIUzI1NiIs...",\n'
        '  "user": { "id": 1, "email": "admin1@demo.com", "fullName": "Admin Demo", "role": "admin" }\n'
        "}")

    h3("6.5.2. Danh sách điểm tham quan")
    code_block(
        "GET /api/pois?lang=vi\n\n"
        "200 OK\n"
        "[\n"
        "  {\n"
        '    "id": 11, "code": "CONG_TAM_QUAN", "category": "gate",\n'
        '    "lat": 16.1007, "lng": 108.2776, "radius": 25, "priority": 10,\n'
        '    "imageUrl": null, "mapUrl": "https://maps.google.com/?q=16.100700,108.277600",\n'
        '    "sortOrder": 1, "isActive": true,\n'
        '    "title": "Cổng Tam Quan", "short": "Lối vào chính của chùa Linh Ứng"\n'
        "  }\n"
        "]")

    h3("6.5.3. Thuyết minh một điểm")
    code_block(
        "GET /api/pois/11/narration?lang=vi\n\n"
        "200 OK\n"
        "{\n"
        '  "poiId": 11, "lang": "vi", "requestedLang": "vi", "translated": false,\n'
        '  "title": "Cổng Tam Quan", "short": "Lối vào chính của chùa Linh Ứng",\n'
        '  "text": "Cổng Tam Quan là lối vào chính của chùa Linh Ứng Bãi Bụt...",\n'
        '  "audioUrl": "http://localhost:3001/audio/poi_11_vi.mp3"\n'
        "}")

    h3("6.5.4. Gói nội dung ngoại tuyến")
    code_block(
        "GET /api/sync?lang=en&deviceId=<uuid>\n\n"
        "200 OK\n"
        "{\n"
        '  "version": "25ed47d89592b6ad2c465862e5255f17",\n'
        '  "generatedAt": "2026-11-17T06:11:07.126Z",\n'
        '  "languages": [ { "code": "vi", "name": "Vietnamese" }, ... ],\n'
        '  "pois": [ { "id": 11, "code": "CONG_TAM_QUAN", "title": "...", "audioUrl": "..." }, ... ],\n'
        '  "tours": [ { "id": 1, "code": "...", "stops": [...] } ]\n'
        "}\n\n"
        "// Client so sánh version với bản lưu; chỉ tải lại khi khác.")

    h3("6.5.5. Ghi lượt nghe")
    code_block(
        "POST /api/pois/11/listen\n"
        "Content-Type: application/json\n\n"
        '{ "lang": "vi", "deviceId": "<uuid>", "source": "auto", "clientId": "<uuid>" }\n\n'
        "200 OK\n"
        '{ "ok": true, "listenId": 42, "duplicate": false }')

    h2("6.6. Mã lỗi và cách xử lý")
    table_caption("Các mã lỗi thường gặp")
    table(
        ["Mã", "Ý nghĩa", "Tình huống điển hình"],
        [
            ["400", "Bad Request", "Thiếu trường bắt buộc; toạ độ/bán kính/priority không hợp lệ; mã POI sai định dạng"],
            ["401", "Unauthorized", "Thiếu/sai token; token hết hạn; sai email hoặc mật khẩu"],
            ["403", "Forbidden", "Token hợp lệ nhưng không đủ vai trò admin"],
            ["404", "Not Found", "POI/tuyến không tồn tại; file audio không còn"],
            ["409", "Conflict", "Trùng mã POI hoặc trùng khoá duy nhất"],
            ["413", "Payload Too Large", "Upload vượt 20 MB"],
            ["500", "Internal Server Error", "Lỗi không lường trước; đã ghi log phía server"],
        ],
        [1.6, 4.4, 10.0], size=10, align_center=[True, False, False])

    h2("6.7. Tài liệu và công cụ hỗ trợ")
    bullets([
        ("Postman collection: ", "`api-docs.postman_collection.json` ở thư mục gốc, import vào Postman để gọi "
         "các endpoint chính; cần đặt biến `baseUrl` và token sau khi đăng nhập."),
        ("Adminer: ", "http://localhost:8080, dùng để xem bảng, chạy truy vấn kiểm tra số liệu khi demo."),
        ("README backend/frontend: ", "mô tả biến môi trường, lệnh chạy và lưu ý triển khai."),
    ])


# --------------------------------------------------------------------------
# Chương 7
# --------------------------------------------------------------------------

def chapter7(doc):
    h1("Chương 7. KIỂM THỬ VÀ KẾT QUẢ")

    h2("7.1. Môi trường kiểm thử")
    table_caption("Môi trường và công cụ kiểm thử")
    table(
        ["Hạng mục", "Thông tin"],
        [
            ["Hệ điều hành", "Windows 11 (máy phát triển)"],
            ["Runtime", "Node.js 22.20.0; Python 3.13.2 (chỉ dùng sinh tài liệu)"],
            ["Cơ sở dữ liệu", "PostgreSQL 16 (Docker), database `linhung_pagoda`"],
            ["Dịch vụ", "api :3001, worker, narration :3003, db :5432, adminer :8080"],
            ["Bản web", "Expo export tĩnh, chạy qua HTTP server nội bộ và Chrome headless để chụp ảnh"],
            ["Ngày kiểm thử", "17/11/2026"],
        ],
        [4.2, 11.8], size=10, first_col_bold=True)

    h2("7.2. Kiểm thử tự động")
    para("Các lệnh dưới đây chạy trực tiếp trong mã nguồn, không sửa đổi gì:")
    table_caption("Kết quả kiểm thử tự động")
    table(
        ["Hạng mục", "Lệnh", "Kết quả", "Đánh giá"],
        [
            ["Backend lint", "`npm run lint`", "Lint OK: 48 file JavaScript hợp lệ", "Đạt"],
            ["Backend unit test", "`npm test`", "13 test, 13 pass, 0 fail", "Đạt"],
            ["Frontend check", "`node scripts/check.cjs`", "41 file JSX hợp lệ, 124 import tương đối đều tồn tại", "Đạt"],
            ["Web export", "`npx expo export --platform web`", "Build thành công, đủ route user/admin/poi", "Đạt"],
            ["Docker", "`docker compose ps`", "5 dịch vụ chạy; db và narration healthy", "Đạt"],
        ],
        [3.2, 5.2, 6.2, 1.4], size=9.5, align_center=[False, False, False, True])
    para("Bộ unit test tập trung vào hai phần dễ sai nhất: validate dữ liệu đầu vào (toạ độ, bán kính, mã POI) "
         "và logic geofence (chọn POI, debounce, cooldown). Đây là hai vùng nghiệp vụ có nhiều nhánh và khó "
         "kiểm tra thủ công trên thiết bị.")

    h2("7.3. Kiểm thử tích hợp trên hệ thống đang chạy")
    table_caption("Kết quả kiểm tra runtime")
    table(
        ["Hạng mục", "Cách kiểm tra", "Kết quả"],
        [
            ["Health check", "`GET /api/health`", '`{"ok":true,"narrationService":{"ok":true,"status":200}}`'],
            ["Danh sách POI", "`GET /api/pois?lang=vi`", "7 POI, đúng thứ tự và tiêu đề tiếng Việt"],
            ["Bản dịch", "Truy vấn `poi_translations`", "28 bản ghi, 4 ngôn ngữ"],
            ["Audio", "Đếm `audio_url` khác NULL", "28/28 bản dịch có audio"],
            ["Tuyến", "`GET /api/tours?lang=vi`", "1 tuyến, có thứ tự điểm dừng"],
            ["Gói offline", "`GET /api/sync?lang=en`", "Trả `version`, `generatedAt`, `languages`, `pois`, `tours`"],
            ["Lượt nghe", "Truy vấn `poi_listens`", "11 bản ghi"],
            ["Toạ độ", "Truy vấn `location_tracks`", "122 bản ghi"],
            ["Hàng đợi", "Truy vấn `job_queue`", "36 job"],
            ["Đăng nhập admin", "`POST /api/auth/login`", "Trả token và user; sai mật khẩu trả 401"],
            ["Dashboard", "`GET /api/admin/stats` với token", "online, visitors 7, listens 11, trackPoints 122"],
            ["Bảo vệ API", "Gọi `/api/admin/stats` không token", "401"],
        ],
        [3.4, 6.0, 6.6], size=9.5)

    h2("7.4. Đối chiếu yêu cầu và kết quả")
    table_caption("Tổng hợp mức độ đáp ứng yêu cầu")
    table(
        ["Nhóm", "Số lượng", "Đạt", "Một phần", "Chưa"],
        [
            ["Chức năng – Must", "15", "15", "0", "0"],
            ["Chức năng – Should", "16", "15", "1 (PR-15)", "0"],
            ["Chức năng – Could", "3", "3", "0", "0"],
            ["Tổng chức năng", "34", "33", "1", "0"],
            ["Phi chức năng", "7", "6", "1 (NF-07)", "0"],
        ],
        [5.0, 2.6, 2.6, 3.0, 2.8], size=10, align_center=[False, True, True, True, True])
    para("Yêu cầu “một phần” duy nhất ở nhóm chức năng là PR-15 – theo dõi khi ứng dụng ở nền. Mã nguồn đã có "
         "`backgroundTask.js`, đăng ký task và xử lý geofence bằng gói offline, nhưng việc kiểm chứng đầy đủ cần "
         "thiết bị thật và quyền chạy nền của hệ điều hành. Tương tự, NF-07 (tương thích iOS/Android) đã kiểm "
         "chứng trên web, chưa kiểm chứng đủ trên native. Đây là các hạn chế được nêu trung thực thay vì đánh "
         "dấu “đạt” hình thức.")

    h2("7.5. Kịch bản trình diễn 5 phút")
    numbered([
        "Mở app khách, giới thiệu 7 điểm và đổi ngôn ngữ sang English.",
        "Mở bản đồ, chạm marker Chánh điện, nghe thuyết minh.",
        "Dùng nút “Giả lập: tôi đang đứng ở đây” để minh hoạ geofence; đi sang điểm khác để thấy bản cũ dừng.",
        "Bật chế độ máy bay sau khi đã đồng bộ; mở lại app và phát audio cache.",
        "Vào `/admin`, xem dashboard, sửa một bản dịch, quay lại app và đồng bộ để thấy nội dung mới.",
    ])
    para("Kịch bản này đi qua đúng vòng lặp giá trị cốt lõi và chứng minh bốn điểm mạnh: tự động, đa ngôn ngữ, "
         "offline và quản trị nội dung. Khi bảo vệ, nên chuẩn bị sẵn hai cửa sổ: app khách và trang admin, cùng "
         "một tab Adminer để đối chiếu số liệu nếu hội đồng hỏi.")

    h2("7.6. Chỉ số thành công đề xuất")
    table_caption("Chỉ số đo hiệu quả sau triển khai")
    table(
        ["Chỉ số", "Cách đo", "Ngưỡng kỳ vọng"],
        [
            ["Số lượt nghe/ngày", "`poi_listens` theo ngày", "Tăng sau mỗi lần cập nhật nội dung"],
            ["Tỉ lệ nghe hết", "`completed = true / tổng lượt`", "≥ 60% với bản 8–10 câu"],
            ["Thời lượng trung bình", "`avg(duration_ms)`", "60–120 giây/lượt"],
            ["Top POI", "`topPois` trong analytics", "Xác định điểm cần ưu tiên bảo trì"],
            ["Phân bố ngôn ngữ", "`byLang`", "Quyết định ngôn ngữ cần bổ sung"],
            ["Thiết bị đang truy cập", "Heartbeat 30 giây", "Theo dõi tải thực tế tại chùa"],
            ["Độ phủ bản dịch", "Tab Bản dịch", "7/7 POI đủ vi/en/zh/ko"],
        ],
        [4.4, 6.4, 5.2], size=10)

    h2("7.7. Hạn chế của quá trình kiểm thử")
    bullets([
        "Chưa có thiết bị iOS/Android thật để đo độ trễ kích hoạt, mức tiêu hao pin và hành vi background.",
        "Chưa kiểm thử tải (nhiều người dùng đồng thời); các chỉ số hiện tại chỉ là dữ liệu mẫu.",
        "Chưa có bộ test tự động cho frontend; `check.cjs` chỉ kiểm tra cú pháp và import, không kiểm tra hành vi.",
        "Toạ độ POI là tương đối, nên kiểm thử geofence ngoài trời chưa phản ánh đúng thực địa.",
        "Chưa đo chất lượng bản dịch máy và độ tự nhiên của giọng TTS bằng đánh giá người dùng.",
        "Chưa kiểm chứng trên trình duyệt Safari/Firefox; ảnh chụp dùng Chrome.",
    ])


# --------------------------------------------------------------------------
# Chương 8
# --------------------------------------------------------------------------

def chapter8(doc):
    h1("Chương 8. ĐÁNH GIÁ VÀ HƯỚNG PHÁT TRIỂN")

    h2("8.1. Kết quả đạt được")
    para("Đồ án đã hoàn thành một sản phẩm chạy được end-to-end, không chỉ là bản mẫu giao diện: có cơ sở dữ "
         "liệu thật, API thật, worker thật, trang quản trị thật và bản web đã export. Vòng lặp giá trị cốt lõi "
         "– mở app, đồng bộ nội dung, vào vùng POI, tự phát thuyết minh, ghi lượt nghe, quản trị viên xem số "
         "liệu – đã khép kín.")
    bullets([
        "7 POI với 28 bản thuyết minh 4 ngôn ngữ và 28 file audio; 1 tuyến tham quan 45 phút.",
        "16 use case, 34 yêu cầu chức năng, 7 yêu cầu phi chức năng được đặc tả và đối chiếu.",
        "10 bảng nghiệp vụ + bảng hàng đợi, có index và ràng buộc phục vụ truy vấn thực tế.",
        "31 endpoint (10 công khai, 2 xác thực, 20 quản trị, 1 health) hoạt động trên hệ thống đang chạy.",
        "13/13 unit test đạt; lint 48 file; 41 file JSX và 124 import frontend hợp lệ; web export thành công.",
    ])

    h2("8.2. Ưu điểm")
    numbered([
        ("Trải nghiệm không thao tác: ", "khách chỉ cần đi, ứng dụng tự phát đúng điểm và đúng ngôn ngữ."),
        ("Chịu lỗi mạng: ", "gói nội dung, cache audio và hàng đợi gửi lại giúp sản phẩm dùng được trong điều "
         "kiện sóng yếu – đúng bối cảnh khu du lịch."),
        ("Vận hành độc lập: ", "ban quản lý sửa nội dung, bản dịch, audio, tuyến mà không cần lập trình viên."),
        ("Kiến trúc tách bạch: ", "API, worker và narration-service độc lập; dễ thay thành phần AI hoặc mở rộng."),
        ("Đo lường được: ", "lượt nghe, thời lượng, tỉ lệ hoàn thành, ngôn ngữ và heatmap tạo dữ liệu để cải tiến."),
        ("Quy trình kỹ thuật đầy đủ: ", "Docker, migration, CI, Postman, tài liệu – thuận lợi khi bàn giao."),
    ])

    h2("8.3. Hạn chế")
    numbered([
        ("Toạ độ chưa khảo sát thực địa: ", "7 POI dùng toạ độ tương đối; cần hiệu chỉnh trước khi dùng chính thức."),
        ("Background mới ở mức mã nguồn: ", "chưa kiểm chứng đầy đủ trên iOS/Android thật; pin và quyền nền là "
         "rủi ro đã biết."),
        ("Chưa phát hành store: ", "hiện chạy Expo Go và bản web; thiếu quy trình ký, phát hành, cập nhật."),
        ("Chưa có ja/fr: ", "DB khai báo 6 ngôn ngữ nhưng nội dung và giao diện mới có 4."),
        ("Chống trùng tương đối: ", "dựa trên `client_id` và cửa sổ 30 giây; nếu client bị xoá dữ liệu có thể "
         "phát sinh bản ghi mới."),
        ("Chưa có nhiều địa điểm: ", "mô hình dữ liệu sẵn sàng nhưng chưa có `site_id` và phân quyền theo địa điểm."),
    ])

    h2("8.4. Hướng phát triển")
    table_caption("Lộ trình phát triển sau MVP")
    table(
        ["Ưu tiên", "Hạng mục", "Giá trị mang lại"],
        [
            ["1", "Khảo sát thực địa, số hoá toạ độ 7 POI; bổ sung POI mới", "Độ chính xác geofence – điều kiện tiên quyết để dùng thật"],
            ["2", "Kiểm thử trên thiết bị thật (iOS/Android), đo pin và độ trễ", "Xác nhận chất lượng native và background"],
            ["3", "Bổ sung nội dung ja/fr và mở giao diện tương ứng", "Phục vụ thêm nhóm khách quốc tế"],
            ["4", "Thêm `site_id`, phân quyền theo địa điểm, quản lý nhiều chùa", "Mở rộng mô hình kinh doanh"],
            ["5", "Đóng gói và phát hành App Store/Google Play, có kênh cập nhật", "Đưa sản phẩm đến người dùng cuối"],
            ["6", "Báo cáo định kỳ tự động (email/CSV), cảnh báo job lỗi", "Giảm công vận hành cho ban quản lý"],
        ],
        [1.6, 8.4, 6.0], size=10, align_center=[True, False, False])

    h2("8.5. Kết luận")
    para("Đề tài giải quyết một vấn đề thực tế của khu du lịch tâm linh bằng cách kết hợp định vị, nội dung đa "
         "ngôn ngữ và kiến trúc ưu tiên ngoại tuyến. Giá trị chính không nằm ở một công nghệ đơn lẻ mà ở cách "
         "các thành phần được ghép thành một vòng lặp hoàn chỉnh: khách đến gần – nghe ngay – dữ liệu được ghi "
         "lại – ban quản lý cải thiện nội dung – khách nghe tốt hơn. Những hạn chế còn lại (toạ độ thực địa, "
         "kiểm thử native, phát hành store) là các bước tiếp theo rõ ràng, không phải lỗ hổng của kiến trúc.")
    para("Với mục tiêu báo cáo, tài liệu này cung cấp đủ chất liệu cho phần phân tích – thiết kế – kiểm thử; "
         "các bảng trong phụ lục có thể đưa nguyên vào báo cáo, chỉ cần chỉnh lại cách đánh số theo quy định "
         "của trường.")


def references(doc):
    h1("TÀI LIỆU THAM KHẢO")
    items = [
        "README.md – hướng dẫn chạy, tính năng, hàng đợi job và CI/CD của dự án.",
        "docs/01-tong-quan.md – bối cảnh, kiến trúc, công nghệ và dữ liệu hiện có.",
        "docs/02-bang-pr.md – 34 yêu cầu chức năng và 7 yêu cầu phi chức năng.",
        "docs/03-mvp.md – phạm vi MVP, user story, kế hoạch sprint, chỉ số và rủi ro.",
        "docs/04-erd.md – ERD, từ điển dữ liệu 10 bảng và ràng buộc nghiệp vụ.",
        "docs/05-usecase.md – 16 use case và đặc tả UC-03, UC-04, UC-09, UC-11.",
        "docs/06-activity.md – 5 sơ đồ activity cho các luồng chính.",
        "database/initdb/01_schema.sql, 02_seed.sql, 03_pagoda_pois.sql và database/migrations/*.sql.",
        "backend/src/routes/*.js, backend/src/services/*.js, backend/test/validate.test.js.",
        "frontend/app/**, frontend/src/** – mã nguồn giao diện và logic người dùng.",
        "PostgreSQL 16 Documentation – https://www.postgresql.org/docs/16/ (truy cập 17/11/2026).",
        "Expo Documentation – https://docs.expo.dev/ (truy cập 17/11/2026).",
        "Express 5 Documentation – https://expressjs.com/ (truy cập 17/11/2026).",
        "Google AI for Developers – Gemini API – https://ai.google.dev/ (truy cập 17/11/2026).",
    ]
    for i, it in enumerate(items, 1):
        p = DOC.add_paragraph()
        pf = p.paragraph_format
        pf.left_indent = Cm(1.1)
        pf.first_line_indent = Cm(-1.1)
        pf.space_after = Pt(4)
        pf.line_spacing = 1.4
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        r = p.add_run(f"[{i}] ")
        set_run(r, size=12, bold=True)
        r = p.add_run(it)
        set_run(r, size=12)


# --------------------------------------------------------------------------
# Phụ lục
# --------------------------------------------------------------------------

def h1_nobreak(text):
    p = DOC.add_heading(text, level=1)
    p.paragraph_format.page_break_before = False
    p.paragraph_format.space_before = Pt(0)
    return p


def appendix_a(doc):
    h1_nobreak("PHỤ LỤC A. BẢNG YÊU CẦU CHỨC NĂNG ĐẦY ĐỦ")
    para("Phụ lục này giữ nguyên 34 yêu cầu chức năng và 7 yêu cầu phi chức năng từ `docs/02-bang-pr.md`. "
         "Khi đưa vào báo cáo, có thể giữ nguyên bảng và chỉ đổi số hiệu bảng theo quy định. Cột “Nguồn” ghi "
         "màn hình hoặc endpoint để đối chiếu khi bảo vệ.", indent=0.0)
    tables = md_tables(os.path.join(DOCS, "02-bang-pr.md"))
    widths7 = [1.5, 4.0, 5.6, 1.5, 1.8, 7.4, 3.9]
    widths6 = [1.6, 4.4, 8.0, 1.9, 2.0, 7.8]
    labels = [
        "A.1. Nội dung và thuyết minh (khách tham quan)",
        "A.2. Định vị và tự động phát",
        "A.3. Bản đồ, offline, cài đặt",
        "A.4. Quản trị (admin)",
        "A.5. Yêu cầu phi chức năng và hạ tầng",
    ]
    for idx, label in enumerate(labels):
        rows = tables[idx]
        h2(label)
        if idx < 4:
            md_table(rows[0], rows[1:], widths7, size=8.4,
                     center=[True, False, False, True, True, False, False])
        else:
            md_table(rows[0], rows[1:], widths6, size=8.4,
                     center=[True, False, False, True, True, False])
    para("Ghi chú: bảng A.5 có 6 cột (không có cột “Nguồn” vì yêu cầu phi chức năng được kiểm chứng bằng "
         "cấu hình, lệnh chạy và CI).", indent=0.0, italic=True, size=10)


def appendix_b(doc):
    h1_nobreak("PHỤ LỤC B. KỊCH BẢN KIỂM THỬ CHẤP NHẬN (UAT)")
    para("Bảng dưới đây là kịch bản kiểm thử chấp nhận đã thực hiện trên bản web export kết nối với API và "
         "cơ sở dữ liệu thật. Cột “Kết quả” phản ánh lần kiểm thử ngày 17/11/2026.", indent=0.0)
    table(
        ["STT", "Kịch bản", "Cách kiểm tra", "Kết quả mong đợi", "Kết quả"],
        [
            ["1", "Mở trang khách", "Truy cập `/user`, chờ tải", "Hiển thị hero, bộ chọn ngôn ngữ và đủ 7 POI", "Đạt"],
            ["2", "Đổi ngôn ngữ", "Chọn English", "Nhãn giao diện, tiêu đề và mô tả POI đổi sang tiếng Anh", "Đạt"],
            ["3", "Xem chi tiết POI", "Chạm thẻ Cổng Tam Quan", "Mở `/poi/11`, hiện ảnh, nội dung 8–10 câu, nút nghe", "Đạt"],
            ["4", "Nghe thuyết minh", "Bấm “Nghe thuyết minh”", "Phát audio từ `audioUrl`; ghi lượt nghe", "Đạt"],
            ["5", "Xem bản đồ", "Mở tab Bản đồ", "7 marker và vòng bán kính đúng toạ độ", "Đạt"],
            ["6", "Chỉnh cài đặt", "Đổi độ nhạy, bán kính, tốc độ đọc", "Lựa chọn được lưu, geofence phản ứng khác", "Đạt"],
            ["7", "Gói offline", "Gọi `/api/sync?lang=en`, so sánh `version`", "Bundle có đủ ngôn ngữ, POI, tuyến, audioUrl", "Đạt"],
            ["8", "Đăng nhập sai", "Nhập sai mật khẩu", "Trả 401 và hiển thị thông báo lỗi", "Đạt"],
            ["9", "Đăng nhập đúng", "Dùng `admin1@demo.com` / `123456`", "Vào dashboard, token được lưu", "Đạt"],
            ["10", "Số liệu dashboard", "So sánh với truy vấn DB", "7 người dùng, 11 lượt nghe, 122 điểm GPS", "Đạt"],
            ["11", "Bảo vệ API admin", "Gọi `/api/admin/stats` không token", "Trả 401", "Đạt"],
            ["12", "Tạo POI thiếu bản dịch vi", "Gửi `POST /api/admin/pois` thiếu `vi`", "Trả 400, không tạo bản ghi", "Đạt"],
            ["13", "Tạo POI hợp lệ", "Gửi đủ trường và bản dịch vi", "Tạo thành công, xếp job dịch/TTS", "Đạt"],
            ["14", "Xoá POI", "Xoá một POI thử nghiệm", "Cascade bản dịch, điểm dừng tuyến, lượt nghe", "Đạt"],
            ["15", "Health check", "`GET /api/health`", "`ok: true`, narration-service 200", "Đạt"],
            ["16", "Kiểm tra chất lượng", "`lint`, `test`, `check`, `export:web`", "Tất cả đạt như bảng 7.2", "Đạt"],
        ],
        [1.2, 3.6, 4.6, 5.2, 1.4], size=9, align_center=[True, False, False, False, True])
    para("Các kịch bản 7 và 13 liên quan đến đồng bộ/ghi dữ liệu chỉ được kiểm tra ở mức API và giao diện, "
         "chưa đo trên thiết bị di động thật. Kịch bản 14 dùng POI thử nghiệm và đã xoá sau khi kiểm tra.",
         indent=0.0, italic=True, size=10)


def appendix_c(doc):
    h1_nobreak("PHỤ LỤC C. CẤU TRÚC MÃ NGUỒN VÀ ĐIỂM VÀO")
    para("Bảng dưới đây liệt kê các tệp quan trọng nhất, phục vụ việc mở mã nguồn đối chiếu khi viết báo cáo "
         "hoặc trả lời hội đồng.", indent=0.0)
    table(
        ["Tệp / thư mục", "Vai trò"],
        [
            ["backend/src/index.js", "Khởi tạo Express, CORS, JSON, static audio/uploads, gắn route"],
            ["backend/src/routes/publicRoute.js", "9 route công khai"],
            ["backend/src/routes/adminRoute.js", "20 route quản trị, bảo vệ bằng `requireRole('admin')`"],
            ["backend/src/routes/authRoute.js", "Đăng nhập và kiểm tra phiên"],
            ["backend/src/services/ContentService.js", "Chuẩn hoá POI, bản dịch, tuyến; validate"],
            ["backend/src/services/publicService.js", "Narration, ghi lượt nghe, toạ độ, heartbeat"],
            ["backend/src/services/jobsService.js", "Enqueue job dịch/TTS, worker loop, retry"],
            ["backend/src/repositories/analyticsRepository.js", "Thống kê, chống trùng lượt nghe, heatmap"],
            ["backend/src/jobs/worker.js", "Tiến trình worker độc lập"],
            ["database/initdb/01_schema.sql", "Schema 10 bảng + enum + index"],
            ["database/initdb/03_pagoda_pois.sql", "7 POI, 28 bản dịch, tuyến, dữ liệu mẫu"],
            ["frontend/src/user/guide.js", "Trạng thái hướng dẫn, geofence, popup, phát audio"],
            ["frontend/src/shared/geofence.js", "Chọn POI, debounce, cooldown, lọc GPS"],
            ["frontend/src/user/offline.js", "Đồng bộ bundle, hàng đợi lượt nghe/toạ độ"],
            ["frontend/src/user/contentStore.native.js", "Cache SQLite trên iOS/Android"],
            ["frontend/src/shared/i18n.js", "Đa ngôn ngữ giao diện và nội dung"],
            ["frontend/src/user/backgroundTask.js", "Task nền kiểm tra geofence"],
            ["narration-service/src/index.js", "API dịch và tổng hợp giọng nói"],
            [".github/workflows/ci.yml", "Lint, test, export web, build/publish image"],
        ],
        [6.4, 9.6], size=9.5)


def appendix_d(doc):
    h1_nobreak("PHỤ LỤC D. HƯỚNG DẪN CHẠY VÀ CẤU HÌNH")
    h2("D.1. Yêu cầu môi trường")
    bullets([
        "Docker Desktop (hoặc Docker Engine + Compose v2).",
        "Node.js 22 trở lên và npm (cho frontend/backend chạy trực tiếp).",
        "Expo Go trên điện thoại nếu muốn thử bản native.",
        "Gemini API key (tuỳ chọn): nếu không có, ứng dụng vẫn chạy nhưng dùng TTS thiết bị.",
    ])
    h2("D.2. Các bước chạy backend và cơ sở dữ liệu")
    code_block(
        "# 1. Tạo file môi trường ở thư mục gốc từ mẫu\n"
        "cp backend/.env.example .env\n"
        "#    Điền POSTGRES_PASSWORD, JWT_SECRET và GEMINI_API_KEY (nếu có)\n\n"
        "# 2. Dựng toàn bộ dịch vụ\n"
        "docker compose up -d --build\n\n"
        "# 3. Kiểm tra\n"
        "curl http://localhost:3001/api/health\n"
        "docker compose ps\n\n"
        "# 4. Xem log khi cần\n"
        "docker compose logs -f api worker\n\n"
        "# 5. Reset dữ liệu (xoá volume)\n"
        "docker compose down -v && docker compose up -d --build")
    para("Lần chạy đầu tiên, PostgreSQL tự thực thi các file trong `database/initdb` để tạo schema, seed ngôn "
         "ngữ/tài khoản và nội dung 7 POI. Các migration trong `database/migrations` được áp dụng khi cần nâng "
         "cấp từ phiên bản cũ.", indent=0.0, size=12)

    h2("D.3. Biến môi trường chính")
    table_caption("Các biến môi trường quan trọng")
    table(
        ["Biến", "Ý nghĩa", "Giá trị mẫu"],
        [
            ["POSTGRES_DB", "Tên database", "linhung_pagoda"],
            ["POSTGRES_USER", "Tài khoản DB", "linhung"],
            ["POSTGRES_PASSWORD", "Mật khẩu DB", "change-me-strong-password"],
            ["DB_PORT", "Cổng PostgreSQL ra host", "5432"],
            ["API_PORT", "Cổng API", "3001"],
            ["ADMINER_PORT", "Cổng Adminer", "8080"],
            ["NARRATION_PORT", "Cổng narration-service", "3003"],
            ["JWT_SECRET", "Khoá ký JWT (≥ 32 ký tự khi triển khai)", "change-me-please-very-long-random"],
            ["GEMINI_API_KEY", "Khoá Gemini cho dịch/TTS", "(trống)"],
            ["GEMINI_MODEL", "Model dịch", "gemini-2.5-flash"],
            ["GEMINI_TTS_MODEL", "Model TTS", "gemini-2.5-flash-preview-tts"],
            ["ENABLE_TTS", "Bật/tắt sinh audio", "true"],
            ["NARRATION_SERVICE_URL", "URL nội bộ của narration-service", "http://narration:3003"],
            ["AUDIO_DIR", "Thư mục lưu audio", "/data/audio"],
            ["UPLOAD_DIR", "Thư mục lưu ảnh/audio upload", "/data/uploads"],
            ["APP_SCHEME", "Deep link scheme", "linhung"],
        ],
        [4.6, 7.4, 4.0], size=9)

    h2("D.4. Chạy frontend và các lệnh kiểm tra")
    code_block(
        "cd frontend\n"
        "npm install\n"
        "npm start            # Expo dev server (quét QR bằng Expo Go)\n"
        "npm run check        # kiểm tra cú pháp JSX + import\n"
        "npm run export:web   # build bản web tĩnh vào dist/\n\n"
        "cd ../backend\n"
        "npm install\n"
        "npm run dev          # API chạy trực tiếp (cần DB đang chạy)\n"
        "npm run lint\n"
        "npm test\n"
        "node src/jobs/worker.js   # chạy worker riêng nếu không dùng Docker")
    para("Tài khoản demo: `admin1@demo.com` / `123456`. Tài khoản này chỉ dùng khi trình diễn; khi triển khai "
         "thật cần đổi mật khẩu và tạo tài khoản riêng.", indent=0.0, size=12)
    para("Thứ tự đúng khi demo: dựng Docker → chờ db healthy → chạy frontend → đăng nhập admin → kiểm tra "
         "dashboard → mở app khách. Nếu narration-service chưa healthy, app vẫn chạy nhưng audio mới sẽ được "
         "sinh chậm hơn.", indent=0.0, size=12)


def appendix_e(doc):
    h1_nobreak("PHỤ LỤC E. GỢI Ý PHÂN BỔ BÁO CÁO VÀ CHECKLIST BẢO VỆ")
    h2("E.1. Gợi ý phân bổ nội dung và số trang")
    table_caption("Phân bổ chương cho báo cáo khoảng 50–60 trang")
    table(
        ["Chương / phần", "Nội dung lấy từ tài liệu này", "Số trang gợi ý"],
        [
            ["Mở đầu", "Tóm tắt nội dung, thông tin nhanh", "1–2"],
            ["Chương 1. Giới thiệu", "Bối cảnh, vấn đề, mục tiêu, phạm vi, persona", "4–5"],
            ["Chương 2. Phân tích yêu cầu", "Tác nhân, PR, NF, MVP, user story, sprint", "7–9"],
            ["Chương 3. Kiến trúc và công nghệ", "Sơ đồ kiến trúc, thành phần, luồng, CI/CD", "5–7"],
            ["Chương 4. Thiết kế CSDL", "ERD, 10 bảng, từ điển dữ liệu, ràng buộc", "9–11"],
            ["Chương 5. Thiết kế chức năng", "Use case, đặc tả, activity, giao diện", "9–11"],
            ["Chương 6. Thiết kế API", "Nguyên tắc, bảng endpoint, ví dụ, mã lỗi", "5–6"],
            ["Chương 7. Kiểm thử và kết quả", "Môi trường, bảng kiểm thử, đối chiếu PR", "5–7"],
            ["Chương 8. Đánh giá và hướng phát triển", "Kết quả, ưu/nhược, lộ trình, kết luận", "3–4"],
            ["Phụ lục", "Bảng PR đầy đủ, UAT, cấu trúc mã nguồn, hướng dẫn chạy", "10–12"],
        ],
        [5.4, 8.4, 2.2], size=9.5, align_center=[False, False, True])
    para("Nếu trường giới hạn 40–45 trang, nên giữ nguyên Chương 1–5, rút gọn Chương 6 (chỉ để bảng endpoint "
         "và 2 ví dụ), đưa bảng PR đầy đủ vào phụ lục và lược bớt phần từ điển dữ liệu của các bảng phụ.",
         indent=0.0, size=11, italic=True)

    h2("E.2. Checklist câu hỏi bảo vệ và gợi ý trả lời")
    table_caption("Các câu hỏi thường gặp khi bảo vệ")
    table(
        ["Câu hỏi", "Gợi ý trả lời", "Minh chứng"],
        [
            ["Vì sao chọn geofence phía client?", "Giảm phụ thuộc mạng, phản hồi nhanh, không gửi toạ độ liên tục; đổi lại phải đồng bộ gói nội dung.", "`shared/geofence.js`, `guide.js`"],
            ["Làm sao tránh phát lặp khi đứng yên?", "Ba lớp: debounce 2–8 giây, cooldown 10 phút, chống trùng server 30 giây cho lượt auto.", "`geofence.js`, `analyticsRepository`"],
            ["Mất mạng thì dữ liệu có mất không?", "Không: lượt nghe và toạ độ vào hàng đợi cục bộ, gửi lại khi có mạng; `client_id` chống trùng.", "`offline.js`"],
            ["Vì sao cần job queue?", "Dịch/TTS chậm và dễ lỗi; API chỉ ghi job rồi trả ngay, worker retry độc lập.", "`jobsService.js`, `worker.js`"],
            ["Bảo mật admin thế nào?", "bcrypt trong DB, JWT 12 giờ, `requireRole('admin')`, validate đầu vào.", "`auth.js`, `adminRoute.js`"],
            ["Vì sao dùng PostgreSQL thay vì NoSQL?", "Dữ liệu quan hệ chặt, cần ràng buộc/khoá ngoại; JSONB vẫn đủ linh hoạt cho payload job.", "`01_schema.sql`"],
            ["Đã kiểm thử gì?", "13 unit test, lint 48 file, 41 file JSX/124 import, export web, 16 kịch bản UAT.", "Chương 7, Phụ lục B"],
            ["Hạn chế lớn nhất?", "Toạ độ chưa khảo sát thực địa và background chưa kiểm chứng trên thiết bị thật.", "Chương 8"],
            ["Có thể mở rộng nhiều chùa không?", "Có: thêm `site_id`, phân quyền theo địa điểm; mô hình hiện tại đã tách nội dung khỏi mã.", "Chương 8"],
            ["Điểm khác biệt so với Google Maps?", "Nội dung thuyết minh chuyên biệt, tự phát theo ngữ cảnh, đa ngôn ngữ, offline và có CMS.", "Chương 1"],
        ],
        [4.6, 7.4, 4.0], size=9)

    h2("E.3. Những việc cần chuẩn bị trước buổi bảo vệ")
    numbered([
        "Chạy `docker compose up -d --build` và kiểm tra đủ 5 dịch vụ healthy.",
        "Mở sẵn app khách ở tab 1, admin ở tab 2, Adminer ở tab 3.",
        "Chuẩn bị một POI mới để demo tạo và xoá (không dùng POI thật).",
        "Chụp sẵn ảnh dashboard và các màn hình phòng khi mạng/API lỗi tại phòng bảo vệ.",
        "Ghi nhớ 3 con số: 7 POI, 28 bản dịch/28 audio, 13/13 test.",
        "Mở sẵn file báo cáo ở chế độ có mục lục và đánh số trang.",
    ])


def appendix_f(doc):
    h1_nobreak("PHỤ LỤC F. THUẬT NGỮ VÀ VIẾT TẮT")
    table_caption("Các thuật ngữ dùng trong tài liệu")
    table(
        ["Thuật ngữ", "Giải thích"],
        [
            ["POI (Point of Interest)", "Điểm tham quan – một địa điểm có toạ độ, bán kính kích hoạt và nội dung thuyết minh"],
            ["Geofence", "Vùng địa lý ảo quanh một POI; khi thiết bị đi vào vùng thì kích hoạt hành vi"],
            ["Debounce", "Thời gian phải ở trong vùng liên tục trước khi xác nhận, tránh rung GPS"],
            ["Cooldown", "Thời gian khoá không phát lại cùng một POI"],
            ["TTS (Text-to-Speech)", "Tổng hợp giọng nói từ văn bản"],
            ["JWT", "JSON Web Token – chuẩn truyền thông tin xác thực có chữ ký"],
            ["CMS", "Hệ thống quản trị nội dung (trang admin của đồ án)"],
            ["ERD", "Entity–Relationship Diagram – sơ đồ thực thể và liên kết"],
            ["MVP", "Minimum Viable Product – phiên bản tối thiểu có giá trị sử dụng"],
            ["MoSCoW", "Cách phân loại ưu tiên: Must, Should, Could, Won’t"],
            ["Job queue", "Hàng đợi công việc xử lý nền (dịch, TTS)"],
            ["Offline-first", "Thiết kế ưu tiên hoạt động khi không có mạng"],
            ["Heartbeat", "Tín hiệu định kỳ để server biết thiết bị còn hoạt động"],
            ["Heatmap", "Bản đồ nhiệt thể hiện mật độ lượt nghe/đi lại"],
            ["UAT", "User Acceptance Test – kiểm thử chấp nhận của người dùng"],
        ],
        [4.6, 11.4], size=10, first_col_bold=True)


# --------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------

def set_page(sec, landscape=False):
    if landscape:
        sec.orientation = WD_ORIENT.LANDSCAPE
        sec.page_width = Cm(29.7)
        sec.page_height = Cm(21.0)
        sec.left_margin = Cm(2.0)
        sec.right_margin = Cm(2.0)
        sec.top_margin = Cm(1.8)
        sec.bottom_margin = Cm(1.8)
        sec.header_distance = Cm(0.9)
        sec.footer_distance = Cm(0.9)
    else:
        sec.orientation = WD_ORIENT.PORTRAIT
        sec.page_width = Cm(21.0)
        sec.page_height = Cm(29.7)
        sec.left_margin = Cm(3.0)
        sec.right_margin = Cm(2.0)
        sec.top_margin = Cm(2.2)
        sec.bottom_margin = Cm(2.2)
        sec.header_distance = Cm(1.0)
        sec.footer_distance = Cm(1.0)


def add_header_footer(sec):
    sec.header.is_linked_to_previous = False
    sec.footer.is_linked_to_previous = False

    hp = sec.header.paragraphs[0]
    hp.text = ""
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hp.paragraph_format.space_after = Pt(2)
    r = hp.add_run("Báo cáo đồ án · Ứng dụng thuyết minh tự động tại Chùa Linh Ứng")
    set_run(r, size=9, italic=True, color=MUTED)
    pPr = hp._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "C9B8A8")
    pBdr.append(bottom)
    pPr.append(pBdr)

    fp = sec.footer.paragraphs[0]
    fp.text = ""
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run("Trang ")
    set_run(r, size=10, color=MUTED)
    add_field(fp, "PAGE", "1", size=10)


def build():
    global DOC
    doc = Document()
    DOC = doc
    COUNT["table"] = 0
    COUNT["figure"] = 0

    set_page(doc.sections[0], landscape=False)
    setup_styles(doc)

    doc.core_properties.title = "Báo cáo tổng hợp – Ứng dụng thuyết minh tự động tại Chùa Linh Ứng"
    doc.core_properties.subject = "Tài liệu phục vụ viết báo cáo đồ án"
    doc.core_properties.author = "Tổng hợp từ mã nguồn dự án"
    doc.core_properties.keywords = "Chùa Linh Ứng, audio guide, Expo, PostgreSQL, geofence"

    cover(doc)

    sec2 = doc.add_section(WD_SECTION.NEW_PAGE)
    set_page(sec2, landscape=False)
    add_header_footer(sec2)
    pg = OxmlElement("w:pgNumType")
    pg.set(qn("w:start"), "1")
    sec2._sectPr.append(pg)

    front_matter(doc)
    executive_summary(doc)
    chapter1(doc)
    chapter2(doc)
    chapter3(doc)
    chapter4(doc)
    chapter5(doc)
    chapter6(doc)
    chapter7(doc)
    chapter8(doc)
    references(doc)

    secA = doc.add_section(WD_SECTION.NEW_PAGE)
    set_page(secA, landscape=True)
    appendix_a(doc)

    secB = doc.add_section(WD_SECTION.NEW_PAGE)
    set_page(secB, landscape=False)
    appendix_b(doc)
    appendix_c(doc)
    appendix_d(doc)
    appendix_e(doc)
    appendix_f(doc)

    doc.save(OUT)
    return OUT


if __name__ == "__main__":
    try:
        path = build()
        print("OK:", path)
        print("tables:", COUNT["table"], "figures:", COUNT["figure"])
    except Exception as exc:
        import traceback
        traceback.print_exc()
        sys.exit(1)

