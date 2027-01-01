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
  // 비 오는 밤의 배경 그림 (tools/backgrounds/make_rain.py가 만든다). 한 화면은 320x180 픽셀이고 scale배로 그린다
  // parallax: 카메라가 움직일 때 가로로 따라가는 비율, vertical: 카메라가 올라갈 때 내려가는 비율, y: 기준 세로 위치(px)
  // rain: 이 층 앞에 내리는 먼 비의 번호(RAIN.far), mist: 이 층 앞에 깔리는 안개 { y, speed, alpha }
  artConfig: {
    scale: 4, dir: 'assets/backgrounds/busan_rain/',
    back: [
      { file: '01_sky.png', parallax: 0.028, vertical: 0, y: 0 },
      { file: '02_skyline.png', parallax: 0.1, vertical: 0.1, y: 0 },
      { file: '03_ruins.png', parallax: 0.2, vertical: 0.2, y: -20, rain: 0 },
      { file: '04_street.png', parallax: 0.34, vertical: 0.34, y: -32, mist: { y: 424, speed: 9, alpha: 0.8 } }, // 도로 윗선이 바닥 타일 윗면(화면 y 576)과 만나게 올린다
      { file: '05_near.png', parallax: 0.6, vertical: 0.6, y: -32, rain: 1, mist: { y: 448, speed: 20, alpha: 0.9 } }
    ],
    front: { file: '06_front.png', parallax: 1.25, vertical: 1, y: 0 } // 바닥 타일 위에 얹히는 잔해. 캐릭터의 발보다 아래에 있다
  },
  art: null,
  loadArt() {
    if (typeof Image === 'undefined') return; // 브라우저가 아니면(자동 테스트) 건너뜀
    const { dir, back, front } = this.artConfig, all = [...back, front];
    Promise.all(all.map(l => new Promise((ok, fail) => { const img = new Image(); img.onload = () => ok(img); img.onerror = fail; img.src = dir + l.file; })))
      .then(imgs => { this.art = { back: back.map((l, i) => ({ ...l, image: imgs[i] })), front: { ...front, image: imgs[imgs.length - 1] } }; })
      .catch(() => { this.art = null; });
  },
  // 그림 한 장을 가로로 이어 붙여 그린다. 아트 픽셀(scale칸) 단위로 움직여서 번지거나 일렁이지 않는다
  drawArtLayer(ctx, l, camX, drop) {
    const s = this.artConfig.scale, w = l.image.width * s, h = l.image.height * s;
    const y = Math.round((l.y + drop * l.vertical) / s) * s, scroll = Math.floor(camX * l.parallax / s) * s;
    for (let x = -(scroll % w); x < this.w; x += w) ctx.drawImage(l.image, x, y, w, h);
  },
  drawBackground(ctx, camX, camY, map) {
    ctx.fillStyle = '#131d2a'; ctx.fillRect(0, 0, this.w, this.h); // 배경 그림이 없어도 이전 화면은 반드시 지운다
    if (this.art) {
      const drop = map.height - this.h - camY;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      for (const l of this.art.back) {
        this.drawArtLayer(ctx, l, camX, drop);
        if (l.rain !== undefined) Weather.drawFar(ctx, camX, camY, l.rain);
        if (l.mist) Weather.drawMist(ctx, camX, l.mist.y + drop * l.vertical, l.parallax, l.mist.speed, l.mist.alpha);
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
    if (!this.art) return;
    ctx.save(); ctx.imageSmoothingEnabled = false;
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
    Street.draw(ctx, camX, camY, this.w, this.h);
    Street.drawMoving(ctx, camX, this.w, Weather.time, this.calm);
    Lights.draw(ctx, camX, this.w);
    ctx.restore();
  },
  drawShadows(ctx, bodies, map) { Lights.drawShadows(ctx, bodies, map); },
  // 몸을 다 그린 뒤, 공격 궤적과 예고보다 먼저. 비와 물이 전투 신호를 가리지 않는다
  drawWet(ctx, canvas, camX, camY) {
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(camX, camY);
    Weather.drawReflection(ctx, canvas, camX, camY);
    ctx.restore();
    Weather.drawRipples(ctx); Weather.drawNear(ctx);
  },
  drawVignette(ctx) { if (!Weather.vignette) return; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(Weather.vignette, 0, 0, this.w, this.h); ctx.restore(); }
};
