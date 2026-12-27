from __future__ import annotations

from api.satellite import analyse_parcel


def _make_parcel(lng: float, lat: float, half_deg_lng: float = 0.00060, half_deg_lat: float = 0.00055) -> dict:
    """Create a ~1.5 ha synthetic GeoJSON Polygon centered at (lng, lat)."""
    return {
        "type": "Polygon",
        "coordinates": [
            [
                [round(lng - half_deg_lng, 6), round(lat - half_deg_lat, 6)],
                [round(lng + half_deg_lng, 6), round(lat - half_deg_lat, 6)],
                [round(lng + half_deg_lng, 6), round(lat + half_deg_lat, 6)],
                [round(lng - half_deg_lng, 6), round(lat + half_deg_lat, 6)],
                [round(lng - half_deg_lng, 6), round(lat - half_deg_lat, 6)],
            ]
        ],
    }


CANDIDATE_PARCELS: list[tuple[str, float, float]] = [
    ("Sina Kolegaon (Paranda-Madha)", 75.478, 18.215),
    ("Madha-Kurduwadi", 75.530, 17.985),
    ("Mohol Sina Bridge", 75.635, 17.805),
    ("Pakani / North Solapur", 75.775, 17.685),
    ("South Solapur Mandrup", 75.870, 17.460),
    ("Elevated Upland Control", 75.735, 17.810),
]


def run_solapur_smoke() -> None:
    event_start = "2025-09-13"
    event_end = "2025-09-28"

    header = (
        f"{'Name':<30} | {'Center Coords':<18} | {'Pre-NDVI':<8} | {'Post-NDVI':<9} | "
        f"{'Cloud':<5} | {'pre_db':<7} | {'during_db':<9} | {'water%':<7} | {'recommended_items'}"
    )
    print("\n" + header)
    print("-" * len(header))

    for name, lng, lat in CANDIDATE_PARCELS:
        poly = _make_parcel(lng, lat)
        res = analyse_parcel(poly, event_start=event_start, event_end=event_end, area_ha=1.5)
        ndvi = res["ndvi"]
        sar = res["sar"]
        summary = res["summary"]
        rec = res["recommended_items"]

        coords_str = f"{lat:.3f}, {lng:.3f}"
        pre_ndvi = str(summary["pre_flood_ndvi_median"]) if summary["pre_flood_ndvi_median"] is not None else "None"
        post_ndvi = str(summary["post_flood_ndvi_median"]) if summary["post_flood_ndvi_median"] is not None else "None"
        gaps = str(ndvi["cloud_gap_count"])
        pre_db = str(sar.get("pre_db_median")) if sar.get("pre_db_median") is not None else "None"
        dur_db = str(sar.get("during_db_min_median")) if sar.get("during_db_min_median") is not None else "None"
        water_pct = f"{sar['water_share_pct']}%" if sar.get("water_share_pct") is not None else "None"
        rec_str = f"pre={rec['pre_crop']}, post={rec['post_damage']}"

        print(
            f"{name:<30} | {coords_str:<18} | {pre_ndvi:<8} | {post_ndvi:<9} | "
            f"{gaps:<5} | {pre_db:<7} | {dur_db:<9} | {water_pct:<7} | {rec_str}"
        )


if __name__ == "__main__":
    run_solapur_smoke()
