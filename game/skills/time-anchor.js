// 시간의 닻: 지금 이 순간의 전투를 통째로 기억한다. 회귀 능력이 있는 캐릭터의 고유 스킬.
// 움직임을 끊지 않고 싸우는 도중에도 쓴다. main.js가 'timeAnchor'를 받아 스냅샷을 남긴다
const TIME_ANCHOR = { name: '시간의 닻', button: 'skill', charges: Infinity, cooldown: 0.4, anytime: true, needs: 'regression',
  run(p) { p.emit('timeAnchor'); } };
// 전투 회귀: 기억한 순간이 남아 있으면(다치지 않았으면) 어떤 동작 중이든 즉시 그 순간으로 돌아간다.
// 기억이 없으면 이 스킬은 쓰이지 않고, 같은 버튼의 회귀 리셋(regression-reset.js)이 시간의 틈으로 돌려보낸다
const BATTLE_RECALL = { name: '전투 회귀', button: 'regress', charges: Infinity, cooldown: 0, anytime: true, needs: 'regression',
  when: p => p.remembers, run(p) { p.emit('recall'); } };
