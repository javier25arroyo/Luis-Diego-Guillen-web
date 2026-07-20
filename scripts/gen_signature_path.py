#!/usr/bin/env python3
"""Genera firmaTrazo.svg a partir de firmaClara.svg (silueta autotrace).
Produce un path de trazo único (stroke) con orden de dibujado natural
para animar 'firma en el momento' con stroke-dashoffset."""
import re, math, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
SRC = os.path.join(ROOT, 'public', 'assets', 'firma', 'firmaClara.svg')
OUT = os.path.join(ROOT, 'public', 'assets', 'firma', 'firmaTrazo.svg')
TS_OUT = os.path.join(ROOT, 'src', 'components', 'signaturePath.ts')


def parse_subpaths(d):
    """Parsea el path d y devuelve subpaths con todos sus puntos muestreados."""
    toks = re.findall(r'([MLCmlczZ])\s*((?:-?\d+(?:\.\d+)?[\s,]*)*)', d)
    subs = []
    segs = []
    cxv = cyv = 0.0
    sx = sy = 0.0
    opened = False

    def nums(s):
        return [float(x) for x in re.split(r'[\s,]+', s.strip()) if x != '']

    def flush():
        pts = []
        for s in segs:
            for k in range(0, 21):
                t = k / 20
                u = 1 - t
                X = u**3 * s[0][0] + 3 * u * u * t * s[1][0] + 3 * u * t * t * s[2][0] + t**3 * s[3][0]
                Y = u**3 * s[0][1] + 3 * u * u * t * s[1][1] + 3 * u * t * t * s[2][1] + t**3 * s[3][1]
                pts.append((X, Y))
        subs.append(pts)
        segs.clear()

    for cmd, arg in toks:
        A = nums(arg)
        n = len(A)
        if cmd == 'M':
            if opened:
                flush()
            opened = True
            cxv, cyv = A[0], A[1]
            sx, sy = cxv, cyv
            for i in range(3, n, 2):
                p0 = (cxv, cyv)
                cxv, cyv = A[i - 1], A[i]
                segs.append((p0, (cxv, cyv), (cxv, cyv), (cxv, cyv)))
        elif cmd == 'm':
            if opened:
                flush()
            opened = True
            cxv += A[0]
            cyv += A[1]
            sx, sy = cxv, cyv
            for i in range(3, n, 2):
                p0 = (cxv, cyv)
                cxv += A[i - 1]
                cyv += A[i]
                segs.append((p0, (cxv, cyv), (cxv, cyv), (cxv, cyv)))
        elif cmd == 'L':
            for i in range(0, n, 2):
                p0 = (cxv, cyv)
                cxv, cyv = A[i], A[i + 1]
                segs.append((p0, (cxv, cyv), (cxv, cyv), (cxv, cyv)))
        elif cmd == 'l':
            for i in range(0, n, 2):
                p0 = (cxv, cyv)
                cxv += A[i]
                cyv += A[i + 1]
                segs.append((p0, (cxv, cyv), (cxv, cyv), (cxv, cyv)))
        elif cmd == 'C':
            for i in range(0, n, 6):
                p0 = (cxv, cyv)
                segs.append((p0, (A[i], A[i + 1]), (A[i + 2], A[i + 3]), (A[i + 4], A[i + 5])))
                cxv, cyv = A[i + 4], A[i + 5]
        elif cmd == 'c':
            for i in range(0, n, 6):
                p0 = (cxv, cyv)
                segs.append((p0, (cxv + A[i], cyv + A[i + 1]), (cxv + A[i + 2], cyv + A[i + 3]), (cxv + A[i + 4], cyv + A[i + 5])))
                cxv += A[i + 4]
                cyv += A[i + 5]
        elif cmd in ('z', 'Z'):
            if (cxv, cyv) != (sx, sy):
                segs.append(((cxv, cyv), (sx, sy), (sx, sy), (sx, sy)))
            flush()
            opened = False
    if opened:
        flush()
    return subs


def skeleton(sub, samples=20):
    """Esqueleto de un subpath cerrado via midpoint-opuesto, suavizado."""
    n = len(sub)
    if n < 8:
        return [(sum(p[0] for p in sub) / n, sum(p[1] for p in sub) / n)]
    skel = []
    step = max(1, n // (2 * samples))
    for i in range(0, n // 2, step):
        j = (i + n // 2) % n
        skel.append(((sub[i][0] + sub[j][0]) / 2, (sub[i][1] + sub[j][1]) / 2))
    smooth = []
    L = len(skel)
    for i in range(L):
        a = skel[(i - 1) % L]
        b = skel[i]
        c = skel[(i + 1) % L]
        smooth.append(((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3))
    return smooth


def order_subpaths(skels):
    """Orden de escritura natural via nearest-neighbour."""
    start = min(skels, key=lambda s: (s['p0'][0] + (10370 - s['p0'][1]) * 0.3))
    order = []
    remaining = list(skels)
    cur = start
    remaining.remove(cur)
    order.append(cur)
    while remaining:
        best = None
        bd = 1e18
        bp = None
        for s in remaining:
            for endp in (s['p0'], s['p1']):
                dd = math.hypot(endp[0] - cur['p1'][0], endp[1] - cur['p1'][1])
                if dd < bd:
                    bd = dd
                    best = s
                    bp = endp
        if bp == best['p1']:
            best['pts'] = best['pts'][::-1]
        order.append(best)
        cur = best
        remaining.remove(best)
    return order


def main():
    with open(SRC) as f:
        svg = f.read()
    d = re.search(r'd="([^"]+)"', svg).group(1)
    d = re.sub(r'\s+', ' ', d).strip()
    subs = parse_subpaths(d)
    skels = []
    for i, s in enumerate(subs):
        if i == 0:
            continue
        xs = [p[0] for p in s]
        ys = [p[1] for p in s]
        sk = skeleton(s)
        skels.append({
            'id': i, 'cx': sum(xs) / len(s), 'cy': sum(ys) / len(s),
            'pts': sk, 'p0': sk[0], 'p1': sk[-1],
        })
    order = order_subpaths(skels)

    def tr(p):
        return (p[0] * 0.1, 1037.0 - p[1] * 0.1)

    path_parts = []
    prev_end = None
    LIFT = 120
    for s in order:
        ptsT = [tr(p) for p in s['pts']]
        if not ptsT:
            continue
        start_pt = ptsT[0]
        if prev_end is None or math.hypot(start_pt[0] - prev_end[0], start_pt[1] - prev_end[1]) > LIFT:
            path_parts.append(f"M{start_pt[0]:.1f} {start_pt[1]:.1f}")
        else:
            path_parts.append(f"L{start_pt[0]:.1f} {start_pt[1]:.1f}")
        for i in range(1, len(ptsT)):
            path_parts.append(f"L{ptsT[i][0]:.1f} {ptsT[i][1]:.1f}")
        prev_end = ptsT[-1]

    path_d = ' '.join(path_parts)

    # Escribir SVG de trazo
    svg_out = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1517 1037" '
        'preserveAspectRatio="xMidYMid meet">\n'
        f'  <path d="{path_d}" fill="none" stroke="currentColor" '
        'stroke-width="22" stroke-linecap="round" stroke-linejoin="round" '
        'vector-effect="non-scaling-stroke" pathLength="1000"/>\n'
        '</svg>\n'
    )
    with open(OUT, 'w') as f:
        f.write(svg_out)
    print(f'Generado {OUT} ({len(path_d)} chars)')

    # Escribir TS export para el componente
    ts_out = (
        '// AUTOGENERADO por scripts/gen_signature_path.py\n'
        '// NO EDITAR A MANO. Ejecuta: python3 scripts/gen_signature_path.py\n'
        f'export const SIGNATURE_PATH =\n'
        f'  {chr(96)}{path_d}{chr(96)}\n'
    )
    with open(TS_OUT, 'w') as f:
        f.write(ts_out)
    print(f'Generado {TS_OUT}')


if __name__ == '__main__':
    main()
