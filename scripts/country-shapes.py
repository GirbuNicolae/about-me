# Simplifies the Moldova, Romania and Belgium outlines from Natural Earth (ne_50m_admin_0_countries.geojson,
# public domain) for src/game/levels/countryShapes.ts: python3 scripts/country-shapes.py <geojson>

import json, math, sys
d = json.load(open(sys.argv[1]))
def dp(pts, eps):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy) or 1e-9
    best, idx = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        dist = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L
        if dist > best: best, idx = dist, i
    if best > eps:
        return dp(pts[:idx + 1], eps)[:-1] + dp(pts[idx:], eps)
    return [pts[0], pts[-1]]
out = {}
for f in d['features']:
    n = f['properties']['NAME']
    if n not in ('Moldova', 'Romania', 'Belgium'): continue
    ring = f['geometry']['coordinates'][0]
    lat0 = sum(p[1] for p in ring) / len(ring)
    k = math.cos(math.radians(lat0))
    pts = [(lon * k, -lat) for lon, lat in ring]  # x east, z south (north = -z)
    xs = [p[0] for p in pts]; zs = [p[1] for p in pts]
    w = max(xs) - min(xs)
    cx = (max(xs) + min(xs)) / 2; cz = (max(zs) + min(zs)) / 2
    norm = [((x - cx) / w, (z - cz) / w) for x, z in pts]  # width 1, centred
    ring2 = norm[:-1]
    far = max(range(len(ring2)), key=lambda i: math.hypot(ring2[i][0] - ring2[0][0], ring2[i][1] - ring2[0][1]))
    a = dp(ring2[:far + 1], 0.006)
    b = dp(ring2[far:] + [ring2[0]], 0.006)
    simp = a[:-1] + b[:-1]
    out[n] = [[round(x, 3), round(z, 3)] for x, z in simp]
    print(n, len(simp), 'depth/width', round((max(zs) - min(zs)) / w, 2), file=sys.stderr)
print(json.dumps(out))
