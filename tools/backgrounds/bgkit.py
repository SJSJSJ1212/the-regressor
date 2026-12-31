"""배경 레이어용 도구. 모든 도형이 가로로 주기(W)를 가져서 좌우로 이음새 없이 이어진다.
빛은 칠하지 않고 계산한다: 불 광원 -> 열(heat) 단계 -> 팔레트 표에서 색을 고른다 (PixelCore 법칙 3)."""
import numpy as np

H = 180
GREY = [(10, 9, 14), (21, 20, 27), (33, 31, 41), (48, 46, 58), (68, 65, 78), (92, 88, 100)]   # 검정 ~ 짙은 회색
HEAT = [None, ((110, 70, 48), .45), ((176, 64, 42), .60), ((255, 138, 48), .65)]              # 갈색 / 검붉음 / 주황
FIRE = [(74, 28, 26), (150, 51, 32), (196, 73, 28), (232, 116, 42), (247, 165, 60), (255, 210, 122)]  # 불꽃 (스스로 빛남)


def _table():
    t = np.zeros((6, 4, 3), np.uint8)
    for v in range(6):
        for h in range(4):
            g = np.array(GREY[v], float)
            if h:
                (tc, m), lum = HEAT[h], .15 + .85 * v / 5
                g = g * (1 - m) + np.array(tc, float) * lum * m
            t[v, h] = np.clip(np.round(g), 0, 255)
    return t


TABLE = _table()
PALETTE = {tuple(c) for c in TABLE.reshape(-1, 3)} | set(FIRE)


class Layer:
    def __init__(self, W, seed):
        self.W = W
        self.rng = np.random.default_rng(seed)
        self.XX, self.YY = np.meshgrid(np.arange(W), np.arange(H))
        self.v = np.zeros((H, W), np.int8)       # 명도 단계 0..5
        self.ht = np.zeros((H, W), np.int8)      # 물체 자체의 열 단계(녹, 그을음)
        self.em = np.full((H, W), -1, np.int8)   # 불꽃 색 번호 (>=0이면 스스로 빛남)
        self.a = np.zeros((H, W), bool)
        self.fires = []                          # (x, y, 세기, σx, σy)

    # ---- 주기 좌표 ----
    def dx(self, cx):
        return ((self.XX - cx + self.W / 2) % self.W) - self.W / 2

    def dx1(self, cx):
        xs = np.arange(self.W)
        return ((xs - cx + self.W / 2) % self.W) - self.W / 2

    # ---- 그리기 ----
    def paint(self, m, v, ht=0):
        self.v[m] = v; self.ht[m] = ht; self.em[m] = -1; self.a |= m

    def glow(self, m, f):
        self.em[m] = f; self.a |= m

    def erase(self, m):
        self.a &= ~m; self.em[m] = -1

    def rect(self, cx, x0, y0, x1, y1):   # x는 cx 기준 상대
        d = self.dx(cx)
        return (d >= x0) & (d <= x1) & (self.YY >= y0) & (self.YY <= y1)

    def ell(self, cx, cy, rx, ry):
        return (self.dx(cx) / rx) ** 2 + ((self.YY - cy) / ry) ** 2 <= 1

    def poly(self, cx, pts):
        from PIL import Image, ImageDraw
        # 주기 경계를 넘는 도형을 위해 3번 복제해 그린다
        im = Image.new('L', (self.W * 3, H), 0)
        dr = ImageDraw.Draw(im)
        for k in range(3):
            dr.polygon([(round(self.W * k + cx + x), round(y)) for x, y in pts], fill=255)
        a = np.array(im) > 0
        return a[:, :self.W] | a[:, self.W:2 * self.W] | a[:, 2 * self.W:]

    def line(self, cx, p0, p1, r=.6):
        d = self.dx(cx); (ax, ay), (bx, by) = p0, p1
        L2 = (bx - ax) ** 2 + (by - ay) ** 2 or 1e-9
        t = np.clip(((d - ax) * (bx - ax) + (self.YY - ay) * (by - ay)) / L2, 0, 1)
        return (d - (ax + t * (bx - ax))) ** 2 + (self.YY - (ay + t * (by - ay))) ** 2 <= r * r

    # ---- 노이즈 ----
    def noise(self, cells_x, cells_y, seed):
        r = np.random.default_rng(seed)
        g = r.random((cells_y + 2, cells_x))
        u = self.XX / self.W * cells_x; w = self.YY / H * cells_y
        x0 = np.floor(u).astype(int); y0 = np.floor(w).astype(int)
        fx, fy = u - x0, w - y0
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        x1 = (x0 + 1) % cells_x; x0 = x0 % cells_x
        return (g[y0, x0] * (1 - fx) * (1 - fy) + g[y0, x1] * fx * (1 - fy) + g[y0 + 1, x0] * (1 - fx) * fy + g[y0 + 1, x1] * fx * fy)

    def fbm(self, cx, cy, seed, oct=4):
        s, amp, tot = 0, 1, 0
        for o in range(oct):
            s = s + amp * self.noise(cx * 2 ** o, cy * 2 ** o, seed + o); tot += amp; amp *= .5
        return s / tot

    # ---- 불 ----
    def glow_field(self):
        g = np.zeros((H, self.W))
        for (x, y, k, sx, sy) in self.fires:
            g += k * np.exp(-(self.dx(x) ** 2 / (2 * sx ** 2) + (self.YY - y) ** 2 / (2 * sy ** 2)))
        return g

    def flame(self, cx, by, h, w, seed=0, clip=None):
        r = np.random.default_rng(seed)
        n = max(2, int(w // 3))
        for layer, (col, sc) in enumerate(((1, 1.0), (3, .78), (4, .55), (5, .32))):
            for k in range(n):
                off = (k - (n - 1) / 2) * (w * 2 / n) * .8 + r.uniform(-1, 1)
                hh = h * sc * r.uniform(.6, 1.05) * (1 - abs(off) / (w * 1.6))
                ww = w / n * 1.3 * (sc ** .5)
                lean = r.uniform(-2, 2)
                m = self.poly(cx, [(off - ww, by), (off + ww, by), (off + lean, by - hh)])
                if clip is not None: m &= clip
                self.glow(m, col)
        self.fires.append((cx, by - h * .4, min(.8, .2 + h / 45), w * 2 + 8, h * 1.1 + 6))

    # ---- 최종 색 ----
    def finish(self, sky_glow=None):
        g = self.glow_field()
        if sky_glow is not None: g = g + sky_glow
        gq = np.digitize(g, [.16, .36, .64])        # 열 단계 0..3 (정수 단계)
        heat = np.maximum(self.ht, gq)
        v = np.clip(self.v + (gq >= 3), 0, 5)
        rgb = TABLE[v, heat]
        fire = self.em >= 0
        rgb[fire] = np.array(FIRE, np.uint8)[self.em[fire]]
        out = np.zeros((H, self.W, 4), np.uint8)
        out[..., :3] = rgb; out[..., 3] = np.where(self.a, 255, 0)
        out[~self.a, :3] = 0
        return out
