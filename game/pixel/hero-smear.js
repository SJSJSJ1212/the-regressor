// 스미어 프레임: 빠르게 움직인 몸을 지나온 길을 따라 길게 늘여 그린다. 설명은 docs/hero-sprite.md
// 규칙: 얼굴과 머리는 끌지 않는다. 원래 있던 색만 쓴다. 한 동작에 두세 장만 쓰고 곧바로 원래 그림으로 돌아온다. 검의 길이도 늘이지 않는다.
// 세기(smear)는 숫자 하나다. 앞 장의 자세에서 지금 자세까지의 길을 얼마나 되짚어 늘일지 정한다 (1이면 앞 장의 자리까지, 1보다 크면 조금 더 길게).
const HeroSmear = {
  steps: 24, // 길을 나누는 수. 팔 굵기보다 촘촘해야 끊어지지 않는다
  from: new Map(), // 스미어가 있는 장 → 그 앞 장 (lag: 몇 장 앞인지, 적지 않으면 1)
  made: new Map(),
  // 동작표에서 스미어가 있는 장마다 앞 장을 찾아 둔다
  link(combo) { for (const phases of Object.values(combo)) { const all = [...phases.windup, ...phases.active, ...phases.recovery]; all.forEach((f, i) => { if (f.smear && i) this.from.set(f, all[i - (f.lag ?? 1)]); }); } },
  // 두 자세의 사이. 표시(twist 등)는 지금 자세의 것을 쓴다
  between(a, b, t) {
    const mix = (p, q) => Array.isArray(q) ? q.map((v, i) => mix(p?.[i] ?? v, v)) : typeof q === 'number' ? (p ?? 0) + (q - (p ?? 0)) * t : q, out = { ...b };
    for (const k of ['hip', 'lean', 'trot', 'hand', 'far', 'nf', 'ff']) if (b[k] !== undefined) out[k] = mix(a[k], b[k]);
    out.flap = Math.round(mix(a.flap, b.flap ?? 0)); out.flapR = Math.round(mix(a.flapR, b.flapR ?? 0));
    return out;
  },
  // 늘어난 몸의 점 목록 [x, y, 색, ...]. 처음 한 번만 만든다. 게임에서는 화면이 멈추지 않게 틈틈이 만들고, 다 될 때까지는 스미어 없이 그린다
  dots(f, missing = {}) {
    if (!this.from.has(f)) return [];
    const key = Object.keys(missing).filter(k => missing[k]).join(), made = this.made.get(f) ?? {}; this.made.set(f, made);
    if (!made[key]) {
      const work = this.build(f, missing); made[key] = [];
      if (typeof document === 'undefined') { let r; do r = work.next(); while (!r.done); made[key] = r.value; } // 테스트와 시트 도구
      else this.queue(work, dots => { made[key] = dots; });
    }
    return made[key];
  },
  jobs: [],
  queue(work, done) {
    this.jobs.push([work, done]); if (this.jobs.length > 1) return;
    const turn = () => { const [work, done] = this.jobs[0], r = work.next(); if (r.done) { done(r.value); this.jobs.shift(); } if (this.jobs.length) setTimeout(turn, 4); };
    setTimeout(turn, 4);
  },
  *build(f, missing) { // 길의 한 자리를 그릴 때마다 쉰다
    const a = this.from.get(f), S = heroSlashSheet, dots = new Map(), lights = {}, way = Math.atan2(f.hand[1] - a.hand[1], f.hand[0] - a.hand[0]), c = Math.cos(way), s = Math.sin(way);
    const [cloth, shine] = [HERO_ART.cloth, HERO_ART.shine].map(v => heroSlashSheet.color(v));
    for (let n = 0; n < this.steps; n++) { // 오래된 자리부터. 오래될수록 움직인 방향의 결을 따라 가늘게 끊어진다
      const age = 1 - n / this.steps;
      S.begin(); HeroRig.draw(S, { ...this.between(a, f, 1 - f.smear * age), smear: 0 }, { missing, bare: true, headless: true });
      for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) {
        const color = S.data[y * S.w + x]; if (!color) continue;
        const X = x - S.ox, Y = y - S.oy, across = Math.floor(Y * c - X * s), band = Math.floor(across / 4), line = across - band * 4;
        if (Y >= 0 || slashNoise(band, 5) * 0.65 + 0.4 - (line % 3 ? 0 : 0.12) < age) continue; // 결마다 꼬리 길이가 다르고, 끝은 가늘다
        const at = y * S.w + x, light = (color & 255) > 150 && ((color >> 16 & 255) < 205 || slashNoise(across, 3) > 0.6); // 밝은 색(손, 셔츠, 금색 장식)은 어두운 색에 덮이지 않고 이어진다. 넓은 셔츠는 몇 줄만
        if (light) { const tally = lights[across] ??= {}; tally[color] = (tally[color] ?? 0) + 1; }
        if (light || !dots.has(at) || dots.get(at)[3] === undefined) dots.set(at, [X, Y, line === 1 && slashNoise(band, 8) > 0.35 ? shine : cloth, light ? across : undefined]); // 윤곽선은 늘이면 지저분해지므로 옷감으로, 몇 결만 밝게
      }
      yield;
    }
    for (const k in lights) lights[k] = +Object.entries(lights[k]).sort((p, q) => q[1] - p[1])[0][0]; // 밝은 결은 한 줄에 한 색. 그 줄에서 가장 많이 보인 색이다
    return [...dots.values()].flatMap(([x, y, dark, line]) => [x, y, line === undefined ? dark : lights[line]]);
  }
};
HeroSmear.link(HERO_COMBO);
if (typeof document !== 'undefined') for (const f of HeroSmear.from.keys()) HeroSmear.dots(f); // 첫 공격 전에 미리 만들어 둔다
