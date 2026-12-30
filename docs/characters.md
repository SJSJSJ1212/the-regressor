# 캐릭터 추가 안내

`PlayerEngine`(engine/player-engine.js)은 캐릭터가 누구인지 모르고, 캐릭터 데이터의 값만 읽습니다.

## 순서
1. `game/characters/`에 파일을 만들고 `Characters.define({ ... })`을 적습니다.
2. `index.html`의 캐릭터 목록에 그 파일을 한 줄 추가합니다.
3. 타이틀의 Character Select에 저절로 나옵니다. `summary`는 한 줄 설명, `features`는 특징 목록이고, `locked: ctx => '이유'`를 적으면 잠긴 캐릭터가 됩니다.

필수는 `id`, `name`, `weapons`, `look`뿐이고 나머지는 기본값을 씁니다. 빠뜨린 것이 있으면 시작할 때 이유를 알려줍니다.

## 데이터
| 항목 | 데이터 |
|---|---|
| 이름 | `name` |
| 체형, 질량 | `body` (`w`, `h`, `mass`, `strength`, `grip`), 그림은 `look` (`scale`, `bulk`, `colors`) |
| 이동속도, 무게감 | `move` (`speed`, `sprint`, `force`), `landing` |
| 점프력 | `jump` (`speed`, `gravity`) |
| 기본 무기, 콤보 | `weapons: [{ weapon, moveset }]`. 첫 번째가 기본, 여러 개면 Q로 바꿉니다 |
| 공격 모션 | `game/movesets.js`의 `clips` 이름과 `look.clips`의 동작 |
| 대시 | `dash` (`distance`, `time`, `curve`, `charges`, `cooldown`, `recharge`) |
| 위빙 | `weave` (`window`, `invincible`, `hold`, `cooldown`, `clips`, `ghost`, `slow`). `null`이면 못 합니다 |
| 자세 | `posture` (`max`, `delay`, `recover`, `breakTime`) |
| 패링 성능 | `parry` (`window`, `recovery`, `brace`, `stun`) |
| 생존 방식 | `survival` (아래 표) |
| 고유 능력 | `combat.armorGrip`, `traits` (`learning`, `foresight`), `vault` |
| 스킬 | `skills`와 같은 이름의 `states` |

모든 값의 설명과 기본값은 `engine/character.js` 위쪽에 있습니다.

## 생존 방식 (`engine/survival.js`)
| 방식 | 데이터 |
|---|---|
| 회귀 | `survival: { system: 'regression' }` |
| 체력 | `survival: { system: 'health', max: 5 }`. 공격 데이터의 `damage`만큼 줄어듭니다 (생략하면 1) |
| 부위 파괴 | `survival: { system: 'bodyParts', order: ['LeftArmDisabled', 'LeftLegDisabled', 'Defeated'] }` |

부위가 망가졌을 때의 변화는 `effects`에 적습니다. 지금은 두 캐릭터 모두 비어 있습니다.
```js
effects: {
  LeftArmDisabled: { blocks: ['parry'], moveset: MOVESETS.oneArmed },   // 못 하는 행동, 바꿀 콤보
  LeftLegDisabled: { moveScale: 0.7, clips: { run: 'limp', idle: 'lean' } } // 이동 속도, 바꿀 동작
}
```
새 부위는 `BODY_STATES`에, 완전히 새로운 생존 방식은 `SURVIVAL_SYSTEMS`에 추가합니다.

## 회귀 리셋 넣기
회귀 능력이 있는 캐릭터에 `skills: { regressionReset: REGRESSION_RESET.skill }`과 `states: { regressionReset: REGRESSION_RESET.state }`를 적습니다.

## 예시
```js
Characters.define({
  id: 'spearman', name: '창잡이',
  body: { mass: 70 },
  move: { speed: 320 },
  weapons: [{ weapon: WEAPONS.spear, moveset: MOVESETS.spear }], // 두 데이터는 새로 추가
  dash: { distance: 170, time: 0.2 },
  skills: { rush: { name: '돌진', keys: ['KeyU'], charges: 1, cooldown: 3, where: 'ground' } },
  states: { rush: { allow: [], clip: () => ['sprint', 0.05],
    update(p) { p.vx = p.facing * 900; },
    next: (p, time) => time > 0.2 ? 'run' : null } },
  look: { clips: HUMANOID_CLIPS, draw: drawHumanoid }
});
```

완전히 새로운 종류의 능력(예: 원거리 공격)은 엔진에 그 기능을 한 번 만들어야 합니다. 그 뒤로는 모든 캐릭터가 데이터로 쓸 수 있습니다.
