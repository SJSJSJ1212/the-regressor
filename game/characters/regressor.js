// Character 01: 회귀자. 가볍고 빠르며, 죽음으로 공격을 배운다
// 적지 않은 값은 기본값을 쓴다 (목록과 설명은 engine/character.js)
Characters.define({
  id: 'regressor', name: '회귀자',
  summary: '죽음으로 적의 공격을 배우고, 아슬아슬하게 흘려 내는 검사',
  features: ['롱소드', '회귀 능력', '공격 학습', '뛰어난 회피'],
  body: { strength: 4.5 }, // 롱소드를 편하게 다룬다
  // 갑옷도 없는 보통 사람의 몸. 급소에 맞으면 쓰러지고, 팔다리를 다쳐도 피가 멎지 않는다. 버티지 말고 피해야 한다
  physique: { health: 100, durability: { head: 16, torso: 26, arm: 20, leg: 22 }, boneStrength: 0.8, cutResistance: 0.8,
    bleedingResistance: 0.7, impactResistance: 0.9, weight: 60, agility: 1, recoverySpeed: 1 },
  weapons: [
    { weapon: WEAPONS.longsword, moveset: MOVESETS.sword },   // 기본 무기: 길고 강하다
    { weapon: WEAPONS.schoolSword, moveset: MOVESETS.sword }  // 짧고 약하지만 더 빠르다
  ],
  weave: { window: 0.2, cooldown: 0.5 }, // 회피 성능이 높다
  skills: { timeAnchor: TIME_ANCHOR,                    // Shift: 지금을 회귀할 지점으로 정한다
    regressionReset: REGRESSION_RESET.skill },           // U: 스스로 회귀한다
  states: { regressionReset: REGRESSION_RESET.state },
  specialAbility: {
    regression: true, // 쓰러지면 세이브 포인트로 회귀한다
    learning: true    // 겪은 공격을 기억해 미래를 본다 (game/learning.js)
  },
  look: { clips: HUMANOID_CLIPS, draw: drawCoatSwordsman } // 정식 모델이 나오면 draw만 바꾼다
});
