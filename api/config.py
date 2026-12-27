from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR: Path = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_SECRET_KEY: str = os.getenv("SUPABASE_SECRET_KEY", "").strip()
FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173").strip() or "http://localhost:5173"

_PLACEHOLDER_MARKERS = (
    "your-project-ref",
    "your-supabase",
    "placeholder",
    "<supabase",
    "changeme",
)


def _is_missing_or_placeholder(value: str) -> bool:
    if not value:
        return True
    lower = value.lower()
    return any(marker in lower for marker in _PLACEHOLDER_MARKERS)


def require_supabase_config() -> tuple[str, str]:
    """Validate that SUPABASE_URL and SUPABASE_SECRET_KEY are configured."""
    if _is_missing_or_placeholder(SUPABASE_URL):
        raise RuntimeError(
            "SUPABASE_URL is missing or still set to a placeholder in .env."
        )
    if _is_missing_or_placeholder(SUPABASE_SECRET_KEY):
        raise RuntimeError(
            "SUPABASE_SECRET_KEY is missing or still set to a placeholder in .env."
        )
    return SUPABASE_URL, SUPABASE_SECRET_KEY
