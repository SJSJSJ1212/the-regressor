// 붓: 이펙트가 쓰는 기본 도형. 기존 그림에서는 매끈하게, 픽셀 그림(blocky)에서는 점의 칸에 맞춰 네모나게 칠한다.
// 이펙트를 붓으로만 그리면 그림 스타일이나 모델이 바뀌어도 이펙트를 다시 만들 필요가 없다. 점은 [x, y]로 적는다
const Brush = {
  blocky: false,
  cell: 2, // 픽셀 그림에서 점 하나의 크기(게임 좌표)
  snap(v) { return Math.round(v / this.cell) * this.cell; },
  poly(ctx, points, color, alpha = 1) {
    if (alpha <= 0 || points.length < 3) return;
    ctx.globalAlpha = Math.min(1, alpha); ctx.fillStyle = color; ctx.beginPath();
    if (!this.blocky) { points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); return; }
    const c = this.cell, ys = points.map(p => p[1]), end = Math.max(...ys);
    for (let y = Math.floor(Math.min(...ys) / c) * c; y < end; y += c) { // 한 줄씩 칸을 채운다
      const cuts = [], mid = y + c / 2;
      points.forEach(([ax, ay], i) => { const [bx, by] = points[(i + 1) % points.length]; if ((ay <= mid) !== (by <= mid)) cuts.push(ax + (mid - ay) / (by - ay) * (bx - ax)); });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) { const from = this.snap(cuts[i]); ctx.rect(from, y, Math.max(c, this.snap(cuts[i + 1]) - from), c); }
    }
    ctx.fill();
  },
  // 양 끝이 뾰족한 선. swell: 가장 굵은 곳의 위치 0~1
  blade(ctx, [ax, ay], [bx, by], width, color, alpha = 1, swell = 0.5) {
    const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d * width / 2, ny = (bx - ax) / d * width / 2, mx = lerp(ax, bx, swell), my = lerp(ay, by, swell);
    this.poly(ctx, [[ax, ay], [mx + nx, my + ny], [bx, by], [mx - nx, my - ny]], color, alpha);
  },
  dot(ctx, x, y, size, color, alpha = 1) {
    ctx.globalAlpha = Math.min(1, alpha); ctx.fillStyle = color;
    if (this.blocky) { const s = Math.max(this.cell, this.snap(size)); ctx.fillRect(this.snap(x - s / 2), this.snap(y - s / 2), s, s); return; }
    ctx.beginPath(); ctx.arc(x, y, size / 2, 0, 7); ctx.fill();
  },
  // 고리. flat: 세로로 눌린 비율 (바닥에 퍼지는 충격파는 0.25쯤)
  ring(ctx, x, y, radius, width, color, alpha = 1, flat = 1) {
    if (radius <= 0) return;
    ctx.globalAlpha = Math.min(1, alpha); ctx.beginPath();
    if (!this.blocky) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.ellipse(x, y, radius, radius * flat, 0, 0, 7); ctx.stroke(); return; }
    const s = Math.max(this.cell, this.snap(width)), n = Math.ceil(radius * 6.3 / s);
    ctx.fillStyle = color;
    for (let i = 0, last = ''; i < n; i++) {
      const a = i / n * Math.PI * 2, px = this.snap(x + Math.cos(a) * radius - s / 2), py = this.snap(y + Math.sin(a) * radius * flat - s / 2), key = `${px},${py}`;
      if (key !== last) ctx.rect(px, py, s, s);
      last = key;
    }
    ctx.fill('nonzero');
  }
};

// 무기가 지나간 자리의 모양을 공격 궤적(path)에서 계산한다. 그림 없이 숫자만 다루므로 어떤 모델의 어떤 공격에도 맞는다
const Trail = {
  fade: 0.12, // 휘두른 뒤 남은 꼬리가 사라지는 시간(초)
  // 궤적의 종류: thrust 찌르기(날 방향으로 곧게), round 옆으로 돌려베기(길이가 뒤에서 앞으로), arc 호를 그리는 베기
  kind({ path }) {
    const a = path[0], b = path[path.length - 1];
    return Math.sign(a.length) !== Math.sign(b.length) ? 'round' : Math.abs(b.angle - a.angle) < 0.2 ? 'thrust' : 'arc';
  },
  // 지금 보일 구간 { tail, head } (진행도 0~1). 보일 것이 없으면 null
  span(action) {
    if (!action || (action.phase !== 'active' && action.phase !== 'recovery')) return null;
    if (action.phase === 'active') return { tail: Math.max(0, action.progress - 0.8), head: action.progress };
    const left = 1 - (action.time - action.attack.windup - action.attack.active) / this.fade;
    return left > 0 ? { tail: 1 - 0.8 * left ** 1.5, head: 1 } : null; // 꼬리가 날을 따라잡으며 사라진다
  },
  // 날 끝이 지나간 줄 { tip, hand, w 꼬리 0 ~ 날 1 }
  rows(attack, { tail, head }, origin, facing, count = 14) {
    const round = this.kind(attack) === 'round', rows = [];
    for (let i = 0; i <= count; i++) {
      const at = lerp(tail, head, i / count), s = Combat.segment(Combat.pathAt(attack, at), origin, facing);
      const dip = round ? Math.sin(Math.PI * at) * Math.min(18, Math.abs(attack.path[attack.path.length - 1].length) * 0.16) : 0; // 옆에서 본 원은 눌린 호로 보인다
      rows.push({ tip: [s.x2, s.y2 + dip], hand: [s.x1, s.y1 + dip * 0.3], w: i / count });
    }
    return rows;
  }
};

// 공격 궤적 잔상과 타격 이펙트. 보이기만 할 뿐 판정에는 영향을 주지 않는다.
const Effects = {
  sparks: [],
  items: [],   // 잠깐 보였다 사라지는 그림 { life, max, draw(ctx, 남은 비율 1~0) }
  frozen: 0.3, // 히트스톱 동안 이펙트가 흐르는 빠르기. 완전히 멈추지 않아야 터지는 느낌이 산다
  clear() { this.sparks = []; this.items = []; },

  add(life, draw) { this.items.push({ life, max: life, draw }); },

  // 타격 이펙트의 모양. 상처의 종류(HitFeel의 edge)마다 하나. 스프라이트로 바꿀 때는 여기의 함수만 바꾼다
  //   at { x, y, way 무기가 지나간 방향 }, size 크기 배율, colors { core 심, edge 가장자리 }
  marks: {
    // 베기: 날이 지나간 방향으로 길고 얇은 선이 번쩍이고, 가는 금이 조금 더 남는다
    cut(fx, { x, y, way }, size, { core, edge }) {
      const long = 62 * size, line = (k, from = -1) => [[x + way.x * long * from * k, y + way.y * long * from * k], [x + way.x * long * k * 1.15, y + way.y * long * k * 1.15]];
      fx.add(0.15, (ctx, t) => {
        const open = 1 - (1 - t) ** 2, reach = 0.75 + 0.5 * (1 - t);
        Brush.blade(ctx, ...line(reach), 15 * size * open, edge, 0.85, 0.6);
        Brush.blade(ctx, ...line(reach * 0.94), 7 * size * open, core, 1, 0.6);
      });
      fx.add(0.26, (ctx, t) => Brush.blade(ctx, ...line(1.25, lerp(1, -1, Math.min(1, t * 1.3))), 2.5, edge, t));
    },
    // 찌르기: 바늘처럼 좁은 빛이 몸을 뚫고 나가고, 뚫린 자리에 세로로 선 고리가 벌어진다
    pierce(fx, { x, y, way }, size, { core, edge }) {
      const at = (d, off = 0) => [x + way.x * d - way.y * off, y + way.y * d + way.x * off];
      fx.add(0.17, (ctx, t) => {
        const out = (1 - t * t) * 70 * size;
        Brush.blade(ctx, at(-46 * size * t), at(36 * size + out), 13 * size * t, edge, 0.9, 0.35);
        Brush.blade(ctx, at(-34 * size * t), at(28 * size + out), 5 * size * t, core, 1, 0.35);
        for (const side of [-1, 1]) Brush.blade(ctx, at(6, side * 5), at(16 * size + out * 0.25, side * (14 + out * 0.3)), 4 * t, edge, t); // 갈라지는 파편
      });
    },
    // 때리기: 사방으로 짧은 가시가 터지고 둥근 충격이 퍼진다
    blunt(fx, { x, y }, size, { core, edge }) {
      const turn = Math.random() * 0.6;
      fx.add(0.16, (ctx, t) => {
        for (let i = 0; i < 8; i++) {
          const a = turn + i * Math.PI / 4, near = (1 - t) * 30 * size, far = near + (i % 2 ? 26 : 44) * size * (0.4 + 0.6 * t), p = r => [x + Math.cos(a) * r, y + Math.sin(a) * r];
          Brush.blade(ctx, p(near), p(far), 9 * size * t, i % 2 ? edge : core, 1, 0.3);
        }
      });
      fx.ring(x, y, 54 * size, edge);
    }
  },
  // 타격 하나: 자국 + 무기가 지나간 쪽으로 튀는 파편. feel: HitFeel.of(attack)
  impact(at, feel, colors, scale = 1) {
    const size = (0.75 + 0.65 * feel.weight) * scale, { way } = at;
    this.marks[feel.edge](this, at, size, colors);
    const spread = { cut: 0.7, pierce: 0.35, blunt: 2.6 }[feel.edge], count = Math.round((9 + 13 * feel.weight) * scale);
    this.spray(at.x, at.y, Math.atan2(way.y, way.x), spread, count, 300 + 260 * feel.weight, colors.edge);
    this.spray(at.x, at.y, Math.atan2(-way.y, -way.x), 1.2, Math.round(count / 3), 200, colors.core);
  },
  // 파편. angle 방향으로 spread(라디안)만큼 퍼진다
  spray(x, y, angle, spread, count, speed, color, life = 0.32) {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread, v = speed * (0.35 + Math.random() * 0.9), last = life * (0.6 + Math.random() * 0.6);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: last, max: last, color });
    }
  },
  // 특정 무기와 관계없는 불꽃 (튕김, 무너짐). power: 1 보통, 2 이상 강함
  hit(x, y, dir, color, power) {
    const way = dir || (Math.random() < 0.5 ? -1 : 1), tilt = -0.7 + Math.random() * 1.4, long = 45 + power * 18, a = [Math.cos(tilt) * long, Math.sin(tilt) * long];
    this.spray(x, y, way > 0 ? 0 : Math.PI, dir ? 2.2 : 6.3, Math.round(6 + power * 6), 380 * Math.sqrt(power), color);
    this.add(0.14, (ctx, t) => Brush.blade(ctx, [x - a[0], y - a[1]], [x + a[0], y + a[1]], 13 * t, '#ffffff'));
    if (power > 1.5) this.ring(x, y, 85, color);
  },
  ring(x, y, radius, color, { flat = 1, life = 0.28, width = 7 } = {}) { // 충격파
    this.add(life, (ctx, t) => Brush.ring(ctx, x, y, radius * (1 - t ** 3), 1 + width * t, color, t, flat));
  },
  // 무거운 무기가 땅을 쳤다: 바닥을 따라 퍼지는 충격파, 먼지, 튀어 오르는 돌조각
  ground(x, y, size) {
    this.ring(x, y - 2, 95 * size, '#d8e2d4', { flat: 0.2, life: 0.3 });
    this.dust(x, y, 1, Math.round(7 * size)); this.dust(x, y, -1, Math.round(7 * size));
    this.spray(x, y - 4, -Math.PI / 2, 1.9, Math.round(8 * size), 330 * size, '#8f9a90', 0.45);
  },
  dust(x, y, dir, count) { // 발밑 먼지. dir 0이면 양쪽으로
    for (let i = 0; i < count; i++) {
      const vx = (dir ? dir * (40 + Math.random() * 130) : (Math.random() - 0.5) * 220), rise = 12 + Math.random() * 26;
      const size = 3 + Math.random() * 5, life = 0.25 + Math.random() * 0.25;
      this.add(life, (ctx, t) => {
        const k = 1 - t, slow = 1 - t * t; // 처음에 확 퍼지고 천천히 가라앉는다
        Brush.dot(ctx, x + vx * slow * life * 1.3, y - 3 - rise * k, size * (1.2 + k * 1.6) * (t < 0.3 ? t / 0.3 : 1), '#c3d3c4', 0.5 * t);
      });
    }
  },
  update(dt) {
    for (const s of this.sparks) { const drag = 1 - damp(3, dt); s.vx *= drag; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 900 * dt; s.life -= dt; }
    this.sparks = this.sparks.filter(s => s.life > 0);
    for (const i of this.items) i.life -= dt;
    this.items = this.items.filter(i => i.life > 0);
  },
  draw(ctx) {
    for (const i of this.items) { ctx.save(); i.draw(ctx, i.life / i.max); ctx.restore(); }
    for (const s of this.sparks) {
      const t = s.life / s.max;
      if (Brush.blocky) { Brush.dot(ctx, s.x - s.vx * 0.016, s.y - s.vy * 0.016, 2, s.color, t); Brush.dot(ctx, s.x, s.y, t > 0.5 ? 4 : 2, s.color, t * 1.5); }
      else Brush.blade(ctx, [s.x - s.vx * 0.035, s.y - s.vy * 0.035], [s.x, s.y], 4, s.color, t * 1.5, 0.8);
    }
    ctx.globalAlpha = 1;
  },

  // 날이 지나간 자리: 끝으로 갈수록 두꺼워지는 초승달(베기)이나 곧은 바늘(찌르기). 색은 { core 날 쪽, edge 번지는 쪽 }
  drawTrail(ctx, action, origin, facing, { core, edge }) {
    const span = Trail.span(action);
    if (!span || span.head <= 0 || action.attack.trail === false) return;
    const { attack } = action, { weight } = HitFeel.of(attack), fading = action.phase === 'recovery';
    const rows = Trail.rows(attack, span, origin, facing), head = rows[rows.length - 1];
    ctx.save();
    if (Trail.kind(attack) === 'thrust') {
      const { tip, hand } = head, back = rows[0].tip, thick = attack.radius * (1.1 + 0.5 * weight) * (fading ? 1 - (span.tail - 0.2) / 0.8 : 1);
      const d = Math.hypot(tip[0] - hand[0], tip[1] - hand[1]) || 1, way = [(tip[0] - hand[0]) / d, (tip[1] - hand[1]) / d]; // 찌르는 방향. 옆, 뒤, 위 어디든
      const long = (fading ? 0 : 0.5 * d) + (fading ? 1 : 0.5) * ((tip[0] - back[0]) * way[0] + (tip[1] - back[1]) * way[1]); // 꼬리의 길이
      const at = (k, off = 0, extra = 0) => [tip[0] + way[0] * (extra - long * (1 - k)) - way[1] * off, tip[1] + way[1] * (extra - long * (1 - k)) + way[0] * off];
      Brush.blade(ctx, at(0), at(1, 0, 16), thick * 2, edge, 0.55, 0.75);
      Brush.blade(ctx, at(0.3), at(1, 0, 12), thick * 0.9, core, 0.95, 0.8);
      for (const side of [-1, 1]) Brush.blade(ctx, at(0.1, side * thick * 1.5), at(0.85, side * thick * 1.2), 2.2, core, 0.55); // 바람을 가르는 선
    } else {
      // 안쪽으로 depth만큼 들어간 띠. 꼬리는 0으로 모인다
      const band = (depth, tail) => { const part = rows.filter(r => r.w >= tail), k = r => depth * ((r.w - tail) / (1 - tail || 1)) ** 1.3;
        return [...part.map(r => r.tip), ...part.reverse().map(r => [lerp(r.tip[0], r.hand[0], k(r)), lerp(r.tip[1], r.hand[1], k(r)) - (Trail.kind(attack) === 'round' ? k(r) * 16 : 0)])]; };
      Brush.poly(ctx, band(0.62 + 0.2 * weight, 0), edge, 0.3);
      Brush.poly(ctx, band(0.36 + 0.16 * weight, 0.15), edge, 0.55);
      Brush.poly(ctx, band(0.13 + 0.07 * weight, 0.3), core, 0.95);
    }
    ctx.restore();
  }
};
