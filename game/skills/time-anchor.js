// 시간의 닻: 지금 이 순간의 전투를 통째로 기억한다. 회귀 능력이 있는 캐릭터의 고유 스킬.
// 움직임을 끊지 않고 싸우는 도중에도 쓴다. main.js가 'timeAnchor'를 받아 스냅샷을 남긴다
const TIME_ANCHOR = { name: '시간의 닻', button: 'skill', charges: Infinity, cooldown: 0.4, anytime: true, needs: 'regression',
  run(p) { p.emit('timeAnchor'); } };
// 전투 회귀: 저장한 순간으로 즉시 돌아간다. 다쳤어도, 어떤 동작 중이어도 된다. 저장한 순간이 없으면 main.js가 알려 준다
const BATTLE_RECALL = { name: '전투 회귀', button: 'regress', charges: Infinity, cooldown: 0, anytime: true, needs: 'regression', run(p) { p.emit('recall'); } };
