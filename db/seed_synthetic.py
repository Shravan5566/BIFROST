from __future__ import annotations

import argparse
import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from api.config import FRONTEND_URL
from api.db import get_latest_ledger_hash, get_supabase, save_parcel_and_check_overlap, upload_packet_pdf
from api.ledger import append_ledger_event, canonical
from api.main import _build_claim_bundle, _recompute_and_update_claim
from api.packet import generate_claim_packet_pdf
from api.satellite import analyse_parcel


def _sha256_text(val: str) -> str:
    return hashlib.sha256(val.encode("utf-8")).hexdigest()


def _make_polygon(lng: float, lat: float, half_lng: float, half_lat: float) -> dict[str, Any]:
    return {
        "type": "Polygon",
        "coordinates": [
            [
                [round(lng - half_lng, 6), round(lat - half_lat, 6)],
                [round(lng + half_lng, 6), round(lat - half_lat, 6)],
                [round(lng + half_lng, 6), round(lat + half_lat, 6)],
                [round(lng - half_lng, 6), round(lat + half_lat, 6)],
                [round(lng - half_lng, 6), round(lat - half_lat, 6)],
            ]
        ],
    }


def _reset_tables() -> None:
    sb = get_supabase()
    # Delete in safe foreign-key dependency order
    for table, pk_col in (
        ("ledger", "seq"),
        ("packets", "id"),
        ("attestations", "id"),
        ("invites", "id"),
        ("evidence", "id"),
        ("claims", "id"),
        ("parcels", "id"),
        ("claimants", "id"),
        ("events", "id"),
    ):
        sb.table(table).delete().neq(pk_col, "0" if pk_col == "seq" else "00000000-0000-0000-0000-000000000000").execute()


def seed(reset: bool = False) -> None:
    sb = get_supabase()

    existing = sb.table("claims").select("id").eq("claim_code", "CLM-009").execute().data or []
    if existing and not reset:
        print("Already seeded. Pass --reset to re-seed.")
        return

    if reset:
        print("Resetting tables in foreign-key order...")
        _reset_tables()

    # 1. Seed Event
    event_start = "2025-09-13"
    event_end = "2025-09-28"
    ev_res = (
        sb.table("events")
        .insert(
            {
                "title": "Solapur Sina River Floods (Sep 2025 — Synthetic Demo)",
                "event_type": "flood",
                "start_date": event_start,
                "end_date": event_end,
                "district": "Solapur, Maharashtra",
            }
        )
        .execute()
    )
    event_id = ev_res.data[0]["id"]

    # Cache satellite analyses by parcel key during seeding
    sat_cache: dict[str, dict[str, Any]] = {}

    def get_sat(cache_key: str, poly: dict[str, Any], area_ha: float) -> dict[str, Any]:
        if cache_key not in sat_cache:
            print(f"Running real Planetary Computer analyse_parcel() for {cache_key} ({area_ha:.2f} ha)...")
            sat_cache[cache_key] = analyse_parcel(
                poly, event_start=event_start, event_end=event_end, area_ha=area_ha
            )
        return sat_cache[cache_key]

    # Define the 6 synthetic Solapur claims
    # CLM-014: 18.2150, 75.4780 (~1.2 ha)
    # CLM-009: 18.2155, 75.4795 (~1.1 ha)
    # CLM-031: 18.2140, 75.4765 (~1.0 ha)
    # CLM-022: Verbal-lease tenant, no parcel yet, backdated 6 days, assisted_entry=True
    # CLM-040: Intentionally overlaps >25% of CLM-014
    # CLM-044: Elevated upland control (17.810, 75.735, ~1.2 ha)
    specs: list[dict[str, Any]] = [
        {
            "claim_code": "CLM-014",
            "name": "Farmer A (Synthetic)",
            "phone": "+91 98XXX XX104",
            "tenure": "owner",
            "tenure_state": "present",
            "assisted": False,
            "poly": _make_polygon(75.4780, 18.2150, 0.00054, 0.00050),
            "sat_key": "sina_kolegaon_floodplain",
            "crop": "Soybean",
            "attestations": [
                ("official", "Talathi Officer S. (Synthetic)", "+91-9400000801", "Village Official", "Standing floodwater verified on Sina bank."),
                ("neighbour", "Neighbour Plot 13 (Synthetic)", "+91-9700000412", "Adjacent Neighbour", "Cultivated Soybean since June 2025."),
                ("neighbour", "Neighbour Plot 15 (Synthetic)", "+91-9800000415", "Adjacent Neighbour", "Confirmed floodwater submersion on Sep 24."),
            ],
            "status": "IN_REVIEW",
        },
        {
            "claim_code": "CLM-009",
            "name": "Farmer B (Synthetic)",
            "phone": "+91 97XXX XX209",
            "tenure": "tenant",
            "tenure_state": "missing",
            "assisted": False,
            "poly": _make_polygon(75.4795, 18.2155, 0.00052, 0.00048),
            "sat_key": "sina_kolegaon_floodplain_b",
            "crop": "Tur (Pigeon Pea)",
            "attestations": [
                ("official", "Circle Inspector R. (Synthetic)", "+91-9400000805", "Circle Official", "Tenant cultivator verified; formal lease paper missing."),
                ("neighbour", "Neighbour Plot 08 (Synthetic)", "+91-9800000311", "Adjacent Neighbour", "Confirmed Kharif Tur cultivation before flood."),
                ("neighbour", "Neighbour Plot 10 (Synthetic)", "+91-9600000312", "Adjacent Neighbour", "Observed Sina floodwater covering plot on Sep 24."),
            ],
            "status": "IN_REVIEW",
            "seal_packet": True,
        },
        {
            "claim_code": "CLM-031",
            "name": "Farmer C (Synthetic)",
            "phone": "+91 99XXX XX331",
            "tenure": "owner",
            "tenure_state": "present",
            "assisted": False,
            "poly": _make_polygon(75.4765, 18.2140, 0.00050, 0.00046),
            "sat_key": "sina_kolegaon_floodplain_c",
            "crop": "Maize",
            "attestations": [
                ("neighbour", "Neighbour Plot 30 (Synthetic)", "+91-9600000774", "Adjacent Neighbour", "First neighbour statement recorded; awaiting 2nd witness."),
            ],
            "status": "SCORED",
        },
        {
            "claim_code": "CLM-022",
            "name": "Farmer D (Synthetic)",
            "phone": "Assisted (No Phone)",
            "tenure": "tenant",
            "tenure_state": "missing",
            "assisted": True,
            "poly": None,
            "sat_key": None,
            "crop": "Bajra",
            "backdate_days": 6,
            "attestations": [],
            "status": "DRAFT",
        },
        {
            "claim_code": "CLM-040",
            "name": "Farmer E (Synthetic)",
            "phone": "+91 98XXX XX540",
            "tenure": "owner",
            "tenure_state": "present",
            "assisted": False,
            # Shifted slightly east/north so >25% overlaps CLM-014 (centered at 75.4780, 18.2150)
            "poly": _make_polygon(75.47845, 18.21520, 0.00054, 0.00050),
            "sat_key": "sina_kolegaon_overlap",
            "crop": "Sugarcane",
            "attestations": [
                ("official", "Talathi Officer S. (Synthetic)", "+91-9400000801", "Village Official", "Boundary overlap >25% with CLM-014 flagged for reconciliation."),
            ],
            "status": "SCORED",
        },
        {
            "claim_code": "CLM-044",
            "name": "Farmer F (Synthetic)",
            "phone": "+91 93XXX XX644",
            "tenure": "owner",
            "tenure_state": "present",
            "assisted": False,
            "poly": _make_polygon(75.7350, 17.8100, 0.00054, 0.00050),
            "sat_key": "upland_control",
            "crop": "Sorghum (Jowar)",
            "attestations": [
                ("official", "Circle Inspector R. (Synthetic)", "+91-9400000805", "Circle Official", "Dry upland control parcel; no floodwater observed."),
                ("neighbour", "Neighbour Plot 43 (Synthetic)", "+91-9500000643", "Adjacent Neighbour", "Upland ridge plot remained dry throughout Sep 13-28."),
                ("neighbour", "Neighbour Plot 45 (Synthetic)", "+91-9500000645", "Adjacent Neighbour", "Confirmed zero inundation on upland ridge."),
            ],
            "status": "SCORED",
        },
    ]

    for spec in specs:
        cl_res = (
            sb.table("claimants")
            .insert(
                {
                    "name_synthetic": spec["name"],
                    "phone_masked": spec["phone"],
                    "tenure_type": spec["tenure"],
                    "assisted_entry": spec["assisted"],
                    "consent_recorded": True,
                }
            )
            .execute()
        )
        claimant_id = cl_res.data[0]["id"]

        claim_payload: dict[str, Any] = {
            "claim_code": spec["claim_code"],
            "event_id": event_id,
            "claimant_id": claimant_id,
            "status": spec["status"],
            "evidence_state": {
                "claimant": "present",
                "parcel": "missing",
                "tenure": spec["tenure_state"],
                "pre_crop": "missing",
                "post_damage": "missing",
                "officer_attest": "missing",
                "neighbour_attest": "missing",
            },
        }
        if spec.get("backdate_days"):
            claim_payload["created_at"] = (
                datetime.now(timezone.utc) - timedelta(days=int(spec["backdate_days"]))
            ).isoformat()

        c_res = sb.table("claims").insert(claim_payload).execute()
        claim_id = c_res.data[0]["id"]

        append_ledger_event(
            claim_id,
            {
                "event_type": "CLAIM_CREATED",
                "claim_code": spec["claim_code"],
                "tenure_type": spec["tenure"],
                "assisted_entry": spec["assisted"],
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

        # Parcel + Overlap check
        if spec["poly"] is not None:
            p_res = save_parcel_and_check_overlap(spec["poly"], "synthetic")
            overlaps = p_res["overlapping_parcel_ids"]
            area_ha = p_res["area_ha"]
            flags: list[dict[str, Any]] = []
            if overlaps:
                flags.append(
                    {
                        "code": "overlapping_parcel",
                        "message": f"Parcel overlaps >10% with {len(overlaps)} existing parcel(s).",
                        "blocking": True,
                        "overlapping_parcel_ids": overlaps,
                    }
                )
            sb.table("claims").update(
                {"parcel_id": p_res["parcel_id"], "flags": flags}
            ).eq("id", claim_id).execute()

            append_ledger_event(
                claim_id,
                {
                    "event_type": "PARCEL_SAVED",
                    "claim_code": spec["claim_code"],
                    "parcel_id": p_res["parcel_id"],
                    "area_ha": round(area_ha, 3),
                    "overlap_count": len(overlaps),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )

            # Real Planetary Computer Satellite Analysis
            sat_out = get_sat(spec["sat_key"], spec["poly"], area_ha)
            sat_sha = _sha256_text(canonical(sat_out))
            sb.table("evidence").insert(
                {
                    "claim_id": claim_id,
                    "kind": "satellite_bundle",
                    "value": sat_out,
                    "source": "planetary_computer_stac",
                    "sha256": sat_sha,
                }
            ).execute()

            append_ledger_event(
                claim_id,
                {
                    "event_type": "SATELLITE_ANALYSED",
                    "claim_code": spec["claim_code"],
                    "evidence_sha256": sat_sha,
                    "water_share_pct": sat_out["summary"].get("water_share_pct"),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )

        # Attestations
        for role, att_name, raw_phone, rel, obs in spec["attestations"]:
            sb.table("attestations").insert(
                {
                    "claim_id": claim_id,
                    "role": role,
                    "attester_name": att_name,
                    "phone_hash": _sha256_text(raw_phone),
                    "relationship": rel,
                    "crop_before": spec["crop"],
                    "observation": obs,
                    "is_relative": False,
                    "agrees": True,
                    "assisted_entry": False,
                }
            ).execute()

            append_ledger_event(
                claim_id,
                {
                    "event_type": "ATTESTATION_ADDED",
                    "claim_code": spec["claim_code"],
                    "role": role,
                    "attester_name": att_name,
                    "agrees": True,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )

        scored = _recompute_and_update_claim(claim_id)
        print(f"Seeded {spec['claim_code']}: {scored['completeness']}% -> {scored['band']}")

        # Generate & upload real sealed v1 PDF packet for CLM-009
        if spec.get("seal_packet"):
            bundle = _build_claim_bundle(claim_id)
            bundle["packet_version"] = 1
            packet_id = str(uuid.uuid4())
            ledger_head = get_latest_ledger_hash()
            verify_url = f"{FRONTEND_URL.rstrip('/')}/verify/{packet_id}"
            pdf_bytes = generate_claim_packet_pdf(bundle, verify_url=verify_url, ledger_head=ledger_head)
            pdf_sha256 = hashlib.sha256(pdf_bytes).hexdigest()
            storage_path = f"{claim_id}/v1.pdf"

            upload_packet_pdf(storage_path, pdf_bytes)
            sb.table("packets").insert(
                {
                    "id": packet_id,
                    "claim_id": claim_id,
                    "version": 1,
                    "pdf_sha256": pdf_sha256,
                    "ledger_head": ledger_head,
                    "storage_path": storage_path,
                }
            ).execute()

            append_ledger_event(
                claim_id,
                {
                    "event_type": "PACKET_SEALED",
                    "claim_code": spec["claim_code"],
                    "packet_id": packet_id,
                    "version": 1,
                    "pdf_sha256": pdf_sha256,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )
            print(f"Sealed PDF packet v1 for {spec['claim_code']} -> {storage_path}")

    print("Synthetic Solapur dataset seeded cleanly.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed synthetic Solapur claims into Supabase.")
    parser.add_argument("--reset", action="store_true", help="Clear existing tables before seeding.")
    args = parser.parse_args()
    seed(reset=args.reset)


if __name__ == "__main__":
    main()
