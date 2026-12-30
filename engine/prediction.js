// 미래 예측: 공격이 지나갈 자리를 도트로 보여준다. 정보일 뿐 판정에는 관여하지 않는다.
const Prediction = {
  spacing: 12,
  cache: new WeakMap(), // 공격 한 번마다 도트를 한 번만 계산 (공격자 기준 위치)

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

  // 준비 동작 동안에만 그린다. 공격이 시작되면 실제 궤적만 보인다.
  draw(ctx, action, origin, facing, color) {
    if (!action || action.phase !== 'windup') return;
    if (!this.cache.has(action)) this.cache.set(action, this.dots(action.attack, { x: 0, y: 0 }, facing));
    // 밝은 물결이 진행 방향으로 흐른다. 일정한 빠르기로 반복해 정확한 타이밍은 알려주지 않는다.
    const wave = action.time / 0.45 % 1, appear = Math.min(1, action.time / 0.12);
    ctx.fillStyle = color;
    for (const d of this.cache.get(action)) {
      const near = Math.max(0, 1 - Math.abs(d.order - wave) * 5);
      ctx.globalAlpha = appear * ((d.tip ? 0.5 : 0.2) + near * 0.35);
      ctx.beginPath(); ctx.arc(origin.x + d.x, origin.y + d.y, d.tip ? 2.6 : 1.7, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
};
