// 장(章): 데모는 세 개의 맵을 차례로 지난다. 불타는 왕성 → 왕성의 옥상 → 부산. main.js의 enterChapter가 맵을 통째로 갈아 끼운다
// 맵의 글자는 level.js와 같다. M 마왕, r 옥상의 이야기, O 포탈이 열리는 자리
const flatMap = (cols, rows, marks, blocks = []) => { // 평평한 땅(아래 3줄) 위에 글자를 놓는다
  const grid = Array.from({ length: rows }, (_, r) => Array(cols).fill(r >= rows - 3 ? '#' : '.'));
  for (const [x, w, h] of blocks) for (let c = x; c < x + w; c++) for (let r = rows - 3 - h; r < rows - 3; r++) grid[r][c] = '#';
  for (const [mark, c] of Object.entries(marks)) grid[rows - 4][c] = mark;
  return new TileMap(grid.map(r => r.join('')), TILE);
};
// 그림(tools/backgrounds/make_castle.py의 ground.png)과 모양이 같아야 한다
const buildCastle = () => flatMap(64, 16, { P: 33, G: 31, M: 40 }, [[24, 3, 1], [62, 2, 8]]);
const buildRooftop = () => flatMap(44, 23, { P: 2, r: 9, O: 24 });

//   hero    이 장에서 조종하는 캐릭터. 없으면 고른 캐릭터
//   view    배경 (prologue/kingdom.js의 KINGDOM). 없으면 비 오는 부산(scenery.js)
//   calm    싸우지 않아 저절로 걷는 곳. true 전부, 또는 [[시작 칸, 끝 칸], ...].  awake 보스가 처음부터 서 있다 (등장 장면이 없다)
//   intro   들어서자마자 나오는 장면, done  끝나면 나오는 장면 (scenes.js). next  그다음 장
const CHAPTERS = {
  castle: { build: buildCastle, hero: 'hero', view: 'fire', awake: true, intro: 'doom', done: 'victory', next: 'rooftop' },
  rooftop: { build: buildRooftop, hero: 'hero', view: 'night', calm: true, intro: 'rooftop', done: 'portal', next: 'busan' },
  busan: { build: buildLevel, calm: [[0, 22]], intro: 'homecoming', done: 'rift' }
};
const PROLOGUE = 'castle'; // 이야기의 주인공(회귀자)은 여기서 시작하고, 다른 캐릭터는 부산에서 시작한다
// 지금 걸어야 하는 곳인지 (player.calm). 장면은 언제나 걷는다. 그 밖에는 calm 구역이고, 보스전도 덤비는 적도 없을 때만
function calmPlace(chapter, player, stage, enemies) {
  const { calm } = chapter;
  if (!calm || stage.locked || enemies.some(e => !e.absent && e.state !== 'idle' && e.state !== 'dead')) return false;
  const col = Math.floor(player.origin.x / TILE);
  return calm === true || calm.some(([from, to]) => col >= from && col <= to);
}
// 용사는 마왕의 검을 이미 여러 번 겪었다. 그래서 처음부터 타이밍이 보인다
const HERO_MEMORY = 5;
function rememberDemon(learning, times = HERO_MEMORY) {
  const { demonKing } = ENEMY_TYPES;
  for (const a of demonKing.attacks) { const key = AttackLearning.keyOf(demonKing, a); learning.levels[key] = Math.max(learning.level(key), times); }
}
