// 픽셀 도화지. 관절 위치(게임 좌표)를 받아 작은 그림에 점을 찍고, 확대해서 화면에 붙인다.
// 그림 파일 없이 코드로만 그린다. 점 하나는 게임 좌표로 PIXEL칸이다.
// tones: 색 묶음 [밝은 색, 기본색, 어두운 색]. 빛은 앞쪽 위에서 온다
const PIXEL = 2;
const PIXEL_INK = '#0b0a12';  // 바깥 테두리
const pixelSnap = v => Math.round(v / PIXEL) * PIXEL;
const BAYER = Brush.bayer; // 점이 흩어지며 사라지는 순서
const PIXEL_EDGE = []; // 테두리를 찾을 때 돌려 쓰는 자리 (매 장 새로 만들지 않는다)

class PixelSprite {
  constructor(w = 560, h = 300, ox = 280, oy = 220, dot = PIXEL) { // dot: 점 하나의 크기(게임 좌표). (ox, oy): 두 발 사이의 바닥. 좌우 560px까지 뻗는 촉수가 들어간다
    this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.dot = dot;
    this.data = new Uint32Array(w * h);
    this.colors = new Map();
    this.begin();
  }
  // 새 그림을 시작한다. 지난번에 그린 자리만 지운다
  begin({ scale = 1, spin = 0 } = {}) {
    this.lit = false;
    if (this.x1 >= this.x0) for (let y = this.y0; y <= this.y1; y++) this.data.fill(0, y * this.w + this.x0, y * this.w + this.x1 + 1);
    this.x0 = this.w; this.y0 = this.h; this.x1 = this.y1 = -1;
    this.scale = scale; this.spin = spin; this.sin = Math.sin(spin); this.cos = Math.cos(spin);
    return this;
  }
  color(hex) { // '#rrggbb' → 캔버스가 쓰는 숫자
    let c = this.colors.get(hex);
    if (c === undefined) { const n = parseInt(hex.slice(1), 16); c = (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; this.colors.set(hex, c); }
    return c;
  }
  at({ x, y }) { // 게임 좌표 → 점 좌표
    const up = y + 48, k = this.scale / this.dot;
    return { x: this.ox + (x * this.cos - up * this.sin) * k, y: this.oy + (x * this.sin + up * this.cos - 48) * k };
  }
  put(x, y, c) {
    if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return;
    this.data[y * this.w + x] = c;
    if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
  }
  has(x, y) { return this.data[y * this.w + x] !== 0; }

  // 지금 그림에서 그린 자리만 잘라 둔다. show는 새로 시작한(begin) 도화지에 그대로 되돌린다
  keep() {
    const { x0, x1, y0, y1, w, data } = this, wide = Math.max(0, x1 - x0 + 1), dots = new Uint32Array(wide * Math.max(0, y1 - y0 + 1));
    for (let y = y0; y <= y1; y++) dots.set(data.subarray(y * w + x0, y * w + x1 + 1), (y - y0) * wide);
    return { x0, x1, y0, y1, dots };
  }
  show({ x0, x1, y0, y1, dots }) {
    const { w, data } = this, wide = x1 - x0 + 1;
    for (let y = y0; y <= y1; y++) data.set(dots.subarray((y - y0) * wide, (y - y0 + 1) * wide), y * w + x0);
    this.x0 = x0; this.x1 = x1; this.y0 = y0; this.y1 = y1;
  }

  // 둥근 막대 (팔, 다리). wa, wb: 양 끝의 굵기. 이미 그린 것 위에는 어두운 선을 둘러 구분한다
  limb(a, b, wa, wb, tones, sep = PIXEL_INK) {
    a = this.at(a); b = this.at(b);
    const k = this.scale / this.dot / 2, ra = wa * k, rb = wb * k, r = Math.max(ra, rb) + 1, dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy || 1;
    const [light, base, dark] = tones.map(c => this.color(c)), ink = sep && this.color(sep);
    for (let y = Math.floor(Math.min(a.y, b.y) - r); y <= Math.max(a.y, b.y) + r; y++)
      for (let x = Math.floor(Math.min(a.x, b.x) - r); x <= Math.max(a.x, b.x) + r; x++) {
        const px = x + 0.5 - a.x, py = y + 0.5 - a.y, t = clamp((px * dx + py * dy) / len, 0, 1);
        const nx = px - dx * t, ny = py - dy * t, d = Math.hypot(nx, ny), rad = ra + (rb - ra) * t;
        if (d <= rad) { const l = (nx * 0.75 - ny * 0.65) / rad; this.put(x, y, l > 0.42 ? light : l < -0.35 ? dark : base); }
        else if (ink && d <= rad + 0.9 && this.has(x, y)) this.put(x, y, ink);
      }
  }
  // 다각형 (옷, 모자). 줄마다 뒤쪽은 어둡고 앞쪽은 밝게 칠한다
  poly(points, tones, { sep = PIXEL_INK, shade = 0.28 } = {}) {
    const q = points.map(p => this.at(p)), [light, base, dark] = tones.map(c => this.color(c)), ink = sep && this.color(sep);
    const top = Math.floor(Math.min(...q.map(p => p.y))), end = Math.ceil(Math.max(...q.map(p => p.y))), spans = [];
    for (let y = top; y <= end; y++) {
      const cuts = [];
      q.forEach((p, i) => { const n = q[(i + 1) % q.length], yy = y + 0.5; if ((p.y <= yy) !== (n.y <= yy)) cuts.push(p.x + (yy - p.y) / (n.y - p.y) * (n.x - p.x)); });
      cuts.sort((m, n) => m - n);
      for (let i = 0; i + 1 < cuts.length; i += 2) { const from = Math.round(cuts[i]), to = Math.round(cuts[i + 1]) - 1; if (to >= from) spans.push([y, from, to]); }
    }
    if (ink) for (const [y, from, to] of spans) for (const [x, yy] of [[from - 1, y], [to + 1, y]]) if (this.has(x, yy)) this.put(x, yy, ink);
    for (const [y, from, to] of spans) for (let x = from; x <= to; x++) { const t = (x + 0.5 - from) / (to - from + 1); this.put(x, y, t < shade ? dark : t > 1 - shade * 0.8 ? light : base); }
  }
  // 원판. 가운데를 점에 맞춰 늘 같은 모양으로 그린다. r은 점의 수
  disc(center, r, color) {
    const c = this.at(center), cx = Math.floor(c.x), cy = Math.floor(c.y), n = this.color(color);
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y <= r * r) this.put(cx + x, cy + y, n);
    return { x: cx, y: cy };
  }
  // 굵기가 점 하나인 선. 점 좌표를 그대로 쓴다
  stroke(x1, y1, x2, y2, color) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)))), c = this.color(color);
    for (let i = 0; i <= n; i++) this.put(Math.floor(x1 + (x2 - x1) * i / n), Math.floor(y1 + (y2 - y1) * i / n), c);
  }
  line(a, b, color) { a = this.at(a); b = this.at(b); this.stroke(a.x, a.y, b.x, b.y, color); }
  // 글자로 그린 그림. rows의 글자를 palette의 색으로 찍는다. pivot: 그림 안에서 at에 놓일 칸
  stamp(rows, palette, at, pivot, angle = 0) {
    const c = this.at(at), cx = Math.round(c.x), cy = Math.round(c.y), step = Math.PI / 12;
    const turn = Math.round((angle + this.spin) / step) * step, s = Math.sin(turn), k = Math.cos(turn), r = Math.ceil(Math.hypot(rows[0].length, rows.length));
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const ch = rows[Math.round(-x * s + y * k) + pivot[1]]?.[Math.round(x * k + y * s) + pivot[0]];
      if (ch && palette[ch]) this.put(cx + x, cy + y, this.color(palette[ch]));
    }
  }
  // 스미어: 선분이 지나간 자리를 굵은 붓처럼 칠한다. segmentAt(ago) → ago초 전의 { a 안쪽, b 바깥쪽 }.
  // 선분을 줄로 나누고 줄마다 길이를 달리해 꼬리가 갈라진다. 이미 그린 점은 덮지 않으므로 몸과 얼굴을 가리지 않는다
  //   shape: 'brush' 붓 / 'crescent' 초승달 (안쪽 줄은 거의 안 끌고 바깥 줄일수록 길게) / 'needle' 줄 길이가 같은 뾰족한 선
  //   over: 이미 그린 잎과 가지 위에도 칠한다
  sweep(segmentAt, lag, tones, { seed = 1, gap = 0.6, over = false, shape = 'brush' } = {}) {
    if (!(lag > 0)) return;
    const steps = 8, shots = [];
    for (let j = 0; j <= steps; j++) { const { a, b } = segmentAt(lag * j / steps); shots.push([this.at(a), this.at(b)]); }
    const [light, base, dark] = tones.map(c => this.color(c)), n = Math.max(1, Math.ceil(Math.max(...shots.map(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y))) / gap));
    for (let i = 0; i <= n; i++) {
      const t = i / n, bundle = Math.floor(i * gap / 3), noise = Math.sin((seed * 31 + bundle) * 12.9898) * 43758.5453, frayed = noise - Math.floor(noise), edge = (n - i) * gap < 1.2 && n * gap > 4;
      const long = shape === 'needle' ? 1 : shape === 'crescent' ? t ** 1.6 * (edge ? 1 : 0.6 + 0.4 * frayed) : 0.35 + 0.65 * frayed;
      const at = u => { const k = Math.min(steps - 1, Math.floor(u * steps)), f = u * steps - k, [a, b] = shots[k], [c, d] = shots[k + 1]; return { x: lerp(lerp(a.x, b.x, t), lerp(c.x, d.x, t), f), y: lerp(lerp(a.y, b.y, t), lerp(c.y, d.y, t), f) }; };
      let from = at(0);
      for (let k = 1; k <= steps; k++) {
        const to = at(long * k / steps), c = edge ? light : (k - 0.5) / steps < 0.4 ? base : dark;
        this.under(from.x, from.y, to.x, to.y, c, over); from = to;
      }
    }
  }
  under(x1, y1, x2, y2, c, over = false) { // 빈 자리에만 긋는 선
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(x1 + (x2 - x1) * i / n), y = Math.floor(y1 + (y2 - y1) * i / n);
      for (const at of [x, x + 1]) if (at > 0 && y > 0 && at < this.w - 1 && y < this.h - 1 && (over || !this.has(at, y))) this.put(at, y, c); // 두 점 너비: 비스듬한 줄 사이에 구멍이 없게
    }
  }
  // 바깥을 한 점 두께로 두른다
  outline(color = PIXEL_INK) {
    const { x0, x1, y0, y1, w, data } = this, ink = this.color(color), edge = PIXEL_EDGE; let n = 0;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (x < 1 || y < 1 || x >= w - 1 || y >= this.h - 1) continue;
      const i = y * w + x;
      if (!data[i] && (data[i - 1] || data[i + 1] || data[i - w] || data[i + w])) { edge[n++] = x; edge[n++] = y; }
    }
    for (let i = 0; i < n; i += 2) this.put(edge[i], edge[i + 1], ink);
  }
  each(change) { for (let y = this.y0; y <= this.y1; y++) for (let x = this.x0; x <= this.x1; x++) { const i = y * this.w + x; if (this.data[i]) this.data[i] = change(this.data[i], x, y); } }
  paint(color) { const c = this.color(color); this.each(() => c); }              // 전부 한 색으로 (잔상)
  flash() { const a = this.color('#fff6e0'), ink = this.color(PIXEL_INK); this.each(c => c === ink ? c : a); } // 맞은 순간
  dissolve(left) { this.each((c, x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 < left ? c : 0); } // left 1 그대로 ~ 0 사라짐

  // 화면에 붙인다. 위치를 점의 칸에 맞춰 번지지 않게 한다
  blit(ctx, x, y, facing = 1) {
    if (this.x1 < this.x0 || typeof document === 'undefined') return;
    if (!this.canvas) {
      this.canvas = Object.assign(document.createElement('canvas'), { width: this.w, height: this.h });
      this.target = this.canvas.getContext('2d', { willReadFrequently: true });
      this.image = new ImageData(new Uint8ClampedArray(this.data.buffer), this.w, this.h);
    }
    if (PixelSprite.rim && !this.lit) { this.light(PixelSprite.rim, facing); this.lit = true; } // 가로등과 달빛 (rain/light.js)
    const { x0, y0 } = this, w = this.x1 - x0 + 1, h = this.y1 - y0 + 1;
    this.target.putImageData(this.image, 0, 0, x0, y0, w, h);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(pixelSnap(x), pixelSnap(y)); ctx.scale(facing < 0 ? -1 : 1, 1);
    const { dot } = this; ctx.drawImage(this.canvas, x0, y0, w, h, (x0 - this.ox) * dot, (y0 - this.oy) * dot, w * dot, h * dot);
    ctx.restore();
  }
}
// 모두가 돌려 쓰는 도화지 한 장. 그리자마자 화면에 붙이므로 한 장이면 된다
const pixelSheet = new PixelSprite();
