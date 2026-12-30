// 시간의 닻: 지금 이 순간을 회귀할 지점으로 정한다. 회귀 능력이 있는 캐릭터의 고유 스킬.
// 움직임을 끊지 않으므로 상태가 필요 없다. main.js가 'timeAnchor'를 받아 세이브한다
const TIME_ANCHOR = { name: '시간의 닻', button: 'skill', charges: 1, cooldown: 0.4, needs: 'regression', refillOn: ['ground'],
  run(p) { p.emit('timeAnchor'); } };
