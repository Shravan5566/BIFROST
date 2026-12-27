from __future__ import annotations

import hashlib
import json
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from api.config import FRONTEND_URL
from api.db import (
    download_packet_pdf,
    get_latest_ledger_hash,
    get_supabase,
    save_parcel_and_check_overlap,
    upload_packet_pdf,
)
from api.ledger import append_ledger_event, canonical, verify_rows
from api.packet import generate_claim_packet_pdf
from api.satellite import analyse_parcel
from api.scoring import DEFAULT_WEIGHTS, score

app = FastAPI(
    title="BIFROST FH-3 Backend API",
    description="Geospatial evidence reconstruction & SHA-256 tamper-evident ledger API (Decision Support Only).",
    version="1.0.0",
)

_frontend_origins = [
    u.strip().rstrip("/")
    for u in FRONTEND_URL.split(",")
    if u.strip()
]
_primary_frontend_url = (
    _frontend_origins[0] if _frontend_origins else "http://localhost:5173"
)

_allowed_origins = list(
    dict.fromkeys(
        [
            *_frontend_origins,
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _sha256_text(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _parse_dt(value: str | None) -> datetime:
    if not value:
        return datetime.now(timezone.utc)
    cleaned = value.replace("Z", "+00:00")
    dt = datetime.fromisoformat(cleaned)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def _get_claim_or_404(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    res = sb.table("claims").select("*").eq("id", claim_id).execute()
    rows = res.data or []
    if not rows:
        res = sb.table("claims").select("*").eq("claim_code", claim_id).execute()
        rows = res.data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f"Claim '{claim_id}' not found.")
    return rows[0]


def _detect_attestation_contradiction(attestations: list[dict[str, Any]]) -> bool:
    if not attestations:
        return False
    if any(a.get("agrees") is False for a in attestations):
        return True
    crops = {
        str(a.get("crop_before", "")).strip().lower()
        for a in attestations
        if str(a.get("crop_before", "")).strip()
    }
    if len(crops) > 1:
        return True
    obs_texts = [str(a.get("observation", "")).lower() for a in attestations]
    has_dry = any("no flood" in t or "no water" in t or "dry" in t for t in obs_texts)
    has_wet = any("flood" in t or "water" in t or "submerged" in t for t in obs_texts)
    return has_dry and has_wet


def _recompute_and_update_claim(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    claimant_row = None
    if claim.get("claimant_id"):
        c_res = sb.table("claimants").select("*").eq("id", claim["claimant_id"]).execute()
        claimant_row = (c_res.data or [None])[0]

    parcel_row = None
    if claim.get("parcel_id"):
        p_res = sb.table("parcels").select("*").eq("id", claim["parcel_id"]).execute()
        parcel_row = (p_res.data or [None])[0]

    ev_res = (
        sb.table("evidence")
        .select("*")
        .eq("claim_id", cid)
        .order("captured_at", desc=True)
        .execute()
    )
    evidence_rows = ev_res.data or []
    sat_ev = next(
        (e["value"] for e in evidence_rows if e.get("kind") == "satellite_bundle" and isinstance(e.get("value"), dict)),
        None,
    )

    att_res = (
        sb.table("attestations")
        .select("*")
        .eq("claim_id", cid)
        .order("created_at", desc=False)
        .execute()
    )
    attestations = att_res.data or []

    existing_state: dict[str, str] = dict(claim.get("evidence_state") or {})
    evidence_state: dict[str, str] = {
        "claimant": "present" if claimant_row else "missing",
        "parcel": "present" if parcel_row else "missing",
        "tenure": existing_state.get(
            "tenure",
            "present" if (claimant_row and claimant_row.get("tenure_type") == "owner") else "missing",
        ),
        "pre_crop": existing_state.get("pre_crop", "missing"),
        "post_damage": existing_state.get("post_damage", "missing"),
        "officer_attest": "missing",
        "neighbour_attest": "missing",
    }

    if sat_ev and isinstance(sat_ev.get("recommended_items"), dict):
        rec = sat_ev["recommended_items"]
        if "pre_crop" in rec:
            evidence_state["pre_crop"] = rec["pre_crop"]
        if "post_damage" in rec:
            evidence_state["post_damage"] = rec["post_damage"]

    officer_count = sum(1 for a in attestations if a.get("role") == "official")
    neighbour_count = sum(1 for a in attestations if a.get("role") == "neighbour")
    evidence_state["officer_attest"] = "present" if officer_count >= 1 else "missing"
    if neighbour_count >= 2:
        evidence_state["neighbour_attest"] = "present"
    elif neighbour_count == 1:
        evidence_state["neighbour_attest"] = "partial"
    else:
        evidence_state["neighbour_attest"] = "missing"

    # Merge flags cleanly by code
    flag_map: dict[str, dict[str, Any]] = {}
    for f in claim.get("flags") or []:
        if isinstance(f, dict) and f.get("code") in ("overlapping_parcel",):
            flag_map[f["code"]] = f

    if parcel_row and parcel_row.get("area_ha") is not None and float(parcel_row["area_ha"]) < 0.2:
        flag_map["small_parcel"] = {
            "code": "small_parcel",
            "message": "Parcel is under 0.2 ha (~20 pixels at 10m); satellite signal has low reliability.",
            "blocking": False,
        }

    if sat_ev:
        for f in sat_ev.get("flags") or []:
            if isinstance(f, dict) and f.get("code"):
                flag_map[f["code"]] = f

    if _detect_attestation_contradiction(attestations):
        flag_map["contradicting_attestations"] = {
            "code": "contradicting_attestations",
            "message": "Witness statements contain a contradiction; flagged for officer clarification without auto-penalizing.",
            "blocking": True,
        }

    flags = list(flag_map.values())
    scored = score(
        evidence_state,
        flags=flags,
        custom_weights=claim.get("custom_weights"),
    )

    sb.table("claims").update(
        {
            "completeness": scored["completeness"],
            "band": scored["band"],
            "evidence_state": evidence_state,
            "flags": flags,
        }
    ).eq("id", cid).execute()

    return scored


def _build_claim_bundle(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    event = None
    if claim.get("event_id"):
        ev_r = sb.table("events").select("*").eq("id", claim["event_id"]).execute()
        event = (ev_r.data or [None])[0]

    claimant = None
    if claim.get("claimant_id"):
        cl_r = sb.table("claimants").select("*").eq("id", claim["claimant_id"]).execute()
        claimant = (cl_r.data or [None])[0]

    parcel = None
    if claim.get("parcel_id"):
        p_r = sb.table("parcels").select("id,geojson,source,area_ha,created_at").eq("id", claim["parcel_id"]).execute()
        parcel = (p_r.data or [None])[0]

    evidence = (
        sb.table("evidence")
        .select("*")
        .eq("claim_id", cid)
        .order("captured_at", desc=True)
        .execute()
        .data
        or []
    )
    attestations = (
        sb.table("attestations")
        .select("*")
        .eq("claim_id", cid)
        .order("created_at", desc=False)
        .execute()
        .data
        or []
    )
    packets = (
        sb.table("packets")
        .select("*")
        .eq("claim_id", cid)
        .order("version", desc=True)
        .execute()
        .data
        or []
    )
    ledger_rows = (
        sb.table("ledger")
        .select("*")
        .eq("claim_id", cid)
        .order("seq", desc=False)
        .execute()
        .data
        or []
    )

    overlap_ids: list[str] = []
    for f in claim.get("flags") or []:
        if isinstance(f, dict) and f.get("code") == "overlapping_parcel":
            overlap_ids = list(f.get("overlapping_parcel_ids") or [])
            break

    overlapping_parcels: list[dict[str, Any]] = []
    if overlap_ids:
        op_r = sb.table("parcels").select("id,geojson,source,area_ha").in_("id", overlap_ids).execute()
        overlapping_parcels = op_r.data or []

    score_detail = score(
        claim.get("evidence_state") or {},
        flags=claim.get("flags") or [],
        custom_weights=claim.get("custom_weights"),
    )

    return {
        "claim": claim,
        "event": event,
        "claimant": claimant,
        "parcel": parcel,
        "evidence": evidence,
        "attestations": attestations,
        "score_detail": score_detail,
        "packets": packets,
        "ledger_rows": ledger_rows,
        "overlapping_parcels": overlapping_parcels,
    }


# ---------------------------------------------------------------------------
# Pydantic Request Models
# ---------------------------------------------------------------------------


class CreateEventRequest(BaseModel):
    title: str = Field(..., min_length=2)
    event_type: Literal["flood", "fire"]
    start_date: str
    end_date: str
    district: str = Field(..., min_length=2)
    area_geojson: dict[str, Any] | None = None


class CreateClaimRequest(BaseModel):
    event_id: str
    name_synthetic: str = Field(..., min_length=2)
    phone_masked: str = "Assisted (No Phone)"
    tenure_type: Literal["owner", "tenant", "sharecropper"]
    assisted_entry: bool = False
    consent_recorded: bool
    tenure_doc_present: bool | None = None


class SaveParcelRequest(BaseModel):
    geojson: dict[str, Any]
    source: Literal["drawn", "gps_walk", "synthetic"] = "drawn"


class UpdateWeightsRequest(BaseModel):
    custom_weights: dict[str, int]


class SubmitAttestRequest(BaseModel):
    code: str = Field(..., min_length=6, max_length=6)
    attester_name: str = Field(..., min_length=2)
    phone: str = Field(..., min_length=4)
    relationship: str = Field(..., min_length=2)
    crop_before: str = Field(..., min_length=1)
    observation: str = Field(..., min_length=2)
    is_relative: bool
    agrees: bool = True
    assisted_entry: bool = False


class OfficerDecisionRequest(BaseModel):
    decision_outcome: str = Field(..., min_length=2)
    decision_reason: str = Field(..., min_length=5)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "BIFROST FH-3 Geospatial Claim Reconstruction API",
        "status": "ok",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}


@app.get("/events")
def list_events() -> list[dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("events").select("*").order("created_at", desc=True).execute()
    return res.data or []


@app.post("/events")
def create_event(body: CreateEventRequest) -> dict[str, Any]:
    sb = get_supabase()
    res = (
        sb.table("events")
        .insert(
            {
                "title": body.title,
                "event_type": body.event_type,
                "start_date": body.start_date,
                "end_date": body.end_date,
                "district": body.district,
                "area_geojson": body.area_geojson,
            }
        )
        .execute()
    )
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=500, detail="Failed to create event.")
    return rows[0]


@app.get("/claims")
def list_claims() -> list[dict[str, Any]]:
    sb = get_supabase()
    claims = sb.table("claims").select("*").order("created_at", desc=True).execute().data or []
    events_map = {e["id"]: e for e in (sb.table("events").select("*").execute().data or [])}
    claimants_map = {c["id"]: c for c in (sb.table("claimants").select("*").execute().data or [])}
    parcels_map = {
        p["id"]: p
        for p in (sb.table("parcels").select("id,geojson,source,area_ha,created_at").execute().data or [])
    }
    attestations = sb.table("attestations").select("id,claim_id").execute().data or []
    packets = (
        sb.table("packets").select("id,claim_id,version").order("version", desc=True).execute().data or []
    )

    att_counts: dict[str, int] = {}
    for a in attestations:
        att_counts[a["claim_id"]] = att_counts.get(a["claim_id"], 0) + 1

    pkt_counts: dict[str, int] = {}
    latest_pkt: dict[str, str] = {}
    for p in packets:
        cid = p["claim_id"]
        pkt_counts[cid] = pkt_counts.get(cid, 0) + 1
        if cid not in latest_pkt:
            latest_pkt[cid] = p["id"]

    now = datetime.now(timezone.utc)
    out: list[dict[str, Any]] = []
    for cl in claims:
        cid = cl["id"]
        created_dt = _parse_dt(cl.get("created_at"))
        waiting_days = max(0, (now - created_dt).days)
        out.append(
            {
                **cl,
                "claimant": claimants_map.get(cl.get("claimant_id")),
                "parcel": parcels_map.get(cl.get("parcel_id")),
                "event": events_map.get(cl.get("event_id")),
                "attestation_count": att_counts.get(cid, 0),
                "packet_count": pkt_counts.get(cid, 0),
                "latest_packet_id": latest_pkt.get(cid),
                "waiting_days": waiting_days,
            }
        )
    return out


@app.post("/claims", status_code=201)
def create_claim(body: CreateClaimRequest) -> dict[str, Any]:
    if body.consent_recorded is not True:
        raise HTTPException(
            status_code=400,
            detail="Explicit claimant consent (consent_recorded=true) is mandatory.",
        )

    sb = get_supabase()
    existing = sb.table("claims").select("claim_code").execute().data or []
    max_num = 44
    for row in existing:
        m = re.match(r"^CLM-(\d+)$", str(row.get("claim_code", "")))
        if m:
            max_num = max(max_num, int(m.group(1)))
    claim_code = f"CLM-{max_num + 1:03d}"

    cl_res = (
        sb.table("claimants")
        .insert(
            {
                "name_synthetic": body.name_synthetic,
                "phone_masked": body.phone_masked,
                "tenure_type": body.tenure_type,
                "assisted_entry": body.assisted_entry,
                "consent_recorded": True,
            }
        )
        .execute()
    )
    claimant_row = (cl_res.data or [None])[0]
    if not claimant_row:
        raise HTTPException(status_code=500, detail="Failed to create claimant.")

    tenure_state = (
        "present"
        if (body.tenure_doc_present if body.tenure_doc_present is not None else body.tenure_type == "owner")
        else "missing"
    )
    initial_state = {
        "claimant": "present",
        "parcel": "missing",
        "tenure": tenure_state,
        "pre_crop": "missing",
        "post_damage": "missing",
        "officer_attest": "missing",
        "neighbour_attest": "missing",
    }

    c_res = (
        sb.table("claims")
        .insert(
            {
                "claim_code": claim_code,
                "event_id": body.event_id,
                "claimant_id": claimant_row["id"],
                "status": "DRAFT",
                "evidence_state": initial_state,
            }
        )
        .execute()
    )
    claim_row = (c_res.data or [None])[0]
    if not claim_row:
        raise HTTPException(status_code=500, detail="Failed to create claim.")

    append_ledger_event(
        claim_row["id"],
        {
            "event_type": "CLAIM_CREATED",
            "claim_code": claim_code,
            "tenure_type": body.tenure_type,
            "assisted_entry": body.assisted_entry,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    _recompute_and_update_claim(claim_row["id"])
    return _build_claim_bundle(claim_row["id"])


@app.get("/claims/{claim_id}")
def get_claim(claim_id: str) -> dict[str, Any]:
    return _build_claim_bundle(claim_id)


@app.put("/claims/{claim_id}/parcel")
def put_claim_parcel(claim_id: str, body: SaveParcelRequest) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    parcel_res = save_parcel_and_check_overlap(body.geojson, body.source)
    overlaps: list[str] = parcel_res["overlapping_parcel_ids"]
    area_ha: float = parcel_res["area_ha"]

    flags: list[dict[str, Any]] = [
        f
        for f in (claim.get("flags") or [])
        if isinstance(f, dict) and f.get("code") not in ("overlapping_parcel", "small_parcel")
    ]
    if overlaps:
        flags.append(
            {
                "code": "overlapping_parcel",
                "message": f"Parcel boundary overlaps >10% with {len(overlaps)} existing parcel(s).",
                "blocking": True,
                "overlapping_parcel_ids": overlaps,
            }
        )
    if area_ha < 0.2:
        flags.append(
            {
                "code": "small_parcel",
                "message": "Parcel is under 0.2 ha (~20 pixels at 10m); satellite signal has low reliability.",
                "blocking": False,
            }
        )

    next_status = "COLLECTING" if claim.get("status") == "DRAFT" else claim.get("status")
    sb.table("claims").update(
        {
            "parcel_id": parcel_res["parcel_id"],
            "flags": flags,
            "status": next_status,
        }
    ).eq("id", cid).execute()

    append_ledger_event(
        cid,
        {
            "event_type": "PARCEL_SAVED",
            "claim_code": claim["claim_code"],
            "parcel_id": parcel_res["parcel_id"],
            "area_ha": round(area_ha, 3),
            "overlap_count": len(overlaps),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    _recompute_and_update_claim(cid)
    return _build_claim_bundle(cid)


@app.post("/claims/{claim_id}/analyse")
def analyse_claim_satellite(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    if not claim.get("parcel_id"):
        raise HTTPException(status_code=400, detail="Claim has no parcel geometry yet.")

    parcel = (
        sb.table("parcels").select("id,geojson,area_ha").eq("id", claim["parcel_id"]).execute().data or [None]
    )[0]
    event = (
        sb.table("events").select("*").eq("id", claim["event_id"]).execute().data or [None]
    )[0]
    if not parcel or not event:
        raise HTTPException(status_code=400, detail="Missing parcel or event record for analysis.")

    sat_out = analyse_parcel(
        parcel["geojson"],
        event_start=str(event["start_date"]),
        event_end=str(event["end_date"]),
        area_ha=float(parcel.get("area_ha") or 0.0),
    )
    payload_sha256 = _sha256_text(canonical(sat_out))

    sb.table("evidence").insert(
        {
            "claim_id": cid,
            "kind": "satellite_bundle",
            "value": sat_out,
            "source": "planetary_computer_stac",
            "sha256": payload_sha256,
        }
    ).execute()

    if claim.get("status") in ("DRAFT", "COLLECTING"):
        sb.table("claims").update({"status": "SCORED"}).eq("id", cid).execute()

    append_ledger_event(
        cid,
        {
            "event_type": "SATELLITE_ANALYSED",
            "claim_code": claim["claim_code"],
            "evidence_sha256": payload_sha256,
            "water_share_pct": sat_out["summary"].get("water_share_pct"),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    _recompute_and_update_claim(cid)
    return _build_claim_bundle(cid)


@app.post("/claims/{claim_id}/weights")
def update_claim_weights(claim_id: str, body: UpdateWeightsRequest) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    cleaned_weights = {
        k: max(0, int(body.custom_weights.get(k, DEFAULT_WEIGHTS[k])))
        for k in DEFAULT_WEIGHTS
    }
    sb.table("claims").update({"custom_weights": cleaned_weights}).eq("id", cid).execute()

    append_ledger_event(
        cid,
        {
            "event_type": "WEIGHTS_UPDATED",
            "claim_code": claim["claim_code"],
            "custom_weights": cleaned_weights,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    score_detail = _recompute_and_update_claim(cid)
    bundle = _build_claim_bundle(cid)
    return {"score_detail": score_detail, "claim_bundle": bundle}


@app.post("/claims/{claim_id}/invites")
def create_claim_invites(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    expires_at = (datetime.now(timezone.utc) + timedelta(hours=72)).isoformat()
    roles: list[Literal["neighbour", "official"]] = ["neighbour", "neighbour", "official"]
    created: list[dict[str, Any]] = []

    for idx, role in enumerate(roles, start=1):
        raw_token = secrets.token_urlsafe(24)
        raw_code = f"{secrets.randbelow(1_000_000):06d}"

        ins = (
            sb.table("invites")
            .insert(
                {
                    "claim_id": cid,
                    "role": role,
                    "token_hash": _sha256_text(raw_token),
                    "code_hash": _sha256_text(raw_code),
                    "used": False,
                    "expires_at": expires_at,
                }
            )
            .execute()
        )
        inv_row = (ins.data or [{}])[0]
        attest_path = f"/attest/{raw_token}"
        created.append(
            {
                "id": inv_row.get("id"),
                "label": f"{'Neighbour Witness' if role == 'neighbour' else 'Village Official'} #{idx if role == 'neighbour' else 1}",
                "role": role,
                "token": raw_token,
                "code": raw_code,
                "attest_url": attest_path,
                "full_url": f"{_primary_frontend_url.rstrip('/')}{attest_path}",
                "expires_at": expires_at,
            }
        )

    return {"claim_id": cid, "claim_code": claim["claim_code"], "invites": created}


@app.get("/attest/{token}")
def inspect_attest_invite(token: str) -> dict[str, Any]:
    sb = get_supabase()
    token_hash = _sha256_text(token.strip())
    res = sb.table("invites").select("*").eq("token_hash", token_hash).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Attestation invite token not found.")

    inv = rows[0]
    used = bool(inv.get("used"))
    expired = datetime.now(timezone.utc) > _parse_dt(inv.get("expires_at"))

    claim = _get_claim_or_404(inv["claim_id"])
    claimant = (
        sb.table("claimants").select("name_synthetic").eq("id", claim["claimant_id"]).execute().data or [{}]
    )[0]
    event = (
        sb.table("events").select("title,district").eq("id", claim["event_id"]).execute().data or [{}]
    )[0]

    return {
        "valid": (not used) and (not expired),
        "used": used,
        "expired": expired,
        "role": inv["role"],
        "claim_code": claim["claim_code"],
        "farmer_display": claimant.get("name_synthetic", "Synthetic Claimant"),
        "district": event.get("district", ""),
        "event_title": event.get("title", ""),
    }


@app.post("/attest/{token}")
def submit_attestation(token: str, body: SubmitAttestRequest) -> dict[str, Any]:
    sb = get_supabase()
    token_hash = _sha256_text(token.strip())
    res = sb.table("invites").select("*").eq("token_hash", token_hash).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=400, detail="Invalid attestation token.")

    inv = rows[0]
    if inv.get("used"):
        raise HTTPException(status_code=400, detail="One-Time Link Already Used.")
    if datetime.now(timezone.utc) > _parse_dt(inv.get("expires_at")):
        raise HTTPException(status_code=400, detail="Attestation invite has expired.")
    if _sha256_text(body.code.strip()) != inv.get("code_hash"):
        raise HTTPException(status_code=400, detail="Invalid 6-digit verification code.")

    cid = inv["claim_id"]
    claim = _get_claim_or_404(cid)
    phone_hash = _sha256_text(body.phone.strip())

    if inv["role"] == "neighbour":
        dup = (
            sb.table("attestations")
            .select("id")
            .eq("claim_id", cid)
            .eq("role", "neighbour")
            .eq("phone_hash", phone_hash)
            .execute()
            .data
            or []
        )
        if dup:
            raise HTTPException(
                status_code=400,
                detail="Duplicate neighbour phone detected for this claim.",
            )

    sb.table("attestations").insert(
        {
            "claim_id": cid,
            "invite_id": inv["id"],
            "role": inv["role"],
            "attester_name": body.attester_name.strip(),
            "phone_hash": phone_hash,
            "relationship": body.relationship.strip(),
            "crop_before": body.crop_before.strip(),
            "observation": body.observation.strip(),
            "is_relative": body.is_relative,
            "agrees": body.agrees,
            "assisted_entry": body.assisted_entry,
        }
    ).execute()

    sb.table("invites").update({"used": True}).eq("id", inv["id"]).execute()

    append_ledger_event(
        cid,
        {
            "event_type": "ATTESTATION_ADDED",
            "claim_code": claim["claim_code"],
            "role": inv["role"],
            "attester_name": body.attester_name.strip(),
            "agrees": body.agrees,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    score_detail = _recompute_and_update_claim(cid)
    return {
        "ok": True,
        "claim_id": cid,
        "claim_code": claim["claim_code"],
        "role": inv["role"],
        "score_detail": score_detail,
    }


@app.post("/claims/{claim_id}/packet")
def seal_claim_packet(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    bundle = _build_claim_bundle(claim_id)
    claim = bundle["claim"]
    cid = claim["id"]
    existing_packets = bundle["packets"]
    next_version = (max((int(p["version"]) for p in existing_packets), default=0)) + 1

    ledger_head = get_latest_ledger_hash()
    bundle["packet_version"] = next_version

    # Insert placeholder packet ID or pre-generate UUID? Let's pre-assign storage path and create packet id cleanly
    storage_path = f"{cid}/v{next_version}.pdf"
    # We'll pass verify URL with predicted or updated packet_id; let's insert after generating, or generate UUID first
    import uuid

    packet_id = str(uuid.uuid4())
    verify_url = f"{_primary_frontend_url.rstrip('/')}/verify/{packet_id}"
    pdf_bytes = generate_claim_packet_pdf(bundle, verify_url=verify_url, ledger_head=ledger_head)
    pdf_sha256 = hashlib.sha256(pdf_bytes).hexdigest()

    upload_packet_pdf(storage_path, pdf_bytes)

    ins = (
        sb.table("packets")
        .insert(
            {
                "id": packet_id,
                "claim_id": cid,
                "version": next_version,
                "pdf_sha256": pdf_sha256,
                "ledger_head": ledger_head,
                "storage_path": storage_path,
            }
        )
        .execute()
    )
    packet_row = (ins.data or [None])[0]

    append_ledger_event(
        cid,
        {
            "event_type": "PACKET_SEALED",
            "claim_code": claim["claim_code"],
            "packet_id": packet_id,
            "version": next_version,
            "pdf_sha256": pdf_sha256,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )

    if claim.get("status") != "DECIDED":
        sb.table("claims").update({"status": "IN_REVIEW"}).eq("id", cid).execute()

    return {
        "packet": packet_row,
        "download_path": f"/packets/{packet_id}/download",
        "verify_url": verify_url,
    }


@app.get("/packets/{packet_id}/download")
def download_claim_packet(packet_id: str) -> Response:
    sb = get_supabase()
    res = sb.table("packets").select("*").eq("id", packet_id).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Packet not found.")
    packet = rows[0]

    claim = _get_claim_or_404(packet["claim_id"])
    pdf_bytes = download_packet_pdf(packet["storage_path"])
    filename = f"{claim['claim_code']}_v{packet['version']}_draft_packet.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.post("/claims/{claim_id}/decision")
def record_officer_decision(claim_id: str, body: OfficerDecisionRequest) -> dict[str, Any]:
    outcome = body.decision_outcome.strip()
    reason = body.decision_reason.strip()
    if not outcome or len(reason) < 5:
        raise HTTPException(
            status_code=400,
            detail="Both decision_outcome and a written decision_reason (min 5 characters) are required.",
        )

    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]
    decided_at = datetime.now(timezone.utc).isoformat()

    sb.table("claims").update(
        {
            "status": "DECIDED",
            "decision_outcome": outcome,
            "decision_reason": reason,
            "decided_at": decided_at,
        }
    ).eq("id", cid).execute()

    append_ledger_event(
        cid,
        {
            "event_type": "OFFICER_DECISION",
            "claim_code": claim["claim_code"],
            "decision_outcome": outcome,
            "decided_at": decided_at,
            "timestamp": decided_at,
        },
    )
    return _build_claim_bundle(cid)


@app.get("/verify/{packet_id}")
def verify_packet_public(packet_id: str) -> dict[str, Any]:
    sb = get_supabase()
    p_res = sb.table("packets").select("*").eq("id", packet_id).execute()
    p_rows = p_res.data or []
    if not p_rows:
        raise HTTPException(status_code=404, detail="Packet not found.")
    packet = p_rows[0]

    claim = _get_claim_or_404(packet["claim_id"])
    all_rows = (
        sb.table("ledger")
        .select("seq,claim_id,event_canonical,prev_hash,hash,created_at")
        .order("seq", desc=False)
        .execute()
        .data
        or []
    )

    verification = verify_rows(all_rows)
    broken_seq = verification.get("broken_seq")

    timeline: list[dict[str, Any]] = []
    for row in all_rows:
        if row.get("claim_id") != claim["id"] and row.get("seq") != broken_seq:
            continue
        ev_type = "UNKNOWN"
        try:
            parsed = json.loads(row["event_canonical"])
            if isinstance(parsed, dict):
                ev_type = str(parsed.get("event_type") or "EVENT")
        except Exception:
            ev_type = "MALFORMED_EVENT"

        tampered = bool(
            (broken_seq is not None and row["seq"] == broken_seq)
            or "__TAMPERED__" in str(row.get("event_canonical", ""))
        )
        timeline.append(
            {
                "seq": row["seq"],
                "event_type": ev_type,
                "prev_hash": row["prev_hash"],
                "hash": row["hash"],
                "created_at": row["created_at"],
                "tampered": tampered,
            }
        )

    return {
        "packet_id": packet["id"],
        "claim_code": claim["claim_code"],
        "version": packet["version"],
        "pdf_sha256": packet["pdf_sha256"],
        "created_at": packet["created_at"],
        "ledger_verification": verification,
        "timeline": timeline,
    }


@app.get("/ledger/head")
def ledger_head_endpoint() -> dict[str, str]:
    return {"ledger_head": get_latest_ledger_hash()}


@app.post("/dev/tamper/{claim_id}")
def dev_tamper_claim_ledger(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    rows = (
        sb.table("ledger")
        .select("*")
        .eq("claim_id", cid)
        .order("seq", desc=False)
        .execute()
        .data
        or []
    )
    if not rows:
        raise HTTPException(status_code=404, detail="No ledger rows found for claim.")

    target = next(
        (r for r in rows if '"SATELLITE_ANALYSED"' in r.get("event_canonical", "")),
        rows[-1] if len(rows) > 1 else rows[0],
    )
    raw = str(target["event_canonical"])
    if "__TAMPERED__" not in raw:
        mutated = raw[:-1] + ',"__TAMPERED__":"__TAMPERED__"}' if raw.endswith("}") else raw + "__TAMPERED__"
        sb.table("ledger").update({"event_canonical": mutated}).eq("seq", target["seq"]).execute()

    return {"tampered": True, "seq": target["seq"], "claim_code": claim["claim_code"]}


@app.post("/dev/restore/{claim_id}")
def dev_restore_claim_ledger(claim_id: str) -> dict[str, Any]:
    sb = get_supabase()
    claim = _get_claim_or_404(claim_id)
    cid = claim["id"]

    rows = (
        sb.table("ledger")
        .select("*")
        .eq("claim_id", cid)
        .order("seq", desc=False)
        .execute()
        .data
        or []
    )
    restored_seqs: list[int] = []
    for row in rows:
        raw = str(row.get("event_canonical", ""))
        if "__TAMPERED__" in raw:
            clean = (
                raw.replace(',"__TAMPERED__":"__TAMPERED__"', "")
                .replace('"__TAMPERED__":"__TAMPERED__",', "")
                .replace("__TAMPERED__", "")
            )
            sb.table("ledger").update({"event_canonical": clean}).eq("seq", row["seq"]).execute()
            restored_seqs.append(int(row["seq"]))

    return {"restored": True, "restored_seqs": restored_seqs, "claim_code": claim["claim_code"]}
