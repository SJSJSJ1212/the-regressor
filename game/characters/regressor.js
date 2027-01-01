// 서 있을 때와 걸을 때 검을 앞으로 내려 든다 (hero.js의 대기 그림과 같은 자리). 그래서 연타의 시작과 끝이 튀지 않는다
const HERO_REST = { x: -16, y: -50, angle: 0.977, length: 78 };
const HERO_CLIPS = { ...HUMANOID_CLIPS, ...Object.fromEntries(['idle', 'walk'].map(name => [name, { ...HUMANOID_CLIPS[name], keys: HUMANOID_CLIPS[name].keys.map(k => ({ ...k, sword: HERO_REST.angle })) }])) };
// 회귀자의 4연타: 내려베기, 왼쪽 횡베기, 오른쪽 횡베기, 360도 회전베기. 속도와 피해는 검 4연타(movesets.js) 그대로이고, 판정이 지나는 길만 그림(hero-motions.js)에 맞췄다
const HERO_PATHS = {
  slash2: [{ at: 0, x: 16, y: -54, angle: FRONT, length: 82 }, { at: 1, x: -16, y: -54, angle: FRONT, length: -78 }],
  slash3: [{ at: 0, x: -16, y: -54, angle: FRONT, length: -78 }, { at: 1, x: 22, y: -54, angle: FRONT, length: 84 }],
  slash4: [{ at: 0, x: -14, y: -54, angle: FRONT, length: -84 }, { at: 0.3, x: 20, y: -54, angle: FRONT, length: 90 }, { at: 0.65, x: -14, y: -54, angle: FRONT, length: -88 }, { at: 1, x: 20, y: -52, angle: FRONT, length: 90 }]
};
const HERO_SWORD = { rest: HERO_REST, combo: MOVESETS.sword.combo.map(a => {
  const path = HERO_PATHS[a.id]; if (!path) return a;
  const { at, ...ready } = path[0]; return { ...a, ready, path, clips: { ready: 'cut3Ready', strike: 'cut3Strike' } };
}) };

// Character 01: 회귀자. 가볍고 빠르며, 죽음으로 공격을 배운다
// 적지 않은 값은 기본값을 쓴다 (목록과 설명은 engine/character.js)
Characters.define({
  id: 'regressor', name: '회귀자',
  summary: '죽음으로 적의 공격을 배우고, 아슬아슬하게 흘려 내는 검사',
  features: ['롱소드', '회귀 능력', '공격 학습', '뛰어난 회피'],
  body: { strength: 4.5 }, // 롱소드를 편하게 다룬다
  // 갑옷도 없는 보통 사람의 몸. 급소에 맞으면 쓰러지고, 강한 베기에는 팔다리가 잘리고, 피가 멎지 않는다. 버티지 말고 피해야 한다
  physique: { health: 100, durability: { head: 16, torso: 28, arm: 18, leg: 20 }, boneStrength: 0.8, cutResistance: 0.7,
    severResistance: 0.7, bleedingResistance: 0.55, impactResistance: 0.9, weight: 60, agility: 1, recoverySpeed: 1 },
  weapons: [
    { weapon: WEAPONS.longsword, moveset: HERO_SWORD },   // 기본 무기: 길고 강하다
    { weapon: WEAPONS.schoolSword, moveset: HERO_SWORD }  // 짧고 약하지만 더 빠르다
  ],
  weave: { window: 0.22, cooldown: 0.45 }, // 약한 대신 흘리고 튕겨 내는 감각이 좋다
  parry: { window: 0.16, recovery: 0.34, buffer: 0.08 },
  skills: { timeAnchor: TIME_ANCHOR,                    // Shift: 지금의 전투를 기억한다
    battleRecall: BATTLE_RECALL },                      // U: 기억한 순간으로 즉시 돌아간다. 다쳤어도 된다
  specialAbility: {
    regression: true, // 쓰러지면 세이브 포인트로 회귀한다
    learning: true    // 겪은 공격을 기억해 미래를 본다 (game/learning.js)
  },
  look: { clips: HERO_CLIPS, reach: humanoidReach, draw: ArtStyle.pick(drawCoatSwordsman, drawPixelHero),
    get ownSlash() { return ArtStyle.pixel; } } // 검기를 그림이 직접 그린다 (pixel/hero-slash.js)
});
