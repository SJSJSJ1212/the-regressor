# 캐릭터 추가 안내

`PlayerEngine`(engine/player-engine.js)은 캐릭터가 누구인지 모르고, 캐릭터 데이터의 값만 읽습니다.

## 순서
1. `game/characters/`에 파일을 만들고 `Characters.define({ ... })`을 적습니다.
2. `index.html`의 캐릭터 목록에 그 파일을 한 줄 추가합니다.
3. `index.html?character=아이디`로 플레이합니다. (선택 화면을 만들 때는 `Characters.all`이 목록입니다)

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
| 회피 방식 | `evade` (`distance`, `time`, `curve`, `bodyHeight`, `weave`) |
| 패링 성능 | `parry` (`window`, `recovery`, `brace`, `stun`) |
| 고유 능력 | `armor`, `traits` (`regression`, `learning`, `foresight`), `vault` |
| 스킬 | `skills`와 같은 이름의 `states` |

모든 값의 설명과 기본값은 `engine/character.js` 위쪽에 있습니다.

## 예시
```js
Characters.define({
  id: 'spearman', name: '창잡이',
  body: { mass: 70 },
  move: { speed: 320 },
  weapons: [{ weapon: WEAPONS.spear, moveset: MOVESETS.spear }], // 두 데이터는 새로 추가
  evade: { distance: 170, time: 0.2 },
  skills: { rush: { name: '돌진', keys: ['KeyU'], charges: 1, cooldown: 3, where: 'ground' } },
  states: { rush: { allow: [], clip: () => ['sprint', 0.05],
    update(p) { p.vx = p.facing * 900; },
    next: (p, time) => time > 0.2 ? 'run' : null } },
  look: { clips: HUMANOID_CLIPS, draw: drawHumanoid }
});
```

완전히 새로운 종류의 능력(예: 원거리 공격)은 엔진에 그 기능을 한 번 만들어야 합니다. 그 뒤로는 모든 캐릭터가 데이터로 쓸 수 있습니다.
