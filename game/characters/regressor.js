// Character 01: 회귀자. 가볍고 빠르며, 죽음으로 공격을 배운다
// 적지 않은 값은 기본값을 쓴다 (목록과 설명은 engine/character.js)
Characters.define({
  id: 'regressor', name: '회귀자',
  weapons: [
    { weapon: WEAPONS.schoolSword, moveset: MOVESETS.sword }, // 기본 무기: 빠르다
    { weapon: WEAPONS.longsword, moveset: MOVESETS.sword }    // 조금 느리지만 길고 강하다
  ],
  // 흘리기: 몸을 낮추고 비틀어 무기 아래로 빠져나간다
  evade: { bodyHeight: 52, clip: 'slip' },
  survival: { system: 'regression' }, // 한 번 맞으면 죽고, 세이브 포인트로 회귀한다
  skills: { regressionReset: REGRESSION_RESET.skill }, // U: 스스로 회귀한다
  states: { regressionReset: REGRESSION_RESET.state },
  traits: {
    learning: true,   // 죽은 공격을 학습한다 (카운트다운, 범위, 슬로우모션)
    foresight: true   // 기억한 공격의 궤적을 미리 본다
  },
  look: { clips: HUMANOID_CLIPS, draw: drawHumanoid }
});
