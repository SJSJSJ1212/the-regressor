"""주인공 마스터 팔레트. 모든 프레임은 이 색만 쓴다 (검증 스크립트가 확인)."""
def _h(s): return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))

OUT = _h('#0a0912')      # 바깥 외곽선
INNER = _h('#0d0c18')    # 부위 사이 안쪽 선
SUIT_D = _h('#14131f')   # 정장 그림자 / 뒤쪽 팔다리
SUIT = _h('#1d1c2e')     # 정장 기본
SUIT_L = _h('#2d2b47')   # 정장 빛 받는 면
SHIRT = _h('#f3e8ef')    # 흰 셔츠
SHIRT_S = _h('#c7b6cb')  # 셔츠 그림자
SKIN = _h('#efc3bd')
SKIN_S = _h('#c98f9c')
SKIN_D = _h('#a56f86')
HAIR = _h('#15131d')
HAIR_L = _h('#3a3552')
TEAL = _h('#17c9e3')     # 재킷 테두리 / 에너지
TEAL_D = _h('#0f8fb8')
BLUE = _h('#2a7fd6')
TIE_D = _h('#101a3a')
EYE = _h('#0a0a12')
MOUTH = _h('#8a4a62')
SHOE = _h('#0e0d17')
SHOE_L = _h('#3a3858')

ALL = [v for k, v in sorted(globals().items()) if k.isupper() and isinstance(v, tuple)]
