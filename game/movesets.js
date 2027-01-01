// 무기를 다루는 방법(콤보와 공격 모션). 캐릭터의 weapons에서 무기와 짝지어 쓴다.
//   rest    평소 무기를 든 위치     combo   앞에서부터 순서대로 이어지는 공격
// 공격 형식은 attacks.js와 같고, clips는 그 캐릭터의 look.clips에 있는 동작이다.
// 시간은 힘에 맞는 무기를 들었을 때 기준이고, 더 무거운 무기를 들면 느려진다 (engine/weapon.js의 fit)
//   step 베면서 내딛는 속도(px/s)   heavy 묵직한 소리와 이펙트
//   damage 공격력 배율, force 베기/찌르기/때리기의 비율, stun 경직, posture 자세 피해, hitStop, superArmor, hardness 무기 강도, cancel 캔슬 구간
//   (설명과 기본값은 engine/impact.js)
const MOVESETS = {
  // 검 4연타
  sword: { rest: { x: 0, y: -50, angle: -0.75, length: 78 }, combo: [
    { // 1타: 내려베기
      id: 'slash1', windup: 0.09, active: 0.1, recovery: 0.22, radius: 9, damage: 1, step: 140,
      force: { cut: 0.8, blunt: 0.2 }, stun: 'light', posture: 8, hitStop: 0.04, superArmor: false, hardness: 1,
      cancel: { parry: [[0, 0.6], [2.1, 3]], weave: [[0, 0.6], [2.1, 3]], jump: [[2.3, 3]], dash: [[0, 3]] },
      ready: { x: 8, y: -62, angle: 2.7, length: 76 }, clips: { ready: 'cut1Ready', strike: 'cut1Strike' },
      path: [{ at: 0, x: 8, y: -62, angle: 2.7, length: 76 }, { at: 1, x: 14, y: -56, angle: 0.95, length: 78 }]
    },
    { // 2타: 올려베기
      id: 'slash2', windup: 0.09, active: 0.1, recovery: 0.22, radius: 9, damage: 1, step: 140,
      force: { cut: 0.8, blunt: 0.2 }, stun: 'light', posture: 8, hitStop: 0.04, superArmor: false, hardness: 1,
      cancel: { parry: [[0, 0.6], [2.1, 3]], weave: [[0, 0.6], [2.1, 3]], jump: [[2.3, 3]], dash: [[0, 3]] },
      ready: { x: 10, y: -54, angle: 0.55, length: 72 }, clips: { ready: 'cut2Ready', strike: 'cut2Strike' },
      path: [{ at: 0, x: 10, y: -54, angle: 0.55, length: 72 }, { at: 1, x: 14, y: -66, angle: 2.5, length: 80 }]
    },
    { // 3타: 뒤에서 앞으로 돌려베기
      id: 'slash3', windup: 0.1, active: 0.12, recovery: 0.24, radius: 9, damage: 1, step: 160,
      force: { cut: 0.8, blunt: 0.2 }, stun: 'light', posture: 9, hitStop: 0.05, superArmor: false, hardness: 1,
      cancel: { parry: [[0, 0.6], [2.1, 3]], weave: [[0, 0.6], [2.1, 3]], jump: [[2.3, 3]], dash: [[0, 3]] },
      ready: { x: -4, y: -58, angle: FRONT, length: -72 }, clips: { ready: 'cut3Ready', strike: 'cut3Strike' },
      path: [{ at: 0, x: -4, y: -58, angle: FRONT, length: -72 }, { at: 1, x: 16, y: -58, angle: FRONT, length: 84 }]
    },
    { // 4타: 크게 내려찍기. 강하지만 빈틈도 크다
      id: 'slash4', windup: 0.22, active: 0.1, recovery: 0.45, radius: 12, damage: 1.6, step: 300, heavy: true,
      force: { cut: 0.7, blunt: 0.4 }, stun: 'heavy', posture: 20, hitStop: 0.085, superArmor: false, hardness: 1.2,
      cancel: { parry: [[0, 0.4], [2.25, 3]], weave: [[0, 0.4], [2.25, 3]], jump: [[2.5, 3]], dash: [[0, 3]] },
      ready: { x: 0, y: -84, angle: 3.8, length: 80 }, clips: { ready: 'cut4Ready', strike: 'cut4Strike' },
      path: [{ at: 0, x: 0, y: -84, angle: 3.8, length: 80 }, { at: 1, x: 20, y: -46, angle: 1.05, length: 90 }]
    }
  ] },
  // 대검 3연타: 느리지만 멀리 닿고 강하다
  greatsword: { rest: { x: 0, y: -62, angle: 3.75, length: 118 }, combo: [
    { // 1타: 어깨에서 그대로 내려찍기
      id: 'great1', windup: 0.34, active: 0.14, recovery: 0.75, radius: 13, damage: 1, step: 190, heavy: true,
      force: { cut: 0.7, blunt: 0.5 }, stun: 'medium', posture: 14, hitStop: 0.075, superArmor: true, hardness: 1.1,
      cancel: { parry: [[0, 0.3], [2.45, 3]], weave: [[0, 0.3], [2.45, 3]], jump: [[2.6, 3]], dash: [[0, 0.5], [2.3, 3]] },
      ready: { x: -4, y: -92, angle: 3.9, length: 118 }, clips: { ready: 'great1Ready', strike: 'great1Strike' },
      path: [{ at: 0, x: -4, y: -92, angle: 3.9, length: 118 }, { at: 1, x: 24, y: -56, angle: 1.12, length: 122 }]
    },
    { // 2타: 몸째로 돌려베기
      id: 'great2', windup: 0.3, active: 0.18, recovery: 0.75, radius: 13, damage: 1, step: 220, heavy: true,
      force: { cut: 0.7, blunt: 0.5 }, stun: 'medium', posture: 14, hitStop: 0.08, superArmor: true, hardness: 1.1,
      cancel: { parry: [[0, 0.3], [2.45, 3]], weave: [[0, 0.3], [2.45, 3]], jump: [[2.6, 3]], dash: [[0, 0.5], [2.3, 3]] },
      ready: { x: -6, y: -60, angle: FRONT, length: -112 }, clips: { ready: 'great2Ready', strike: 'great2Strike' },
      path: [{ at: 0, x: -6, y: -60, angle: FRONT, length: -112 }, { at: 1, x: 20, y: -60, angle: FRONT, length: 126 }]
    },
    { // 3타: 온몸을 실어 내려찍기. 끝나면 오래 멈춘다
      id: 'great3', windup: 0.5, active: 0.13, recovery: 1, radius: 16, damage: 1.5, step: 320, heavy: true,
      force: { cut: 0.6, blunt: 0.7 }, stun: 'heavy', posture: 26, hitStop: 0.115, superArmor: true, hardness: 1.3,
      cancel: { parry: [[2.6, 3]], weave: [[2.6, 3]], jump: [[2.7, 3]], dash: [[2.5, 3]] },
      ready: { x: 0, y: -104, angle: 4.1, length: 120 }, clips: { ready: 'great3Ready', strike: 'great3Strike' },
      path: [{ at: 0, x: 0, y: -104, angle: 4.1, length: 120 }, { at: 1, x: 28, y: -46, angle: 1.3, length: 130 }]
    }
  ] }
};

// 단검 4연격: 검과 같은 4연타를 쓴다. 가벼운 무기라 엔진(WeaponPhysics.fit)이 알아서 더 빠르게 만든다
// 가벼운 만큼 멈추는 시간도 짧아 연격의 흐름이 끊기지 않는다
MOVESETS.dagger = { rest: { x: 0, y: -50, angle: -0.75, length: 34 }, combo: MOVESETS.sword.combo.map(a => ({ ...a, hitStop: a.hitStop * 0.75 })) };
