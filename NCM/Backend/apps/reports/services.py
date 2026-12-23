import csv
from datetime import datetime, time
from decimal import Decimal
import hashlib
import io
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models import Count, Max, OuterRef, Q, Subquery, Sum
from django.db.models.functions import Coalesce
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode import qr
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch, mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas as pdf_canvas
from reportlab.platypus import Image as RLImage, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.common.context import NcmContext
from apps.common.services import log_audit
from apps.masterdata.models import CategoryAgeingThreshold
from apps.ncr.models import (
    CftMessage,
    DispositionType,
    NcmItem,
    NcmStatus,
)
from apps.reports.models import NcrReportArtifact, ReportType

REPORT_URL_TTL_SECONDS = 300


def _parse_date_bound(value: str, *, is_end: bool):
    dt = parse_datetime(value)
    if dt is not None:
        return timezone.make_aware(dt) if timezone.is_naive(dt) else dt
    d = parse_date(value)
    if d is not None:
        bound_time = time.max if is_end else time.min
        return timezone.make_aware(datetime.combine(d, bound_time))
    return None


def filter_ncr_queryset_for_reports(qs, *, ctx: NcmContext, params: dict):
    """Apply plant scoping and standard NCR filters."""
    if not ctx.is_superadmin and ctx.plant_id:
        qs = qs.filter(plant_id=ctx.plant_id)
    qs = qs.filter(active=True)

    status_param = params.get("status")
    if status_param:
        statuses = [s.strip() for s in str(status_param).split(",") if s.strip()]
        if len(statuses) == 1:
            qs = qs.filter(status=statuses[0])
        elif statuses:
            qs = qs.filter(status__in=statuses)

    severity = params.get("severity")
    if severity:
        qs = qs.filter(severity=severity)

    line_id = params.get("line_id") or params.get("line")
    if line_id:
        qs = qs.filter(line_id=line_id)

    category = params.get("product_category") or params.get("category")
    if category:
        qs = qs.filter(product_category=category)

    defect_category = params.get("defect_category")
    if defect_category:
        qs = qs.filter(defect_category=defect_category)

    date_from = params.get("date_from") or params.get("created_after")
    if date_from:
        dt_from = _parse_date_bound(str(date_from), is_end=False)
        if dt_from is not None:
            qs = qs.filter(quarantine_timestamp__gte=dt_from)

    date_to = params.get("date_to") or params.get("created_before")
    if date_to:
        dt_to = _parse_date_bound(str(date_to), is_end=True)
        if dt_to is not None:
            qs = qs.filter(quarantine_timestamp__lte=dt_to)

    search = (params.get("search") or "").strip()
    if search:
        qs = qs.filter(
            Q(ncr_number__icontains=search)
            | Q(serial_number__icontains=search)
            | Q(part_number__icontains=search)
            | Q(part_name__icontains=search)
            | Q(lot_batch__icontains=search)
            | Q(defect_description__icontains=search)
        )

    return qs


def generate_report_presigned_url(
    storage_key: str,
    *,
    expire_seconds: int = REPORT_URL_TTL_SECONDS,
) -> str:
    if not storage_key:
        return ""
    prefix = f"{settings.NCM_STORAGE_PREFIX.strip('/')}/"
    rel_name = (
        storage_key[len(prefix) :]
        if storage_key.startswith(prefix)
        else storage_key.lstrip("/")
    )
    try:
        return default_storage.url(rel_name, expire=expire_seconds)
    except TypeError:
        return default_storage.url(rel_name)


def _make_qr_drawing(value: str, size: float = 68.0) -> Drawing:
    widget = qr.QrCodeWidget(value or "VORTEX:NCM")
    bounds = widget.getBounds()
    width = bounds[2] - bounds[0]
    height = bounds[3] - bounds[1]
    drawing = Drawing(
        size,
        size,
        transform=[size / width, 0, 0, size / height, 0, 0],
    )
    drawing.add(widget)
    return drawing


def _load_signature_bytes(storage_key: str) -> bytes | None:
    if not storage_key:
        return None
    prefix = f"{settings.NCM_STORAGE_PREFIX.strip('/')}/"
    rel_name = (
        storage_key[len(prefix) :]
        if storage_key.startswith(prefix)
        else storage_key.lstrip("/")
    )
    try:
        with default_storage.open(rel_name, "rb") as f:
            return f.read()
    except Exception:
        return None


def build_ncr_report_pdf(item: NcmItem) -> bytes:
    """Render Official IATF 16949 / ISO 9001 NCR PDF matching AutomatedDocumentationView.tsx."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title=f"NCR Report {item.ncr_number}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "NcrTitle",
        parent=styles["Heading1"],
        fontSize=16,
        leading=20,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=2,
    )
    subtitle_style = ParagraphStyle(
        "NcrSub",
        parent=styles["Normal"],
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#475569"),
    )
    sec_hdr = ParagraphStyle(
        "SecHdr",
        parent=styles["Heading3"],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f1f5f9"),
        borderPadding=4,
        spaceBefore=8,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "NcrBody",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#1e293b"),
    )

    story = []

    # Header block
    header_table = Table(
        [
            [
                Paragraph(
                    "STANDARD OPERATING PROCEDURE QA-SOP-802 · IATF 16949 COMPLIANT",
                    subtitle_style,
                ),
                Paragraph(f"<b>{item.ncr_number}</b>", styles["Heading2"]),
            ],
            [
                Paragraph("NON-CONFORMANCE REPORT (NCR)", title_style),
                Paragraph(
                    f"Severity: <b>{item.severity.upper()}</b><br/>"
                    f"Status: <b>{item.status.replace('_', ' ').upper()}</b><br/>"
                    f"Date: {item.quarantine_timestamp.strftime('%Y-%m-%d %H:%M UTC')}",
                    subtitle_style,
                ),
            ],
        ],
        colWidths=[125 * mm, 53 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("LINEBELOW", (0, 1), (-1, 1), 1.5, colors.HexColor("#0f172a")),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 6),
            ]
        )
    )
    story.append(header_table)
    story.append(Spacer(1, 6))

    # Section 1: Component Identification & Line Origin
    story.append(
        Paragraph("1. Component Identification & Line Origin (Auto-Scanned)", sec_hdr)
    )
    comp_table = Table(
        [
            [
                Paragraph(f"<b>Serial Number:</b><br/>{item.serial_number}", body_style),
                Paragraph(f"<b>Part Number:</b><br/>{item.part_number}", body_style),
                Paragraph(f"<b>Lot / Batch:</b><br/>{item.lot_batch or 'N/A'}", body_style),
                Paragraph(f"<b>Unit Value:</b><br/>${item.unit_value_usd} USD", body_style),
            ],
            [
                Paragraph(f"<b>Part Description:</b><br/>{item.part_name}", body_style),
                Paragraph(
                    f"<b>Product Category:</b><br/>{item.product_category}", body_style
                ),
                Paragraph(f"<b>Minifactory Line:</b><br/>{item.line_name}", body_style),
                Paragraph(f"<b>Plant Facility:</b><br/>{item.plant_name}", body_style),
            ],
            [
                Paragraph(
                    f"<b>Quarantine Location:</b><br/>{item.quarantine_location}",
                    body_style,
                ),
                Paragraph(
                    f"<b>Quarantined By:</b><br/>{item.quarantined_by}", body_style
                ),
                Paragraph(
                    f"<b>Urgent Escalated:</b><br/>{'YES' if item.urgent_escalated else 'NO'}",
                    body_style,
                ),
                Paragraph(f"<b>Record Version:</b><br/>v{item.version}", body_style),
            ],
        ],
        colWidths=[44.5 * mm, 44.5 * mm, 44.5 * mm, 44.5 * mm],
    )
    comp_table.setStyle(
        TableStyle(
            [
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(comp_table)

    # Section 2: Defect Analysis & QC Inspection
    story.append(
        Paragraph(
            "2. Defect Classification & Immediate QC Inspection Findings", sec_hdr
        )
    )
    story.append(
        Paragraph(
            f"<b>Defect Code:</b> {item.defect_code or 'N/A'} &nbsp;&nbsp;|&nbsp;&nbsp; "
            f"<b>Category:</b> {item.defect_category} &nbsp;&nbsp;|&nbsp;&nbsp; "
            f"<b>Description:</b> {item.defect_description or 'N/A'}",
            body_style,
        )
    )
    story.append(Spacer(1, 4))

    inspection = getattr(item, "inspection", None)
    if inspection is not None:
        insp_table = Table(
            [
                [
                    Paragraph(
                        f"<b>QC Inspector:</b> {inspection.inspector_name} ({inspection.inspector_badge})<br/>"
                        f"<b>Inspected At:</b> {inspection.inspected_at.strftime('%Y-%m-%d %H:%M UTC')}<br/>"
                        f"<b>Visual Defect Confirmed:</b> {'YES' if inspection.visual_defect_confirmed else 'NO'}<br/>"
                        f"<b>Measured Variance:</b> {inspection.measured_variance}<br/>"
                        f"<b>Containment Action:</b> {inspection.containment_action or 'N/A'}<br/>"
                        f"<b>Notes:</b> {inspection.notes or 'N/A'}",
                        body_style,
                    )
                ]
            ],
            colWidths=[178 * mm],
        )
        insp_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#ecfdf5")),
                    ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#6ee7b7")),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(insp_table)
    else:
        story.append(Paragraph("<i>QC inspection pending.</i>", body_style))

    # Section 3: CFT Deliberations
    story.append(
        Paragraph("3. Cross-Functional Team (CFT) Resolution Deliberations", sec_hdr)
    )
    cft_msgs = list(item.cft_messages.all())
    if cft_msgs:
        rows = [
            [
                Paragraph("<b>Author / Role</b>", body_style),
                Paragraph("<b>Message</b>", body_style),
                Paragraph("<b>Proposed</b>", body_style),
            ]
        ]
        for msg in cft_msgs:
            rows.append(
                [
                    Paragraph(
                        f"{msg.author_name}<br/><font size='7'>{msg.role} ({msg.department})</font>",
                        body_style,
                    ),
                    Paragraph(msg.message, body_style),
                    Paragraph(
                        msg.proposed_disposition.upper() if msg.proposed_disposition else "-",
                        body_style,
                    ),
                ]
            )
        cft_table = Table(rows, colWidths=[45 * mm, 108 * mm, 25 * mm])
        cft_table.setStyle(
            TableStyle(
                [
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e2e8f0")),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f8fafc")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ]
            )
        )
        story.append(cft_table)
    else:
        story.append(Paragraph("<i>No formal CFT comments recorded.</i>", body_style))

    # Section 4: Final Disposition & Mandatory QA Sign-off + Exit Record
    story.append(
        Paragraph(
            "4. Final Disposition Authorization & Mandatory Quality Sign-Off",
            sec_hdr,
        )
    )
    disposition = getattr(item, "final_disposition", None)
    signoff = getattr(item, "quality_sign_off", None)
    exit_rec = getattr(item, "exit_record", None)

    disp_html = (
        f"<b>Authorized Disposition:</b> {disposition.disposition_type.upper()}<br/>"
        f"<b>Target Destination:</b> {disposition.target_destination}<br/>"
        f"<b>Routing Instructions:</b> {disposition.routing_instructions or 'Standard SOP applies.'}<br/>"
        f"<b>Estimated Hours / Cost:</b> {disposition.estimated_hours}h / ${disposition.estimated_cost} USD<br/>"
        f"<b>CAPA 8D Required:</b> {'YES' if disposition.requires_capa_8d else 'NO'}<br/>"
        f"<b>Deviation Permit:</b> {disposition.deviation_permit_number or 'N/A'}"
        if disposition
        else "<b>Authorized Disposition:</b> PENDING CFT CONSENSUS"
    )

    sig_flowables = []
    if signoff and signoff.signed:
        sig_flowables.append(
            Paragraph(
                f"<b>MANDATORY QUALITY SIGN-OFF: VERIFIED &amp; APPROVED</b><br/>"
                f"<b>QA Lead:</b> {signoff.signed_by}<br/>"
                f"<b>Badge ID:</b> {signoff.badge_id}<br/>"
                f"<b>Digital Hash:</b> {signoff.digital_certificate_hash}<br/>"
                f"<b>CAPA Case:</b> {signoff.capa_case_number or 'N/A'}<br/>"
                f"<b>Signed At:</b> {signoff.signed_at.strftime('%Y-%m-%d %H:%M UTC') if signoff.signed_at else 'N/A'}<br/>"
                f"<b>Rationale:</b> {signoff.approval_rationale}",
                body_style,
            )
        )
        sig_bytes = _load_signature_bytes(signoff.signature_storage_key)
        if sig_bytes:
            try:
                sig_img = RLImage(io.BytesIO(sig_bytes), width=38 * mm, height=14 * mm)
                sig_flowables.append(Spacer(1, 3))
                sig_flowables.append(sig_img)
            except Exception:
                pass
    else:
        status_label = (
            signoff.get_decision_display().upper()
            if signoff and signoff.decision
            else "PENDING"
        )
        remarks = (signoff.qa_remarks or signoff.approval_rationale) if signoff else ""
        reviewer = f"<br/><b>Reviewed By:</b> {signoff.reviewed_by}" if signoff and signoff.reviewed_by else ""
        sig_flowables.append(
            Paragraph(
                f"<b>QUALITY DECISION: {status_label}</b>{reviewer}<br/>"
                + (f"<b>QA Remarks:</b> {remarks}<br/>" if remarks else "")
                + "MATERIAL CANNOT BE CLEARED WITHOUT QA APPROVAL",
                body_style,
            )
        )

    if exit_rec and exit_rec.exited:
        sig_flowables.append(Spacer(1, 4))
        sig_flowables.append(
            Paragraph(
                f"<b>GATE RELEASE:</b> {exit_rec.gate_pass_id} | "
                f"<b>EXITED:</b> {exit_rec.exited_at.strftime('%Y-%m-%d %H:%M UTC') if exit_rec.exited_at else 'N/A'}<br/>"
                f"<b>Destination:</b> {exit_rec.cleared_destination} | <b>Scanned By:</b> {exit_rec.scanned_by}",
                body_style,
            )
        )

    auth_table = Table(
        [[Paragraph(disp_html, body_style), sig_flowables]],
        colWidths=[88 * mm, 90 * mm],
    )
    auth_table.setStyle(
        TableStyle(
            [
                ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor("#0f172a")),
                ("LINEBEFORE", (1, 0), (1, -1), 0.8, colors.HexColor("#0f172a")),
                ("BACKGROUND", (1, 0), (1, -1), colors.HexColor("#f8fafc")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(auth_table)
    story.append(Spacer(1, 8))

    # Footer QR code
    qr_drawing = _make_qr_drawing(f"VORTEX:NCR:{item.ncr_number}:{item.serial_number}", 58.0)
    footer_table = Table(
        [
            [
                Paragraph(
                    f"VORTEX NCM AUTOMATED AUDIT SYSTEM<br/>"
                    f"QR PAYLOAD: {item.qr_code[:48]}",
                    subtitle_style,
                ),
                qr_drawing,
            ]
        ],
        colWidths=[150 * mm, 28 * mm],
    )
    footer_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("LINEABOVE", (0, 0), (-1, 0), 0.5, colors.HexColor("#cbd5e1")),
            ]
        )
    )
    story.append(footer_table)

    doc.build(story)
    return buf.getvalue()


def build_hold_tag_pdf(item: NcmItem) -> bytes:
    """Render Amber Industrial Quarantine Hold Tag PDF with QR code."""
    buf = io.BytesIO()
    width, height = 4.2 * inch, 6.0 * inch
    c = pdf_canvas.Canvas(buf, pagesize=(width, height))
    c.setTitle(f"Hold Tag {item.ncr_number}")

    # Amber outer border
    c.setStrokeColor(colors.HexColor("#F59E0B"))
    c.setLineWidth(4)
    c.rect(10, 10, width - 20, height - 20)

    # Red header banner
    c.setFillColor(colors.HexColor("#DC2626"))
    c.rect(20, height - 52, width - 40, 30, stroke=0, fill=1)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 13)
    c.drawCentredString(width / 2, height - 41, "QUARANTINE HOLD TAG")

    # NCR Number block
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 7.5)
    c.drawCentredString(width / 2, height - 68, "NCR TRACKING NUMBER")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(width / 2, height - 88, item.ncr_number)
    c.setFillColor(colors.HexColor("#DC2626"))
    c.setFont("Helvetica-Bold", 7.5)
    c.drawCentredString(width / 2, height - 101, "DO NOT REMOVE FROM QUARANTINE PEN")
    c.setStrokeColor(colors.HexColor("#0f172a"))
    c.setLineWidth(1.2)
    c.line(20, height - 109, width - 20, height - 109)

    # Telemetry fields
    y = height - 126
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 7)
    c.drawString(22, y, "SERIAL NUMBER")
    c.drawString(width / 2 + 4, y, "PART NUMBER")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 11)
    c.drawString(22, y - 13, item.serial_number[:22])
    c.drawString(width / 2 + 4, y - 13, item.part_number[:22])

    y -= 34
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 7)
    c.drawString(22, y, "DESCRIPTION")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(22, y - 12, item.part_name[:46])

    y -= 32
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 7)
    c.drawString(22, y, "ORIGIN LINE")
    c.drawString(width / 2 + 4, y, "DEFECT CODE")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(22, y - 12, item.line_id)
    c.setFillColor(colors.HexColor("#DC2626"))
    c.drawString(width / 2 + 4, y - 12, item.defect_code or "N/A")

    # Amber defect note box
    y -= 54
    c.setFillColor(colors.HexColor("#FFFBEB"))
    c.setStrokeColor(colors.HexColor("#FDE68A"))
    c.setLineWidth(1)
    c.rect(20, y, width - 40, 38, stroke=1, fill=1)
    c.setFillColor(colors.HexColor("#92400E"))
    c.setFont("Helvetica-Bold", 7)
    c.drawString(26, y + 26, "DEFECT NOTE")
    c.setFillColor(colors.HexColor("#1e293b"))
    c.setFont("Helvetica", 8)
    desc = (item.defect_description or item.defect_category or "").replace("\n", " ")
    c.drawString(26, y + 13, desc[:52])

    # Footer with QR & Gate status
    c.setStrokeColor(colors.HexColor("#0f172a"))
    c.setLineWidth(1.2)
    c.line(20, 108, width - 20, 108)

    signoff = getattr(item, "quality_sign_off", None)
    gate_cleared = bool(signoff and signoff.signed)

    c.setFillColor(colors.HexColor("#334155"))
    c.setFont("Helvetica", 7.5)
    c.drawString(22, 92, f"DATE: {item.quarantine_timestamp.strftime('%Y-%m-%d')}")
    c.drawString(22, 80, f"LOGGED BY: {item.quarantined_by[:28]}")
    c.drawString(22, 68, f"LOC: {(item.quarantine_location or 'N/A')[:32]}")
    c.setFont("Helvetica-Bold", 8.5)
    c.setFillColor(
        colors.HexColor("#047857") if gate_cleared else colors.HexColor("#DC2626")
    )
    c.drawString(22, 50, f"GATE STATUS: {'CLEARED' if gate_cleared else 'LOCKED'}")

    qr_drawing = _make_qr_drawing(item.qr_code or item.ncr_number, 78.0)
    renderPDF.draw(qr_drawing, c, width - 102, 22)

    c.showPage()
    c.save()
    return buf.getvalue()


def generate_and_store_pdf(
    *,
    item_pk: int,
    report_type: str,
    ctx: NcmContext,
    ip: str | None = None,
) -> dict:
    """Render PDF, version & save to MinIO under ncm/reports/<ncr_id>/, return presigned URL."""
    with transaction.atomic():
        # Lock the parent NcmItem row first so concurrent report generation serializes
        # cleanly without applying PostgreSQL FOR UPDATE across nullable outer joins.
        locked_item = get_object_or_404(
            NcmItem.objects.select_for_update(),
            pk=item_pk,
            active=True,
        )
        if not ctx.is_superadmin and str(locked_item.plant_id) != str(ctx.plant_id):
            raise PermissionDenied("Cannot generate report for another plant.")

        item = (
            NcmItem.objects.select_related(
                "inspection",
                "final_disposition",
                "quality_sign_off",
                "exit_record",
            )
            .prefetch_related("cft_messages")
            .get(pk=locked_item.pk)
        )

        max_ver = (
            NcrReportArtifact.objects.filter(ncr_item=item, report_type=report_type)
            .aggregate(m=Max("artifact_version"))["m"]
            or 0
        )
        next_artifact_ver = max_ver + 1

        if report_type == ReportType.NCR_REPORT:
            pdf_bytes = build_ncr_report_pdf(item)
            slug = "report"
        elif report_type == ReportType.HOLD_TAG:
            pdf_bytes = build_hold_tag_pdf(item)
            slug = "hold-tag"
        else:
            raise ValidationError({"report_type": f"Unsupported report type '{report_type}'."})

        rel_key = (
            f"reports/{item.ncr_number}/"
            f"{slug}-v{item.version}.{next_artifact_ver}.pdf"
        )
        saved_rel = default_storage.save(rel_key, ContentFile(pdf_bytes))
        prefix = f"{settings.NCM_STORAGE_PREFIX.strip('/')}/"
        object_key = (
            saved_rel
            if saved_rel.startswith(prefix)
            else f"{prefix}{saved_rel.lstrip('/')}"
        )
        digest = hashlib.sha256(pdf_bytes).hexdigest()

        artifact = NcrReportArtifact.objects.create(
            plant_id=item.plant_id,
            ncr_item=item,
            ncr_number=item.ncr_number,
            report_type=report_type,
            item_version=item.version,
            artifact_version=next_artifact_ver,
            storage_key=object_key,
            sha256=digest,
            byte_size=len(pdf_bytes),
            created_by_id=ctx.user_id,
            created_by_username=ctx.username,
        )

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="REPORT_GENERATED" if report_type == ReportType.NCR_REPORT else "HOLD_TAG_GENERATED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            after={
                "report_type": report_type,
                "artifact_version": artifact.artifact_version,
                "storage_key": artifact.storage_key,
                "sha256": artifact.sha256,
            },
            ip=ip,
        )

        return {
            "ncr_number": item.ncr_number,
            "report_type": report_type,
            "item_version": artifact.item_version,
            "artifact_version": artifact.artifact_version,
            "storage_key": artifact.storage_key,
            "sha256": artifact.sha256,
            "byte_size": artifact.byte_size,
            "url": generate_report_presigned_url(artifact.storage_key),
            "expires_in": REPORT_URL_TTL_SECONDS,
        }


def resolve_item_for_report(lookup: str, ctx: NcmContext) -> NcmItem:
    qs = NcmItem.objects.filter(active=True)
    if not ctx.is_superadmin and ctx.plant_id:
        qs = qs.filter(plant_id=ctx.plant_id)
    item = (
        qs.filter(pk=int(lookup)).first()
        if str(lookup).isdigit()
        else qs.filter(ncr_number__iexact=str(lookup)).first()
    )
    if item is None:
        raise Http404("NCR item not found.")
    return item


def _csv_sanitize(val) -> str:
    if val is None:
        return ""
    return str(val).replace("\r", " ").replace("\n", " ").strip()


def stream_audit_csv(
    *,
    ctx: NcmContext,
    params: dict,
):
    """Generator yielding UTF-8 BOM + CSV rows in constant memory via .iterator()."""
    include_sla = str(params.get("include_sla_metrics", "true")).lower() in ("true", "1", "yes")
    include_qc = str(params.get("include_qc_inspection", "true")).lower() in ("true", "1", "yes")
    include_cft = str(params.get("include_cft_deliberation", "true")).lower() in ("true", "1", "yes")
    include_qa = str(params.get("include_qa_digital_cert", "true")).lower() in ("true", "1", "yes")
    include_exit = str(params.get("include_exit_gate_trail", "true")).lower() in ("true", "1", "yes")
    auditor_ref = (params.get("auditor_ref") or "").strip()

    latest_cft_qs = CftMessage.objects.filter(ncr_item=OuterRef("pk")).order_by("-created_at", "-id")
    cft_count_sq = (
        CftMessage.objects.filter(ncr_item=OuterRef("pk"))
        .values("ncr_item")
        .annotate(c=Count("id"))
        .values("c")[:1]
    )
    base_qs = (
        NcmItem.objects.select_related(
            "inspection",
            "final_disposition",
            "quality_sign_off",
            "exit_record",
        )
        .annotate(
            cft_count=Coalesce(Subquery(cft_count_sq), 0),
            latest_cft_author=Subquery(latest_cft_qs.values("author_name")[:1]),
            latest_cft_message=Subquery(latest_cft_qs.values("message")[:1]),
        )
    )
    qs = filter_ncr_queryset_for_reports(base_qs, ctx=ctx, params=params).order_by(
        "-quarantine_timestamp", "-id"
    )

    thresh_qs = CategoryAgeingThreshold.objects.filter(active=True)
    if not ctx.is_superadmin and ctx.plant_id:
        thresh_qs = thresh_qs.filter(plant_id=ctx.plant_id)
    thresholds = {(t.plant_id, t.category_id): t for t in thresh_qs}

    # Build column definitions dynamically (key, header, extractor)
    columns = [
        ("ncr_number", "NCR ID", lambda i, _h, _w, _c, _s: i.ncr_number),
        ("serial_number", "Serial Number", lambda i, _h, _w, _c, _s: i.serial_number),
        ("part_number", "Material Code", lambda i, _h, _w, _c, _s: i.part_number),
        ("part_name", "Material Description", lambda i, _h, _w, _c, _s: i.part_name),
        ("product_category", "Product Category", lambda i, _h, _w, _c, _s: i.product_category),
        ("lot_batch", "Lot / Batch", lambda i, _h, _w, _c, _s: i.lot_batch),
        ("plant_name", "Manufacturing Plant", lambda i, _h, _w, _c, _s: i.plant_name),
        ("line_name", "Minifactory Line", lambda i, _h, _w, _c, _s: i.line_name),
        ("quarantine_location", "NCM Quarantine Location", lambda i, _h, _w, _c, _s: i.quarantine_location),
        ("quarantine_timestamp", "Quarantine Inward Timestamp", lambda i, _h, _w, _c, _s: i.quarantine_timestamp.isoformat()),
        ("quarantined_by", "Quarantined By", lambda i, _h, _w, _c, _s: i.quarantined_by),
        ("defect_code", "Defect Code", lambda i, _h, _w, _c, _s: i.defect_code),
        ("defect_category", "Defect Category", lambda i, _h, _w, _c, _s: i.defect_category),
        ("severity", "Severity Level", lambda i, _h, _w, _c, _s: i.severity),
        ("defect_description", "Defect Symptom Description", lambda i, _h, _w, _c, _s: i.defect_description),
        ("status", "Workflow Status", lambda i, _h, _w, _c, _s: i.status.upper()),
        ("unit_value_usd", "Unit Value (USD)", lambda i, _h, _w, _c, _s: str(i.unit_value_usd)),
    ]

    if include_sla:
        columns.extend(
            [
                ("ageing_hours", "Quarantine Dwell (Hours)", lambda _i, h, _w, _c, _s: f"{h:.2f}"),
                ("warning_sla_hours", "Category Warning SLA (Hours)", lambda _i, _h, w, _c, _s: w),
                ("critical_sla_hours", "Category Critical SLA (Hours)", lambda _i, _h, _w, c, _s: c),
                ("sla_status", "SLA Compliance Status", lambda _i, _h, _w, _c, s: s),
                ("urgent_escalated", "Urgent Escalated", lambda i, _h, _w, _c, _s: "YES" if i.urgent_escalated else "NO"),
            ]
        )

    if include_qc:
        columns.extend(
            [
                ("qc_completed", "QC Inspection Completed", lambda i, *_: "YES" if getattr(i, "inspection", None) else "NO"),
                ("qc_inspector_name", "QC Inspector Name", lambda i, *_: i.inspection.inspector_name if getattr(i, "inspection", None) else "Pending"),
                ("qc_inspector_badge", "QC Inspector Badge", lambda i, *_: i.inspection.inspector_badge if getattr(i, "inspection", None) else "N/A"),
                ("qc_inspected_at", "QC Inspected Timestamp", lambda i, *_: i.inspection.inspected_at.isoformat() if getattr(i, "inspection", None) else "N/A"),
                ("measured_variance", "Measured Variance", lambda i, *_: i.inspection.measured_variance if getattr(i, "inspection", None) else "N/A"),
                ("containment_action", "Containment Action", lambda i, *_: i.inspection.containment_action if getattr(i, "inspection", None) else "N/A"),
                ("qc_notes", "QC Inspection Notes", lambda i, *_: i.inspection.notes if getattr(i, "inspection", None) else "N/A"),
            ]
        )

    if include_cft:
        columns.extend(
            [
                ("cft_count", "CFT Discussion Entries", lambda i, *_: getattr(i, "cft_count", 0)),
                (
                    "latest_cft",
                    "Latest CFT Entry",
                    lambda i, *_: (
                        f"{i.latest_cft_author}: {i.latest_cft_message}"
                        if getattr(i, "latest_cft_message", None)
                        else "None"
                    ),
                ),
                ("disposition_type", "Final Disposition Type", lambda i, *_: i.final_disposition.disposition_type.upper() if getattr(i, "final_disposition", None) else "PENDING"),
                ("target_destination", "Target Routing Destination", lambda i, *_: i.final_disposition.target_destination if getattr(i, "final_disposition", None) else "TBD"),
                ("routing_instructions", "Routing & Rework Instructions", lambda i, *_: i.final_disposition.routing_instructions if getattr(i, "final_disposition", None) else "N/A"),
                ("estimated_hours", "Estimated Rework Hours", lambda i, *_: str(i.final_disposition.estimated_hours) if getattr(i, "final_disposition", None) else "0"),
                ("estimated_cost", "Estimated Rework Cost (USD)", lambda i, *_: str(i.final_disposition.estimated_cost) if getattr(i, "final_disposition", None) else "0"),
                ("requires_capa_8d", "CAPA / 8D Required", lambda i, *_: ("YES" if i.final_disposition.requires_capa_8d else "NO") if getattr(i, "final_disposition", None) else "NO"),
            ]
        )

    if include_qa:
        columns.extend(
            [
                ("qa_signed", "Mandatory QA Sign-Off", lambda i, *_: "SIGNED" if (getattr(i, "quality_sign_off", None) and i.quality_sign_off.signed) else "UNSIGNED"),
                ("qa_signed_by", "QA Signer Name", lambda i, *_: i.quality_sign_off.signed_by if getattr(i, "quality_sign_off", None) else "Pending QA Lead"),
                ("qa_badge_id", "QA Signer Badge ID", lambda i, *_: i.quality_sign_off.badge_id if getattr(i, "quality_sign_off", None) else "N/A"),
                ("qa_signed_at", "QA Sign-Off Timestamp", lambda i, *_: (i.quality_sign_off.signed_at.isoformat() if i.quality_sign_off.signed_at else "N/A") if getattr(i, "quality_sign_off", None) else "N/A"),
                ("digital_certificate_hash", "Digital Certificate Hash (SHA-256)", lambda i, *_: i.quality_sign_off.digital_certificate_hash if getattr(i, "quality_sign_off", None) else "UNSIGNED"),
                ("capa_case_number", "CAPA Case Number", lambda i, *_: (i.quality_sign_off.capa_case_number or "N/A") if getattr(i, "quality_sign_off", None) else "N/A"),
                ("approval_rationale", "QA Approval Rationale", lambda i, *_: i.quality_sign_off.approval_rationale if getattr(i, "quality_sign_off", None) else "N/A"),
            ]
        )

    if include_exit:
        columns.extend(
            [
                ("exit_status", "Exit Gate Status", lambda i, *_: "CLEARED & EXITED" if (getattr(i, "exit_record", None) and i.exit_record.exited) else "HELD IN QUARANTINE"),
                ("gate_pass_id", "Exit Gate Pass ID", lambda i, *_: i.exit_record.gate_pass_id if getattr(i, "exit_record", None) else "N/A"),
                ("exited_at", "Exit Timestamp", lambda i, *_: (i.exit_record.exited_at.isoformat() if i.exit_record.exited_at else "N/A") if getattr(i, "exit_record", None) else "N/A"),
                ("exit_scanned_by", "Exit Scanned By", lambda i, *_: i.exit_record.scanned_by if getattr(i, "exit_record", None) else "N/A"),
                ("cleared_destination", "Cleared Destination Route", lambda i, *_: i.exit_record.cleared_destination if getattr(i, "exit_record", None) else "N/A"),
            ]
        )

    if auditor_ref:
        columns.append(("auditor_ref", "Audit Reference / Exported By", lambda *_args: auditor_ref))

    requested_cols_raw = (params.get("columns") or "").strip()
    if requested_cols_raw:
        requested = [c.strip() for c in requested_cols_raw.split(",") if c.strip()]
        col_map = {c[0]: c for c in columns}
        selected_columns = [col_map[k] for k in requested if k in col_map]
        if not selected_columns:
            raise ValidationError({"columns": "No valid columns selected."})
    else:
        selected_columns = columns

    row_buf = io.StringIO()
    writer = csv.writer(row_buf, quoting=csv.QUOTE_ALL, lineterminator="\r\n")

    # UTF-8 BOM + Header
    writer.writerow([col[1] for col in selected_columns])
    yield ("\ufeff" + row_buf.getvalue()).encode("utf-8")
    row_buf.seek(0)
    row_buf.truncate(0)

    now = timezone.now()
    for item in qs.iterator(chunk_size=500):
        end_time = now
        if item.status == NcmStatus.CLEARED_AND_ISSUED:
            exit_rec = getattr(item, "exit_record", None)
            if exit_rec and exit_rec.exited_at:
                end_time = exit_rec.exited_at
        hours = max(0.0, (end_time - item.quarantine_timestamp).total_seconds() / 3600.0)
        thresh = thresholds.get((item.plant_id, item.product_category))
        warn_limit = thresh.warning_hours if thresh else 12
        crit_limit = thresh.critical_hours if thresh else 24

        if item.status == NcmStatus.CLEARED_AND_ISSUED:
            sla_status = "CLOSED / CLEARED"
        elif hours >= crit_limit:
            sla_status = "CRITICAL SLA BREACH"
        elif hours >= warn_limit:
            sla_status = "SLA WARNING"
        else:
            sla_status = "COMPLIANT"

        writer.writerow(
            [_csv_sanitize(fn(item, hours, warn_limit, crit_limit, sla_status)) for _, _, fn in selected_columns]
        )
        yield row_buf.getvalue().encode("utf-8")
        row_buf.seek(0)
        row_buf.truncate(0)


def get_ageing_buckets_analytics(*, ctx: NcmContext, params: dict) -> dict:
    qs = filter_ncr_queryset_for_reports(NcmItem.objects.all(), ctx=ctx, params=params).exclude(
        status=NcmStatus.CLEARED_AND_ISSUED
    )
    now = timezone.now()
    buckets = {
        "fresh_lt_4h": {"label": "< 4h (Fresh)", "count": 0, "value_usd": Decimal("0.00")},
        "review_4_24h": {"label": "4h - 24h (In Review)", "count": 0, "value_usd": Decimal("0.00")},
        "warning_24_48h": {"label": "24h - 48h (Warning)", "count": 0, "value_usd": Decimal("0.00")},
        "stagnant_gt_48h": {"label": "> 48h (Stagnant)", "count": 0, "value_usd": Decimal("0.00")},
    }
    for item in qs.only("id", "quarantine_timestamp", "unit_value_usd"):
        h = max(0.0, (now - item.quarantine_timestamp).total_seconds() / 3600.0)
        key = (
            "fresh_lt_4h"
            if h < 4
            else "review_4_24h"
            if h <= 24
            else "warning_24_48h"
            if h <= 48
            else "stagnant_gt_48h"
        )
        buckets[key]["count"] += 1
        buckets[key]["value_usd"] += item.unit_value_usd or Decimal("0.00")

    return {
        "buckets": [
            {
                "key": k,
                "label": v["label"],
                "count": v["count"],
                "value_usd": str(v["value_usd"].quantize(Decimal("0.01"))),
            }
            for k, v in buckets.items()
        ]
    }


def get_dwell_by_category_analytics(*, ctx: NcmContext, params: dict) -> dict:
    qs = filter_ncr_queryset_for_reports(
        NcmItem.objects.select_related("exit_record"), ctx=ctx, params=params
    )
    thresh_qs = CategoryAgeingThreshold.objects.filter(active=True)
    if not ctx.is_superadmin and ctx.plant_id:
        thresh_qs = thresh_qs.filter(plant_id=ctx.plant_id)
    thresholds = {(t.plant_id, t.category_id): t for t in thresh_qs}

    now = timezone.now()
    grouped: dict[str, dict] = {}
    for item in qs.only(
        "id",
        "plant_id",
        "product_category",
        "status",
        "quarantine_timestamp",
        "exit_record__exited_at",
    ):
        cat = item.product_category
        entry = grouped.setdefault(
            cat,
            {
                "product_category": cat,
                "total_count": 0,
                "open_count": 0,
                "hours_list": [],
                "sla_breached_count": 0,
            },
        )
        end_time = now
        if item.status == NcmStatus.CLEARED_AND_ISSUED:
            exit_rec = getattr(item, "exit_record", None)
            if exit_rec and exit_rec.exited_at:
                end_time = exit_rec.exited_at
        else:
            entry["open_count"] += 1
        h = max(0.0, (end_time - item.quarantine_timestamp).total_seconds() / 3600.0)
        entry["total_count"] += 1
        entry["hours_list"].append(h)

        thresh = thresholds.get((item.plant_id, cat))
        if (
            thresh is not None
            and item.status != NcmStatus.CLEARED_AND_ISSUED
            and h >= thresh.warning_hours
        ):
            entry["sla_breached_count"] += 1

    rows = []
    for cat, entry in sorted(grouped.items()):
        hrs = entry["hours_list"]
        rows.append(
            {
                "product_category": cat,
                "total_count": entry["total_count"],
                "open_count": entry["open_count"],
                "avg_dwell_hours": round(sum(hrs) / len(hrs), 2) if hrs else 0.0,
                "min_dwell_hours": round(min(hrs), 2) if hrs else 0.0,
                "max_dwell_hours": round(max(hrs), 2) if hrs else 0.0,
                "sla_breached_count": entry["sla_breached_count"],
            }
        )
    return {"categories": rows}


def get_defect_pareto_analytics(*, ctx: NcmContext, params: dict) -> dict:
    qs = filter_ncr_queryset_for_reports(NcmItem.objects.all(), ctx=ctx, params=params)
    agg = list(
        qs.values("defect_category")
        .annotate(count=Count("id"), total_value_usd=Sum("unit_value_usd"))
        .order_by("-count", "defect_category")
    )
    total = sum(r["count"] for r in agg)
    cumulative = 0
    pareto = []
    for row in agg:
        cumulative += row["count"]
        pct = round((row["count"] / total) * 100.0, 2) if total else 0.0
        cum_pct = round((cumulative / total) * 100.0, 2) if total else 0.0
        val = row["total_value_usd"] or Decimal("0.00")
        pareto.append(
            {
                "defect_category": row["defect_category"],
                "count": row["count"],
                "percentage": pct,
                "cumulative_percentage": cum_pct,
                "total_value_usd": str(val.quantize(Decimal("0.01"))),
            }
        )
    return {"total_count": total, "pareto": pareto}


def get_cost_by_line_analytics(*, ctx: NcmContext, params: dict) -> dict:
    qs = filter_ncr_queryset_for_reports(
        NcmItem.objects.select_related("final_disposition"),
        ctx=ctx,
        params=params,
    )
    lines: dict[str, dict] = {}
    for item in qs.only(
        "id",
        "line_id",
        "line_name",
        "unit_value_usd",
        "final_disposition__disposition_type",
        "final_disposition__estimated_cost",
    ):
        entry = lines.setdefault(
            item.line_id,
            {
                "line_id": item.line_id,
                "line_name": item.line_name or item.line_id,
                "total_items": 0,
                "scrap_count": 0,
                "rework_count": 0,
                "scrap_cost_usd": Decimal("0.00"),
                "rework_cost_usd": Decimal("0.00"),
                "quarantined_unit_value_usd": Decimal("0.00"),
            },
        )
        entry["total_items"] += 1
        entry["quarantined_unit_value_usd"] += item.unit_value_usd or Decimal("0.00")

        disp = getattr(item, "final_disposition", None)
        if disp is not None:
            est_cost = disp.estimated_cost or Decimal("0.00")
            if disp.disposition_type == DispositionType.SCRAP:
                entry["scrap_count"] += 1
                entry["scrap_cost_usd"] += est_cost if est_cost > 0 else (item.unit_value_usd or Decimal("0.00"))
            elif disp.disposition_type == DispositionType.REWORK:
                entry["rework_count"] += 1
                entry["rework_cost_usd"] += est_cost

    result = []
    for entry in sorted(lines.values(), key=lambda x: -(x["scrap_cost_usd"] + x["rework_cost_usd"])):
        total_cost = entry["scrap_cost_usd"] + entry["rework_cost_usd"]
        result.append(
            {
                "line_id": entry["line_id"],
                "line_name": entry["line_name"],
                "total_items": entry["total_items"],
                "scrap_count": entry["scrap_count"],
                "rework_count": entry["rework_count"],
                "scrap_cost_usd": str(entry["scrap_cost_usd"].quantize(Decimal("0.01"))),
                "rework_cost_usd": str(entry["rework_cost_usd"].quantize(Decimal("0.01"))),
                "total_scrap_rework_cost_usd": str(total_cost.quantize(Decimal("0.01"))),
                "quarantined_unit_value_usd": str(
                    entry["quarantined_unit_value_usd"].quantize(Decimal("0.01"))
                ),
            }
        )
    return {"lines": result}


def get_repeat_defect_lines_analytics(*, ctx: NcmContext, params: dict) -> dict:
    try:
        min_count = max(1, int(params.get("min_count", 2)))
    except ValueError:
        min_count = 2

    qs = filter_ncr_queryset_for_reports(NcmItem.objects.all(), ctx=ctx, params=params)
    rows = list(
        qs.values("line_id", "line_name", "defect_category")
        .annotate(count=Count("id"), total_value_usd=Sum("unit_value_usd"))
        .filter(count__gte=min_count)
        .order_by("-count", "line_id")
    )
    return {
        "min_count": min_count,
        "repeat_defects": [
            {
                "line_id": r["line_id"],
                "line_name": r["line_name"] or r["line_id"],
                "defect_category": r["defect_category"],
                "count": r["count"],
                "total_value_usd": str(
                    (r["total_value_usd"] or Decimal("0.00")).quantize(Decimal("0.01"))
                ),
            }
            for r in rows
        ],
    }


def get_analytics_summary(*, ctx: NcmContext, params: dict) -> dict:
    return {
        **get_ageing_buckets_analytics(ctx=ctx, params=params),
        **get_dwell_by_category_analytics(ctx=ctx, params=params),
        **get_defect_pareto_analytics(ctx=ctx, params=params),
        **get_cost_by_line_analytics(ctx=ctx, params=params),
        **get_repeat_defect_lines_analytics(ctx=ctx, params=params),
    }
