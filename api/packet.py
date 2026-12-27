from __future__ import annotations

import io
from datetime import datetime, timezone
from typing import Any

import qrcode
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from api.scoring import DEFAULT_WEIGHTS

ITEM_LABELS: dict[str, str] = {
    "claimant": "Claimant Identity (Synthetic)",
    "parcel": "Parcel Boundary Geometry",
    "tenure": "Tenure / Lease Record",
    "pre_crop": "Pre-Flood Crop Signal (Sentinel-2 NDVI)",
    "post_damage": "Post-Flood Signal (Sentinel-1 SAR / NDVI)",
    "officer_attest": "Field Officer Attestation",
    "neighbour_attest": "Neighbour Witness Attestation(s)",
}


def _wrap_lines(text: str, max_chars: int = 92) -> list[str]:
    words = text.split()
    if not words:
        return []
    lines: list[str] = []
    cur = words[0]
    for w in words[1:]:
        if len(cur) + 1 + len(w) <= max_chars:
            cur += " " + w
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def generate_claim_packet_pdf(
    claim_bundle: dict[str, Any], verify_url: str, ledger_head: str
) -> bytes:
    """Render a 1-page A4 institutional white GovTech Draft Claim Packet PDF with embedded QR."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4
    margin_x = 38

    claim = claim_bundle.get("claim") or {}
    event = claim_bundle.get("event") or {}
    claimant = claim_bundle.get("claimant") or {}
    parcel = claim_bundle.get("parcel") or {}
    evidence_rows = claim_bundle.get("evidence") or []
    attestations = claim_bundle.get("attestations") or []
    score_detail = claim_bundle.get("score_detail") or {}

    claim_code = str(claim.get("claim_code") or "CLM-000")
    version = int(claim_bundle.get("packet_version") or len(claim_bundle.get("packets") or []) + 1)
    completeness = int(claim.get("completeness") or score_detail.get("completeness") or 0)
    band = str(claim.get("band") or score_detail.get("band") or "NEEDS FIELD HELP")
    evidence_state: dict[str, str] = dict(claim.get("evidence_state") or {})
    flags: list[dict[str, Any]] = list(claim.get("flags") or [])

    sat_payload: dict[str, Any] = {}
    for ev in evidence_rows:
        if ev.get("kind") == "satellite_bundle" and isinstance(ev.get("value"), dict):
            sat_payload = ev["value"]
            break

    ndvi_info = sat_payload.get("ndvi") or {}
    sar_info = sat_payload.get("sar") or {}
    sat_summary = sat_payload.get("summary") or {}

    # Top 3pt spectral accent bar (Emerald -> Cyan -> Amber)
    c.setFillColor(colors.HexColor("#059669"))
    c.rect(0, height - 4, width / 3.0, 4, stroke=0, fill=1)
    c.setFillColor(colors.HexColor("#0284C7"))
    c.rect(width / 3.0, height - 4, width / 3.0, 4, stroke=0, fill=1)
    c.setFillColor(colors.HexColor("#F59E0B"))
    c.rect(2 * width / 3.0, height - 4, width / 3.0, 4, stroke=0, fill=1)

    # Top Header
    y = height - 30
    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica-Bold", 14)
    c.drawString(margin_x, y, "BIFROST — DRAFT CLAIM PACKET (FH-3)")
    c.setFont("Courier", 8.5)
    c.setFillColor(colors.HexColor("#475569"))
    c.drawRightString(width - margin_x, y + 2, f"{claim_code} • v{version}")

    y -= 8
    c.setStrokeColor(colors.HexColor("#0F172A"))
    c.setLineWidth(1.0)
    c.line(margin_x, y, width - margin_x, y)

    # Red-bordered Disclaimer Box
    y -= 28
    c.setStrokeColor(colors.HexColor("#DC2626"))
    c.setFillColor(colors.HexColor("#FEF2F2"))
    c.setLineWidth(1.2)
    c.rect(margin_x, y, width - 2 * margin_x, 22, stroke=1, fill=1)
    c.setFillColor(colors.HexColor("#DC2626"))
    c.setFont("Helvetica-Bold", 7.8)
    c.drawCentredString(
        width / 2.0,
        y + 8,
        "DRAFT ONLY — NOT A LEGAL PROOF OF OWNERSHIP, ELIGIBILITY, OR PAYOUT DECISION. AUTHORISED OFFICER DECIDES.",
    )

    # Metadata Grid
    y -= 66
    c.setStrokeColor(colors.HexColor("#CBD5E1"))
    c.setFillColor(colors.HexColor("#F8FAFC"))
    c.setLineWidth(0.8)
    c.rect(margin_x, y, width - 2 * margin_x, 58, stroke=1, fill=1)

    area_ha = parcel.get("area_ha")
    area_str = f"{float(area_ha):.2f} ha" if area_ha is not None else "Unmapped"
    event_title = str(event.get("title") or "Disaster Event")
    event_dates = f"{event.get('start_date', '')} to {event.get('end_date', '')}".strip()
    claimant_name = str(claimant.get("name_synthetic") or "Synthetic Claimant")
    tenure = str(claimant.get("tenure_type") or "unknown").title()

    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(margin_x + 8, y + 43, f"Claim Code: {claim_code} (v{version})")
    c.drawString(margin_x + 260, y + 43, f"Completeness: {completeness}%  |  {band}")

    c.setFont("Helvetica", 8.5)
    c.drawString(margin_x + 8, y + 27, f"Event: {event_title} ({event_dates})")
    c.drawString(
        margin_x + 8,
        y + 11,
        f"Claimant: {claimant_name}   |   Tenure: {tenure}   |   Parcel Area: {area_str}",
    )

    def draw_section_heading(title: str, y_pos: float, color_hex: str = "#0F172A") -> float:
        c.setFillColor(colors.HexColor(color_hex))
        c.setFont("Helvetica-Bold", 10)
        c.drawString(margin_x, y_pos, title)
        c.setStrokeColor(colors.HexColor("#E2E8F0"))
        c.setLineWidth(0.6)
        c.line(margin_x, y_pos - 3, width - margin_x, y_pos - 3)
        return y_pos - 15

    # 1. Evidence Present
    y -= 20
    y = draw_section_heading("1. Evidence Present", y, "#059669")
    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica", 8.5)

    present_or_partial = [
        k for k in DEFAULT_WEIGHTS if evidence_state.get(k) in ("present", "partial")
    ]
    if not present_or_partial:
        c.drawString(margin_x + 8, y, "- No present or partial evidence items recorded yet.")
        y -= 12
    else:
        for k in present_or_partial:
            st = evidence_state.get(k, "missing").upper()
            c.drawString(margin_x + 8, y, f"- {ITEM_LABELS.get(k, k)} [{st}]")
            y -= 11

    clear_cnt = ndvi_info.get("clear_scene_count")
    pre_ndvi = sat_summary.get("pre_flood_ndvi_median")
    post_ndvi = sat_summary.get("post_flood_ndvi_median")
    if clear_cnt is not None or pre_ndvi is not None:
        c.drawString(
            margin_x + 8,
            y,
            f"- Sentinel-2 NDVI: {clear_cnt or 0} clear scenes | Pre-flood median: {pre_ndvi} | Post-flood median: {post_ndvi}",
        )
        y -= 11

    sar_label = sar_info.get("label") or sat_summary.get("sar_label")
    if sar_label:
        for ln in _wrap_lines(f"- Sentinel-1 SAR: {sar_label}", 94):
            c.drawString(margin_x + 8, y, ln)
            y -= 11

    c.drawString(
        margin_x + 8,
        y,
        f"- Witness Attestations Recorded: {len(attestations)}",
    )
    y -= 16

    # 2. Missing Records / Gaps
    y = draw_section_heading("2. Missing Records / Gaps", y, "#DC2626")
    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica", 8.5)

    missing_or_partial = [
        k for k in DEFAULT_WEIGHTS if evidence_state.get(k, "missing") in ("missing", "partial")
    ]
    if not missing_or_partial:
        c.drawString(margin_x + 8, y, "- None; all active evidence categories are present.")
        y -= 12
    else:
        for k in missing_or_partial:
            st = evidence_state.get(k, "missing").upper()
            c.drawString(margin_x + 8, y, f"- {ITEM_LABELS.get(k, k)} ({st})")
            y -= 11
    y -= 6

    # 3. Uncertainties & Limitations
    y = draw_section_heading("3. Uncertainties & Limitations", y, "#D97706")
    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica", 8.5)

    caveats: list[str] = [f.get("message", f.get("code", "")) for f in flags if f.get("message") or f.get("code")]
    for u in ndvi_info.get("uncertainties") or []:
        if u not in caveats:
            caveats.append(u)
    for u in sar_info.get("uncertainties") or []:
        if u not in caveats:
            caveats.append(u)
    if not caveats:
        caveats.append("Volunteer/synthetic boundaries are not official revenue surveys.")

    for cav in caveats[:5]:
        for ln in _wrap_lines(f"- {cav}", 94):
            if y < 180:
                break
            c.drawString(margin_x + 8, y, ln)
            y -= 11
    y -= 6

    # 4. Authorised Officer Decision Sign-Off
    signoff_y = max(y, 175)
    signoff_y = draw_section_heading("4. Authorised Officer Decision Sign-Off", signoff_y, "#0F172A")
    box_h = 68
    c.setStrokeColor(colors.HexColor("#94A3B8"))
    c.setFillColor(colors.white)
    c.rect(margin_x, signoff_y - box_h + 6, width - 2 * margin_x, box_h, stroke=1, fill=1)

    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica", 8.5)
    outcome = claim.get("decision_outcome")
    reason = claim.get("decision_reason")
    decided_at = claim.get("decided_at")

    if outcome:
        c.setFont("Helvetica-Bold", 8.5)
        c.drawString(margin_x + 8, signoff_y - 10, f"Recorded Outcome: {outcome}")
        c.setFont("Helvetica", 8.5)
        reason_lines = _wrap_lines(f"Written Reason: {reason or ''}", 90)[:2]
        ry = signoff_y - 24
        for rl in reason_lines:
            c.drawString(margin_x + 8, ry, rl)
            ry -= 11
        c.drawString(margin_x + 8, signoff_y - 52, f"Decided At: {decided_at or ''}   |   Officer Signature: ____________________")
    else:
        c.drawString(
            margin_x + 8,
            signoff_y - 12,
            "Outcome:  [ ] Approve for Further Action   [ ] Request Field Visit   [ ] Hold for Clarification",
        )
        c.drawString(margin_x + 8, signoff_y - 30, "Written Reason: ________________________________________________________________________")
        c.drawString(margin_x + 8, signoff_y - 50, "Officer Signature: __________________________________     Date: ______________________")

    # Footer with Embedded QR Code + Verify URL + Ledger Head Hash
    footer_y = 32
    c.setStrokeColor(colors.HexColor("#E2E8F0"))
    c.setLineWidth(0.8)
    c.line(margin_x, footer_y + 78, width - margin_x, footer_y + 78)

    qr_img = qrcode.make(verify_url).convert("RGB")
    qr_buf = io.BytesIO()
    qr_img.save(qr_buf, format="PNG")
    qr_buf.seek(0)
    c.drawImage(ImageReader(qr_buf), margin_x, footer_y, width=68, height=68)

    generated_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(margin_x + 80, footer_y + 56, "Public Integrity Verification (Zero PII):")
    c.setFont("Courier", 7.8)
    c.setFillColor(colors.HexColor("#0284C7"))
    c.drawString(margin_x + 80, footer_y + 42, f"Verify URL:  {verify_url}")
    c.setFillColor(colors.HexColor("#475569"))
    c.drawString(margin_x + 80, footer_y + 28, f"Ledger Head: {ledger_head}")
    c.drawString(margin_x + 80, footer_y + 14, f"Generated UTC: {generated_utc}")

    c.showPage()
    c.save()
    return buf.getvalue()
