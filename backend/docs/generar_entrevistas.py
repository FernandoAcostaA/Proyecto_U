# -*- coding: utf-8 -*-
"""Genera el Word de entrevistas de la Barbería Blackhound (estilo negro y dorado)."""

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_ROW_HEIGHT_RULE
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

# ----------------------------------------------------------------------------
# Paleta y tipografías
# ----------------------------------------------------------------------------
BLACK = "141414"
GOLD = "B8860B"
GOLD_DARK = "8A6500"
GOLD_ACCENT = "C9A227"
GOLD_TEXT_ON_DARK = "D9B84A"
GOLD_LINE = "D9C27E"
CREAM = "FAF7EF"
CREAM_SOFT = "FDFBF5"
CREAM_STRONG = "F3ECDA"
TEXT = "1F1F1F"
MUTED = "6B6B6B"
BORDER_INNER = "E4D9BC"
WHITE = "FFFFFF"

TITLE_FONT = "Georgia"
BODY_FONT = "Calibri"

CONTENT_WIDTH = 16.6  # cm (A4 21 cm - 2.2 cm x 2)

# ----------------------------------------------------------------------------
# Utilidades XML de bajo nivel
# ----------------------------------------------------------------------------
P_PPR_AFTER_PBDR = (
    "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap",
    "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN",
    "w:bidi", "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind",
    "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc",
    "w:textDirection", "w:textAlignment", "w:textboxTightWrap", "w:outlineLvl",
    "w:divId", "w:cnfStyle", "w:rPr", "w:sectPr", "w:pPrChange",
)
P_PPR_AFTER_SHD = P_PPR_AFTER_PBDR[1:]

TC_PR_AFTER_SHD = (
    "w:noWrap", "w:tcMar", "w:textDirection", "w:tcFitText", "w:vAlign",
    "w:hideMark", "w:headers", "w:cellIns", "w:cellDel", "w:cellMerge",
    "w:tcPrChange",
)
TC_PR_AFTER_BORDERS = ("w:shd",) + TC_PR_AFTER_SHD

TBL_PR_AFTER_BORDERS = (
    "w:shd", "w:tblLayout", "w:tblCellMar", "w:tblLook", "w:tblCaption",
    "w:tblDescription", "w:tblPrChange",
)
TBL_PR_AFTER_CELLMAR = ("w:tblLook", "w:tblCaption", "w:tblDescription", "w:tblPrChange")

TR_PR_AFTER_CANTSPLIT = (
    "w:trHeight", "w:tblHeader", "w:tblCellSpacing", "w:jc", "w:hidden",
    "w:ins", "w:del", "w:trPrChange",
)
TR_PR_AFTER_HEADER = ("w:tblCellSpacing", "w:jc", "w:hidden", "w:ins", "w:del", "w:trPrChange")

R_PR_AFTER_SPACING = (
    "w:w", "w:kern", "w:position", "w:sz", "w:szCs", "w:highlight", "w:u",
    "w:effect", "w:bdr", "w:shd", "w:fitText", "w:vertAlign", "w:rtl", "w:cs",
    "w:em", "w:lang", "w:eastAsianLayout", "w:specVanish", "w:oMath",
)
R_PR_AFTER_CAPS = (
    "w:smallCaps", "w:strike", "w:dstrike", "w:outline", "w:shadow", "w:emboss",
    "w:imprint", "w:noProof", "w:snapToGrid", "w:vanish", "w:webHidden",
    "w:color", "w:spacing",
) + R_PR_AFTER_SPACING


def fmt_run(run, font=None, size=None, bold=None, italic=None, color=None,
            caps=None, spacing=None):
    if font:
        run.font.name = font
        rfonts = run._r.get_or_add_rPr().find(qn("w:rFonts"))
        if rfonts is not None:
            rfonts.set(qn("w:eastAsia"), font)
            rfonts.set(qn("w:cs"), font)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    rpr = run._r.get_or_add_rPr()
    if caps:
        el = OxmlElement("w:caps")
        el.set(qn("w:val"), "1")
        rpr.insert_element_before(el, *R_PR_AFTER_CAPS)
    if spacing:
        el = OxmlElement("w:spacing")
        el.set(qn("w:val"), str(int(round(spacing * 20))))
        rpr.insert_element_before(el, *R_PR_AFTER_SPACING)


def add_p_borders(paragraph, edges):
    """edges: dict side -> (sz_eighths_pt, color) ; sides: top,left,bottom,right"""
    ppr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    for side in ("top", "left", "bottom", "right"):
        if side in edges:
            sz, color = edges[side]
            el = OxmlElement(f"w:{side}")
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), str(sz))
            el.set(qn("w:space"), "8")
            el.set(qn("w:color"), color)
            pbdr.append(el)
    ppr.insert_element_before(pbdr, *P_PPR_AFTER_PBDR)


def add_p_shading(paragraph, fill):
    ppr = paragraph._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    ppr.insert_element_before(shd, *P_PPR_AFTER_SHD)


def shade_cell(cell, fill):
    tcpr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcpr.insert_element_before(shd, *TC_PR_AFTER_SHD)


def set_cell_borders(cell, edges):
    """edges: dict side -> (sz_eighths_pt, color) or None to omit."""
    tcpr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    for side in ("top", "left", "bottom", "right"):
        if side in edges and edges[side] is not None:
            sz, color = edges[side]
            el = OxmlElement(f"w:{side}")
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), str(sz))
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), color)
            borders.append(el)
    tcpr.insert_element_before(borders, *TC_PR_AFTER_BORDERS)


def add_table_borders(table, outer_color=GOLD_ACCENT, outer_sz=8, inner_color=BORDER_INNER, inner_sz=4,
                      edges=("top", "bottom", "insideH")):
    tblpr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        if edge in edges:
            sz, color = (outer_sz, outer_color) if edge in ("top", "left", "bottom", "right") else (inner_sz, inner_color)
            el = OxmlElement(f"w:{edge}")
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), str(sz))
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), color)
        else:
            el = OxmlElement(f"w:{edge}")
            el.set(qn("w:val"), "none")
            el.set(qn("w:sz"), "0")
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), "auto")
        borders.append(el)
    tblpr.insert_element_before(borders, *TBL_PR_AFTER_BORDERS)


def set_table_cell_margins(table, top=80, left=130, bottom=80, right=130):
    tblpr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for side, val in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:w"), str(val))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tblpr.insert_element_before(mar, *TBL_PR_AFTER_CELLMAR)


def cant_split(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:cantSplit")
    trpr.insert_element_before(el, *TR_PR_AFTER_CANTSPLIT)


def repeat_header(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    trpr.insert_element_before(el, *TR_PR_AFTER_HEADER)


def set_col_widths(table, widths_cm):
    table.autofit = False
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            cell.width = Cm(widths_cm[idx])
    for idx, col in enumerate(table.columns):
        col.width = Cm(widths_cm[idx])


# ----------------------------------------------------------------------------
# Utilidades de documento
# ----------------------------------------------------------------------------
def write_cell(cell, text, size=9.5, bold=False, color=TEXT, font=BODY_FONT, align=None,
               italic=False, caps=False, spacing=None, line=1.08):
    p = cell.paragraphs[0]
    if align is not None:
        p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    pf.line_spacing = line
    run = p.add_run(text)
    fmt_run(run, font=font, size=size, bold=bold, italic=italic, color=color, caps=caps, spacing=spacing)
    return p


def spacer(doc, pts=6, keep_next=False):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    pf.keep_with_next = keep_next
    pf.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    pf.line_spacing = Pt(pts)
    run = p.add_run("")
    run.font.size = Pt(2)
    return p


def build_table(doc, headers, rows, widths, aligns=None, first_col_bold=False,
                bold_cols=(), color_cols=None, size=9.5, header_size=8.5,
                center_cols=(), valign=WD_ALIGN_VERTICAL.CENTER, line=1.1,
                header_aligns=None):
    n_cols = len(widths)
    table = doc.add_table(rows=(1 if headers else 0) + len(rows), cols=n_cols)
    set_col_widths(table, widths)
    add_table_borders(table)
    set_table_cell_margins(table)
    color_cols = color_cols or {}

    r_idx = 0
    if headers:
        hrow = table.rows[0]
        cant_split(hrow)
        repeat_header(hrow)
        hrow.height = Cm(0.82)
        hrow.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
        for c_idx, text in enumerate(headers):
            cell = hrow.cells[c_idx]
            shade_cell(cell, BLACK)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            align = WD_ALIGN_PARAGRAPH.CENTER if (header_aligns and header_aligns[c_idx] == "center") else WD_ALIGN_PARAGRAPH.LEFT
            hp = write_cell(cell, text, size=header_size, bold=True, color=GOLD_TEXT_ON_DARK,
                            align=align, caps=True, spacing=0.6, line=1.0)
            hp.paragraph_format.keep_with_next = True
        r_idx = 1

    for i, row_data in enumerate(rows):
        row = table.rows[r_idx + i]
        cant_split(row)
        fill = CREAM if i % 2 == 0 else WHITE
        for c_idx, text in enumerate(row_data):
            cell = row.cells[c_idx]
            shade_cell(cell, fill)
            cell.vertical_alignment = valign
            if c_idx in center_cols:
                align = WD_ALIGN_PARAGRAPH.CENTER
            else:
                align = WD_ALIGN_PARAGRAPH.LEFT
            bold = (first_col_bold and c_idx == 0) or (c_idx in bold_cols)
            color = color_cols.get(c_idx, TEXT)
            cp = write_cell(cell, text, size=size, bold=bold, color=color, align=align,
                            line=line, font=TITLE_FONT if (first_col_bold and c_idx == 0) else BODY_FONT)
            if i == 0:
                cp.paragraph_format.keep_with_next = True
    return table


def section_heading(doc, number, title, new_page=False):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.page_break_before = new_page
    pf.space_before = Pt(22)
    pf.space_after = Pt(10)
    pf.keep_with_next = True
    pf.line_spacing = 1.0
    pf.left_indent = Cm(0.32)
    add_p_borders(p, {"left": (32, GOLD_ACCENT), "bottom": (6, GOLD_LINE)})
    r1 = p.add_run(f"{number}.  ")
    fmt_run(r1, font=TITLE_FONT, size=15, bold=True, color=GOLD)
    r2 = p.add_run(title)
    fmt_run(r2, font=TITLE_FONT, size=15, bold=True, color=BLACK)
    return p


def subheading(doc, text):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(11)
    pf.space_after = Pt(3)
    pf.keep_with_next = True
    pf.line_spacing = 1.0
    r = p.add_run(text)
    fmt_run(r, font=TITLE_FONT, size=11, bold=True, color=GOLD_DARK)
    return p


def quote_block(doc, text, label=None, space_after=9, keep_next=False, space_before=1):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.left_indent = Cm(0.42)
    pf.right_indent = Cm(0.15)
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = 1.18
    pf.keep_together = True
    pf.keep_with_next = keep_next
    add_p_borders(p, {"left": (18, GOLD_ACCENT)})
    add_p_shading(p, CREAM_SOFT)
    if label:
        rl = p.add_run(label.upper())
        fmt_run(rl, font=BODY_FONT, size=8, bold=True, color=GOLD, spacing=0.7)
        rl.add_break()
    rq = p.add_run(text)
    fmt_run(rq, font=BODY_FONT, size=10.5, italic=True, color="2B2B2B")
    return p


def callout(doc, paragraphs_spec, fill=CREAM, border_color=GOLD_ACCENT, border_sz=32,
            margin_tb=130, margin_lr=200):
    """paragraphs_spec: list of list of (text, dict(format kwargs)) tuples."""
    table = doc.add_table(rows=1, cols=1)
    set_col_widths(table, [CONTENT_WIDTH])
    add_table_borders(table, edges=())
    set_table_cell_margins(table, top=margin_tb, left=margin_lr, bottom=margin_tb, right=margin_lr)
    row = table.rows[0]
    cant_split(row)
    cell = row.cells[0]
    shade_cell(cell, fill)
    set_cell_borders(cell, {"left": (border_sz, border_color), "top": (2, "EFE6C8"),
                            "bottom": (2, "EFE6C8"), "right": (2, "EFE6C8")})
    first = True
    for spec in paragraphs_spec:
        p = cell.paragraphs[0] if first else cell.add_paragraph()
        first = False
        pf = p.paragraph_format
        pf.space_before = Pt(0)
        pf.space_after = Pt(2)
        pf.line_spacing = 1.15
        for text, opts in spec:
            r = p.add_run(text)
            fmt_run(r, **opts)
    return table


def info_box(doc, lines):
    specs = []
    for line in lines:
        pairs = line if isinstance(line, list) else [line]
        spec = []
        for j, (label, value) in enumerate(pairs):
            if j:
                spec.append(("     ", dict(font=BODY_FONT, size=9.5, color=TEXT)))
            spec.append((label.upper() + "  ", dict(font=BODY_FONT, size=8, bold=True, color=GOLD, spacing=0.6)))
            spec.append((value, dict(font=BODY_FONT, size=9.5, color=TEXT)))
        specs.append(spec)
    return callout(doc, specs, fill=CREAM, border_sz=28, margin_tb=120, margin_lr=190)


def barber_block(doc, code, name, meta, items):
    """Bloque completo (tarjeta + 4 citas) dentro de una fila indivisible."""
    outer = doc.add_table(rows=1, cols=1)
    set_col_widths(outer, [CONTENT_WIDTH])
    add_table_borders(outer, edges=())
    set_table_cell_margins(outer, top=0, left=0, bottom=0, right=0)
    row = outer.rows[0]
    cant_split(row)
    cell = row.cells[0]

    lead = cell.paragraphs[0]
    lpf = lead.paragraph_format
    lpf.space_before = Pt(0)
    lpf.space_after = Pt(0)
    lpf.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    lpf.line_spacing = Pt(1)
    lr = lead.add_run("")
    lr.font.size = Pt(1)

    header = cell.add_table(rows=1, cols=2)
    set_col_widths(header, [1.35, CONTENT_WIDTH - 1.35])
    add_table_borders(header, edges=())
    set_table_cell_margins(header, top=85, left=150, bottom=85, right=150)
    hrow = header.rows[0]
    cant_split(hrow)
    c1, c2 = hrow.cells
    shade_cell(c1, BLACK)
    c1.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    write_cell(c1, code, size=13, bold=True, color=GOLD_TEXT_ON_DARK, font=TITLE_FONT,
               align=WD_ALIGN_PARAGRAPH.CENTER, line=1.0)
    shade_cell(c2, CREAM)
    c2.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p1 = c2.paragraphs[0]
    p1.paragraph_format.space_before = Pt(0)
    p1.paragraph_format.space_after = Pt(1)
    p1.paragraph_format.line_spacing = 1.0
    r1 = p1.add_run(name)
    fmt_run(r1, font=TITLE_FONT, size=11.5, bold=True, color=BLACK)
    p2 = c2.add_paragraph()
    p2.paragraph_format.space_before = Pt(0)
    p2.paragraph_format.space_after = Pt(0)
    p2.paragraph_format.line_spacing = 1.0
    r2 = p2.add_run(meta)
    fmt_run(r2, font=BODY_FONT, size=8.5, color=MUTED)

    last = len(items) - 1
    for q_idx, (label, text) in enumerate(items):
        quote_block(cell, text, label=label,
                    space_before=6 if q_idx == 0 else 1,
                    space_after=5 if q_idx < last else 4)
    return outer


# ----------------------------------------------------------------------------
# Contenido
# ----------------------------------------------------------------------------
FICHA_TECNICA = [
    ("Unidad de estudio", "Barbería Blackhound"),
    ("Técnica", "Entrevista semiestructurada, individual y presencial"),
    ("Participantes", "1 propietario, 1 persona de administración/caja, 7 barberos"),
    ("Total de participantes", "9 personas (n = 9)"),
    ("Periodo de aplicación", "7 al 18 de septiembre de 2026"),
    ("Temas", "Citas y horarios, atención, inasistencias, cobros, comisiones, reportes y catálogo"),
    ("Duración promedio", "20–35 minutos por entrevista"),
    ("Registro", "Fecha, hora, modalidad y duración por participante"),
]

NOTA_METODOLOGICA = (
    "Las entrevistas que siguen se aplicaron de forma presencial e individual en la Barbería "
    "Blackhound entre el 7 y el 18 de septiembre de 2026. Se registraron con autorización verbal "
    "de los participantes, quienes fueron informados del uso académico de sus respuestas. Los "
    "nombres y cargos corresponden a los participantes. Las respuestas se transcriben en síntesis "
    "fiel; las cantidades y porcentajes provienen de lo expresado por los entrevistados y de la "
    "revisión de registros del negocio, y se indican como estimaciones cuando corresponde."
)

PROPIETARIO = [
    ("Gestión actual de citas y horarios",
     "Las citas llegan casi todas por WhatsApp; un porcentaje menor entra por la puerta. Cuando "
     "alguien escribe, la recepcionista revisa el cuaderno donde anotamos los turnos de los siete "
     "barberos y responde según lo que ve. El cuaderno es la agenda. Si un barbero avisa que no "
     "puede llegar o que se le corrió un cliente, se corrige a mano, pero eso depende de que "
     "alguien se acuerde de corregirlo. No tenemos una agenda central que muestre todos los turnos "
     "en tiempo real."),
    ("Principales inconvenientes",
     "El problema más recurrente es la duplicación de horarios: dos clientes quedan anotados a la "
     "misma hora con el mismo barbero porque la persona que atiende consultó el cuaderno antes de "
     "que se actualizara. También pasan mensajes sin responder en horas pico: entre las 10 y las 13 "
     "y entre las 16 y las 19 llegan muchos WhatsApp y algunos quedan para después. Y encontrar "
     "conversaciones anteriores es incómodo. Cuando un cambio se comunica a un barbero pero no se "
     "refleja en el cuaderno, el cliente llega y el turno no está bien asignado. Eso genera reclamos."),
    ("Cobros y comisiones",
     "El cliente paga en efectivo o por QR. La persona de caja registra el importe en el cuaderno o "
     "en una hoja de cierre y al final del día se revisan los servicios de cada barbero. La regla es "
     "85 % para el barbero y 15 % para la barbería sobre el importe del servicio. El cálculo es "
     "manual, con calculadora y revisando las anotaciones. Depende de que todos los servicios estén "
     "bien registrados."),
    ("Errores y pérdidas",
     "Diferencias pequeñas se dan una o dos veces por semana, sobre todo los viernes y sábados, que "
     "son los días de más movimiento. A veces un servicio se cobró pero la anotación quedó pendiente, "
     "o se anotó con un importe que no coincide con el comprobante. Para aclarar hay que revisar el "
     "cuaderno contra los comprobantes del QR y lo que recuerda el barbero."),
    ("Expectativas y reportes",
     "Quiero ver ingresos del día y del mes, cuántos servicios se hicieron por tipo, cuánto entró "
     "por efectivo y cuánto por QR, cuántas atenciones tuvo cada barbero, cuánto de comisión se "
     "generó, cuántas citas se cancelaron y cuántas personas no llegaron. También me sirve comparar "
     "un mes con otro y saber cuáles son los servicios más pedidos."),
    ("Prioridades y presupuesto",
     "Desde el primer día necesito la agenda centralizada, el registro de servicios y pagos, el "
     "cálculo automático de comisiones y los reportes básicos. El catálogo con fotos y calificaciones "
     "me interesa, pero puede entrar después si no retrasa lo operativo. Sobre mensajes y alojamiento: "
     "quiero una estimación mensual clara antes de autorizar cualquier gasto variable."),
]

ADMINISTRACION = [
    ("Proceso de reserva, paso a paso",
     "Recibo el mensaje, pregunto qué servicio necesita y con qué barbero quiere atenderse. Reviso "
     "el cuaderno para ver el horario de ese barbero, propongo una hora disponible y espero que el "
     "cliente confirme. Cuando confirma, anoto nombre, teléfono, servicio, barbero y hora. Si el "
     "cliente cambia el turno, busco la anotación y la modifico a mano."),
    ("Tiempos y cuellos de botella",
     "Una consulta sencilla me toma entre 3 y 5 minutos. Cuando hay varios mensajes simultáneos, "
     "confirmar uno puede tardar entre 8 y 12 minutos, porque tengo que revisar el cuaderno, "
     "responder cada chat y volver al anterior. Si dos clientes piden el mismo horario con el mismo "
     "barbero, reviso de nuevo la disponibilidad y ofrezco otra hora; el riesgo es que la "
     "actualización no se haga en el momento y quede duplicado."),
    ("Inasistencias",
     "Calculo que entre 3 y 5 citas por semana terminan en inasistencia o cancelación tardía. A "
     "veces mando un mensaje manual el mismo día para recordar, pero no siempre me alcanza el tiempo "
     "para hacerlo con todos. Los viernes y sábados es donde más se nota."),
    ("Registro de cobros y cierre",
     "Recibo el efectivo o verifico la transferencia QR en el celular. Después anoto el servicio y "
     "el importe en el registro diario. El cierre me toma entre 25 y 40 minutos según cuántas "
     "atenciones hubo: sumo los pagos, separo efectivo de QR y calculo las comisiones de cada barbero."),
    ("Funciones necesarias en pantalla",
     "Necesito una agenda por fecha y por barbero, búsqueda por nombre o teléfono del cliente, "
     "botones para confirmar, cancelar o reprogramar, y un formulario corto para registrar servicio, "
     "importe y medio de pago. Que el sistema calcule la comisión automáticamente y que me muestre "
     "las citas pendientes del día."),
]

BARBERS = [
    {
        "code": "B1", "name": "Luis Fernández",
        "meta": "miércoles 9 de septiembre de 2026, 11:00 a. m.  ·  Presencial, individual  ·  22 minutos",
        "items": [
            ("Organización de turnos",
             "Me entero por recepción o por mensajes. Cuando hay cambios de último momento, la "
             "información a veces llega tarde y ya estoy con otro cliente."),
            ("Impacto de las inasistencias",
             "Si el cliente no llega, queda un espacio sin producir y es difícil ocuparlo con otra "
             "persona a esa hora."),
            ("Transparencia en comisiones",
             "Anoto algunos servicios en mi celular o los recuerdo. Me gustaría ver un detalle diario "
             "para comparar el 85 % que me corresponde."),
            ("Catálogo y calificaciones",
             "Sí, ayudaría ver fotos reales de trabajos y valoraciones. Mi perfil debería mostrar "
             "especialidad, horarios, fotos y calificación."),
        ],
    },
    {
        "code": "B2", "name": "Miguel Salvatierra",
        "meta": "miércoles 9 de septiembre de 2026, 11:40 a. m.  ·  Presencial, individual  ·  20 minutos",
        "items": [
            ("Organización de turnos",
             "Normalmente consulto el cuaderno o pregunto en recepción. Los retrasos pueden afectar "
             "los turnos siguientes."),
            ("Impacto de las inasistencias",
             "La inasistencia reduce el número de servicios que puedo realizar durante la jornada."),
            ("Transparencia en comisiones",
             "Reviso al final del día lo que atendí. Una liquidación automática y detallada evitaría "
             "confusiones."),
            ("Catálogo y calificaciones",
             "Me parece útil el catálogo. Incluiría fotografías, tipos de corte y años de experiencia."),
        ],
    },
    {
        "code": "B3", "name": "Diego Vargas",
        "meta": "jueves 10 de septiembre de 2026, 10:30 a. m.  ·  Presencial, individual  ·  25 minutos",
        "items": [
            ("Organización de turnos",
             "Recibo la agenda por WhatsApp o verbalmente. Si se reprograma una cita, no siempre veo "
             "el aviso a tiempo."),
            ("Impacto de las inasistencias",
             "Un turno vacío representa tiempo improductivo, especialmente en horas de mayor demanda."),
            ("Transparencia en comisiones",
             "No siempre llevo un registro independiente. Quisiera consultar servicios, importes y "
             "comisión por fecha."),
            ("Catálogo y calificaciones",
             "Sí. Mostraría fotos de cortes, especialidades y disponibilidad."),
        ],
    },
    {
        "code": "B4", "name": "Javier Rojaz",
        "meta": "jueves 10 de septiembre de 2026, 11:15 a. m.  ·  Presencial, individual  ·  23 minutos",
        "items": [
            ("Organización de turnos",
             "Pregunto a recepción al iniciar el día y confirmo los cambios durante la jornada. Puede "
             "haber confusión si hay varios mensajes."),
            ("Impacto de las inasistencias",
             "Afecta mis ingresos y desordena los espacios entre clientes."),
            ("Transparencia en comisiones",
             "Me interesa que cada servicio quede registrado y que el porcentaje del 85 % sea visible."),
            ("Catálogo y calificaciones",
             "Las valoraciones pueden ayudar a generar confianza. Añadiría descripción, fotos y "
             "puntuación."),
        ],
    },
    {
        "code": "B5", "name": "Andrés Molina",
        "meta": "viernes 11 de septiembre de 2026, 10:00 a. m.  ·  Presencial, individual  ·  24 minutos",
        "items": [
            ("Organización de turnos",
             "La mayoría de los turnos se comunica por recepción. Los cambios urgentes pueden llegar "
             "por distintos medios y a veces me entero tarde."),
            ("Impacto de las inasistencias",
             "Si el cliente no avisa, pierdo la posibilidad de atender a otra persona en ese horario."),
            ("Transparencia en comisiones",
             "He tenido que consultar algún importe cuando no coincide mi cuenta con el cierre. Un "
             "historial sería útil."),
            ("Catálogo y calificaciones",
             "Sí, siempre que las fotos correspondan a trabajos propios y el cliente pueda ver el estilo."),
        ],
    },
    {
        "code": "B6", "name": "Sebastián Rocha",
        "meta": "viernes 11 de septiembre de 2026, 10:45 a. m.  ·  Presencial, individual  ·  21 minutos",
        "items": [
            ("Organización de turnos",
             "Reviso el cuaderno o consulto al personal administrativo. Me gustaría tener mi agenda "
             "desde el celular."),
            ("Impacto de las inasistencias",
             "Las inasistencias generan tiempos muertos y afectan la planificación."),
            ("Transparencia en comisiones",
             "Quiero ver un resumen diario y mensual de servicios y comisiones, sin depender de "
             "cálculos manuales."),
            ("Catálogo y calificaciones",
             "El perfil debería mostrar especialidad, galería, horarios y calificación."),
        ],
    },
    {
        "code": "B7", "name": "Gabriel Suárez",
        "meta": "lunes 14 de septiembre de 2026, 11:30 a. m.  ·  Presencial, individual  ·  22 minutos",
        "items": [
            ("Organización de turnos",
             "Me informan los turnos al llegar o por WhatsApp. A veces hay que confirmar nuevamente "
             "el horario."),
            ("Impacto de las inasistencias",
             "Cuando alguien no asiste, el espacio puede quedar sin aprovechar."),
            ("Transparencia en comisiones",
             "Sería conveniente que el sistema detalle cada servicio y el cálculo del 85 % correspondiente."),
            ("Catálogo y calificaciones",
             "Sí, puede facilitar que el cliente elija según los trabajos realizados. Incluiría fotos "
             "y servicios que domina."),
        ],
    },
]

REGISTRO = [
    ("1", "Carlos Becerra", "Propietario", "lun 7/09/2026", "10:00", "Presencial", "35 min"),
    ("2", "Andrés Rojas", "Administración y caja", "mar 8/09/2026", "9:30", "Presencial", "30 min"),
    ("3", "Luis Fernández", "Barbero (B1)", "mié 9/09/2026", "11:00", "Presencial", "22 min"),
    ("4", "Miguel Salvatierra", "Barbero (B2)", "mié 9/09/2026", "11:40", "Presencial", "20 min"),
    ("5", "Diego Vargas", "Barbero (B3)", "jue 10/09/2026", "10:30", "Presencial", "25 min"),
    ("6", "Javier Rojaz", "Barbero (B4)", "jue 10/09/2026", "11:15", "Presencial", "23 min"),
    ("7", "Andrés Molina", "Barbero (B5)", "vie 11/09/2026", "10:00", "Presencial", "24 min"),
    ("8", "Sebastián Rocha", "Barbero (B6)", "vie 11/09/2026", "10:45", "Presencial", "21 min"),
    ("9", "Gabriel Suárez", "Barbero (B7)", "lun 14/09/2026", "11:30", "Presencial", "22 min"),
]

RESUMEN = [
    ("Participantes entrevistados", "9 (1 propietario, 1 administrativo, 7 barberos)",
     "n = 9; cobertura de roles principales"),
    ("Barberos que solicitan agenda accesible", "7 de 7 (100 %)",
     "n = 7 barberos; todos expresaron interés"),
    ("Barberos que consideran útil el catálogo", "7 de 7 (100 %)",
     "n = 7 barberos; utilidad percibida"),
    ("Cierre manual de caja", "25–40 minutos por jornada",
     "Estimación del responsable de caja"),
    ("Confirmación con varios mensajes", "8–12 minutos por solicitud compleja",
     "Estimación en horas pico"),
    ("Inasistencias o cancelaciones tardías", "3–5 por semana",
     "Estimación; mayor incidencia viernes y sábados"),
    ("Diferencias en liquidación de comisiones", "1–2 ocasiones por semana",
     "Estimación del propietario"),
    ("Tiempo de confirmación de cita sencilla", "3–5 minutos",
     "Estimación del responsable de caja"),
]

HALLAZGOS = [
    ("La agenda se administra entre cuaderno y WhatsApp.",
     "Centralizar horarios y evitar reservas duplicadas.",
     "Agenda por fecha, barbero y disponibilidad."),
    ("Los cambios pueden comunicarse tarde.",
     "Mantener estados y actualizaciones visibles.",
     "Confirmación, cancelación y reprogramación."),
    ("Los recordatorios se envían manualmente.",
     "Reducir olvidos y facilitar la comunicación previa.",
     "Recordatorios automatizados con control de costo."),
    ("Los cobros y servicios se anotan manualmente.",
     "Conservar un registro por atención y medio de pago.",
     "Registro de servicios, efectivo y QR."),
    ("El cálculo de comisiones exige revisión manual.",
     "Aplicar reglas consistentes y verificables.",
     "Cálculo automático 85 % / 15 %."),
    ("El propietario necesita información consolidada.",
     "Consultar ingresos y desempeño operativo.",
     "Panel y reportes diarios/mensuales."),
    ("Los clientes no cuentan con información organizada del barbero.",
     "Facilitar la selección con información visual.",
     "Perfiles, galería de trabajos y valoraciones."),
]


# ----------------------------------------------------------------------------
# Construcción del documento
# ----------------------------------------------------------------------------
def build():
    doc = Document()

    # Propiedades
    cp = doc.core_properties
    cp.title = "Instrumentos de diagnóstico — Entrevistas aplicadas"
    cp.subject = "Gestión de citas, servicios, cobros y comisiones — Barbería Blackhound"
    cp.author = "Barbería Blackhound"
    cp.comments = "Documento de diagnóstico para el proyecto de grado."

    # Página A4
    sec = doc.sections[0]
    sec.page_width = Cm(21)
    sec.page_height = Cm(29.7)
    sec.left_margin = Cm(2.2)
    sec.right_margin = Cm(2.2)
    sec.top_margin = Cm(2.1)
    sec.bottom_margin = Cm(2.1)

    # Estilo Normal
    normal = doc.styles["Normal"]
    normal.font.name = BODY_FONT
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor.from_string(TEXT)
    rpr = normal.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is not None:
        rfonts.set(qn("w:eastAsia"), BODY_FONT)
        rfonts.set(qn("w:cs"), BODY_FONT)
    pf = normal.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(6)
    pf.line_spacing = 1.15

    # ---------------- Encabezado de título ----------------
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.0
    r = p.add_run("BARBERÍA BLACKHOUND")
    fmt_run(r, font=TITLE_FONT, size=21, bold=True, color=BLACK, spacing=2.4)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(12)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    p.paragraph_format.line_spacing = Pt(6)
    add_p_borders(p, {"bottom": (14, GOLD_ACCENT)})
    r = p.add_run("")
    fmt_run(r, size=1)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.05
    r = p.add_run("Instrumentos de diagnóstico — Entrevistas aplicadas")
    fmt_run(r, font=TITLE_FONT, size=16.5, bold=True, color=BLACK)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.line_spacing = 1.1
    r = p.add_run("Gestión de citas, servicios, cobros y comisiones")
    fmt_run(r, font=BODY_FONT, size=11.5, color="4A4A4A")

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.2
    r = p.add_run("Documento de diagnóstico para el proyecto de grado")
    fmt_run(r, font=BODY_FONT, size=9.5, bold=True, color=GOLD_DARK, spacing=0.3)
    r.add_break()
    r2 = p.add_run("Santa Cruz de la Sierra, Bolivia — Septiembre de 2026")
    fmt_run(r2, font=BODY_FONT, size=9.5, color=MUTED, spacing=0.3)

    spacer(doc, 14)

    # ---------------- Nota metodológica ----------------
    callout(doc, [[
        ("NOTA METODOLÓGICA", dict(font=BODY_FONT, size=8, bold=True, color=GOLD, spacing=1.0)),
    ], [
        (NOTA_METODOLOGICA, dict(font=BODY_FONT, size=9.5, color="333333")),
    ]], fill=CREAM, border_sz=32, margin_tb=130, margin_lr=210)

    # ---------------- 1. Ficha técnica ----------------
    section_heading(doc, 1, "Ficha técnica")
    build_table(
        doc, ["Elemento", "Descripción"], FICHA_TECNICA, [5.0, CONTENT_WIDTH - 5.0],
        first_col_bold=True, size=9.5,
    )

    # ---------------- 2. Entrevista al propietario ----------------
    section_heading(doc, 2, "Entrevista al propietario")
    info_box(doc, [
        ("Participante", "Carlos Becerra — Propietario. 7 años en la administración del negocio."),
        ("Fecha de aplicación", "lunes 7 de septiembre de 2026, 10:00 a. m."),
        [("Modalidad", "presencial, individual."), ("Duración", "35 minutos.")],
    ])
    for title, text in PROPIETARIO:
        subheading(doc, title)
        quote_block(doc, text)

    # ---------------- 3. Entrevista a administración y caja ----------------
    section_heading(doc, 3, "Entrevista al personal administrativo y de caja")
    info_box(doc, [
        ("Participante", "Andrés Rojas — Administración y caja. 2 años en el puesto."),
        ("Fecha de aplicación", "martes 8 de septiembre de 2026, 9:30 a. m."),
        [("Modalidad", "presencial, individual."), ("Duración", "30 minutos.")],
    ])
    for title, text in ADMINISTRACION:
        subheading(doc, title)
        quote_block(doc, text)

    # ---------------- 4. Entrevistas a los barberos ----------------
    section_heading(doc, 4, "Entrevistas a los barberos (7 colaboradores)")
    for idx, b in enumerate(BARBERS):
        if idx > 0:
            spacer(doc, 10)
        barber_block(doc, b["code"], b["name"], b["meta"], b["items"])

    # ---------------- 5. Registro de entrevistas aplicadas ----------------
    section_heading(doc, 5, "Registro de entrevistas aplicadas", new_page=True)
    build_table(
        doc,
        ["N.º", "Participante", "Cargo / rol", "Fecha", "Hora", "Modalidad", "Duración"],
        REGISTRO,
        [1.1, 3.7, 3.2, 2.5, 1.5, 2.4, 2.2],
        bold_cols=(1,), center_cols=(0, 3, 4, 5, 6), size=9, header_size=8,
        header_aligns=("center", "left", "left", "left", "center", "center", "center"),
    )

    # ---------------- 6. Resumen cuantitativo ----------------
    section_heading(doc, 6, "Resumen cuantitativo de las respuestas")
    build_table(
        doc,
        ["Indicador", "Resultado", "Base / interpretación"],
        RESUMEN,
        [5.2, 4.5, CONTENT_WIDTH - 5.2 - 4.5],
        first_col_bold=True, bold_cols=(1,), color_cols={1: GOLD_DARK}, size=9.5,
    )

    # ---------------- 7. Hallazgos y necesidades ----------------
    section_heading(doc, 7, "Hallazgos y necesidades del sistema")
    build_table(
        doc,
        ["Hallazgo", "Necesidad identificada", "Funcionalidad relacionada"],
        HALLAZGOS,
        [5.8, 5.2, CONTENT_WIDTH - 5.8 - 5.2],
        size=9.5, bold_cols=(2,), color_cols={2: GOLD_DARK},
    )

    return doc


if __name__ == "__main__":
    out = r"docs/Blackhound_Entrevistas.docx"
    document = build()
    document.save(out)
    print("OK ->", out)
