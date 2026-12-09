"""Mini trazador de rayos en numpy para habitaciones hechas de cajas (y esferas).
Coordenadas en metros: x = ancho (0 pared del espejo -> pared de la cama), y = largo (0 pared de la
puerta -> pared de la ventana), z = altura."""
import numpy as np, math
from multiprocessing import Pool

F = np.float32
EPS = 1e-4

# ------------------------------------------------------------------ materiales
MAT = {}
def mat(name, color, **kw):
    MAT[name] = dict(id=len(MAT), color=np.array(color, F), **kw)
mat("wall", (0.70, 0.83, 0.90))
mat("wall_white", (0.90, 0.90, 0.88))
mat("ceiling", (0.93, 0.93, 0.92))
mat("floor", (0.86, 0.80, 0.70))
mat("white", (0.90, 0.90, 0.88))
mat("oak", (0.74, 0.57, 0.38), grain=True)
mat("door", (0.55, 0.34, 0.16), grain=True)
mat("blue", (0.33, 0.45, 0.70))
mat("navy", (0.16, 0.22, 0.36))
mat("duvet", (0.80, 0.82, 0.85))
mat("duvet_blue", (0.42, 0.62, 0.78))
mat("pillow", (0.95, 0.95, 0.93))
mat("cushion", (0.55, 0.68, 0.74))
mat("black", (0.05, 0.05, 0.06))
mat("dark", (0.16, 0.16, 0.18))
mat("metal", (0.55, 0.56, 0.58))
mat("screen", (0.10, 0.25, 0.45), emit=(0.25, 0.45, 0.8))
mat("green", (0.20, 0.45, 0.22))
mat("pot", (0.85, 0.82, 0.76))
mat("rug", (0.86, 0.84, 0.80))
mat("mirror", (0.85, 0.88, 0.90), mirror=True)
mat("lamp", (1.0, 0.92, 0.75), emit=(3.0, 2.6, 1.9), occlude=False)
mat("led", (1.0, 0.9, 0.7), emit=(4.0, 3.3, 2.3), occlude=False)
mat("glass", (0.8, 0.9, 1.0), emit=(2.6, 2.9, 3.2), occlude=False)
mat("books", (0.6, 0.3, 0.3), books=True)
mat("blind", (0.92, 0.92, 0.90))
MAT_LIST = sorted(MAT.values(), key=lambda m: m["id"])
COL = np.stack([m["color"] for m in MAT_LIST])
EMIT = np.stack([np.array(m.get("emit", (0, 0, 0)), F) for m in MAT_LIST])
OCC = np.array([m.get("occlude", True) for m in MAT_LIST])
MIR = np.array([m.get("mirror", False) for m in MAT_LIST])
GRAIN = np.array([m.get("grain", False) for m in MAT_LIST])
BOOKS = np.array([m.get("books", False) for m in MAT_LIST])


class Scene:
    def __init__(self, W=2.25, L=3.70, H=2.55):
        self.W, self.L, self.H = W, L, H
        self.boxes = []      # (min, max, matid, panels_u, rows_z)
        self.spheres = []    # (center, r, matid)
        self.window = None   # (x0, x1, z0, z1) on wall y=L
        self.lamp = None     # (pos, color)

    def box(self, x0, y0, z0, x1, y1, z1, m, panels=0, rows=()):
        self.boxes.append((np.array([x0, y0, z0], F), np.array([x1, y1, z1], F), MAT[m]["id"], panels, tuple(rows)))
        return self

    def sphere(self, c, r, m):
        self.spheres.append((np.array(c, F), F(r), MAT[m]["id"]))
        return self

    def arrays(self):
        if self.boxes:
            bmin = np.stack([b[0] for b in self.boxes]); bmax = np.stack([b[1] for b in self.boxes])
            bm = np.array([b[2] for b in self.boxes]); bp = np.array([b[3] for b in self.boxes], F)
        else:
            bmin = bmax = np.zeros((0, 3), F); bm = np.zeros(0, int); bp = np.zeros(0, F)
        rows = [b[4] for b in self.boxes]
        sc = np.stack([s[0] for s in self.spheres]) if self.spheres else np.zeros((0, 3), F)
        sr = np.array([s[1] for s in self.spheres], F); sm = np.array([s[2] for s in self.spheres], int)
        return dict(bmin=bmin, bmax=bmax, bm=bm, bp=bp, rows=rows, sc=sc, sr=sr, sm=sm,
                    room=np.array([self.W, self.L, self.H], F), window=self.window, lamp=self.lamp)


# ------------------------------------------------------------------ intersección
def intersect(S, o, d, shadow=False, tmax=None):
    """Devuelve t, tipo (0 sala, 1 caja, 2 esfera), índice, normal."""
    M = o.shape[0]
    inv = 1.0 / np.where(np.abs(d) < 1e-7, 1e-7, d)
    # sala (desde dentro)
    room = S["room"]
    ta = (0 - o) * inv; tb = (room - o) * inv
    t_room = np.minimum(np.maximum(ta, tb).min(1), 1e9)
    best = np.full(M, np.inf, F) if shadow else t_room.astype(F)
    kind = np.zeros(M, np.int8); idx = np.zeros(M, np.int32)
    bmin, bmax = S["bmin"], S["bmax"]
    if shadow:
        keep = OCC[S["bm"]]; bmin, bmax = bmin[keep], bmax[keep]
        sk = OCC[S["sm"]]
        sc, sr = S["sc"][sk], S["sr"][sk]
    else:
        sc, sr = S["sc"], S["sr"]
    if len(bmin):
        t1 = (bmin[None] - o[:, None]) * inv[:, None]; t2 = (bmax[None] - o[:, None]) * inv[:, None]
        tn = np.minimum(t1, t2).max(2); tf = np.maximum(t1, t2).min(2)
        hit = (tf >= tn) & (tf > EPS)
        th = np.where(tn > EPS, tn, np.inf)  # rayos que empiezan dentro: ignorar
        th = np.where(hit, th, np.inf)
        j = th.argmin(1); tj = th[np.arange(M), j]
        better = tj < best
        best = np.where(better, tj, best); kind[better] = 1; idx[better] = j[better]
    if len(sc):
        oc = o[:, None] - sc[None]
        b = (oc * d[:, None]).sum(2); c = (oc * oc).sum(2) - sr[None] ** 2
        disc = b * b - c
        sq = np.sqrt(np.maximum(disc, 0))
        t0 = -b - sq
        ts = np.where((disc > 0) & (t0 > EPS), t0, np.inf)
        j = ts.argmin(1); tj = ts[np.arange(M), j]
        better = tj < best
        best = np.where(better, tj, best); kind[better] = 2; idx[better] = j[better]
    if shadow:
        return best
    P = o + d * best[:, None]
    N = np.zeros_like(o); mid = np.zeros(M, np.int32)
    # normales
    r = kind == 0
    if r.any():
        p = P[r]; nn = np.zeros_like(p)
        dist = np.stack([p[:, 0], room[0] - p[:, 0], p[:, 1], room[1] - p[:, 1], p[:, 2], room[2] - p[:, 2]], 1)
        a = dist.argmin(1)
        nrm = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], F)
        N[r] = nrm[a]
        m = np.where(a < 4, MAT["wall"]["id"], np.where(a == 4, MAT["floor"]["id"], MAT["ceiling"]["id"]))
        mid[r] = m
    b_ = kind == 1
    if b_.any():
        j = idx[b_]; p = P[b_]
        lo = S["bmin"][j]; hi = S["bmax"][j]
        dd = np.concatenate([np.abs(p - lo), np.abs(p - hi)], 1)
        a = dd.argmin(1)
        nrm = np.array([[-1, 0, 0], [0, -1, 0], [0, 0, -1], [1, 0, 0], [0, 1, 0], [0, 0, 1]], F)
        N[b_] = nrm[a]; mid[b_] = S["bm"][j]
    s_ = kind == 2
    if s_.any():
        j = idx[s_]
        n = P[s_] - S["sc"][j]; N[s_] = n / np.linalg.norm(n, axis=1, keepdims=True); mid[s_] = S["sm"][j]
    return best, kind, idx, N, P, mid


# ------------------------------------------------------------------ texturas
def hashn(x):
    return (np.sin(x * 12.9898) * 43758.5453) % 1.0

def albedo(S, P, N, kind, idx, mid):
    c = COL[mid].copy()
    room = S["room"]
    # suelo: baldosas 60x60 con junta
    f = mid == MAT["floor"]["id"]
    if f.any():
        u = P[f, 0] / 0.6; v = P[f, 1] / 0.6
        g = (np.minimum(u % 1, 1 - u % 1) < 0.006) | (np.minimum(v % 1, 1 - v % 1) < 0.006)
        var = 0.96 + 0.06 * hashn(np.floor(u) * 7.1 + np.floor(v) * 3.3)
        cc = c[f] * var[:, None] * (0.985 + 0.015 * np.sin(P[f, 0] * 37 + np.sin(P[f, 1] * 23) * 2))[:, None]
        cc[g] = (0.72, 0.68, 0.62)
        c[f] = cc
    # ventana: vidrio con marco sobre la pared y=L
    w = S["window"]
    if w is not None:
        x0, x1, z0, z1 = w
        on = (kind == 0) & (P[:, 1] > room[1] - 1e-3) & (P[:, 0] > x0) & (P[:, 0] < x1) & (P[:, 2] > z0) & (P[:, 2] < z1)
        mid[on] = MAT["glass"]["id"]
        fr = on & ((np.abs(P[:, 0] - (x0 + x1) / 2) < 0.03) | (P[:, 0] < x0 + 0.05) | (P[:, 0] > x1 - 0.05)
                   | (P[:, 2] < z0 + 0.05) | (P[:, 2] > z1 - 0.05))
        mid[fr] = MAT["white"]["id"]; c[fr] = COL[MAT["white"]["id"]]
        c[on & ~fr] = COL[MAT["glass"]["id"]]
    # zócalo
    sk = (kind == 0) & (P[:, 2] < 0.07) & (np.abs(N[:, 2]) < 0.5)
    c[sk] = (0.88, 0.84, 0.76)
    # madera
    gm = GRAIN[mid]
    if gm.any():
        p = P[gm]; n = np.abs(N[gm])
        u = np.where(n[:, 0] > 0.5, p[:, 1], p[:, 0]); v = np.where(n[:, 2] > 0.5, p[:, 1], p[:, 2])
        gr = 0.92 + 0.08 * np.sin(u * 140 + np.sin(v * 9) * 3 + np.sin(u * 31) * 2)
        c[gm] *= gr[:, None]
    # libros
    bk = BOOKS[mid]
    if bk.any():
        p = P[bk]; n = np.abs(N[bk])
        u = np.where(n[:, 0] > 0.5, p[:, 1], p[:, 0])
        h = hashn(np.floor(u / 0.035))
        pal = np.array([[0.75, 0.35, 0.3], [0.3, 0.45, 0.65], [0.9, 0.8, 0.55], [0.35, 0.55, 0.45], [0.85, 0.85, 0.82]], F)
        c[bk] = pal[(h * 5).astype(int) % 5]
    # juntas de frentes de armario (paneles en u, filas en z) y caras de cajas
    bb = kind == 1
    if bb.any():
        ii = np.nonzero(bb)[0]; j = idx[ii]
        pan = S["bp"][j]
        lo = S["bmin"][j]; hi = S["bmax"][j]; p = P[ii]; n = N[ii]
        front = np.abs(n[:, 2]) < 0.5
        horiz_x = np.abs(n[:, 1]) > 0.5   # cara mirando en y -> u en x
        u = np.where(horiz_x, (p[:, 0] - lo[:, 0]) / np.maximum(hi[:, 0] - lo[:, 0], 1e-3),
                     (p[:, 1] - lo[:, 1]) / np.maximum(hi[:, 1] - lo[:, 1], 1e-3))
        width = np.where(horiz_x, hi[:, 0] - lo[:, 0], hi[:, 1] - lo[:, 1])
        seam = np.zeros(len(ii), bool)
        has = front & (pan > 0)
        if has.any():
            q = u[has] * pan[has]
            dm = np.minimum(q % 1, 1 - q % 1) * width[has] / pan[has]
            seam[has] = dm < 0.003
        for k, jj in enumerate(j):
            pass
        rows_any = [S["rows"][jj] for jj in j]
        # filas horizontales (cajones / zócalo del mueble)
        zs = np.array([rw for rw in set(sum((list(r) for r in rows_any), []))], F)
        if len(zs):
            for zv in zs:
                sel = front & np.array([zv in r for r in rows_any]) & (np.abs(p[:, 2] - zv) < 0.003)
                seam |= sel
        cc = c[ii]; cc[seam] *= 0.45; c[ii] = cc
    return c, mid


# ------------------------------------------------------------------ iluminación
def onb(n):
    a = np.where(np.abs(n[:, :1]) > 0.9, np.array([[0, 1, 0]], F), np.array([[1, 0, 0]], F))
    t = np.cross(n, a); t /= np.linalg.norm(t, axis=1, keepdims=True)
    b = np.cross(n, t)
    return t, b

def lighting(S, P, N, rng, ns=6):
    M = len(P); E = np.zeros((M, 3), F)
    o = P + N * 2e-3
    room = S["room"]
    # luz de ventana (área)
    if S["window"] is not None:
        x0, x1, z0, z1 = S["window"]
        area = (x1 - x0) * (z1 - z0)
        Lw = np.array([2.6, 2.85, 3.2], F) * 1.15
        for s in range(ns):
            q = np.stack([x0 + (x1 - x0) * rng.random(M, dtype=F), np.full(M, room[1] - 1e-3, F),
                          z0 + (z1 - z0) * rng.random(M, dtype=F)], 1)
            v = q - o; dist = np.linalg.norm(v, axis=1); l = v / dist[:, None]
            cs = np.clip((N * l).sum(1), 0, None); cl = np.clip(l[:, 1], 0, None)
            g = cs * cl * area / (dist ** 2 * math.pi)
            vis = intersect(S, o, l, shadow=True) > dist - 0.02
            E += (Lw * (g * vis / ns)[:, None])
    # lámpara de techo (puntual suave)
    if S["lamp"] is not None:
        lp, lc = S["lamp"]
        for s in range(max(2, ns // 2)):
            q = lp + (rng.random((M, 3), dtype=F) - 0.5) * 0.12
            v = q - o; dist = np.linalg.norm(v, axis=1); l = v / dist[:, None]
            cs = np.clip((N * l).sum(1), 0, None)
            vis = intersect(S, o, l, shadow=True) > dist - 0.05
            E += np.array(lc, F) * (cs * vis / (dist ** 2) / max(2, ns // 2))[:, None]
    # ambiente con oclusión
    t, b = onb(N); ao = np.zeros(M, F)
    for s in range(ns):
        r1 = rng.random(M, dtype=F); r2 = rng.random(M, dtype=F)
        rr = np.sqrt(r1); ph = 2 * math.pi * r2
        dl = t * (rr * np.cos(ph))[:, None] + b * (rr * np.sin(ph))[:, None] + N * np.sqrt(1 - r1)[:, None]
        hit = intersect(S, o, dl, shadow=True)
        ao += np.clip(hit / 0.45, 0, 1)
    ao /= ns
    E += np.array([0.42, 0.45, 0.50], F)[None] * (0.35 + 0.65 * ao)[:, None]
    return E


def shade(S, o, d, rng, ns, depth=0):
    t, kind, idx, N, P, mid = intersect(S, o, d)
    c, mid = albedo(S, P, N, kind, idx, mid)
    out = np.zeros_like(c)
    em = (EMIT[mid] ** 2).sum(1) > 0
    out[em] = c[em] * 0 + EMIT[mid][em]
    if mid[em].size:
        g = em & (mid == MAT["glass"]["id"])
        if g.any():  # degradado de cielo
            zz = P[g, 2]
            out[g] = EMIT[MAT["glass"]["id"]] * (0.85 + 0.25 * (zz - 1.0))[:, None]
    mr = MIR[mid] & ~em
    lit = ~em & ~mr
    if lit.any():
        out[lit] = c[lit] * lighting(S, P[lit], N[lit], rng, ns)
    if mr.any():
        if depth < 1:
            dr = d[mr] - 2 * (d[mr] * N[mr]).sum(1, keepdims=True) * N[mr]
            out[mr] = 0.88 * shade(S, P[mr] + N[mr] * 2e-3, dr, rng, max(2, ns // 2), depth + 1)[0]
        else:
            out[mr] = c[mr] * 0.5
    return out, t, N


# ------------------------------------------------------------------ cámara / render
def camera_rays(w, h, pos, look, fov, y0, y1, jitter=None):
    pos = np.array(pos, F); fwd = np.array(look, F) - pos; fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, np.array([0, 0, 1], F)); right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    th = math.tan(math.radians(fov) / 2); aspect = w / h
    ys, xs = np.mgrid[y0:y1, 0:w].astype(F)
    if jitter is not None:
        xs = xs + jitter[0]; ys = ys + jitter[1]
    else:
        xs += 0.5; ys += 0.5
    px = (2 * xs / w - 1) * th * aspect; py = (1 - 2 * ys / h) * th
    d = fwd[None, None] + px[..., None] * right + py[..., None] * up
    d = d.reshape(-1, 3); d /= np.linalg.norm(d, axis=1, keepdims=True)
    return np.broadcast_to(pos, d.shape).copy(), d.astype(F)


_S = None
def _init(S):
    global _S; _S = S

def _band(args):
    w, h, pos, look, fov, y0, y1, ns, spp, seed = args
    rng = np.random.default_rng(seed)
    acc = np.zeros(((y1 - y0) * w, 3), F)
    offs = [(0.5, 0.5)] if spp == 1 else [(0.25, 0.25), (0.75, 0.25), (0.25, 0.75), (0.75, 0.75)][:spp]
    for ox, oy in offs:
        o, d = camera_rays(w, h, pos, look, fov, y0, y1, jitter=None)
        o, d = camera_rays(w, h, pos, look, fov, y0, y1,
                           jitter=(np.full(1, ox, F), np.full(1, oy, F)))
        out = np.zeros_like(acc)
        CH = 20000
        for i in range(0, len(o), CH):
            out[i:i + CH] = shade(_S, o[i:i + CH], d[i:i + CH], rng, ns)[0]
        acc += out / len(offs)
    return y0, acc.reshape(y1 - y0, w, 3)


def tonemap(x, exposure=1.0):
    x = x * exposure
    a, b, c, d_, e = 2.51, 0.03, 2.43, 0.59, 0.14
    y = np.clip((x * (a * x + b)) / (x * (c * x + d_) + e), 0, 1)
    return (np.power(y, 1 / 2.2) * 255).astype(np.uint8)


def render(scene, w, h, pos, look, fov=75, ns=6, spp=2, procs=4, exposure=1.0):
    S = scene.arrays()
    bands = 32; step = math.ceil(h / bands)
    jobs = [(w, h, pos, look, fov, y, min(h, y + step), ns, spp, 1000 + y) for y in range(0, h, step)]
    img = np.zeros((h, w, 3), F)
    with Pool(procs, initializer=_init, initargs=(S,)) as pool:
        for y0, part in pool.imap_unordered(_band, jobs):
            img[y0:y0 + part.shape[0]] = part
    return img, tonemap(img, exposure)
