"""파괴된 부산 배경 4장(하늘/스카이라인/중경/전경)을 만든다. 실행: python3 tools/backgrounds/make_bg.py"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from bgkit import *

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'backgrounds', 'busan_ruins'))
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
ROAD_Y = 152          # 중경의 도로 윗선. 캐릭터가 서는 바닥은 게임 지형이 이 위에 그려진다.


def bayer(L): return BAYER[L.YY % 4, L.XX % 4]


def smoke(L, cx, y0, ytop, w0, w1, seed, vmax=1):
    """검은 연기 기둥. 반투명 없이 덩어리(노이즈)로 위쪽을 풀고, 가장자리 1~2px만 점 디더."""
    N = L.fbm(10, 9, seed, 3)
    N2 = L.fbm(6, 5, seed + 9, 2)
    fr = np.clip((y0 - L.YY) / (y0 - ytop), 0, 1)
    width = w0 + (w1 - w0) * fr
    d = L.dx(cx) - 12 * np.sin(fr * 3 + seed) * fr
    thr = width * (.55 + .75 * N)
    ok = (L.YY <= y0) & (L.YY >= ytop) & (N2 > fr * .78)
    inside = (np.abs(d) < thr - 1.5) & ok
    edge = (np.abs(d) < thr) & ((L.XX + L.YY) % 2 == 0) & ~inside & ok
    m = inside | edge
    L.paint(m & (N < .52), 0)
    L.paint(m & (N >= .52), vmax)


def rubble(L, cx, base, w, h, seed, v=2):
    r = np.random.default_rng(seed)
    pts = [(-w / 2, base)]
    n = 6
    for i in range(1, n):
        pts.append((-w / 2 + w * i / n, base - h * np.sin(np.pi * i / n) * r.uniform(.55, 1.0)))
    pts.append((w / 2, base))
    m = L.poly(cx, pts)
    L.paint(m, v)
    top = m & ~np.roll(m, 1, 0)                     # 윗면에 빛 받는 줄
    L.paint(top, min(5, v + 2))
    for k in range(int(w / 5)):                     # 부서진 콘크리트 덩이 + 철근
        px_ = cx + r.uniform(-w / 2, w / 2)
        L.paint(L.rect(px_, -1, base - h * r.uniform(.2, .7), 1, base - h * r.uniform(.1, .4)) & m, 1)
    for k in range(3):
        x = cx + r.uniform(-w / 3, w / 3); y = base - h * np.sin(np.pi * (x - cx + w / 2) / w) - 1
        L.paint(L.line(x, (0, y), (r.uniform(-4, 4), y - r.uniform(5, 10)), .5), 2, 1)


# ============================== 1. 하늘 (불지른 하늘, 불투명) ==============================
def sky():
    L = Layer(960, 11)
    L.fires = [(150, 128, 1.15, 120, 40), (520, 125, 1.0, 130, 38), (810, 130, 1.1, 100, 36)]
    t = L.YY / H
    base = .1 + 2.2 * t ** 1.5 + (bayer(L) - .5) * .9
    L.paint(np.ones((H, 960), bool), 0)
    L.v[:] = np.clip(np.floor(base), 0, 5)
    n = L.fbm(9, 6, 31, 5)
    band = 1 - np.abs(L.YY - 78) / 80
    c = n + .16 * band - .02
    cloud = (c > .52) & (L.YY < 150)
    lev = np.digitize(c, [.52, .57, .63, .70])      # 구름 단계 1..4
    L.v[cloud] = np.clip(lev[cloud] - 1, 0, 3)
    L.ht[(L.YY > 85)] = 1                           # 지평선 쪽은 그을린 갈색
    ex = np.zeros_like(cloud); ex[1:] = cloud[:-1] & ~cloud[1:]  # 구름 아랫단은 불빛을 받는다
    L.v[ex & (L.YY > 80)] = 4
    L.a[:] = True
    ground = np.maximum(0, (L.YY - 60) / 120.0) * .3
    return L.finish(sky_glow=ground)


# ============================== 2. 스카이라인 (해운대 고층 + 광안대교 + 산) ==============================
def skyline():
    L = Layer(960, 23)
    r = np.random.default_rng(5)
    L.fires = [(150, 118, .9, 70, 30), (520, 116, .8, 80, 30), (810, 120, .9, 60, 28)]
    ridge = 96 + 30 * L.fbm(5, 2, 7, 3)[0]
    L.paint(L.YY >= ridge[None, :], 0, 1)           # 뒤쪽 산등성이
    # 먼 건물 줄(어둡고 낮음)과 가까운 건물 줄
    for band, (v, ytop, ybot, wmin, wmax, step) in enumerate(((0, 70, 135, 9, 16, 15), (1, 88, 150, 10, 20, 19))):
        x = r.uniform(0, 12)
        while x < 960 - 14:
            w = r.uniform(wmin, wmax); top = r.uniform(ytop, ytop + 38)
            if band == 0 and r.random() < .22: top = r.uniform(24, 46); w = r.uniform(8, 11)    # 해운대 초고층
            jag = np.cumsum(r.integers(-1, 2, 40)) * 1.5
            d = L.dx1(x + w / 2); cols = np.abs(d) <= w / 2
            ty = top + (jag[np.clip((d + w / 2).astype(int), 0, 39)] if r.random() < .6 else np.zeros(L.W))
            m = cols[None, :] & (L.YY >= ty[None, :]) & (L.YY <= ybot)
            L.paint(m, v, 1)
            L.paint(m & (L.dx(x + w / 2) < -w / 2 + 1), v + 1, 1)        # 왼쪽 모서리 면
            if top < 50:                                                   # 꼭대기 왕관 단
                L.paint(L.rect(x + w / 2, -2, top - 5, 2, top), v, 1)
            for k in range(int(w // 4)):                                   # 드문 불빛 창
                if r.random() < .45:
                    wx, wy = x + 2 + k * 4, r.uniform(top + 6, max(top + 8, ybot - 20))
                    L.glow(L.rect(wx, 0, wy, 1, wy + 1), 3)
            x += w + r.uniform(1, step)
    # 광안대교: 주탑 두 개, 주케이블, 행어, 상판 일부 붕괴
    bx0, bx1, deck = 330, 630, 120
    for tx in (bx0, bx1):
        L.paint(L.rect(tx, -5, 40, -2, deck + 6) | L.rect(tx, 2, 40, 5, deck + 6) | L.rect(tx, -5, 58, 5, 60) | L.rect(tx, -5, 84, 5, 86), 1, 1)
    for sx, ex_, sag in ((bx0, bx1, 62), (bx0 - 170, bx0, 30), (bx1, bx1 + 170, 30)):
        for xx in range(int(sx), int(ex_) + 1):
            u = (xx - sx) / (ex_ - sx) if ex_ != sx else 0
            if sx == bx0 - 170: yy = 44 + (deck - 44) * (1 - (1 - u) ** 2)
            elif sx == bx1: yy = 44 + (deck - 44) * u ** 2
            else: yy = 44 + sag * 4 * u * (1 - u) * (.5 + .5)
            if not (505 < xx < 548): L.paint(L.rect(xx, 0, yy, 0, yy + 2), 1, 1)
            if xx % 5 == 0 and not (498 < xx < 552): L.paint(L.rect(xx, 0, yy, 0, deck), 0, 1)
    L.paint(L.rect(0, 170, deck, 790, deck + 3) & ~L.rect(0, 506, deck - 1, 547, deck + 4), 1, 1)
    L.paint(L.rect(0, 170, deck + 4, 790, deck + 7) & ~L.rect(0, 500, deck, 552, deck + 8), 0, 1)
    for k in range(5):                                                      # 끊어진 케이블이 늘어짐
        L.paint(L.line(505, (0, deck), (-2 - k * .4, deck + 8 + k * 2), .6), 1, 1)
    L.paint(L.YY >= 142, 0, 1)                                               # 바닥 안개 띠
    L.paint((L.YY >= 142) & (bayer(L) > .5) & (L.YY < 146), 1, 1)
    # 스카이라인 위의 화재와 연기
    for fx, fy, h in ((82, 100, 9), (236, 108, 7), (455, 96, 10), (700, 104, 8), (900, 102, 9)):
        L.paint(L.rect(fx, -5, fy, 5, fy + 6), 1, 1)
        smoke(L, fx, fy - 2, 2, 3, 20, int(fx), 1)
    for fx, fy, h in ((82, 100, 9), (236, 108, 7), (455, 96, 10), (700, 104, 8), (900, 102, 9)):
        L.flame(fx, fy, h, 4, seed=fx)
    return L.finish(sky_glow=np.maximum(0, (L.YY - 70) / 110.0) * .2)


# ============================== 3. 중경 (무너진 상가, 뒤집힌 차, 불, 연기) ==============================
def building(L, cx, w, top, floors, seed, fire_floors=(), bite=None):
    r = np.random.default_rng(seed)
    base = ROAD_Y
    jag = np.cumsum(r.integers(-2, 3, int(w) + 2)) * 1.3
    d = L.dx1(cx); cols = np.abs(d) <= w / 2
    ty = top + jag[np.clip((d + w / 2).astype(int), 0, int(w) + 1)]
    body = cols[None, :] & (L.YY >= ty[None, :]) & (L.YY <= base)
    L.paint(body, 2)
    L.paint(body & (L.dx(cx) <= -w / 2 + 2), 3)                        # 왼쪽 빛 받는 모서리
    L.paint(body & (L.dx(cx) >= w / 2 - 2), 1)
    cw, ch = 6, 8
    u = L.dx(cx) + w / 2; rel = L.YY - top
    cellx, celly = (u // cw).astype(int), (rel // ch).astype(int)
    win = ((u % cw) >= 2) & ((u % cw) <= cw - 2) & ((rel % ch) >= 2) & ((rel % ch) <= ch - 3) & body & (L.YY < base - 22) & (rel > 3)
    hsh = (cellx * 73 + celly * 151 + seed * 31) % 10
    L.paint(win & (hsh < 7), 0)                                         # 깨진 유리창: 어두운 안쪽
    L.paint(win & (hsh == 7), 0)
    L.paint(win & (hsh < 7) & (((u % cw) + (rel % ch)) % 4 == 0) & (hsh % 2 == 0), 4)     # 유리 파편 반짝임
    L.paint(win & (hsh >= 8), 1)                                        # 창틀만 남음
    for fl in fire_floors:                                              # 창 안에서 타는 불
        wm = win & (celly == fl) & (hsh < 8)
        for wx in np.unique(cellx[wm]):
            L.flame(cx - w / 2 + wx * cw + cw / 2, top + fl * ch + ch - 2, 9, 3, seed=seed + int(wx), clip=wm)
    if bite:                                                            # 무너져 내부가 드러난 부분
        bx, by, bw, bh = bite
        m = L.ell(cx + bx, top + by, bw, bh) & body
        L.paint(m, 0)
        for k in range(int(bh // 5)):
            yy = top + by - bh + 5 + k * 5
            L.paint(L.rect(cx + bx, -bw * .8, yy, bw * .6, yy) & m, 3)  # 드러난 바닥 슬래브
        for k in range(4):
            L.paint(L.line(cx + bx - bw + k * bw * .6, (0, top + by - bh + 4), (r.uniform(-2, 2), top + by - bh - r.uniform(5, 11)), .5), 3, 1)
    # 1층 상가: 찢어진 차양과 간판
    aw = L.rect(cx, -w / 2 + 2, base - 20, w / 2 - 2, base - 16)
    L.paint(aw & (np.abs(L.dx(cx)) < w / 2) & ((L.XX + (L.YY // 2)) % 9 != 0), 2, 2)
    L.paint(L.rect(cx, -w / 2, base - 15, w / 2, base), 1)
    for k in range(int(w // 14)):
        sx = cx - w / 2 + 8 + k * 14
        L.paint(L.rect(sx, -4, base - 13, 4, base - 1), 0)               # 터진 쇼윈도
        L.paint(L.line(sx, (-3, base - 12), (3, base - 3), .5), 4)         # 금 간 유리
    sign = L.rect(cx - w / 2 + 3, 0, top + 14, 4, top + 14 + r.integers(14, 24))                     # 세로 돌출 간판
    L.paint(sign & body, 1, 2)
    L.paint(L.rect(cx - w / 2 + 3, 1, top + 16, 3, top + 17) & body, 3, 3)


def car(L, cx, kind, seed):
    base = ROAD_Y
    r = np.random.default_rng(seed)
    if kind == 'flip':                                                  # 뒤집힌 차: 바퀴가 위
        body = L.rect(cx, -13, base - 7, 13, base - 1) | L.poly(cx, [(-9, base - 7), (-6, base - 11), (6, base - 11), (10, base - 7)])
        L.paint(body, 2, 1)
        L.paint(L.rect(cx, -13, base - 1, 13, base - 1), 0)
        L.paint(L.poly(cx, [(-7, base - 7), (-5, base - 10), (5, base - 10), (8, base - 7)]), 0)   # 깨진 창
        for wx in (-8, 8):
            L.paint(L.ell(cx + wx, base - 12, 3, 3), 0); L.paint(L.ell(cx + wx, base - 12, 1.4, 1.4), 3)
        L.paint(L.rect(cx, -12, base - 7, 12, base - 7), 4)
    elif kind == 'tilt':                                                # 기울어 박힌 차
        body = L.poly(cx, [(-14, base), (-14, base - 6), (-8, base - 9), (-4, base - 13), (6, base - 13), (12, base - 8), (14, base - 7), (14, base)])
        L.paint(body, 2, 1)
        L.paint(L.poly(cx, [(-5, base - 9), (-3, base - 12), (5, base - 12), (8, base - 9)]), 0)
        L.paint(L.line(cx, (-3, base - 11), (3, base - 9), .5), 4)
        L.paint(L.ell(cx - 8, base - 1, 3.3, 3.3), 0); L.paint(L.ell(cx - 8, base - 1, 1.3, 1.3), 2)
        L.paint(body & ~np.roll(body, 1, 0), 4)
    else:                                                               # 불에 탄 뼈대
        body = L.rect(cx, -13, base - 5, 13, base - 2)
        L.paint(body, 1, 1)
        L.paint(L.rect(cx, -7, base - 11, 6, base - 5), 1, 1)
        L.paint(L.rect(cx, -5, base - 10, 4, base - 6), 0)
        for wx in (-8, 8):
            L.paint(L.ell(cx + wx, base - 1.5, 3.4, 3.4), 0); L.paint(L.ell(cx + wx, base - 1.5, 1.4, 1.4), 2)


def mid():
    L = Layer(1280, 41)
    r = np.random.default_rng(9)
    # 길: 도로 바닥(게임 지형 뒤에 깔리는 띠)
    road = L.YY >= ROAD_Y
    L.paint(road, 1)
    L.paint(L.YY == ROAD_Y, 3)
    L.paint(road & (L.YY < ROAD_Y + 4) & (bayer(L) > .6), 2)
    crack = L.fbm(30, 3, 77, 2)
    L.paint(road & (L.YY > ROAD_Y + 6) & (np.abs(crack - .5) < .018), 0)
    for lx in range(40, 1280, 120):                                        # 낡은 차선 도막
        L.paint(L.rect(lx, 0, ROAD_Y + 14, 36 + r.integers(-10, 10), ROAD_Y + 15), 3)
    # 건물: x, 폭, 지붕 높이, 층수, 불 층, 무너진 부분
    spec = [(85, 54, 72, 5, (1,), (8, 16, 10, 10)), (262, 42, 94, 3, (), None), (410, 62, 64, 6, (2,), (-8, 14, 11, 11)),
            (600, 46, 88, 3, (0,), (4, 14, 9, 8)), (775, 58, 76, 5, (), (-4, 12, 11, 10)), (950, 44, 92, 3, (1,), None),
            (1120, 60, 68, 5, (3,), (4, 16, 11, 10))]
    for i, (cx, w, top, fl, ff, bite) in enumerate(spec):
        building(L, cx, w, top, fl, 100 + i, ff, bite)
    # 건물 사이의 잔해 더미
    for cx, w, h in ((170, 50, 15), (338, 40, 12), (520, 44, 14), (690, 46, 16), (865, 40, 11), (1040, 42, 15), (1215, 48, 13)):
        rubble(L, cx, ROAD_Y, w, h, int(cx))
    # 자동차
    for cx, kind in ((220, 'flip'), (470, 'tilt'), (655, 'burnt'), (905, 'flip'), (1085, 'burnt'), (1245, 'tilt')):
        car(L, cx, kind, cx)
    # 전신주와 늘어진 전선
    for px_ in (45, 335, 735, 1160):
        L.paint(L.rect(px_, -1, 62, 1, ROAD_Y), 1)
        L.paint(L.rect(px_, -6, 66, 6, 67), 1)
    for a, b in ((45, 335), (335, 735), (735, 1160), (1160, 1325)):
        for xx in range(a, b):
            yy = 66 + 12 * np.sin(np.pi * (xx - a) / (b - a))
            L.paint(L.rect(xx, 0, yy, 0, yy), 1)
    # 연기: 불난 건물과 차 위
    for fx, fy, top, s in ((96, 70, 0, 3), (420, 90, 0, 4), (600, 100, 20, 5), (1130, 85, 0, 6), (655, ROAD_Y - 6, 36, 7), (1085, ROAD_Y - 6, 40, 8)):
        smoke(L, fx, fy, top, 4, 26, s, 1)
    # 불 (차, 잔해)
    for fx, h, w in ((655, 11, 5), (1085, 12, 5), (338, 10, 4), (1215, 9, 4), (220, 6, 3), (905, 6, 3)):
        L.flame(fx, ROAD_Y - 8, h, w, seed=fx)
    return L.finish(sky_glow=np.maximum(0, (L.YY - 60) / 120.0) * .2)


# ============================== 4. 전경 (콘크리트 잔해, 도로 파편, 작은 불꽃) ==============================
def foreground():
    L = Layer(1280, 77)
    r = np.random.default_rng(13)
    for cx in sorted(r.uniform(0, 1280, 17)):
        w = r.uniform(10, 26); h = r.uniform(4, 12)
        rubble(L, cx, 180, w, h, int(cx), v=0)                       # 낮고 어두운 잔해
    for cx in sorted(r.uniform(0, 1280, 9)):                           # 부서진 도로 슬래브
        w = r.uniform(18, 34)
        m = L.poly(cx, [(-w / 2, 180), (-w / 2 + 3, 170), (w / 2 - 6, 168), (w / 2, 180)])
        L.paint(m, 1); L.paint(m & ~np.roll(m, 1, 0), 3); L.paint(L.line(cx, (-2, 175), (3, 171), .5) & m, 0)
    for cx in sorted(r.uniform(0, 1280, 6)):                           # 삐져나온 철근
        L.paint(L.line(cx, (0, 179), (r.uniform(-5, 5), r.uniform(150, 162)), .55), 0)
    for fx in (210, 540, 905, 1190):
        L.flame(fx, 177, 7, 3, seed=fx)                                # 작은 불꽃
    emb = L.rect(0, 0, 0, 0, 0)
    for k in range(28):                                                # 날리는 불씨 (2px 덩어리)
        ex, ey = r.uniform(0, 1280), r.uniform(100, 175)
        L.glow(L.rect(ex, 0, ey, 1, ey + 1), int(r.choice([3, 4, 4, 5])))
    return L.finish()


def validate(name, img, seam=True):
    errs = []
    a = img[..., 3]
    if not set(np.unique(a)) <= {0, 255}: errs.append('반투명 픽셀')
    bad = {tuple(p) for p in img[a == 255][:, :3]} - PALETTE
    if bad: errs.append(f'팔레트 밖 색 {len(bad)}개')
    if seam:
        diff = lambda i, j: np.abs(img[:, i].astype(int) - img[:, j].astype(int)).sum() / H
        s = diff(-1, 0); avg = np.mean([diff(i, i + 1) for i in range(0, img.shape[1] - 1, 7)])
        if s > max(avg * 2.5, 30): errs.append(f'이음새 불연속 {s:.1f} (평균 {avg:.1f})')
        print(f'  {name}: 이음새 차이 {s:.1f} / 인접 열 평균 {avg:.1f}')
    return errs


def composite(layers, camx, factors, scale=4):
    out = np.zeros((H, 320, 4), np.uint8); out[..., 3] = 255
    for img, f in zip(layers, factors):
        W = img.shape[1]
        cols = (np.arange(320) + int(camx * f)) % W
        sl = img[:, cols]; m = sl[..., 3] == 255
        out[m] = sl[m]
    return Image.fromarray(out, 'RGBA').resize((320 * scale, H * scale), Image.NEAREST)


def main():
    os.makedirs(OUT, exist_ok=True)
    layers = {'01_far_sky': (sky(), .05), '02_far_skyline': (skyline(), .15), '03_mid': (mid(), .5), '04_foreground': (foreground(), 1.25)}
    errs = []
    manifest = {'artSize': [320, 180], 'scale': 4, 'viewSize': [1280, 720], 'roadY': ROAD_Y, 'layers': {}}
    for name, (img, f) in layers.items():
        Image.fromarray(img, 'RGBA').save(os.path.join(OUT, name + '.png'))
        errs += [f'{name}: {e}' for e in validate(name, img)]
        manifest['layers'][name] = {'file': name + '.png', 'size': [img.shape[1], img.shape[0]], 'parallax': f, 'opaque': name == '01_far_sky', 'loopX': True}
    json.dump(manifest, open(os.path.join(OUT, 'layers.json'), 'w'), indent=2, ensure_ascii=False)
    pv = os.path.join(OUT, '_preview'); os.makedirs(pv, exist_ok=True)
    imgs = [v[0] for v in layers.values()]; fs = [v[1] for v in layers.values()]
    for cam in (0, 420):
        composite(imgs, cam, fs).save(os.path.join(pv, f'composite_cam{cam}.png'))
    for e in errs: print('  X', e)
    print('오류', len(errs)); sys.exit(1 if errs else 0)


if __name__ == '__main__':  # make_rain.py가 건물과 잔해 그리는 함수를 가져다 쓴다
    main()
