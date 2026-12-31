"""주인공(회귀자) 리그. 오른쪽을 보는 3/4 측면, 64x64, 관절 FK로 포즈를 그린다.
좌표: 몸통 기준 로컬 프레임 pt(a=위로, b=앞으로). 발 접지는 render() 끝에서 바닥선에 스냅한다."""
import math
from dataclasses import dataclass, field
import numpy as np
from palette import *
from raster import *

L1 = L2 = 8.5          # 허벅지 / 정강이 (긴 다리)
GROUND_BOTTOM = 62     # 접지 프레임의 가장 아래 불투명 행 (밑창 61 + 외곽선 62)
PIVOT_X = 32           # 몸 중심축


@dataclass
class Pose:
    lean: float = 2.0                  # 상체 기울기(도, +앞)
    lift: float = 0.0                  # 공중에 뜬 높이(px) = 접지 바닥에서 위로
    rise: float = 0.0                  # 호흡: 어깨/머리가 올라간 px
    dx: float = 0.0                    # 몸 중심 가로 이동(px)
    head: tuple = (0, 0)               # 머리 오프셋
    legs: tuple = ((0, 0, 0), (0, 0, 0))   # (가까운 다리, 먼 다리): (허벅지각, 정강이각, 발끝각) rad
    arms: tuple = (('fk', 0.1, 0.3), ('fk', -0.1, 0.2))   # (가까운 팔, 먼 팔)
    sway: tuple = (0, 0)               # 머리카락 흔들림(px)
    coat: float = 0.0                  # 재킷 자락이 뒤로 날리는 정도(px)
    blink: bool = False
    squint: bool = False               # 더 가늘게 뜬 눈 (피격 등)


def _pt(hip, lean, a, b):
    l = math.radians(lean)
    return (hip[0] + math.sin(l) * a + math.cos(l) * b, hip[1] - math.cos(l) * a + math.sin(l) * b)


def _dir(lean, th):
    """몸통 기준 각도 th(아래가 0, +앞) 방향 벡터."""
    l = math.radians(lean)
    ux, uy = math.sin(l), -math.cos(l)
    fx, fy = math.cos(l), math.sin(l)
    return (-ux * math.cos(th) + fx * math.sin(th), -uy * math.cos(th) + fy * math.sin(th))


def _leg(sp, hip, ang, near):
    a1, a2, toe = ang
    knee = (hip[0] + L1 * math.sin(a1), hip[1] + L1 * math.cos(a1))
    ank = (knee[0] + L2 * math.sin(a2), knee[1] + L2 * math.cos(a2))
    col, lt = (SUIT, SUIT_L) if near else (SUIT_D, SUIT)
    sp.part(capsule(hip, knee, 2.6), col, light=lt if near else None)
    sp.part(capsule(knee, ank, 2.1), col, light=lt if near else None)
    # 구두: 발끝각(toe)만큼 발끝이 내려간다
    heel = (ank[0] - 1.4, ank[1] + 0.7)
    tip = (heel[0] + 5.4 * math.cos(toe), heel[1] + 5.4 * math.sin(toe))
    sp.part(capsule(heel, tip, 1.5), SHOE if near else SHOE, light=SHOE_L if near else None)
    return ank


def _arm(sp, hip, lean, rise, spec, near):
    S = _pt(hip, lean, 12 + rise, 0.4)
    col, lt = (SUIT, SUIT_L) if near else (SUIT_D, SUIT)
    if spec[0] == 'pocket':   # 주머니에 손: 팔꿈치는 뒤로, 손은 앞 허리춤
        E = _pt(hip, lean, 6.2 + rise * .5, -3.4 if near else -4.4)
        Hd = _pt(hip, lean, 2.2, 3.7 if near else 0.5)
        sp.part(capsule(S, E, 2.1), col, light=lt if near else None)
        sp.part(capsule(E, Hd, 1.9), col, light=lt if near else None)
        return
    _, tu, tf = spec
    du, df = _dir(lean, tu), _dir(lean, tf)
    E = (S[0] + 5.6 * du[0], S[1] + 5.6 * du[1])
    W = (E[0] + 5.2 * df[0], E[1] + 5.2 * df[1])
    sp.part(capsule(S, E, 2.1), col, light=lt if near else None)
    sp.part(capsule(E, W, 1.9), col, light=lt if near else None)
    cuff = (W[0] + df[0] * 0.2, W[1] + df[1] * 0.2)
    sp.part(capsule(W, cuff, 1.2), SHIRT if near else SHIRT_S, inner=False)
    h = (W[0] + df[0] * 2.3, W[1] + df[1] * 2.3)
    sp.part(capsule(h, (h[0] + df[0] * .6, h[1] + df[1] * .6), 1.5), SKIN if near else SKIN_S, inner=False)


def _head(sp, hx, hy, sway, blink, squint):
    sx, sy = sway
    # 뒤통수 머리카락 + 목덜미로 흐르는 가닥(흔들림)
    sp.part(ellipse(hx - 2.2, hy - 1.6, 7.4, 7.6), HAIR, inner=False)
    sp.part(poly([(hx - 6.5, hy + 0.5), (hx - 4.2, hy + 5), (hx - 6.5 + sx, hy + 6 + sy), (hx - 8.2 + sx, hy + 1.5)]), HAIR, inner=False)
    # 얼굴 (3/4 측면, 코가 오른쪽)
    face = ellipse(hx + 0.8, hy + 1.2, 6.4, 6.7)
    sp.part(face, SKIN, inner=False)
    sp.part(poly([(hx + 5.5, hy + 1.2), (hx + 7.8, hy + 2.6), (hx + 5.6, hy + 3.6)]), SKIN, inner=False)
    sp.dot(hx + 7.0, hy + 3.1, SKIN_S)
    sp.part(face & (XX < hx - 1.8), SKIN_S, inner=False)
    sp.part(face & (YY > hy + 6.4), SKIN_S, inner=False)      # 턱 그림자
    # 앞머리: 윗머리 캡에서 이마 창을 비워 둔다
    cap = ellipse(hx - 0.8, hy - 3.2, 8.2, 6.3) | ellipse(hx - 4.6, hy + 0.2, 3.8, 6.0)
    hairline = hy - 4.4 + 0.4 * ((hx + 6.4) - XX)
    sp.part(cap & (YY < hairline), HAIR, inner=False)
    sp.part(poly([(hx - 4.6, hy - 1.5), (hx - 2.6, hy - 1.5), (hx - 2.6, hy + 2.4), (hx - 3.8, hy + 3.4)]), HAIR, inner=False)  # 구레나룻
    # 옆으로 쓸어 넘긴 앞머리 가닥
    sp.part(poly([(hx + 0.5, hy - 4.8), (hx + 6.4, hy - 4.4), (hx + 5.2 + sx * .5, hy - 1.4 + sy * .5), (hx + 3.0, hy - 3.2)]), HAIR, inner=False)
    sp.part(poly([(hx - 1.5, hy - 5.2), (hx + 2.2, hy - 4.2), (hx + 1.2 + sx * .5, hy - 1.6 + sy * .5)]), HAIR, inner=False)
    for dx, dy in ((-3, -7), (-2, -7), (0, -7.5), (1, -7), (3, -6), (-5, -4), (5, -5)):
        sp.dot(hx + dx, hy + dy, HAIR_L)
    # 눈: 검은 눈동자 + 반쯤 감긴 눈꺼풀 = 여유로운 표정
    ex, ey = hx + 3, hy + 0.4
    if blink:
        for i in range(3):
            sp.dot(ex + i - 0.5, ey + 1, EYE)
    else:
        sp.part(px(ex, ey + 1) | px(ex + 1, ey + 1) | px(ex + 2, ey + 1) | px(ex, ey + 2) | px(ex + 1, ey + 2) | px(ex + 2, ey + 2), EYE, inner=False)
        if not squint:
            sp.dot(ex, ey + 1, SHIRT)
        for i in range(-1, 3):
            sp.dot(ex + i, ey, SKIN_D)                              # 눈꺼풀 선
    sp.dot(ex - 0.5, ey - 2, HAIR); sp.dot(ex + 0.5, ey - 2.6, HAIR); sp.dot(ex + 1.5, ey - 2.6, HAIR); sp.dot(ex + 2.5, ey - 3, HAIR)
    sp.dot(hx + 3.4, hy + 5.0, MOUTH); sp.dot(hx + 4.4, hy + 5.0, MOUTH); sp.dot(hx + 5.4, hy + 4.2, MOUTH)  # 한쪽 입꼬리 올린 미소


def render(P: Pose):
    sp = Sprite()
    hip = (PIVOT_X + P.dx, 43.0)
    # --- 먼 팔, 먼 다리, 가까운 다리
    _arm(sp, hip, P.lean, P.rise, P.arms[1], near=False)
    ankles = [_leg(sp, (hip[0] - .6, hip[1]), P.legs[1], near=False),
              _leg(sp, (hip[0] + .6, hip[1]), P.legs[0], near=True)]
    # --- 몸통 + 재킷 자락
    top = 12 + P.rise
    torso = capsule(_pt(hip, P.lean, top - 1.8, 0.4), _pt(hip, P.lean, 2.4, 0.3), 4.2)
    skirt = poly([_pt(hip, P.lean, 3, -3.9 - P.coat * .3), _pt(hip, P.lean, 3, 3.6), _pt(hip, P.lean, -3.2, 3.1),
                  _pt(hip, P.lean, -3.8, -3.2 - P.coat)])
    sp.part(torso | skirt, SUIT, light=SUIT_L, dark=SUIT_D)
    # 셔츠 V존 + 청록 라펠 테두리 + 넥타이(맨 위)
    V = poly([_pt(hip, P.lean, top + .6, 0.6), _pt(hip, P.lean, top + .6, 4.6), _pt(hip, P.lean, top - 7.5, 3.4)])
    sp.part(V & (torso | skirt), SHIRT, inner=False)
    edge = capsule(_pt(hip, P.lean, top - 0.2, 3.9), _pt(hip, P.lean, 1.0, 3.6), 0.8)
    sp.part(edge & (torso | skirt), TEAL, inner=False)
    tie = capsule(_pt(hip, P.lean, top - 0.3, 2.5), _pt(hip, P.lean, top - 8.5, 3.0), 1.0)
    sp.part(tie, TIE_D, inner=False)
    for k in range(3):
        p = _pt(hip, P.lean, top - 2.5 - k * 2.4, 2.7)
        sp.dot(p[0], p[1], BLUE)
    # --- 목 + 머리
    N = _pt(hip, P.lean, top + 0.8, 1.0)
    H = (N[0] + P.head[0] + 1.0, N[1] - 9.2 + P.head[1])
    sp.part(capsule(N, (H[0], H[1] + 5), 2.2), SKIN_S, inner=False)
    sp.part(capsule(_pt(hip, P.lean, top + .2, 0.4), _pt(hip, P.lean, top + .2, 2.4), 1.4), SHIRT, inner=False)
    _head(sp, round(H[0]), round(H[1]), P.sway, P.blink, P.squint)
    # --- 가까운 팔 (몸통 앞)
    _arm(sp, hip, P.lean, P.rise, P.arms[0], near=True)
    img = sp.finish()
    # --- 접지 스냅: 가장 낮은 불투명 행을 바닥선(또는 lift만큼 위)에 맞춘다
    rows = np.where(img[..., 3].any(axis=1))[0]
    shift_y = (GROUND_BOTTOM - int(round(P.lift))) - int(rows.max())
    return np.roll(img, shift_y, axis=0)
