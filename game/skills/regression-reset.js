// 회귀 실행(U): 스스로 회귀를 일으켜 마지막 세이브 포인트로 돌아간다. 회귀 능력이 있는 캐릭터만 쓸 수 있다.
// 쓰려면 캐릭터 데이터에  skills: { regressionReset: REGRESSION_RESET.skill }, states: { regressionReset: REGRESSION_RESET.state }
// 순서: 단검을 꺼내 든다 → 가슴으로 당기는 순간 시계 빛과 함께 암전 → 회귀. 상처나 피는 그리지 않는다
const RESET_TIME = { strike: 0.45, dark: 0.1, end: 0.72 }; // 당기는 순간, 완전히 어두워지는 데 걸리는 시간, 회귀하는 순간(초)

const REGRESSION_RESET = {
  skill: { name: '회귀 리셋', button: 'regress', charges: 1, cooldown: 0, where: 'ground', refillOn: ['ground'], needs: 'regression',
    clips: ['resetRaise', 'resetStrike'] },
  state: {
    allow: [], noSave: true, prop: WEAPONS.dagger,
    clip: p => p.state.time < RESET_TIME.strike ? ['resetRaise', 0.14] : ['resetStrike', 0.07],
    darkness: p => clamp((p.state.time - RESET_TIME.strike) / RESET_TIME.dark, 0, 1),
    enter(p) { p.emit('resetStart'); },
    update(p, dt) {
      Body.drive(p, 0, p.character.move.force, dt);
      const { time } = p.state;
      if (time >= RESET_TIME.strike && time - dt < RESET_TIME.strike) p.emit('resetStrike');
      if (time >= RESET_TIME.end) p.emit('regressionReset'); // main.js가 받아 회귀시킨다
    }
  }
};
