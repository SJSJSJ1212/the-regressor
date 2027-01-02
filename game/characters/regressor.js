// 서 있을 때와 걸을 때 검을 앞으로 내려 든다 (hero.js의 대기 그림과 같은 자리). 그래서 연타의 시작과 끝이 튀지 않는다
const HERO_REST = { x: -16, y: -50, angle: 0.977, length: 78 };
const HERO_WEAVES = ['weave1', 'weave2', 'weave3'];
const heroWeave = keys => ({ ...HUMANOID_CLIPS.weaveSide, keys: [{ ...HUMANOID_CLIPS.weaveSide.keys[0], head: 0.1, armF: 0.5, elbowF: 0.9, armB: 0.6, elbowB: 1.1, sword: 1.75, ...keys }] });
const HERO_CLIPS = { ...HUMANOID_CLIPS,
  weave1: heroWeave({ lean: -0.35, hipF: 0.35, kneeF: 0.35, hipB: -0.2, kneeB: 0.35 }), weave2: heroWeave({ lean: 0.38, hipF: 0.4, kneeF: 0.5, hipB: -0.35, kneeB: 0.25 }), weave3: heroWeave({ lean: 0.4, head: 0.25, hipF: 0.8, kneeF: 1.2, hipB: 0.1, kneeB: 1.1 }),
  ...Object.fromEntries(['idle', 'walk'].map(name => [name, { ...HUMANOID_CLIPS[name], keys: HUMANOID_CLIPS[name].keys.map(k => ({ ...k, sword: HERO_REST.angle })) }])) };
// 회귀자의 4연타: 내려베기, 왼쪽 횡베기, 오른쪽 횡베기, 360도 회전베기. 1~3타의 속도와 피해는 검 4연타(movesets.js) 그대로이고, 판정이 지나는 길은 그림(hero-motions.js)에 맞췄다
const HERO_PATHS = {
  slash2: [{ at: 0, x: 16, y: -54, angle: FRONT, length: 82 }, { at: 1, x: -16, y: -54, angle: FRONT, length: -78 }],
  slash3: [{ at: 0, x: -16, y: -54, angle: FRONT, length: -78 }, { at: 1, x: 22, y: -54, angle: FRONT, length: 84 }],
  // 한 바퀴를 돌아 온 검이 왼쪽 위에서 오른쪽 아래로 비스듬히 파고든다. 도는 동안은 준비이고, 마지막에 베는 순간만 맞는다
  slash4: [{ at: 0, x: -14, y: -58, angle: FRONT - 0.2, length: -86 }, { at: 0.55, x: 22, y: -56, angle: FRONT - 0.2, length: 92 }, { at: 1, x: 24, y: -52, angle: FRONT - 0.25, length: 92 }]
};
// 4타: 가장 아프고 피가 많이 나는 한 방. 웅크렸다가(0.15초) 한 바퀴 돌고(0.29초) 벤다. 도는 중반까지는 위빙과 패링으로 끊을 수 있다
const HERO_TIMES = { slash4: { windup: 0.44, active: 0.12, recovery: 0.5, step: 120, damage: 2, force: { cut: 0.9, blunt: 0.4 }, bleed: 2.5, posture: 26, hitStop: 0.11, punch: 1.4, stun: 'crush',
  cancel: { parry: [[0, 0.7], [2.25, 3]], weave: [[0, 0.7], [2.25, 3]], jump: [[2.5, 3]], dash: [[0, 3]] } } };
const HERO_SWORD = { rest: HERO_REST, combo: MOVESETS.sword.combo.map(a => {
  const path = HERO_PATHS[a.id]; if (!path) return a;
  const { at, ...ready } = path[0]; return { ...a, ...HERO_TIMES[a.id], ready, path, clips: { ready: 'cut3Ready', strike: 'cut3Strike' } };
}) };

// Character 01: 회귀자. 가볍고 빠르며, 죽음으로 공격을 배운다
// 적지 않은 값은 기본값을 쓴다 (목록과 설명은 engine/character.js)
Characters.define({
  id: 'regressor', name: '회귀자',
  summary: '죽음으로 적의 공격을 배우고, 아슬아슬하게 흘려 내는 검사',
  features: ['하얀 한손검', '회귀 능력', '공격 학습', '뛰어난 회피'],
  body: { strength: 4.5 }, // 한손검을 편하게 다룬다
  combat: { tempo: 1.18, chainAt: 0.3 }, // 가벼운 몸: 기본값보다 빠르고 다음 타로 일찍 이어진다
  // 갑옷도 없는 보통 사람의 몸. 급소에 맞으면 쓰러지고, 강한 베기에는 팔다리가 잘리고, 피가 잘 멎지 않는다. 버티지 말고 피해야 한다
  // 출혈 저항: 크게 한 번 다쳐도 만회할 시간은 남고, 거듭 다치면 쓰러지는 값이다 (tests/run.js가 지킨다)
  physique: { health: 100, durability: { head: 16, torso: 28, arm: 18, leg: 20 }, boneStrength: 0.8, cutResistance: 0.7,
    severResistance: 0.7, bleedingResistance: 0.7, impactResistance: 0.9, weight: 60, agility: 1, recoverySpeed: 1 },
  weapons: [{ weapon: WEAPONS.longsword, moveset: HERO_SWORD }], // 상징 무기. 언제나 오른손에 쥔 하얀 한손검 하나만 쓴다
  // 약한 대신 흘리고 튕겨 내는 감각이 좋다. 세 자세를 번갈아 쓰며 반걸음만 옮긴다 (그림은 pixel/hero-motions.js)
  weave: { window: 0.22, cooldown: 0.45, distance: 10, step: 0.09, flow: 1.5, clips: { front: HERO_WEAVES, back: HERO_WEAVES, still: HERO_WEAVES } },
  guard: { stances: 4 }, // 정면, 위, 사선, 몸을 비튼 자세를 번갈아 쓴다 (그림은 pixel/hero-motions.js의 HERO_GUARDS)
  parry: { window: 0.16, recovery: 0.34, buffer: 0.12 },
  skills: { timeAnchor: TIME_ANCHOR,                    // Shift: 지금의 전투를 기억한다
    battleRecall: BATTLE_RECALL },                      // U: 기억한 순간으로 즉시 돌아간다. 다쳤어도 된다
  specialAbility: {
    regression: true, // 쓰러지면 세이브 포인트로 회귀한다
    learning: true    // 겪은 공격을 기억해 미래를 본다 (game/learning.js)
  },
  look: { clips: HERO_CLIPS, reach: humanoidReach, draw: ArtStyle.pick(drawCoatSwordsman, drawPixelHero),
    get ownGhost() { return ArtStyle.pixel; }, // 위빙의 잔상도 그림이 직접 그린다
    get ownSlash() { return ArtStyle.pixel; } } // 검기를 그림이 직접 그린다 (pixel/hero-slash.js)
});
