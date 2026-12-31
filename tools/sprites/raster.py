"""64x64 하드 픽셀 래스터 도구. 안티앨리어싱 없음 (Nearest Neighbor 규격)."""
import numpy as np
from PIL import Image, ImageDraw
from palette import OUT, INNER

S = 64
YY, XX = np.mgrid[0:S, 0:S]


def capsule(a, b, r):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy or 1e-9
    t = np.clip(((XX - ax) * dx + (YY - ay) * dy) / l2, 0, 1)
    return (XX - (ax + t * dx)) ** 2 + (YY - (ay + t * dy)) ** 2 <= r * r


def ellipse(cx, cy, rx, ry):
    return ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1


def poly(pts):
    im = Image.new('L', (S, S), 0)
    ImageDraw.Draw(im).polygon([(round(x), round(y)) for x, y in pts], fill=255)
    return np.array(im) > 0


def px(x, y):
    m = np.zeros((S, S), bool)
    x, y = round(x), round(y)
    if 0 <= x < S and 0 <= y < S:
        m[y, x] = True
    return m


def shift(m, dx, dy):
    out = np.zeros_like(m)
    ys, xs = slice(max(dy, 0), S + min(dy, 0)), slice(max(dx, 0), S + min(dx, 0))
    yd, xd = slice(max(-dy, 0), S + min(-dy, 0)), slice(max(-dx, 0), S + min(-dx, 0))
    out[ys, xs] = m[yd, xd]
    return out


def dilate(m):
    return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)


class Sprite:
    def __init__(self):
        self.rgb = np.zeros((S, S, 3), np.uint8)
        self.a = np.zeros((S, S), bool)

    def part(self, mask, col, inner=True, light=None, dark=None):
        """부위를 그린다. inner=True면 이미 그려진 부분 위에 1px 안쪽 선을 긋는다."""
        if inner:
            self.rgb[dilate(mask) & ~mask & self.a] = INNER
        self.rgb[mask] = col
        if light is not None:
            self.rgb[(mask & ~shift(mask, 0, 1)) | (mask & ~shift(mask, 1, 0))] = light
        if dark is not None:
            self.rgb[(mask & ~shift(mask, 0, -1)) | (mask & ~shift(mask, -1, 0))] = dark
        self.a |= mask

    def dot(self, x, y, col):
        m = px(x, y)
        self.rgb[m] = col
        self.a |= m

    def finish(self):
        ring = dilate(self.a) & ~self.a
        self.rgb[ring] = OUT
        a = self.a | ring
        out = np.zeros((S, S, 4), np.uint8)
        out[..., :3] = self.rgb
        out[..., 3] = np.where(a, 255, 0)
        out[~a, :3] = 0
        return out
