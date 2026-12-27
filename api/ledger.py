from __future__ import annotations

import hashlib
import json
import threading
from typing import Any

GENESIS: str = "0" * 64
_append_lock = threading.Lock()


def canonical(obj: dict[str, Any]) -> str:
    """Serialize an event payload deterministically with sorted keys."""
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def compute_event_hash(prev_hash: str, event_canonical: str) -> str:
    """Compute SHA-256 hex digest over prev_hash + canonical event JSON."""
    return hashlib.sha256((prev_hash + event_canonical).encode("utf-8")).hexdigest()


def verify_rows(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Verify an ascending-seq list of ledger rows from GENESIS forward."""
    expected_prev = GENESIS
    total_events = len(rows)

    for row in rows:
        expected_hash = compute_event_hash(expected_prev, row["event_canonical"])
        if row["prev_hash"] != expected_prev or expected_hash != row["hash"]:
            return {
                "valid": False,
                "broken_seq": row["seq"],
                "expected_hash": expected_hash,
                "actual_hash": row["hash"],
                "total_events": total_events,
            }
        expected_prev = row["hash"]

    return {
        "valid": True,
        "broken_seq": None,
        "expected_hash": None,
        "actual_hash": None,
        "total_events": total_events,
    }


def append_ledger_event(claim_id: str, event_payload: dict[str, Any]) -> dict[str, Any]:
    """Thread-safely append a SHA-256 chained event into public.ledger."""
    from api.db import get_latest_ledger_hash, get_supabase

    with _append_lock:
        prev_hash = get_latest_ledger_hash()
        event_canonical = canonical(event_payload)
        h = compute_event_hash(prev_hash, event_canonical)

        sb = get_supabase()
        res = (
            sb.table("ledger")
            .insert(
                {
                    "claim_id": claim_id,
                    "event_canonical": event_canonical,
                    "prev_hash": prev_hash,
                    "hash": h,
                }
            )
            .execute()
        )
        rows = res.data or []
        if not rows:
            raise RuntimeError("Failed to insert event into public.ledger.")
        return rows[0]
