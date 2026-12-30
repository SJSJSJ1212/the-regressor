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
  drawRange(ctx, attack, origin, facing, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = attack.radius * 2;
    ctx.beginPath(); // 한 경로로 그려야 겹친 곳이 진해지지 않는다
    for (let i = 0; i <= 60; i++) {
      const s = Combat.segment(Combat.pathAt(attack, i / 60), origin, facing);
      ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2);
    }
    ctx.stroke();
    ctx.restore();
  },

  // 공격의 미래: 무기의 푸른 잔상이 실제와 같은 궤적을 미리 휘두른다. 준비 동작 동안 되풀이된다
  drawEcho(ctx, action, origin, facing, rgb) {
    const { attack, time } = action, wave = time / 0.42 % 1.25, appear = Math.min(1, time / 0.12);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 7; i >= 0; i--) {
      const p = wave - i * 0.035;
      if (p < 0 || p > 1) continue;
      const s = Combat.segment(Combat.pathAt(attack, p), origin, facing);
      ctx.strokeStyle = `rgba(${rgb},${appear * (0.5 - i * 0.06)})`; ctx.lineWidth = attack.radius * (1.3 - i * 0.1);
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    }
    ctx.restore();
  },

  // 던져진 물체가 지나갈 자리. 땅이나 벽에 닿으면 끝난다. body = { x, y, w, h, vx, vy, gravityScale }
  flight(body, world, seconds = 1.2, step = 1 / 40) {
    const points = [];
    let { x, y, vx, vy, w, h } = body;
    for (let t = 0; t < seconds; t += step) {
      vy = Math.min(vy + Physics.gravity * (body.gravityScale ?? 1) * step, Physics.maxFallSpeed);
      x += vx * step; y += vy * step;
      const area = { x, y, w, h };
      points.push({ x: x + w / 2, y: y + h / 2 });
      if (world.colliders(area).some(b => b.surface === 'solid' && Collision.overlaps(area, b))) break;
    }
    return points;
  },
  drawFlight(ctx, body, world, rgb) {
    const points = this.flight(body, world);
    points.forEach((p, i) => {
      ctx.fillStyle = `rgba(${rgb},${0.6 * (1 - i / points.length)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill();
    });
  }
};
