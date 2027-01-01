// 거리 꾸미기: 구역마다 무엇을 어디에 둘지와, 지형과 소품을 미리 그려 두는 일.
// 보이기만 할 뿐 판정에는 닿지 않는다. 땅이 없는 자리에 적은 소품은 저절로 빠진다.
//   [종류, 구역 안의 가로 위치(칸, 0~20), 옵션]   천장에 매다는 것(HUNG)은 천장이 있는 칸에만 생긴다
//   up: 길에서 몇 칸 위의 바닥인지 (2층 5, 3층 10, 옥상 15). 생략하면 그 칸의 맨 아래 바닥
// 밝은 불빛은 모두 사람 키보다 높이 둔다. 공격 예고(금빛, 붉은빛)와 미래의 잔상(푸른빛)이 몸 높이에서 헷갈리지 않게
const STREET = {
  1: [['fence', 1.5], ['roadSign', 1.7], ['lamp', 8, { side: -1 }], ['glass', 9.6], ['wall', 12.2, { w: 74, h: 66, seed: 4 }], ['neon', 14.6, { text: '여관' }], ['barrel', 15.7], ['fallenPole', 18.2]],
  2: [['rubble', 2.6, { w: 50, h: 14 }], ['lamp', 4, { side: 1 }], ['vines', 6.3], ['vines', 9.4, { h: 30 }], ['vines', 13.3, { h: 48, seed: 3 }], ['fence', 18]],
  3: [['lamp', 2.5], ['wall', 7, { w: 60, h: 50, seed: 9 }], ['lamp', 12.5, { side: -1 }], ['glass', 15], ['fallenPole', 17.5]],
  4: [['roadSign', 1.2, { lines: ['서면', '부산역'] }], ['shutter', 4.9], ['exitSign', 5.2], ['tube', 4.6], ['shelf', 5, { up: 5 }], ['tube', 5.4, { up: 5 }], ['shelf', 11.7, { up: 5 }], ['counter', 13.6, { up: 5 }], ['tube', 12.5, { up: 5 }], ['exitSign', 15.2, { up: 5 }], ['glass', 9.5], ['aircon', 6, { up: 10 }], ['aircon', 12, { up: 10 }], ['lamp', 18.9, { side: -1 }]],
  5: [['rubble', 1.2, { w: 30, h: 9 }], ['lamp', 6], ['car', 8.6], ['fallenPole', 12.2], ['wall', 16.5, { w: 66, h: 60, seed: 14 }], ['girder', 14.4]],
  6: [['fence', 4.5], ['lamp', 8], ['neon', 12.5, { text: '약국' }], ['barrel', 17.5]],
  7: [['parkSign', 1.2], ['tube', 4.5], ['car', 5.2], ['pipe', 8], ['tube', 9.5], ['car', 11.7, { seed: 4 }], ['tube', 14.5], ['exitSign', 16.4], ['car', 5.4, { up: 4, seed: 2 }], ['car', 12.6, { up: 4, seed: 3 }], ['tube', 8.5, { up: 4 }], ['car', 8.5, { up: 8, seed: 5 }], ['aircon', 4, { up: 12 }], ['tank', 13.5, { up: 12 }], ['lamp', 18.9]],
  8: [['lamp', 3], ['barrel', 6.9], ['vines', 8.3, { h: 26 }], ['neon', 12.2, { text: '다방', color: 'red' }], ['wall', 14.8, { w: 50, h: 54, seed: 22 }], ['lamp', 18.5, { side: -1 }]],
  9: [['lamp', 0.6, { side: 1 }], ['fence', 10, { w: 70 }], ['rubble', 12.6, { w: 40, h: 12 }], ['barrel', 9], ['roadSign', 8.3, { up: 5, lines: ['광안리', '서면'] }], ['alarm', 14.4, { up: 5 }]],
  10: [['lamp', 2.6], ['wall', 8.6, { w: 64, h: 58, seed: 31 }], ['lamp', 13.5, { side: -1 }], ['girder', 11.4, { side: -1 }], ['car', 17, { seed: 6 }]],
  11: [['exitSign', 2.6], ['pipe', 5], ['tube', 5.4], ['rubble', 7.9, { w: 46, h: 9 }], ['girder', 9.4, { side: -1 }], ['fan', 11.2], ['pipe', 14], ['tube', 13.5], ['door', 4.4], ['door', 12.4, { seed: 2 }], ['door', 15.6, { seed: 3 }], ['aircon', 6, { up: 10 }], ['aircon', 14, { up: 10 }]],
  12: [['lamp', 1, { side: 1 }], ['mailbox', 5.9], ['tube', 5], ['exitSign', 7.2], ['door', 4.9, { up: 5, seed: 4 }], ['laundry', 6.8, { up: 5 }], ['door', 6.3, { up: 10, seed: 5 }], ['barrel', 4.6, { up: 10 }], ['tube', 5.5, { up: 10 }], ['tube', 13.4, { up: 10 }], ['exitSign', 12.9, { up: 10 }], ['tank', 7.5, { up: 15 }], ['laundry', 12, { up: 15 }], ['fence', 4.9, { up: 15, w: 50 }]],
  13: [['aircon', 2.2], ['lamp', 6.6, { side: 1 }], ['laundry', 8.9], ['tank', 13], ['aircon', 17.6], ['antenna', 18.8]],
  14: [['lamp', 1, { side: 1 }], ['antenna', 5.3], ['aircon', 3.4], ['rubble', 8.5, { w: 44, h: 12 }], ['barrel', 10.6], ['tube', 13.6], ['mailbox', 13.9], ['aircon', 13.4, { up: 15 }], ['antenna', 18.4, { up: 20 }]],
  15: [['fallenPole', 2.4], ['lamp', 6], ['wall', 11, { w: 60, h: 48, seed: 40 }], ['lamp', 15, { side: -1 }], ['glass', 17.5], ['roadSign', 8.4, { lines: ['광안리', '서면'] }]],
  16: [['tube', 4.5], ['shelf', 4.6], ['counter', 7], ['pipe', 9], ['tube', 9.5], ['shutter', 10.3], ['shelf', 13], ['tube', 14.5], ['exitSign', 16.2], ['glass', 6], ['shelf', 5, { up: 5 }], ['shelf', 11, { up: 5 }], ['tube', 8, { up: 5 }], ['aircon', 5, { up: 10 }], ['tank', 12, { up: 10 }]],
  17: [['lamp', 4], ['neon', 8.6, { text: '약국', color: 'red' }], ['lamp', 14.5, { side: -1 }], ['vines', 17.3, { h: 40 }]],
  18: [['lamp', 5], ['fence', 9], ['fallenPole', 15], ['girder', 12.2]],
  19: [['lamp', 4.5], ['wall', 11, { w: 70, h: 56, seed: 50 }], ['lamp', 16, { side: -1 }]],
  20: [['alarm', 3], ['lamp', 8, { side: 1 }], ['fence', 14]],
  21: [['lamp', 3], ['wall', 8.5, { w: 66, h: 62, seed: 61 }], ['alarm', 13], ['rubble', 16, { w: 54, h: 16 }]],
  22: [['rubble', 2, { w: 46, h: 12 }], ['lamp', 6], ['wall', 11.5, { w: 76, h: 66, seed: 71 }], ['neon', 15, { text: '약국' }], ['fallenPole', 18], ['girder', 8.6, { side: -1 }]],
  23: [['lamp', 4, { side: 1 }], ['fence', 8], ['wall', 13.2, { w: 58, h: 50, seed: 77 }], ['lamp', 15.6, { side: -1 }]],
  24: [['lamp', 3], ['vines', 6.5, { h: 34 }], ['vines', 8.4, { h: 28, seed: 6 }], ['vines', 13.4, { h: 62 }], ['vines', 15.4, { h: 50, seed: 2 }], ['rubble', 18.4, { w: 44 }]],
  25: [['lamp', 4.5], ['fallenPole', 7], ['wall', 12.4, { w: 70, h: 60, seed: 90 }], ['lamp', 15, { side: -1 }], ['glass', 17.6]],
  26: [['car', 8.2, { seed: 7 }], ['tube', 9], ['car', 11, { seed: 8 }], ['car', 7.6, { up: 5, seed: 9 }], ['tube', 7, { up: 5 }], ['tube', 12, { up: 5 }], ['aircon', 9, { up: 10 }], ['tank', 4, { up: 10 }], ['parkSign', 0.5], ['rubble', 16, { w: 40, h: 12 }]],
  27: [['lamp', 5, { side: 1 }], ['neon', 8.8, { text: '약국', color: 'red' }], ['wall', 13, { w: 64, h: 50, seed: 95 }], ['lamp', 17.5, { side: -1 }]],
  28: [['fence', 3], ['lamp', 7], ['rubble', 11.5, { w: 50, h: 14 }], ['fallenPole', 15.5], ['roadSign', 9.3, { lines: ['해운대', '부산역'] }]],
  29: [['fence', 4.5], ['lamp', 7.5], ['wall', 14, { w: 64, h: 44, seed: 83 }], ['lamp', 18.5, { side: -1 }]],
  30: [['rubble', 5, { w: 50, h: 12 }], ['alarm', 9]],
  31: [['lamp', 2.5, { side: 1 }], ['fence', 8], ['alarm', 12.5], ['vines', 17.5, { h: 40 }]]
};


const HUNG = ['pipe', 'fan', 'tube', 'exitSign'];

const Street = {
  scale: 2, chunk: 10, // 점 하나의 크기, 한 장에 담는 칸 수
  init(map) {
    const s = map.size, cols = map.cols;
    this.map = map;
    this.road = (map.rows.length - 3) * s; // 큰길의 높이
    this.roof = []; this.ground = [];
    for (let c = 0; c < cols; c++) {
      let r = 0; while (r < map.rows.length && !map.isSolid(c, r)) r++;
      this.roof.push(r * s); // 비가 맨 처음 닿는 높이. 땅이 없으면 맵의 바닥
      r = map.rows.length - 1;
      if (!map.isSolid(c, r)) { this.ground.push(null); continue; }
      while (r > 0 && map.isSolid(c, r - 1)) r--;
      this.ground.push(r * s);
    }
    Buildings.init(map); this.place(); this.puddle();
    this.sheets = null;
  },
  sheltered(c) { return this.ground[c] !== null && this.ground[c] !== undefined && this.roof[c] < this.ground[c]; },
  covers(x, w) { for (let c = Math.max(0, Math.floor(x / this.map.size)); c <= Math.min(this.map.cols - 1, Math.floor((x + w) / this.map.size)); c++) if (this.ground[c] === null) return false; return true; }, // 이 너비에 낭떠러지가 없다
  // 표의 소품에 실제 좌표(x, y)를 준다
  place() {
    const { map } = this, s = map.size; this.props = [];
    for (const [section, list] of Object.entries(STREET)) for (const [kind, at, opt = {}] of list) {
      const c = (section - 1) * 20 + Math.floor(at), x = pixelSnap(((section - 1) * 20 + at) * s), ground = opt.up ? this.road - opt.up * s : this.ground[c];
      if (c >= map.cols || ground === null || !map.isSolid(c, ground / s) || map.isSolid(c, ground / s - 1)) continue;
      const hung = HUNG.includes(kind); let r = ground / s - 1; while (r >= 0 && !map.isSolid(c, r)) r--; // r: 천장. 하늘이면 -1
      if (hung !== r >= 0 && (hung || kind === 'lamp')) continue; // 천장이 있으면 가로등을 세우지 않는다
      let y = hung ? (r + 1) * s : ground;
      if (kind === 'fan') y += 34;
      this.props.push({ kind, x, y, floor: ground, seed: c + 1, ...opt });
    }
    // 바람에 흔들리는 풀. 땅의 끝과 소품 둘레에 모여 난다
    const r = Props.random(77); this.grass = [];
    for (let c = 0; c < map.cols; c++) {
      const y = this.ground[c]; if (y === null || this.sheltered(c) || r() > 0.34) continue;
      const x = (c + 0.15 + r() * 0.7) * s;
      this.grass.push({ x: pixelSnap(x), y, phase: r() * 6, blades: Array.from({ length: 3 + Math.floor(r() * 4) }, () => ({ dx: Math.round((r() - 0.5) * 9) * 2, h: 3 + Math.floor(r() * 6), light: r() < 0.3 })) });
    }
  },
  // 물웅덩이 { x, w }: 비를 맞는 큰길에만 고인다
  puddle() {
    const { map } = this, s = map.size, r = Props.random(12), wet = c => this.ground[c] === this.road && !this.sheltered(c); this.puddles = [];
    for (let c = 2; c < map.cols - 3;) {
      const w = 2 + Math.floor(r() * 3); let ok = true;
      for (let i = -1; i <= w; i++) ok = ok && wet(c + i);
      if (ok && r() < 0.72) { this.puddles.push({ x: pixelSnap((c + 0.2 + r() * 0.3) * s), w: pixelSnap((w - 0.6) * s) }); c += w + 1 + Math.floor(r() * 3); } else c++;
    }
  },
  inPuddle(x, y) { return Math.abs(y - this.road) < 3 && this.puddles.some(p => x > p.x + 6 && x < p.x + p.w - 6); },

  // ---- 미리 그리기 ----
  paint(makeLayer) {
    const { map, scale, chunk } = this, w = chunk * map.size / scale, h = map.height / scale; this.sheets = [];
    for (let i = 0; i * chunk < map.cols; i++) this.sheets.push(makeLayer(w, h, ctx => this.paintChunk(ctx, i)));
    this.mask = makeLayer(Math.ceil(map.width / scale), 24, ctx => this.paintMask(ctx)); // 바닥이 비치는 정도. 한 장이라 34구역(16384점)이 한계다
  },
  paintChunk(ctx, index) {
    const { map, chunk } = this, t = map.size / this.scale, c0 = index * chunk, ox = c0 * t;
    const put = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x) - ox, Math.round(y), w, h); };
    for (let c = c0 - 1; c <= c0 + chunk; c++) { this.paintPit(put, c, t); Buildings.paintInside(put, c, t); }
    const low = ['vines', 'crack'], inside = p => Math.abs(p.x / this.scale - ox - chunk * t / 2) < chunk * t / 2 + 130;
    const props = this.props.filter(inside), draw = p => Props[p.kind](put, p.x / this.scale, p.y / this.scale, p);
    props.filter(p => !low.includes(p.kind)).forEach(draw);
    for (let r = 0; r < map.rows.length; r++) for (let c = c0; c < Math.min(map.cols, c0 + chunk); c++) {
      if (map.isSolid(c, r)) this.paintBlock(put, c, r, t); else if (map.isPlatform(c, r)) this.paintPlatform(put, c, r, t); else if (map.isStair(c, r)) Buildings.paintStair(put, c, r, t, map.at(c, r) === '/' ? 1 : -1);
    }
    for (let c = Math.max(0, c0 - 1); c <= Math.min(map.cols - 1, c0 + chunk); c++) for (let r = 1, cover = map.isSolid(c, 0); r < map.rows.length; r++) { const solid = map.isSolid(c, r); if (solid && !map.isSolid(c, r - 1)) this.paintSurface(put, c, t, r * map.size, cover); cover ||= solid; }
    for (const p of this.puddles) this.paintPuddle(put, p);
    for (let c = c0 - 1; c <= c0 + chunk; c++) if (c > 0 && (c * 37) % 11 === 0 && this.ground[c] !== null) Props.crack(put, c * t + 9, this.ground[c] / this.scale, { h: 14 + c % 9, seed: c });
    props.filter(p => low.includes(p.kind)).forEach(draw);
    Lights.bake(ctx, ox, chunk * t, map.height / this.scale);
  },
  // 땅속의 색. 아래로 갈수록 어두워져서 눈이 위쪽의 싸움에 머문다. d: 드러난 윗면에서부터의 점 수
  tone(d) { return d < 12 ? '#1f2c39' : d < 24 ? '#1a2531' : d < 42 ? '#151f2a' : d < 64 ? '#111922' : '#0d141c'; },
  // 콘크리트 덩어리. 벽돌처럼 반복되는 줄 대신 층층이 어두워지는 흙과 깨진 콘크리트 조각
  paintBlock(put, c, r, t) {
    if (Buildings.has(c, r)) { Buildings.paintWall(put, c, r, t); return; }
    const { map } = this, x = c * t, y = r * t, rnd = Props.random(c * 31 + r * 7 + 5), open = (dc, dr) => c + dc >= 0 && c + dc < map.cols && r + dr < map.rows.length && !map.isSolid(c + dc, r + dr);
    let deep = 0; while (deep < 20 && !open(0, -deep - 1) && r - deep > 0) deep++;
    const up = Math.max(0, this.road / map.size - r + deep), depth = i => { const d = deep * t + i, wall = up * t; return d < wall ? d * 0.35 : wall * 0.35 + d - wall; }; // 길 위로 솟은 벽은 천천히, 땅속은 빨리 어두워진다
    for (let k = 0; k < t; k += 6) { // 여섯 점 너비마다 경계를 조금씩 어긋나게
      const jit = Math.floor(rnd() * 6); let from = 0; const at = i => this.tone(depth(i) + jit);
      for (let i = 1; i <= t; i++) if (i === t || at(i) !== at(from)) { put(x + k, y + from, 6, i - from, at(from)); from = i; }
    }
    const light = this.tone(depth(0) - 9), dark = this.tone(depth(0) + 24);
    if (deep < up) { // 벽면: 큰 이음매와 빗물이 흐른 자국
      if (deep % 2) put(x, y, t, 1, dark); if (c % 3 === 1) put(x, y, 1, t, dark);
      for (let k = 0; k < 2; k++) put(x + Math.floor(rnd() * 22), y, 1 + k, 10 + Math.floor(rnd() * 14), dark);
    }
    if (rnd() < 0.55) { const a = Math.floor(rnd() * 15), b = 11 + Math.floor(rnd() * 7), w = 4 + Math.floor(rnd() * 5); put(x + a, y + b, w, 3, light); put(x + a + 1, y + b - 1, w - 2, 1, light); put(x + a, y + b + 3, w, 1, dark); } // 묻힌 조각
    if (rnd() < 0.3) Props.line(put, x + 2, y + 20, x + 12 + rnd() * 8, y + 15 + rnd() * 5, dark);
    if (open(1, 0)) { put(x + t - 1, y, 1, t, '#587485'); put(x + t - 3, y, 2, t, '#304354'); }   // 달을 보는 오른쪽 면
    if (open(-1, 0)) { put(x, y, 1, t, '#2c3e4d'); put(x + 1, y, 2, t, '#121b26'); }                              // 그늘진 왼쪽 면
    if (open(0, 1) && r < map.rows.length - 1) { put(x, y + t - 3, t, 3, '#0c131c'); for (let k = 0; k < 2; k++) put(x + Math.floor(rnd() * 23), y + t, 1, 1 + Math.floor(rnd() * 4), '#1b2835'); } // 천장 밑면의 물때
  },
  // 드러난 윗면: 큰길은 젖은 아스팔트, 솟은 곳은 깨진 콘크리트 판. 윗줄의 밝기가 발 디딜 곳을 알려 준다
  //   g: 윗면의 높이, dry: 위가 가려져 비를 맞지 않는 바닥
  paintSurface(put, c, t, g, dry) {
    const x = c * t, y = g / this.scale, rnd = Props.random(c * 17 + 3 + (g === this.ground[c] ? 0 : g)), road = g === this.road;
    put(x, y, t, 1, dry ? '#3c5161' : '#6b8999'); put(x, y + 1, t, 2, dry ? '#283745' : '#374c5c');
    if (!dry) for (let k = 0; k < 2; k++) put(x + Math.floor(rnd() * 18), y, 3 + Math.floor(rnd() * 4), 1, rnd() < 0.6 ? '#567384' : '#84a1af');
    if (road) {
      put(x, y + 3, t, 6, dry ? '#22303d' : '#293a49'); put(x, y + 9, t, 1, '#1f2d39'); put(x, y + 10, t, 2, '#131c26');                // 길바닥과 깨진 끝
      for (let k = 0; k < 3; k++) put(x + Math.floor(rnd() * 16), y + 3 + Math.floor(rnd() * 6), 3 + Math.floor(rnd() * 6), 1, rnd() < 0.5 ? '#233240' : '#304454'); // 물기
      if (!dry && c % 5 < 2) { const a = c % 5 ? 0 : 6; put(x + a, y + 5, c % 5 ? 15 : t - 6, 2, '#40535f'); for (let k = 0; k < 3; k++) put(x + a + Math.floor(rnd() * 14), y + 5 + k % 2, 2, 1, '#293a49'); } // 지워진 차선
      for (let k = 0; k < 2; k++) put(x + Math.floor(rnd() * 19), y + 9, 2 + Math.floor(rnd() * 4), 1 + Math.floor(rnd() * 2), '#131c26');
    } else {
      put(x, y + 3, t, 4, '#293a48'); put(x, y + 7, t, 1, '#131c26'); if (c % 3 === 0) put(x + 3, y + 1, 1, 7, '#17222d');               // 두꺼운 판과 이음매
      for (let k = 0; k < 3; k++) { const a = Math.floor(rnd() * 22), n = 4 + Math.floor(rnd() * 15); put(x + a, y + 8, 1 + k % 2, n, '#17212c'); if (k === 1) put(x + a + 2, y + 8, 1, n >> 1, '#26353f'); } // 물이 흐른 자국
      if (rnd() < 0.3) { const a = 4 + Math.floor(rnd() * 12); put(x + a, y + 2, 5, 5, '#1a2631'); put(x + a + 1, y + 3, 1, 4, NIGHT.rust); put(x + a + 3, y + 3, 1, 4, NIGHT.rust); }                         // 벗겨진 자리의 녹슨 철근
    }
  },
  paintPlatform(put, c, r, t) { // 녹슨 철판. 윗면은 지형과 같은 밝기
    const x = c * t, y = r * t;
    put(x, y, t, 5, '#2f333e'); put(x, y, t, 1, '#7d99a7'); put(x, y + 1, t, 1, '#454f5b'); put(x, y + 5, t, 2, NIGHT.ink);
    put(x + 11, y + 7, 2, 4, NIGHT.ink); put(x + 4, y + 3, 1, 1, NIGHT.stone); put(x + 19, y + 3, 1, 1, NIGHT.stone); put(x + 7 + c % 4, y + 2, 5, 3, NIGHT.rust); put(x + 9 + c % 4, y + 7, 1, 2 + c % 4, NIGHT.rust); // 녹물
  },
  paintPit(put, c, t) { // 낭떠러지 안: 아래로 갈수록 캄캄하다
    if (c < 0 || c >= this.map.cols || this.ground[c] !== null) return;
    const y = this.road / this.scale, tones = ['#0c131d', '#090f17', '#070b12', '#05080d', '#030508'];
    tones.forEach((color, i) => put(c * t, y + 5 + i * 15, t, 80, color));
    for (let k = 0; k < 24; k += 2) put(c * t + k, y + 3 + (k * 7 + c) % 4, 2, 5, tones[0]);
  },
  paintPuddle(put, { x, w }) {
    const y = this.road / this.scale, x0 = x / this.scale, n = w / this.scale;
    for (let i = 0; i < 9; i++) { const inset = Math.round((i / 8) ** 2.4 * n * 0.34) + (i ? 0 : 3); put(x0 + inset, y + i, n - inset * 2, 1, i < 1 ? '#5b7888' : i < 3 ? '#2b4050' : i < 6 ? '#233645' : '#1e2f3c'); }
    for (let k = 0; k < 3; k++) put(x0 + n * (0.3 + 0.2 * k) + (x0 * (k + 1)) % 5, y + 1 + k, Math.round(n * (0.14 - k * 0.03)), 1, '#4b6676'); // 달빛 몇 줄
  },
  paintMask(ctx) {
    const { map } = this, t = map.size / this.scale;
    for (let c = 0; c < map.cols; c++) if (this.ground[c] === this.road && !map.isSolid(c, this.road / map.size - 1))
      for (let j = 1; j < 24; j++) { ctx.fillStyle = `rgba(0,0,0,${(this.sheltered(c) ? 0.07 : 0.17) * (1 - j / 24)})`; ctx.fillRect(c * t, j, t, 1); }
    for (const { x, w } of this.puddles) for (let i = 1; i < 20; i++) { const inset = Math.round((i / 19) ** 2.4 * w * 0.17); ctx.fillStyle = `rgba(0,0,0,${0.52 * (1 - i / 22)})`; ctx.fillRect(x / 2 + inset, i, w / 2 - inset * 2, 1); }
  },

  // ---- 매 프레임 ----
  draw(ctx, camX, camY, viewW, viewH) {
    if (!this.sheets) return;
    const { scale } = this, w = this.chunk * this.map.size, y0 = Math.max(0, Math.floor(camY / scale)), rows = Math.min(this.map.height / scale - y0, viewH / scale + 1);
    for (let i = Math.max(0, Math.floor(camX / w)); i < this.sheets.length && i * w < camX + viewW; i++) { const img = this.sheets[i]; ctx.drawImage(img, 0, y0, img.width, rows, i * w, y0 * scale, img.width * scale, rows * scale); }
  },
  drawMoving(ctx, camX, viewW, time, calm) {
    const seen = (x, r) => x > camX - r && x < camX + viewW + r, sway = calm ? 0 : 1;
    for (const light of [false, true]) { // 풀
      ctx.fillStyle = light ? NIGHT.leafLight : NIGHT.leaf; ctx.beginPath();
      for (const g of this.grass) if (seen(g.x, 20)) for (const b of g.blades) { if (b.light !== light) continue;
        const wind = sway * (Math.sin(time * 1.7 + g.x * 0.011) + 0.5 * Math.sin(time * 4.1 + g.phase + b.dx)) * 1.3 + 0.8;
        for (let i = 0; i < b.h; i++) ctx.rect(g.x + b.dx + Math.round(wind * (i / b.h) ** 2 * 2) * 2, g.y - 2 - i * 2, 2, 2); }
      ctx.fill();
    }
    const poles = this.props.filter(p => p.kind === 'lamp'); // 가로등 사이의 전선
    ctx.fillStyle = NIGHT.ink; ctx.beginPath();
    poles.forEach((a, i) => { const b = poles[i + 1]; if (!b || b.x - a.x > 900 || b.x < camX || a.x > camX + viewW) return;
      for (const k of [0, 1]) for (let x = Math.max(a.x, pixelSnap(camX)); x < Math.min(b.x, camX + viewW); x += 2) { const u = (x - a.x) / (b.x - a.x), low = 4 * u * (1 - u);
        ctx.rect(x, pixelSnap(lerp(a.y, b.y, u) - 196 + k * 10 + low * (26 + k * 18 + sway * 5 * Math.sin(time * 1.3 + i + k))), 2, 2); } });
    ctx.fill();
    for (const p of this.props) if (p.kind === 'fan' && seen(p.x, 40)) { // 환풍기 날개
      const a = time * 2.2 * sway; ctx.fillStyle = NIGHT.stone; ctx.beginPath();
      for (let k = 0; k < 4; k++) for (let r = 2; r < 10; r++) for (const o of [0, 0.22]) ctx.rect(pixelSnap(p.x + Math.cos(a + k * 1.571 + o) * r * 2), pixelSnap(p.y + Math.sin(a + k * 1.571 + o) * r * 2), 2, 2);
      ctx.fill();
    }
  }
};
