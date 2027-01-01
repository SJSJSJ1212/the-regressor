"""비 오는 밤의 부산 배경 6장을 만든다. 실행: python3 tools/backgrounds/make_rain.py
make_bg.py의 거리(건물, 잔해, 차, 광안대교의 자리)를 그대로 쓰고, 불타는 저녁 대신 달빛과 꺼져 가는 불빛으로 칠한다.
색은 명도 단계(0..5)와 빛의 종류로 정하고, 먼 층일수록 안개색에 가까워진다."""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bgkit import Layer, H
from make_bg import building, rubble, car, bayer, composite, ROAD_Y

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'backgrounds', 'busan_rain'))
COLD = np.array([(7, 10, 18), (13, 19, 31), (22, 32, 47), (35, 49, 65), (54, 73, 89), (84, 106, 119)], float)  # 검정 ~ 남색 ~ 청회색
RUST = {1: (30, 27, 34), 2: (46, 30, 38), 3: (78, 44, 44)}         # 녹과 빛바랜 간판
HAZE = np.array((47, 66, 82), float)                                # 젖은 공기의 색
LIGHT = {'amber': (214, 158, 82), 'red': (168, 48, 52), 'cyan': (58, 148, 168), 'moon': (120, 146, 166)}
EMIT = [(120, 88, 56), (186, 136, 74), (238, 196, 122), (150, 46, 50), (74, 158, 172), (150, 214, 214)]  # 스스로 빛나는 점
DIM, WARM, BRIGHT, RED, TEAL, ICE = range(6)


class Night(Layer):
    def __init__(self, W, seed):
        super().__init__(W, seed)
        self.lights = []                                            # (x, y, 색, 세기, 퍼짐x, 퍼짐y)

    def light(self, x, y, color, k, sx, sy): self.lights.append((x, y, color, k, sx, sy))

    def finish(self, haze=0.0, rise=0.0):                           # haze: 안개에 묻힌 정도, rise: 땅 가까이에서 더 짙어지는 정도
        rgb = COLD[np.clip(self.v, 0, 5)]
        for h, tone in RUST.items(): rgb = np.where((self.ht == h)[..., None], rgb * .45 + np.array(tone) * .75, rgb)
        d = bayer(self)
        for (x, y, color, k, sx, sy) in self.lights:                # 빛은 다섯 단계로 끊고 경계만 점으로 섞는다
            g = k * np.exp(-(self.dx(x) ** 2 / (2 * sx ** 2) + (self.YY - y) ** 2 / (2 * sy ** 2)))
            g = np.floor(g * 8 + (d - .5) * .5 + .35) / 8
            rgb = rgb + np.clip(g, 0, 1)[..., None] * np.array(LIGHT[color]) * (.35 + .65 * rgb.mean(-1, keepdims=True) / 90)
        fog = np.clip(haze + rise * np.clip((self.YY - 70) / (ROAD_Y - 70), 0, 1) ** 1.6, 0, 1)
        fog = np.floor(fog * 14 + (d - .5) * .3 + .5) / 14
        rgb = rgb * (1 - fog[..., None]) + HAZE * fog[..., None]
        e = self.em >= 0
        rgb[e] = np.array(EMIT, float)[self.em[e]] * (1 - haze * .6) + HAZE * haze * .6
        out = np.zeros((H, self.W, 4), np.uint8)
        out[..., :3] = np.clip(np.round(rgb), 0, 255); out[..., 3] = np.where(self.a, 255, 0)
        out[~self.a] = 0
        return out


# 1. 하늘: 비구름 사이의 달
def sky():
    L = Night(960, 11)
    L.paint(np.ones((H, 960), bool), 0)
    t = L.YY / H
    n = L.fbm(8, 7, 31, 5) + .10 * np.sin(L.YY / 15 + 3 * L.fbm(4, 2, 8, 2))
    L.v[:] = np.clip(np.floor(.25 + 2.5 * t ** 1.3 + (n - .5) * 4.2 + (bayer(L) - .5) * .16), 0, 3)
    mx, my = 232, 38
    L.light(mx, my, 'moon', .8, 30, 24); L.light(mx, my, 'moon', .5, 95, 46)
    L.glow(L.ell(mx, my, 11, 11), ICE)
    rgb = L.finish(.08, .55)
    moon = L.ell(mx, my, 11, 11)
    rgb[moon, :3] = (186, 205, 208)
    rgb[moon & (L.fbm(60, 12, 5, 2) > .56), :3] = (156, 179, 188)
    veil = L.ell(mx, my, 12, 12) & (np.abs(L.YY - my - 5 - 1.5 * np.sin(L.XX / 5)) < 1.6 + 1.2 * np.sin(L.XX / 9 + 2))   # 달을 스치는 구름
    rgb[veil, :3] = (92, 114, 130)
    return rgb


# 2. 흐린 도시 실루엣: 해운대 고층과 끊어진 광안대교
def skyline():
    L = Night(960, 23); r = np.random.default_rng(5)
    ridge = 100 + 26 * L.fbm(5, 2, 7, 3)[0]
    L.paint(L.YY >= ridge[None, :], 1)
    for band, (v, ytop, wmin, wmax, step) in enumerate(((2, 66, 9, 16, 14), (1, 88, 10, 20, 17))):
        x = r.uniform(0, 12)
        while x < 944:
            w = r.uniform(wmin, wmax); top = r.uniform(ytop, ytop + 36); high = band == 0 and r.random() < .2
            if high: top = r.uniform(26, 46); w = r.uniform(8, 11)
            cx = x + w / 2; d = L.dx1(cx); jag = np.cumsum(r.integers(-1, 2, 40)) * 1.4
            ty = top + (jag[np.clip((d + w / 2).astype(int), 0, 39)] if r.random() < .65 else 0)
            m = (np.abs(d) <= w / 2)[None, :] & (L.YY >= np.broadcast_to(ty, (L.W,))[None, :])
            L.paint(m, v); L.paint(m & (L.dx(cx) > w / 2 - 1.5), v + 1)  # 달을 향한 면
            if high:
                L.paint(L.rect(cx, 0, top - 9, 0, top), v)
                L.glow(L.rect(cx, 0, top - 10, 0, top - 10), RED); L.light(cx, top - 10, 'red', .8, 5, 5)  # 항공 경고등
            for k in range(int(w // 4)):
                if r.random() < .2: L.glow(L.rect(x + 2 + k * 4, 0, (wy := r.uniform(top + 8, 128)), 0, wy), DIM)
            x += w + r.uniform(1, step)
    bx0, bx1, deck = 330, 630, 118                                   # 광안대교. make_bg.py와 같은 자리
    for tx in (bx0, bx1):
        L.paint(L.rect(tx, -5, 40, -3, 180) | L.rect(tx, 3, 40, 5, 180) | L.rect(tx, -5, 56, 5, 58) | L.rect(tx, -5, 84, 5, 86), 1)
        L.glow(L.rect(tx, -4, 38, -4, 38), RED); L.light(tx - 4, 38, 'red', .8, 5, 5)
    for a, b in ((bx0 - 170, bx0), (bx0, bx1), (bx1, bx1 + 170)):
        for xx in range(a, b + 1):
            u = (xx - a) / (b - a)
            yy = 44 + (deck - 44) * (1 - (1 - (1 - u)) ** 2) if a < bx0 and b == bx0 else 44 + (deck - 44) * u ** 2 if a == bx1 else 44 + 62 * 4 * u * (1 - u)
            if not 505 < xx < 548: L.paint(L.rect(xx, 0, yy, 0, yy + 1), 1)
            if xx % 6 == 0 and not 498 < xx < 552: L.paint(L.rect(xx, 0, yy, 0, deck), 1)
    L.paint(L.rect(0, 170, deck, 790, deck + 4) & ~L.rect(0, 506, deck - 1, 547, deck + 5), 1)
    for x in range(180, 790, 24):
        if not 490 < x < 560 and r.random() < .5: L.glow(L.rect(x, 0, deck - 1, 0, deck - 1), DIM)
    return np.roll(L.finish(.46, .44), -150, 1)                      # 시작하자마자 광안대교가 보이게 민다


# 3. 무너진 건물들의 실루엣
def ruins():
    L = Night(1120, 37); r = np.random.default_rng(21)
    x = 6
    while x < 1070:
        w = r.uniform(34, 62); top = r.uniform(70, 112); cx = x + w / 2; d = L.dx1(cx)
        jag = np.cumsum(r.integers(-2, 3, 80)) * 1.2; lean = r.uniform(-.25, .6)     # 한쪽으로 허물어진 지붕
        ty = top + jag[np.clip((d + w / 2).astype(int), 0, 79)] + np.maximum(0, d * lean)
        m = (np.abs(d) <= w / 2)[None, :] & (L.YY >= ty[None, :])
        L.paint(m, 1); L.paint(m & ~np.roll(m, 1, 0), 2); L.paint(m & (L.dx(cx) > w / 2 - 1.5), 2)
        u = (L.dx(cx) + w / 2); win = m & (u % 7 >= 3) & (u % 7 <= 5) & ((L.YY - int(top)) % 9 >= 4) & ((L.YY - int(top)) % 9 <= 7) & (L.YY > ty[None, :] + 4)
        L.paint(win, 0)
        for k in range(3):                                            # 드러난 철근
            a = r.uniform(-w / 2, w / 2); y = top + jag[int(a + w / 2)] + max(0, a * lean)
            L.paint(L.line(cx + a, (0, y + 2), (r.uniform(-3, 3), y - r.uniform(4, 9)), .5), 1)
        if r.random() < .5:                                           # 아직 누가 남아 있는 것 같은 창 하나
            a, b = int(r.integers(1, max(2, w // 7))), int(r.integers(2, 5)); wx, wy = cx - w / 2 + a * 7 + 3, int(top) + b * 9 + 4
            if r.random() < .75: L.glow(L.rect(wx, 0, wy, 2, wy + 3) & m, WARM); L.light(wx + 1, wy + 2, 'amber', .7, 8, 8)
        x += w + r.uniform(-4, 26)
    for cx in range(40, 1120, 90): rubble(L, cx + r.uniform(-20, 20), 156, r.uniform(50, 90), r.uniform(10, 22), cx, v=1)
    L.paint(L.YY >= 154, 1)
    return L.finish(.30, .46)


# 4. 거리: make_bg.py의 상가. 네온 몇 개와 가게 불빛만 살아 있다
def street():
    L = Night(1280, 41); r = np.random.default_rng(9)
    L.paint(L.YY >= ROAD_Y, 1); L.paint(L.YY == ROAD_Y, 3)
    spec = [(85, 54, 72, 5, (8, 16, 10, 10)), (262, 42, 94, 3, None), (410, 62, 64, 6, (-8, 14, 11, 11)), (600, 46, 88, 3, (4, 14, 9, 8)),
            (775, 58, 76, 5, (-4, 12, 11, 10)), (950, 44, 92, 3, None), (1120, 60, 68, 5, (4, 16, 11, 10))]
    lit = {85: [(5, 4)], 262: [(2, 2)], 410: [(1, 5), (7, 3)], 775: [(6, 4)], 1120: [(2, 3), (3, 3)]}
    neon = {85: (TEAL, 'cyan', 22), 410: (RED, 'red', 20), 775: (TEAL, 'cyan', 18), 1120: (TEAL, 'cyan', 22)}
    for i, (cx, w, top, fl, bite) in enumerate(spec):
        building(L, cx, w, top, fl, 100 + i, (), bite)
        for a, b in lit.get(cx, ()):                                  # 불 켜진 창
            x, y = cx - w / 2 + a * 6 + 2, top + b * 8 + 2
            L.glow(L.rect(x, 0, y, 2, y + 3), WARM); L.glow(L.rect(x, 0, y, 2, y), BRIGHT); L.light(x + 1, y + 2, 'amber', .6, 9, 9)
        if cx in neon:                                                # 세로 간판
            col, name, h = neon[cx]; x, y = cx + w / 2 + 2, top + 22
            L.paint(L.rect(x, -2, y - 2, 3, y + h + 1), 0); L.paint(L.rect(x, -4, y + 2, -3, y + 2), 1)
            for k in range(y, y + h, 6):
                L.glow(L.rect(x, -1, k, 2, k), col); L.glow(L.rect(x, -1, k, -1, k + 3), col)
                if k % 4 < 2: L.glow(L.rect(x, 2, k + 1, 2, k + 3), col)
            L.light(x, y + h / 2, name, .55, 15, 18)
        if i in (2, 5):                                               # 셔터 틈으로 새는 가게 불빛
            L.light(cx + 2, ROAD_Y - 6, 'amber', .45, 22, 10)
    for cx, w, h in ((170, 50, 15), (338, 40, 12), (520, 44, 14), (690, 46, 16), (865, 40, 11), (1040, 42, 15), (1215, 48, 13)): rubble(L, cx, ROAD_Y, w, h, int(cx))
    for cx, kind in ((220, 'flip'), (470, 'tilt'), (655, 'burnt'), (905, 'flip'), (1085, 'burnt'), (1245, 'tilt')): car(L, cx, kind, cx)
    return L.finish(.13, .46)


# 5. 가까운 거리: 전봇대, 전선, 철조망, 나무. 가늘게 그려 캐릭터 뒤가 복잡해지지 않게 한다
def near():
    L = Night(1280, 53); r = np.random.default_rng(4)
    def tree(cx, h, seed):
        q = np.random.default_rng(seed)
        def branch(x, y, a, n, w):
            x2, y2 = x + np.cos(a) * n, y - np.sin(a) * n
            L.paint(L.line(cx, (x, y), (x2, y2), w), 1)
            if n > 4:
                for s in (-1, 1): branch(x2, y2, a + s * q.uniform(.25, .7), n * q.uniform(.6, .78), max(.5, w * .62))
        branch(0, ROAD_Y + 2, np.pi / 2 + q.uniform(-.12, .12), h * .34, 1.9)
    poles = (70, 372, 660, 1010)
    for a, b in zip(poles, poles[1:] + (70 + 1280,)):
        for off, sag in ((0, 15), (5, 19), (5, 12)):
            for xx in range(a, b):
                yy = 50 + off + sag * 4 * (u := (xx - a) / (b - a)) * (1 - u)
                L.paint(L.rect(xx, 0, yy, 0, yy), 1)
    for p in poles:
        L.paint(L.rect(p, -1, 42, 1, ROAD_Y + 4), 1); L.paint(L.rect(p, 1, 42, 1, ROAD_Y), 2)
        L.paint(L.rect(p, -8, 49, 8, 50) | L.rect(p, -6, 55, 6, 55), 1)
        for k in (-7, -3, 4, 7): L.paint(L.rect(p + k, 0, 47, 0, 48), 2)
        L.paint(L.rect(p, 2, 60, 6, 69), 1); L.paint(L.rect(p, 6, 60, 6, 69), 2)       # 변압기
    for cx, h, s in ((205, 62, 1), (520, 54, 2), (840, 66, 3), (1180, 58, 5)): tree(cx, h, s)
    for x0, x1 in ((250, 350), (560, 640), (890, 990), (1090, 1160)):                   # 철조망
        m = (L.XX >= x0) & (L.XX <= x1) & (L.YY >= ROAD_Y - 22) & (L.YY <= ROAD_Y)
        hole = L.ell((x0 + x1) / 2 + 12, ROAD_Y - 4, 11, 13)
        L.paint(m & ~hole & (((L.XX + L.YY) % 6 == 0) | ((L.XX - L.YY) % 6 == 0)), 2)
        for x in range(x0, x1 + 1, 20): L.paint(L.rect(x, 0, ROAD_Y - 28, 1, ROAD_Y), 1); L.paint(L.line(x, (0, ROAD_Y - 28), (-4, ROAD_Y - 32), .5), 1)
        for yy in (ROAD_Y - 26, ROAD_Y - 30): L.paint((L.XX >= x0 - 3) & (L.XX <= x1) & (L.YY == yy + (np.sin(L.XX / 5) > .6)), 1)
    for cx in (20, 150, 440, 610, 770, 940, 1060, 1230): rubble(L, cx, ROAD_Y + 2, r.uniform(26, 54), r.uniform(5, 11), cx, v=1)
    L.paint(L.YY >= ROAD_Y, 1)
    return L.finish(.16, .30)


# 6. 맨 앞: 화면 아래의 어두운 잔해와 젖은 풀
def front():
    L = Night(1280, 77); r = np.random.default_rng(13)
    for cx in sorted(r.uniform(0, 1280, 15)): rubble(L, cx, 180, r.uniform(12, 30), r.uniform(4, 11), int(cx), v=0)
    for cx in sorted(r.uniform(0, 1280, 8)):
        w = r.uniform(18, 34); m = L.poly(cx, [(-w / 2, 180), (-w / 2 + 3, 171), (w / 2 - 6, 169), (w / 2, 180)])
        L.paint(m, 0); L.paint(m & ~np.roll(m, 1, 0), 3)
    for cx in sorted(r.uniform(0, 1280, 26)):
        for k in range(4): L.paint(L.line(cx + k * 1.5, (0, 180), (r.uniform(-3, 4), 180 - r.uniform(5, 12)), .5), 0)
    return L.finish()


def main():
    os.makedirs(OUT, exist_ok=True)
    layers = [('01_sky', sky(), .04), ('02_skyline', skyline(), .1), ('03_ruins', ruins(), .2), ('04_street', street(), .34), ('05_near', near(), .6), ('06_front', front(), 1.25)]
    for name, img, _ in layers:
        seam = np.abs(img[:, -1].astype(int) - img[:, 0]).sum() / H; avg = np.mean([np.abs(img[:, i].astype(int) - img[:, i + 1]).sum() / H for i in range(0, img.shape[1] - 1, 7)])
        if seam > max(avg * 2.5, 30): sys.exit(f'{name}: 좌우가 이어지지 않는다 ({seam:.1f}, 평균 {avg:.1f})')
        Image.fromarray(img, 'RGBA').save(os.path.join(OUT, name + '.png'), optimize=True)
    return composite([l[1] for l in layers], int(sys.argv[2]) if len(sys.argv) > 2 else 0, [l[2] for l in layers])


if __name__ == '__main__':
    view = main()
    if len(sys.argv) > 1: view.save(sys.argv[1])                     # 미리 보기를 저장할 파일, 카메라 위치
