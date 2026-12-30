# 엔진 확장 안내

아래는 추가하는 방법의 예시이며, 아직 게임에 들어 있지 않습니다.

## 지형 (`engine/collision.js`)
`SURFACES`에 종류를 추가하고, 맵 글자와 연결합니다(`TileMap.surfaces`).
- 점프 패드: `pad: { blocks: () => true, onContact: (body, hit) => { if (hit.axis === 'y' && hit.dir > 0) body.vy = -1200; } }`
- 그릴 때는 `game/scenery.js`에 모양을 추가합니다.

## 움직이는 지형
`colliders(area)`를 가진 객체를 `world.add(...)`로 넣으면 바닥, 벽, 천장 판정이 그대로 적용됩니다.
돌려주는 값은 `[{ x, y, w, h, surface: 'platform' }]`입니다.
- 이동 발판, 낙하 발판, 공중 발판이 여기에 해당합니다.
- 발판 위의 플레이어를 함께 옮기려면 `player.contacts.floor.box`로 어떤 발판인지 확인합니다.

## 무기 (`engine/weapon.js`, `game/weapons.js`)
대검, 창, 도끼, 망치, 보스 무기는 `WEAPONS`에 질량(`mass`), 강도(`hardness`), 길이(`reach`)를 적습니다.
휘두르는 속도, 넉백, 관성, 충돌 결과는 이 값과 쓰는 사람의 `strength`, `grip`으로 계산됩니다.
- 예: `greatsword: { name: '대검', mass: 9, hardness: 1.3, reach: 1.4, length: 100, look: { ... } }`

## 공격 데이터 (`engine/impact.js`)
공격마다 `damage` 공격력, `stun` 경직(light, medium, heavy), `posture` 자세 피해, `hitStop` 멈추는 시간, `superArmor`, `hardness` 무기 강도, `cancel` 캔슬 구간을 적습니다.
구간의 단위는 준비 0~1, 휘두르기 1~2, 빈틈 2~3입니다. 예: `cancel: { parry: [[0, 0.6], [2.2, 3]] }`
자세가 무너졌는지는 플레이어와 적 모두 `broken`으로 확인합니다. 처형 시스템은 이 값에 연결합니다.

## 메뉴 (`engine/menu.js`, `game/title.js`)
화면과 항목이 모두 데이터입니다. Continue, New Game+, DLC는 `TITLE_SCREENS.title.items`에 한 줄씩 추가합니다.
`show`로 숨기고, `locked`로 잠그고, `go`로 다른 화면에 연결하고, `run`으로 할 일을 정합니다.

## 몸 (`engine/body.js`)
`mass`와 `motion`(내는 힘)만 정하면 가속, 감속, 밀림이 정해집니다. 충격은 `Body.push(body, 충격량)`으로 줍니다.

## 플레이어 상태 (`engine/player-states.js`)
모든 캐릭터가 쓸 상태는 여기에, 한 캐릭터만의 상태는 캐릭터 데이터의 `states`에 추가합니다.
상태를 하나 추가하고 `allow`(할 수 있는 행동), `next`(나가는 조건), `clip`(동작)을 정합니다.
- 벽타기: `player.contacts.wall`이 있고 떨어지는 중이면 들어가고, `update`에서 `vy`를 제한합니다.
- 벽점프: 벽타기 상태의 `allow`에 `jump`를 넣고 `side`의 반대쪽으로 `vx`를 줍니다.
- 사다리, 로프, 줄 매달리기: `gravityScale`을 0으로 두는 상태를 만듭니다.

## 능력 (`engine/abilities.js`)
캐릭터의 `skills`에 횟수, 재사용 시간, 땅/공중 조건, 충전 조건을 적습니다.

## 공격 밟기 (`engine/attack-step.js`)
공격 데이터에 `canStep: true`를 적습니다. 밟는 부분을 따로 정하려면 `stepCollider: { from, to, lift, depth, grace }`를 추가합니다.
