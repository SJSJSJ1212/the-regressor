// 비 오는 거리의 소품. 점 하나는 게임 좌표로 PIXEL(2)칸이고, 그림 파일 없이 코드로만 찍는다.
// 움직이지 않는 것은 street.js가 시작할 때 한 번 그려 두고, 흔들리거나 깜빡이는 것만 매 프레임 그린다
const NIGHT = { ink: '#0a1018', dark: '#121b27', deep: '#192531', mid: '#22313e', stone: '#2e404f', pale: '#425a69', wet: '#6b8999', rust: '#40303a', rustLight: '#573c41', leaf: '#1f3b3a', leafLight: '#305349',
  amber: '#f2c27e', amberDeep: '#b98348', red: '#a8474a', cyan: '#549aa2', glass: '#6f8d9b' };

// 네온 간판과 도로 표지판의 글자. Galmuri11의 모양을 그대로 옮겼다
const NEON_TEXT = {
  여: ['..###....#', '.#...#...#', '#.....#..#', '#.....####', '#.....#..#', '#.....#..#', '#.....####', '#.....#..#', '.#...#...#', '..###....#', '.........#'],
  관: ['.######..#.', '......#..#.', '......#..#.', '...#..#..##', '...#.....#.', '########.#.', '.........#.', '.#.......#.', '.#.........', '.#.........', '.#########.'],
  약: ['..###....#.', '.#...#...##', '#.....#..#.', '#.....#..##', '.#...#...#.', '..###....#.', '...........', '.#########.', '.........#.', '.........#.', '.........#.'],
  국: ['.#########.', '.........#.', '.........#.', '.........#.', '###########', '.....#.....', '.....#.....', '.#########.', '.........#.', '.........#.', '.........#.'],
  다: ['#######..#.', '#........#.', '#........#.', '#........#.', '#........#.', '#........##', '#........#.', '#........#.', '#........#.', '#######..#.', '.........#.'],
  방: ['#....#...#.', '#....#...#.', '######...##', '#....#...#.', '#....#...#.', '######...#.', '...........', '..#######..', '.#.......#.', '.#.......#.', '..#######..'],
  부: ['.#.......#.', '.#########.', '.#.......#.', '.#.......#.', '.#########.', '...........', '###########', '.....#.....', '.....#.....', '.....#.....', '.....#.....'],
  산: ['...#.....#.', '...#.....#.', '...#.....#.', '..#.#....##', '.#...#...#.', '#.....#..#.', '.........#.', '.#.......#.', '.#.........', '.#.........', '.#########.'],
  역: ['..###....#.', '.#...#.###.', '#.....#..#.', '#.....####.', '.#...#...#.', '..###....#.', '...........', '.#########.', '.........#.', '.........#.', '.........#.'],
  해: ['..###..#.#.', '.......#.#.', '########.#.', '.......#.#.', '..###..#.#.', '.#...#.###.', '.#...#.#.#.', '.#...#.#.#.', '.#...#.#.#.', '..###..#.#.', '.......#.#.'],
  운: ['..#######..', '.#.......#.', '.#.......#.', '..#######..', '...........', '###########', '.....#.....', '.#...#.....', '.#.........', '.#.........', '.#########.'],
  대: ['######.#.#.', '#......#.#.', '#......#.#.', '#......#.#.', '#......#.#.', '#......###.', '#......#.#.', '#......#.#.', '#......#.#.', '######.#.#.', '.......#.#.'],
  서: ['...#.....#.', '...#.....#.', '...#.....#.', '...#.....#.', '...#...###.', '..#.#....#.', '..#.#....#.', '.#...#...#.', '.#...#...#.', '#.....#..#.', '.........#.'],
  면: ['######...#.', '#....#...#.', '#....#.###.', '#....#...#.', '#....#.###.', '######...#.', '.........#.', '.#.......#.', '.#.........', '.#.........', '.#########.'],
  광: ['.######..#.', '......#..#.', '......#..#.', '...#..#..##', '...#.....#.', '########.#.', '.........#.', '..######...', '.#......#..', '.#......#..', '..######...'],
  안: ['..###....#.', '.#...#...#.', '#.....#..#.', '#.....#..##', '.#...#...#.', '..###....#.', '.........#.', '.#.........', '.#.........', '.#.........', '.#########.'],
  리: ['#######..#.', '......#..#.', '......#..#.', '......#..#.', '#######..#.', '#........#.', '#........#.', '#........#.', '#........#.', '#######..#.', '.........#.']
};

// 모든 함수는 (x, y)를 바닥에 닿는 가운데 점으로 받고, 점 단위로 그린다. put(x, y, w, h, 색)
const Props = {
  random(seed) { seed = Math.abs(Math.floor(seed * 7919)) % 2147483646 + 1; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; },
  line(put, x1, y1, x2, y2, color, w = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)))); for (let i = 0; i <= n; i++) put(Math.round(x1 + (x2 - x1) * i / n), Math.round(y1 + (y2 - y1) * i / n), w, 1, color); },

  // 가로등. side: 등이 매달린 쪽. 등의 위치는 Lights가 같은 숫자로 계산한다
  lamp(put, x, y, { side = 1, off } = {}) {
    put(x - 3, y - 5, 7, 5, NIGHT.dark); put(x - 3, y - 5, 7, 1, NIGHT.stone);
    put(x - 1, y - 100, 3, 96, NIGHT.dark); put(x + 1, y - 99, 1, 94, NIGHT.stone);
    put(x - 2, y - 62, 5, 2, NIGHT.ink);
    for (let i = 0; i < 20; i++) put(x + side * i, y - 101 - Math.round(3 * Math.sin(i / 19 * Math.PI / 1.4)), 1, 2, i % 7 ? NIGHT.mid : NIGHT.stone);
    const hx = x + side * 21 - 5; put(hx, y - 103, 11, 2, NIGHT.stone); put(hx - 1, y - 101, 13, 2, NIGHT.dark);
    put(hx + 1, y - 99, 9, 1, off ? NIGHT.stone : '#ffe2b0'); if (!off) put(hx + 2, y - 98, 7, 1, NIGHT.amber);
  },
  // 부서진 벽: 창이 뚫린 콘크리트와 드러난 벽돌
  wall(put, x, y, { w = 52, h = 62, seed = 3 } = {}) {
    const r = this.random(seed), left = x - (w >> 1); let top = h;
    for (let i = 0; i < w; i++) {
      if (i % 3 === 0) top = clamp(top + Math.round((r() - 0.5) * 7) - (i > w * 0.6 ? 3 : 0), 12, h);
      put(left + i, y - top, 1, top, NIGHT.deep); put(left + i, y - top, 1, 1, NIGHT.pale); put(left + i, y - top + 1, 1, 1, NIGHT.stone); if (i > w - 4) put(left + i, y - top, 1, top, i === w - 1 ? NIGHT.pale : NIGHT.mid);
    }
    for (let k = 0; k < 9; k++) { const bx = left + 3 + Math.floor(r() * (w - 12)), by = y - 4 - Math.floor(r() * 22); put(bx, by, 7, 3, NIGHT.mid); put(bx, by + 3, 7, 1, NIGHT.ink); }
    for (let wx = left + 7; wx < left + w * 0.55; wx += 17) { // 창
      put(wx - 1, y - 44, 11, 15, NIGHT.stone); put(wx, y - 43, 9, 13, NIGHT.ink);
      put(wx + 4, y - 43, 1, 13, NIGHT.mid); this.line(put, wx + 1, y - 40, wx + 3, y - 33, NIGHT.mid); put(wx, y - 30, 9, 1, NIGHT.pale);
    }
    for (let k = 0; k < 3; k++) { const a = left + Math.floor(r() * w * 0.6); this.line(put, a, y - h + 4, a + Math.round(r() * 6 - 3), y - h - 7, NIGHT.rust); }
  },
  // 네온 간판이 달린 기둥. 불빛은 Lights가 얹는다
  neon(put, x, y, { text = '여관', color = 'cyan' } = {}) {
    const tall = text.length * 14 + 5, top = y - 78 - tall + 26;
    put(x - 1, top - 4, 3, y - top + 4, NIGHT.dark); put(x + 1, top - 4, 1, y - top + 4, NIGHT.mid);
    put(x + 3, top, 17, tall, NIGHT.ink); put(x + 3, top, 17, 1, NIGHT.stone); put(x + 19, top, 1, tall, NIGHT.mid);
    put(x + 2, top + 5, 2, 2, NIGHT.pale); put(x + 2, top + tall - 7, 2, 2, NIGHT.pale);
    [...text].forEach((ch, i) => NEON_TEXT[ch].forEach((row, r) => [...row].forEach((c, k) => { if (c === '#') put(x + 6 + k, top + 3 + i * 14 + r, 1, 1, NIGHT[color]); })));
  },
  fence(put, x, y, { w = 84, seed = 5 } = {}) { // 철조망
    const left = x - (w >> 1), torn = left + 20 + Math.floor(this.random(seed)() * (w - 50));
    for (let i = 0; i < w; i++) for (let j = 0; j < 38; j++) {
      if (((i + j) % 7 && (i - j + 700) % 7) || ((left + i - torn - 8) / 10) ** 2 + ((j - 10) / 14) ** 2 < 1) continue;
      put(left + i, y - j, 1, 1, NIGHT.mid);
    }
    for (let i = 0; i <= w; i += 28) { put(left + i, y - 46, 2, 46, NIGHT.dark); put(left + i + 1, y - 46, 1, 46, NIGHT.stone); this.line(put, left + i, y - 46, left + i - 6, y - 52, NIGHT.mid); }
    for (const up of [43, 48, 52]) for (let i = 0; i < w; i++) { const dy = Math.round(Math.sin(i / 9 + up) * 1.2); put(left + i - (up - 43) / 2, y - up + dy, 1, 1, NIGHT.stone); if (i % 9 === 0) put(left + i - (up - 43) / 2, y - up + dy - 1, 1, 2, NIGHT.stone); }
  },
  fallenPole(put, x, y) { // 쓰러진 전봇대
    this.line(put, x - 62, y - 3, x + 44, y - 27, NIGHT.ink, 1); for (let k = 0; k < 5; k++) this.line(put, x - 62, y - 7 + k, x + 44, y - 31 + k, k ? k > 2 ? NIGHT.dark : NIGHT.mid : NIGHT.pale);
    this.line(put, x + 26, y - 42, x + 33, y - 12, NIGHT.stone, 2); this.line(put, x + 36, y - 40, x + 42, y - 17, NIGHT.mid, 2);
    for (const [a, b] of [[25, 41], [31, 15], [35, 39]]) put(x + a, y - b, 3, 3, NIGHT.pale);
    for (let i = 0; i < 26; i++) put(x + 34 + i, y - 12 + Math.round(11 * (i / 26) ** 0.5), 1, 1, NIGHT.ink);                     // 늘어진 전선
    this.rubble(put, x + 32, y, { w: 30, h: 13, seed: 8 }); this.rubble(put, x - 60, y, { w: 20, h: 7, seed: 9 });
  },
  // 부산의 도로 표지판. 첫 화면에서 여기가 어디인지 말해 준다. 사람 키보다 높이 달려 있다
  roadSign(put, x, y, { lines = ['부산역', '해운대'] } = {}) {
    const w = 60, h = lines.length * 15 + 5, top = y - 112;
    put(x - 3, y - 4, 7, 4, NIGHT.dark); put(x - 1, top - 3, 3, y - top, NIGHT.dark); put(x + 1, top - 3, 1, y - top, NIGHT.stone);
    put(x + 2, top + 5, 7, 2, NIGHT.mid); put(x + 2, top + h - 7, 7, 2, NIGHT.mid);
    put(x + 6, top, w, h, '#1b3538'); put(x + 6, top, w, 1, NIGHT.pale); put(x + 5 + w, top, 1, h, NIGHT.pale); put(x + 6, top + h - 1, w, 1, NIGHT.ink);
    lines.forEach((text, i) => { const ty = top + 3 + i * 15;
      [...text].forEach((ch, n) => NEON_TEXT[ch].forEach((row, r) => [...row].forEach((c, k) => { if (c === '#') put(x + 9 + n * 12 + k, ty + r, 1, 1, '#7c979b'); })));
      const ax = x + 50, up = i % 2; put(ax, ty + 5, 9, 1, '#7c979b'); for (let k = 0; k < 4; k++) { put(up ? ax + k : ax + 8 - k, ty + 5 - k, 1, 1, '#7c979b'); put(up ? ax + k : ax + 8 - k, ty + 5 + k, 1, 1, '#7c979b'); } });
    for (const [a, n] of [[14, 9], [38, 6], [57, 12]]) put(x + 6 + a, top + h - n, 1, n, '#162b2e');                                       // 물이 흐른 자국
    put(x + 6, top + h - 5, 4, 4, NIGHT.rust); put(x + 6, top + 1, 3, 2, NIGHT.rust);
  },
  girder(put, x, y, { side = 1 } = {}) { // 콘크리트에서 뽑혀 나온 녹슨 철골
    for (let k = 0; k < 58; k++) { const a = Math.round(x + side * k * 0.42); put(a - 3, y - k, 7, 1, NIGHT.dark); put(a - 1, y - k, 3, 1, NIGHT.rust); put(a + 3, y - k, 1, 1, NIGHT.rustLight); if (k % 14 === 9) put(a, y - k, 1, 1, NIGHT.ink); }
    this.line(put, x - 16, y - 2, x + side * 13, y - 31, NIGHT.rust, 2); this.rubble(put, x + 2, y, { w: 34, h: 9, seed: 21 });
  },
  rubble(put, x, y, { w = 40, h = 12, seed = 1 } = {}) {
    const r = this.random(seed);
    for (let i = 0; i < w; i++) { const t = Math.max(1, Math.round(h * Math.sin(Math.PI * (i + 0.5) / w) * (0.72 + 0.28 * Math.sin(i * 1.3 + seed)))); put(x - (w >> 1) + i, y - t, 1, t, NIGHT.dark); put(x - (w >> 1) + i, y - t, 1, 1, NIGHT.stone); }
    for (let k = 0; k < w / 7; k++) { const bx = x - w * 0.35 + r() * w * 0.65, by = y - 2 - r() * h * 0.5; put(Math.round(bx), Math.round(by), 5, 3, NIGHT.mid); put(Math.round(bx), Math.round(by), 5, 1, NIGHT.stone); }
    for (let k = 0; k < 2; k++) { const a = x + Math.round((r() - 0.5) * w * 0.5); this.line(put, a, y - h * 0.7, a + Math.round(r() * 8 - 4), y - h - 6, NIGHT.rust); }
  },
  barrel(put, x, y) { // 찌그러진 드럼통
    put(x - 7, y - 19, 14, 19, NIGHT.rust); put(x - 7, y - 19, 4, 19, NIGHT.dark); put(x + 4, y - 18, 2, 17, NIGHT.rustLight);
    for (const k of [20, 13, 6]) { put(x - 7, y - k, 15, 1, NIGHT.ink); put(x - 6, y - k - 1, 13, 1, NIGHT.stone); }
    put(x - 2, y - 11, 4, 3, NIGHT.dark);
  },
  glass(put, x, y, { seed = 1 } = {}) { // 깨진 유리
    const r = this.random(seed); for (let k = 0; k < 9; k++) { const a = x + Math.round((r() - 0.5) * 30), h = 1 + Math.floor(r() * 4); put(a, y - h, 1, h, k % 4 ? NIGHT.mid : NIGHT.pale); put(a + 1, y - 1, 2, 1, NIGHT.stone); }
  },
  vines(put, x, y, { h = 34, seed = 1 } = {}) { // 벽을 타고 늘어진 덩굴. y는 매달린 윗면
    const r = this.random(seed);
    for (let k = -2; k <= 2; k++) { let vx = x + k * 4; const len = h * (0.5 + r() * 0.5);
      for (let i = 0; i < len; i++) { if (r() < 0.25) vx += r() < 0.5 ? -1 : 1; put(vx, y + i, 1, 1, NIGHT.leaf); if (r() < 0.42) put(vx + (r() < 0.5 ? -2 : 1), y + i, 2, 1, r() < 0.3 ? NIGHT.leafLight : NIGHT.leaf); } }
  },
  crack(put, x, y, { h = 20, seed = 1 } = {}) { // 금 간 바닥. y는 윗면
    const r = this.random(seed); let cx = x;
    for (let i = 0; i < h; i++) { cx += Math.round((r() - 0.5) * 2.6); put(cx, y + i, i < h * 0.5 ? 2 : 1, 1, NIGHT.ink); if (i && i % 7 === 0) this.line(put, cx, y + i, cx + (r() < 0.5 ? -6 : 6), y + i + 4, NIGHT.ink); }
    put(x - 1, y, 4, 2, NIGHT.ink);
  },
  pipe(put, x, y, { w = 96 } = {}) { // 천장 밑의 배관. y는 천장
    for (const [dy, t] of [[4, 4], [11, 3]]) { put(x - (w >> 1), y + dy, w, t, NIGHT.dark); put(x - (w >> 1), y + dy, w, 1, NIGHT.pale); put(x - (w >> 1), y + dy + 1, w, 1, NIGHT.stone);
      for (let i = 10 + dy; i < w; i += 32) { put(x - (w >> 1) + i, y + dy - 1, 4, t + 2, NIGHT.mid); put(x - (w >> 1) + i + 1, y, 1, dy, NIGHT.stone); } }
  },
  fan(put, x, y) { // 환풍기 테두리. 날개는 매 프레임 그린다. (x, y)는 가운데
    put(x - 13, y - 13, 27, 27, NIGHT.stone); put(x - 12, y - 12, 25, 25, NIGHT.dark);
    for (let j = -10; j <= 10; j++) { const w = Math.floor(Math.sqrt(110 - j * j)); put(x - w, y + j, w * 2 + 1, 1, NIGHT.ink); }
    for (const [a, b] of [[-12, -12], [11, -12], [-12, 11], [11, 11]]) put(x + a, y + b, 2, 2, NIGHT.pale);
  },
  alarm(put, x, y) { // 경고등이 달린 기둥
    put(x - 1, y - 96, 2, 96, NIGHT.dark); put(x + 1, y - 96, 1, 96, NIGHT.mid); put(x - 4, y - 99, 8, 3, NIGHT.stone);
    for (let k = 0; k < 4; k++) put(x - 1, y - 30 - k * 8, 3, 4, k % 2 ? NIGHT.stone : NIGHT.rustLight);
  },
  tube(put, x, y) { put(x - 14, y + 2, 28, 3, NIGHT.stone); put(x - 12, y + 5, 24, 1, '#b9d6d6'); } // 통로의 형광등. y는 천장
};
