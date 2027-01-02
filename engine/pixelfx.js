// 타격과 패링의 모양. 공개 이펙트 모음 pixelfx의 hit-spark, crit-hit, parry가 모양을 만드는 방법을 붓(Brush)으로 옮겼다.
// 출처 https://github.com/patch-gg/pixelfx (커밋 5294518ce7c72e48b6100a744596e0acf57f2826, MIT). 라이선스 전문: docs/third-party.md
// u는 pixelfx의 점 하나(게임 px), tones는 밝은 것부터 어두운 것까지의 색 목록. 무작위는 만들 때 한 번만 뽑는다
const PixelFx = {
  between(min, max) { return min + Math.random() * (max - min); },
  out(k) { return 1 - (1 - k) ** 3; },
  smooth(from, to, v) { const k = clamp((v - from) / (to - from), 0, 1); return k * k * (3 - 2 * k); },
  // (x, y)에서 a 방향으로 d, 옆으로 side만큼 간 점
  at(x, y, a, d, side = 0) { return [x + Math.cos(a) * d - Math.sin(a) * side, y + Math.sin(a) * d + Math.cos(a) * side]; },
  // 마름모 심. 테두리 한 겹
  heart(ctx, x, y, r, rim, core, u, alpha = 1) {
    for (const [s, color] of [[r + 0.8 * u, rim], [r, core]]) Brush.poly(ctx, [[x - s, y], [x, y - s], [x + s, y], [x, y + s]], color, alpha);
  },
  // 별의 가시들: aim 쪽(fwd)과 그 뒤(back)가 길고, jag는 하나 걸러 짧은 이를 만든다
  spikes(n, aim, { len, w, fwd, back, jag, jit = 0.18 }) {
    return Array.from({ length: n }, (_, i) => {
      const a = aim + i / n * Math.PI * 2 + this.between(-jit, jit), c = Math.cos(a - aim);
      return { a, len: this.between(...len) * (1 + fwd * Math.max(0, c) ** 3 + back * Math.max(0, -c) ** 3) * (i % 2 ? jag : 1), w: this.between(...w) * (i % 2 ? Math.sqrt(jag) : 1) };
    });
  },
  // 타격 별: 테두리, 몸, 안쪽, 심을 한 층씩 모든 가시에 그린다
  star(ctx, x, y, list, sc, th, [rim, body, inner, core], u, alpha = 1) {
    for (const [color, reach, wide, extra] of [[rim, 1, 1, 0.8], [body, 1, 1, 0], [inner, 0.35, 1, 0], [core, 0.55, 0.45, 0]])
      for (const s of list) {
        const long = s.len * sc * u, root = (s.w * th * wide + extra) * u, end = (s.w * th * wide * (1 - reach) + extra) * u, p = (d, side) => this.at(x, y, s.a, d, side);
        Brush.poly(ctx, [p(0, root), p(long * reach, end), p(long * reach, -end), p(0, -root)], color, alpha);
      }
    this.heart(ctx, x, y, 2.6 * sc * Math.sqrt(th) * u, inner, core, u, alpha);
  },
  // 고리가 끊어질 토막들. gap 줄어드는 정도, drift 날아가는 빠르기 [최소, 최대]. aim이 있으면 그 쪽 토막이 더 굵고 빠르다
  arcs(n, aim, gap, drift) {
    return Array.from({ length: n }, (_, i) => {
      const a = (aim ?? this.between(-0.1, 0.1)) + i / n * Math.PI * 2, fwd = aim === null ? 0 : Math.max(0, Math.cos(a - aim));
      return { a, gap: this.between(...gap), dr: this.between(...drift) + 0.15 * fwd, w: aim === null ? 1 : 0.7 + 0.5 * fwd };
    });
  },
  // brk 0이면 온전한 고리, 커질수록 토막이 끝이 가는 초승달이 되어 날아간다. 바깥 가장자리는 outer 색
  brokenRing(ctx, x, y, r, th, segs, brk, outer, inner, alpha = 1) {
    if (r <= 0 || alpha <= 0) return;
    for (const s of segs) {
      const span = Math.PI * 2 / segs.length * (1 - s.gap * brk) + 0.02, rr = r * (1 + s.dr * brk), out = [], back = [], edge = [];
      for (let j = 0; j < 6; j++) {
        const q = j / 5, a = s.a + (q - 0.5) * span, w = Math.max(Brush.cell, th * s.w * (1 - brk * Math.abs(2 * q - 1) ** 1.6));
        out.push(this.at(x, y, a, rr + w / 2)); back.unshift(this.at(x, y, a, rr - w / 2));
        if (j) edge.push([...out[j - 1], ...out[j]]);
      }
      Brush.poly(ctx, out.concat(back), inner, alpha);
      Brush.lines(ctx, edge, Brush.cell, outer, alpha);
    }
  },
  // 섬광 뒤(wait)에 처음부터 조각난 채 퍼지는 고리를 이펙트에 더한다. 마지막 40%에 옅어진다
  burst(x, y, segs, { life, wait, from, grow, thick }, tones, u) {
    Effects.add(wait + life, (ctx, left) => {
      const k = ((1 - left) * (wait + life) - wait) / life, t = 1 - k;
      if (k < 0) return;
      const i = [0.12, 0.3, 0.5, 0.75, 1].findIndex(v => k <= v);
      this.brokenRing(ctx, x, y, (from + grow * this.out(k)) * u, Math.max(Brush.cell, thick * t ** 1.2 * u), segs, lerp(0.45, 1, this.smooth(0, 0.6, k)), tones[i], tones[Math.min(4, i + 2)], k < 0.6 ? 1 : t / 0.4);
    });
  },
  // 가시 하나: 뿌리는 희고 끝으로 갈수록 tones의 뒤쪽. from부터 끝까지만 그린다
  ray(ctx, x, y, a, long, w, colors, from = 0) {
    [0.3, 0.62, 0.88, 1].forEach((to, i) => {
      const q = Math.max(from, [0, 0.3, 0.62, 0.88][i]);
      if (q >= to) return;
      const p = (d, side) => this.at(x, y, a, d * long, side), half = d => w * (1 - d) ** 1.6;
      Brush.poly(ctx, [p(q, half(q)), p(to, half(to)), p(to, -half(to)), p(q, -half(q))], colors[i]);
      Brush.lines(ctx, [[...p(q, 0), ...p(to, 0)]], Brush.cell, colors[i]); // 가는 끝이 끊어지지 않게
    });
  },
  // 패링: 부딪힌 두 날의 X자 빛, 네 갈래 별, 조각나는 고리
  parry(x, y, tones, u = 3) {
    this.burst(x, y, this.arcs(6, null, [0.55, 0.8], [0.1, 0.35]), { life: 0.24, wait: 0.06, from: 16, grow: 18, thick: 2.6 }, tones, u);
    const edges = [-0.62, 0.62].map(a => a + this.between(-0.08, 0.08));
    Effects.add(0.09, (ctx, t) => {
      const long = (t > 0.6 ? 26 : 32) * u;
      for (const a of edges) {
        Brush.blade(ctx, this.at(x, y, a, -long), this.at(x, y, a, long), 2.4 * u, tones[1]);
        Brush.blade(ctx, this.at(x, y, a, -long * 0.6), this.at(x, y, a, long * 0.6), 1.2 * u, tones[0]);
      }
    });
    const spikes = Array.from({ length: 4 }, (_, i) => ({ a: i * Math.PI / 2 + this.between(-0.04, 0.04), len: i % 2 ? this.between(14, 17) : this.between(19, 22), w: 2.2 }));
    const frames = [[1, 1, [2, 0, 0, 0]], [1.25, 0.65, [4, 2, 1, 0]], [1.4, 0.3, [4, 3, 2, 1]]];
    Effects.add(0.14, (ctx, t) => {
      const [sc, th, steps] = frames[t > 0.73 ? 0 : t > 0.37 ? 1 : 2];
      this.star(ctx, x, y, spikes, sc, th, steps.map(i => tones[i]), u);
    });
  }
};

// 타격 자국 두 가지. 부르는 방법은 Effects.marks의 다른 자국과 같다
Object.assign(Effects.marks, {
  // 타격 섬광(hit-spark): 베는 방향으로 한 줄기만 긴 짝짝이 섬광과 마름모 심. 가는 금이 조금 더 남는다
  spark(fx, { x, y, way }, size, { tones }) {
    const u = 1.8 * size, tilt = Math.atan2(way.y, way.x) + PixelFx.between(-0.08, 0.08);
    const rays = [[0, 33, 37, 2.2], [Math.PI, 8, 10, 2.2], [-Math.PI / 2, 15, 18, 2.6], [Math.PI / 2, 10, 12, 2.3], [-Math.PI / 4, 5, 7, 1]]
      .map(([turn, min, max, w]) => ({ a: tilt + turn, long: PixelFx.between(min, max) * u, w: w * u }));
    const bright = [tones[0], tones[2], tones[3], tones[4]], faded = [tones[2], tones[3], tones[3], tones[4]];
    fx.add(0.14, (ctx, t) => {
      const k = 1 - t;
      if (k >= 0.63) { const r = rays[0]; PixelFx.ray(ctx, x, y, r.a, r.long * 1.3, 0.6 * u, faded, 0.4); return; } // 앞 줄기만 뿌리부터 타 없어진다
      const first = k < 0.27;
      for (const r of rays) PixelFx.ray(ctx, x, y, r.a, r.long * (first ? 1 : 1.2), r.w * (first ? 1 : 0.55), bright, first ? 0 : 0.12);
      PixelFx.heart(ctx, x, y, (first ? 4 : 3) * u, tones[3], tones[0], u);
    });
    const long = 62 * size * 1.25, p = d => [x + way.x * long * d, y + way.y * long * d];
    fx.add(0.26, (ctx, t) => Brush.blade(ctx, p(lerp(1, -1, Math.min(1, t * 1.3))), p(1.15), 2.5, tones[3], t));
  },
  // 치명타(crit-hit): 베는 방향으로 뻗친 열네 갈래 별과 조각나며 날아가는 고리
  crit(fx, { x, y, way }, size, { tones }) {
    const u = size, aim = Math.atan2(way.y, way.x), spikes = PixelFx.spikes(14, aim, { len: [11, 15], w: [1.8, 2.5], fwd: 2.2, back: 1, jag: 0.5 });
    [...spikes].sort((a, b) => b.len - a.len).slice(0, 2).forEach(s => { s.len *= 1.3; });
    PixelFx.burst(x, y, PixelFx.arcs(7, aim, [0.55, 0.85], [0.08, 0.4]), { life: 0.24, wait: 0.06, from: 20, grow: 22, thick: 3.6 }, tones, u); // 별보다 아래
    const frames = [[0, 1, 1, [1, 0, 0, 0]], [0.2, 1.3, 1, [3, 2, 1, 0]], [0.46, 1.05, 0.72, [3, 3, 2, 0]], [0.74, 1.22, 0.3, [3, 3, 2, 1]]];
    fx.add(0.18, (ctx, t) => {
      const [, sc, th, steps] = frames.findLast(f => 1 - t >= f[0] - 1e-9);
      PixelFx.star(ctx, x, y, spikes, sc, th, steps.map(i => tones[i]), u);
    });
  }
});
