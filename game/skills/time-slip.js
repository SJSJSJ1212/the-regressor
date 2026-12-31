// 시간 감속: Shift를 누르면 세상의 시간이 느려지고, 쓴 사람만 원래 속도로 움직인다. 다시 누르면 풀린다.
// 시간을 느리게 하는 일은 main.js가 player.worldScale로 처리한다 (적, 화살, 스테이지에만 곱한다)
const TIME_SLIP = { name: '시간 감속', button: 'skill', charges: Infinity, cooldown: 0.3, anytime: true,
  run(p) { p.slip = !p.slip; p.emit(p.slip ? 'slipOn' : 'slipOff'); } };
