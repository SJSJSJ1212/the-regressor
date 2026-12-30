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
| 체형, 근력 | `body` (`w`, `h`, `strength`, `grip`), 그림은 `look` (`scale`, `bulk`, `colors`) |
| 이동속도, 무게감 | `move` (`speed`, `force`), `landing` |
| 점프력 | `jump` (`speed`, `gravity`) |
| 기본 무기, 콤보 | `weapons: [{ weapon, moveset }]`. 첫 번째가 기본, 여러 개면 메뉴에서 바꿉니다 |
| 공격 모션 | `game/movesets.js`의 `clips` 이름과 `look.clips`의 동작 |
| 대시 | `dash` (`distance`, `time`, `curve`, `charges`, `cooldown`, `recharge`) |
| 위빙 | `weave` (`window`, `invincible`, `hold`, `cooldown`, `clips`, `ghost`, `slow`). `null`이면 못 합니다 |
| 자세 | `posture` (`max`, `delay`, `recover`, `breakTime`) |
| 패링 성능 | `parry` (`window`, `recovery`, `brace`, `stun`, `reward`) |
| 방어 | `guard` (`cut`, `pierce`, `blunt`, `posture`, `moveScale`) |
| 파쿠르 | `climb` (`reach`, `low`, `rise`, `hang`, `pull`). `null`이면 하지 않습니다 |
| 신체 특성 | `physique`, `injuries` (아래 표) |
| 고유 능력 | `specialAbility`, `combat.armorGrip`, `combat.armorForce`, `vault` |
| 스킬 | `skills`와 같은 이름의 `states` |

모든 값의 설명과 기본값은 `engine/character.js` 위쪽에 있습니다.

## 신체 특성 (`physique`)
1이 보통 사람이고, 클수록 잘 버팁니다. 기본값은 `engine/anatomy.js`의 `PHYSIQUE_DEFAULTS`입니다.
| 데이터 | 뜻 |
|---|---|
| `health` | 피의 양. 출혈로 모두 잃으면 쓰러집니다 |
| `durability` | 부위 내구도 `{ head, torso, arm, leg }`. `leftArm`처럼 한쪽만 따로 적을 수 있습니다 |
| `boneStrength` | 골격 강도. 낮으면 쉽게 부러집니다 |
| `cutResistance`, `impactResistance`, `bleedingResistance` | 절단, 충격, 출혈 저항 |
| `weight` | 몸무게. 가속과 밀리는 정도를 정합니다 |
| `agility` | 이동 속도의 배율 |
| `recoverySpeed` | 경직과 자세가 회복되고 피가 멎는 속도 |
| `armor` | 부위별 방어구. `armor: { torso: ARMOR.clockPlate }` |

특수 능력은 `specialAbility: { regression, learning }`에서 켭니다.

다친 부위의 기능 저하는 `INJURIES`에 있고, 캐릭터만의 변화는 `injuries`에 적습니다.
```js
injuries: {
  leftArm: { disabled: { parry: 0.4, blocks: ['skill'], moveset: MOVESETS.oneArmed } }, // 배율, 못 하는 행동, 바꿀 콤보
  leftLeg: { impaired: { move: 0.7, clips: { run: 'limp' } } }                          // 바꿀 동작
}
```

## 고유 스킬
모든 캐릭터는 같은 키를 씁니다. 캐릭터마다 다른 것은 Shift에 넣습니다.
- 공격 스킬: `states: { smash: attackSkill(공격 데이터) }`와 `skills: { smash: { name, button: 'skill', charges: 1, cooldown: 4, where: 'ground' } }` (예: `game/skills/shoulder-charge.js`)
- 움직임이 없는 스킬: 상태 대신 `run(p)`를 적습니다 (예: `game/skills/time-anchor.js`)
- 다른 동작 중에도 쓰는 스킬은 `anytime: true`, 조건이 있으면 `when: p => ...`를 적습니다.
- 팔다리가 얼마나 쉽게 잘리는지는 `physique.severResistance`로 정합니다. 작을수록 쉽게 잘립니다.
- 회귀 능력이 있으면 `regressionReset: REGRESSION_RESET.skill`(U)과 `battleRecall: BATTLE_RECALL`(U, 기억한 순간이 있을 때), `timeAnchor: TIME_ANCHOR`(Shift)를 넣습니다.

## 예시
```js
Characters.define({
  id: 'spearman', name: '창잡이',
  physique: { weight: 70, agility: 1.05, cutResistance: 1.2 },
  move: { speed: 320 },
  weapons: [{ weapon: WEAPONS.spear, moveset: MOVESETS.spear }], // 두 데이터는 새로 추가
  dash: { distance: 170, time: 0.2 },
  skills: { rush: { name: '돌진', button: 'skill', charges: 1, cooldown: 3, where: 'ground' } },
  states: { rush: { allow: [], clip: () => ['run', 0.05],
    update(p) { p.vx = p.facing * 900; },
    next: (p, time) => time > 0.2 ? 'run' : null } },
  look: { clips: HUMANOID_CLIPS, draw: drawHumanoid }
});
```

완전히 새로운 종류의 능력(예: 원거리 공격)은 엔진에 그 기능을 한 번 만들어야 합니다. 그 뒤로는 모든 캐릭터가 데이터로 쓸 수 있습니다.
