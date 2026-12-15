"""Build independent, quantized island chunks for the offline Three.js bundle.

Coordinates are metre offsets from each bounding box centre, X east + Z south.
Keep the local map projection in sync with geo.js and the baked coastline atlas.
Input: Overpass JSON, © OpenStreetMap contributors, ODbL 1.0.
"""
import argparse
import base64
import heapq
import json
import math
import struct
from collections import Counter, defaultdict
from pathlib import Path

from shapely import STRtree, get_parts, line_merge, union_all
from shapely.geometry import LineString, Point, Polygon

ROOT = Path(__file__).resolve().parent
SRC = ROOT.parent / "src" / "data"
RAW = ROOT / "raw" / "osm"
X, Z = 110770, -110590
# Midpoints of opposing edges, audited on the named pier ways. Preserve the
# lateral arms instead of treating the perimeter of a deck as a walking path.
DECKS = {
    48: (525581230, 18, [[(1, 2), (6, 10)], [(6, 10), (7, 9)], [(0, 13), (14, 16)]]),
    40: (884693269, 17, [[(0, 12), (1, 11), (6, 9)], [(7, 8), (4, 5)]]),
    1: (1076729245, 11, [[(3, 5), (2, 9)], [(0, 1), (7, 8)]]),
    93: (1594206968, 9, [[(0, 7), (1, 6)], [(2, 3), (4, 5)]]),
    42: (440351249, 7, [[(1, 1), (2, 5)], [(2, 5), (3, 4)]]),
}
LINKS = {438010857: (1, 94), 525594677: (40, 61)}


def grid(lon, lat):
    return (lon - 106.61) * X, (lat + 5.66) * Z


def lines(g):
    return [s for s in get_parts(g) if s.geom_type == "LineString" and s.length > 3]


def spine(paths):
    """Two shortest-path sweeps on each connected road network."""
    graph = defaultdict(dict)
    for line in paths:
        for a, b in zip(line, line[1:]):
            graph[a][b] = graph[b][a] = math.dist(a, b)

    def sweep(start):
        dist, back, queue = {start: 0}, {}, [(0, start)]
        while queue:
            d, u = heapq.heappop(queue)
            if d > dist[u]:
                continue
            for v, w in graph[u].items():
                if d + w < dist.get(v, math.inf):
                    back[v], dist[v] = u, d + w
                    heapq.heappush(queue, (d + w, v))
        return max(dist, key=dist.get), dist, back

    best, result, seen = 0, [], set()
    for node in graph:
        if node in seen:
            continue
        end, dist, _ = sweep(node)
        seen.update(dist)
        p, dist, back = sweep(end)
        if dist[p] > best:
            best, result = dist[p], [p]
            while p != end:
                p = back[p]
                result.append(p)
    return result


def deck_axis(i, way, g, land):
    pts = list(g.coords)
    if i in DECKS:
        key, n, pairs = DECKS[i]
        if way == key and len(pts) == n:
            return [[tuple((u + v) / 2 for u, v in zip(pts[a], pts[b])) for a, b in row] for row in pairs]
    if g.length > 520:
        return []
    if g.is_closed:
        # Generic elongated platforms: intersect their principal axis with
        # the footprint. Short or ambiguous decks retain the point fallback.
        poly = Polygon(pts).buffer(0)
        if poly.area < 12:
            return []
        corners = list(poly.minimum_rotated_rectangle.exterior.coords)
        sides = sorted(zip(corners, corners[1:]), key=lambda ab: math.dist(*ab))
        if math.dist(*sides[-1]) < math.dist(*sides[0]) * 1.6:
            return []
        axis = LineString([LineString(pair).centroid for pair in sides[:2]])
        spans = lines(poly.intersection(axis))
        if not spans:
            return []
        g = max(spans, key=lambda s: s.length)
    pts = list(g.simplify(1.7).coords)
    if land.distance(Point(pts[-1])) < land.distance(Point(pts[0])):
        pts.reverse()
    if g.length < 19 or land.distance(Point(pts[0])) > 42 or land.distance(Point(pts[-1])) < 6:
        return []
    return [pts]


def generate():
    islands = json.loads((SRC / "islands.json").read_text(encoding="utf8"))
    ports = json.loads((SRC / "geo-extra.json").read_text(encoding="utf8"))["jetties"]
    polygons = [Polygon([grid(*p) for p in i["poly"]]).buffer(0) for i in islands]
    tree = STRtree(polygons)
    centers = {}
    for i, shape in enumerate(polygons, 1):
        x, z, u, v = shape.bounds
        centers[i] = ((x + u) / 2, (z + v) / 2)

    def local(i, p):
        x, z = centers[i]
        return round(p[0] - x), round(p[1] - z)

    def path(i, pts):
        row = []
        for p in pts:
            q = local(i, p)
            if not row or row[-1] != q:
                row.append(q)
        return row

    data = defaultdict(dict)
    candidates, roads, houses = defaultdict(list), defaultdict(list), defaultdict(bytearray)
    way_ids, counts = {}, Counter()
    for source in ["piers", "roads", "natural", "landuse", "amenities", "tourism", "buildings"]:
        elements = json.loads((RAW / (source + ".json")).read_bytes())["elements"]
        for el in elements:
            raw = el.get("geometry", [el])
            if not raw or not raw[0] or raw[0].get("lat", -90) < -6.05:
                continue
            pts = [grid(p["lon"], p["lat"]) for p in raw if p and "lon" in p]
            if not pts:
                continue
            way, t = el["id"], el.get("tags", {})
            g = LineString(pts) if len(pts) > 1 else Point(pts[0])
            if way in LINKS and source in ("roads", "piers"):
                a, b = LINKS[way]
                s = list(g.simplify(2).coords)
                if polygons[a-1].distance(Point(s[-1])) < polygons[a-1].distance(Point(s[0])):
                    s.reverse()
                for k, other, row in [(a, b, s), (b, a, s[::-1])]:
                    data[k]["link"] = path(k, row)
                    data[k]["to"] = other
                continue
            k = tree.nearest(g)
            land, i = polygons[k], int(k) + 1
            if land.distance(g) > (120 if source == "natural" else 60):
                continue
            settled = islands[k]["settled"]
            name = t.get("name", "").strip()
            if source == "piers":
                if str(i) not in ports or g.geom_type != "LineString" or "jembatan" in name.lower():
                    continue
                rows = deck_axis(i, way, g, land)
                if not rows:
                    continue
                anchor = Point(grid(*ports[str(i)]))
                score = (way == DECKS.get(i, (None,))[0], min(120, LineString(rows[0]).length) - g.distance(anchor))
                candidates[i].append((score, way, rows))
            elif source == "roads":
                if not settled or g.geom_type != "LineString" or t.get("man_made") == "pier":
                    continue
                for line in lines(g.intersection(land.buffer(-1.5))):
                    if line.length >= 7:
                        roads[i].append(line)
            elif source in ("natural", "landuse"):
                tag = t.get("wetland") or t.get(source)
                if tag not in ("mangrove", "beach", "residential", "aquaculture", "reef") or not g.is_closed:
                    continue
                ring = path(i, g.simplify(3.5).coords)
                if len(ring) < 4:
                    continue
                data[i].setdefault("zones", []).append([tag, ring])
                counts[tag] += 1
                if tag == "beach" and name:
                    data[i].setdefault("poi", []).append(["beach", *local(i, g.centroid.coords[0]), name])
            else:
                point = Polygon(pts).centroid if g.is_closed and len(pts) >= 4 else g.centroid
                pos = local(i, point.coords[0])
                kind = None
                if "penangkaran penyu" in name.lower():
                    kind = "turtle"
                elif "masjid" in name.lower() or t.get("building") == "mosque" and not name:
                    kind = "mosque"
                elif source == "tourism" and (name or t.get("tourism") == "chalet"):
                    kind = "lodge" if t["tourism"] in ("hotel", "guest_house", "chalet") else "sight"
                if kind:
                    poi = data[i].setdefault("poi", [])
                    if not any(a == kind and math.dist((x, z), pos) < 14 for a, x, z, _ in poi):
                        poi.append([kind, *pos, name or ("Masjid" if kind == "mosque" else "Pondok wisata")])
                    continue
                if source != "buildings" or not g.is_closed or not land.covers(point):
                    continue
                poly = Polygon(pts)
                if not 17 <= poly.area <= 1700:
                    continue
                box = list(poly.minimum_rotated_rectangle.exterior.coords)
                w, h = math.dist(box[0], box[1]), math.dist(box[1], box[2])
                if min(w, h) < 2.5:
                    continue
                angle = math.atan2(box[1][1]-box[0][1], box[1][0]-box[0][0]) % math.pi
                # 7 bytes per house: two signed metres, two half-metre
                # dimensions, and one half-turn bearing.
                houses[i].extend(struct.pack("<hhBBB", *pos, min(255, round(w*2)), min(255, round(h*2)), round(angle*255/math.pi)))
        del elements
    for i, options in candidates.items():
        _, way, rows = max(options)
        data[i]["pier"] = [path(i, row) for row in rows]
        way_ids[i] = way
    for i, network in roads.items():
        paths = [path(i, s.simplify(2.7).coords) for s in lines(line_merge(union_all(network)))]
        paths = [s for s in paths if len(s) > 1]
        if paths:
            data[i]["roads"] = paths
            data[i]["main"] = spine(paths)
    for i, block in houses.items():
        data[i]["houses"] = base64.b64encode(block).decode("ascii")
    for i in islands:
        if i["settled"] and not data[i["id"]].get("main"):
            raise ValueError("Missing road network for " + i["name"])
    report = dict(pier_ways=way_ids, roads={i: len(data[i]["roads"]) for i in roads},
                  houses={i: len(v)//7 for i,v in houses.items()}, zones=counts,
                  poi=Counter(p[0] for v in data.values() for p in v.get("poi", [])))
    # Auditable offline index. Rendering computes the same origin directly
    # from the coastline, so the HTML does not need a second copy of the index.
    index = []
    for island in islands:
        i = island["id"]
        x, z = centers[i]
        radius = max(math.dist((x, z), grid(*p)) for p in island["poly"])
        index.append({
            "id": i, "name": island["name"], "x": round(x * .128, 4),
            "z": round(z * .128, 4), "radius": round(radius * .128, 4),
            "chunk": f"src/data/island-detail.json#/{i}" if i in data else None,
            "pier": "way" if i in way_ids else "point" if str(i) in ports else None,
        })
    return data, report, index


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Write src/data/island-detail.json")
    args = parser.parse_args()
    chunks, report, index = generate()
    packed = json.dumps(chunks, separators=(",", ":"), ensure_ascii=False, sort_keys=True)
    out = ROOT / "processed"
    out.mkdir(exist_ok=True)
    (out / "detail-report.json").write_text(json.dumps(report, indent=2, sort_keys=True), encoding="utf8")
    (out / "islands_metadata.json").write_text(json.dumps(index, indent=2, ensure_ascii=False), encoding="utf8")
    (SRC if args.apply else out).joinpath("island-detail.json").write_text(packed, encoding="utf8")
    print(f"{len(packed.encode())} bytes | {len(report['pier_ways'])} pier ways | {len(report['roads'])} street networks | {sum(report['houses'].values())} buildings")
    print(report["poi"], report["zones"])
