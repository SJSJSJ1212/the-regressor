"""비 오는 밤의 부산 배경을 층마다 한 장씩 만든다. 실행: python3 tools/backgrounds/make_rain.py [미리 보기.png 카메라위치]
점 하나는 게임 좌표 2칸(캐릭터, 소품과 같다). 한 화면은 640x360점이고, 모든 층은 좌우로 이어진다.
빛의 약속: 달이 오른쪽 위에 있다. 그래서 어느 층이든 오른쪽 면과 윗면이 밝고 왼쪽 면이 어둡다.
공기의 약속: 색은 명도 단계(0~6)로만 칠하고, 먼 층일수록 안개색에 섞어 대비와 채도를 낮춘다. 점을 흩뿌리는 디더는 쓰지 않는다."""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'assets', 'backgrounds', 'busan_rain'))
H, ROAD = 360, 288                                                    # 화면 높이, 길의 높이
TONE = np.array([(8, 12, 20), (15, 22, 34), (22, 32, 46), (30, 43, 58), (40, 56, 72), (56, 75, 91), (84, 107, 121)], float)
HAZE = np.array((49, 69, 86), float)                                  # 젖은 공기
RUST, MOSS, WARM = np.array((70, 44, 42.)), np.array((30, 52, 48.)), np.array((196, 140, 78.))
GLOW = {'warm': (206, 152, 88), 'dim': (112, 88, 64), 'teal': (78, 150, 160), 'red': (150, 60, 62)}
HANGUL = json.load(open(os.path.join(HERE, 'hangul.json')))


class Layer:
    def __init__(self, W, seed):
        self.W, self.r = W, np.random.default_rng(seed)
        self.t = np.zeros((H, W), np.int8); self.a = np.zeros((H, W), bool)
        self.tint = np.zeros((H, W, 4)); self.em = np.zeros((H, W, 3)); self.warm = np.zeros((H, W))

    def cols(self, x, w): return np.arange(int(round(x)), int(round(x)) + int(round(w))) % self.W

    def rect(self, x, y, w, h, tone, tint=None, k=.6):
        y0, y1 = max(0, int(round(y))), min(H, int(round(y)) + int(round(h)))
        if w < 1 or y1 <= y0: return
        c = self.cols(x, w); self.t[y0:y1, c] = tone; self.a[y0:y1, c] = True; self.em[y0:y1, c] = 0
        self.tint[y0:y1, c] = 0 if tint is None else (*tint, k)

    def line(self, x0, y0, x1, y1, tone, tint=None, w=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1): self.rect(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, 1, tone, tint)

    def erase(self, x, y, w, h): self.a[max(0, int(y)):max(0, int(y + h)), self.cols(x, w)] = False

    def shade(self, x, y, w, h, d):                                   # 물이 흐른 자국, 그늘: 이미 칠한 곳만 한 단계 바꾼다
        y0, y1 = max(0, int(y)), min(H, int(y + h)); c = self.cols(x, w)
        if y1 > y0: self.t[y0:y1, c] = np.clip(self.t[y0:y1, c] + d * self.a[y0:y1, c], 0, 6)

    def glow(self, x, y, w, h, name): self.rect(x, y, w, h, 3); self.em[int(y):int(y + h), self.cols(x, w)] = GLOW[name]

    def spill(self, x, y, rx, ry, k):                                 # 창에서 새어 나온 빛. 그 벽에만 번진다
        for j in range(int(-ry), int(ry) + 1):
            if not 0 <= y + j < H: continue
            for i in range(int(-rx), int(rx) + 1):
                d = np.hypot(i / rx, j / ry)
                if d < 1: p = (int(y + j), int(x + i) % self.W); self.warm[p] = max(self.warm[p], k * np.ceil((1 - d) * 4) / 4)

    def text(self, s, x, y, tone=None, name=None, vertical=False):
        for i, ch in enumerate(s):
            for j, row in enumerate(HANGUL[ch]):
                for k, c in enumerate(row):
                    if c == '#':
                        px, py = (x + k, y + i * 13 + j) if vertical else (x + i * 12 + k, y + j)
                        if name: self.glow(px, py, 1, 1, name)
                        else: self.rect(px, py, 1, 1, tone)

    def finish(self, haze, rise=0, from_y=150):                       # haze: 층 전체의 안개, rise: 땅 가까이에서 더해지는 안개
        rgb = TONE[self.t]; k = self.tint[..., 3:]
        rgb = rgb * (1 - k) + self.tint[..., :3] * k * (.45 + .28 * self.t[..., None])
        rgb = rgb + self.warm[..., None] * WARM * (.25 + .12 * self.t[..., None])
        y = np.arange(H)[:, None, None]; f = haze + rise * np.clip((y - from_y) / (ROAD - from_y), 0, 1) ** 1.5
        f = np.clip(np.round(f * 40) / 40, 0, .96); rgb = rgb * (1 - f) + HAZE * f
        e = self.em.any(-1); rgb[e] = (self.em * (1 - f * .55) + HAZE * f * .55)[e]
        out = np.zeros((H, self.W, 4), np.uint8); out[..., :3] = np.clip(rgb.round(), 0, 255); out[..., 3] = self.a * 255; out[~self.a] = 0
        return out


def noise1(r, n, step):                                               # 좌우로 이어지는 1차원 굴곡
    k = max(2, n // step); g = r.random(k); u = np.arange(n) / n * k; i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f)
    return g[i % k] * (1 - f) + g[(i + 1) % k] * f


def noise2(r, w, h, cx, cy, octaves=4):
    out, amp = np.zeros((h, w)), 1.
    for o in range(octaves):
        kx, ky = cx * 2 ** o, cy * 2 ** o; g = r.random((ky + 2, kx)); u, v = np.arange(w) / w * kx, np.arange(h) / h * ky
        i, j = u.astype(int), v.astype(int); fx, fy = u - i, (v - j)[:, None]; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        at = lambda b, a: g[(j + b)[:, None], ((i + a) % kx)[None, :]]
        out += amp * ((at(0, 0) * (1 - fx) + at(0, 1) * fx) * (1 - fy) + (at(1, 0) * (1 - fx) + at(1, 1) * fx) * fy); amp *= .5
    return out / (2 - 2 * amp)


# ---------- 건물 하나: 어두운 앞면과, 달빛을 받는 오른쪽 옆면 ----------
def building(L, x, top, w, side, fh=12, bay=11, win=(6, 6), seed=0, ruin=.5, base=H, balcony=False, lit=(), roof=True, detail=1.):
    r = np.random.default_rng(seed); x = int(x); total = w + side
    drop = np.zeros(total)                                            # 층 단위로 허물어진 지붕
    if ruin:
        kind = r.choice(['cliff', 'gash', 'lean'])                    # 뚝 잘린 벽, 가운데가 꺼진 지붕, 비스듬히 무너진 쪽
        c = int(total * r.uniform(.3, .6)); wide = int(total * r.uniform(.22, .4)); right = r.random() < .5
        i = np.arange(total)
        if kind == 'cliff': drop[(i >= c) if right else (i < c)] = fh * r.uniform(1.6, 3) * ruin
        elif kind == 'gash': k = 1 - abs(i - c) / wide; drop = np.where(k > 0, fh * (1.4 + 2.4 * k) * ruin, 0)
        else: k = (i - c) / total if right else (c - i) / total; drop = np.where(k > 0, fh * (1 + 5 * k) * ruin, 0)
        cell = np.repeat(r.uniform(-.55, .55, total // 7 + 1), 7)[:total]; drop = np.where(drop > 0, np.maximum(2, drop + cell * fh), 0)
        rough = np.repeat(r.integers(0, 4, total // 2 + 1), 2)[:total]; drop += np.where(drop > 0, rough, 0)
    for c in range(total):
        y = int(top + drop[c]); front = c < w
        L.rect(x + c, y, 1, base - y, 2 if front else 4); L.rect(x + c, y, 1, 1, 4 if front else 6)
    L.rect(x + w, top + drop[w], 1, base - top - drop[w], 5); L.shade(x, top + drop[0] + 1, 2, base, -1)
    floors = int((base - top) // fh)
    for f in range(floors):
        y = top + f * fh + 3
        for c in range(total):                                        # 층 사이의 띠
            if y - 2 > top + drop[c]: L.rect(x + c, y - 2, 1, 1, 3 if c < w else 5)
        n = int((w - 4) // bay); pad = (w - n * bay + bay - win[0]) // 2
        for b in range(n):
            wx = pad + b * bay; gone = drop[wx:wx + win[0]].max() + top > y - 2
            if gone: continue
            q = r.random()
            if (f, b) in lit:
                L.glow(x + wx, y + 1, win[0], win[1], 'warm'); L.rect(x + wx + win[0] // 2, y + 1, 1, win[1], 1); L.em[y + 1 + win[1] // 2:y + 1 + win[1], L.cols(x + wx, 2)] = GLOW['dim']
                L.spill(x + wx + win[0] / 2, y + 4, 15, 12, .5)
            else:
                L.rect(x + wx, y + 1, win[0], win[1], 1 if q < .22 else 0)
                if q < .22: L.rect(x + wx + win[0] - 2, y + 1, 1, win[1] - 2, 2)   # 남은 유리
                elif q < .34: L.rect(x + wx, y + 1, win[0], win[1] // 2, 1)        # 반쯤 내려온 블라인드
                elif q > .9 and detail > .5: L.line(x + wx, y + win[1], x + wx + win[0] - 1, y + 2, 2)
            if balcony: L.rect(x + wx - 1, y + win[1] - 1, win[0] + 2, 1, 4); L.rect(x + wx - 1, y + win[1], win[0] + 2, 2, 2); L.rect(x + wx - 1, y + win[1] + 2, win[0] + 2, 1, 1)
            else: L.rect(x + wx - 1, y + win[1] + 1, win[0] + 2, 1, 3)
            if r.random() < .3 * detail: L.shade(x + wx + r.integers(0, win[0]), y + win[1] + 2, 1, r.integers(4, fh + 5), -1)
            if r.random() < .07 * detail: L.rect(x + wx + 1, y + win[1] + 1, 4, 3, 3); L.rect(x + wx + 1, y + win[1] + 1, 4, 1, 5)   # 실외기
        for b in range(int((side - 3) // 6)):
            if top + drop[w + 2 + b * 6:w + 5 + b * 6].max() < y - 2: L.rect(x + w + 3 + b * 6, y + 1, 2, win[1] - 1, 2)
    edges = [c for c in range(2, total - 2, 3) if drop[c] > 3]
    for c in edges:                                                   # 드러난 층바닥과 휘어진 철근
        if r.random() < .5 * detail: L.rect(x + c, top + drop[c] + 2, int(r.integers(2, 5)), 1, 5 if c > w else 3)
        if r.random() < .28 * detail: h = r.integers(3, 8); L.line(x + c, top + drop[c], x + c + r.integers(-2, 3), top + drop[c] - h, 3, RUST)
    flat = np.nonzero(drop == 0)[0]
    if roof and len(flat) > 22:                                       # 옥상: 난간, 물탱크, 안테나
        a = flat[0]; L.rect(x + a, top - 2, len(flat), 2, 3); L.rect(x + a, top - 2, len(flat), 1, 5)
        t = x + a + int(r.integers(3, max(4, len(flat) - 16))); L.rect(t, top - 10, 11, 8, 2); L.rect(t + 8, top - 10, 3, 8, 4); L.rect(t, top - 10, 11, 1, 5); L.rect(t + 1, top - 3, 2, 2, 0)
        if r.random() < .6: L.rect(t + 15, top - 17, 1, 15, 3); L.rect(t + 13, top - 15, 5, 1, 3)
    return drop


def rubble(L, cx, base, w, h, seed, tone=2):
    r = np.random.default_rng(seed); prof = h * np.sin(np.pi * (np.arange(w) + .5) / w) * (.7 + .3 * noise1(r, w, 7))
    prof = np.repeat(prof[::3], 3)[:w]                                # 덩어리진 윗선
    for i in range(w): L.rect(cx - w // 2 + i, base - prof[i], 1, prof[i] + 4, tone); L.rect(cx - w // 2 + i, base - prof[i], 1, 1, tone + 2 if i > w * .35 else tone + 1)
    for k in range(w // 9):
        i = int(r.integers(3, max(4, w - 8))); y = base - prof[i] * r.uniform(.2, .8); L.rect(cx - w // 2 + i, y, 6, 3, max(0, tone - 1)); L.rect(cx - w // 2 + i, y, 6, 1, tone + 1)
    for k in range(2): i = int(w * r.uniform(.3, .7)); L.line(cx - w // 2 + i, base - prof[i], cx - w // 2 + i + r.integers(-4, 5), base - prof[i] - r.integers(5, 10), tone + 1, RUST)


# ---------- 층 ----------
def sky():                                                            # 밤하늘과 높은 구름
    W = 1280; r = np.random.default_rng(3); y = np.arange(H)[:, None] / ROAD
    n = noise2(r, W, H, 5, 7, 5); stretch = np.clip(y, 0, 1)
    v = .05 + .78 * stretch ** 1.35 + (n - .5) * .5 * (1 - .55 * stretch)
    v = np.round(np.clip(v, 0, 1) * 26) / 26
    a, b, c = np.array((9, 13, 23.)), np.array((24, 35, 51.)), np.array((50, 69, 85.))
    rgb = np.where(v[..., None] < .5, a + (b - a) * v[..., None] * 2, b + (c - b) * (v[..., None] - .5) * 2)
    return np.dstack([rgb.round().astype(np.uint8), np.full((H, W), 255, np.uint8)])


def moon():                                                           # 달과 달무리. 이 그림만 이어 붙이지 않는다
    S = 300; yy, xx = np.mgrid[:S, :S] - S / 2 + .5; d = np.hypot(xx, yy); out = np.zeros((S, S, 4), np.uint8)
    k = np.clip(1 - d / 148, 0, 1) ** 2.7 * .55 + np.clip(1 - d / 46, 0, 1) ** 1.4 * .28
    out[..., :3] = (122, 148, 168); out[..., 3] = np.round(k * 60) / 60 * 255
    disc = d < 19.6; sea = noise2(np.random.default_rng(8), S, S, 26, 26, 2)
    out[disc] = (186, 203, 207, 255); out[disc & (sea > .56)] = (164, 184, 192, 255); out[disc & (np.hypot(xx - 5, yy + 4) > 20.5)] = (146, 168, 180, 255)
    return out


def clouds():                                                         # 달 앞을 지나는 낮은 비구름
    W = 1280; r = np.random.default_rng(15); n = noise2(r, W, H, 4, 12, 5); y = np.arange(H)[:, None]
    band = np.exp(-((y - 96) / 34.) ** 2) * .9 + np.exp(-((y - 168) / 40.) ** 2); k = np.clip((n - .5) * 3.4, 0, 1) * band
    out = np.zeros((H, W, 4), np.uint8); edge = np.clip(np.roll(k, 2, 0) * 1. - k, -1, 1); out[..., :3] = np.array((20, 29, 42)) + np.clip(k - np.roll(k, 4, 0), 0, .3)[..., None].round(2) * np.array((150, 180, 196))
    out[..., 3] = np.clip(np.round(k * 12) / 12, 0, .8) * 255
    return out


def mountains():                                                      # 황령산 능선과 송신탑
    L = Layer(1280, 5)
    for top, amp, tone, s in ((172, 52, 3, 170), (206, 34, 2, 120)):
        m = noise1(L.r, 1280, s) * amp + noise1(L.r, 1280, 24) * 7 + noise1(L.r, 1280, 5) * 2
        for x in range(1280): L.rect(x, top - m[x] + amp * .4, 1, H, tone); L.rect(x, top - m[x] + amp * .4, 1, 1, tone + 1)
    x = 205; y = int(np.nonzero(L.a[:, x])[0][0])
    for k in range(34): w = 5 - k // 8; L.rect(x - w // 2, y - k, 1, 1, 3); L.rect(x + w // 2, y - k, 1, 1, 4); L.rect(x - w // 2, y - k, w if k % 5 == 0 else 1, 1, 3)
    L.glow(x, y - 35, 1, 2, 'red')
    return L.finish(.66, .3, 120)


def far_city():                                                       # 해운대의 부서진 고층과 끊어진 광안대교, 부산타워
    L = Layer(1280, 23); r = L.r; x = 4
    while x < 1262:
        w = int(r.integers(14, 30)); top = int(r.integers(168, 222)); high = r.random() < .2
        if high: w = int(r.integers(15, 20)); top = int(r.integers(84, 128))
        side = int(w * .4); w = min(w, 1268 - x - side)
        if 380 < x < 700: top = max(top, 212)
        if not 380 < x + w < 730 or not high:
            building(L, x, top, w, side, fh=7, bay=5, win=(2, 3), seed=int(x) + 7, ruin=r.choice([0, .9, 1.6]), roof=False, detail=.25)
            if high: L.rect(x + w // 2, top - 12, 1, 14, 3)
        x += w + side + int(r.integers(-2, 12))
    a, b, deck = 424, 652, 206                                        # 광안대교: 주탑, 주케이블, 행어, 이층 상판
    cable = lambda x: 112 + 82 * (1 - abs((x - a) / (b - a) * 2 - 1) ** 2) if a <= x <= b else 112 + 90 * min(1, (min(abs(x - a), abs(x - b)) / 130)) ** .9
    for x in range(a - 130, b + 131):
        gone = 526 < x < 584; y = cable(x)
        if not gone or x < 536: L.rect(x, y, 1, 2, 2)
        if (x - a) % 9 == 0 and not 516 < x < 596: L.rect(x, y, 1, deck - y, 3)
        if not 536 < x < 578 - (x % 3): L.rect(x, deck, 1, 3, 1); L.rect(x, deck, 1, 1, 5); L.rect(x, deck + 9, 1, 2, 1); L.rect(x, deck + 9, 1, 1, 4)
        if x % 8 < 1 and not 534 < x < 582: L.rect(x, deck + 2, 1, 8, 2)
    for k in range(3): L.line(537 - k, deck + k * 4, 549 - k * 3, deck + 17 + k * 2, 2)          # 꺾여 늘어진 상판
    L.line(536, cable(536), 543, deck - 14, 2)
    for t in (a, b):
        for d in (-7, 5): L.rect(t + d, 104, 3, H, 2); L.rect(t + d + 2, 104, 1, H, 5)
        for y in (112, 148, 184): L.rect(t - 5, y, 11, 3, 2); L.rect(t - 5, y, 11, 1, 4)
        L.glow(t + 6, 101, 1, 2, 'red')
    t = 838; L.rect(t, 120, 5, H, 2); L.rect(t + 3, 120, 2, H, 5)      # 부산타워
    for y, w in ((114, 15), (118, 19), (122, 13)): L.rect(t + 2 - w // 2, y, w, 4, 2); L.rect(t + 2 + w // 4, y, w // 4, 4, 5); L.rect(t + 2 - w // 2, y, w, 1, 4)
    L.rect(t + 1, 106, 3, 8, 3); L.rect(t + 2, 90, 1, 17, 3); L.glow(t + 2, 88, 1, 2, 'red')
    return L.finish(.6, .34, 130)


def mid_buildings():                                                  # 무너진 아파트 단지
    L = Layer(1600, 37); r = L.r; x = 8; k = 0
    while x < 1560:
        flat = r.random() < .55; w = int(r.integers(56, 96) if flat else r.integers(34, 54)); side = int(r.integers(12, 22)); top = int(r.integers(140, 196))
        w = min(w, 1588 - x - side)
        if 400 < x + w and x < 640: top = max(top, 226)              # 첫 화면에서 광안대교가 보이게 비워 둔다
        if w < 26: break
        lit = [(int(r.integers(2, 6)), int(r.integers(0, 4)))] if r.random() < .34 else ()
        building(L, x, top, w, side, fh=11, bay=10 if flat else 8, win=(6, 5) if flat else (4, 5), seed=300 + k, ruin=r.choice([.8, 1.3, 2]), balcony=flat, lit=lit, detail=.6)
        x += w + side + int(r.integers(-4, 34)); k += 1
    for x in range(30, 1600, 130): rubble(L, x + int(r.integers(-30, 30)), ROAD - 4, int(r.integers(70, 130)), int(r.integers(14, 30)), x)
    L.rect(0, ROAD - 6, 1600, H, 2)
    return L.finish(.44, .4)


def shop(L, x, w, seed, name=None, glow=None, open_=False):           # 일층 가게: 간판, 찢어진 차양, 셔터
    r = np.random.default_rng(seed); y = ROAD - 30; L.rect(x, y, w, 30, 1); L.rect(x + w - 1, y, 1, 30, 4)
    L.rect(x + 1, y - 2, w - 3, 13, 1); L.rect(x + 1, y - 2, w - 3, 1, 4); L.rect(x + 1, y + 10, w - 3, 1, 0)
    if name: L.text(name, x + (w - len(name) * 12) // 2, y - 1, tone=4, name=glow)
    if open_: L.rect(x + 3, y + 13, w - 8, 17, 0); L.rect(x + 3, y + 20, w - 8, 1, 2); L.rect(x + 7, y + 15, 1, 15, 2); return
    L.rect(x + 3, y + 13, w - 8, 17, 2)
    for j in range(14, 30, 3): L.rect(x + 3, y + j, w - 8, 1, 1)
    if r.random() < .7: a = int(r.integers(4, max(5, w - 18))); L.rect(x + a, y + 21, 10, 9, 0); L.line(x + a, y + 21, x + a + 10, y + 23, 3)   # 찢긴 셔터


def street():                                                         # 길 건너 상가
    L = Layer(1600, 41); r = L.r; L.rect(0, ROAD - 2, 1600, H, 2); L.rect(0, ROAD - 2, 1600, 1, 4)
    spec = [(36, 132, 92, 20, 1.2, [(3, 2)], '약국'), (196, 178, 60, 14, .7, [], None), (330, 120, 104, 22, 1.5, [(5, 6), (8, 2)], '식당'), (520, 212, 70, 16, .5, [(2, 1)], None),
            (690, 144, 96, 20, 1.4, [], '모텔'), (864, 176, 62, 14, .8, [(3, 3)], None), (990, 128, 98, 22, 1.2, [(4, 1)], '횟집'), (1170, 170, 70, 16, 1.5, [], None), (1300, 136, 90, 20, .9, [(6, 5)], '약국'), (1470, 174, 66, 14, 1.3, [(2, 2)], None)]
    names = ['부산식당', '미용실', '노래방', '세탁소', '해운대', '자갈치']
    for i, (x, top, w, side, ruin, lit, sign) in enumerate(spec):
        building(L, x, top, w, side, fh=14, bay=13, win=(8, 7), seed=500 + i, ruin=ruin, lit=lit, base=ROAD)
        L.shade(x, top + 6, w // 2, 3, 0); n = 2 if w > 80 else 1; sw = w // n
        for s in range(n): shop(L, x + s * sw, sw, i * 7 + s, names[(i * 2 + s) % 6] if sw > 44 and (i + s) % 3 else None, None, (i + s) % 4 == 1)
        L.rect(x + w, ROAD - 32, side, 32, 3); L.rect(x + w, ROAD - 32, side, 1, 5)
        if sign:                                                      # 세로 간판. 몇 개만 아직 켜져 있다
            on = {36: 'teal', 690: 'red', 1300: 'teal'}.get(x); sx, sy = x + w - 17, top + 46; h = len(sign) * 13 + 5
            L.rect(sx - 2, sy - 3, 16, h, 1); L.rect(sx - 2, sy - 3, 16, 1, 4); L.rect(sx + 13, sy - 3, 1, h, 4); L.text(sign, sx, sy, tone=4, name=on, vertical=True)
        for k in range(3): c = int(r.integers(4, w - 4)); L.shade(x + c, top + int(r.integers(26, 60)), 2, int(r.integers(16, 44)), -1)
    for cx, w, h in ((172, 60, 17), (312, 46, 12), (492, 60, 20), (664, 54, 13), (842, 50, 18), (966, 44, 12), (1150, 52, 19), (1284, 44, 12), (1444, 60, 18), (1580, 50, 12)): rubble(L, cx, ROAD - 1, w, h, cx, 2)
    for cx in (262, 620, 1060, 1400):                                 # 버려진 차
        y = ROAD - 2
        for j, (a, b) in enumerate([(-9, 10), (-11, 12), (-13, 14), (-15, 16), (-25, 25), (-27, 27), (-28, 28), (-28, 28), (-28, 28), (-27, 28)]): L.rect(cx + a, y - 15 + j, b - a, 1, 2, RUST, .35)
        L.rect(cx - 9, y - 15, 19, 1, 5); L.rect(cx - 10, y - 13, 9, 3, 0); L.rect(cx + 2, y - 13, 10, 3, 0); L.rect(cx - 27, y - 11, 54, 1, 4, RUST, .3)
        for w in (-17, 17): L.rect(cx + w - 4, y - 7, 8, 7, 0); L.rect(cx + w - 1, y - 4, 2, 2, 2)
    return L.finish(.17, .44)


POLES = (150, 560, 960, 1330)
def poles():                                                          # 전봇대와 변압기
    L = Layer(1600, 53)
    for i, p in enumerate(POLES):
        L.rect(p, 84, 5, H, 1); L.rect(p + 3, 84, 2, H, 3); L.rect(p + 4, 84, 1, H, 4)
        for y, w in ((96, 38), (110, 28)): L.rect(p + 2 - w // 2, y, w, 2, 1); L.rect(p + 2 - w // 2, y, w, 1, 3)
        for d in (-17, -9, 10, 18): L.rect(p + 2 + d, 92, 2, 4, 3)
        L.rect(p + 6, 124, 9, 15, 1); L.rect(p + 12, 124, 3, 15, 3); L.rect(p + 6, 124, 9, 1, 4); L.rect(p + 6, 130, 8, 1, 0)
        for y in range(160, 280, 9): L.rect(p - 1 if y % 2 else p + 5, y, 1, 1, 3)
        L.rect(p - 1, 232, 6, 14, 2); L.rect(p, 234, 4, 2, 3); L.shade(p + 1, 139, 1, 60, -1)
    return L.finish(.12, .34)


def wires():                                                          # 처진 전선. 전봇대와 같은 속도로 움직인다
    L = Layer(1600, 54)
    for i, a in enumerate(POLES):
        b = POLES[(i + 1) % 4] + (1600 if i == 3 else 0)
        for dx, y, sag in ((-15, 92, 34), (-7, 92, 40), (12, 92, 31), (-10, 110, 52), (12, 110, 46)):
            broken = i == 1 and y == 110 and dx > 0
            for x in range(a + 2 + dx, b + 2 + dx):
                u = (x - a - 2 - dx) / (b - a)
                if broken and .42 < u < .98: continue
                L.rect(x, y + (sag * 4 * u * (1 - u) if not broken else 190 * (u / .42) ** 2.2 * .8), 1, 1 if not broken or u < .3 else 3, 1)
    return L.finish(.1, .2)


def near():                                                           # 철조망, 앙상한 나무, 녹슨 철골
    L = Layer(1600, 57); r = L.r
    def branch(q, x, y, a, n, w):
        x2, y2 = x + np.cos(a) * n, y - np.sin(a) * n; L.line(x, y, x2, y2, 1, None, max(1, round(w)))
        if w >= 2: L.line(x + round(w) - 1, y, x2 + round(w) - 1, y2, 3)
        if n > 6:
            for s in (-1, 1): branch(q, x2, y2, a + s * q.uniform(.22, .62), n * q.uniform(.62, .8), w * .6)
    for cx, h, s in ((330, 112, 1), (1120, 126, 5)): q = np.random.default_rng(s); branch(q, cx, ROAD + 2, np.pi / 2 + .08, h * .34, 5)
    for x0, x1 in ((400, 540), (770, 930), (1380, 1540)):
        gap = (x0 + x1) // 2 + 14
        for x in range(x0, x1):
            for y in range(ROAD - 46, ROAD):
                if ((x + y) % 8 == 0 or (x - y) % 8 == 0) and ((x - gap) / 15) ** 2 + ((y - ROAD) / 26) ** 2 > 1: L.rect(x, y, 1, 1, 3)
            for y in (ROAD - 50, ROAD - 55): L.rect(x, y + (x // 12) % 2, 1, 1, 2)
        for x in range(x0, x1 + 1, 35): L.rect(x, ROAD - 58, 2, 60, 1); L.rect(x + 1, ROAD - 58, 1, 60, 4)
    for cx, lean in ((700, 26), (1250, -22)):                         # 무너진 건물의 철골
        for d in (0, 44):
            for k in range(66): L.rect(cx + d + lean * k / 66, ROAD - k, 5, 1, 2, RUST, .5); L.rect(cx + d + 4 + lean * k / 66, ROAD - k, 1, 1, 4, RUST, .4)
        L.line(cx + lean * .62 - 8, ROAD - 41, cx + 58 + lean * .62, ROAD - 46, 2, RUST, 2); L.line(cx + 4, ROAD - 2, cx + 46 + lean * .6, ROAD - 40, 2, RUST)
    for cx in (40, 236, 470, 640, 860, 1030, 1190, 1460): rubble(L, cx, ROAD + 2, int(r.integers(50, 96)), int(r.integers(8, 16)), cx, 1)
    L.rect(0, ROAD, 1600, H, 1)
    return L.finish(.1, .26)


def front():                                                          # 맨 앞의 어두운 잔해와 풀. 발보다 아래에만 있다
    L = Layer(1600, 77); r = L.r
    for cx in range(60, 1600, 170): rubble(L, cx + int(r.integers(-50, 50)), H, int(r.integers(46, 90)), int(r.integers(9, 20)), cx, 0)
    for cx in range(20, 1600, 96):
        x = cx + int(r.integers(-30, 30))
        for k in range(6): h = r.integers(7, 17); L.line(x + k * 2, H, x + k * 2 + r.integers(-4, 6), H - h, 0, MOSS if k % 3 == 0 else None)
    return L.finish(0)


LAYERS = [('01_sky', sky), ('02_moon', moon), ('03_clouds', clouds), ('04_mountains', mountains), ('05_far_city', far_city), ('06_mid_buildings', mid_buildings),
          ('07_street', street), ('08_poles', poles), ('09_wires', wires), ('10_near', near), ('11_front', front)]


def main():
    from concurrent.futures import ProcessPoolExecutor
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor() as pool: images = list(pool.map(draw, [f.__name__ for _, f in LAYERS]))
    for (name, _), img in zip(LAYERS, images): Image.fromarray(img, 'RGBA').save(os.path.join(OUT, name + '.png'), optimize=True)
    if len(sys.argv) > 1:
        cam, view = int(sys.argv[2]) / 2 if len(sys.argv) > 2 else 0, Image.new('RGBA', (640, H)); speed = (.02, .028, .03, .05, .1, .2, .34, .5, .5, .6, 1.25)
        for (name, _), img, k in zip(LAYERS, images, speed):
            im = Image.fromarray(img, 'RGBA'); x = -int(cam * k)
            if name == '02_moon': view.alpha_composite(im.crop((0, 75, 300, 300)), (315, 0)); continue
            for o in (x % -img.shape[1], x % -img.shape[1] + img.shape[1]):
                if o < 640: c = im.crop((max(0, -o), 0, min(img.shape[1], 640 - o), H)); view.alpha_composite(c, (max(0, o), 0))
        view.resize((1280, 720), 0).save(sys.argv[1])


def draw(name): return globals()[name]()


if __name__ == '__main__': main()
