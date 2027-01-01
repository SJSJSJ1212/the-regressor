"""불타는 왕성과, 전쟁이 끝난 밤의 왕성 옥상 배경을 만든다. 실행: python3 tools/backgrounds/make_castle.py
점 하나는 게임 좌표 2칸이다. 뒤쪽 층은 좌우로 이어지고, ground.png는 맵 전체를 한 장에 그린 땅이다 (game/chapters.js의 맵과 같은 모양).
빛의 약속: 왕성은 뒤에서 타오르는 불을 등져서 가장자리만 주황이고 몸은 어둡다. 옥상은 달이 오른쪽 위에 있다. 점을 흩뿌리지 않는다."""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'assets', 'backgrounds'))
H, ROAD = 360, 288


def noise(r, w, h, cx, cy, octaves=4):
    out, amp, total = np.zeros((h, w)), 1., 0.
    for o in range(octaves):
        kx, ky = cx * 2 ** o, cy * 2 ** o; g = r.random((ky + 2, kx)); u, v = np.arange(w) / w * kx, np.arange(h) / h * ky
        i, j = u.astype(int), v.astype(int); fx, fy = u - i, (v - j)[:, None]; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        at = lambda b, a: g[(j + b)[:, None], ((i + a) % kx)[None, :]]
        out += amp * ((at(0, 0) * (1 - fx) + at(0, 1) * fx) * (1 - fy) + (at(1, 0) * (1 - fx) + at(1, 1) * fx) * fy); total += amp; amp *= .5
    return out / total


def ramp(stops, v):                                                   # 단계로 끊은 색띠
    v = np.clip(v, 0, .9999) * (len(stops) - 1); i = v.astype(int); return np.array(stops, float)[np.round(v).astype(int)]


class Sheet:
    def __init__(self, w, h=H, seed=1): self.w, self.h, self.p, self.r = w, h, np.zeros((h, w, 4)), np.random.default_rng(seed)

    def rect(self, x, y, w, h, c, a=255):
        y0, y1 = max(0, int(round(y))), min(self.h, int(round(y)) + int(round(h)))
        if w < 1 or y1 <= y0: return
        self.p[y0:y1, np.arange(int(round(x)), int(round(x)) + int(round(w))) % self.w] = (*c, a)

    def line(self, x0, y0, x1, y1, c, t=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1): self.rect(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t, c)

    def poly(self, pts, c):
        ys = [q[1] for q in pts]
        for y in range(int(min(ys)), int(max(ys)) + 1):
            cut = sorted(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) for a, b in zip(pts, pts[1:] + pts[:1]) if (a[1] <= y + .5) != (b[1] <= y + .5))
            for a, b in zip(cut[::2], cut[1::2]): self.rect(round(a), y, max(1, round(b) - round(a)), 1, c)

    def rim(self, c, side=0, up=True):                                # 하늘에 닿은 가장자리만 밝힌다
        a = self.p[..., 3] > 0; m = np.zeros_like(a)
        if up: m |= a & ~np.roll(a, 1, 0)
        if side: m |= a & ~np.roll(a, -side, 1)
        self.p[m, :3] = self.p[m, :3] * .35 + np.array(c) * .65

    def haze(self, c, far, near, top=120):                            # 땅에 가까울수록 불빛 안개가 짙다
        k = np.round((far + (near - far) * np.clip((np.arange(self.h) - top) / (ROAD - top), 0, 1)) * 24)[:, None, None] / 24
        self.p[..., :3] = self.p[..., :3] * (1 - k) + np.array(c, float) * k

    def save(self, folder, name):
        d = os.path.join(OUT, folder); os.makedirs(d, exist_ok=True); p = self.p.round().clip(0, 255).astype(np.uint8); p[p[..., 3] == 0] = 0
        Image.fromarray(p).save(os.path.join(d, name), optimize=True)


def mix(a, b, k): return tuple(np.array(a) * (1 - k) + np.array(b) * k)


# ---------- 성의 부품 ----------
def tower(S, x, top, w, base, C, broken=0, roof=True, lit=None, slits=3, seed=0):
    r = np.random.default_rng(seed); dark, mid, light = C
    drop = np.zeros(w)
    if broken:                                                        # 비스듬히 무너져 내린 윗부분
        i = np.arange(w); drop = np.maximum(0, (i / w if r.random() < .5 else 1 - i / w) - .2) * broken + np.repeat(r.integers(0, 7, w // 4 + 1), 4)[:w]
    for i in range(w):
        t = i / w; S.rect(x + i, top + drop[i], 1, base - top, dark if t < .3 else mid if t < .8 else light)
    for y in range(int(top) + 6, base, 7):                            # 돌의 줄눈
        for i in range((y // 7 % 2) * 5, w - 4, 10):
            if y > top + drop[min(w - 1, i + 4)] + 3 and r.random() < .5: S.rect(x + i, y, r.integers(3, 7), 1, mix(dark, (0, 0, 0), .25))
    if not broken:
        S.rect(x - 3, top - 5, w + 6, 8, mid); S.rect(x - 3, top + 3, w + 6, 1, mix(dark, (0, 0, 0), .4))
        for i in range(-3, w + 2, 7): S.rect(x + i, top - 9, 4, 4, mid)
        if roof:
            tall = int(w * 1.35); S.poly([(x - 2, top - 8), (x + w / 2, top - 8 - tall), (x + w + 2, top - 8)], mix(dark, (0, 0, 0), .15))
            S.poly([(x + w / 2, top - 8), (x + w / 2, top - 8 - tall), (x + w + 2, top - 8)], mid); S.rect(x + w / 2, top - 16 - tall, 1, 10, mid)
    for k in range(slits):                                            # 총안. lit이 있으면 안에서 불빛이 샌다
        wy = top + 16 + k * 26 + r.integers(0, 6)
        if wy + 9 > base or wy < top + drop.max() + 4: continue
        wx = x + w * r.uniform(.3, .6)
        if lit is not None and r.random() < .75: S.rect(wx - 1, wy, 4, 8, mix(lit, (0, 0, 0), .35)); S.rect(wx, wy + 1, 2, 6, lit)
        else: S.rect(wx, wy, 3, 8, mix(dark, (0, 0, 0), .5))


def wall(S, x, top, w, base, C, gaps=(), seed=0):
    r = np.random.default_rng(seed); dark, mid, light = C
    drop = np.zeros(w)
    for at, wide, deep in gaps: i = np.arange(w); k = 1 - abs(i - at) / wide; drop = np.maximum(drop, np.where(k > 0, deep * np.sqrt(np.clip(k, 0, 1)), 0) + np.where(k > 0, np.repeat(r.integers(0, 6, w // 3 + 1), 3)[:w], 0))
    for i in range(w):
        S.rect(x + i, top + drop[i], 1, base - top, mid)
        if drop[i] == 0 and i % 10 < 6: S.rect(x + i, top - 6, 1, 6, mid)
    for y in range(int(top) + 5, base, 8):
        for i in range((y // 8 % 2) * 6, w - 6, 12):
            if y > top + drop[i:i + 6].max() + 2 and r.random() < .45: S.rect(x + i, y, r.integers(4, 9), 1, dark)


def banner(S, x, y, w, h, c, dark, torn=0, seed=0):
    r = np.random.default_rng(seed)
    for i in range(w):
        end = h - abs(i - w / 2) * .8 - (r.integers(0, torn + 1)); S.rect(x + i, y, 1, end, dark if (i // 3) % 3 == 0 else c)
    S.rect(x - 1, y - 1, w + 2, 2, mix(dark, (0, 0, 0), .3))


def heap(S, cx, base, w, h, C, seed=0):
    r = np.random.default_rng(seed); dark, mid, light = C
    for k in range(int(w * h / 26)):
        u = r.uniform(-1, 1); y = base - r.uniform(0, 1) * h * (1 - abs(u) ** 1.5); s = r.integers(4, 10); x = cx + u * w / 2
        S.rect(x, y, s, max(2, s * .6), r.choice([0, 1]) and mid or dark); S.rect(x, y, s, 1, light)
    S.rect(cx - w / 2, base - 2, w, 4, dark)


# ---------- 불타는 왕성 ----------
def castle_fire():
    d, r = 'castle_fire', np.random.default_rng(5)
    S = Sheet(640); y = np.arange(H)[:, None] / ROAD
    glow = [(18, 10, 18), (30, 13, 22), (44, 16, 25), (62, 20, 27), (84, 26, 29), (106, 35, 31), (128, 47, 34), (148, 62, 38), (164, 79, 44)]
    smoke = noise(r, 640, H, 3, 4, 5); v = np.clip(y, 0, 1.05) ** 1.5 * 1.0 - (smoke - .42) * (1.0 - .45 * np.clip(y, 0, 1)) * 1.1
    S.p[..., :3] = ramp(glow, v); S.p[..., 3] = 255
    S.save(d, '01_sky.png')

    S = Sheet(960, seed=8); n = noise(np.random.default_rng(31), 960, 190, 4, 3, 5); k = np.sin(np.pi * np.arange(190) / 190)[:, None]
    a = np.clip((n * k - .36) * 4.2, 0, 1); S.p[:190, :, :3] = ramp([(64, 24, 28), (44, 18, 25), (28, 13, 22), (20, 11, 19)], a); S.p[:190, :, 3] = np.round(a * 8) / 8 * 215
    S.save(d, '02_smoke.png')

    S = Sheet(960, seed=12); C = ((30, 14, 22), (38, 17, 24), (48, 21, 27)); q = np.random.default_rng(12); x = 0
    while x < 960:                                                     # 멀리서 타는 성 아래의 도시
        w = int(q.integers(16, 44)); w = min(w, 960 - x); top = ROAD - q.integers(34, 74); kind = q.random()
        S.rect(x, top, w, H - top, C[1]); S.rect(x + w - 3, top, 3, H - top, C[2])
        if kind < .55: S.poly([(x - 2, top), (x + w * .5, top - w * .55), (x + w + 2, top)], C[0])
        elif kind < .8:
            for i in range(w): S.rect(x + i, top - 12 * (i / w) * q.uniform(.6, 1), 1, 14, C[1])
        for _ in range(w // 9):
            if q.random() < .55: S.rect(x + q.integers(3, max(4, w - 4)), top + q.integers(6, 30), 2, 4, (212, 98, 44) if q.random() < .6 else (160, 62, 36))
        x += w
    tower(S, 300, ROAD - 128, 22, H, C, lit=(212, 98, 44), seed=3); tower(S, 700, ROAD - 112, 18, H, C, broken=34, lit=(212, 98, 44), seed=4)
    S.haze((120, 42, 33), .12, .62); S.rim((190, 84, 46), 1); S.save(d, '03_city.png')

    S = Sheet(1280, seed=20); C = ((20, 11, 19), (28, 14, 22), (40, 19, 26)); lit = (222, 112, 48)   # 무너져 내리는 왕성
    wall(S, 0, ROAD - 78, 1280, H, C, [(210, 40, 46), (640, 60, 60), (1010, 34, 40)], 2)
    for a in [(70, 150, 34, 0), (330, 196, 46, 0), (420, 232, 58, 0), (520, 178, 40, 60), (770, 210, 52, 74), (880, 160, 36, 0), (1120, 186, 44, 52), (1200, 140, 30, 0)]:
        tower(S, a[0], ROAD - a[1], a[2], H, C, broken=a[3], lit=lit, slits=6, seed=a[0])
    S.rect(366, ROAD - 150, 66, 90, C[1]); S.rect(470, ROAD - 128, 62, 70, C[1])
    for bx, by, sd in [(345, 132, 1), (441, 158, 2), (894, 108, 3)]: banner(S, bx, ROAD - by, 15, 44, (92, 26, 34), (62, 18, 27), 9, sd)
    for (x0, y0, s) in [(500, 236, 9), (566, 214, 6), (792, 262, 8), (842, 240, 11), (1136, 236, 7), (744, 236, 5)]:        # 떨어지는 돌
        S.rect(x0, ROAD - y0, s, s * .7, C[1]); S.rect(x0, ROAD - y0, s, 1, C[2])
    S.haze((104, 36, 31), .03, .5); S.rim((206, 92, 44), 1); S.save(d, '04_castle.png')

    S = Sheet(1280, seed=33); C = ((12, 9, 16), (18, 12, 20), (30, 18, 26))                             # 가까운 회랑의 폐허
    for x0, w0, br in [(40, 26, 0), (150, 26, 30), (430, 30, 0), (545, 30, 0), (660, 30, 44), (960, 26, 24), (1070, 26, 0)]:
        t = ROAD - (118 if not br else 70 + br % 20); tower(S, x0, t, w0, H, C, broken=br * .5, roof=False, slits=0, seed=x0)
    for a, b in [(456, 549), (572, 662)]:                              # 남은 아치
        for i in range(a, b):
            u = (i - a) / (b - a) * 2 - 1; top = ROAD - 124; low = ROAD - 108 + 40 * (1 - np.sqrt(max(0, 1 - u * u))); S.rect(i, top, 1, low - top, C[1])
    for cx, w, h, s in [(250, 190, 26, 1), (350, 120, 16, 2), (820, 230, 32, 3), (1180, 160, 22, 4)]: heap(S, cx, ROAD + 2, w, h, C, s)
    for x0, lean in [(286, -14), (800, 18), (1190, 9)]:               # 부러진 깃대와 창
        S.line(x0, ROAD, x0 + lean, ROAD - 74, C[2], 2); banner(S, x0 + lean + (1 if lean < 0 else -13), ROAD - 70, 13, 30, (74, 22, 32), (46, 15, 25), 11, x0)
    S.haze((70, 26, 28), 0, .2, 200); S.rim((170, 74, 42), 1); S.save(d, '05_near.png')
    ground_castle(d)


def stones(S, x0, x1, top, C, seed, edge):                            # 판석을 깐 바닥
    r = np.random.default_rng(seed); dark, mid, light = C
    S.rect(x0, top, x1 - x0, S.h - top, dark)
    for j in range(7):
        y, h = top + [0, 5, 13, 23, 35, 49, 64][j], [5, 8, 10, 12, 14, 15, 15][j]; x = x0 - r.integers(0, 16)
        while x < x1:
            w = int(r.integers(16, 36) + j * 2); c = mix(mid, (0, 0, 0), min(.72, j * .13 + r.uniform(0, .1))); a, b = max(x, x0), min(x + w - 1, x1)
            if b > a: S.rect(a, y, b - a, h - 1, c); S.rect(a, y, b - a, 1, mix(c, light, .34 if j else .0))
            if r.random() < .16 and b - a > 8: S.line(a + 3, y, a + 3 + r.integers(-3, 6), y + h - 2, dark)
            x += w
    x = x0
    while x < x1:                                                     # 발 디딜 윗면은 가장 밝다
        w = int(r.integers(7, 20)); S.rect(x, top, min(w, x1 - x), 1, edge if r.random() < .8 else mix(edge, mid, .5)); S.rect(x, top + 1, min(w, x1 - x), 1, mix(edge, mid, .65)); x += w


STEEL, CLOTH = [(30, 30, 42), (58, 62, 78), (104, 108, 122), (164, 128, 104)], [(42, 18, 28), (78, 26, 36), (112, 38, 44)]
BLUE = [(18, 24, 44), (30, 44, 76), (52, 74, 112)]


def sword(S, x, y, lean=3, h=26):                                     # 땅에 꽂힌 검
    S.line(x, y, x - lean, y - h, STEEL[2], 2); S.line(x + 1, y, x - lean + 1, y - h, STEEL[3]); gx, gy = x - lean, y - h
    S.rect(gx - 4, gy, 11, 2, (112, 80, 46)); S.rect(gx, gy - 7, 2, 7, (58, 34, 30)); S.rect(gx - 1, gy - 9, 4, 2, (132, 96, 54))


def fallen(S, x, y, flip=1, cloth=CLOTH, knight=True, helm=True):     # 엎드려 쓰러진 사람. x: 허리, y: 바닥
    def p(dx, dy, w, h, c): S.rect(x + (dx if flip > 0 else -dx - w), y + dy, w, h, c)
    m = STEEL if knight else [(34, 24, 30), (62, 44, 46), (92, 68, 62), (132, 96, 76)]
    p(-22, -1, 64, 3, (34, 9, 16))                                    # 바닥에 밴 피
    p(-32, -4, 12, 4, m[1]); p(-33, -6, 4, 6, m[0]); p(-22, -6, 12, 6, m[1]); p(-21, -6, 10, 1, m[2]); p(-26, -3, 16, 3, m[0])
    p(-11, -8, 9, 8, cloth[1]); p(-2, -10, 17, 10, m[1]); p(-1, -11, 14, 1, m[3]); p(0, -10, 11, 2, m[2]); p(3, -8, 1, 7, m[0]); p(9, -8, 1, 7, m[0])
    p(-12, -9, 22, 3, cloth[1]); p(-14, -7, 15, 3, cloth[2]); p(-20, -4, 14, 3, cloth[0]); p(-25, -2, 12, 2, cloth[1])   # 흘러내린 망토
    p(12, -11, 7, 7, m[2]); p(13, -11, 5, 1, m[3]); p(17, -5, 11, 4, m[1]); p(27, -3, 6, 3, m[2])                        # 어깨와 뻗은 팔
    if helm: p(18, -12, 10, 9, m[1]); p(19, -13, 8, 2, m[2]); p(20, -13, 6, 1, m[3]); p(25, -9, 3, 2, m[0]); p(17, -14, 4, 2, cloth[2])
    else: p(18, -11, 8, 8, (54, 32, 30)); p(23, -9, 4, 5, (120, 84, 70))


def kneeling(S, x, y, flip=1):                                        # 검에 기대 무릎 꿇은 채 숨진 기사
    def p(dx, dy, w, h, c): S.rect(x + (dx if flip > 0 else -dx - w), y + dy, w, h, c)
    m = STEEL; p(-12, -2, 30, 3, (34, 9, 16)); p(-14, -6, 15, 6, m[1]); p(-13, -6, 12, 1, m[2]); p(0, -12, 7, 12, m[1]); p(5, -13, 3, 12, m[2]); p(-9, -24, 15, 18, m[1]); p(-9, -24, 4, 18, CLOTH[0]); p(-12, -20, 5, 18, CLOTH[1]); p(3, -23, 2, 15, m[3])
    p(2, -26, 7, 6, m[2]); p(5, -33, 9, 9, m[1]); p(6, -34, 7, 2, m[2]); p(12, -30, 2, 3, m[0]); p(8, -23, 9, 4, m[2])
    S.line(x + 17 * flip, y, x + 16 * flip, y - 26, STEEL[2], 2); p(12, -26, 9, 2, (112, 80, 46)); p(15, -32, 2, 6, (58, 34, 30))


def shield(S, x, y, c=BLUE):
    for i in range(15): h = 17 - abs(i - 7) ** 1.5 * .5; S.rect(x + i, y - h + i * .15, 1, h, c[2] if i > 9 else c[1]); S.rect(x + i, y - h + i * .15, 1, 1, STEEL[3])
    S.rect(x + 7, y - 15, 1, 13, STEEL[2]); S.rect(x + 3, y - 11, 9, 1, STEEL[2])


def ground_castle(d):
    T, top = 24, 312; W = 64 * T; S = Sheet(W, 384, 7); C = ((15, 11, 17), (52, 38, 42), (96, 66, 58)); edge = (172, 112, 82)
    stones(S, 0, W, top, C, 3, edge)
    wall(S, 62 * T, top - 190, 2 * T, top + 1, ((18, 12, 19), (30, 20, 27), (52, 32, 34)), (), 5)
    r = np.random.default_rng(3)                                       # 뛰어넘는 잔해: 24~26칸의 한 칸 높이 (chapters.js)
    for i, (x0, w) in enumerate([(24 * T, 22), (24 * T + 22, 27), (24 * T + 49, 23)]):
        S.rect(x0, top - T, w, T, (44, 32, 37)); S.rect(x0, top - T, w, 1, edge); S.rect(x0, top - T + 1, w, 2, (92, 62, 55)); S.rect(x0 + w - 2, top - T, 2, T, (70, 47, 45)); S.rect(x0, top - T + 1, 1, T, C[0])
        S.line(x0 + 7, top - T + 4, x0 + 11 + i, top - 5, (28, 20, 27))
    heap(S, 24 * T - 14, top, 40, 11, ((26, 18, 25), (44, 32, 37), (110, 72, 58)), 8); heap(S, 27 * T + 12, top, 34, 9, ((26, 18, 25), (44, 32, 37), (110, 72, 58)), 9)
    for x, f, c, k, he in [(110, 1, CLOTH, 1, 1), (196, -1, BLUE, 1, 1), (262, 1, BLUE, 0, 0), (488, -1, CLOTH, 1, 1), (706, 1, BLUE, 1, 0), (880, -1, BLUE, 0, 0), (1010, 1, CLOTH, 1, 1), (1240, -1, BLUE, 1, 1), (1400, 1, CLOTH, 0, 0)]: fallen(S, x, top + 1, f, c, k, he)
    kneeling(S, 318, top + 1, 1); kneeling(S, 1316, top + 1, -1)
    for x, l, h in [(70, 4, 26), (158, -3, 24), (236, 5, 28), (352, 3, 22), (452, -5, 26), (536, 4, 24), (676, -4, 27), (770, 5, 26), (944, 3, 22), (1096, -5, 28), (1186, 4, 25), (1290, 6, 24), (1372, -3, 27), (1450, 4, 26)]: sword(S, x, top + 2, l, h)
    for x, c in [(132, BLUE), (292, CLOTH), (430, BLUE), (752, BLUE), (1052, BLUE), (1210, CLOTH), (1424, BLUE)]: shield(S, x, top + 3, c)
    for x, lean in [(24, 10), (412, -12), (850, 14), (1150, -9)]:       # 꽂힌 군기
        S.line(x, top, x + lean, top - 62, (74, 48, 42), 2); banner(S, x + lean + (-15 if lean > 0 else 3), top - 60, 14, 32, BLUE[1], BLUE[0], 10, x)
    S.save(d, 'ground.png')


# ---------- 전쟁이 끝난 밤: 왕성의 옥상 ----------
def castle_night():
    d, h2 = 'castle_night', 560; r = np.random.default_rng(9)
    S = Sheet(640, h2); y = np.arange(h2)[:, None] / (h2 - 72)
    sky = [(7, 9, 24), (9, 12, 32), (11, 17, 42), (14, 23, 52), (19, 31, 63), (27, 42, 75), (39, 56, 87), (56, 73, 100), (78, 92, 112)]
    u = np.arange(640)[None, :] / 640; band = np.exp(-((y * 1.0 - .18 - (u - .5) * .5) / .15) ** 2); cloud = noise(r, 640, h2, 5, 5, 5)   # 비스듬히 흐르는 은하수
    S.p[..., :3] = ramp(sky, np.clip(y, 0, 1) ** 1.7); milk = np.round(np.clip(band * (cloud - .36) * 2.5, 0, 1) * 7)[..., None] / 7
    S.p[..., :3] += milk * np.array((58, 62, 92)); dust = np.round(np.clip(band * (noise(r, 640, h2, 7, 9, 4) - .56) * 5, 0, 1) * 4)[..., None] / 4; S.p[..., :3] *= 1 - dust * .35; S.p[..., 3] = 255
    for _ in range(3400):                                             # 별. 은하수 쪽에 더 많고, 땅 가까이에는 적다
        sx, sy = r.integers(0, 640), int(r.random() ** 1.25 * (h2 - 130)); near = band[sy, sx]
        if r.random() > .4 + near * .6: continue
        b = r.random() ** 2.2; c = mix((96, 112, 160), (236, 240, 255) if r.random() < .8 else (255, 226, 190), b); S.rect(sx, sy, 1, 1, c)
        if b > .78: [S.rect(sx + a, sy + e, 1, 1, mix(c, sky[3], .62)) for a, e in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    mx, my = 520, 250                                                 # 달
    for j in range(-40, 41):
        for i in range(-40, 41):
            q = np.hypot(i, j)
            if q <= 15: c = (232, 234, 226) if noise1(i, j) < .62 else (196, 204, 208); S.rect(mx + i, my + j, 1, 1, c if np.hypot(i + 5, j - 3) > 6 or q > 11 else (206, 212, 212))
            elif q < 40: k = np.round((1 - (q - 15) / 25) ** 2 * 6) / 6 * .26; S.p[my + j, mx + i, :3] = S.p[my + j, mx + i, :3] * (1 - k) + np.array((190, 206, 228)) * k
    S.save(d, '01_sky.png')

    S = Sheet(1280, seed=3); n = noise(np.random.default_rng(6), 1280, 1, 7, 1, 5)[0]
    for i in range(1280): t = ROAD - 62 - n[i] * 58; S.rect(i, t, 1, H - t, (26, 38, 64)); S.rect(i, t + 12 + n[i] * 16, 1, H, (22, 32, 56))
    S.haze((62, 78, 104), .1, .5); S.save(d, '02_mountains.png')

    S = Sheet(1280, seed=4); q = np.random.default_rng(14); C = ((15, 21, 38), (20, 28, 48), (34, 46, 70)); warm = [(238, 178, 98), (206, 138, 78), (255, 214, 148)]
    for row, (base, n0) in enumerate([(ROAD - 30, 46), (ROAD - 12, 44), (ROAD + 12, 40)]):   # 다시 등불이 켜진 도시
        x = -10
        while x < 1280:
            w = int(q.integers(16, 40)); top = base - q.integers(16, 34); c = [mix(k, (46, 60, 86), .42 - row * .16) for k in C]
            S.rect(x, top, w, H - top, c[1]); S.rect(x + w - 2, top, 2, H - top, c[2])
            S.poly([(x - 2, top), (x + w * .5, top - w * .5), (x + w + 2, top)], c[0]); S.line(x + w * .5, top - w * .5, x + w + 2, top, c[2])
            for _ in range(max(1, w // 9)):
                if q.random() < .72: wx, wy = x + q.integers(3, max(4, w - 4)), top + q.integers(4, 15); S.rect(wx, wy, 2, 3, warm[q.integers(0, 3)])
            x += w + int(q.integers(-2, 9))
    tower(S, 210, ROAD - 104, 20, H, C, lit=warm[0], seed=5); tower(S, 820, ROAD - 120, 24, H, C, lit=warm[0], seed=6); S.rim((96, 118, 152), 1); S.save(d, '03_town.png')

    S = Sheet(1280, seed=5); C = ((12, 16, 30), (17, 23, 41), (30, 41, 64))                                 # 왕성의 탑들
    for a in [(90, 176, 46), (330, 132, 34), (700, 200, 54), (772, 150, 34), (1080, 150, 42)]: tower(S, a[0], ROAD - a[1], a[2], H, C, lit=warm[0], slits=5, seed=a[0])
    for bx, by in [(106, 128), (720, 150), (1094, 104)]: banner(S, bx, ROAD - by, 15, 46, (38, 62, 120), (26, 42, 88), 2, bx)
    S.rim((112, 136, 170), 1); S.save(d, '04_towers.png')

    T, top = 24, 23 * 24 - 72; W = 44 * T; S = Sheet(W, 23 * T, 6); C = ((13, 17, 30), (44, 54, 78), (92, 110, 138)); edge = (148, 170, 196)   # 옥상
    stones(S, 0, W, top, C, 11, edge)
    for i in range(0, W, 30): S.rect(i, top - 20, 19, 9, (31, 40, 62)); S.rect(i, top - 20, 19, 1, (120, 142, 172)); S.rect(i + 18, top - 20, 1, 9, (82, 100, 130))   # 뒤쪽 난간
    S.rect(0, top - 12, W, 12, (25, 33, 53)); S.rect(0, top - 12, W, 1, (96, 116, 146))
    for i in range(0, W, 22): S.rect(i, top - 11, 1, 11, (17, 23, 40))
    tower(S, -20, top - 176, 78, top + 1, ((15, 20, 36), (24, 31, 52), (44, 57, 84)), roof=False, slits=0, seed=2)   # 올라온 계단의 문
    for i in range(26): h = 46 - max(0, abs(i - 12.5) - 5) ** 1.7 * .62; S.rect(26 + i, top - h, 1, h, (9, 11, 20) if i < 21 else (62, 48, 42))
    for x in (74, 470, 860):                                           # 등불을 켠 기둥
        S.rect(x, top - 64, 3, 64, (34, 42, 62)); S.rect(x + 2, top - 64, 1, 64, (86, 102, 128)); S.rect(x - 4, top - 74, 11, 11, (26, 31, 48)); S.rect(x - 2, top - 72, 7, 7, (255, 206, 132)); S.rect(x - 5, top - 75, 13, 2, (70, 84, 108))
    for x in (300, 640): S.rect(x, top - 86, 2, 86, (60, 72, 98)); banner(S, x + 3, top - 84, 18, 40, (46, 74, 140), (32, 52, 104), 1, x)
    S.save(d, 'ground.png')


def noise1(i, j): return (np.sin(i * .9 + j * .4) + np.sin(j * .8 - i * .3) + 2) / 4


if __name__ == '__main__': castle_fire(); castle_night()
