from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

import numpy as np
import planetary_computer
import pystac_client
import rasterio
import rasterio.mask
from pyproj import Transformer
from rasterio.transform import Affine
from rasterio.warp import Resampling, reproject
from shapely.geometry import mapping, shape
from shapely.ops import transform as shapely_transform

STAC_API_URL = "https://planetarycomputer.microsoft.com/api/stac/v1"
SCL_CLOUD_INVALID = np.array([0, 1, 2, 3, 8, 9, 10, 11], dtype=np.int32)

_GDAL_ENV = {
    "GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR",
    "GDAL_HTTP_TIMEOUT": "30",
    "GDAL_HTTP_MAX_RETRY": "2",
}


def _extract_geometry(geojson_polygon: dict[str, Any]) -> dict[str, Any]:
    if geojson_polygon.get("type") == "Feature" and "geometry" in geojson_polygon:
        return geojson_polygon["geometry"]
    return geojson_polygon


def _project_polygon_to_crs(geojson_polygon: dict[str, Any], dst_crs: Any) -> dict[str, Any]:
    """Reproject an EPSG:4326 GeoJSON Polygon into dst_crs and return a GeoJSON mapping."""
    geom = shape(_extract_geometry(geojson_polygon))
    transformer = Transformer.from_crs("EPSG:4326", dst_crs, always_xy=True)
    projected = shapely_transform(transformer.transform, geom)
    return mapping(projected)


def _read_clipped_band(
    href: str, geojson_polygon: dict[str, Any]
) -> tuple[np.ma.MaskedArray, Affine, Any, Any]:
    """Open a remote COG via GDAL HTTP optimization and clip it to the parcel polygon."""
    with rasterio.Env(**_GDAL_ENV):
        with rasterio.open(href) as ds:
            proj_geom = _project_polygon_to_crs(geojson_polygon, ds.crs)
            out_image, out_transform = rasterio.mask.mask(
                ds, [proj_geom], crop=True, filled=False
            )
            band_2d = np.ma.MaskedArray(out_image[0], copy=True)
            return band_2d, out_transform, ds.crs, ds.nodata


def _reproject_to_reference(
    src_arr: np.ndarray,
    src_transform: Affine,
    src_crs: Any,
    ref_shape: tuple[int, int],
    ref_transform: Affine,
    ref_crs: Any,
    resampling: Resampling = Resampling.nearest,
    dst_nodata: float | int = np.nan,
) -> np.ndarray:
    """Reproject/align any 2D array onto the exact shape, transform, and CRS of a reference grid."""
    is_float_dst = isinstance(dst_nodata, float) and np.isnan(dst_nodata)

    if np.ma.isMaskedArray(src_arr):
        mask = np.ma.getmaskarray(src_arr)
        if is_float_dst:
            src_clean = np.where(mask, np.nan, np.asarray(src_arr.data, dtype=np.float32))
            src_nodata: float | int = np.nan
        else:
            src_clean = np.where(mask, dst_nodata, np.asarray(src_arr.data, dtype=np.int32))
            src_nodata = dst_nodata
    else:
        if is_float_dst:
            src_clean = np.asarray(src_arr, dtype=np.float32)
            src_nodata = np.nan
        else:
            src_clean = np.asarray(src_arr)
            src_nodata = dst_nodata

    if is_float_dst:
        dst = np.full(ref_shape, np.nan, dtype=np.float32)
    else:
        dst = np.full(ref_shape, dst_nodata, dtype=src_clean.dtype)

    reproject(
        source=src_clean,
        destination=dst,
        src_transform=src_transform,
        src_crs=src_crs,
        src_nodata=src_nodata,
        dst_transform=ref_transform,
        dst_crs=ref_crs,
        dst_nodata=dst_nodata,
        resampling=resampling,
    )
    return dst


def _item_date_str(item: Any) -> str:
    dt = item.datetime
    if dt is not None:
        return dt.strftime("%Y-%m-%d")
    raw = str(item.properties.get("datetime", ""))
    return raw[:10]


def _subsample_items(
    items: list[Any], max_scenes: int, anchor_date: str | None = None
) -> list[Any]:
    if len(items) <= max_scenes:
        return items

    if anchor_date:
        pre_items = [item for item in items if _item_date_str(item) < anchor_date]
        post_items = [item for item in items if _item_date_str(item) >= anchor_date]

        post_quota = min(6, max(1, max_scenes // 3), len(post_items))
        if len(post_items) <= post_quota:
            selected_post = post_items
        else:
            # Prefer lower cloud cover among post-event scenes, then keep chronological order
            ranked_post = sorted(
                range(len(post_items)),
                key=lambda i: (
                    float(post_items[i].properties.get("eo:cloud_cover", 100.0) or 100.0),
                    _item_date_str(post_items[i]),
                ),
            )[:post_quota]
            selected_post = [post_items[i] for i in sorted(ranked_post)]

        pre_quota = max_scenes - len(selected_post)
        if len(pre_items) <= pre_quota:
            selected_pre = pre_items
        elif pre_quota <= 0:
            selected_pre = []
        else:
            grid = np.linspace(0, len(pre_items) - 1, num=pre_quota, dtype=int)
            chosen_pre = sorted({int(i) for i in grid})
            if len(chosen_pre) < pre_quota:
                for i in range(len(pre_items)):
                    if len(chosen_pre) >= pre_quota:
                        break
                    if i not in chosen_pre:
                        chosen_pre.append(i)
                chosen_pre.sort()
            selected_pre = [pre_items[i] for i in chosen_pre]

        return selected_pre + selected_post

    grid = np.linspace(0, len(items) - 1, num=max_scenes, dtype=int)
    chosen = sorted({int(i) for i in grid})
    if len(chosen) < max_scenes:
        for i in range(len(items)):
            if len(chosen) >= max_scenes:
                break
            if i not in chosen:
                chosen.append(i)
        chosen.sort()
    return [items[i] for i in chosen]


def fetch_ndvi_series(
    geojson_polygon: dict[str, Any],
    start_date: str,
    end_date: str,
    max_scenes: int = 18,
    event_start: str | None = None,
) -> dict[str, Any]:
    """Query Sentinel-2 L2A scenes on Planetary Computer and compute honest cloud-masked NDVI."""
    geom = _extract_geometry(geojson_polygon)
    catalog = pystac_client.Client.open(
        STAC_API_URL, modifier=planetary_computer.sign_inplace
    )
    search = catalog.search(
        collections=["sentinel-2-l2a"],
        intersects=geom,
        datetime=f"{start_date}/{end_date}",
    )
    items = list(search.items())

    # Sort ascending by capture date and deduplicate per date keeping lowest eo:cloud_cover
    by_date: dict[str, Any] = {}
    for item in items:
        d_str = _item_date_str(item)
        if not d_str or "B04" not in item.assets or "B08" not in item.assets or "SCL" not in item.assets:
            continue
        cloud = float(item.properties.get("eo:cloud_cover", 100.0) or 100.0)
        if d_str not in by_date or cloud < float(by_date[d_str].properties.get("eo:cloud_cover", 100.0) or 100.0):
            by_date[d_str] = item

    sorted_items = [by_date[d] for d in sorted(by_date.keys())]
    selected_items = _subsample_items(sorted_items, max_scenes=max_scenes, anchor_date=event_start)

    series: list[dict[str, Any]] = []
    clear_scene_count = 0
    cloud_gap_count = 0
    latest_clear_ndvi: float | None = None

    for item in selected_items:
        date_str = _item_date_str(item)
        b04, b04_transform, b04_crs, b04_nodata = _read_clipped_band(
            item.assets["B04"].href, geom
        )
        b08, b08_transform, b08_crs, b08_nodata = _read_clipped_band(
            item.assets["B08"].href, geom
        )
        scl, scl_transform, scl_crs, _ = _read_clipped_band(
            item.assets["SCL"].href, geom
        )

        # Ensure B08 matches B04 grid if needed
        if b08.shape != b04.shape or b08_transform != b04_transform:
            b08_aligned = _reproject_to_reference(
                b08,
                b08_transform,
                b08_crs,
                b04.shape,
                b04_transform,
                b04_crs,
                resampling=Resampling.nearest,
                dst_nodata=np.nan,
            )
            b08_mask = ~np.isfinite(b08_aligned)
            b08_data = b08_aligned
        else:
            b08_mask = np.ma.getmaskarray(b08)
            b08_data = np.asarray(b08.data, dtype=np.float64)

        b04_mask = np.ma.getmaskarray(b04)
        b04_data = np.asarray(b04.data, dtype=np.float64)

        if b04_nodata is not None:
            b04_mask = b04_mask | (b04_data == float(b04_nodata))
        if b08_nodata is not None and not np.isnan(float(b08_nodata)):
            b08_mask = b08_mask | (b08_data == float(b08_nodata))

        scl_aligned = _reproject_to_reference(
            scl,
            scl_transform,
            scl_crs,
            b04.shape,
            b04_transform,
            b04_crs,
            resampling=Resampling.nearest,
            dst_nodata=0,
        )

        valid_pixels = (~b04_mask) & (~b08_mask)
        clear_pixels = valid_pixels & (~np.isin(scl_aligned, SCL_CLOUD_INVALID))

        valid_count = int(np.count_nonzero(valid_pixels))
        clear_count = int(np.count_nonzero(clear_pixels))

        if valid_count == 0 or (clear_count / valid_count) < 0.50:
            cloud_gap_count += 1
            series.append(
                {
                    "date": date_str,
                    "ndvi": None,
                    "cloud_masked": True,
                    "clear_pixels": clear_count,
                    "total_pixels": valid_count,
                }
            )
            continue

        b04_vals = b04_data[clear_pixels]
        b08_vals = b08_data[clear_pixels]

        # Sentinel-2 L2A Baseline 04.00+ radiometric offset (-1000) from 2022-01-25 onward
        if date_str >= "2022-01-25":
            red = np.maximum(b04_vals - 1000.0, 0.0)
            nir = np.maximum(b08_vals - 1000.0, 0.0)
        else:
            red = np.maximum(b04_vals, 0.0)
            nir = np.maximum(b08_vals, 0.0)

        denom = nir + red
        ndvi_arr = (nir - red) / np.where(denom == 0.0, np.nan, denom)
        median_val = float(np.nanmedian(ndvi_arr))

        if np.isnan(median_val):
            cloud_gap_count += 1
            series.append(
                {
                    "date": date_str,
                    "ndvi": None,
                    "cloud_masked": True,
                    "clear_pixels": clear_count,
                    "total_pixels": valid_count,
                }
            )
            continue

        clamped = round(float(np.clip(median_val, -1.0, 1.0)), 3)
        clear_scene_count += 1
        latest_clear_ndvi = clamped
        series.append(
            {
                "date": date_str,
                "ndvi": clamped,
                "cloud_masked": False,
                "clear_pixels": clear_count,
                "total_pixels": valid_count,
            }
        )

    uncertainties: list[str] = []
    if cloud_gap_count > 0:
        uncertainties.append(
            f"Cloud cover masked {cloud_gap_count} optical Sentinel-2 date(s); shown as gaps rather than 0 NDVI."
        )
    if clear_scene_count == 0:
        uncertainties.append(
            "No clear optical Sentinel-2 scenes available in the requested window."
        )
    uncertainties.append(
        "NDVI drop is a vegetation signal, not a crop-loss percentage; harvest also lowers NDVI."
    )

    return {
        "source": "ESA Sentinel-2 L2A (Planetary Computer STAC)",
        "series": series,
        "clear_scene_count": clear_scene_count,
        "cloud_gap_count": cloud_gap_count,
        "latest_clear_ndvi": latest_clear_ndvi,
        "uncertainties": uncertainties,
    }


def _linear_vv_to_db(band_2d: np.ma.MaskedArray, nodata: Any) -> np.ndarray:
    mask = np.ma.getmaskarray(band_2d)
    raw = np.asarray(band_2d.data, dtype=np.float32)
    if nodata is not None and not np.isnan(float(nodata)):
        mask = mask | (raw == float(nodata))
    valid = (~mask) & np.isfinite(raw) & (raw > 0)
    safe = np.where(valid, raw, np.nan)
    with np.errstate(divide="ignore", invalid="ignore"):
        db = 10.0 * np.log10(safe)
    return db.astype(np.float32)


def _safe_nanmedian_stack(stack: np.ndarray) -> np.ndarray:
    out = np.full(stack.shape[1:], np.nan, dtype=np.float32)
    has_finite = np.any(np.isfinite(stack), axis=0)
    if np.any(has_finite):
        out[has_finite] = np.nanmedian(stack[:, has_finite], axis=0)
    return out


def _safe_nanmin_stack(stack: np.ndarray) -> np.ndarray:
    out = np.full(stack.shape[1:], np.nan, dtype=np.float32)
    has_finite = np.any(np.isfinite(stack), axis=0)
    if np.any(has_finite):
        out[has_finite] = np.nanmin(stack[:, has_finite], axis=0)
    return out


def fetch_sar_flood_fraction(
    geojson_polygon: dict[str, Any],
    pre_window: tuple[str, str],
    during_window: tuple[str, str],
    threshold_db: float = -15.0,
) -> dict[str, Any]:
    """Query Sentinel-1 RTC VV scenes pre- and during-event to measure newly flooded parcel share."""
    geom = _extract_geometry(geojson_polygon)
    catalog = pystac_client.Client.open(
        STAC_API_URL, modifier=planetary_computer.sign_inplace
    )

    pre_items = [
        item
        for item in catalog.search(
            collections=["sentinel-1-rtc"],
            intersects=geom,
            datetime=f"{pre_window[0]}/{pre_window[1]}",
        ).items()
        if "vv" in item.assets
    ]
    during_items = [
        item
        for item in catalog.search(
            collections=["sentinel-1-rtc"],
            intersects=geom,
            datetime=f"{during_window[0]}/{during_window[1]}",
        ).items()
        if "vv" in item.assets
    ]

    pre_items.sort(key=_item_date_str, reverse=True)
    during_items.sort(key=_item_date_str, reverse=True)

    # Prefer a shared orbit state across both windows if available
    pre_orbits = {
        item.properties.get("sat:orbit_state")
        for item in pre_items
        if item.properties.get("sat:orbit_state")
    }
    during_orbits = {
        item.properties.get("sat:orbit_state")
        for item in during_items
        if item.properties.get("sat:orbit_state")
    }
    common_orbits = pre_orbits & during_orbits
    chosen_orbit: str | None = None
    if common_orbits:
        chosen_orbit = sorted(common_orbits)[0]
        pre_items = [
            i for i in pre_items if i.properties.get("sat:orbit_state") == chosen_orbit
        ]
        during_items = [
            i for i in during_items if i.properties.get("sat:orbit_state") == chosen_orbit
        ]

    pre_items = pre_items[:6]
    during_items = during_items[:4]

    sar_caveat = (
        "Radar may miss standing water under dense/tall canopy or if water drained before the satellite pass."
    )

    if not pre_items or not during_items:
        return {
            "source": "ESA Sentinel-1 RTC (Planetary Computer STAC)",
            "water_share_pct": None,
            "pre_db_median": None,
            "during_db_min_median": None,
            "db_drop": None,
            "threshold_db": threshold_db,
            "orbit_state": chosen_orbit,
            "pre_scene_count": len(pre_items),
            "during_scene_count": len(during_items),
            "pass_date": _item_date_str(during_items[0]) if during_items else None,
            "label": "Insufficient Sentinel-1 passes in pre or during window to compare backscatter.",
            "uncertainties": [
                "Missing Sentinel-1 RTC coverage in pre-event or during-event window.",
                sar_caveat,
            ],
        }

    # First valid pre_window clipped VV array is the reference grid
    ref_shape: tuple[int, int] | None = None
    ref_transform: Affine | None = None
    ref_crs: Any = None
    pre_arrays: list[np.ndarray] = []

    for item in pre_items:
        band_2d, tform, crs, nodata = _read_clipped_band(item.assets["vv"].href, geom)
        db = _linear_vv_to_db(band_2d, nodata)
        if ref_shape is None:
            ref_shape = db.shape
            ref_transform = tform
            ref_crs = crs
            pre_arrays.append(db)
        else:
            aligned = _reproject_to_reference(
                db,
                tform,
                crs,
                ref_shape,
                ref_transform,
                ref_crs,
                resampling=Resampling.bilinear,
                dst_nodata=np.nan,
            )
            pre_arrays.append(aligned)

    during_arrays: list[np.ndarray] = []
    for item in during_items:
        band_2d, tform, crs, nodata = _read_clipped_band(item.assets["vv"].href, geom)
        db = _linear_vv_to_db(band_2d, nodata)
        aligned = _reproject_to_reference(
            db,
            tform,
            crs,
            ref_shape,  # type: ignore[arg-type]
            ref_transform,  # type: ignore[arg-type]
            ref_crs,
            resampling=Resampling.bilinear,
            dst_nodata=np.nan,
        )
        during_arrays.append(aligned)

    pre_stack = np.stack(pre_arrays, axis=0)
    during_stack = np.stack(during_arrays, axis=0)

    pre_db = _safe_nanmedian_stack(pre_stack)
    during_db = _safe_nanmin_stack(during_stack)

    valid = np.isfinite(pre_db) & np.isfinite(during_db)
    valid_count = int(np.count_nonzero(valid))
    pass_date = _item_date_str(during_items[0])

    if valid_count == 0:
        return {
            "source": "ESA Sentinel-1 RTC (Planetary Computer STAC)",
            "water_share_pct": None,
            "pre_db_median": None,
            "during_db_min_median": None,
            "db_drop": None,
            "threshold_db": threshold_db,
            "orbit_state": chosen_orbit,
            "pre_scene_count": len(pre_items),
            "during_scene_count": len(during_items),
            "pass_date": pass_date,
            "label": f"No valid overlapping Sentinel-1 pixels on pass of {pass_date}.",
            "uncertainties": [
                "No valid overlapping radar pixels inside parcel boundary.",
                sar_caveat,
            ],
        }

    pre_db_median = round(float(np.median(pre_db[valid])), 2)
    during_db_min_median = round(float(np.median(during_db[valid])), 2)
    db_drop = round(pre_db_median - during_db_min_median, 2)

    newly_flooded = valid & (during_db < threshold_db) & (pre_db >= threshold_db)
    newly_flooded_count = int(np.count_nonzero(newly_flooded))
    water_share_pct = round(100.0 * newly_flooded_count / valid_count, 1)

    return {
        "source": "ESA Sentinel-1 RTC (Planetary Computer STAC)",
        "water_share_pct": water_share_pct,
        "pre_db_median": pre_db_median,
        "during_db_min_median": during_db_min_median,
        "db_drop": db_drop,
        "threshold_db": threshold_db,
        "orbit_state": chosen_orbit,
        "pre_scene_count": len(pre_items),
        "during_scene_count": len(during_items),
        "pass_date": pass_date,
        "newly_flooded_pixels": newly_flooded_count,
        "valid_pixels": valid_count,
        "label": f"Share of parcel showing water on pass of {pass_date}: {water_share_pct}%",
        "uncertainties": [sar_caveat],
    }


def analyse_parcel(
    geojson_polygon: dict[str, Any],
    event_start: str,
    event_end: str,
    area_ha: float,
) -> dict[str, Any]:
    """Run full Sentinel-2 NDVI + Sentinel-1 SAR analysis and derive deterministic FH-3 status."""
    ev_start = datetime.strptime(event_start, "%Y-%m-%d").date()
    ev_end = datetime.strptime(event_end, "%Y-%m-%d").date()
    today = date.today()

    ndvi_start = (ev_start - timedelta(days=365)).isoformat()
    ndvi_end = min(ev_end + timedelta(days=90), today).isoformat()
    sar_pre_window = (
        (ev_start - timedelta(days=60)).isoformat(),
        (ev_start - timedelta(days=10)).isoformat(),
    )
    sar_during_window = (
        ev_start.isoformat(),
        min(ev_end + timedelta(days=5), today).isoformat(),
    )

    flags: list[dict[str, Any]] = []

    try:
        ndvi_res = fetch_ndvi_series(
            geojson_polygon,
            start_date=ndvi_start,
            end_date=ndvi_end,
            max_scenes=18,
            event_start=event_start,
        )
    except Exception as exc:
        ndvi_res = {
            "source": "ESA Sentinel-2 L2A (Planetary Computer STAC)",
            "series": [],
            "clear_scene_count": 0,
            "cloud_gap_count": 0,
            "latest_clear_ndvi": None,
            "uncertainties": [f"Sentinel-2 fetch error: {exc}"],
        }
        flags.append(
            {
                "code": "ndvi_fetch_error",
                "message": f"Optical satellite fetch failed cleanly: {exc}",
                "blocking": False,
            }
        )

    try:
        sar_res = fetch_sar_flood_fraction(
            geojson_polygon,
            pre_window=sar_pre_window,
            during_window=sar_during_window,
        )
    except Exception as exc:
        sar_res = {
            "source": "ESA Sentinel-1 RTC (Planetary Computer STAC)",
            "water_share_pct": None,
            "pre_db_median": None,
            "during_db_min_median": None,
            "db_drop": None,
            "threshold_db": -15.0,
            "pre_scene_count": 0,
            "during_scene_count": 0,
            "pass_date": None,
            "label": "Sentinel-1 SAR unavailable due to network/STAC error.",
            "uncertainties": [f"Sentinel-1 fetch error: {exc}"],
        }
        flags.append(
            {
                "code": "sar_fetch_error",
                "message": f"Radar satellite fetch failed cleanly: {exc}",
                "blocking": False,
            }
        )

    # Pre-flood (365d before event_start) & post-flood (75d from event_start) clear NDVI medians
    pre_cutoff = ev_start - timedelta(days=365)
    post_cutoff = ev_start + timedelta(days=75)

    pre_vals: list[float] = []
    post_vals: list[float] = []
    for pt in ndvi_res.get("series", []):
        if pt.get("cloud_masked") or pt.get("ndvi") is None:
            continue
        pt_date = datetime.strptime(pt["date"], "%Y-%m-%d").date()
        if pre_cutoff <= pt_date < ev_start:
            pre_vals.append(float(pt["ndvi"]))
        elif ev_start <= pt_date <= post_cutoff:
            post_vals.append(float(pt["ndvi"]))

    pre_flood_ndvi_median = round(float(np.median(pre_vals)), 3) if pre_vals else None
    pre_flood_ndvi_peak = round(float(np.max(pre_vals)), 3) if pre_vals else None
    post_flood_ndvi_median = round(float(np.median(post_vals)), 3) if post_vals else None

    if len(pre_vals) >= 2 and (
        (pre_flood_ndvi_peak is not None and pre_flood_ndvi_peak >= 0.35)
        or (pre_flood_ndvi_median is not None and pre_flood_ndvi_median >= 0.25)
    ):
        pre_crop_status = "present"
    elif len(pre_vals) >= 1:
        pre_crop_status = "partial"
    else:
        pre_crop_status = "missing"

    water_share_pct = sar_res.get("water_share_pct")
    ndvi_drop = (
        (pre_flood_ndvi_median - post_flood_ndvi_median)
        if (pre_flood_ndvi_median is not None and post_flood_ndvi_median is not None)
        else None
    )

    has_sar_passes = (sar_res.get("pre_scene_count", 0) > 0 and sar_res.get("during_scene_count", 0) > 0)
    if (water_share_pct is not None and water_share_pct >= 15.0) or (
        ndvi_drop is not None and ndvi_drop >= 0.12
    ):
        post_damage_status = "present"
    elif has_sar_passes or post_flood_ndvi_median is not None:
        post_damage_status = "partial"
    else:
        post_damage_status = "missing"

    if area_ha < 0.2:
        flags.append(
            {
                "code": "small_parcel",
                "message": "Parcel is under 0.2 ha (~20 pixels at 10m); satellite signal has low reliability.",
                "blocking": False,
            }
        )

    if ndvi_res.get("cloud_gap_count", 0) > 0:
        flags.append(
            {
                "code": "cloud_masked_dates",
                "message": f"{ndvi_res['cloud_gap_count']} Sentinel-2 optical date(s) masked by clouds (recorded as null).",
                "blocking": False,
            }
        )

    return {
        "ndvi": ndvi_res,
        "sar": sar_res,
        "summary": {
            "area_ha": round(float(area_ha), 3),
            "pre_flood_ndvi_median": pre_flood_ndvi_median,
            "pre_flood_ndvi_peak": pre_flood_ndvi_peak,
            "post_flood_ndvi_median": post_flood_ndvi_median,
            "pre_flood_clear_count": len(pre_vals),
            "post_flood_clear_count": len(post_vals),
            "water_share_pct": water_share_pct,
            "sar_label": sar_res.get("label"),
        },
        "recommended_items": {
            "pre_crop": pre_crop_status,
            "post_damage": post_damage_status,
        },
        "flags": flags,
    }
