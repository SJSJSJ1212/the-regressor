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
    { weapon: WEAPONS.longsword, moveset: MOVESETS.sword },   // 기본 무기: 길고 강하다
    { weapon: WEAPONS.schoolSword, moveset: MOVESETS.sword }  // 짧고 약하지만 더 빠르다
  ],
  weave: { window: 0.22, cooldown: 0.45 }, // 약한 대신 흘리고 튕겨 내는 감각이 좋다
  parry: { window: 0.16, recovery: 0.38 },
  skills: { timeAnchor: TIME_ANCHOR,                    // Shift: 지금의 전투를 기억한다
    battleRecall: BATTLE_RECALL,                        // U: 다치지 않았으면 기억한 순간으로 즉시 돌아간다
    regressionReset: REGRESSION_RESET.skill },           // U: 기억이 없으면 시간의 틈으로 돌아간다
  states: { regressionReset: REGRESSION_RESET.state },
  specialAbility: {
    regression: true, // 쓰러지면 세이브 포인트로 회귀한다
    learning: true    // 겪은 공격을 기억해 미래를 본다 (game/learning.js)
  },
  look: { clips: HUMANOID_CLIPS, draw: drawCoatSwordsman } // 정식 모델이 나오면 draw만 바꾼다
});
