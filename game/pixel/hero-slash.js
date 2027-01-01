// 주인공의 푸른 검기. 검의 색만 쓰고, 점 하나하나를 계산해 찍는다. 반투명은 없다. 모양은 hero-motions.js의 fx에 있다
const heroSlashSheet = new PixelSprite(400, 300, 200, 220, 1);
const SLASH_TONES = ['#f8fefe', '#9de9fa', '#71d6f8', '#56baed', '#4987cc']; // 날 쪽의 흰색에서 안쪽의 짙은 파랑으로
const slashNoise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

const HeroSlash = {
  made: new Map(),
  // 점 목록 { back, front }. back은 몸 뒤, front는 몸 앞. scale: 무기 길이에 맞춘 크기
  dots(fx, scale = 1) {
    if (!this.made.has(fx)) this.made.set(fx, {});
    const sizes = this.made.get(fx); if (sizes[scale]) return sizes[scale];
    const out = { back: [], front: [] };
    for (const arc of fx.arcs ?? (fx.arc ? [fx.arc] : [])) this.arc(out, arc, scale);
    if (fx.gather) this.gather(out.front, ...fx.gather);
    if (fx.dust) this.dust(out.front, ...fx.dust);
    if (fx.burst) this.burst(out.front, fx.burst[0] * scale, fx.burst[1], fx.burst[2]);
    return sizes[scale] = out;
  },
  // 검이 지나간 초승달. 머리(to)는 두껍고 희며, 꼬리(from)로 갈수록 가늘고 짙어지다가 결을 따라 끊어진다
  arc(out, { at: [cx, cy], r, tilt = 0, from, to, wide, fade = 0, split }, scale) {
    const rx = r[0] * scale, ry = r[1] * scale, a = heroRad(tilt), c = Math.cos(a), s = Math.sin(a), span = to - from, dir = Math.sign(span), size = Math.ceil(Math.max(rx, ry)) + 2;
    for (let y = -size; y <= size; y++) for (let x = -size; x <= size; x++) {
      if (y + cy >= 0) break; // 땅속은 그리지 않는다
      const px = x + 0.5, py = y + 0.5, u = (px * c + py * s) / rx, v = (-px * s + py * c) / ry, d = Math.hypot(u, v);
      if (d > 1 || d < 0.1) continue;
      let turn = Math.atan2(v, u) * 180 / Math.PI - from; turn = ((turn * dir) % 360 + 360) % 360;
      let best = null;
      for (; turn <= Math.abs(span); turn += 360) best = turn; // 한 바퀴가 넘으면 나중에 지나간 쪽이 위에 온다
      if (best === null) continue;
      const t = best / Math.abs(span), thick = wide * t ** 0.8 * Math.min(1, (1 - t) * 14 + 0.25) * (1 - fade * 0.55), q = (1 - d) / thick;
      if (q > 1) continue;
      const streak = Math.floor(q * 9), age = (1 - t) * 0.9 + fade * 0.9, grain = slashNoise(streak, Math.floor(best / 26));
      if (streak > 0 && grain < age * 0.85 - 0.2 + q * 0.3 * fade) continue;
      if (fade > 0.5 && slashNoise(Math.floor(best / 9), streak + 40) < fade - 0.35) continue;
      const tone = Math.min(4, Math.floor((q * 0.75 + (1 - t) * 0.35 + fade * 0.35) * 4.6));
      (split && v < 0 ? out.back : out.front).push(x + Math.round(cx), y + cy, tone);
    }
  },
  // 부딪힌 자리의 섬광: 뾰족한 별 하나와 튀는 조각
  burst(out, x, y, size) {
    for (let j = -size; j <= size; j++) for (let i = -size; i <= size; i++) {
      const a = Math.abs(i), b = Math.abs(j), cross = Math.sqrt(a / size) + Math.sqrt(b / size), diag = Math.sqrt(Math.abs(i + j) / size / 1.3) + Math.sqrt(Math.abs(i - j) / size / 1.3);
      const d = Math.min(cross, diag * 1.12); if (d < 1 && y + j < 0) out.push(Math.round(x) + i, y + j, d < 0.78 ? 0 : d < 0.9 ? 1 : 2);
    }
    for (let n = 0; n < size; n++) this.shard(out, x, y, slashNoise(n, size) * 360, size * (0.8 + slashNoise(n, 7) * 1.1), 2 + Math.floor(slashNoise(n, 3) * 5), n % 3);
  },
  shard(out, x, y, degrees, far, long, tone) {
    const a = heroRad(degrees); for (let i = 0; i < long; i++) { const Y = Math.round(y + Math.sin(a) * (far + i)); if (Y < 0) out.push(Math.round(x + Math.cos(a) * (far + i)), Y, tone); }
  },
  gather(out, x, y, r) { // 검으로 빨려 드는 기운
    for (let n = 0; n < 16; n++) this.shard(out, x, y, n * 22.5 + slashNoise(n, r) * 16, r * (0.55 + slashNoise(n, 5) * 0.6), 3 + Math.floor(slashNoise(n, 9) * 7), 1 + n % 3);
  },
  dust(out, x, way, age) { // 발밑에서 튀는 푸른 조각. way 0이면 양쪽으로
    for (let n = 0; n < 14; n++) {
      const dir = way || (n % 2 ? 1 : -1), far = (6 + slashNoise(n, 1) * 20) * (0.6 + age * 0.55) + (way ? 0 : 20), high = slashNoise(n, 2) * 11 * (age === 1 ? 1 : 1.3), size = age > 1 && n % 2 ? 1 : 2;
      for (let j = 0; j < size; j++) for (let i = 0; i < size * 2 - 1; i++) out.push(Math.round(x + dir * far) + i, -1 - Math.round(high) - j, 1 + n % 4);
    }
  },
  put(S, dots) { const tones = SLASH_TONES.map(c => S.color(c)); for (let i = 0; i < dots.length; i += 3) S.put(dots[i] + S.ox, dots[i + 1] + S.oy, tones[dots[i + 2]]); },
  blit(ctx, x, y, facing, fx, layer, weapon) {
    const dots = this.dots(fx, Math.min(1, weapon.length / WEAPONS.longsword.length))[layer]; if (!dots.length) return;
    const S = heroSlashSheet.begin(); S.lit = true; // 스스로 빛나므로 달빛을 받지 않는다
    this.put(S, dots); S.blit(ctx, x, y, facing);
  }
};
