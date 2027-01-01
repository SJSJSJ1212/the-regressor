// 배경과 지형 그림: 비가 그치지 않는 밤, 무너진 부산. 거리와 빛과 비는 game/rain/의 파일이 나눠 맡고 여기서 순서대로 그린다
const Scenery = {
  // 배경은 시작할 때 한 번만 그려 두고 매 프레임 복사한다 (성능)
  init(viewW, viewH, map) {
    this.w = viewW; this.h = viewH;
    this.sky = this.layer(viewW, viewH, c => this.paintSky(c));
    this.far = this.layer(1600, viewH, c => { this.paintBridge(c); this.paintCity(c, 7, '#638999', 190, 150, null); });
    this.near = this.layer(1600, viewH, c => this.paintCity(c, 23, '#3f6478', 190, 180, '#f3c98b'));
    const make = (w, h, paint) => this.layer(w, h, paint);
    Street.init(map); Lights.init(Street.props);
    Street.paint(make); Lights.paint(make); Weather.paint(make, viewW, viewH);
    this.loadArt(); // 부산 폐허 배경 그림. 불러오기 전이나 실패하면 위에서 코드로 그린 배경을 쓴다
  },
  layer(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    // 그래픽 장치가 초기화되면 캔버스의 그림이 통째로 사라진다. 한 번만 그리는 배경은
    // 일반 메모리에 두고(willReadFrequently), 그래도 사라지면 다시 그린다
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    paint(ctx);
    canvas.addEventListener('contextrestored', () => paint(ctx));
    canvas.top = this.firstRow(ctx, w, h); // 이 줄 위는 투명하다. 그릴 때 건너뛴다
    return canvas;
  },
  // 처음으로 그림이 있는 줄 (전부 투명하면 h). 하늘 위쪽이 빈 건물 층을 매 프레임 복사하지 않기 위해
  firstRow(ctx, w, h) {
    let px;
    try { px = ctx.getImageData(0, 0, w, h).data; } catch { return 0; } // 읽을 수 없으면 건너뛰지 않고 전부 그린다
    if (!px) return 0;
    for (let i = 3; i < px.length; i += 4) if (px[i]) return Math.floor(i / 4 / w);
    return h;
  },
  // 같은 씨앗이면 항상 같은 무작위 수열
  random(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; },

  paintSky(c) {
    const g = c.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, '#1f3f57'); g.addColorStop(0.5, '#6b99a3'); g.addColorStop(0.85, '#e9c9a6');
    c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);
    // 깨진 시계
    c.save();
    c.translate(890, 235);
    c.strokeStyle = 'rgba(240,247,240,.5)'; c.lineCap = 'round';
    c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 165, -0.9, 4.6); c.stroke();
    c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 146, -0.6, 4.4); c.stroke();
    for (let i = 0; i < 12; i++) {
      if (i === 1) continue; // 떨어져 나간 눈금
      const a = i * Math.PI / 6 - Math.PI / 2, r = i % 3 ? 130 : 118;
      c.lineWidth = i % 3 ? 3 : 6;
      c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * 138, Math.sin(a) * 138); c.stroke();
    }
    c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(-52, -48); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(38, -102); c.stroke();
    c.fillStyle = 'rgba(240,247,240,.5)'; // 떨어진 조각
    [[128, -132, 9], [160, -112, 6], [149, -158, 5], [186, -146, 4]].forEach(([x, y, r]) => {
      c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y - r * 1.5); c.lineTo(x + r, y + r * 0.4); c.fill();
    });
    c.restore();
  },
  // 끊어진 광안대교: 부산이었던 곳
  paintBridge(c) {
    const deck = this.h - 330, top = deck - 150, color = '#7fa3ad';
    c.strokeStyle = c.fillStyle = color; c.lineCap = 'round';
    for (const [x0, broken] of [[120, false], [900, true]]) {
      const [a, b] = [x0 + 130, x0 + 470]; // 두 주탑
      c.fillRect(x0, deck, broken ? 330 : 600, 9); c.fillRect(x0, deck + 20, broken ? 300 : 600, 5);
      if (broken) { c.save(); c.translate(x0 + 330, deck); c.rotate(0.5); c.fillRect(0, 0, 90, 9); c.restore(); c.fillRect(b - 20, deck + 4, 150, 9); }
      for (const x of [a, b]) { c.fillRect(x - 7, broken && x === b ? top + 60 : top, 14, this.h); }
      c.lineWidth = 3;
      const cable = (x1, y1, x2, y2, sag) => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, sag, x2, y2); c.stroke(); };
      cable(x0, deck, a, top, deck - 40);
      if (!broken) { cable(a, top, b, top, deck + 90); cable(b, top, x0 + 600, deck, deck - 40); } else cable(a, top, a + 120, deck + 90, top + 40); // 끊어져 늘어진 줄
      c.lineWidth = 1.2;
      for (let k = 1; k < 12 && !broken; k++) { const t = k / 12, x = lerp(a, b, t), y = (1 - t) ** 2 * top + 2 * t * (1 - t) * (deck + 90) + t * t * top; c.beginPath(); c.moveTo(x, y); c.lineTo(x, deck); c.stroke(); }
    }
  },
  paintCity(c, seed, color, minH, extraH, windowColor) {
    const rnd = this.random(seed);
    for (let x = 0; x < 1600;) {
      const w = Math.min(60 + rnd() * 90, 1600 - x), h = minH + rnd() * extraH, y = this.h - h;
      c.fillStyle = color; c.fillRect(x, y, w + 1, h);
      if (rnd() < 0.4) c.fillRect(x + w * 0.4, y - 26, 3, 26);               // 안테나
      else if (rnd() < 0.4) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w / 2, y - 42); c.lineTo(x + w, y); c.fill(); } // 첨탑
      for (let wy = y + 16; windowColor && wy < this.h - 20; wy += 22) {
        for (let wx = x + 12; wx < x + w - 14; wx += 18) {
          if (rnd() > 0.16) continue;
          c.fillStyle = windowColor; c.fillRect(wx, wy, 7, 10);
        }
      }
      x += w;
    }
  },
  // 비 오는 밤의 배경 그림 (tools/backgrounds/make_rain.py가 만든다). 한 화면은 640x360점이고, 점 하나는 캐릭터와 같은 2칸이다.
  // 층은 먼 것부터 차례로 그린다. 서로 얽히지 않으므로 하나만 빼거나 다른 맵에 가져다 써도 된다.
  // parallax, vertical: 카메라를 따라가는 비율(가로, 세로). top: 그림이 시작되는 줄. drift: 스스로 흐르는 속도. at: 이어 붙이지 않고 이 자리에 한 번만
  artConfig: {
    scale: 2, dir: 'assets/backgrounds/busan_rain/',
    back: [
      { name: 'sky', file: '01_sky.png', parallax: 0, vertical: 0 },
      { name: 'moon', file: '02_moon.png', parallax: 0, vertical: 0, top: 33, at: [630, -150] }, // 빛의 방향이 바뀌지 않게 언제나 오른쪽 위에 있다
      { name: 'clouds', file: '03_clouds.png', parallax: 0.02, vertical: 0, top: 41, drift: 4 },
      { name: 'mountains', file: '04_mountains.png', parallax: 0.05, vertical: 0.05, top: 110 },
      { name: 'farCity', file: '05_far_city.png', parallax: 0.1, vertical: 0.1, top: 72 },
      { name: 'fogFar', fog: { y: 400, speed: 5, alpha: 0.7 }, parallax: 0.14, vertical: 0.1 },
      { name: 'midBuildings', file: '06_mid_buildings.png', parallax: 0.2, vertical: 0.2, top: 126 },
      { name: 'rainFar', rain: 0 },
      { name: 'street', file: '07_street.png', parallax: 0.34, vertical: 0.34, top: 110 },
      { name: 'fogNear', fog: { y: 436, speed: 12, alpha: 0.75 }, parallax: 0.42, vertical: 0.34 },
      { name: 'wires', file: '09_wires.png', parallax: 0.5, vertical: 0.5, top: 92 },
      { name: 'poles', file: '08_poles.png', parallax: 0.5, vertical: 0.5, top: 84 },
      { name: 'near', file: '10_near.png', parallax: 0.6, vertical: 0.6, top: 145 },
      { name: 'rainMid', rain: 1 }
    ],
    front: { name: 'front', file: '11_front.png', parallax: 1.25, vertical: 1, top: 335 } // 땅 위에 얹히는 잔해와 풀. 캐릭터의 발보다 아래에 있다
  },
  // 잠시 끌 층의 이름. 위의 이름과 'ground', 'grass', 'lights', 'rainNear', 'reflection'을 넣을 수 있다 (예: Scenery.hidden.add('rainNear'))
  hidden: new Set(),
  art: null, seen: 720, // seen: 배경이 보이는 맨 아래(화면 y). 땅에 가려질 줄은 그리지 않는다
  loadArt() {
    if (typeof Image === 'undefined') return; // 브라우저가 아니면(자동 테스트) 건너뜀
    const { dir, back, front } = this.artConfig;
    const load = l => l.file ? new Promise((ok, fail) => { const image = new Image(); image.onload = () => ok({ ...l, image }); image.onerror = fail; image.src = dir + l.file; }) : l;
    Promise.all([...back, front].map(load)).then(all => { this.art = { back: all.slice(0, -1), front: all[all.length - 1] }; }).catch(() => { this.art = null; });
  },
  // 그림 한 장을 가로로 이어 붙여 그린다. 점 하나(scale칸) 단위로 움직여서 번지거나 일렁이지 않고, 화면에 보이는 만큼만 복사한다
  drawArtLayer(ctx, l, camX, drop) {
    const s = this.artConfig.scale, { image } = l, top = l.top ?? 0, snap = v => Math.round(v / s) * s, [x0, y0] = l.at ?? [0, 0];
    const y = snap(y0 + drop * l.vertical) + top * s, rows = Math.min(image.height - top, Math.ceil((this.seen - y) / s)); if (rows <= 0) return;
    const scroll = Math.floor((camX * l.parallax + (l.drift && !this.calm ? Weather.time * l.drift : 0)) / s);
    if (l.at) { ctx.drawImage(image, 0, top, image.width, rows, x0 - scroll * s, y, image.width * s, rows * s); return; }
    for (let x = 0, from = scroll % image.width; x * s < this.w; from = 0) { const n = Math.min(image.width - from, this.w / s - x); ctx.drawImage(image, from, top, n, rows, x * s, y, n * s, rows * s); x += n; }
  },
  drawBackground(ctx, camX, camY, map) {
    ctx.fillStyle = '#131d2a'; ctx.fillRect(0, 0, this.w, this.h); // 배경 그림이 없어도 이전 화면은 반드시 지운다
    if (this.art) {
      const drop = map.height - this.h - camY;
      this.seen = map === Street.map && Street.covers(camX, this.w) ? Math.min(this.h, Street.road - camY + 2) : this.h;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      for (const l of this.art.back) {
        if (this.hidden.has(l.name)) continue;
        if (l.image) this.drawArtLayer(ctx, l, camX, drop);
        else if (l.fog) Weather.drawMist(ctx, camX, l.fog.y + drop * l.vertical, l.parallax, l.fog.speed, l.fog.alpha);
        else Weather.drawFar(ctx, camX, camY, l.rain);
      }
      ctx.restore();
      return;
    }
    if (ArtStyle.pixel) return; // 그림을 불러오는 짧은 동안에는 단색만. 아래의 매끈한 그림은 기존 스타일의 것이다
    ctx.drawImage(this.sky, 0, 0);
    const drop = map.height - this.h - camY; // 카메라가 올라간 만큼 건물이 내려간다
    this.repeat(ctx, this.far, camX * 0.12, drop * 0.12);
    this.repeat(ctx, this.near, camX * 0.3, drop * 0.3);
  },
  // 맨 앞 그림: 화면 맨 아래 바닥 쪽에만 있어서 캐릭터를 가리지 않는다
  drawForeground(ctx, camX, camY, map) {
    if (!this.art || this.hidden.has('front')) return;
    ctx.save(); ctx.imageSmoothingEnabled = false; this.seen = this.h;
    this.drawArtLayer(ctx, this.art.front, camX, map.height - this.h - camY);
    ctx.restore();
  },
  // 가로로 이어 붙여 그린다. 위쪽 빈 줄(image.top)은 복사하지 않는다
  repeat(ctx, image, scroll, y) {
    const top = image.top || 0, rows = image.height - top;
    if (rows <= 0) return;
    for (let x = -(scroll % image.width); x < this.w; x += image.width) ctx.drawImage(image, 0, top, image.width, rows, x, y + top, image.width, rows);
  },

  // ---- 지형, 빛, 비. 아래 함수들은 main.js의 render가 이 순서로 부른다 ----
  calm: false, // 움직임 줄이기를 켠 사용자: 깜빡임과 흔들림을 멈춘다
  update(dt, camera, bodies) {
    Weather.update(dt, camera.x, camera.y, bodies);
    Lights.update(Weather.time, this.calm);
  },
  // 지형과 소품은 미리 그려 둔 그림을 붙이기만 한다
  drawTiles(ctx, map, camX, camY) {
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (!this.hidden.has('ground')) Street.draw(ctx, camX, camY, this.w, this.h);
    if (!this.hidden.has('grass')) Street.drawMoving(ctx, camX, this.w, Weather.time, this.calm);
    if (!this.hidden.has('lights')) Lights.draw(ctx, camX, this.w);
    ctx.restore();
  },
  dress(body, draw) { Lights.dress(body, draw); },
  clear() { Weather.clear(); },
  drawShadows(ctx, bodies, map) { Lights.drawShadows(ctx, bodies, map); },
  // 몸을 다 그린 뒤, 공격 궤적과 예고보다 먼저. 비와 물이 전투 신호를 가리지 않는다
  drawWet(ctx, canvas, camX, camY) {
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(camX, camY);
    if (!this.hidden.has('reflection')) Weather.drawReflection(ctx, canvas, camX, camY);
    ctx.restore();
    Weather.drawRipples(ctx); Weather.drawNear(ctx, !this.hidden.has('rainNear'));
  },
  drawVignette(ctx) { if (!Weather.vignette) return; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(Weather.vignette, 0, 0, this.w, this.h); ctx.restore(); }
};
