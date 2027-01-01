// 포탈과 시간의 틈새. 모두 점으로 그린다. open 0(닫힘)~1(다 열림), time 초
const noiseAt = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const PORTAL_TONES = ['#2a5fc0', '#4b90e6', '#86c4ff', '#c8e8ff', '#ffffff'];
const Gates = {
  // 빛나는 포탈: 세로로 선 둥근 빛의 문. 푸른 소용돌이가 감겨 들고, 빛의 조각이 안으로 모여든다
  portal(ctx, x, y, open, time) {
    const rx = 44 * open, ry = 78 * open, cy = y - 84; if (rx < 3) return; ctx.save();
    for (const [grow, a] of [[1.9, 0.07], [1.5, 0.1], [1.22, 0.16]]) { ctx.globalAlpha = a; ctx.fillStyle = '#9fd0ff'; this.oval(ctx, x, cy, rx * grow, ry * grow); }
    ctx.globalAlpha = 1;
    for (let j = -pixelSnap(ry); j <= ry; j += 2) { const half = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)); if (half < 2) continue;
      const edge = pixelSnap(half + Math.sin(j * 0.16 + time * 5) * 2.4 + Math.sin(j * 0.41 - time * 7) * 1.6);
      for (let i = -edge; i < edge; i += 2) { // 가운데로 감겨 드는 소용돌이: 테두리는 희고, 안은 깊은 푸른빛, 한가운데는 눈부시다
        const u = (i + 1) / rx, v = j / ry, d = Math.hypot(u, v), swirl = Math.sin(Math.atan2(v, u) * 3 - d * 9 - time * 4.2), rim = 1 - Math.abs(i + 1) / Math.max(1, edge);
        const glow = rim < 0.09 || d > 0.93 ? 4 : clamp(Math.floor((1 - d) * 4.6 + swirl * 1.15 + 0.5), 0, 4); ctx.fillStyle = PORTAL_TONES[glow]; ctx.fillRect(pixelSnap(x) + i, pixelSnap(cy + j), 2, 2); } }
    for (let i = 0; i < 26; i++) { const t = (time * (0.35 + noiseAt(i, 1) * 0.4) + noiseAt(i, 2)) % 1, a = noiseAt(i, 3) * 6.283 + time * 0.9, d = 1.15 + 1.5 * (1 - t); ctx.globalAlpha = t * open; ctx.fillStyle = i % 3 ? '#bfe2ff' : '#ffffff'; ctx.fillRect(pixelSnap(x + Math.cos(a) * rx * d), pixelSnap(cy + Math.sin(a) * ry * d), 2, i % 4 ? 2 : 4); }
    ctx.globalAlpha = 0.28 * open; ctx.fillStyle = '#bfe2ff'; for (const [w, h] of [[150, 2], [110, 4], [64, 6]]) ctx.fillRect(pixelSnap(x - w / 2), y, w, h); // 바닥에 비친 빛
    ctx.restore();
  },
  oval(ctx, x, y, rx, ry) { for (let j = -pixelSnap(ry); j <= ry; j += 2) { const w = pixelSnap(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); ctx.fillRect(pixelSnap(x - w), pixelSnap(y + j), w * 2, 2); } },
  // 시간의 틈새: 허공이 세로로 찢어지고, 그 안에 멈춘 시계의 조각들이 거꾸로 돈다
  rift(ctx, x, y, open, time) {
    const tall = 220 * Math.min(1, open * 1.4), cy = y - 116, wide = 22 * open; if (tall < 6) return; ctx.save();
    const spine = j => Math.round((noiseAt(Math.floor((j + 200) / 14), 5) - 0.5) * 5) * 4 + Math.sin(j * 0.05 + time) * 2, half = j => Math.max(0, wide * (1 - (Math.abs(j) / (tall / 2)) ** 1.6) * (0.72 + 0.5 * noiseAt(Math.floor((j + 200) / 8), 8)));
    for (const [grow, a, color] of [[46, 0.05, '#5a8cff'], [30, 0.08, '#6fa4ff'], [16, 0.14, '#86c0ff']]) { ctx.globalAlpha = a * (0.85 + 0.15 * Math.sin(time * 3)); ctx.fillStyle = color; for (let j = -tall / 2; j < tall / 2; j += 2) { const w = half(j) + grow * (1 - Math.abs(j) / (tall / 2)); ctx.fillRect(pixelSnap(x + spine(j) - w), pixelSnap(cy + j), pixelSnap(w * 2), 2); } }
    ctx.globalAlpha = 1;
    for (let j = -tall / 2; j < tall / 2; j += 2) { const w = half(j), c = x + spine(j); if (w < 1) { ctx.fillStyle = '#cfe6ff'; ctx.fillRect(pixelSnap(c), pixelSnap(cy + j), 2, 2); continue; }
      for (const [k, color] of [[1, '#eaf6ff'], [0.78, '#7db4ff'], [0.58, '#2b4fa8'], [0.42, '#0d1534']]) { ctx.fillStyle = color; const r = pixelSnap(w * k); if (r > 0) ctx.fillRect(pixelSnap(c - r), pixelSnap(cy + j), r * 2, 2); } }
    for (let i = 0; i < 7; i++) { // 틈에서 번져 나온 금
      const from = (i - 3) * tall * 0.13, side = i % 2 ? 1 : -1; let px = x + spine(from) + side * half(from), py = cy + from; ctx.fillStyle = '#a9cfff'; ctx.globalAlpha = (0.35 + 0.35 * Math.sin(time * 2.4 + i * 2)) * open;
      for (let k = 0; k < 7; k++) { const dx = side * (5 + noiseAt(i, k) * 6), dy = (noiseAt(k, i + 20) - 0.5) * 14; Brush.line(ctx, { x1: px, y1: py, x2: px + dx, y2: py + dy }, 2, '#a9cfff', ctx.globalAlpha); px += dx; py += dy; } }
    const ring = 80, turn = -time * 0.5; ctx.globalAlpha = 0.75 * open; // 부서진 시계판: 열두 눈금과 두 바늘
    for (let i = 0; i < 12; i++) { if (i === 4 || i === 9) continue; const a = turn + i * Math.PI / 6, cx = Math.cos(a) * ring, sy = Math.sin(a) * ring * 1.15, float = Math.sin(time * 1.3 + i) * 3; ctx.fillStyle = i % 3 ? '#8fb8f0' : '#f2f8ff'; ctx.fillRect(pixelSnap(x + cx), pixelSnap(cy + sy + float), i % 3 ? 4 : 6, i % 3 ? 4 : 10); }
    for (const [long, speed, wd] of [[60, -1.4, 4], [38, -0.35, 6]]) Brush.line(ctx, { x1: x, y1: cy, x2: x + Math.sin(time * speed) * long, y2: cy - Math.cos(time * speed) * long }, wd, '#f2f8ff', 0.85 * open);
    for (let i = 0; i < 20; i++) { const t = (time * (0.12 + noiseAt(i, 1) * 0.2) + noiseAt(i, 2)) % 1; ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8 * open; ctx.fillStyle = '#cfe6ff'; ctx.fillRect(pixelSnap(x + (noiseAt(i, 4) - 0.5) * 170 * (1 - t * 0.6)), pixelSnap(y - t * 190), 2, 2); } // 떠오르는 빗방울
    ctx.globalAlpha = 0.3 * open; ctx.fillStyle = '#9cc6ff'; for (const [w, h] of [[120, 2], [80, 4], [40, 6]]) ctx.fillRect(pixelSnap(x - w / 2), y, w, h);
    ctx.restore();
  },
  draw(ctx, cinema) { const { gate } = cinema; if (gate) this[gate.kind](ctx, gate.x, gate.y, clamp((cinema.time - cinema.scene.gate.from) / 1.1, 0, 1), cinema.time); }
};
