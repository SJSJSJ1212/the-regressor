// 적의 공격을 한 줄씩(준비 3장, 휘두르기 6장, 빈틈 3장) PNG로 뽑는다. 이어지는 공격은 다음 줄.
// 사용법: node tools/enemies/attack_sheet.js <적 id> <out.png> [공격 id 정규식]
//   적 id: clockKnight swordsman spearman guardsman assassin archer gatekeeper demonKing parasiteTree
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const root = path.join(__dirname, '..', '..'), world = vm.createContext({ console, URLSearchParams, performance });
const tests = fs.readFileSync(path.join(root, 'tests/run.js'), 'utf8'); // 읽을 파일의 목록은 테스트와 같다
for (const [, f] of tests.slice(0, tests.indexOf('vm.runInContext(fs')).matchAll(/'((?:engine|game)\/[^']+)'/g))
  vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), world, { filename: f });
const { ENEMY_TYPES, Enemy, TileMap, pixelSheet: S } = vm.runInContext('({ ENEMY_TYPES, Enemy, TileMap, pixelSheet })', world);
const [, , id, out, only] = process.argv, type = ENEMY_TYPES[id];
if (!type || !out) { console.error('사용법: node tools/enemies/attack_sheet.js <적 id> <out.png> [공격 정규식]'); process.exit(1); }
S.blit = () => {};
const map = new TileMap([...Array(9).fill('.'.repeat(60)), '#'.repeat(60)], 48), DT = 1 / 120, tree = id === 'parasiteTree';
const W = tree ? 420 : 190, H = tree ? 220 : 150, OX = W * 0.42 | 0, BACK = [96, 104, 118, 255];
const rows = [], done = new Set();
for (const first of type.attacks) {
  if (only && !first.id.match(only)) continue;
  for (let attack = first, n = 0; attack; attack = attack.follow, n++) {
    if (done.has(attack)) continue;
    done.add(attack);
    const e = new Enemy(type, { x: 1000, y: 432 }), cells = [];
    const player = { origin: { x: 1000 + Math.max(90, first.lunge?.aim ? first.range.min + (first.range.max - first.range.min) * 0.6 : first.range.min + 30), y: 432 }, x: 1100, y: 350, w: 30, h: 80, vx: 0, vy: 0 };
    e.facing = 1; e.update(DT, map, player); e.startAttack(first, player);
    const grab = () => {
      type.draw({}, 0, 0, e);
      const cell = new Uint32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const X = x - OX + S.ox, Y = y - (H - 12) + S.oy;
        if (X >= 0 && X < S.w && Y >= 0 && Y < S.h) cell[y * W + x] = S.data[Y * S.w + X];
      }
      cells.push(cell);
    };
    let seen = 0, last = e.action, want = null;
    for (let i = 0; i < 900 && e.action; i++) {
      if (e.action !== last) { last = e.action; seen++; }
      if (seen > n) break;
      if (seen === n) {
        const { windup, active } = e.action.attack;
        want ??= [windup * 0.3, windup * 0.7, windup - 0.02, ...[0, 1, 2, 3, 4, 5].map(j => windup + (j + 0.5) * active / 6), windup + active + 0.02, windup + active + 0.15, windup + active + 0.35];
        while (want.length && e.action.time >= want[0] - DT / 2) { want.shift(); grab(); }
        if (!want.length) break;
      }
      e.update(DT, map, player);
    }
    rows.push({ name: attack.id + n, cells });
  }
}
const width = W * 12, height = H * rows.length, raw = Buffer.alloc((width * 4 + 1) * height);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const v = rows[y / H | 0].cells[x / W | 0]?.[(y % H) * W + x % W], at = y * (width * 4 + 1) + 1 + x * 4;
  for (let k = 0; k < 4; k++) raw[at + k] = v ? (v >>> (k * 8)) & 255 : BACK[k];
}
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const chunk = (name, data) => {
  const body = Buffer.concat([Buffer.from(name), data]), head = Buffer.alloc(4), tail = Buffer.alloc(4);
  let c = 0xffffffff;
  for (const b of body) c = table[(c ^ b) & 255] ^ (c >>> 8);
  head.writeUInt32BE(data.length); tail.writeUInt32BE((c ^ 0xffffffff) >>> 0);
  return Buffer.concat([head, body, tail]);
};
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}: ${width}x${height}, 줄 순서: ${rows.map(r => r.name).join(' ')}`);
