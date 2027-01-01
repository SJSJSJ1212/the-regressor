// 용사의 푸른 철제 갑옷. 주인공(hero.js)의 옷만 갈아입힌다. 얼굴, 머리, 비율, 자세, 검은 그대로다.
// 부위의 윤곽은 원본을 쓰고 안쪽만 쇠판으로 다시 칠한다. 그래서 모든 동작과 연타가 그대로 나온다
const PLATE = { ink: '#07101f', deep: '#14263f', dark: '#22416a', base: '#3a6796', light: '#6d9fc9', spec: '#c4e6f7', gold: '#d9a84e', brass: '#8d6430', cape: '#1c3f8f', capeDark: '#12265c', capeLight: '#3566c4', belt: '#2b1f24' };
const HERO_ARMOR = {
  parts: {}, big: {}, flaps: {}, colors: null, recolored: new WeakMap(),
  tone(name) { this.colors ??= Object.fromEntries(Object.entries(PLATE).map(([k, hex]) => [k, heroSheet.color(hex)])); return this.colors[name]; },
  // 둥근 쇠: side -1(왼쪽 위, 밝음) ~ 1(오른쪽 아래, 어두움)
  round(side) { return this.tone(side < -0.72 ? 'light' : side < -0.5 ? 'spec' : side < -0.15 ? 'light' : side < 0.35 ? 'base' : side < 0.72 ? 'dark' : 'deep'); },

  // 원본의 부위 한 장 → 같은 윤곽의 갑옷
  remake(name, p) {
    const out = { ...p, data: p.data.slice() }, has = (x, y) => x >= 0 && y >= 0 && x < p.w && y < p.h && p.data[y * p.w + x] !== 0;
    const torso = /^(torso|torsoBack|idleTorso)$/.test(name);
    for (let j = 0; j < p.h; j++) {
      let first = -1, last = -1; // 이 줄에서 이어진 점들(다리 하나, 팔 하나)
      for (let i = 0; i < p.w; i++) {
        if (!has(i, j)) { first = -1; continue; }
        if (first < 0 || i > last) { first = i; last = i; while (has(last + 1, j)) last++; }
        const edge = i === first || i === last || !has(i, j - 1) || !has(i, j + 1), side = (i - first + 0.5) / (last - first + 1) * 2 - 1, x = i + p.x, y = j + p.y;
        out.data[j * p.w + i] = torso ? this.torso(x, y, edge, name === 'torsoBack') : edge ? this.tone('ink') : this.limbTone(name, x, y, side);
      }
    }
    return out;
  },
  limbTone(name, x, y, side) {
    if (name === 'hand' || name === 'fhand') { const k = y - (name === 'hand' ? 60 : 61); return k < 3 ? this.tone(k === 2 ? 'brass' : side < 0 ? 'light' : 'base') : this.tone(k % 3 === 0 ? 'deep' : side < -0.2 ? 'light' : side < 0.4 ? 'base' : 'dark'); } // 손목 보호대와 마디가 있는 장갑
    if (name === 'shoe') return this.tone(y > 114 ? 'deep' : (x + y) % 6 === 0 ? 'deep' : y < 110 ? 'base' : side > 0.3 ? 'light' : 'dark');
    if (name === 'idleLegs') {
      if (y >= 107) return this.tone(y > 115 ? 'deep' : (x + y) % 6 === 0 ? 'deep' : side > 0.2 ? 'light' : 'base');
      if (y === 90 || y === 98) return this.tone('ink'); if (y > 90 && y < 98) return this.tone(y < 92 ? 'gold' : side < -0.4 ? 'spec' : side < 0.3 ? 'light' : 'base'); // 무릎
      if (y < 76) return this.tone('deep');
    }
    if (name === 'idleArm' || name === 'idleFar') {
      if (y < 50) return this.tone(y === 49 ? 'brass' : y < 43 ? 'spec' : side < 0.2 ? 'light' : 'base'); // 어깨
      if (y === 50 || y === 55) return this.tone('ink'); if (y === 60) return this.tone('brass');
      if (y > 62) return this.limbTone('hand', x, y - 2, side);
    }
    return this.round(side);
  },
  // 가슴판, 허리띠, 허벅지 가리개. 양옆의 자락은 망토와 같은 푸른 천
  torso(x, y, edge, back) {
    if (edge) return this.tone('ink');
    if (y > 58 && (x < 20 || x > 35)) return this.tone((x + (y >> 2)) % 5 === 0 ? 'capeDark' : x === 21 ? 'capeLight' : 'cape');
    if (y < 39) return this.tone(y === 38 ? 'gold' : x < 27 ? 'light' : 'base');           // 목 가리개
    if (y >= 60 && y < 63) return this.tone(Math.abs(x - 27) < 2 ? 'gold' : 'belt');
    if (y === 59 || y === 63) return this.tone('ink');
    if (y > 63) return this.tone(x === 27 || y === 69 ? 'ink' : y === 68 ? 'brass' : x < 22 ? 'dark' : x < 26 ? 'light' : x < 31 ? 'base' : 'dark');
    if (back) return this.tone(x === 27 ? 'deep' : x < 22 ? 'dark' : 'base');
    if (y === 53 || y === 56) return this.tone(x % 27 ? 'deep' : 'ink');                       // 배를 덮는 겹친 판
    if (y > 53) return this.tone(x < 21 ? 'dark' : x < 27 ? 'light' : x < 32 ? 'base' : 'dark');
    const fold = Math.abs(x - 27);                                                               // 가운데가 솟은 가슴판
    if (y === 52 - (fold >> 2)) return this.tone('brass');
    if (fold === 0) return this.tone('spec'); if (x === 28) return this.tone('dark');
    if (y === 40 + (fold >> 1)) return this.tone('gold');
    return this.tone(x < 20 ? 'base' : x < 23 ? 'spec' : x < 27 ? 'light' : x < 32 ? 'base' : 'dark');
  },
  // 팔다리. 굵기로 팔과 다리를 구분한다. 마디마다 판이 나뉘고 어깨와 무릎에 덮개를 얹는다
  limb(S, points, radii, cut) {
    const leg = radii[0][0] > 6, most = 9, xs = points.map(p => p.x), ys = points.map(p => p.y), end = points[points.length - 1];
    const x0 = Math.floor(Math.min(...xs) - most), y0 = Math.floor(Math.min(...ys) - most), x1 = Math.ceil(Math.max(...xs) + most), y1 = Math.ceil(Math.max(...ys) + most);
    const near = (x, y) => { let best = null; // 이 자리의 마디 { n 몇째, t 0~1, side }
      for (let n = 0; n < radii.length; n++) { const a = points[n], b = points[n + 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.max(Math.hypot(dx, dy), 1e-6), px = x + 0.5 - a.x, py = y + 0.5 - a.y, t = clamp((px * dx + py * dy) / len / len, 0, 1), r = radii[n][0] + (radii[n][1] - radii[n][0]) * t, d = Math.hypot(px - t * dx, py - t * dy); if (d < r) best = { n, t, side: (px * dy - py * dx) / len / r, d: d / r }; }
      return best; };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const at = near(x, y); if (!at) continue;
      const edge = !near(x - 1, y) || !near(x + 1, y) || !near(x, y - 1) || !near(x, y + 1), red = cut && Math.hypot(x + 0.5 - end.x, y + 0.5 - end.y) < 5;
      const seam = leg ? at.n === 1 && at.t > 0.86 : at.n === 1 && at.t > 0.45 && at.t < 0.6;
      S.put(x + S.ox, y + S.oy, edge ? this.tone('ink') : red ? S.color(BLOOD[1]) : seam ? this.tone('brass') : this.round(at.side));
    }
    if (cut && points.length < 3) return;
    const cap = points[leg ? 1 : 0], r = leg ? 5.6 : 7.2; // 무릎 덮개, 어깨 덮개
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y * (leg ? 1 : 1.15)); if (d > r) continue;
      S.put(Math.round(cap.x) + x + S.ox, Math.round(cap.y) + y + S.oy, d > r - 1.1 ? this.tone('ink') : !leg && y > 2 && y < 5 ? this.tone('gold') : this.tone(x + y < -5 ? 'spec' : x + y < 0 ? 'light' : x + y < 5 ? 'base' : 'dark')); }
  },
  // 등 뒤의 푸른 망토. 달리고 벨수록(flap) 뒤로 날린다
  cloak(S, top, foot, flow, beat = 0) {
    const tall = foot - top.y;
    for (let j = 0; j <= tall; j++) {
      const t = j / tall, wide = 9 + 8 * t, bend = flow * t ** 1.4, left = Math.round(top.x - wide - bend + Math.sin(t * 5 + beat) * 1.6 * t), right = Math.round(top.x + 7 + 3 * t - bend * 0.55);
      for (let x = left; x <= right; x++) { const u = (x - left) / (right - left || 1), torn = Math.floor(slashNoise(Math.floor(u * 7), 21) * 9); if (j > tall - torn) continue;
        const fold = Math.sin(u * 15 + t * 3 + beat * 0.5), rim = x === left || x === right || j === tall - torn;
        S.put(x + S.ox, Math.round(top.y + j) + S.oy, this.tone(rim ? 'ink' : fold > 0.55 ? 'capeLight' : fold < -0.35 ? 'capeDark' : 'cape')); }
    }
  },
  cape(S, f, sway = 0) { const lean = (f.lean ?? 0) + sway + Math.sin(heroRad(f.trot ?? 0)) * 30; this.cloak(S, { x: f.hip[0] + lean * 0.9 - 1, y: f.hip[1] - 29 }, Math.min(-6, f.hip[1] + 36), (f.flap ?? 0) * 2.2 + 3 + lean * 0.8, f.hip[1]); },
  idleCape(S, i) { this.cloak(S, { x: 1, y: -78 + [0, 0, 1, 2, 2, 2, 1, 0][i] }, -9, 3, i * Math.PI / 4); },
  // 늘어난 몸(스미어)의 색도 쇠와 천으로
  smear(dots) {
    if (!dots.length) return dots; let out = this.recolored.get(dots); if (out) return out;
    out = dots.slice(); const cloth = heroSheet.color(HERO_ART.cloth), shine = heroSheet.color(HERO_ART.shine);
    for (let i = 2; i < out.length; i += 3) out[i] = this.tone(out[i] === cloth ? 'dark' : out[i] === shine ? 'base' : 'light');
    this.recolored.set(dots, out); return out;
  }
};
function drawArmoredHero(...args) { HeroArt.dressed(HERO_ARMOR, () => drawPixelHero(...args)); }
