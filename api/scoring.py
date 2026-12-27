from __future__ import annotations

from typing import Any

DEFAULT_WEIGHTS: dict[str, int] = {
    "claimant": 10,
    "parcel": 15,
    "tenure": 15,
    "pre_crop": 20,
    "post_damage": 20,
    "officer_attest": 10,
    "neighbour_attest": 10,
}

ITEM_VALUES: dict[str, float] = {
    "present": 1.0,
    "partial": 0.5,
    "missing": 0.0,
}


def score(
    items: dict[str, str],
    flags: list[dict[str, Any]] | None = None,
    custom_weights: dict[str, int] | None = None,
) -> dict[str, Any]:
    """Deterministic FH-3 evidence completeness rule engine (no black-box ML)."""
    active_weights: dict[str, int] = dict(DEFAULT_WEIGHTS)
    if custom_weights:
        for key, value in custom_weights.items():
            if key in active_weights:
                active_weights[key] = max(0, int(value))

    earned = 0.0
    total_weight = 0
    gaps: list[str] = []

    for key, weight in active_weights.items():
        status = items.get(key, "missing")
        if status == "na":
            continue

        total_weight += weight
        multiplier = ITEM_VALUES.get(status, 0.0)
        earned += weight * multiplier

        if status != "present":
            gaps.append(key)

    completeness = round(100 * earned / total_weight) if total_weight > 0 else 0
    uncertainty_flags = list(flags or [])
    blocked = any(bool(f.get("blocking")) for f in uncertainty_flags)

    if completeness >= 75 and not blocked:
        band = "READY FOR OFFICER REVIEW"
    elif completeness >= 40:
        band = "NEEDS MORE EVIDENCE"
    else:
        band = "NEEDS FIELD HELP"

    return {
        "completeness": completeness,
        "band": band,
        "gaps": gaps,
        "uncertainties": uncertainty_flags,
        "weights_used": active_weights,
    }
