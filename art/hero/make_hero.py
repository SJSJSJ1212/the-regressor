#!/usr/bin/env python3
"""주인공 64x64 픽셀 아트 생성기 (오른쪽을 보는 옆모습).
실행: python3 art/hero/make_hero.py   →  같은 폴더에 PNG, GIF, JSON을 만든다.
- 몸(body)과 등에 멘 검(sword)을 다른 층으로 만든다. 공격 때는 검 층을 숨기고 손에 든 검을 따로 그리기 위해서다.
- 발바닥 기준선은 y=62, 몸의 가로 중심은 x=32.
- 색은 PAL에서만 고른다. 안티앨리어싱은 쓰지 않는다.
"""
import json, math, os
from PIL import Image, ImageDraw

W = H = 64
GROUND = 62
OUT = os.path.dirname(os.path.abspath(__file__))

PAL = {
    'line':   (13, 14, 21, 255),     # 바깥 윤곽
    'hair':   (24, 26, 38, 255),     # 검은 머리
    'hairhi': (52, 58, 82, 255),     # 머리 윤기
    'skin':   (240, 202, 178, 255),
    'skinsh': (205, 156, 134, 255),
    'eye':    (8, 8, 12, 255),       # 검은 눈
    'jk':     (50, 56, 80, 255),     # 상의(검정)
    'jkhi':   (92, 104, 142, 255),
    'jksh':   (34, 37, 54, 255),
    'jkfar':  (30, 33, 48, 255),     # 먼 쪽 팔
    'trim':   (96, 205, 255, 255),   # 연파랑 선
    'trimsh': (52, 140, 200, 255),
    'shirt':  (244, 240, 245, 255),
    'shirtsh': (198, 196, 214, 255),
    'tie':    (14, 15, 22, 255),     # 검은 넥타이
    'tiehi':  (46, 50, 68, 255),
    'pant':   (30, 32, 46, 255),
    'panthi': (50, 55, 78, 255),
    'pantfar': (20, 21, 31, 255),
    'shoe':   (22, 23, 31, 255),
    'shoehi': (74, 76, 96, 255),
    'sock':   (236, 234, 240, 255),
    'blade':  (150, 224, 255, 255),  # 연파랑 칼날
    'bladehi': (226, 247, 255, 255),
    'bladesh': (58, 160, 214, 255),
    'bladeline': (24, 84, 128, 255),
    'hilt':   (34, 38, 56, 255),
    'gem':    (120, 220, 255, 255),
}

# 머리: 오른쪽을 본 옆모습 12x13. H 머리 h 윤기 S 살 s 살 그늘 E 눈 B 눈썹 e 귀 M 입
HEAD = [
    "....HHHH....",
    "..HHHhhHHH..",
    ".HHhhhHHHHH.",
    ".HHHHHHHHHHH",
    "HHHHHHHHHHHH",
    "HHHHHHHHHHs.",
    "HHHHHHSSBBS.",
    "HHHHHeSSSES.",
    ".HHHHesSSSES",
    ".HHHHssSSSSS",
    "..HHHHsSSSSs",
    "...HHHssSMMs",
    "....HH.ssSs.",
]
HEAD_BLINK = {7: "HHHHHeSSSBS.", 8: ".HHHHesSSSBS"}  # 눈을 감은 줄(눈이 한 줄로)
HEAD_COL = {'H': 'hair', 'h': 'hairhi', 'S': 'skin', 's': 'skinsh', 'E': 'eye', 'B': 'hair', 'e': 'skinsh', 'M': 'skinsh'}


def px(img, x, y, c):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < W and 0 <= y < H:
        img.putpixel((x, y), PAL[c] if isinstance(c, str) else c)


def poly(d, pts, c):
    d.polygon([(int(round(x)), int(round(y))) for x, y in pts], fill=PAL[c])


def limb(d, a, b, wa, wb, c):
    """두 점 사이를 굵기 wa→wb로 잇는 사각형. 관절은 작은 원으로 메운다."""
    (x0, y0), (x1, y1) = a, b
    dx, dy = x1 - x0, y1 - y0
    n = math.hypot(dx, dy) or 1
    nx, ny = -dy / n, dx / n
    poly(d, [(x0 + nx * wa / 2, y0 + ny * wa / 2), (x1 + nx * wb / 2, y1 + ny * wb / 2),
             (x1 - nx * wb / 2, y1 - ny * wb / 2), (x0 - nx * wa / 2, y0 - ny * wa / 2)], c)


def outline(img, color='line'):
    """바깥 윤곽 1픽셀 (투명한 칸이 불투명한 칸과 네 방향으로 닿으면 칠한다)."""
    src = img.copy(); col = PAL[color]
    for y in range(H):
        for x in range(W):
            if src.getpixel((x, y))[3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and src.getpixel((nx, ny))[3]:
                    img.putpixel((x, y), col); break


def ik(s, t, a, b, bend=-1):
    """어깨 s에서 손 t까지 팔꿈치 위치(2관절). bend=-1이면 팔꿈치가 뒤(왼쪽)로 꺾인다."""
    dx, dy = t[0] - s[0], t[1] - s[1]
    d = min(math.hypot(dx, dy), a + b - 0.01) or 0.01
    ang = math.atan2(dy, dx)
    cosA = (a * a + d * d - b * b) / (2 * a * d)
    A = math.acos(max(-1, min(1, cosA)))
    e1 = (s[0] + a * math.cos(ang + A), s[1] + a * math.sin(ang + A))
    e2 = (s[0] + a * math.cos(ang - A), s[1] + a * math.sin(ang - A))
    return e1 if (e1[0] - e2[0]) * bend > 0 else e2


# ---------------------------------------------------------------- 자세 계산
L1, L2 = 10.0, 10.0   # 허벅지, 정강이 길이(px)

def leg_points(hip, theta, kappa):
    knee = (hip[0] + L1 * math.sin(theta), hip[1] + L1 * math.cos(theta))
    shin = theta - kappa
    ankle = (knee[0] + L2 * math.sin(shin), knee[1] + L2 * math.cos(shin))
    foot = max(-0.55, min(0.4, -shin * 0.7))      # 음수면 발끝이 위로
    c, s = math.cos(foot), math.sin(foot)
    def f(dx, dy): return (ankle[0] + dx * c - dy * s, ankle[1] + dx * s + dy * c)
    shoe = [f(-2.5, -1), f(1.5, -1), f(5.5, 1), f(5.5, 2.2), f(-2.5, 2.2)]
    return knee, ankle, shin, shoe


def pose_idle(i):
    chest = [0, 0, -1, -1, 0, 0][i]
    return dict(chest=chest, head=[0, 0, 0, -1, -1, 0][i], tie=[0, 0, 0, 1, 1, 0][i], hair=[0, 0, 1, 1, 0, 0][i],
                hem=[0, 0, 0, 1, 1, 0][i], sword=[0, 0, 0, -1, -1, 0][i], shoulder=0.0, lean=0.03, blink=(i == 4),
                near=(0.10, 0.06), far=(-0.12, 0.06), sway=0.0, pocket=0.0)


def pose_walk(i):
    p = 2 * math.pi * i / 10
    A, K = 0.50, 1.05
    return dict(chest=0, head=0, tie=round(math.sin(p + 0.6)), hair=round(math.sin(p - 0.5)), hem=round(math.sin(p)),
                sword=round(math.sin(p + 0.3)), shoulder=-1.3 * math.cos(p), lean=0.07, blink=False,
                near=(A * math.cos(p), K * max(0, -math.sin(p)) + 0.07),
                far=(-A * math.cos(p), K * max(0, math.sin(p)) + 0.07), sway=math.sin(p), pocket=0.8 * math.cos(p))


def render(pose):
    body = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sword = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    cx = 32.0
    # 다리 (엉덩이 y=0 기준으로 먼저 계산하고, 가장 낮은 발이 땅에 닿게 골반 높이를 정한다)
    hipN, hipF = (cx + 0.5, 0.0), (cx - 0.5, 0.0)
    legN = leg_points(hipN, *pose['near']); legF = leg_points(hipF, *pose['far'])
    low = max(y for leg in (legN, legF) for _, y in leg[3])
    pelvis_y = round(GROUND + 0.5 - low)
    sh = lambda p: (p[0], p[1] + pelvis_y)
    hipN, hipF = sh(hipN), sh(hipF)
    legN = (sh(legN[0]), sh(legN[1]), legN[2], [sh(q) for q in legN[3]])
    legF = (sh(legF[0]), sh(legF[1]), legF[2], [sh(q) for q in legF[3]])

    # 몸통 기준 (골반 위로 15, 아래로 3). 어깨는 비틀림만큼 옮기고, 기울기만큼 돌린다.
    lean, shx = pose['lean'], pose['shoulder']
    def T(x, y):  # 로컬 좌표(골반 기준, 위가 음수) → 화면
        up = max(0.0, -y) / 15.0
        x2 = x + shx * up
        c, s = math.cos(lean), math.sin(lean)
        return (cx + x2 * c - y * s * -1 * -1 + 0, pelvis_y + y * c + x2 * s * -1 * -1) if False else (cx + x2 * c + y * s, pelvis_y + y * c - x2 * s) 
    chest = pose['chest']
    def TT(x, y): px_, py_ = T(x, y); return (px_, py_ + (chest if y < -6 else 0))

    # 먼 쪽 팔: 몸 뒤로 팔꿈치만 보인다
    shF = TT(-1.5, -13.5); pocketF = TT(2.0, -3.0)
    elF = ik(shF, pocketF, 8, 7, bend=-1)
    limb(d, shF, elF, 3, 3, 'jkfar'); limb(d, elF, pocketF, 3, 3, 'jkfar')
    # 먼 쪽 다리
    kneeF, ankF, shinF, shoeF = legF
    limb(d, hipF, kneeF, 5, 4, 'pantfar'); limb(d, kneeF, ankF, 4, 3, 'pantfar'); poly(d, shoeF, 'shoe')
    # 가까운 쪽 다리
    kneeN, ankN, shinN, shoeN = legN
    limb(d, hipN, kneeN, 5, 4, 'pant'); limb(d, kneeN, ankN, 4, 3, 'pant')
    px(body, ankN[0] - 1, ankN[1] + 0.2, 'sock'); px(body, ankN[0], ankN[1] + 0.2, 'sock')
    poly(d, shoeN, 'shoe'); poly(d, [shoeN[1], shoeN[2], (shoeN[2][0], shoeN[2][1] - 0.5)], 'shoehi')
    # 골반(바지 위쪽)
    poly(d, [TT(-4, -3), TT(4, -3), TT(4, 1), TT(-4, 1)], 'pant')

    # 목, 머리 (몸통보다 먼저 그려 칼라가 위에 온다)
    neck = TT(1.0, -15.0)
    head_dy = pose['head']
    hx, hy = int(round(neck[0] - 5)), int(round(neck[1] - 12 + head_dy + 1))
    limb(d, (neck[0] + 0.2, neck[1] + 1), (neck[0] + 0.5, neck[1] - 2), 3, 3, 'skinsh')

    # 윗옷 (검정) + 연파랑 선
    hem = pose['hem']
    jacket = [TT(-4.6, -14.5), TT(3.2, -14.5), TT(4.2, -9), TT(3.8, -3), (TT(4.6, 3)[0] + hem * 0.8, TT(4.6, 3)[1]), (TT(-5.0, 3)[0] + hem * 0.5, TT(-5.0, 3)[1]), TT(-5.2, -6)]
    poly(d, jacket, 'jk')
    poly(d, [TT(-5.2, -6), TT(-4.6, -14.5), TT(-2.6, -14.5), TT(-3.2, -6), (TT(-3.4, 3)[0] + hem * 0.5, TT(-3.4, 3)[1]), (TT(-5.0, 3)[0] + hem * 0.5, TT(-5.0, 3)[1])], 'jksh')  # 등 쪽 그늘
    limb(d, TT(-4.2, -14.2), TT(2.6, -14.2), 1, 1, 'jkhi')                                                                                     # 어깨 윤기
    # 셔츠(흰색)와 칼라
    poly(d, [TT(1.4, -14.5), TT(4.2, -14.0), TT(4.6, -8.5), TT(4.0, -3.2), TT(1.6, -3.2), TT(1.4, -9)], 'shirt')
    poly(d, [TT(2.2, -3.2), TT(3.6, -3.2), TT(3.4, -2.0), TT(2.2, -2.0)], 'shirtsh')
    # 앞 가장자리 연파랑 선 (옷깃과 밑단)
    limb(d, TT(1.0, -14.3), TT(1.0, -3.0), 1, 1, 'trim')
    px(body, *(lambda p: (p[0], p[1]))(TT(2.0, -3.0)), 'trimsh')
    hemL = (TT(-5.0, 3)[0] + hem * 0.5, TT(-5.0, 3)[1]); hemR = (TT(4.6, 3)[0] + hem * 0.8, TT(4.6, 3)[1])
    limb(d, hemL, hemR, 1, 1, 'trimsh')
    # 넥타이 (검정)
    t0 = TT(2.6, -13.0); tw = pose['tie']
    poly(d, [(t0[0] - 0.4, t0[1]), (t0[0] + 1.6, t0[1]), (t0[0] + 1.6, t0[1] + 1.6), (t0[0] - 0.4, t0[1] + 1.6)], 'tie')  # 매듭
    tb = TT(2.7, -5.5)
    poly(d, [(t0[0] - 0.2, t0[1] + 1.6), (t0[0] + 1.4, t0[1] + 1.6), (tb[0] + 1.4 + tw * 0.7, tb[1]), (tb[0] + 0.4 + tw * 0.7, tb[1] + 1.2), (tb[0] - 0.4 + tw * 0.7, tb[1])], 'tie')
    px(body, t0[0] + 1.0, t0[1] + 3.0, 'tiehi')

    # 머리
    rows = list(HEAD)
    if pose['blink']:
        for r, s in HEAD_BLINK.items(): rows[r] = s
    sway = pose['hair']
    for ry, row in enumerate(rows):
        for rx, ch in enumerate(row):
            if ch == '.': continue
            xx = hx + rx; yy = hy + ry
            if ry >= 9 and ch in 'Hh': xx -= sway          # 뒷머리 끝이 흔들린다
            px(body, xx, yy, HEAD_COL[ch])
    # 머리 윤기 한 점을 옮겨 살아 있는 느낌을 준다
    px(body, hx + 4 + (1 if sway else 0), hy + 2, 'hairhi')

    # 가까운 쪽 팔: 손은 주머니 안
    shN = TT(-0.5, -13.0)
    pocket = TT(3.2 + pose['pocket'] * 0.5, -3.2)
    elN = ik(shN, pocket, 8, 7, bend=-1)
    limb(d, shN, elN, 4, 3.4, 'jk'); limb(d, elN, pocket, 3.4, 3, 'jk')
    limb(d, shN, elN, 1, 1, 'jkhi')
    # 소매 끝 연파랑 선, 주머니 덮개
    px(body, pocket[0] - 0.5, pocket[1] - 1, 'trim'); px(body, pocket[0] + 0.5, pocket[1] - 1, 'trim')
    limb(d, (pocket[0] - 2.5, pocket[1] + 0.4), (pocket[0] + 2.0, pocket[1] + 0.4), 1, 1, 'trimsh')
    # 어깨 이음선
    px(body, shN[0] + 1, shN[1] + 1, 'jkhi')

    # --- 등에 멘 검 (다른 층): 칼자루는 어깨 위, 칼날은 뒤로 비스듬히
    sd = ImageDraw.Draw(sword)
    base = TT(-4.0, -15.0); sw = pose['sword']
    hilt = (base[0] - 1, base[1] - 1 + sw)
    tip = (hilt[0] - 14, hilt[1] + 27)
    limb(sd, (hilt[0] - 1, hilt[1] + 3), tip, 3, 1, 'bladesh')
    limb(sd, (hilt[0] - 1, hilt[1] + 3), (tip[0] + 0.5, tip[1] - 1), 2, 1, 'blade')
    limb(sd, (hilt[0] - 0.6, hilt[1] + 4), (hilt[0] - 8, hilt[1] + 17), 1, 1, 'bladehi')
    limb(sd, (hilt[0] + 2, hilt[1] + 2.4), (hilt[0] - 4, hilt[1] + 4.8), 2, 2, 'hilt')       # 날밑
    limb(sd, (hilt[0] + 1, hilt[1] + 1), (hilt[0] + 2.6, hilt[1] - 2.6), 2, 2, 'hilt')       # 손잡이
    px(sword, hilt[0] + 2.4, hilt[1] - 3.2, 'gem')
    outline(body); outline(sword, 'bladeline')
    return body, sword


def sheet(frames):
    out = Image.new('RGBA', (W * len(frames), H), (0, 0, 0, 0))
    for i, f in enumerate(frames): out.paste(f, (W * i, 0))
    return out


def over(back, front):
    c = back.copy(); c.alpha_composite(front); return c


def gif(frames, path, ms, scale=8):
    bg = (58, 74, 92, 255); out = []
    for f in frames:
        im = Image.new('RGBA', (W, H), bg)
        for x in range(0, W, 8):  # 바닥선 표시
            pass
        im.alpha_composite(f)
        d = ImageDraw.Draw(im); d.line([(0, GROUND + 1), (W, GROUND + 1)], fill=(200, 180, 140, 255))
        out.append(im.resize((W * scale, H * scale), Image.NEAREST).convert('P'))
    out[0].save(path, save_all=True, append_images=out[1:], duration=ms, loop=0, disposal=2)


def main():
    meta = {'size': [W, H], 'anchor': [32, GROUND], 'facing': 'right', 'layers': ['body', 'sword'], 'animations': {}}
    previews = []
    for name, n, pose_fn, fps in (('idle', 6, pose_idle, 8), ('walk', 10, pose_walk, 20)):
        bodies, swords = zip(*[render(pose_fn(i)) for i in range(n)])
        sheet(bodies).save(os.path.join(OUT, f'{name}_body.png')); sheet(swords).save(os.path.join(OUT, f'{name}_sword.png'))
        comb = [over(s, b) for b, s in zip(bodies, swords)]
        sheet(comb).save(os.path.join(OUT, f'{name}_combined.png'))
        gif(comb, os.path.join(OUT, f'{name}_preview.gif'), int(1000 / fps))
        meta['animations'][name] = {'frames': n, 'fps': fps, 'loop': True, 'sheet_body': f'{name}_body.png', 'sheet_sword': f'{name}_sword.png'}
        previews.append((name, comb))
    # 한눈에 보는 미리보기 시트 (6배 확대)
    S = 6; rowsw = max(len(c) for _, c in previews)
    sheet_img = Image.new('RGBA', (W * S * rowsw, H * S * len(previews)), (58, 74, 92, 255))
    for r, (_, comb) in enumerate(previews):
        for i, f in enumerate(comb):
            tile = Image.new('RGBA', (W, H), (58, 74, 92, 255)); tile.alpha_composite(f)
            ImageDraw.Draw(tile).line([(0, GROUND + 1), (W, GROUND + 1)], fill=(200, 180, 140, 255))
            sheet_img.paste(tile.resize((W * S, H * S), Image.NEAREST), (W * S * i, H * S * r))
    sheet_img.convert('RGB').save(os.path.join(OUT, 'preview_sheet.png'))
    json.dump(meta, open(os.path.join(OUT, 'hero.json'), 'w'), indent=2)
    print('ok')


if __name__ == '__main__':
    main()
