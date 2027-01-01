// 건물: 어느 구역의 어느 칸이 건물 안인지와, 안쪽 벽, 계단, 엘리베이터의 그림. 지형(level.js)은 판정만 정하고 모양은 여기서 정한다
//   [방식, 첫 칸, 마지막 칸]   shop 상가, hall 복도, flat 아파트, parking 주차장(위층은 벽이 없다), bridge 육교(기둥과 난간만), link 건물 사이의 통로
const BUILDINGS = {
  4: [['shop', 3, 17]], 7: [['parking', 2, 17]], 9: [['bridge', 2, 19]], 11: [['hall', 2, 17]], 12: [['flat', 3, 19]], 13: [['flat', 0, 19]],
  14: [['flat', 0, 5], ['link', 6, 11], ['flat', 12, 19]], 16: [['shop', 2, 17]], 26: [['parking', 1, 13], ['bridge', 14, 18]]
};
const ROOM = { // 안쪽 벽의 색. 사람보다 어두워서 싸움을 가리지 않는다
  shop: { wall: '#1b2733', low: '#17222c', line: '#263643', mark: '#141e28' }, hall: { wall: '#1a2632', low: '#16212c', line: '#263643', mark: '#131d27' },
  flat: { wall: '#202833', low: '#1a212b', line: '#2e3945', mark: '#1b232d' }, parking: { wall: '#19232c', low: '#2b2a29', line: '#3a3832', mark: '#141d25' }
};

const Buildings = {
  init(map) {
    const s = map.size; this.map = map; this.road = map.rows.length - 3;
    this.kinds = Array.from({ length: map.cols }, (_, c) => BUILDINGS[Math.floor(c / 20) + 1]?.find(([, a, b]) => c % 20 >= a && c % 20 <= b)?.[0] ?? null);
    this.shafts = new Map(); // 엘리베이터 통로의 칸 → 통로 안의 몇 번째 칸인지
    for (const { col } of map.findAll('E')) for (const d of [-1, 0, 1]) this.shafts.set(col + d, d + 1);
    this.steps = new Set(); for (const mark of '/%') for (const { col } of map.findAll(mark)) this.steps.add(col);
  },
  has(c, r) { return r < this.road && !!this.kinds[c]; },
  open(c, r) { return c >= 0 && c < this.map.cols && !this.map.isSolid(c, r); },
  // 세로줄 c에서 천장과 바닥 사이의 빈 곳들 [{ top, floor }] (칸). 하늘이 보이는 곳은 빼되, 계단이 뚫고 나가는 자리는 옆 천장의 높이까지 벽이 있다
  rooms(c) {
    const { map } = this, out = [];
    for (let r = this.road; r > 0; r--) {
      if (!map.isSolid(c, r) || map.isSolid(c, r - 1)) continue;
      let top = r - 1; while (top >= 0 && !map.isSolid(c, top)) top--;
      if (top < 0) { if (!this.steps.has(c)) continue; for (let k = c; k > c - 8 && top < 0; k--) { let t = r - 2; while (t >= 0 && !map.isSolid(k, t)) t--; top = t; } if (top < 0) continue; top--; }
      out.push({ top: top + 1, floor: r });
    }
    return out;
  },
  // 안쪽 벽. put은 점 단위, t는 한 칸의 점 수
  paintInside(put, c, t) {
    const kind = this.kinds[c]; if (!kind) return;
    if (kind === 'bridge' || kind === 'link') { this.paintSpan(put, c, t, kind); return; }
    for (const { top, floor } of this.rooms(c)) {
      const x = c * t, y = top * t, h = (floor - top) * t;
      if (this.shafts.has(c) && floor === this.road) { this.paintShaft(put, x, y, h, this.shafts.get(c)); continue; }
      if (kind === 'parking' && floor < this.road) { this.paintDeck(put, c, x, y, h, t); continue; }
      const look = ROOM[kind], n = (c * 31 + floor * 17) % 29, view = (kind === 'flat' || kind === 'shop') && floor < this.road && c % 4 === 1 && !this.steps.has(c) && this.open(c + 1, floor - 1);
      const wall = (a, b, w, hh, color) => { // 창 자리는 비워서 바깥의 비 오는 도시가 보인다
        if (!view) { put(x + a, y + b, w, hh, color); return; }
        const wy = h - 66, wh = 34, x2 = a + w, y2 = b + hh;
        if (b < wy) put(x + a, y + b, w, Math.min(y2, wy) - b, color); if (y2 > wy + wh) put(x + a, y + Math.max(b, wy + wh), w, y2 - Math.max(b, wy + wh), color);
        const ya = Math.max(b, wy), yb = Math.min(y2, wy + wh); if (yb > ya) { if (a < 3) put(x + a, y + ya, Math.min(3, x2) - a, yb - ya, color); if (x2 > 21) put(x + Math.max(21, a), y + ya, x2 - Math.max(21, a), yb - ya, color); }
      };
      wall(0, 0, t, h, look.wall); wall(0, 0, t, 5, '#111a24');
      if (kind === 'flat') for (let k = 2; k < t; k += 6) wall(k, 5, 1, h - 18, look.mark);                                          // 벽지의 줄무늬
      if (kind === 'shop') { for (let k = 17; k < h - 14; k += 12) wall(0, k, t, 1, look.mark); wall(c % 2 * 12, 5, 1, h - 18, look.mark); } // 타일
      if (kind === 'parking') { wall(0, h - 30, t, 5, '#37332c'); if (c % 4 === 2) { put(x + 5, y, 14, h, '#22303b'); put(x + 18, y, 1, h, '#3c5161'); put(x + 5, y, 2, h, '#131c26'); for (let k = 0; k < 4; k++) put(x + 7, y + h - 24 + k * 5, 11, 3, k % 2 ? '#5b4c32' : '#171d24'); } } // 띠와 기둥
      if (kind === 'hall' && c % 3 === 0) put(x, y, 1, h, look.mark);
      wall(0, h - 12, t, 12, look.low); wall(0, h - 13, t, 1, look.line);
      for (let k = 0; k < 2; k++) put(x + (c * 11 + k * 9) % 22, y + 5, 1 + k, 6 + (c * (k + 3)) % 20, look.mark);                         // 물 흐른 자국
      if (n % 7 === 3 && !view) { put(x + 6, y + h - 46, 9, 12, '#121a22'); put(x + 8, y + h - 49, 5, 3, '#121a22'); put(x + 7, y + h - 41, 7, 1, '#2b3640'); put(x + 9, y + h - 37, 5, 1, '#2b3640'); } // 떨어져 나간 벽
      if (view) { const wy = y + h - 66; put(x + 2, wy - 1, 20, 1, '#111a24'); put(x + 2, wy, 1, 34, '#111a24'); put(x + 21, wy, 1, 34, '#3c5161'); put(x + 11, wy, 1, 34, '#1b2834'); put(x + 1, wy + 34, 22, 2, '#3c5161'); if (n % 2) { put(x + 3, wy, 5, 2, '#8097a3'); put(x + 3, wy + 2, 2, 5, '#4f6675'); put(x + 13, wy + 29, 8, 5, '#1b2834'); } }
    }
  },
  paintShaft(put, x, y, h, lane) { // 엘리베이터 통로: 어두운 벽과 레일
    put(x, y, 24, h, '#0d141c'); for (let k = 0; k < h; k += 12) put(x, y + k, 24, 1, '#121b25');
    if (lane === 0) { put(x + 3, y, 2, h, '#24323e'); put(x + 4, y, 1, h, '#34475a'); } if (lane === 2) { put(x + 19, y, 2, h, '#24323e'); put(x + 20, y, 1, h, '#34475a'); }
  },
  paintDeck(put, c, x, y, h, t) { // 벽이 없는 주차장 위층: 낮은 난간 너머로 도시가 보인다
    put(x, y, t, 4, '#0f1720'); put(x, y + h - 21, t, 21, '#1b2732'); put(x, y + h - 22, t, 1, '#587485'); put(x, y + h - 21, t, 2, '#2d3f4e'); put(x, y + h - 9, t, 3, '#33302a');
    if (c % 4 === 2) { put(x + 6, y, 12, h, '#1d2934'); put(x + 17, y, 1, h, '#4a606f'); put(x + 6, y, 2, h, '#111a24'); }
  },
  paintSpan(put, c, t, kind) { // 육교와 연결 통로: 기둥과 난간
    const { map } = this, x = c * t; let r = 0; while (r < this.road && !map.isSolid(c, r)) r++;
    if (r >= this.road) return; // 계단 칸의 난간은 paintStair가 그린다
    const y = r * t;
    if (kind === 'bridge' && c % 4 === 0) { put(x + 7, y + t, 10, (this.road - r - 1) * t, '#1b2732'); put(x + 7, y + t, 2, (this.road - r - 1) * t, '#111a24'); put(x + 16, y + t, 1, (this.road - r - 1) * t, '#4a606f'); put(x + 3, y + t, 18, 5, '#1b2732'); put(x + 3, y + t + 4, 18, 1, '#0f1720'); }
    if (kind === 'link') { put(x, y + t + 7, t, 2, '#1b2732'); for (let k = 0; k < t; k++) put(x + k, y + t + (c % 2 ? k : t - k) / 3.4, 1, 2, '#1b2732'); } // 밑을 받치는 철골
    put(x, y - 21, t, 2, '#3c5161'); put(x, y - 21, t, 1, '#6b8999'); put(x, y - 11, t, 1, '#2d3f4e'); for (let k = 2; k < t; k += 8) put(x + k, y - 19, 1, 19, '#2d3f4e');
  },
  // 건물의 벽과 층 바닥. 두꺼운 벽에는 불 꺼진 창이 줄지어 있다
  paintWall(put, c, r, t) {
    const x = c * t, y = r * t, n = (c * 73 + r * 151) % 23, open = (a, b) => this.open(c + a, r + b), low = this.kinds[c] === 'parking' || this.kinds[c] === 'hall';
    put(x, y, t, t, '#17222e'); put(x, y + t - 1, t, 1, '#101923');
    const edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => open(a, b)), bare = edge || low || (this.road - r) % 5 === 0; // 층과 층 사이에는 창이 없다
    if (edge) { const k = (c * 5 + r * 3) % 17; put(x + k, y + 5, 2 + k % 3, 9, '#131c27'); put(x + (k * 7) % 19, y + 13, 4, 1, '#22313d'); }
    else if (c % 7 === 3) { put(x + 10, y, 3, t, '#0f1720'); put(x + 12, y, 1, t, '#2b3d4b'); put(x + 9, y + 6, 5, 2, '#22313d'); } // 홈통
    else if (bare || c % 7 === 5) for (let k = 0; k < 3; k++) put(x + 4 + k * 7 + n % 4, y + (r * k) % 5, 1, t - 4, k % 2 ? '#131c27' : '#1c2935'); // 물 자국
    else {
      put(x + 6, y + 6, 12, 13, n === 4 ? '#6f563c' : '#0b1119'); put(x + 6, y + 5, 12, 1, '#101923'); put(x + 5, y + 19, 14, 1, '#31434f');
      if (n === 4) { put(x + 6, y + 6, 12, 4, '#96724a'); put(x + 9, y + 12, 4, 7, '#3d3029'); } // 누군가 켜 둔 등
      else if (n % 5 === 1) for (let k = 0; k < 6; k++) put(x + 6, y + 6 + k * 2, 12, 1, '#16212c'); // 내려진 블라인드
      else if (n % 3 === 0) { put(x + 7, y + 7, 4, 1, '#1d2b37'); put(x + 7, y + 8, 2, 2, '#1d2b37'); put(x + 13, y + 15, 4, 4, '#16212c'); } // 깨진 유리
      put(x + 11, y + 6, 1, 13, '#1b2834');
    }
    if (open(-1, 0)) { put(x, y, 1, t, '#2c3e4d'); put(x + 1, y, 3, t, '#111a24'); }
    if (open(1, 0)) { put(x + t - 1, y, 1, t, '#587485'); put(x + t - 4, y, 3, t, '#2a3b4a'); }
    if (open(0, 1)) { put(x, y + t - 6, t, 1, '#2a3b4a'); put(x, y + t - 5, t, 5, '#0f1720'); for (let k = 0; k < 2; k++) put(x + (n * (k + 3)) % 23, y + t, 1, 1 + (n + k) % 4, '#111a24'); } // 천장 밑면의 그늘
  },
  // 계단 한 칸: 여섯 단과 밑판, 난간. up: 1 오른쪽으로 오른다, -1 왼쪽으로 오른다
  paintStair(put, c, r, t, up) {
    const x = c * t, y = r * t, wet = !this.rooms(c).length || this.kinds[c] === 'bridge';
    for (let i = 0; i < 6; i++) {
      const a = x + (up > 0 ? i * 4 : t - 4 - i * 4), b = y + t - 4 * i - 2;
      put(a, b, 4, 13, '#1f2d39'); put(a, b + 9, 4, 4, '#121b25'); put(a, b, 4, 1, wet ? '#7f9dab' : '#587485'); put(a, b + 1, 4, 1, '#31434f'); put(up > 0 ? a : a + 3, b + 1, 1, 3, '#121b25');
      put(a, b - 26, 4, 1, '#3c5161'); put(a, b - 25, 4, 1, '#1b2732'); if (i % 3 === 1) put(a + 1, b - 25, 1, 25, '#26353f');
    }
  },

  // ---- 매 프레임 ----
  gaps: new WeakMap(), // 문이 열린 정도 0~1. 보이기만 하는 값이라 스냅샷에 넣지 않는다
  drawLift(ctx, lift, time) {
    const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(pixelSnap(x), pixelSnap(y), w, h); }, { x, w } = lift, y = pixelSnap(lift.y), top = y - 168;
    const first = lift.stops[0] - 192; // 줄이 매달린 통로의 천장
    if (top > first) for (const dx of [62, 78]) box(x + dx, first, 2, top - first, '#2a3a48');
    box(x + 6, top, w - 12, 168, '#232f3a'); box(x + 6, top, w - 12, 8, '#3c5161'); box(x + 6, top, w - 12, 2, '#6b8999');                 // 칸
    for (let k = 24; k < w - 18; k += 32) box(x + k, top + 8, 2, 154, '#1b2530');
    box(x + 8, y - 66, w - 16, 4, '#4a606f'); box(x + 8, y - 62, w - 16, 2, '#151e27'); box(x + 6, y - 8, w - 12, 8, '#1b2530'); // 손잡이
    box(x + 44, top + 10, 56, 4, '#c9d6c8'); ctx.globalAlpha = 0.07; for (let k = 0; k < 4; k++) box(x + 36 - k * 8, top + 14, 72 + k * 16, 150, '#c9d6c8'); ctx.globalAlpha = 1;
    box(x + 6, top, 4, 168, '#131b24'); box(x + w - 10, top, 4, 168, '#4a606f'); box(x + 2, y, w - 4, 2, '#6b8999'); box(x + 2, y + 2, w - 4, 14, '#1b2530');
    for (const d of lift.doors) { // 층마다 있는 문과 표시등. 문은 옆에서 본 두께로 보인다
      const goal = lift.isOpen(d) ? 1 : 0, was = this.gaps.get(this.doorKey(lift, d)) ?? { k: goal, at: time }, k = clamp(was.k + Math.sign(goal - was.k) * Math.max(0, time - was.at) * 5, 0, 1);
      this.gaps.set(this.doorKey(lift, d), { k, at: time });
      const h = pixelSnap(LIFT.door * (1 - k)), px = d.side < 0 ? x - 12 : x + w, dy = d.y - LIFT.door;
      box(px - 2, dy - 4, 16, 4, '#4a606f'); if (h > 0) { box(px, dy, 12, h, '#3a4c5a'); box(px, dy, 2, h, '#1b2530'); box(px + 10, dy, 2, h, '#6b8999'); for (let b = 24; b < h; b += 32) box(px + 2, dy + b, 8, 2, '#26343f'); }
      const sx = d.side < 0 ? x - 42 : x + w + 14, up = lift.y > d.y; // 표시등: 칸이 어느 쪽에 있는지
      box(sx, dy - 34, 28, 20, '#0d141c'); box(sx, dy - 34, 28, 2, '#31434f');
      const lit = lift.moving && Math.sin(time * 9) > 0 ? '#b98348' : goal ? '#f2c27e' : '#7a5a36';
      if (goal) box(sx + 8, dy - 26, 12, 4, lit); else for (let i = 0; i < 3; i++) box(sx + 12 - i * 2, dy - (up ? 24 - i * 2 - 4 + 2 : 28) + (up ? 0 : 4 - i * 2), 4 + i * 4, 2, lit);
    }
  },
  keys: new Map(),
  doorKey(lift, d) { const id = `${lift.x},${d.y},${d.side}`; if (!this.keys.has(id)) this.keys.set(id, {}); return this.keys.get(id); } // 회귀하면 lift가 새 복사본이 되므로 자리로 찾는다
};
