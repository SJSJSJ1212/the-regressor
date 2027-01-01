// 공격 궤적 잔상과 타격 불꽃. 보이기만 할 뿐 판정에는 영향을 주지 않는다.
const Effects = {
  sparks: [],
  items: [],   // 잠깐 보였다 사라지는 그림 { life, max, draw(ctx, 남은 비율 1~0) }
  blocky: false, // 픽셀 그림에 맞춰 불꽃과 먼지를 네모난 점으로 그린다
  shake: 0,    // 화면 흔들림 세기(px)
  clear() { this.sparks = []; this.items = []; this.shake = 0; },

  add(life, draw) { this.items.push({ life, max: life, draw }); },
  // power: 1 보통, 2 이상 강한 타격
  hit(x, y, dir, color, power) {
    this.shake = Math.max(this.shake, power * 4);
    for (let i = 0; i < 8 + power * 6; i++) {
      const a = (Math.random() - 0.5) * 2.2, v = 180 + Math.random() * 380 * Math.sqrt(power);
      this.sparks.push({ x, y, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v - 80, life: 0.3, color });
    }
    const angle = -0.7 + Math.random() * 1.4, length = 55 + power * 22;
    this.add(0.14, (ctx, t) => { // 베인 자리의 섬광
      ctx.translate(x, y); ctx.rotate(angle);
      ctx.fillStyle = '#ffffff'; ctx.beginPath();
      ctx.moveTo(-length, 0); ctx.lineTo(0, -7 * t); ctx.lineTo(length, 0); ctx.lineTo(0, 7 * t); ctx.fill();
    });
    if (power > 1.5) this.ring(x, y, 85, color);
  },
  ring(x, y, radius, color) { // 충격파
    this.add(0.28, (ctx, t) => {
      ctx.globalAlpha = t; ctx.strokeStyle = color; ctx.lineWidth = 1 + 7 * t;
      ctx.beginPath(); ctx.arc(x, y, radius * (1 - t * t), 0, 7); ctx.stroke();
    });
  },
  dust(x, y, dir, count) { // 발밑 먼지. dir 0이면 양쪽으로
    for (let i = 0; i < count; i++) {
      const vx = (dir ? dir * (40 + Math.random() * 130) : (Math.random() - 0.5) * 220), rise = 12 + Math.random() * 26;
      const size = 3 + Math.random() * 5, life = 0.25 + Math.random() * 0.2;
      this.add(life, (ctx, t) => {
        const k = 1 - t;
        ctx.globalAlpha = 0.5 * t; ctx.fillStyle = '#c3d3c4';
        const px = x + vx * k * life * 1.6, py = y - 3 - rise * k, r = size * (0.6 + k);
        if (this.blocky) { this.dot(ctx, px, py, r * 1.5); return; }
        ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
      });
    }
  },
  dot(ctx, x, y, size) { const s = Math.max(2, Math.round(size / 2) * 2); ctx.fillRect(Math.round((x - s / 2) / 2) * 2, Math.round((y - s / 2) / 2) * 2, s, s); },
  update(dt) {
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 900 * dt; s.life -= dt; }
    this.sparks = this.sparks.filter(s => s.life > 0);
    for (const i of this.items) i.life -= dt;
    this.items = this.items.filter(i => i.life > 0);
    this.shake *= 1 - damp(14, dt);
  },
  draw(ctx) {
    for (const i of this.items) { ctx.save(); i.draw(ctx, i.life / i.max); ctx.restore(); }
    ctx.lineCap = 'round'; ctx.lineWidth = 3;
    for (const s of this.sparks) {
      ctx.globalAlpha = s.life / 0.3; ctx.strokeStyle = ctx.fillStyle = s.color;
      if (this.blocky) { this.dot(ctx, s.x, s.y, 5); this.dot(ctx, s.x - s.vx * 0.016, s.y - s.vy * 0.016, 2); continue; }
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  // 판정이 있는 동안 실제로 지나간 자리를 칠하고, 끝나면 빠르게 사라진다
  drawTrail(ctx, action, origin, facing, color) {
    if (!action || (action.phase !== 'active' && action.phase !== 'recovery')) return;
    const head = action.phase === 'active' ? action.progress : 1;
    const fade = action.phase === 'active' ? 1 : 1 - (action.time - action.attack.windup - action.attack.active) / 0.12;
    if (fade <= 0) return;
    const segs = [];
    for (let i = 0; i <= 10; i++) {
      segs.push(Combat.segment(Combat.pathAt(action.attack, Math.max(0, head - 0.6 + i * 0.06)), origin, facing));
    }
    ctx.fillStyle = ctx.strokeStyle = color; ctx.lineCap = 'round';
    ctx.globalAlpha = 0.09 * fade;
    for (let i = 1; i < segs.length; i++) {
      const a = segs[i - 1], b = segs[i];
      ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2); ctx.lineTo(b.x2, b.y2); ctx.lineTo(b.x1, b.y1); ctx.fill();
      ctx.globalAlpha = 0.09 * fade + i * 0.045 * fade; // 날에 가까울수록 진하게
    }
    const last = segs[10];
    ctx.globalAlpha = 0.45 * fade; ctx.lineWidth = action.attack.radius * 2;
    ctx.beginPath(); ctx.moveTo(last.x1, last.y1); ctx.lineTo(last.x2, last.y2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
};
