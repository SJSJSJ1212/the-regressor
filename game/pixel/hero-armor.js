// 전설의 용사의 회색 철제 갑옷과 하얀 망토. 주인공(hero.js)의 옷만 갈아입힌다. 얼굴, 머리, 비율, 자세, 검은 그대로다.
// 부위의 윤곽은 원본을 쓰고 안쪽만 쇠판으로 다시 칠한다. 그래서 모든 동작과 연타가 그대로 나온다.
// 윤곽 밖으로 솟는 어깨, 팔꿈치, 무릎의 날은 따로 얹고, 얼굴과 머리카락의 점은 덮지 않는다. 빛은 왼쪽 위에서 온다
const PLATE = { ink: '#0b0e14', deep: '#262b34', dark: '#434a56', base: '#6b7481', light: '#9aa6b4', sheen: '#7f9fc4', spec: '#d6e6f4', belt: '#2b1f24', white: '#ffffff', cloth: '#e4e9f0', shade: '#aab4c6', under: '#7b869c' };
// 날의 모양: 붙는 자리에서의 [x, y]. 오른쪽을 볼 때 등이 -x다
const PAULDRON = [[6, -4], [2, -7], [-5, -7], [-13, -13], [-9, -4], [-9, 1], [-1, 2], [6, 1]], LAME = [[5, 0], [-7, -1], [-13, 3], [-6, 4], [-2, 8], [5, 5]];
const FAR_PAULDRON = [[-5, -5], [2, -6], [9, -10], [7, -2], [6, 3], [-1, 2], [-5, 0]];
const HERO_ARMOR = {
  parts: {}, big: {}, flaps: {}, colors: null, recolored: new WeakMap(),
  wind: 0, // 망토의 시간(초). main.js가 더한다
  keep: null, stamp: 1, // 어깨 날이 덮으면 안 되는 점(얼굴과 머리)
  tone(name) { this.colors ??= Object.fromEntries(Object.entries(PLATE).map(([k, hex]) => [k, heroSheet.color(hex)])); return this.colors[name]; },
  // 둥근 쇠: side -1(왼쪽 위, 밝음) ~ 1(오른쪽 아래, 어두움)
  round(side) { return this.tone(side < -0.6 ? 'sheen' : side < -0.25 ? 'light' : side < 0.25 ? 'base' : side < 0.65 ? 'dark' : 'deep'); },
  // 얼굴과 머리를 그린 자리를 기억한다 (mirrored: 좌우로 뒤집어 그렸다)
  visage(S, dots, mirrored) {
    this.keep ??= new Int32Array(S.w * S.h);
    for (let i = 0; i < dots.length; i += 3) this.keep[(dots[i + 1] + S.oy) * S.w + (mirrored ? S.ox - 1 - dots[i] : dots[i] + S.ox)] = this.stamp;
  },

  // 끝이 뾰족한 쇠판 한 장. points를 (x, y)에 놓는다. 윗모서리에는 빛, 아랫모서리에는 그늘
  shard(S, points, x, y, flip = 1) {
    const ring = points.map(([px, py]) => [x + px * flip, y + py]), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    const x0 = Math.floor(Math.min(...xs)) - 1, y0 = Math.floor(Math.min(...ys)) - 1, w = Math.ceil(Math.max(...xs)) - x0 + 2, h = Math.ceil(Math.max(...ys)) - y0 + 2, mask = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) {
      const cy = y0 + j + 0.5, cuts = [];
      for (let n = 0, m = ring.length - 1; n < ring.length; m = n++) { const [ax, ay] = ring[m], [bx, by] = ring[n]; if (ay > cy !== by > cy) cuts.push(ax + (cy - ay) / (by - ay) * (bx - ax)); }
      cuts.sort((a, b) => a - b);
      for (let n = 0; n < cuts.length; n += 2) for (let i = Math.max(0, Math.ceil(cuts[n] - x0 - 0.5)); i < w && x0 + i + 0.5 < cuts[n + 1]; i++) mask[j * w + i] = 1;
    }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const at = j * w + i; if (!mask[at]) continue;
      const X = x0 + i + S.ox, Y = y0 + j + S.oy; if (this.keep && this.keep[Y * S.w + X] === this.stamp) continue;
      const edge = !mask[at - 1] || !mask[at + 1] || !mask[at - w] || !mask[at + w], v = j / h;
      const color = edge ? 'ink' : !mask[at - w * 2] ? (i < w * 0.45 ? 'spec' : 'sheen') : !mask[at - 2] ? 'light' : !mask[at + w * 2] || !mask[at + 2] ? 'deep' : v < 0.4 ? 'light' : v < 0.65 ? 'base' : 'dark';
      S.put(X, Y, this.tone(color));
    }
  },
  pauldron(S, x, y) { this.shard(S, LAME, x, y); this.shard(S, PAULDRON, x, y); },
  // 팔꿈치와 무릎의 날. (dx, dy) 쪽으로 뾰족하다
  guard(S, x, y, dx, dy, long, wide) { this.shard(S, [[dx * long, dy * long], [-dy * wide, dx * wide], [-dx * 3, -dy * 3], [dy * wide, -dx * wide]], x, y); },

  // 원본의 부위 한 장 → 같은 윤곽의 갑옷
  remake(name, p) {
    const torso = /^(torso|torsoBack|idleTorso)$/.test(name), grow = name === 'shoe' ? 3 : 0, w = p.w + grow, data = new Uint32Array(w * p.h);
    const has = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= p.h) return false;
      if (grow && x >= p.w - 2) { const row = y + p.y; return row >= 112 && row <= 115 && x - p.w <= row - 113; } // 쇠구두의 뾰족한 코
      return p.data[y * p.w + x] !== 0 && (!torso || this.tasset(x + p.x, y + p.y));
    };
    for (let j = 0; j < p.h; j++) {
      let first = -1, last = -1; // 이 줄에서 이어진 점들(다리 하나, 팔 하나)
      for (let i = 0; i < w; i++) {
        if (!has(i, j)) { first = -1; continue; }
        if (first < 0 || i > last) { first = i; last = i; while (has(last + 1, j)) last++; }
        const edge = !has(i - 1, j) || !has(i + 1, j) || !has(i, j - 1) || !has(i, j + 1), side = (i - first + 0.5) / (last - first + 1) * 2 - 1, x = i + p.x, y = j + p.y;
        data[j * w + i] = edge ? this.tone('ink') : torso ? this.torso(x, y, name === 'torsoBack') : this.limbTone(name, x, y, side, i - first);
      }
    }
    return { ...p, w, data };
  },
  // 허벅지 가리개의 아랫단: 두 갈래의 뾰족한 판
  tasset(x, y) { return y < 68 || y <= 74.5 - Math.abs(x - (x < 27 ? 22.5 : 32)) * 1.25; },
  // 세운 목 가리개, 솟은 가슴판, 겹친 배 판, 가죽 허리띠, 허벅지 가리개
  torso(x, y, back) {
    const T = n => this.tone(n), off = x - 27, far = Math.abs(off);
    if (y >= 59) {
      if (y === 59 || y === 63) return T('ink');
      if (y < 63) return far + Math.abs(y - 61) < 3 && !back ? T(far + Math.abs(y - 61) < 1 ? 'spec' : off + y - 61 < 0 ? 'sheen' : 'base') : T('belt');
      if (x < 19 || x > 35 || x === 27) return T(x === 18 ? 'dark' : 'deep'); // 안에 받쳐 입은 옷. 자락이 날리면 이 색이 끌린다
      const mid = x < 27 ? 22.5 : 32, across = x - mid, rim = 74.5 - Math.abs(across) * 1.25 - y;
      if (x === 19 || x === 35) return T('ink');
      if (y === 68) return T('ink');
      if (rim < 2) return T(across < 0 ? 'sheen' : 'base');
      if (y === 64 || y === 69) return T(across < 1 ? 'light' : 'base');
      return T(across < -2.5 ? 'light' : across < 0 ? 'base' : across < 3 ? 'dark' : 'deep');
    }
    const collar = 39 + Math.max(0, 5 - far) * 0.6; // 가운데가 파인 목 가리개
    if (y <= collar) return T(y === 36 || y === 37 && far > 5 ? (off < 0 ? 'spec' : 'sheen') : off < -3 ? 'light' : off < 4 ? 'dark' : 'base');
    if (y <= collar + 1.2) return T('ink');
    if (back) return T(far === 0 ? 'ink' : off === -1 || y === 46 || y === 53 ? 'light' : y === 45 || y === 52 ? 'ink' : off < -6 ? 'light' : off < 2 ? 'base' : off < 7 ? 'dark' : 'deep');
    const chest = 55 - Math.floor(far / 2.5); // 아래가 뾰족한 가슴판
    if (y <= chest) {
      if (y === chest) return T(off < 0 ? 'sheen' : 'base');
      if (off === 0) return T(y < 51 ? 'spec' : 'light'); if (off === 1) return T('ink');
      if (off < 0) { if (y === 48 - (far >> 1)) return T('base'); if (y === 49 - (far >> 1)) return T('spec'); return T(off > -2 || off < -9 ? 'base' : 'light'); }
      if (y === 48 - (far >> 1)) return T('deep'); if (y === 49 - (far >> 1)) return T('light'); return T(off < 6 ? 'base' : 'dark');
    }
    if (y === chest + 1 || y === 61 - Math.floor(far / 2.5) - 3) return T('ink');
    if (y === chest + 2 || y === 61 - Math.floor(far / 2.5) - 2) return T(off < -1 ? 'light' : off < 2 ? 'sheen' : 'base');
    return T(off < -7 ? 'base' : off < 0 ? 'base' : off < 6 ? 'dark' : 'deep');
  },
  limbTone(name, x, y, side, from) {
    const T = n => this.tone(n), metal = () => this.round(side);
    if (name === 'hand' || name === 'fhand') { const k = y - (name === 'hand' ? 60 : 61); return k === 2 ? T('ink') : k < 2 ? T(side < 0 ? 'light' : 'base') : k === 3 ? T(side < 0.2 ? 'sheen' : 'base') : k % 3 === 0 ? T('ink') : metal(); } // 손목 보호대와 마디가 있는 장갑
    if (name === 'shoe') { const band = x + Math.floor((y - 106) / 2); if (y >= 115) return T('deep'); return band === 34 || band === 39 ? T('ink') : band === 35 || band === 40 ? T('light') : y < 109 ? T('base') : y < 112 ? T(band < 34 ? 'base' : 'sheen') : T('dark'); }
    if (name === 'idleLegs') {
      if (y < 76) return T('deep');
      if (y === 88 || y === 100 || y === 108) return T('ink');
      if (y === 89 || y === 101) return T(side < 0 ? 'sheen' : 'base');
      if (y === 109) return T(side < 0.2 ? 'light' : 'base');
      if (y >= 115) return T('deep');
      if (y > 109) return y === 112 ? T('ink') : y === 113 ? T('light') : T(y < 112 ? 'base' : 'dark');
      return from === 2 && y > 89 ? T('light') : metal(); // 정강이의 날 선 모서리
    }
    if (name === 'idleArm' || name === 'idleFar') {
      if (y === 52 || y === 59) return T('ink'); if (y === 53 || y === 60) return T(side < 0 ? 'sheen' : 'base');
      if (y > 62) return this.limbTone('hand', x, y - 2, side, from);
    }
    return metal();
  },
  // 팔다리. 굵기로 팔과 다리를 구분한다. 마디마다 판이 나뉘고 어깨, 팔꿈치, 무릎에 날을 얹는다
  limb(S, points, radii, cut) {
    const leg = radii[0][0] > 6, most = 8, xs = points.map(p => p.x), ys = points.map(p => p.y), end = points[points.length - 1];
    const x0 = Math.floor(Math.min(...xs) - most), y0 = Math.floor(Math.min(...ys) - most), w = Math.ceil(Math.max(...xs) + most) - x0 + 2, h = Math.ceil(Math.max(...ys) + most) - y0 + 2;
    const side = new Float64Array(w * h).fill(99), along = new Float64Array(w * h);
    for (let n = 0; n < radii.length; n++) {
      const a = points[n], b = points[n + 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.max(Math.hypot(dx, dy), 1e-6), [ra, rb] = radii[n];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const px = x + x0 + 0.5 - a.x, py = y + y0 + 0.5 - a.y, t = clamp((px * dx + py * dy) / len / len, 0, 1), r = ra + (rb - ra) * t;
        if (Math.hypot(px - t * dx, py - t * dy) >= r) continue;
        side[y * w + x] = (px * dy - py * dx) / len / r; along[y * w + x] = n + t * 0.999;
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (side[i] === 99) continue;
      const edge = side[i - 1] === 99 || side[i + 1] === 99 || side[i - w] === 99 || side[i + w] === 99, t = along[i] % 1, second = along[i] >= 1, s = side[i];
      const seam = second ? t < 0.14 || leg && t > 0.8 && t < 0.9 : false, lip = second && (t < 0.27 || leg && t >= 0.9);
      S.put(x + x0 + S.ox, y + y0 + S.oy, edge || seam ? this.tone('ink') : cut && Math.hypot(x + x0 + 0.5 - end.x, y + y0 + 0.5 - end.y) < 5 ? S.color(BLOOD[1]) : lip ? this.tone(s < -0.2 ? 'spec' : s < 0.4 ? 'sheen' : 'base') : this.round(s));
    }
    if (points.length > 2) { // 꺾인 바깥쪽으로 솟는다. 곧게 펴면 무릎은 앞, 팔꿈치는 뒤
      const [a, b, c] = points, one = (p, q) => { const d = Math.max(Math.hypot(q.x - p.x, q.y - p.y), 1e-6); return [(q.x - p.x) / d, (q.y - p.y) / d]; }, [ux, uy] = one(a, b), [vx, vy] = one(c, b);
      const ox = ux + vx + (leg ? 0.35 : -0.35), oy = uy + vy - 0.1, d = Math.max(Math.hypot(ox, oy), 1e-6);
      this.guard(S, Math.round(b.x), Math.round(b.y), ox / d, oy / d, leg ? 10 : 9, leg ? 5 : 4);
    }
    const root = points[0], x = Math.round(root.x), y = Math.round(root.y);
    if (!leg) if (radii[0][0] > 5.2) this.pauldron(S, x, y); else this.shard(S, FAR_PAULDRON, x, y);
  },
  // 대기 자세에 얹는 날 (원본 좌표 - (25, 118))
  idleOver(S, arms, dy) {
    const p = HeroArt.get('idleHead'), at = (p.y - 118 + dy + S.oy) * S.w + p.x - 25 + S.ox;
    this.stamp++; this.keep ??= new Int32Array(S.w * S.h);
    this.skull ??= Int32Array.from(p.data.keys()).filter(i => p.data[i]);
    for (const i of this.skull) this.keep[at + (i / p.w | 0) * S.w + i % p.w] = this.stamp;
    this.guard(S, -6, -25, -0.75, -0.66, 10, 5); this.guard(S, 8, -25, 0.75, -0.66, 10, 5); // 무릎
    this.guard(S, -15, -3, -1, 0.05, 8, 2.5); this.guard(S, 14, -3, 1, 0.05, 8, 2.5);     // 쇠구두의 코
    this.guard(S, -17, -62 + arms, -0.9, 0.45, 8, 3.5);                                // 팔꿈치
    this.pauldron(S, -12, -75 + arms); this.shard(S, FAR_PAULDRON, 11, -76 + arms);
  },
  // 등 뒤의 하얀 망토. 물결은 wind만으로 정해져 동작이 바뀌어도 끊기지 않는다. flow: 뒤로 날리는 정도
  cloak(S, top, foot, flow) {
    const clock = Math.floor(this.wind * 12 + 1e-6) / 12, time = clock * Math.PI * 2 / 1.2, gust = Math.max(0, Math.sin(clock * Math.PI / 2)) ** 8; // 한 물결은 1.2초, 4초에 한 번 센 바람
    const push = clamp(flow, -14, 36), stream = Math.max(0, push - 6), calm = clamp((10 - stream) / 6, 0, 1); // calm: 서거나 걸을 때는 바람이 부풀리고, 달리거나 벨 때는 속도에 끌린다
    const tall = Math.max(24, Math.round(foot - top.y - stream * 0.95)), wide = Math.ceil(52 + Math.abs(push) * 1.8 + calm * 36), ox = Math.round(top.x) - wide, w = wide * 2, h = tall + 4;
    if (!this.mask || this.mask.length < w * h) { this.mask = new Uint8Array(w * h * 2); this.where = new Float32Array(w * h * 2); }
    const { mask, where } = this, span = []; mask.fill(0, 0, w * h);
    for (let j = 1; j <= tall; j++) {
      const t = j / tall, ripple = Math.sin(t * 5.5 - time), swing = t ** 1.2 * (5 + stream * 0.08 + calm * (4.5 + gust * 2)), bend = (push * 1.15 + stream * 1.3) * t ** 1.1;
      const billow = calm * (Math.sqrt(t) * (15 + gust * 8) + t * (5 + gust * 8));
      const left = top.x - 13 - 16 * Math.sqrt(t) - bend - billow + ripple * swing, right = top.x + 10 + 9 * t - bend * 0.4 + Math.sin(t * 5.5 - time - 1.3) * swing * 0.35;
      span[j] = [Math.round(left) - ox, Math.floor(right) - ox];
      for (let x = Math.round(left); x <= right; x++) {
        const u = (x - left) / (right - left || 1), strand = u * 2.8 + 0.2, notch = Math.abs(strand % 1 - 0.5) * 2, late = time - Math.floor(strand) * 1.5; // 세 갈래 (notch 0 = 뾰족한 끝). 갈래마다 늦게 따라온다
        const raise = 7 + stream * 0.25 + 3 * Math.sin(time - 1) + calm * (4 + 9 * Math.sin(time - 2.2) + gust * 20); // 뒤쪽이 들린다
        const lift = (1 - u) ** 2 * raise + notch ** 1.4 * 13 + (1 - u) * (2.5 + calm * 2) * (1 + Math.sin(late - 2.5));
        if (j > tall - lift * (1 - stream / 45)) continue;
        const i = x - ox; if (i < 1 || i >= w - 1) continue;
        mask[j * w + i] = 1; where[j * w + i] = u;
      }
    }
    const color = [this.tone('ink'), this.tone('white'), this.tone('cloth'), this.tone('shade'), this.tone('under')];
    for (let j = 1; j <= tall; j++) for (let i = Math.max(1, span[j][0]), end = Math.min(w - 2, span[j][1]); i <= end; i++) {
      const at = j * w + i; if (!mask[at]) continue;
      const u = where[at], t = j / tall, edge = !mask[at - 1] || !mask[at + 1] || !mask[at - w] && j > 1 || !mask[at + w];
      const fold = Math.sin(u * 12 + t * 2.5 - time + Math.sin(t * 5.5 - time) * 1.4) * Math.min(1, t * 2.5) + u * 1.2 - 0.85; // 접힌 주름도 함께 흐른다. 뒤쪽일수록 그늘
      S.put(ox + i + S.ox, Math.round(top.y) + j + S.oy, color[edge ? 0 : fold > 0.75 ? 1 : fold > 0.05 ? 2 : fold > -0.9 ? 3 : 4]);
    }
  },
  spread(S, x, y) {
    const time = Math.floor(this.wind * 12 + 1e-6) / 12 * Math.PI * 2, tip = Math.round(Math.sin(time * 1.1) * 1.5);
    const ring = [[-46, 5 - tip], [-27, -6], [-36, -18 + tip], [-16, -20], [-6, -34 + tip], [8, -24], [26, -27 + tip], [28, -12], [46, -6 - tip], [36, 5], [14, 2], [6, 6], [-10, 3], [-20, 6], [-28, 2]].map(([a, b]) => [Math.round(x) + a, Math.round(y) + b]);
    const inside = (px, py) => { let odd = false; for (let n = 0, m = ring.length - 1; n < ring.length; m = n++) { const [ax, ay] = ring[m], [bx, by] = ring[n]; if (ay > py !== by > py && px < ax + (py - ay) / (by - ay) * (bx - ax)) odd = !odd; } return odd; };
    for (let py = y - 36; py <= y + 7; py++) for (let px = x - 48; px <= x + 48; px++) {
      const cx = Math.floor(px) + 0.5, cy = Math.floor(py) + 0.5; if (!inside(cx, cy)) continue;
      const edge = !inside(cx - 1, cy) || !inside(cx + 1, cy) || !inside(cx, cy - 1) || !inside(cx, cy + 1), fold = Math.sin((cx - x) * 0.28 + (cy - y) * 0.4);
      S.put(Math.floor(px) + S.ox, Math.floor(py) + S.oy, this.tone(edge ? 'ink' : fold > 0.6 ? 'cloth' : fold > -0.4 ? 'shade' : 'under'));
    }
  },
  cape(S, f, sway = 0) {
    this.stamp++;
    if ((f.trot ?? 0) <= -60) { this.spread(S, f.hip[0], f.hip[1] + 5); return; } // 쓰러지면 바닥에 펼쳐진다
    const lean = (f.lean ?? 0) + sway + Math.sin(heroRad(f.trot ?? 0)) * 30;
    this.cloak(S, { x: f.hip[0] + lean * 0.9 - 1, y: f.hip[1] - 31 }, Math.min(-7, f.hip[1] + 36), (f.flap ?? 0) * 3 + 3 + lean * 0.9);
  },
  idleCape(S, i) { this.cloak(S, { x: 0, y: -79 + [0, 0, 1, 2, 2, 2, 1, 0][i] }, -8, 5); },
  // 늘어난 몸(스미어)의 색도 쇠와 천으로
  smear(dots) {
    if (!dots.length) return dots; let out = this.recolored.get(dots); if (out) return out;
    out = dots.slice(); const cloth = heroSheet.color(HERO_ART.cloth), shine = heroSheet.color(HERO_ART.shine);
    for (let i = 2; i < out.length; i += 3) out[i] = this.tone(out[i] === cloth ? 'dark' : out[i] === shine ? 'base' : 'light');
    this.recolored.set(dots, out); return out;
  }
};
function drawArmoredHero(...args) { HeroArt.dressed(HERO_ARMOR, () => drawPixelHero(...args)); }
