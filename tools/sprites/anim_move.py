"""1단계: 기본 이동 애니메이션 포즈. 이름 -> (포즈 리스트, fps, 루프 여부)."""
import math
from rig import Pose

S, C = math.sin, math.cos
HANG = (('fk', .08, .30), ('fk', -.10, .18))
POCKET = (('pocket',), ('pocket',))


def idle():
    # 6프레임 호흡 루프: 가슴 1px 올랐다 내려옴, 머리카락 1px 흔들림, 4번째 프레임에서 눈 깜빡임
    rise = [0, 0, 1, 1, 0, 0]
    sway = [(0, 0), (0, 0), (0, 1), (0, 1), (0, 0), (0, 0)]
    arms = [(('fk', .08, .30), ('fk', -.10, .18)), (('fk', .09, .31), ('fk', -.09, .19)), (('fk', .06, .28), ('fk', -.12, .17)),
            (('fk', .06, .27), ('fk', -.12, .16)), (('fk', .08, .30), ('fk', -.10, .18)), (('fk', .09, .31), ('fk', -.10, .19))]
    return [Pose(lean=1.5, rise=rise[i], sway=sway[i], arms=arms[i], blink=(i == 4), legs=((.04, .04, 0), (-.04, -.04, 0)))
            for i in range(6)], 8, True


def walk():
    # 10프레임: 손은 주머니에, 다리만 교차. 접지 스냅으로 발이 미끄러지지 않게 한다
    out = []
    for i in range(10):
        f = 2 * math.pi * i / 10
        def leg(ph):
            a1 = .5 * S(ph)
            bend = 1.0 * max(0, C(ph)) ** 1.2
            a2 = a1 - bend
            toe = .6 * max(0, C(ph)) - .1 * max(0, S(ph))
            return (a1, a2, toe)
        out.append(Pose(lean=3.5, rise=0, legs=(leg(f), leg(f + math.pi)), arms=POCKET,
                        sway=(round(-S(f) * 1.0), round(abs(C(f)) * 1)), coat=round(1 + C(f * 2)), head=(0, round(-.5 * C(2 * f)))))
    return out, 12, True


def run():
    out = []
    for i in range(8):
        f = 2 * math.pi * i / 8
        def leg(ph):
            a1 = .95 * S(ph)
            bend = 1.75 * max(0, C(ph)) ** .9
            return (a1, a1 - bend, .7 * max(0, C(ph)) + .15)
        arm_n = ('fk', -.95 * S(f) + .1, -.95 * S(f) + .1 + 1.45)
        arm_f = ('fk', .95 * S(f) + .1, .95 * S(f) + .1 + 1.45)
        out.append(Pose(lean=15, lift=round(1.6 * abs(S(f))), legs=(leg(f), leg(f + math.pi)), arms=(arm_n, arm_f),
                        sway=(-3, round(abs(C(f)) * -1)), coat=3 + round(C(2 * f)), head=(1, 0)))
    return out, 14, True


def jump():
    # 0 준비(웅크림) / 1 상승 / 2 최고점
    return [
        Pose(lean=14, legs=((.95, -.55, .0), (.7, -.7, .0)), arms=(('fk', -.9, -.3), ('fk', -1.0, -.5)), head=(1, 1), sway=(0, 1)),
        Pose(lean=6, lift=5, legs=((.5, -.9, .9), (-.35, -1.4, .9)), arms=(('fk', 1.9, 2.2), ('fk', 1.4, 1.7)), sway=(0, 2), coat=-1),
        Pose(lean=2, lift=8, legs=((1.2, -.2, .9), (.6, -1.3, .9)), arms=(('fk', 1.1, 1.6), ('fk', -.5, .4)), sway=(0, 1), coat=0),
    ], 8, False


def fall():
    # 팔은 뒤로 젖히고 머리카락과 재킷은 위로 날린다 (얼굴을 가리지 않게)
    return [
        Pose(lean=0, lift=8, legs=((.35, .0, .5), (-.1, -.55, .9)), arms=(('fk', -2.3, -2.7), ('fk', 1.9, 1.4)), sway=(0, -2), coat=-2, head=(0, -1)),
        Pose(lean=-1, lift=8, legs=((.2, .1, .7), (-.25, -.3, .9)), arms=(('fk', -2.5, -2.9), ('fk', 2.1, 1.7)), sway=(0, -3), coat=-3, head=(0, -1)),
        Pose(lean=1, lift=8, legs=((.3, .05, .6), (-.15, -.4, .9)), arms=(('fk', -2.2, -2.6), ('fk', 1.8, 1.3)), sway=(0, -2), coat=-2, head=(0, -1)),
    ], 10, True


def land():
    # 충격 웅크림 -> 반쯤 일어남 -> 기본 자세 복귀
    return [
        Pose(lean=22, legs=((1.25, -.75, 0), (.95, -1.0, 0)), arms=(('fk', .6, 1.4), ('fk', -.4, .6)), head=(1, 2), sway=(0, -1), coat=2),
        Pose(lean=12, legs=((.85, -.45, 0), (.55, -.6, 0)), arms=(('fk', .3, .9), ('fk', -.3, .4)), head=(1, 1), sway=(0, 1), coat=1),
        Pose(lean=3, legs=((.3, -.1, 0), (.1, -.2, 0)), arms=HANG, sway=(0, 0)),
    ], 12, False


ANIMS = {'idle': idle, 'walk': walk, 'run': run, 'jump': jump, 'fall': fall, 'land': land}
