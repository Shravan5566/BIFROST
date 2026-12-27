from __future__ import annotations

from typing import Any
from supabase import Client, create_client

from api.config import require_supabase_config

PACKET_BUCKET = "claim-packets"
_supabase_client: Client | None = None


def get_supabase() -> Client:
    """Lazily initialize and cache the singleton Supabase service-role client."""
    global _supabase_client
    if _supabase_client is None:
        url, key = require_supabase_config()
        _supabase_client = create_client(url, key)
    return _supabase_client


def save_parcel_and_check_overlap(geojson: dict[str, Any], source: str) -> dict[str, Any]:
    """Insert a PostGIS polygon via RPC and return {parcel_id, area_ha, overlapping_parcel_ids}."""
    sb = get_supabase()
    res = sb.rpc(
        "save_parcel_and_check_overlap",
        {"p_geojson": geojson, "p_source": source},
    ).execute()
    rows = res.data or []
    if not rows:
        raise RuntimeError("save_parcel_and_check_overlap RPC returned no rows.")
    row = rows[0] if isinstance(rows, list) else rows
    return {
        "parcel_id": row["parcel_id"],
        "area_ha": float(row["area_ha"]),
        "overlapping_parcel_ids": list(row.get("overlapping_parcel_ids") or []),
    }


def get_latest_ledger_hash() -> str:
    """Fetch the latest 64-character hex hash from the ledger RPC (or 64 zeros)."""
    sb = get_supabase()
    res = sb.rpc("get_latest_ledger_hash", {}).execute()
    data = res.data
    if isinstance(data, list) and data:
        first = data[0]
        if isinstance(first, dict):
            return str(next(iter(first.values())))
        return str(first)
    if isinstance(data, dict):
        return str(next(iter(data.values())))
    return str(data)


def upload_packet_pdf(storage_path: str, pdf_bytes: bytes) -> str:
    """Upload PDF bytes to the private claim-packets Storage bucket."""
    sb = get_supabase()
    sb.storage.from_(PACKET_BUCKET).upload(
        path=storage_path,
        file=pdf_bytes,
        file_options={"content-type": "application/pdf", "upsert": "true"},
    )
    return storage_path


def download_packet_pdf(storage_path: str) -> bytes:
    """Download PDF bytes from the private claim-packets Storage bucket."""
    sb = get_supabase()
    return sb.storage.from_(PACKET_BUCKET).download(storage_path)
