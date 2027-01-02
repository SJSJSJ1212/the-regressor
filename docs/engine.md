# 엔진 확장 안내

아래는 추가하는 방법의 예시이며, 아직 게임에 들어 있지 않습니다.

## 지형 (`engine/collision.js`)
`SURFACES`에 종류를 추가하고, 맵 글자와 연결합니다(`TileMap.surfaces`).
- 점프 패드: `pad: { blocks: () => true, onContact: (body, hit) => { if (hit.axis === 'y' && hit.dir > 0) body.vy = -1200; } }`
- 그릴 때는 `game/scenery.js`에 모양을 추가합니다.

## 움직이는 지형
`colliders(area)`를 가진 객체를 `world.add(...)`로 넣으면 바닥, 벽, 천장 판정이 그대로 적용됩니다.
돌려주는 값은 `[{ x, y, w, h, surface: 'platform' }]`입니다.
- 지금 게임에는 엘리베이터가 이 방법으로 들어 있습니다. 성주의 맵 규칙에 따라 떠 있는 발판은 만들지 않습니다.
- 위에 선 플레이어를 함께 옮기려면 `player.contacts.floor.box`로 무엇을 밟았는지 확인합니다.

## 계단, 엘리베이터, 낙하 피해 (게임에 들어 있음)
- 한 층은 5칸(240px)입니다. 높은 곳은 건물로 만들고 계단, 엘리베이터, 파쿠르로 오릅니다. 떠 있는 땅과 바닥 구멍은 테스트가 막습니다.
- 계단: 맵에 `/`(오른쪽으로 오름)나 `%`(왼쪽으로 오름)를 대각선으로 이어 적습니다. `Physics.walkStairs`가 발을 계단에 붙입니다. 아래에서 지나가면 막지 않습니다.
- 엘리베이터(`engine/elevator.js`): 같은 세로줄에 `E`를 층마다 적습니다. `E`는 폭 3칸의 가운데이고, 옆 벽이 뚫린 쪽에 문이 생깁니다. 속도와 기다리는 시간은 `LIFT`. 상태는 `stage.lifts`에 있어 회귀하면 함께 돌아갑니다.
- 낙하 피해: 캐릭터 데이터의 `landing.safe`(다치기 시작하는 높이, px)와 `landing.bone`(뼈가 부러지는 높이, `boneStrength`를 곱함). 다치는 계산은 `Anatomy.tumble`.
- 건물의 안쪽 벽과 겉모습: `game/rain/buildings.js`의 `BUILDINGS`에 구역, 종류, 가로 칸의 범위를 적습니다. 종류는 `shop`, `hall`, `flat`, `parking`, `bridge`, `link`.

## 물리 한계 (`engine/physics.js`)
- `Physics.maxSpeed`: 가로와 위로 솟는 속도의 상한(초당 2400px). 한 스텝(1/120초)에 20px를 넘지 않아야 얇은 벽을 뚫지 않습니다. 더 빠른 것이 필요하면 충돌 검사를 먼저 바꿔야 합니다.
- `Physics.fall(vy, 중력 배율, dt)`: 중력을 받은 뒤의 세로 속도. 이동(`Physics.step`)과 예측 궤적(`Prediction.flight`)이 같은 식을 씁니다. 낙하 규칙을 바꿀 때는 이 함수만 고칩니다.
- 화살(`game/projectile.js`)과 적의 조준(`game/enemy.js`), 공격 밟기(`player-states.js`)는 아직 `Physics.gravity`로 직접 계산합니다.
- 모서리 보정: 몸에 `cornerSlack`(px)이 있으면 솟다가 천장 모서리에 그만큼 이내로 걸릴 때 옆으로 밀어 줍니다. 플레이어는 캐릭터 데이터의 `jump.corner`로 정합니다.

## 무기 (`game/weapons.js`)
| 데이터 | 뜻 |
|---|---|
| `power` | 공격력 |
| `mass` | 질량. 무거울수록 느리고 충격이 큽니다 |
| `impact` | 충격력. 타박, 골절, 밀려나는 거리 |
| `sharpness`, `cutting` | 날카로움과 절단력. 베인 상처와 출혈 |
| `penetration` | 관통력 |
| `bleeding` | 출혈 수치 |
| `hardness`, `reach` | 무기끼리 부딪칠 때의 강도, 길이 배율 |

예: 둔기 `{ name: '철퇴', power: 12, mass: 9, impact: 2, sharpness: 0.1, cutting: 0.1, penetration: 0.2, bleeding: 0.3, hardness: 1.5, length: 80, look: { ... } }`

## 피해 계산 (`engine/damage.js`)
1. 기본 힘 = 공격력 × 공격의 `damage` × 휘두르는 속도 × 때린 쪽의 상태
2. 공격의 `force`가 베기, 찌르기, 때리기로 나눕니다. 예: `force: { cut: 0.8, blunt: 0.2 }`
3. 베기는 절단력과 날카로움, 찌르기는 관통력, 때리기는 충격력과 질량을 곱합니다.
4. 방어 상태(`GUARDS`)를 곱하고, 몸의 저항과 방어구로 나눕니다. `shock`이 있으면 막아 낸 베기와 찌르기의 힘이 그만큼 때리기로 바뀝니다. 베기와 찌르기가 0이면 피가 나지 않고 잘리지 않습니다.
5. 남은 상처가 내구도, 뼈, 출혈이 됩니다.

## 부위와 상태 이상 (`engine/anatomy.js`)
- 부위는 `BODY_PARTS`, 기능 저하는 `INJURIES`, 출혈의 단계(경상, 중상, 절단)는 `BLEEDING`, 피를 잃은 정도는 `BLOOD_LOSS`, 상태 이상은 `STATUSES`에 있습니다.
- 새 상태 이상: `STATUSES.poison = { name: '독', seconds: 5, drain: 2, effects: { move: 0.9 } }`를 추가하고 `anatomy.afflict('poison')`으로 겁니다.
- 보스는 `ENEMY_TYPES`에 `physique`와 방어구를 적으면 같은 규칙으로 다칩니다.

## 공격 데이터 (`engine/impact.js`)
공격마다 `damage` 공격력 배율, `bleed` 출혈 배율, `force` 힘을 쓰는 방법, `stun` 경직(light, medium, heavy, crush. 뼈가 부러지면 적어도 heavy), `posture` 자세 피해, `hitStop` 멈추는 시간, `punch` 타격감 배율, `superArmor`, `hardness` 무기 강도, `cancel` 캔슬 구간을 적습니다.
구간의 단위는 준비 0~1, 휘두르기 1~2, 빈틈 2~3입니다. 예: `cancel: { parry: [[0, 0.6], [2.2, 3]] }`
자세가 무너졌는지는 플레이어와 적 모두 `broken`으로 확인합니다. 처형 시스템은 이 값에 연결합니다.

## 타격감
공격 데이터의 `hitStop`(초)만 정하면 `HitFeel.of(attack)`이 나머지를 맞춥니다: 무게(0.03초면 0, 0.11초면 1), 화면 흔들림, 이펙트 크기, 소리의 높낮이와 크기.
상처의 종류(`cut`, `pierce`, `blunt`)는 `force`에서 나옵니다. 흔들림만 따로 정하려면 공격에 `shake`(px)를 적습니다.
`punch`(기본 1)는 흔들림, 히트스톱, 적이 밀리는 몸짓에 곱합니다. 1보다 크면 연타의 마지막 한 방으로 보고 `game/feedback.js`가 마무리 연출(흰 베기 선, 불똥, 발밑 먼지)과 마무리 소리(`hitFinish`, `swingFinish`)를 더합니다. 지금은 회귀자의 4타(1.4, 경직 `crush`)만 씁니다.
모든 히트스톱에는 `HIT_STOP`(0.95)을 곱합니다. 멈춘 동안 회피나 막기를 새로 누르면 `HitStop.release`가 남은 시간을 0.02초로 줄여 입력이 바로 나갑니다.

| 바꾸고 싶은 것 | 고칠 곳 |
|---|---|
| 일어난 일마다 나오는 이펙트, 색 | `game/feedback.js` |
| 타격 자국의 모양 (스프라이트로 바꿀 때도) | `engine/effects.js`의 `Effects.marks.cut`, `pierce`, `blunt` |
| 1~3타, 4타, 패링의 자국 | `engine/pixelfx.js` (`Effects.marks.spark`, `crit`, `PixelFx.parry`). 출처는 `docs/third-party.md` |
| 검 궤적의 모양 | `Effects.drawTrail`. 위치는 `Trail`이 공격의 `path`에서 계산합니다 |
| 소리 | `game/sounds.js`. `cut`, `pierce`, `blunt`는 타격음에 겹칩니다 |

- 이펙트는 `Brush`(poly, blade, dot, ring)로만 그립니다. 픽셀 그림에서는 저절로 점의 칸에 맞습니다.
- 새 모델은 `look.draw`만 만들면 타격감이 모두 적용됩니다. 사람 뼈대(`humanoidJoints`)를 쓰면 `look.reach: humanoidReach`로 손이 무기 판정의 위치를 따라갑니다. 뼈대가 다르면 생략합니다.
- 타격 이벤트(`hit`, `hitHeavy`, `hurt`, `death`, `enemyDown`)에는 `at`(맞은 자리 `x, y`, 무기가 지나간 방향 `way`), `feel`, `target`이 들어 있습니다. 피를 흘리거나 떨어져 쓰러진 `enemyDown`에는 없습니다.

## 메뉴 (`engine/menu.js`, `game/title.js`)
화면과 항목이 모두 데이터입니다. Continue, New Game+, DLC는 `TITLE_SCREENS.title.items`에 한 줄씩 추가합니다.
`show`로 숨기고, `locked`로 잠그고, `go`로 다른 화면에 연결하고, `run`으로 할 일을 정합니다.
`slide: { get, set, step }`을 적으면 0~100 슬라이더가 되고(좌우로 `step`씩, 기본 5), `flip: true`면 좌우로도 `run`이 실행됩니다.
설정 화면은 `game/settings.js`의 `SETTINGS_SCREEN` 하나를 타이틀과 ESC 메뉴가 함께 씁니다. 항목의 `section`은 묶음 이름, `about`은 아래에 나오는 설명입니다.

## 몸 (`engine/body.js`)
몸무게와 `motion`(내는 힘)만 정하면 가속, 감속, 밀림이 정해집니다. 충격은 `Body.push(body, 충격량)`으로 줍니다.

## 플레이어 상태 (`engine/player-states.js`)
모든 캐릭터가 쓸 상태는 여기에, 한 캐릭터만의 상태는 캐릭터 데이터의 `states`에 추가합니다.
상태를 하나 추가하고 `allow`(할 수 있는 행동), `next`(나가는 조건), `clip`(동작)을 정합니다.
- 벽타기: `player.contacts.wall`이 있고 떨어지는 중이면 들어가고, `update`에서 `vy`를 제한합니다.
- 벽점프: 벽타기 상태의 `allow`에 `jump`를 넣고 `side`의 반대쪽으로 `vx`를 줍니다.
- 사다리, 로프, 줄 매달리기: `gravityScale`을 0으로 두는 상태를 만듭니다.

## 회피 버튼
전투 규칙(`game/battle.js`의 `senseDanger`)이 공격이 닿기까지 남은 시간을 `player.danger`에 넣습니다.
남은 시간이 위빙의 `window` 안이면 위빙, 아니면 대시가 됩니다. `canWeave: false`인 공격에는 대시만 나갑니다.
방어할 수 없는 공격은 `canGuard: false`로 정합니다.

## 적의 공격에 쓸 수 있는 것
- `follow`: 빈틈 없이 이어지는 다음 공격. `lunge`: 몸을 던지는 거리와 뛰어오르기. `shot`: 화살. `scrape`: 준비하는 동안 발로 땅을 긁는다(돌진의 예고)
- 적의 `attacks`, `main`, `cooldown`, `closeRange`, `keepAway`, `patience`가 싸우는 방식을 정합니다. 보스는 `phases`에 페이즈마다 다르게 적습니다(`game/enemy-types.js` 맨 위 설명). 페이즈는 다친 만큼 넘어가고 되돌아가지 않으며, 회귀하면 함께 돌아옵니다
- 땅에 뿌리내린 적의 공격에는 `sprout`(촉수가 몸에서/땅에서), `root`(시작할 때 노린 자리), `fromBehind`(등 뒤에서), `beat`(몇 번째 박자인지)를 적습니다. 찌르기 묶음은 `vineString()`이 `follow`로 이어 줍니다.
- 공격의 `severs: 'arm'`은 닿는 순간 그 종류의 부위 하나를 반드시 자릅니다. 반드시 충분히 긴 예고와 함께 씁니다.
- 보스의 `entrance`는 나타나는 장면, `dying`은 쓰러지는 장면입니다. `beats`에 적은 때에 이벤트가 나가고 소리와 효과는 `game/feedback.js`가 정합니다. 나타나는 동안(`absent`)에는 서로 때릴 수 없습니다.
- 맵에 `G`(문)와 보스를 짝지어 놓으면 보스전이 왼쪽부터 차례로 늘어납니다. `D`는 그 보스를 쓰러뜨려야 열리는 문입니다.
- 예측 그림과 맞을 시간 계산은 `Combat.future`가 함께 맡으므로 새 공격에도 저절로 맞습니다.
- 화살(`game/projectile.js`)은 적과 같은 이름의 값을 가져서 패링, 위빙, 방어, 학습이 그대로 적용됩니다.

## 모델 바꾸기
`look.draw(ctx, x, y, facing, pose, { look, weapon, spin, tint, flow })` 함수 하나를 바꾸면 됩니다. 관절 위치는 `humanoidJoints(pose)`가 줍니다. 예: `game/models/coat-swordsman.js`

## 던지는 무기와 화살
`x, y, w, h, vx, vy`를 가진 물체를 `learningSystem.drawFlights`에 넘기면 예상 경로가 보입니다.

## 능력 (`engine/abilities.js`)
캐릭터의 `skills`에 횟수, 재사용 시간, 땅/공중 조건, 충전 조건을 적습니다.

## 공격 밟기 (`engine/attack-step.js`)
공격 데이터에 `canStep: true`를 적습니다. 밟는 부분을 따로 정하려면 `stepCollider: { from, to, lift, depth, grace }`를 추가합니다.

## 적의 공격 그림 (`game/pixel/foe-motion.js`)
- 적의 공격 그림: 몸을 좁히지 않고 `twist`(무기를 든 어깨의 앞뒤)로 몸을 돌립니다. 스미어는 `PixelSprite.sweep`이 이미 그린 점을 피해 칠하고, 계산은 `game/pixel/foe-motion.js`에 있습니다(판정은 바꾸지 않습니다). 모든 공격을 한 장씩 보려면 `node tools/enemies/attack_sheet.js gatekeeper out.png`

## 비 오는 밤 (`game/rain/`)
보이기만 하고 판정에는 닿지 않습니다. `game/scenery.js`가 순서대로 부릅니다.
- `street.js`: 구역마다 둘 소품의 표 `STREET`. `['lamp', 8, { side: -1 }]`처럼 종류, 가로 칸, 옵션을 적습니다. 새 구역은 표에 번호만 더하면 되고, 땅이 없는 자리의 소품은 저절로 빠집니다. 위층에 둘 때는 `up` 옵션으로 높이를 정합니다
- `props.js`: 소품 그림. `light.js`: 빛의 색과 세기(`LIGHTS`), 달빛(`MOON`), 그림자. `weather.js`: 비의 양과 세기(`RAIN`), 물 튀김, 안개, 바닥에 비친 모습
- 밝은 불빛은 사람 키보다 높이 둡니다. 공격 예고의 금빛과 붉은빛, 미래의 푸른 잔상과 헷갈리지 않게 하려는 것이고 테스트가 지킵니다
- 비와 물은 몸 위에, 공격 궤적과 예고와 HUD 아래에 그립니다
- 배경 층은 `Scenery.artConfig`에 먼 것부터 적습니다: 하늘, 달, 구름, 산, 먼 도시, 안개, 중간 건물, 먼 비, 거리, 안개, 전선, 전봇대, 가까운 물체, 중간 비. 땅 앞에는 `front` 한 장이 더 있습니다. 층마다 따로 된 PNG라서 하나만 바꾸거나 다른 맵에 가져다 쓸 수 있습니다. 콘솔에서 `Scenery.hidden.add('near')`처럼 이름을 넣으면 그 층만 꺼집니다
- 점의 크기는 배경, 땅, 소품, 적이 모두 2칸입니다. 배경 그림은 `python3 tools/backgrounds/make_rain.py`로 다시 만듭니다. 간판 글자의 모양은 `hangul.json`에 있습니다
- 빛의 방향은 하나입니다. 달은 늘 오른쪽 위에 있고(`MOON.side`), 윗면과 오른쪽 면이 밝고 왼쪽 면이 어둡습니다. 새로 그리는 것도 이 규칙을 따릅니다
- 가로등과 간판의 빛은 시작할 때 `Lights.bake`가 땅과 벽과 소품의 점에 스며들게 합니다. 매 프레임에는 비에 번진 옅은 빛만 얹습니다

## 장과 연출 (`game/prologue/`)
- 장은 `chapters.js`의 `CHAPTERS`에 적는다. `build` 맵, `hero` 조종할 캐릭터, `view` 배경(없으면 비 오는 부산), `intro`와 `done` 장면, `next` 다음 장, `calm` 저절로 걷는 곳, `awake` 보스가 처음부터 서 있기. `main.js`의 `enterChapter`가 맵, 적, 진행을 새로 만든다.
- 걷기: `player.calm`이 참이면 땅에서 `move.walk`(없으면 150 이하)로 걷는다. `main.js`가 매 순간 정한다. 장면은 언제나, 그 밖에는 `calmPlace`(보스전이나 덤비는 적이 있으면 거짓).
- 장면은 `scenes.js`의 `SCENES`에 시간표로 적는다. 암전, 카메라, 확대, 글, 걸음, 소리를 [때, 값]으로 쓰면 사이는 저절로 이어진다. `then`은 이어지는 장면, `reload`는 맵을 새로 만들고 나오는 장면이다. `duel` 장면에는 보스가 마주 서고, `strike`의 때에 실제 공격으로 주인공을 쓰러뜨린다(전투 규칙을 거치지 않아 기록에 남지 않는다). `pace`는 세상의 빠르기.
- 마왕전의 순서는 `tutorial.js`의 `LESSONS`. 어떤 일(Events의 이름)이 몇 번 일어나면 다음으로 넘어가는지와, 그동안 마왕이 쓸 공격을 적는다. 배우는 동안 마왕의 생명은 `LESSON_FLOOR` 아래로 내려가지 않는다.
- 배경 그림은 `tools/backgrounds/make_castle.py`가 만든다. 땅 그림(ground.png)은 `chapters.js`의 맵과 모양이 같아야 한다.
- 갑옷은 회귀자의 그림 위에 `hero-armor.js`가 입힌다. 얼굴, 머리, 비율, 검은 회귀자와 같은 그림이다.

## 음악
곡은 `game/music.js`의 `SOUNDTRACK`에 이름으로 적습니다. 무엇이 흐를지는 `Soundtrack.choose`가 보스의 `music`(enemy-types.js), `stage.music`, `street` 순서로 정합니다. `stage.music = null`이면 조용합니다.

- 음원은 곡의 마지막 `pad`초를 앞에, 첫 `pad`초를 뒤에 붙인 파일입니다. 그래서 압축 파일이어도 이음새가 없습니다.
- 음량은 `engine/volume.js`의 `Volume`이 전체(`master`), 배경음(`bgm`), 효과음(`sfx`)을 0~100으로 저장합니다(`regressor.volume`). 실제 크기는 (전체/100)² × (각각/100)²이고, 바뀌면 `SoundPlayer.refresh`와 `MusicPlayer.refresh`가 바로 따라갑니다.
- `layers`에 길이와 박자가 같은 편곡을 여러 개 적으면 함께 흐르고, `rise`에 적은 보스의 남은 생명에서 다음 편곡으로 넘어갑니다.
