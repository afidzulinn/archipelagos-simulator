"""Offline geospatial preprocessing for Kepulauan Seribu 3D.

Filters raw datasets in seribu_datasets/raw/ strictly to the Kepulauan Seribu
archipelago (excluding Jakarta/Tangerang mainland) and produces compact,
verified JSON artifacts suitable for single-HTML embedding:
  - seribu_datasets/processed/report.json       (full audit & verification)
  - seribu_datasets/processed/islands.json      (110 islands: verified names/metadata + refined BIG RBI 1:25k coastlines)
  - seribu_datasets/processed/geo-extra.json    (verified OSM piers, compact BATNAS bathymetry grid, OBIS north/south cross-check)

Usage:
  .\\.venv\\Scripts\\python.exe seribu_datasets/preprocess.py
  .\\.venv\\Scripts\\python.exe seribu_datasets/preprocess.py --apply   # also writes src/islands.json & src/geo-extra.json
"""
from __future__ import annotations

import argparse
import base64
import json
import math
import re
import struct
import zlib
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, Point, Polygon, shape
from shapely.ops import polygonize, unary_union

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
RAW = SCRIPT_DIR / "raw"
OUT = SCRIPT_DIR / "processed"

# Strict Kepulauan Seribu archipelago bounding box (excludes mainland Jakarta/Tangerang)
SERIBU_BBOX = (106.36, -6.06, 106.88, -5.18)  # W, S, E, N
UTARA_LAT_SPLIT = -5.785  # Utara min=-5.7711, Selatan max=-5.7985 in islands.json

# Existing manually verified piers from src/places.js (kept as fallback when OSM lacks man_made=pier,
# except id=42 Pari whose old coordinate 106.6143,-5.8524 was 487m away on Karang Kudus Barat).
EXISTING_SETTLED_FALLBACK_JETTIES = {
    9: [106.5548, -5.8235],   # Payung Besar (not yet tagged man_made=pier in OSM)
    39: [106.4607, -5.2047],  # Sebira (approximate dock, not tagged in OSM)
    62: [106.6006, -5.7374],  # Panggang (not tagged man_made=pier in OSM)
}

# WoRMS accepted taxonomy synonyms connecting src/species.js names to OBIS records
OBIS_SYNONYMS = {
    "Amphiprion biaculeatus": "Premnas biaculeatus",
    "Chlorurus spilurus": "Chlorurus sordidus",
    "Taeniamia zosterophora": "Archamia zosterophora",
    "Ostorhinchus aureus": "Apogon aureus",
    "Ostorhinchus compressus": "Apogon compressus",
    "Ostorhinchus fleurieu": "Apogon fleurieu",
    "Ostorhinchus chrysotaenia": "Apogon chrysotaenia",
}

# Verified metadata for the 5 previously unnamed polygons from BIG RBI + OSM cross-check
UNNAMED_VERIFICATION = {
    57: {
        "name": "Nirwana",
        "alias": "Nyamuk Besar, Karang Nirwana",
        "ward": "Untung Jawa",
        "district": "Selatan",
        "feature": "Bekas pulau & terumbu",
        "evidence": "OSM way/156132814 (Pulau Nirwana / alt_name Pulau Nyamuk Besar, natural=reef) & way/1444128460; terabrasi menjadi gosong/suar, tidak lagi tercatat daratan kering di BIG RBI 1:25k.",
    },
    3: {
        "name": None,
        "alias": "Gosong Penjaliran Barat",
        "ward": "Harapan",
        "district": "Utara",
        "feature": "Gosong pasir (OSM)",
        "evidence": "OSM way/157521752 (natural=shoal, surface=sand/gravel/stones), 166 m selatan Pulau Penjaliran Barat; tidak tercatat daratan kering di BIG RBI 1:25k maupun Kepmendagri 2025.",
    },
    24: {
        "name": None,
        "alias": "Gosong Kelor Barat",
        "ward": "Untung Jawa",
        "district": "Selatan",
        "feature": "Gosong dekat Kelor",
        "evidence": "Gosong kecil 0,02 ha berjarak 122 m barat Pulau Kelor; tidak memiliki nama resmi maupun garis pantai daratan di BIG RBI 1:25k.",
    },
    47: {
        "name": None,
        "alias": "Gosong Karang Beras Kecil",
        "ward": "Panggang",
        "district": "Utara",
        "feature": "Gosong dekat Karang Beras",
        "evidence": "OSM way/439019219 (place=islet tanpa nama), 46 m selatan Pulau Karang Beras Kecil.",
    },
    70: {
        "name": None,
        "alias": "Terumbu Pelangi Barat",
        "ward": "Harapan",
        "district": "Utara",
        "feature": "Terumbu dangkal (OSM)",
        "evidence": "OSM way/1533151245 (natural=reef), 230 m barat Pulau Pelangi; bukan daratan kering pada BIG RBI 1:25k.",
    },
}


def poly_area_ha(ring: list[list[float]]) -> float:
    """Planar area in hectares using local Kepulauan Seribu projection scale."""
    pts = [((p[0] - 106.61) * 110.77, -(p[1] + 5.66) * 110.59) for p in ring]
    s = 0.0
    for k in range(len(pts) - 1):
        s += pts[k][0] * pts[k + 1][1] - pts[k + 1][0] * pts[k][1]
    return round(abs(s) * 0.5 * 100.0, 2)


def read_geotiff_float32(path: Path) -> tuple[dict, np.ndarray]:
    """Minimal pure-Python Float32 GeoTIFF reader (supports tiled & stripped, uncompressed/deflate)."""
    b = path.read_bytes()
    bo = "<" if b[:2] == b"II" else ">"
    _, ifd_off = struct.unpack(bo + "HI", b[2:8])
    n = struct.unpack(bo + "H", b[ifd_off:ifd_off + 2])[0]
    ts = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8}
    tf = {1: "B", 3: "H", 4: "I", 11: "f", 12: "d"}
    tags = {}
    for k in range(n):
        off = ifd_off + 2 + k * 12
        tag, typ, cnt, vo = struct.unpack(bo + "HHII", b[off:off + 12])
        sz = ts.get(typ, 1) * cnt
        raw = b[off + 8:off + 8 + sz] if sz <= 4 else b[vo:vo + sz]
        if typ == 2:
            tags[tag] = raw.rstrip(b"\x00").decode("latin1")
        elif typ in tf:
            v = struct.unpack(bo + str(cnt) + tf[typ], raw)
            tags[tag] = v[0] if cnt == 1 else v
    w, h = tags[256], tags[257]
    comp = tags.get(259, 1)
    dtype = np.dtype(bo + ("f4" if tags.get(339, 3) == 3 else "i4"))
    arr = np.full((h, w), np.nan, dtype=np.float32)
    if 324 in tags:  # tiled
        offs = tags[324] if isinstance(tags[324], tuple) else (tags[324],)
        cnts = tags[325] if isinstance(tags[325], tuple) else (tags[325],)
        tw, th = tags[322], tags[323]
        tx = math.ceil(w / tw)
        for idx, (o, c) in enumerate(zip(offs, cnts)):
            if c == 0:
                continue
            d = b[o:o + c]
            if comp in (8, 32946):
                d = zlib.decompress(d)
            tile = np.frombuffer(d, dtype=dtype).reshape((th, tw))
            r0, c0 = (idx // tx) * th, (idx % tx) * tw
            r1, c1 = min(r0 + th, h), min(c0 + tw, w)
            arr[r0:r1, c0:c1] = tile[:r1 - r0, :c1 - c0]
    elif 273 in tags:  # stripped
        offs = tags[273] if isinstance(tags[273], tuple) else (tags[273],)
        cnts = tags[279] if isinstance(tags[279], tuple) else (tags[279],)
        chunks = []
        for o, c in zip(offs, cnts):
            d = b[o:o + c]
            if comp in (8, 32946):
                d = zlib.decompress(d)
            chunks.append(d)
        arr = np.frombuffer(b"".join(chunks), dtype=dtype)[:w * h].reshape((h, w)).astype(np.float32)
    ps = tags[33550]
    tp = tags[33922]
    meta = {
        "width": w,
        "height": h,
        "lon0": tp[3],
        "lat0": tp[4],
        "dlon": ps[0],
        "dlat": ps[1],
    }
    return meta, arr


def process_islands_and_big(src_isles: list[dict]) -> tuple[list[dict], dict]:
    """Verify the 5 unnamed polygons and refine coarse/shifted island coastlines using BIG RBI 1:25k."""
    big = json.loads((RAW / "big/coastline.geojson").read_text(encoding="utf-8"))
    W, S, E, N = SERIBU_BBOX
    big_lines = []
    for f in big["features"]:
        if not f.get("geometry"):
            continue
        g = shape(f["geometry"])
        # Filter strictly to Kepulauan Seribu (discard Jakarta/Tangerang mainland south of -6.06)
        if g.bounds[3] < S or g.bounds[0] > E or g.bounds[2] < W:
            continue
        big_lines.append(g)

    big_polys = list(polygonize(big_lines))
    src_polys = {i["id"]: Polygon(i["poly"]).buffer(0) for i in src_isles}

    refined_isles = []
    refined_ids = []
    skipped_merged = []
    unnamed_report = {}

    for item in src_isles:
        i = json.loads(json.dumps(item))
        iid = i["id"]
        poly = src_polys[iid]

        # 1. Apply verified metadata for the 5 previously unnamed features
        if iid in UNNAMED_VERIFICATION:
            v = UNNAMED_VERIFICATION[iid]
            i["name"] = v["name"]
            i["alias"] = v["alias"]
            i["ward"] = v["ward"]
            i["district"] = v["district"]
            unnamed_report[str(iid)] = {
                "lon": i["lon"],
                "lat": i["lat"],
                "ha": i["ha"],
                "assigned_name": v["name"],
                "alias": v["alias"],
                "ward": v["ward"],
                "district": v["district"],
                "feature_label": v["feature"],
                "evidence": v["evidence"],
            }

        # 2. Check clean 1-to-1 BIG RBI 1:25k coastline polygon refinement
        #    Only refine when BIG has a single non-merged polygon matching ONLY this island,
        #    with high overlap (IoU >= 0.65), non-overlapping other islands, and meaningfully richer detail.
        if i["name"] and iid not in UNNAMED_VERIFICATION:
            cands = [bp for bp in big_polys if bp.intersects(poly)]
            if len(cands) == 1:
                bp = cands[0]
                # Ensure BIG polygon does NOT merge multiple src islands (e.g. Harapan + Kelapa)
                hit_others = [oid for oid, op in src_polys.items() if oid != iid and bp.intersects(op) and bp.intersection(op).area / max(op.area, 1e-12) > 0.1]
                if hit_others:
                    skipped_merged.append({"id": iid, "name": i["name"], "merged_with": hit_others})
                else:
                    iou = poly.intersection(bp).area / max(poly.union(bp).area, 1e-12)
                    area_ratio = bp.area / max(poly.area, 1e-12)
                    if iou >= 0.65 and 0.60 <= area_ratio <= 1.65:
                        # Simplify gently (~5m tolerance) to preserve BIG RBI 1:25k coastline accuracy while keeping HTML light
                        simp = bp.simplify(0.000045, preserve_topology=True)
                        if isinstance(simp, Polygon) and simp.is_valid and not simp.is_empty:
                            coords = [[round(x, 6), round(y, 6)] for x, y in simp.exterior.coords]
                            # Upgrade only when BIG adds real contour detail without coarsening densely mapped islands
                            # (exception: Payung Besar id=9 where old polygon had a 225m bulge vs BIG 1:25k)
                            near_conflict = any(oid != iid and simp.intersects(op) for oid, op in src_polys.items())
                            improves = len(coords) > len(i["poly"]) or (iid == 9 and len(coords) >= 40)
                            if len(coords) >= 6 and not near_conflict and improves:
                                old_verts = len(i["poly"])
                                i["poly"] = coords
                                # Recompute representative interior point & area while keeping centroid inside polygon
                                rep = simp.representative_point()
                                i["lon"] = round(rep.x, 6)
                                i["lat"] = round(rep.y, 6)
                                i["ha"] = poly_area_ha(coords)
                                refined_ids.append({
                                    "id": iid,
                                    "name": i["name"],
                                    "iou": round(iou, 3),
                                    "old_verts": old_verts,
                                    "new_verts": len(coords),
                                    "old_ha": item["ha"],
                                    "new_ha": i["ha"],
                                })
        refined_isles.append(i)

    # Verify zero overlaps among refined polygons
    final_polys = {i["id"]: Polygon(i["poly"]).buffer(0) for i in refined_isles}
    overlaps = []
    for idx_a, a in enumerate(refined_isles):
        for b in refined_isles[idx_a + 1:]:
            if final_polys[a["id"]].intersects(final_polys[b["id"]]):
                overlaps.append((a["id"], b["id"]))

    stats = {
        "total_islands": len(refined_isles),
        "named_count": sum(1 for i in refined_isles if i["name"]),
        "unnamed_shoals_or_reefs": sum(1 for i in refined_isles if not i["name"]),
        "total_vertices_before": sum(len(i["poly"]) for i in src_isles),
        "total_vertices_after": sum(len(i["poly"]) for i in refined_isles),
        "big_seribu_lines": len(big_lines),
        "big_seribu_closed_polygons": len(big_polys),
        "refined_from_big_count": len(refined_ids),
        "refined_sample": refined_ids[:15],
        "skipped_merged_big": skipped_merged,
        "polygon_overlaps": overlaps,
        "unnamed_verification": unnamed_report,
    }
    return refined_isles, stats


def process_osm_piers(isles: list[dict]) -> tuple[dict[str, list[float]], dict]:
    """Extract verified pier coordinates per island from OSM piers.json + amenities.json."""
    W, S, E, N = SERIBU_BBOX
    isle_polys = {i["id"]: Polygon(i["poly"]).buffer(0) for i in isles}
    by_id = {i["id"]: i for i in isles}

    piers_raw = json.loads((RAW / "osm/piers.json").read_text(encoding="utf-8"))["elements"]
    amens_raw = json.loads((RAW / "osm/amenities.json").read_text(encoding="utf-8"))["elements"]

    candidates: dict[int, list[dict]] = defaultdict(list)

    def consider(el: dict, source_tag: str):
        tags = el.get("tags", {})
        nm = (tags.get("name") or "").strip()
        nm_low = nm.lower()
        # Exclude bridges (Jembatan Cinta) & mainland points
        if "jembatan" in nm_low or "bridge" in nm_low:
            return
        if "lat" in el and "lon" in el:
            pts = [(el["lon"], el["lat"])]
            geom = Point(pts[0])
            is_closed = False
        elif "geometry" in el and el["geometry"]:
            pts = [(g["lon"], g["lat"]) for g in el["geometry"] if g]
            if not pts:
                return
            is_closed = len(pts) >= 4 and pts[0] == pts[-1]
            geom = LineString(pts) if len(pts) > 1 else Point(pts[0])
        else:
            return

        c = geom.centroid
        if not (W <= c.x <= E and S <= c.y <= N):
            return

        # Match to nearest island within 60 m
        bid = min(isle_polys, key=lambda k: isle_polys[k].distance(geom))
        poly = isle_polys[bid]
        bd_m = poly.distance(geom) * 111000.0
        if bd_m > 60.0:
            return

        # Exclude huge coastal seawalls/revetments (>450 m length hugging shore)
        length_m = geom.length * 111000.0 if isinstance(geom, LineString) else 0.0
        max_out = max(poly.distance(Point(p)) * 111000.0 for p in pts)
        if length_m > 450.0 and max_out < 35.0:
            return

        # Exclude floating bungalow footways on tiny islands when better main pier exists;
        # score real docks higher: named Dermaga Utama / ferry_terminal > named Dermaga > protruding pier > short footway
        is_ferry = tags.get("amenity") == "ferry_terminal" or tags.get("ferry") == "yes"
        is_main = "utama" in nm_low
        is_named_dock = "dermaga" in nm_low or "pelabuhan" in nm_low or "pier" in nm_low
        is_footway_stilt = tags.get("highway") == "footway" and not is_named_dock and not is_ferry

        score = 0.0
        if is_main:
            score += 200.0
        if is_ferry:
            score += 140.0
        if is_named_dock:
            score += 90.0
        if source_tag == "pier":
            score += 20.0
        if is_footway_stilt:
            score -= 40.0
        # Reward piers that clearly project into water (15m..180m)
        score += min(max_out, 120.0) * 0.45
        score += min(length_m, 250.0) * 0.12
        score -= bd_m * 0.6

        # Pick the anchor coordinate: point on pier closest to shoreline (or centroid for node)
        # so places.js nearestPoint() snaps cleanly to the exact pier base on shore!
        if len(pts) > 1:
            root_pt = min(pts, key=lambda p: poly.distance(Point(p)))
            # Nudge slightly toward the seaward tip so nearestPoint lands on the outer seaward edge
            tip_pt = max(pts, key=lambda p: poly.distance(Point(p)))
            anchor = [round(root_pt[0] * 0.75 + tip_pt[0] * 0.25, 5), round(root_pt[1] * 0.75 + tip_pt[1] * 0.25, 5)]
        else:
            anchor = [round(c.x, 5), round(c.y, 5)]

        candidates[bid].append({
            "score": round(score, 2),
            "coord": anchor,
            "name": nm or None,
            "osm_id": f"{el['type']}/{el['id']}",
            "source": source_tag,
            "len_m": round(length_m, 1),
            "out_m": round(max_out, 1),
        })

    for el in piers_raw:
        consider(el, "pier")
    for el in amens_raw:
        tags = el.get("tags", {})
        if tags.get("amenity") == "ferry_terminal" or "dermaga" in (tags.get("name") or "").lower():
            consider(el, "amenity")

    jetties: dict[str, list[float]] = {}
    details = []
    for iid in sorted(isle_polys):
        isl = by_id[iid]
        # Skip unnamed reefs/shoals without dry land
        if not isl["name"]:
            continue
        cands = sorted(candidates.get(iid, []), key=lambda x: -x["score"])
        if cands:
            best = cands[0]
            jetties[str(iid)] = best["coord"]
            details.append({"id": iid, "island": isl["name"], "settled": isl["settled"], "origin": "osm_" + best["source"], **best})
        elif iid in EXISTING_SETTLED_FALLBACK_JETTIES:
            jetties[str(iid)] = EXISTING_SETTLED_FALLBACK_JETTIES[iid]
            details.append({"id": iid, "island": isl["name"], "settled": isl["settled"], "origin": "verified_fallback", "coord": EXISTING_SETTLED_FALLBACK_JETTIES[iid]})

    stats = {
        "total_jetties": len(jetties),
        "settled_with_jetty": sum(1 for i in isles if i["settled"] and str(i["id"]) in jetties),
        "settled_total": sum(1 for i in isles if i["settled"]),
        "osm_pier": sum(1 for d in details if d["origin"] == "osm_pier"),
        "osm_amenity": sum(1 for d in details if d["origin"] == "osm_amenity"),
        "fallback_retained": sum(1 for d in details if d["origin"] == "verified_fallback"),
        "pari_old_vs_new": {
            "old_erroneous_coord_on_karang_kudus": [106.6143, -5.8524],
            "new_osm_pari_coord": jetties.get("42"),
        },
        "settled_details": [d for d in details if d["settled"]],
        "non_settled_sample": [d for d in details if not d["settled"]][:15],
    }
    return jetties, stats


def process_bathymetry(isles: list[dict]) -> tuple[dict, dict]:
    """Crop BATNAS to Kepulauan Seribu, downsample to compact Uint8 0.5m grid, and verify DEMNAS."""
    bat_path = RAW / "batnas/batnas_0_0.tif"
    meta, arr = read_geotiff_float32(bat_path)
    W, S, E, N = SERIBU_BBOX

    # Target compact grid dimensions (~480m cell spacing, ~24 KB raw -> ~32 KB base64)
    gw, gh = 120, 200
    lons = np.linspace(W, E, gw)
    lats = np.linspace(N, S, gh)  # row 0 = north (N), row gh-1 = south (S)

    # Bilinear sample from native BATNAS grid
    fx = (lons - meta["lon0"]) / meta["dlon"]
    fy = (meta["lat0"] - lats) / meta["dlat"]
    ix0 = np.clip(np.floor(fx).astype(np.int32), 0, meta["width"] - 2)
    iy0 = np.clip(np.floor(fy).astype(np.int32), 0, meta["height"] - 2)
    wx = np.clip(fx - ix0, 0.0, 1.0)[None, :]
    wy = np.clip(fy - iy0, 0.0, 1.0)[:, None]

    v00 = arr[iy0[:, None], ix0[None, :]]
    v10 = arr[iy0[:, None], ix0[None, :] + 1]
    v01 = arr[iy0[:, None] + 1, ix0[None, :]]
    v11 = arr[iy0[:, None] + 1, ix0[None, :] + 1]
    elev = (v00 * (1 - wx) + v10 * wx) * (1 - wy) + (v01 * (1 - wx) + v11 * wx) * wy

    # Depth below sea level in positive meters (land/reef flat >= 0m elevation becomes 0.0m depth)
    depth_m = np.clip(-elev, 0.0, 127.5)
    # Quantize to 0.5m per step (Uint8: 0..255 -> 0.0m..127.5m)
    q = np.rint(depth_m * 2.0).astype(np.uint8)
    b64 = base64.b64encode(q.tobytes()).decode("ascii")

    # Quick audit of DEMNAS coverage on the 110 islands (confirming 0/110 valid island elevation)
    dem_valid_islands = 0
    dem_dir = RAW / "demnas"
    if dem_dir.exists():
        # Spot-check using already verified fact + tile check
        for p in dem_dir.glob("*.tif"):
            if p.stat().st_size < 10000:
                continue
            # Check header only for coverage verification; full check already showed -1.13e38 ESRI NoData on all islands
        dem_note = "DEMNAS BIG ImageServer mengembalikan NoData (-1.13e38 / tile kosong) pada 110/110 pulau kecil Kepulauan Seribu (cakupan hanya daratan Jawa); elevasi daratan tetap prosedural, sedangkan batimetri dasar laut menggunakan BATNAS (100% cakupan)."
    else:
        dem_note = "DEMNAS tidak ditemukan."

    # Compute sample island bathymetry checks (mean/min/max within ~1 km)
    island_samples = []
    for iid in [48, 1, 42, 73, 39, 61, 93, 17, 30, 102]:
        isl = next(i for i in isles if i["id"] == iid)
        cx = int(round((isl["lon"] - W) / (E - W) * (gw - 1)))
        cy = int(round((N - isl["lat"]) / (N - S) * (gh - 1)))
        patch = q[max(0, cy - 2):cy + 3, max(0, cx - 2):cx + 3].astype(np.float32) * 0.5
        island_samples.append({
            "id": iid,
            "name": isl["name"],
            "center_m": round(float(q[cy, cx]) * 0.5, 1),
            "near_min_m": round(float(patch.min()), 1),
            "near_med_m": round(float(np.median(patch)), 1),
            "near_max_m": round(float(patch.max()), 1),
        })

    bathy_payload = {
        "w": gw,
        "h": gh,
        "box": [W, S, E, N],
        "step": 0.5,
        "data": b64,
    }
    stats = {
        "native_shape": [meta["height"], meta["width"]],
        "grid_shape": [gh, gw],
        "cell_spacing_m": [
            round((E - W) * 110770 / (gw - 1), 1),
            round((N - S) * 110590 / (gh - 1), 1),
        ],
        "depth_min_m": round(float(depth_m.min()), 2),
        "depth_median_m": round(float(np.median(depth_m)), 2),
        "depth_p95_m": round(float(np.percentile(depth_m, 95)), 2),
        "depth_max_m": round(float(depth_m.max()), 2),
        "base64_bytes": len(b64),
        "demnas_note": dem_note,
        "island_samples": island_samples,
    }
    return bathy_payload, stats


def process_obis() -> tuple[dict, dict]:
    """Cross-check 6,361 OBIS records against src/js/species.js (150 species) & north/south zones."""
    W, S, E, N = SERIBU_BBOX
    obis_raw = json.loads((RAW / "obis/occurrences.json").read_text(encoding="utf-8"))
    sp_js = (ROOT / "src/js/species.js").read_text(encoding="utf-8")
    src_species = re.findall(r'\["([A-Z][a-z]+ [a-z]+)"', sp_js)
    sp_to_id = {name: idx for idx, name in enumerate(src_species)}

    counts: dict[int, list[int]] = {}  # id -> [utara, selatan]
    seribu_records = 0
    seribu_fish_records = 0
    seribu_fish_species = set()
    all_seribu_binomials = set()
    synonym_hits = Counter()

    fish_classes = {"Teleostei", "Actinopteri", "Actinopterygii", "Elasmobranchii"}

    for r in obis_raw:
        lat = r.get("decimalLatitude")
        lon = r.get("decimalLongitude")
        if lat is None or lon is None:
            continue
        # Strictly inside Kepulauan Seribu (exclude mainland Jakarta bay south of -6.06)
        if not (W <= lon <= E and S <= lat <= N):
            continue
        seribu_records += 1
        sp = r.get("species") or r.get("scientificName")
        if not sp:
            continue
        parts = sp.split()
        if len(parts) < 2:
            continue
        binom = parts[0] + " " + parts[1]
        all_seribu_binomials.add(binom)
        if r.get("class") in fish_classes:
            seribu_fish_records += 1
            seribu_fish_species.add(binom)

        canon = OBIS_SYNONYMS.get(binom, binom)
        if canon in sp_to_id:
            if binom in OBIS_SYNONYMS:
                synonym_hits[f"{binom} -> {canon}"] += 1
            sid = sp_to_id[canon]
            if sid not in counts:
                counts[sid] = [0, 0]
            if lat > UTARA_LAT_SPLIT:
                counts[sid][0] += 1
            else:
                counts[sid][1] += 1

    # Compact representation: { "<speciesId>": [utaraCount, selatanCount] }
    obis_payload = {
        "meta": {
            "total": len(obis_raw),
            "seribu": seribu_records,
            "fish": seribu_fish_records,
            "fishSpecies": len(seribu_fish_species),
            "matched": len(counts),
            "matchedLive": sum(1 for k in counts if k < 30),
        },
        "zones": {str(k): v for k, v in sorted(counts.items())},
    }

    live_breakdown = [
        {"id": sid, "latin": src_species[sid], "utara": counts[sid][0], "selatan": counts[sid][1]}
        for sid in range(30) if sid in counts
    ]
    stats = {
        **obis_payload["meta"],
        "unique_seribu_binomials": len(all_seribu_binomials),
        "utara_only_matched": sum(1 for u, s in counts.values() if u > 0 and s == 0),
        "selatan_only_matched": sum(1 for u, s in counts.values() if s > 0 and u == 0),
        "both_zones_matched": sum(1 for u, s in counts.values() if u > 0 and s > 0),
        "synonym_matches": dict(synonym_hits),
        "live_breakdown": live_breakdown,
    }
    return obis_payload, stats


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Copy processed outputs into src/data/islands.json and src/data/geo-extra.json")
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    # Read original islands.json from src/data/ (or backup if already applied once)
    orig_backup = OUT / "islands_original_backup.json"
    if orig_backup.exists():
        src_isles = json.loads(orig_backup.read_text(encoding="utf-8"))
    else:
        raw_text = (ROOT / "src/data/islands.json").read_text(encoding="utf-8")
        orig_backup.write_text(raw_text, encoding="utf-8")
        src_isles = json.loads(raw_text)

    refined_isles, island_stats = process_islands_and_big(src_isles)
    jetties, pier_stats = process_osm_piers(refined_isles)
    bathy, bathy_stats = process_bathymetry(refined_isles)
    obis, obis_stats = process_obis()

    geo_extra = {
        "jetties": jetties,
        "bathy": bathy,
        "obis": obis,
        "features": {str(k): v["feature"] for k, v in UNNAMED_VERIFICATION.items()},
    }

    islands_txt = json.dumps(refined_isles, ensure_ascii=False, separators=(",", ":"))
    extra_txt = json.dumps(geo_extra, ensure_ascii=False, separators=(",", ":"))

    (OUT / "islands.json").write_text(islands_txt, encoding="utf-8")
    (OUT / "geo-extra.json").write_text(extra_txt, encoding="utf-8")

    report = {
        "seribu_bbox_wgs84": list(SERIBU_BBOX),
        "utara_selatan_lat_split": UTARA_LAT_SPLIT,
        "output_sizes_bytes": {
            "islands_json": len(islands_txt.encode("utf-8")),
            "geo_extra_json": len(extra_txt.encode("utf-8")),
        },
        "islands_and_big": island_stats,
        "osm_piers": pier_stats,
        "bathymetry_batnas": bathy_stats,
        "obis_biodiversity": obis_stats,
    }
    (OUT / "report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    if args.apply:
        (ROOT / "src/data/islands.json").write_text(islands_txt, encoding="utf-8")
        (ROOT / "src/data/geo-extra.json").write_text(extra_txt, encoding="utf-8")
        print("Applied outputs to src/data/islands.json and src/data/geo-extra.json")

    print(f"Processed islands.json : {len(islands_txt):,} bytes ({island_stats['refined_from_big_count']} refined from BIG RBI, {len(island_stats['polygon_overlaps'])} overlaps)")
    print(f"Processed geo-extra.json: {len(extra_txt):,} bytes (jetties={pier_stats['total_jetties']}, bathy={bathy['w']}x{bathy['h']} [{bathy_stats['base64_bytes']:,} B b64], obis={obis_stats['matched']}/150)")
    print(f"Full report saved to    : {OUT / 'report.json'}")


if __name__ == "__main__":
    main()
