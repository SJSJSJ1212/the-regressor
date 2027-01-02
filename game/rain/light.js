// 빛과 그림자. 빛은 두 가지뿐이다.
//   달빛: 언제나 오른쪽 위에서 온다. 윗면과 오른쪽 면이 밝고 왼쪽 면은 어둡다 (배경 그림도 같은 규칙)
//   불빛: 가로등, 간판, 형광등. 시작할 때 땅과 벽과 소품의 점에 한 번 스며들게 하고(bake), 매 프레임에는 비에 번진 옅은 빛만 얹는다
//   at: 소품의 위치에서 빛까지의 거리, reach: 몸에 빛이 닿는 가로 거리, strength: 세기(0~1)
const LIGHTS = {
  lamp: { color: [255, 182, 98], reach: 250, strength: 0.85, at: p => [p.x + p.side * 42, p.y - 198], sheet: 'lamp', flicker: 0.05, warm: true },
  neon: { color: [88, 176, 186], reach: 150, strength: 0.45, at: p => [p.x + 24, p.y - 148], sheet: 'glow', flicker: 0.1 },
  alarm: { color: [186, 58, 56], reach: 110, strength: 0.25, at: p => [p.x, p.y - 200], sheet: 'small', blink: 2.6 },
  tube: { color: [178, 198, 190], reach: 200, strength: 0.55, at: p => [p.x, p.y + 10], sheet: 'tube', flicker: 0.12 }
};
const RED_NEON = [178, 70, 74]; // 붉은 네온은 공격 예고의 붉은빛보다 어둡고 탁하게
const MOON = { color: [200, 224, 238], rim: 0.9, side: 1 };  // side: 달이 있는 쪽(1 오른쪽). 모든 몸의 윗면과 그쪽 가장자리를 비춰 어두운 배경과 나눈다

const Lights = {
  list: [], sheets: {},
  init(props) {
    this.list = props.filter(p => LIGHTS[p.kind]).map((p, i) => {
      const kind = LIGHTS[p.kind], side = p.side ?? 1, [x, y] = kind.at({ ...p, side });
      return { ...kind, kind: p.kind, x, y, ground: p.floor ?? p.y, color: p.color === 'red' ? RED_NEON : kind.color, seed: i * 1.7, level: 1 };
    });
  },
  // 비에 번진 빛: 등 둘레의 빛무리와 아주 옅은 빛기둥. 흩뿌린 점 없이 여러 단계로 사그라진다
  paint(makeLayer) {
    const circle = (w, h, k) => (x, y) => k * Math.max(0, 1 - Math.hypot(x / w, y / h) * 2) ** 2;
    const shapes = {
      lamp: [230, 146, (x, y) => {
        const d = y + 73 - 36, wide = 9 + d * 0.8, cone = d < 0 ? 0 : 0.17 * (1 - d / 112) * Math.max(0, 1 - Math.abs(x) / wide) ** 0.8;
        return Math.max(0, cone) + 0.2 * Math.max(0, 1 - Math.hypot(x, d) / 36) ** 2 + 0.34 * Math.max(0, 1 - Math.hypot(x / 1.5, d) / 9) ** 1.5;
      }],
      glow: [110, 120, circle(110, 120, 0.2)], small: [44, 44, circle(44, 44, 0.34)],
      tube: [150, 74, (x, y) => { const d = y + 37; return 0.1 * (1 - d / 74) * Math.max(0, 1 - Math.abs(x) / (16 + d * 0.9)) ** 1.4; }]
    };
    for (const l of this.list) {
      const id = `${l.sheet}-${l.color}`; if (this.sheets[id]) continue;
      const [w, h, f] = shapes[l.sheet], [r, g, b] = l.color;
      this.sheets[id] = makeLayer(w, h, ctx => {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.round(f(x - w / 2 + 0.5, y - h / 2 + 0.5) * 90) / 90; if (a > 0) { ctx.fillStyle = `rgba(${r},${g},${b},${a})`; ctx.fillRect(x, y, 1, 1); } }
      });
    }
  },
  // 미리 그린 거리 한 장(왼쪽 끝이 ox점)에 불빛을 스며들게 한다. 점의 원래 색에 곱하므로 어두운 것은 어두운 채로 남는다
  //   바로 비추는 빛은 땅 윗면에서 가장 밝고, 땅속으로 몇 점 만에 사라진다. 땅에서 되비친 빛은 벽과 소품의 아래쪽을 은은하게 밝힌다
  bake(ctx, ox, w, h) {
    const near = this.list.filter(l => !l.blink && Math.abs(l.x / 2 - ox - w / 2) < w / 2 + 130); if (!near.length) return;
    const image = ctx.getImageData(0, 0, w, h), { data } = image, t = Street.map.size / 2, glow = new Float32Array(w * h * 3);
    for (const l of near) {
      const lx = l.x / 2, ly = Math.round(l.y / 2), foot = l.ground / 2, down = l.sheet === 'lamp' || l.sheet === 'tube', far = down ? 126 : 62;
      for (let x = Math.max(0, Math.floor(lx - far - ox)); x < Math.min(w, lx + far - ox); x++) {
        const dx = Math.abs(x + ox + 0.5 - lx), c = Math.floor((x + ox) / t), g = (Street.ground[c] ?? 9999) / 2, inside = Street.sheltered(c);
        if (l.sheet === 'tube' && !inside) continue;
        for (let y = Math.max(0, ly - (down ? 3 : 62)); y < Math.min(h, foot + (g === foot ? 46 : 12)); y++) {
          const i = y * w + x; if (!data[i * 4 + 3]) continue;
          const dy = y - ly, deep = y - g; let k;
          if (down) { const wide = 12 + Math.max(0, dy) * 1.12; k = Math.max(0, 1 - dx / wide) ** (inside ? 1.5 : 1) * (inside ? 0.9 : 1.6) / (1 + ((dx * dx + dy * dy) / 8100)); }
          else k = Math.max(0, 1 - Math.hypot(dx, dy) / 62) ** 1.6 * 0.5;
          if (deep >= 0) k *= (deep < 2 ? 1.8 : 1.9) * Math.exp(-deep / 9);                                                                 // 땅: 윗면이 등을 마주 본다
          else if (down && foot - y < 30) k += 0.34 * Math.max(0, 1 - dx / 74) * (1 - (foot - y) / 30);                                       // 되비친 빛
          if (down && deep > 2 && deep < 22 && g === foot) { const wave = (y * 7 + Math.floor(lx)) % 5; if (dx < 2 + wave && y % 3) k += 0.5 * (1 - deep / 22); } // 젖은 길에 비친 등: 끊긴 세로 줄
          if (k > 0.02) { k = Math.round(k * 22) / 22; for (let n = 0; n < 3; n++) glow[i * 3 + n] += k * l.color[n] / 255; }
        }
      }
    }
    for (let i = 0; i < w * h; i++) for (let n = 0; n < 3; n++) { const k = glow[i * 3 + n]; if (k) data[i * 4 + n] = Math.min(235, data[i * 4 + n] * (1 + k * 1.15) + k * 17); }
    ctx.putImageData(image, 0, 0);
  },
  // 이 자리의 빗방울이 등불 안에 있는가
  warms(x, y) { return this.list.some(l => { const d = y - l.y; return l.warm && d > -8 && d < 190 && Math.abs(x - l.x) < 16 + d * 0.7; }); },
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
      const image = this.sheets[`${l.sheet}-${l.color}`]; if (!image) continue;
      const w = image.width * 2, h = image.height * 2, top = l.sheet === 'lamp' ? l.y - 72 : l.sheet === 'tube' ? l.y : l.y - h / 2;
      ctx.globalAlpha = l.level; ctx.drawImage(image, pixelSnap(l.x - w / 2), pixelSnap(top), w, h);
      if (l.blink) { ctx.fillStyle = 'rgb(150,52,50)'; ctx.fillRect(pixelSnap(l.x) - 4, pixelSnap(l.y) - 6, 8, 8); }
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
      const ground = b.stairs ? y : r * s, lift = clamp(1 - (ground - y) / 220, 0, 1), thin = b.stairs || map.isPlatform(c, r), wide = b.w * 0.9;
      const cast = (dx, long, alpha) => {
        ctx.globalAlpha = alpha * lift;
        for (let i = 0; i < (thin ? 2 : 6); i++) { const at = dx + long * i / 5, w = wide * (1 - i * 0.07) * (0.6 + 0.4 * lift), a = pixelSnap(x + at - w / 2), z = pixelSnap(x + at + w / 2);
          const from = b.stairs ? a : Math.max(a, this.edge(map, c, r, -1)), to = b.stairs ? z : Math.min(z, this.edge(map, c, r, 1)); if (to > from) ctx.fillRect(from, ground + i * 2, to - from, 2); }
      };
      cast(0, -14 * MOON.side, 0.4);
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
const RIM_MARKS = []; // 가장자리를 적어 두는 자리. 매 장 돌려 쓴다
PixelSprite.prototype.light = function ({ moon, near }, facing) {
  const { data, w, x0, x1, y0, y1 } = this, moonSide = (moon.side ?? 1) * (facing < 0 ? -1 : 1), side = near ? (near.dx > 0 ? -1 : 1) * (facing < 0 ? -1 : 1) : 0;
  const mix = (i, [r, g, b], k) => { const c = data[i], cr = c & 255, cg = c >> 8 & 255, cb = c >> 16 & 255; data[i] = (0xff000000 | (cb + (b - cb) * k) << 16 | (cg + (g - cg) * k) << 8 | (cr + (r - cr) * k)) >>> 0; };
  const marks = RIM_MARKS; let n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x; if (!data[i]) continue;
    if (!data[i - w]) { marks[n++] = i; marks[n++] = 0; } else if (!data[i + moonSide]) { marks[n++] = i; marks[n++] = 1; } else if (!data[i - moonSide]) { marks[n++] = i; marks[n++] = 4; }
    if (side && !data[i + side]) { marks[n++] = i; marks[n++] = 2; marks[n++] = i - side; marks[n++] = 3; }
  }
  for (let k = 0; k < n; k += 2) { const i = marks[k], how = marks[k + 1]; if (!data[i]) continue;
    if (how === 0) mix(i, moon.color, moon.rim); else if (how === 1) mix(i, moon.color, moon.rim * 0.8); else if (how === 4) mix(i, moon.color, moon.rim * 0.34); else mix(i, near.color, Math.min(1, near.amount * (how === 2 ? 0.9 : 0.4))); }
};
