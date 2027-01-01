# 회귀자 스프라이트 시트

- `regressor.png`: 전체 시트 2048×1920, 한 칸 256×192, 배경 투명
- `strips/`: 동작별 가로 한 줄 PNG
- 캐릭터 중심은 칸 안의 x=128, 바닥선은 y=184 (모든 프레임 공통)
- 텍스처 필터는 반드시 Nearest(Point)로 둔다.

| 줄 | 동작 | 프레임 | 권장 속도 | 반복 |
|---|---|---|---|---|
| 0 | idle | 8 | 8 fps | 예 |
| 1 | walk | 8 | 10 fps | 예 |
| 2 | run | 8 | 14 fps | 예 |
| 3 | attack1 | 8 | 프레임별 시간(json) | 아니오 |
| 4 | attack2 | 8 | 프레임별 시간(json) | 아니오 |
| 5 | attack3 | 8 | 프레임별 시간(json) | 아니오 |
| 6 | attack4 | 8 | 프레임별 시간(json) | 아니오 |
| 7 | roll | 8 | 16 fps | 아니오 |
| 8 | hurt | 4 | 12 fps | 아니오 |
| 9 | death | 8 | 10 fps | 아니오 |

attack1~4는 이어지는 4연타(내려베기, 올려베기, 돌려베기, 크게 내려찍기)다. 각각 준비 3, 휘두름 2, 회수 3프레임이고 프레임별 시간은 게임의 공격 속도와 같다.

hurt는 4칸만 쓰고 오른쪽 4칸은 비어 있다.

**Godot 4**: `regressor.png`와 `regressor_godot.tres`를 `res://regressor/`에 넣고 AnimatedSprite2D의 Sprite Frames에 지정한다. Centered를 끄고 Offset을 (-128, -184)로 두면 노드 위치가 발밑이 된다. Texture Filter는 Nearest.

**Unity**: Sprite Mode Multiple, Filter Mode Point, Compression None. Sprite Editor에서 Grid By Cell Size 256×192로 자르고, Pivot은 Custom (0.5, 0.0417).

**Phaser 3**: `this.load.atlas('regressor','regressor.png','regressor.json')`, 프레임 이름은 `walk_0`~`walk_7` 형식. 게임 설정에 `pixelArt: true`, 스프라이트에 `setOrigin(0.5, 184/192)`.
