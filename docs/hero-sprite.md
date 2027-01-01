# 주인공(회귀자) 그림

성주가 준 그림 한 장을 기준으로 한다. 새로 디자인하지 않는다. 얼굴, 머리, 비율, 옷, 색은 모든 프레임에서 같고 자세만 바뀐다.

## 게임이 그리는 방법
- `game/pixel/hero-art.js`: 원본에서 되찾은 점을 부위별로 나눈 글자 그림. 자동으로 만든 파일이라 직접 고치지 않는다
- `game/pixel/hero-motions.js`: 자세. 동작을 고치려면 여기만 고친다. `HERO_MOTIONS`는 걷기, 피격 같은 동작, `HERO_COMBO`는 4연타
- `game/pixel/hero.js`: 부위를 자세에 맞춰 이어 붙인다. 머리는 찌그러지지 않게 90도 단위로만 돌린다
- 주인공의 점 하나는 게임의 1픽셀이다(다른 픽셀 그림은 2픽셀). 그래서 픽셀 도화지가 1280×720이다

## 4연타
내려베기, 왼쪽 횡베기, 오른쪽 횡베기가 8장씩, 회전베기가 17장이다(준비 9, 베기 3, 후딜 5). 자세, 손, 검의 각도, 코트 자락, 검기를 모두 `HERO_COMBO`에서 정한다. 검 길이는 모든 장에서 같다.
- `game/pixel/hero-slash.js`: 푸른 검기를 점으로 찍는다. 색은 검의 색 다섯 가지만 쓴다
- 왼쪽으로 도는 순간은 원본의 몸통(`twist`)이나 몸 전체(`turn`)를 좌우로 뒤집어 그린다. 새로 그린 얼굴이나 옷은 없다
- 4타에서 등을 보인 순간(`back`)은 `hero.js`의 `HeroArt.behind`가 원본의 윤곽과 색으로 만든다
- 4타는 웅크렸다가 한 바퀴만 묵직하게 돌아 비스듬히 벤다. 도는 동안은 준비라서 맞지 않고, 마지막에 베는 순간만 맞는다. 시간, 피해, 출혈 배율(`bleed`)은 `regressor.js`의 `HERO_TIMES`에 있다
- 판정이 지나는 길은 `game/characters/regressor.js`의 `HERO_PATHS`에 있다. 그림의 방향을 바꾸면 여기도 같이 바꾼다. 4타(`HERO_TIMES`) 말고는 속도와 피해 모두 `movesets.js`의 검 4연타를 쓴다

### 스미어 프레임
- `game/pixel/hero-smear.js`: 공격마다 세 장만, 몸을 지나온 길을 따라 길게 늘인다. 얼굴과 머리와 검은 늘이지 않고, 원본의 색만 쓰고, 곧바로 원래 그림으로 돌아온다. 테스트가 지킨다
- 자세표의 `smear`가 세기다(1이면 앞 장의 자리까지, 0이면 없음). `lag`는 몇 장 앞에서부터 늘일지다. 세기가 숫자 하나라서, 나중에 다른 캐릭터에 쓸 때 속도로 이 숫자를 정하면 된다(아직 만들지 않음)
- 몸통을 통째로 돌리는 각도는 `trot`, 다리를 왼쪽으로 내디딘 자세는 `stride`다

## 위빙
`HERO_MOTIONS`의 `weave1`(왼쪽), `weave2`(오른쪽), `weave3`(대각선 오른쪽 아래)이다. 검은 오른손에만 쥔다. 이어 누르면 1, 2, 3, 1 순서로 돈다. 잠깐 쉬었다가 다시 해도 `flow`(1.5초) 안이면 다음 자세로 이어진다.
- 순서와 거리, 시간은 `game/characters/regressor.js`의 `weave`에서 정한다
- 잔상은 `hero-slash.js`의 `HeroTrail`이 그린다. 색은 `NEON`, 자세마다의 색 순서는 `tones`, 옅기와 남는 시간은 `steps`에 있다

## 시트와 생성기
- `art/hero/sheet/`: 다른 엔진에서도 쓸 수 있는 시트. `attack_combo_sheet.png`가 4연타, `attack_combo_sheet_no_effect.png`는 검기를 뺀 것
- `tools/hero/`: Python(numpy, Pillow)과 Node.js가 필요하다. 이 폴더 안에서 실행한다
  - `python3 recover.py <원본.png>`: 원본에서 점을 되찾아 `native.npy`로 저장
  - `python3 tojs.py`: `hero-art.js`를 다시 만든다
  - `python3 sheet.py <결과 폴더>`: 시트 한 벌을 만들고, 얼굴과 색이 원본과 같은지 검사한다
  - `python3 attack_sheet.py <결과 폴더>`: 4연타 시트와 미리보기를 만들고 색, 바닥선, 칸을 검사한다
