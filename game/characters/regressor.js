// Character 01: 회귀자. 가볍고 빠르며, 죽음으로 공격을 배운다
// 적지 않은 값은 기본값을 쓴다 (목록과 설명은 engine/character.js)
Characters.define({
  id: 'regressor', name: '회귀자',
  summary: '죽음으로 적의 공격을 배우고, 아슬아슬하게 흘려 내는 검사',
  features: ['롱소드', '회귀 능력', '공격 학습', '뛰어난 회피'],
  body: { strength: 4.5 }, // 롱소드를 편하게 다룬다
  weapons: [
    { weapon: WEAPONS.longsword, moveset: MOVESETS.sword },   // 기본 무기: 길고 강하다
    { weapon: WEAPONS.schoolSword, moveset: MOVESETS.sword }  // 짧고 약하지만 더 빠르다
  ],
  weave: { window: 0.2, cooldown: 0.5 }, // 회피 성능이 높다
  survival: { system: 'regression' }, // 한 번 맞으면 죽고, 세이브 포인트로 회귀한다
  skills: { regressionReset: REGRESSION_RESET.skill }, // U: 스스로 회귀한다
  states: { regressionReset: REGRESSION_RESET.state },
  traits: {
    learning: true,   // 죽은 공격을 학습한다 (카운트다운, 범위, 슬로우모션)
    foresight: true   // 기억한 공격의 궤적을 미리 본다
  },
  look: { clips: HUMANOID_CLIPS, draw: drawHumanoid }
});
