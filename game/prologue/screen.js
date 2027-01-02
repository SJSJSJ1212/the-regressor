// 연출 장면(scenes.js)의 화면: 확대, 따뜻한 빛, 눈꺼풀, 암전, 위아래 검은 띠와 글
const SceneView = {
  // 주인공 뒤를 채우는 따뜻한 빛. 눈을 뜬 직후에는 이 빛 때문에 둘레가 보이지 않는다
  veil(ctx, cinema, { x, y }, camX, camY, w, h) {
    const k = cinema.value('veil'); if (k <= 0) return; ctx.save(); ctx.globalAlpha = Math.round(k * 20) / 20;
    ctx.fillStyle = '#e8b878'; ctx.fillRect(camX, camY, w, h);
    for (const [r, color] of [[250, '#f0c88c'], [180, '#f6d8a6'], [120, '#fbe7c4'], [72, '#fff4de']]) { ctx.fillStyle = color; Gates.oval(ctx, x + 14, y - 96, r * 1.25, r); } ctx.restore();
  },
  // 이미 그린 화면의 한 부분을 키운다. 배율이 커질수록 주인공의 얼굴로 다가간다
  zoom(ctx, canvas, cinema, sx, sy, w, h) {
    const z = cinema.value('zoom', 1); if (z <= 1.01) return;
    const cw = w / z, ch = h / z, k = clamp((z - 1) / 2, 0, 1), x = clamp(Math.round(sx - cw / 2), 0, w - cw), y = clamp(Math.round(sy - lerp(40, 66, k) - ch * 0.52 - (cinema.scene.rise ?? 0) * k * 2), 0, h - ch);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(canvas, x, y, cw, ch, 0, 0, w, h); ctx.restore();
  },
  draw(ctx, cinema, w, h) {
    const { scene, time } = cinema, fill = (color, a) => { if (a <= 0) return; ctx.globalAlpha = Math.round(Math.min(1, a) * 32) / 32; ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; };
    ctx.save();
    const red = cinema.value('red'); // 가장자리에서 두 겹으로 조여 온다
    if (red > 0) { Brush.veil(ctx, w, h, h * 0.3, w * 0.56, '74,6,16', Math.min(1, red * 1.5)); Brush.veil(ctx, w, h, h * 0.08, w * 0.44, '74,6,16', 0.8 * red * red); }
    const lid = cinema.value('lids'); if (lid > 0) { ctx.fillStyle = '#05040a'; for (let x = 0; x < w; x += 8) { const u = (x + 4) / w * 2 - 1, open = (1 - lid) * h * 0.62 * Math.sqrt(Math.max(0, 1 - u * u * 0.72)), gap = pixelSnap(Math.max(0, open)); ctx.fillRect(x, 0, 8, h / 2 - gap); ctx.fillRect(x, h / 2 + gap, 8, h / 2 - gap); } }
    fill('#05040a', cinema.value('dark')); fill(scene.flash ?? '#f4fbff', cinema.value('white'));
    if (cinema.struck !== null && cinema.struck !== undefined) fill('#ffffff', 0.94 * (1 - (time - cinema.struck) / 0.14)); // 맞는 순간: 멈춘 동안 새하얗고, 풀리면 곧 사라진다
    if (scene.bars) { const left = scene.seconds - time, bar = pixelSnap(76 * clamp(Math.min(time * 1.6, left * 2), 0, 1)); ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
      if (time > 1 && left > 1) { ctx.globalAlpha = 0.6; PixelUI.text(ctx, 'Space  건너뛰기', w - 30, h - 28, { font: PIXEL_FONT.small, align: 'right', color: '#a9a294' }); ctx.globalAlpha = 1; } }
    const { line } = cinema; if (line) { ctx.globalAlpha = line.alpha; PixelUI.text(ctx, line.text, w / 2, h - 108, { align: 'center' }); ctx.globalAlpha = 1; }
    if (scene.title) { ctx.globalAlpha = scene.titleAlpha ? cinema.value('titleAlpha') : clamp((time - 0.8) / 1.4, 0, 1); PixelUI.text(ctx, scene.title, w / 2, h / 2 + 12, { font: '48px Galmuri11', align: 'center', color: '#e9eef6' });
      if (cinema.waiting) { ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 3); PixelUI.text(ctx, 'Space', w / 2, h - 90, { font: PIXEL_FONT.small, align: 'center', color: '#8f97a6' }); } }
    ctx.restore();
  }
};
