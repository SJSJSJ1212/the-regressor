// 왕성의 배경: 불타는 밤(fire)과, 전쟁이 끝난 밤(night). Scenery(비 오는 부산)와 같은 이름의 함수를 가져서 main.js가 장에 따라 바꿔 쓴다
// 그림은 tools/backgrounds/make_castle.py가 만든다. 여기서 움직이는 것은 불길, 불티, 별빛, 유성뿐이다
//   layers  먼 것부터. parallax, vertical 카메라를 따라가는 비율, drift 스스로 흐르는 속도, rise 화면 위로 더 있는 높이(점)
//   fires   [층의 이름(없으면 땅), 그림 안의 가로 점, 바닥의 세로 점, 크기, 밝기] 불이 난 자리. 싸움을 가리지 않게 모두 몸보다 뒤에 있다
const KINGDOM = {
  fire: { dir: 'assets/backgrounds/castle_fire/', rim: { color: [226, 128, 74], rim: 0.75, side: 1 }, clear: '#1a0c14', ember: true, ambient: { sound: 'blaze', every: 1.5 },
    layers: [{ name: 'sky', file: '01_sky.png', parallax: 0, vertical: 0 }, { name: 'smoke', file: '02_smoke.png', parallax: 0.03, vertical: 0, drift: 9 }, { name: 'city', file: '03_city.png', parallax: 0.1, vertical: 0.1 },
      { name: 'castle', file: '04_castle.png', parallax: 0.24, vertical: 0.24 }, { name: 'near', file: '05_near.png', parallax: 0.5, vertical: 0.5 }],
    fires: [['city', 60, 250, 1, 0.55], ['city', 190, 242, 1, 0.5], ['city', 420, 246, 2, 0.55], ['city', 560, 250, 1, 0.5], ['city', 655, 244, 1, 0.5], ['city', 860, 246, 2, 0.5],
      ['castle', 212, 262, 2, 0.75], ['castle', 385, 138, 1, 0.8], ['castle', 536, 128, 2, 0.8], ['castle', 640, 272, 3, 0.7], ['castle', 796, 100, 2, 0.8], ['castle', 1012, 258, 2, 0.75], ['castle', 1142, 128, 2, 0.8],
      ['near', 262, 274, 2, 0.8], ['near', 352, 280, 1, 0.8], ['near', 790, 272, 2, 0.8], ['near', 862, 268, 3, 0.75], ['near', 1196, 276, 2, 0.8]] },
  night: { dir: 'assets/backgrounds/castle_night/', rim: { color: [196, 214, 240], rim: 0.7, side: 1 }, clear: '#0b1026', stars: 90, ambient: { sound: 'nightWind', every: 3.2 },
    layers: [{ name: 'sky', file: '01_sky.png', parallax: 0, vertical: 0.45, rise: 200 }, { name: 'mountains', file: '02_mountains.png', parallax: 0.05, vertical: 0.5 }, { name: 'town', file: '03_town.png', parallax: 0.12, vertical: 0.6 }, { name: 'towers', file: '04_towers.png', parallax: 0.3, vertical: 0.75 }],
    fires: [] }
};
const FLAME = { w: 20, h: 34, fps: 14, tones: [null, '#3a1119', '#5e1a1c', '#8c2c1f', '#b64a25', '#d8702f', '#eb9a45', '#f6c56c'] };

const Kingdom = {
  calm: false, time: 0, name: 'fire', art: {}, embers: [], meteor: null, flames: [], tick: 0,
  get theme() { return KINGDOM[this.name]; },
  init(w, h) { // 작은 불길 세 가지를 그려 두고 돌려 쓴다
    this.w = w; this.h = h;
    this.flames = Array.from({ length: 3 }, () => { const canvas = Object.assign(document.createElement('canvas'), { width: FLAME.w, height: FLAME.h }); return { canvas, ctx: canvas.getContext('2d') }; });
    this.burn();
    this.vignette = Weather.vignette; // 구석의 그늘은 부산과 같은 것을 쓴다
    for (const [name, { dir, layers }] of Object.entries(KINGDOM)) for (const file of [...layers.map(l => l.file), 'ground.png']) { const image = new Image(); image.src = dir + file; this.art[name + file] = image; }
  },
  ready(image) { return image?.complete && image.naturalWidth > 0; },
  enter(name) { this.name = name; this.embers = []; this.meteor = null; },
  burn() { // 혀처럼 갈라지며 일렁이는 불길. 가운데와 아래가 밝고, 끝은 어두워지며 끊어진다
    const { w, h } = FLAME, t = this.flicker = (this.flicker ?? 0) + 1 / FLAME.fps;
    this.flames.forEach((f, i) => {
      f.ctx.clearRect(0, 0, w, h); const tall = h * (0.84 + 0.14 * Math.sin(t * 5.3 + i * 2));
      for (let y = 0; y < h; y++) { const u = (h - 1 - y) / tall; if (u >= 1) continue;
        const sway = (Math.sin(t * 6.1 + u * 5 + i * 2.1) * 3.4 + Math.sin(t * 10.7 - u * 9 + i) * 1.7) * u, half = w * 0.47 * (1 - u) ** 0.75 * (1 + 0.24 * Math.sin(t * 8.3 - u * 13 + i * 3)) * Math.min(1, 0.62 + u * 3);
        for (let x = 0; x < w; x++) { const d = Math.abs(x - w / 2 + 0.5 - sway) / half; if (d >= 1) continue;
          const split = 0.3 * Math.max(0, Math.sin(x * 0.85 + t * 7 + i) * u), tone = FLAME.tones[clamp(Math.floor((1 - d) ** 0.7 * 4.4 + (1 - u) * 3.6 - split * 9), 0, 7)]; if (tone) { f.ctx.fillStyle = tone; f.ctx.fillRect(x, y, 1, 1); } } }
    });
  },
  clear() {},
  update(dt, camera) {
    this.time += dt;
    if (this.theme.ember) {
      if (!this.calm && (this.tick += dt) > 1 / FLAME.fps) { this.tick = 0; this.burn(); }
      while (this.embers.length < (this.calm ? 0 : 42)) this.embers.push(this.ember(camera, Math.random() * this.h));
      for (const e of this.embers) { e.y -= e.v * dt; e.x += (e.drift + Math.sin(this.time * 1.7 + e.seed) * 22) * dt; e.life -= dt; if (e.life <= 0 || e.y < camera.y - 20) Object.assign(e, this.ember(camera, this.h)); }
    } else if (!this.calm) { // 가끔 별이 떨어진다
      if (!this.meteor && Math.random() < dt * 0.22) this.meteor = { x: 300 + Math.random() * 800, y: 30 + Math.random() * 120, t: 0 };
      if (this.meteor && (this.meteor.t += dt) > 0.7) this.meteor = null;
    }
  },
  ember(camera, y) { return { x: camera.x + Math.random() * (this.w + 200) - 100, y: camera.y + y, v: 26 + Math.random() * 60, drift: 14 + Math.random() * 30, seed: Math.random() * 9, life: 2 + Math.random() * 6, deep: Math.random() }; },

  drawBackground(ctx, camX, camY, map) {
    const { theme } = this, s = 2, drop = map.height - this.h - camY, snap = v => Math.round(v / s) * s;
    ctx.fillStyle = theme.clear; ctx.fillRect(0, 0, this.w, this.h); ctx.save(); ctx.imageSmoothingEnabled = false;
    for (const l of theme.layers) {
      const image = this.art[this.name + l.file]; if (!this.ready(image)) continue;
      const scroll = Math.floor((camX * l.parallax + (l.drift && !this.calm ? this.time * l.drift : 0)) / s), y = snap(drop * l.vertical) - (l.rise ?? 0) * s;
      for (let x = 0, from = scroll % image.width; x * s < this.w; from = 0) { const n = Math.min(image.width - from, this.w / s - x); ctx.drawImage(image, from, 0, n, image.height, x * s, y, n * s, image.height * s); x += n; }
      if (l.name === 'sky' && theme.stars) this.drawStars(ctx, y);
      theme.fires.forEach(([name, fx, fy, size, alpha], i) => { if (name !== l.name) return;
        const x = ((fx - scroll) % image.width + image.width) % image.width, at = x > this.w / s + 60 ? x - image.width : x; this.drawFlame(ctx, i, at * s, y + fy * s, size, alpha); });
    }
    ctx.restore();
  },
  drawFlame(ctx, i, x, y, size, alpha) {
    if (x < -120 || x > this.w + 120) return;
    const f = this.flames[i % 3], w = FLAME.w * 2, h = FLAME.h * 2; ctx.globalAlpha = alpha;
    for (let k = 0; k < size; k++) { const g = size > 1 ? (k - (size - 1) / 2) * 24 : 0, small = k % 2 ? 0.72 : 1; ctx.drawImage(k % 2 ? this.flames[(i + 1) % 3].canvas : f.canvas, pixelSnap(x + g - w / 2), pixelSnap(y - h * small), w, pixelSnap(h * small)); }
    ctx.globalAlpha = 1;
  },
  drawStars(ctx, y) { // 몇몇 별만 천천히 깜빡인다
    const r = Props.random(19); ctx.fillStyle = '#f2f5ff';
    for (let i = 0; i < this.theme.stars; i++) { const sx = pixelSnap(r() * this.w), sy = pixelSnap(r() * 820), speed = 0.6 + r() * 1.6, k = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.time * speed + i * 2.4); if (k < 0.55) continue;
      ctx.globalAlpha = (k - 0.5) * 1.7; ctx.fillRect(sx, y + sy, 2, 2); if (k > 0.86) { ctx.globalAlpha = (k - 0.86) * 4; ctx.fillRect(sx - 4, y + sy, 10, 2); ctx.fillRect(sx, y + sy - 4, 2, 10); } }
    ctx.globalAlpha = 1; const m = this.meteor;
    if (m) for (let i = 0; i < 26; i++) { ctx.globalAlpha = (1 - i / 26) * Math.sin(Math.PI * Math.min(1, m.t / 0.7)); ctx.fillRect(pixelSnap(m.x + m.t * 520 - i * 6), pixelSnap(y + 180 + m.y + m.t * 210 - i * 2.4), 2 + (i < 3 ? 2 : 0), 2); } ctx.globalAlpha = 1;
  },
  drawTiles(ctx, map, camX, camY) {
    const image = this.art[this.name + 'ground.png']; if (!this.ready(image)) { ctx.fillStyle = '#241a20'; ctx.fillRect(camX, map.height - 3 * map.size, this.w, 3 * map.size); return; }
    ctx.save(); ctx.imageSmoothingEnabled = false; const x = Math.max(0, Math.floor(camX / 2)), y = Math.max(0, Math.floor(camY / 2)), w = Math.min(image.width - x, this.w / 2 + 1), h = Math.min(image.height - y, this.h / 2 + 1);
    ctx.drawImage(image, x, y, w, h, x * 2, y * 2, w * 2, h * 2); ctx.restore();
  },
  drawShadows(ctx, bodies, map) { // 불과 달은 뒤쪽 위에 있다. 그림자는 발밑에 낮게 깔린다
    ctx.fillStyle = '#05030a';
    for (const b of bodies) { const { x, y } = b.origin, s = map.size, c = Math.floor(x / s); let r = Math.floor((y + 2) / s); while (r < map.rows.length && !map.isSolid(c, r)) r++; if (r >= map.rows.length) continue;
      const lift = clamp(1 - (r * s - y) / 220, 0.25, 1), w = pixelSnap(b.w * 0.95 * lift); ctx.globalAlpha = 0.5 * lift; ctx.fillRect(pixelSnap(x - w), r * s, w * 2, 2); ctx.fillRect(pixelSnap(x - w * 0.7), r * s + 2, pixelSnap(w * 1.4), 2); }
    ctx.globalAlpha = 1;
  },
  drawWet(ctx) { // 떠오르는 불티. 작고 어두워서 공격의 번뜩임과 헷갈리지 않는다
    if (!this.theme.ember) return; ctx.save();
    for (const e of this.embers) { ctx.globalAlpha = Math.min(0.75, e.life) * (0.45 + 0.4 * e.deep); ctx.fillStyle = e.deep > 0.6 ? '#d98544' : '#a04a2c'; ctx.fillRect(pixelSnap(e.x), pixelSnap(e.y), 2, e.deep > 0.85 ? 4 : 2); } ctx.restore();
  },
  drawForeground() {},
  drawVignette(ctx) { Scenery.drawVignette(ctx); },
  dress(body, draw) { PixelSprite.rim = { moon: this.theme.rim, near: null }; try { draw(); } finally { PixelSprite.rim = null; } }
};
