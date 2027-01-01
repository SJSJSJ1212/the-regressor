// 비, 물 튀김, 안개. 게임의 시간으로 흐르므로 슬로우모션과 히트스톱에서는 빗방울도 함께 느려진다
// 비는 세 겹이다. 멀수록 가늘고 짧고 느리고 흐리다. 먼 비와 중간 비는 건물 사이에, 가까운 비는 캐릭터 앞에 내린다
const RAIN = {
  near: 52,          // 가까운 빗방울의 수. 캐릭터 앞을 지나므로 적고 옅게
  nearAlpha: 0.3,
  far: [{ count: 250, long: 4, color: [104, 130, 150], alpha: 0.26, speed: 560, follow: 0.15 }, { count: 105, long: 9, color: [134, 162, 182], alpha: 0.34, speed: 880, follow: 0.5 }],
  slant: 0.2,        // 바람에 기운 정도
  splashes: 46,      // 1초에 화면 안의 바닥에서 튀는 수
  ripples: 9         // 1초에 웅덩이에 생기는 물결 수
};

const Weather = {
  time: 0, drops: [], bits: [], rings: [], far: [], mist: null, due: 0, dueRing: 0, paces: new WeakMap(),
  paint(makeLayer, w, h) { // 화면 크기의 빗줄기 그림. 위아래와 좌우로 이어진다
    this.w = w; this.h = h; const pw = w / 2, ph = h / 2;
    this.far = RAIN.far.map((f, k) => makeLayer(pw, ph, ctx => {
      const r = Props.random(41 + k), tail = f.color.join();
      for (let i = 0; i < f.count; i++) { const x = Math.floor(r() * pw), y = Math.floor(r() * ph), n = f.long + Math.floor(r() * 4), deep = f.alpha * (0.5 + 0.5 * r());
        for (let j = 0; j < n; j++) { ctx.fillStyle = `rgba(${tail},${deep * (0.25 + 0.75 * (j + 1) / n)})`; ctx.fillRect((x - Math.floor(j * RAIN.slant) + pw) % pw, (y + j) % ph, 1, 1); } } // 아래(머리)가 밝고 꼬리는 흐리다
    }));
    this.mist = makeLayer(pw, 90, ctx => { // 땅 가까이에 깔린 안개. 가로로 이어지고, 점을 흩뿌리지 않고 여러 단계로 옅어진다
      for (let y = 0; y < 90; y++) for (let x = 0; x < pw; x += 2) {
        const u = x / pw * Math.PI * 2, n = 0.5 + 0.2 * Math.sin(u * 2 + y * 0.05) + 0.14 * Math.sin(u * 5 - y * 0.08 + 1) + 0.08 * Math.sin(u * 9 + y * 0.13);
        const a = Math.round(n * Math.sin(Math.PI * Math.min(1, y / 86)) ** 1.5 * 32) / 32 * 0.36;
        if (a > 0) { ctx.fillStyle = `rgba(66,90,108,${a})`; ctx.fillRect(x, y, 2, 1); }
      }
    });
    this.vignette = makeLayer(pw, ph, ctx => { // 화면 구석을 눌러 가운데의 싸움으로 눈을 모은다
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const d = Math.hypot((x / pw - 0.5) * 1.5, (y / ph - 0.56) * 1.3), a = Math.round(clamp((d - 0.5) * 1.2, 0, 0.45) * 60) / 60; if (a > 0) { ctx.fillStyle = `rgba(3,6,12,${a})`; ctx.fillRect(x, y, 1, 1); } }
    });
  },
  roofAt(x) { const s = Street.map.size, c = Math.floor(x / s); return c < 0 || c >= Street.roof.length ? 0 : Street.roof[c]; },
  clear() { this.bits = []; this.rings = []; },

  update(dt, camX, camY, bodies = []) {
    this.time += dt; if (!this.w) return;
    const { w, h } = this, map = Street.map;
    while (this.drops.length < RAIN.near) this.drops.push({ x: camX + Math.random() * w, y: camY + Math.random() * h, v: 1150 + Math.random() * 350, n: 9 + Math.floor(Math.random() * 8) });
    for (const d of this.drops) {
      d.y += d.v * dt; d.x -= d.v * RAIN.slant * dt;
      if (d.x < camX) d.x += w; else if (d.x > camX + w) d.x -= w; // 카메라를 따라 화면을 감싼다
      if (d.y - d.n * 2 > camY + h || d.y - d.v * dt > this.roofAt(d.x) || d.y < camY - 200) { d.y = camY - Math.random() * 120; d.x = camX + Math.random() * w; }
    }
    for (this.due += dt * RAIN.splashes; this.due > 0; this.due--) { // 바닥과 지붕에서 튀는 빗방울
      const x = camX + Math.random() * w, y = this.roofAt(x); if (y < map.height && y > camY && y < camY + h && !Street.inPuddle(x, y)) this.splash(x, y, 1, 45);
    }
    const pools = Street.puddles.filter(p => p.x + p.w > camX && p.x < camX + w);
    for (this.dueRing += dt * RAIN.ripples * pools.length / 2; this.dueRing > 0; this.dueRing--) {
      const p = pools[Math.floor(Math.random() * pools.length)]; if (!p) break;
      const k = Math.random(), x = p.x + p.w * (0.15 + 0.7 * Math.random()); this.ripple(x, Street.road + 3 + k * 9, 6 + k * 7); if (k < 0.5) this.splash(x, Street.road + 2, 1, 70);
    }
    for (const b of bodies) this.tread(b);
    for (const p of this.bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt; } this.bits = this.bits.filter(p => p.life > 0 && p.y < p.floor);
    for (const r of this.rings) r.life -= dt; this.rings = this.rings.filter(r => r.life > 0);
  },
  // 젖은 땅을 밟은 발: 움직인 거리만큼 물이 튄다. 웅덩이에서는 더 크게
  tread(b) {
    const { x, y } = b.origin, last = this.paces.get(b), now = { x, grounded: b.grounded, walked: 0 };
    this.paces.set(b, now); if (!last || b.state === 'dead' || b.dead || b.absent) return;
    const moved = Math.abs(x - last.x), landed = b.grounded && !last.grounded; if (moved > 200) return;
    now.walked = b.grounded ? last.walked + moved : last.walked;
    if (!landed && now.walked < 46) return;
    now.walked = 0; if (!b.grounded || this.roofAt(x) < y - 10) return; // 천장 밑은 말라 있다
    const wet = Street.inPuddle(x, y), count = (wet ? 7 : 3) + (landed ? 5 : 0), dir = Math.sign(x - last.x);
    this.splash(x - dir * 6, y + (wet ? 2 : 0), count, wet || landed ? 130 : 80, -dir * 30);
    if (wet) { this.ripple(x, y + 5, 16); this.ripple(x - dir * 10, y + 9, 10); }
  },
  splash(x, y, count, power, push = 0) {
    if (this.bits.length > 130) return;
    for (let i = 0; i < count * 2; i++) this.bits.push({ x, y: y - 2, vx: (Math.random() - 0.5) * power * 1.4 + push, vy: -power * (0.5 + Math.random() * 0.7), life: 0.3, floor: y + 1 });
  },
  ripple(x, y, size) { if (this.rings.length < 40) this.rings.push({ x, y, size, life: 0.42 }); },

  drawFar(ctx, camX, camY, index) { // 먼 빗줄기: 그림 한 장을 밀어 내린다
    const image = this.far[index], f = RAIN.far[index]; if (!image) return;
    const { w, h } = this, mod = (v, n) => pixelSnap(((v % n) + n) % n), x = mod(-this.time * f.speed * RAIN.slant - camX * f.follow, w), y = mod(this.time * f.speed - camY * f.follow, h);
    for (const ox of [x - w, x]) for (const oy of [y - h, y]) ctx.drawImage(image, ox, oy, w, h);
  },
  drawMist(ctx, camX, y, follow, speed, alpha) {
    if (!this.mist) return;
    const x = pixelSnap(((-camX * follow - this.time * speed) % this.w + this.w) % this.w); ctx.globalAlpha = alpha;
    ctx.drawImage(this.mist, x - this.w, pixelSnap(y), this.w, 180); ctx.drawImage(this.mist, x, pixelSnap(y), this.w, 180); ctx.globalAlpha = 1;
  },
  drawNear(ctx, rain = true) { // 가까운 빗방울과 물 튀김 (맵 좌표). 등불 아래를 지나는 빗방울만 따뜻하게 빛난다
    ctx.save();
    if (rain) for (const [color, warm, part] of [['#9db6c6', false, 0], ['#9db6c6', false, 1], ['#e6bd84', true, 1]]) {
      ctx.globalAlpha = RAIN.nearAlpha * (part ? warm ? 1.5 : 1 : 0.4); ctx.fillStyle = color; ctx.beginPath();
      for (const d of this.drops) { if (part && Lights.warms(d.x, d.y) !== warm) continue;
        const roof = this.roofAt(d.x), head = d.n >> 1; for (let j = part ? 0 : head; j < (part ? head : d.n); j += 4) { const y = d.y - j * 2, tall = Math.min(4, (part ? head : d.n) - j) * 2; if (y < roof && y - tall < roof) ctx.rect(pixelSnap(d.x + j * 2 * RAIN.slant), pixelSnap(y - tall), 2, tall); } }
      ctx.fill();
    }
    ctx.fillStyle = '#a9c2d0'; ctx.globalAlpha = 0.55; ctx.beginPath(); for (const p of this.bits) ctx.rect(pixelSnap(p.x), pixelSnap(p.y), 2, 2); ctx.fill();
    ctx.restore();
  },
  drawRipples(ctx) {
    ctx.save(); ctx.fillStyle = '#b4cedb';
    for (const r of this.rings) { const t = 1 - r.life / 0.42, wide = pixelSnap(r.size * (0.3 + 0.9 * t)); ctx.globalAlpha = 0.42 * (1 - t); // 눌린 고리: 위아래 줄과 양 끝
      const x = pixelSnap(r.x), y = pixelSnap(r.y); ctx.fillRect(x - wide * 0.6, y - 2, wide * 1.2, 2); ctx.fillRect(x - wide, y, 2, 2); ctx.fillRect(x + wide, y, 2, 2); ctx.fillRect(x - wide * 0.6, y + 2, wide * 1.2, 2); }
    ctx.restore();
  },

  // 젖은 바닥에 비친 모습: 화면에 그려진 것을 뒤집어 바닥의 젖은 자리에만 옅게 얹는다
  mirror: null,
  drawReflection(ctx, canvas, camX, camY) {
    const y = Street.road - camY, { w } = this, k = canvas.width / w; if (!Street.mask || y >= this.h || y < 100) return;
    this.mirror ??= Object.assign(document.createElement('canvas'), { width: w / 2, height: 24 });
    const m = this.mirror.getContext('2d'); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, w / 2, 24); m.imageSmoothingEnabled = false;
    for (let j = 0; j < 24; j += 2) { const shake = Math.round(Math.sin(this.time * 2.6 + j * 0.9) * j / 12), from = y - (j + 2) * 4; m.drawImage(canvas, 0, from * k, w * k, 8 * k, shake, j, w / 2, 2); } // 세로로 반쯤 눌리고, 아래로 갈수록 일렁인다
    m.globalCompositeOperation = 'destination-in'; m.drawImage(Street.mask, Math.round(camX / 2), 0, w / 2, 24, 0, 0, w / 2, 24);
    ctx.drawImage(this.mirror, 0, y, w, 48);
  }
};
