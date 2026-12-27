from __future__ import annotations

from api.ledger import GENESIS, canonical, compute_event_hash, verify_rows
from api.scoring import DEFAULT_WEIGHTS, score


def _all_present() -> dict[str, str]:
    return {k: "present" for k in DEFAULT_WEIGHTS}


def test_all_present_returns_100_ready() -> None:
    res = score(_all_present())
    assert res["completeness"] == 100
    assert res["band"] == "READY FOR OFFICER REVIEW"
    assert res["gaps"] == []


def test_missing_tenure_returns_85_ready() -> None:
    items = _all_present()
    items["tenure"] = "missing"
    res = score(items)
    assert res["completeness"] == 85
    assert res["band"] == "READY FOR OFFICER REVIEW"
    assert res["gaps"] == ["tenure"]


def test_blocking_flag_forces_needs_more_evidence() -> None:
    flags = [
        {
            "code": "overlapping_parcel",
            "message": "Overlap >10%",
            "blocking": True,
        }
    ]
    res = score(_all_present(), flags=flags)
    assert res["completeness"] == 100
    assert res["band"] == "NEEDS MORE EVIDENCE"


def test_empty_items_returns_0_needs_field_help_never_rejected() -> None:
    res = score({})
    assert res["completeness"] == 0
    assert res["band"] == "NEEDS FIELD HELP"
    assert res["band"] != "REJECTED"


def test_na_item_excluded_from_denominator() -> None:
    items = _all_present()
    items["tenure"] = "na"
    # Active total weight becomes 85, earned is 85 -> 100%
    res = score(items)
    assert res["completeness"] == 100
    assert res["gaps"] == []

    # With officer_attest partial (5/10) and tenure excluded (total 85 -> 80/85 = 94%)
    items["officer_attest"] = "partial"
    res_partial = score(items)
    assert res_partial["completeness"] == round(100 * 80 / 85)
    assert res_partial["gaps"] == ["officer_attest"]


def test_custom_weights_override_recalculates_deterministically() -> None:
    items = _all_present()
    items["tenure"] = "missing"
    # Give tenure weight 40, post_damage 20, rest 10 -> total 110, earned 70 -> 64%
    custom = {
        "claimant": 10,
        "parcel": 10,
        "tenure": 40,
        "pre_crop": 10,
        "post_damage": 20,
        "officer_attest": 10,
        "neighbour_attest": 10,
    }
    res = score(items, custom_weights=custom)
    assert res["completeness"] == round(100 * 70 / 110)
    assert res["band"] == "NEEDS MORE EVIDENCE"
    assert res["weights_used"]["tenure"] == 40


def test_hash_chain_verify_and_tamper_detection() -> None:
    payloads = [
        {"event": "CLAIM_CREATED", "claim_code": "CLM-009"},
        {"event": "SATELLITE_ANALYSED", "sar_water_pct": 74},
        {"event": "ATTESTATION_ADDED", "role": "neighbour"},
        {"event": "PACKET_SEALED", "version": 1},
    ]

    rows: list[dict] = []
    prev = GENESIS
    for seq, payload in enumerate(payloads, start=1):
        ev_can = canonical(payload)
        h = compute_event_hash(prev, ev_can)
        rows.append(
            {
                "seq": seq,
                "event_canonical": ev_can,
                "prev_hash": prev,
                "hash": h,
            }
        )
        prev = h

    ok = verify_rows(rows)
    assert ok["valid"] is True
    assert ok["broken_seq"] is None
    assert ok["total_events"] == 4

    # Mutate one character inside row 2's event_canonical
    tampered_rows = [dict(r) for r in rows]
    tampered_rows[1]["event_canonical"] = tampered_rows[1]["event_canonical"].replace("74", "12")

    broken = verify_rows(tampered_rows)
    assert broken["valid"] is False
    assert broken["broken_seq"] == 2
