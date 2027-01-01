// 빛과 그림자. 빛 그림은 시작할 때 한 번 만들고, 매 프레임에는 겹쳐 그리기만 한다.
//   at: 소품의 위치에서 빛까지의 거리, reach: 몸에 빛이 닿는 가로 거리, strength: 세기(0~1)
const LIGHTS = {
  lamp: { color: [255, 196, 112], reach: 250, strength: 0.85, at: p => [p.x + p.side * 42, p.y - 198], sheet: 'lamp', flicker: 0.05 },
  neon: { color: [96, 196, 206], reach: 190, strength: 0.6, at: p => [p.x + 24, p.y - 148], sheet: 'glow', flicker: 0.1 },
  alarm: { color: [196, 62, 62], reach: 120, strength: 0.3, at: p => [p.x, p.y - 200], sheet: 'small', blink: 2.6 },
  tube: { color: [176, 214, 216], reach: 200, strength: 0.6, at: p => [p.x, p.y + 10], sheet: 'tube', flicker: 0.12 }
};
const RED_NEON = [200, 78, 84]; // 붉은 네온은 공격 예고의 붉은빛보다 어둡고 탁하게
const MOON = { color: [200, 224, 238], rim: 0.85 };  // 달빛: 모든 몸의 윗면과 가장자리를 비춰 어두운 배경과 나눈다

const Lights = {
  list: [], sheets: {},
  init(props) {
    this.list = props.filter(p => LIGHTS[p.kind]).map((p, i) => {
      const kind = LIGHTS[p.kind], side = p.side ?? 1, [x, y] = kind.at({ ...p, side });
      return { ...kind, kind: p.kind, x, y, ground: p.y, color: p.color === 'red' ? RED_NEON : kind.color, seed: i * 1.7, level: 1 };
    });
  },
  paint(makeLayer) {
    const circle = (w, h, k) => (x, y) => k * Math.max(0, 1 - Math.hypot(x / w, y / h) * 2) ** 1.7;
    const shapes = {
      lamp: [230, 146, (x, y) => { // 등갓 아래로 퍼지는 빛기둥과 등 둘레의 빛무리
        const d = y + 73 - 36, wide = 8 + d * 0.78, cone = d < 0 ? 0 : 0.34 * (1 - d / 190) * Math.max(0, 1 - Math.abs(x) / wide) ** 0.75;
        return cone + 0.6 * Math.max(0, 1 - Math.hypot(x, d) / 34) ** 2;
      }],
      glow: [190, 170, circle(190, 170, 0.5)], small: [70, 70, circle(70, 70, 0.6)],
      tube: [170, 80, (x, y) => { const d = y + 40; return 0.42 * (1 - d / 84) * Math.max(0, 1 - Math.abs(x) / (16 + d * 0.9)) ** 0.8; }],
      pool: [190, 20, (x, y) => 0.6 * Math.max(0, 1 - Math.hypot(x / 92, (y + 10) / 19)) ** 1.1] // 바닥에 번지는 빛
    };
    const key = l => `${l.sheet}-${l.color}`;
    for (const l of this.list) for (const name of [l.sheet, 'pool']) {
      const id = name === 'pool' ? `pool-${l.color}` : key(l); if (this.sheets[id]) continue;
      const [w, h, f] = shapes[name], [r, g, b] = l.color;
      this.sheets[id] = makeLayer(w, h, ctx => { // 밝기를 열 단계로 끊고 경계만 점으로 섞는다
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const a = Math.floor(f(x - w / 2 + 0.5, y - h / 2 + 0.5) * 18 + BAYER[(y & 3) * 4 + (x & 3)] / 16) / 18;
          if (a > 0) { ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, a)})`; ctx.fillRect(x, y, 1, 1); }
        }
      });
    }
  },
  update(time, calm) {
    for (const l of this.list) { // 낡은 등: 대부분 가만히 있다가 아주 가끔 살짝 어두워진다
      const wave = Math.sin(time * 0.9 + l.seed * 5) + Math.sin(time * 0.37 + l.seed * 11);
      l.level = l.blink ? (calm ? 0.45 : 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(time * 6.283 / l.blink + l.seed)) ** 2) : 1 - (calm ? 0 : wave > 1.75 ? l.flicker * 3 : l.flicker * (0.5 + 0.5 * Math.sin(time * 2.3 + l.seed)));
    }
  },
  draw(ctx, camX, viewW) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of this.list) {
      if (l.x < camX - 240 || l.x > camX + viewW + 240) continue;
      const image = this.sheets[`${l.sheet}-${l.color}`], pool = this.sheets[`pool-${l.color}`]; if (!image) continue;
      const w = image.width * 2, h = image.height * 2, top = l.sheet === 'lamp' ? l.y - 72 : l.sheet === 'tube' ? l.y : l.y - h / 2;
      ctx.globalAlpha = l.level; ctx.drawImage(image, pixelSnap(l.x - w / 2), pixelSnap(top), w, h);
      if (l.blink) { ctx.fillStyle = 'rgb(170,60,58)'; ctx.fillRect(pixelSnap(l.x) - 4, pixelSnap(l.y) - 6, 8, 8); continue; }
      ctx.globalAlpha = l.level * l.strength; ctx.drawImage(pool, pixelSnap(l.x - 190), l.ground, 380, 40);
    }
    ctx.restore();
  },
  // 이 자리에 닿는 빛 { dx 빛에서 몸까지, amount, color }. 가까운 순서
  touching(x, y) {
    const out = [];
    for (const l of this.list) { const dx = x - l.x, near = 1 - Math.abs(dx) / l.reach; if (near > 0 && y > l.y && y < l.ground + 60) out.push({ dx, high: l.ground - l.y, amount: near * l.strength * l.level, color: l.color }); }
    return out.sort((a, b) => b.amount - a.amount);
  },
  // 발밑 그림자: 빛의 반대쪽으로 길어진다. 떠 있으면 작고 옅어진다
  drawShadows(ctx, bodies, map) {
    ctx.fillStyle = '#04070d';
    for (const b of bodies) {
      const { x, y } = b.origin, s = map.size, c = Math.floor(x / s); let r = Math.floor((y + 2) / s);
      while (r < map.rows.length && !map.isSolid(c, r) && !map.isPlatform(c, r)) r++;
      if (r >= map.rows.length) continue;
      const ground = r * s, lift = clamp(1 - (ground - y) / 220, 0, 1), thin = map.isPlatform(c, r), wide = b.w * 0.9;
      const cast = (dx, long, alpha) => {
        ctx.globalAlpha = alpha * lift;
        for (let i = 0; i < (thin ? 2 : 6); i++) { const at = dx + long * i / 5, w = wide * (1 - i * 0.07) * (0.6 + 0.4 * lift), a = pixelSnap(x + at - w / 2), z = pixelSnap(x + at + w / 2);
          const from = Math.max(a, this.edge(map, c, r, -1)), to = Math.min(z, this.edge(map, c, r, 1)); if (to > from) ctx.fillRect(from, ground + i * 2, to - from, 2); }
      };
      cast(0, 8, 0.4);
      for (const l of this.touching(x, y - 20).slice(0, 2)) cast(0, clamp(l.dx / l.high * 120, -90, 90), 0.62 * l.amount);
    }
    ctx.globalAlpha = 1;
  },
  edge(map, c, r, dir) { let n = c; while (Math.abs(n - c) < 3 && (map.isSolid(n + dir, r) || map.isPlatform(n + dir, r))) n += dir; return (dir < 0 ? n : n + 1) * map.size; },

  // 몸의 가장자리에 빛을 입힌다. 얼굴과 옷의 색은 그대로 두어 누구인지, 무엇을 하는지 잘 보이게 한다
  dress(body, draw) {
    const { x, y } = body.origin, [near] = this.touching(x, y - 20);
    PixelSprite.rim = { moon: MOON, near };
    try { draw(); } finally { PixelSprite.rim = null; }
  }
};

// 픽셀 그림을 화면에 붙이기 직전에 부른다 (sprite.js의 blit)
PixelSprite.prototype.light = function ({ moon, near }, facing) {
  const { data, w, x0, x1, y0, y1 } = this, side = near ? (near.dx > 0 ? -1 : 1) * (facing < 0 ? -1 : 1) : 0;
  const mix = (i, [r, g, b], k) => { const c = data[i], cr = c & 255, cg = c >> 8 & 255, cb = c >> 16 & 255; data[i] = (0xff000000 | (cb + (b - cb) * k) << 16 | (cg + (g - cg) * k) << 8 | (cr + (r - cr) * k)) >>> 0; };
  const marks = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x; if (!data[i]) continue;
    if (!data[i - w]) marks.push(i, 0); else if (!data[i - 1] || !data[i + 1]) marks.push(i, 1);
    if (side && !data[i + side]) marks.push(i, 2, i - side, 3);
  }
  for (let k = 0; k < marks.length; k += 2) { const i = marks[k], how = marks[k + 1]; if (!data[i]) continue;
    if (how === 0) mix(i, moon.color, moon.rim); else if (how === 1) mix(i, moon.color, moon.rim * 0.55); else mix(i, near.color, Math.min(1, near.amount * (how === 2 ? 0.95 : 0.5))); }
};
