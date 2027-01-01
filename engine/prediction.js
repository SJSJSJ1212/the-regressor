// 미래 예측: 공격이 지나갈 자리를 미리 보여준다. 정보일 뿐 판정에는 관여하지 않는다.
const Prediction = {
  spacing: 12,

  // 실제 판정(Combat)으로 계산하므로 도트의 범위가 진짜 피격 범위와 같다.
  // order: 공격이 그 자리에 닿는 순서 0~1
  dots(attack, origin, facing) {
    const N = 40, segs = [];
    for (let i = 0; i <= N; i++) segs.push(Combat.segment(Combat.pathAt(attack, i / N), origin, facing));
    const r = attack.radius, s = this.spacing;
    const xs = segs.flatMap(g => [g.x1, g.x2]), ys = segs.flatMap(g => [g.y1, g.y2]);
    const dots = [];
    for (let y = Math.min(...ys) - r + 2; y <= Math.min(Math.max(...ys) + r, origin.y - 2); y += s) {
      for (let x = Math.min(...xs) - r + 2; x <= Math.max(...xs) + r; x += s) {
        const i = segs.findIndex(g => Combat.hits(g, r, { x, y, w: 0, h: 0 }));
        if (i >= 0) dots.push({ x, y, order: i / N, tip: false });
      }
    }
    let last = null; // 날 끝이 지나는 길은 더 뚜렷한 점선으로
    segs.forEach((g, i) => {
      if (last && Math.hypot(g.x2 - last.x2, g.y2 - last.y2) < s) return;
      dots.push({ x: g.x2, y: g.y2, order: i / N, tip: true });
      last = g;
    });
    return dots;
  },

  // 공격 범위 전체를 한 가지 색으로 칠한다. 실제 판정과 같은 선분과 두께를 쓴다
  drawRange(ctx, who, rgb, alpha) {
    const lines = [];
    for (let i = 0; i <= 60; i++) { const s = Combat.future(who, i / 60); lines.push([s.x1, s.y1, s.x2, s.y2]); }
    ctx.save(); Brush.lines(ctx, lines, who.action.attack.radius * 2, `rgb(${rgb})`, alpha); ctx.restore(); // 한 번에 칠해야 겹친 곳이 진해지지 않는다
  },

  // 휘두르기의 미래를 한눈에: 지나갈 자리에 남은 푸른 칼날들과, 날 끝이 가는 길, 베는 방향의 화살촉
  drawSlash(ctx, who, rgb, strength) {
    const { attack } = who.action, N = 14, from = who.action.phase === 'active' ? who.action.progress : 0, tips = [];
    ctx.save();
    for (let i = 0; i <= N; i++) {
      const s = Combat.future(who, lerp(from, 1, i / N));
      tips.push([s.x2, s.y2]);
      if (i % 2 === 0) Brush.line(ctx, s, attack.radius * 0.8, `rgb(${rgb})`, strength * (0.1 + 0.3 * i / N));
    }
    const lines = tips.slice(1).map((p, i) => [...tips[i], ...p]), [x, y] = tips[N], back = tips.findLast(([a, b]) => Math.hypot(x - a, y - b) > 14);
    if (back) { // 화살촉
      const angle = Math.atan2(y - back[1], x - back[0]);
      for (const turn of [2.5, -2.5]) lines.push([x, y, x + Math.cos(angle + turn) * 22, y + Math.sin(angle + turn) * 22]);
    }
    Brush.lines(ctx, lines, 3.5, 'rgb(225,245,255)', 0.9 * strength);
    ctx.restore();
  },

  // 던져진 물체가 지나갈 자리. 땅이나 벽에 닿으면 끝난다. body = { x, y, w, h, vx, vy, gravityScale }
  // 실제 이동(Physics.step)과 같은 식과 같은 간격(Physics.fixedStep)으로 계산하고, sample초마다 한 점을 남긴다
  flight(body, world, seconds = 1.2, sample = 1 / 40) {
    const points = [], dt = Physics.fixedStep, every = Math.max(1, Math.round(sample / dt)), scale = body.gravityScale ?? 1;
    let { x, y, vx, vy, w, h } = body;
    vx = Physics.cap(vx);
    for (let n = 1; n * dt <= seconds; n++) {
      vy = Physics.cap(Physics.fall(vy, scale, dt));
      x += vx * dt; y += vy * dt;
      const area = { x, y, w, h }, hit = world.colliders(area).some(b => b.surface === 'solid' && Collision.overlaps(area, b));
      if (n % every === 0 || hit) points.push({ x: x + w / 2, y: y + h / 2 });
      if (hit) break;
    }
    return points;
  },
  drawFlight(ctx, body, world, rgb, strength = 1) {
    const points = this.flight(body, world), color = `rgb(${rgb})`;
    ctx.save();
    if (strength > 1 && points.length > 1) Brush.lines(ctx, points.slice(1).map((p, i) => [points[i].x, points[i].y, p.x, p.y]), 7, color, 0.5 * (strength - 1)); // 또렷한 미래는 한 줄기 빛으로 이어진다
    points.forEach((p, i) => Brush.dot(ctx, p.x, p.y, 5.2, color, 0.6 * strength * (1 - i / points.length)));
    ctx.restore();
  }
};
