// 주인공(회귀자)의 그림. 성주가 준 그림에서 되찾은 점(hero-art.js)을 부위별로 움직인다. 설명은 docs/hero-sprite.md
// 얼굴과 머리는 그대로 옮기거나 90도씩만 돌리고, 색은 원본의 것만 쓴다. 자세는 hero-motions.js의 표에 있다.
// 점 하나가 게임 좌표 1칸이다 (다른 픽셀 그림은 2칸). 그래야 원본의 얼굴이 뭉개지지 않는다.
const heroSheet = new PixelSprite(400, 300, 200, 220, 1);
const HERO_BONES = { thigh: 19, shin: 19, arm: 11, forearm: 10, palm: 5 };
const HERO_GRIP = { x: 10, y: 10.5 }, HERO_BALANCE = { x: 45, y: 10.5 }, HERO_HELD = 34; // 검 그림에서 손이 쥐는 자리와 한가운데(눕혀 그렸다). 서 있을 때 검의 각도
const heroRad = d => d * Math.PI / 180;
const heroRound = v => { const r = Math.round(v); return Math.abs(v % 1) === 0.5 && r % 2 ? r - 1 : r; }; // .5는 짝수 쪽으로 (생성기와 같은 반올림)

// 부위 그림: { x, y, w, h, data } 원본에서의 위치와 색
// 옷(skin)을 갈아입을 수 있다. 얼굴과 머리는 어느 옷에서나 같다. 다른 옷의 예는 hero-armor.js
const HeroArt = {
  parts: {}, big: {}, skin: null,
  // draw를 부르는 동안만 skin을 입는다. 부위 그림은 옷마다 따로 기억한다
  dressed(skin, draw) {
    const { parts, big } = this, { flaps } = HeroRig;
    this.skin = skin; this.parts = skin.parts; this.big = skin.big; HeroRig.flaps = skin.flaps;
    try { return draw(); } finally { this.skin = null; this.parts = parts; this.big = big; HeroRig.flaps = flaps; }
  },
  smiling: false, // 대기 자세에서 입꼬리만 올린다 (부산으로 돌아온 순간)
  smile() { const p = this.plain('idleHead'), data = p.data.slice(), dot = (x, y, hex) => { data[y * p.w + x] = heroSheet.color(hex); };
    for (const [x, y, hex] of [[22, 31, '#aa6c77'], [23, 32, '#804e5a'], [24, 32, '#804e5a'], [25, 32, '#804e5a'], [26, 31, '#aa6c77'], [24, 33, '#d0929a'], [20, 29, '#eeb8ba'], [21, 29, '#eeb8ba'], [28, 29, '#eeb8ba']]) dot(x, y, hex); return { ...p, data }; },
  get(name) {
    if (this.smiling && name === 'idleHead') return this.parts.idleSmile ??= this.smile();
    if (this.parts[name]) return this.parts[name];
    if (this.skin && !name.startsWith('torso ') && !name.startsWith('head') && name !== 'idleHead' && name !== 'sword') { const { skin } = this; this.skin = null; try { return skin.parts[name] = skin.remake(name, this.plain(name)); } finally { this.skin = skin; } }
    return this.plain(name);
  },
  plain(name) {
    this.colors ??= new Map(HERO_ART.palette.split(' ').map((c, i) => [HERO_ART.letters[i], heroSheet.color('#' + c)]));
    if (name.startsWith('torso ')) { // 'torso 왼쪽,오른쪽': 자락이 날린 몸통. 몸통을 돌려 그릴 때 쓴다
      const [flap, flapR] = name.slice(6).split(',').map(Number), dots = HeroRig.flapped(flap, flapR), cols = dots.filter((_, i) => i % 3 === 0), rows = dots.filter((_, i) => i % 3 === 1);
      const x = Math.min(...cols), y = Math.min(...rows), w = Math.max(...cols) - x + 1, h = Math.max(...rows) - y + 1, data = new Uint32Array(w * h);
      for (let i = 0; i < dots.length; i += 3) data[(dots[i + 1] - y) * w + dots[i] - x] = dots[i + 2];
      return this.parts[name] = { x, y, w, h, data };
    }
    if (name === 'headBack' || name === 'torsoBack') return this.parts[name] = this.behind(name.slice(0, -4));
    const { x, y, rows } = HERO_ART.parts[name], w = Math.max(...rows.map(r => r.length)), data = new Uint32Array(w * rows.length);
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') data[j * w + i] = this.colors.get(r[i]); });
    return this.parts[name] = { x, y, w, h: rows.length, data };
  },
  // 등 뒤에서 본 모습. 도는 동안만 쓴다. 윤곽은 원본 그대로 두고, 얼굴 자리는 원본의 머리카락으로, 셔츠 자리는 옷감으로 덮는다
  behind(name) {
    const p = this.get(name), data = p.data.slice(), at = (x, y) => p.data[(y - p.y) * p.w + x - p.x] || 0, set = (x, y, c) => { data[(y - p.y) * p.w + x - p.x] = c; };
    const ink = heroSheet.color(HERO_ART.ink), cloth = heroSheet.color(HERO_ART.cloth), shine = heroSheet.color(HERO_ART.shine);
    const edge = (x, y) => !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1), red = c => c & 255;
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      if (!at(x, y)) continue;
      if (name === 'torso') { if (y < 67 && !edge(x, y)) set(x, y, x === 27 && y > 38 ? ink : (x === 20 || x === 34) && y > 44 && y % 7 < 4 ? shine : cloth); }
      else if (y > 7 && x > 4) { // 얼굴과 귀: 가마에서 아래로 흐르는 머리카락
        if (edge(x, y)) { if (red(at(x, y)) > 90) set(x, y, ink); continue; }
        const side = x < 21 ? -1 : 1, strand = Math.floor((x - 21) * side * 20 / (14 + y * 0.35)), k = (strand * 7 + (side > 0 ? 3 : 0)) % 6; // 아래로 갈수록 벌어지는 결
        set(x, y, y > 31 || k === 0 && y > 15 + strand % 5 && y < 30 ? ink : k === 2 && y < 18 + strand % 4 || k === 5 && y > 20 && y < 26 ? shine : cloth);
      }
    }
    return { ...p, data };
  },
  // 90도가 아닌 각도로 돌릴 때 쓰는 8배 그림. 새 색을 만들지 않고 계단만 다듬는다 (Scale2x를 세 번)
  enlarged(name) {
    if (this.big[name]) return this.big[name];
    const p = this.get(name); let w = p.w + 4, h = p.h + 4, a = new Uint32Array(w * h);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) a[(y + 2) * w + x + 2] = p.data[y * p.w + x];
    for (let n = 0; n < 3; n++) {
      const o = new Uint32Array(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, c = a[i], up = y ? a[i - w] : c, down = y < h - 1 ? a[i + w] : c, left = x ? a[i - 1] : c, right = x < w - 1 ? a[i + 1] : c, k = y * 2 * w * 2 + x * 2;
        o[k] = left === up && left !== down && up !== right ? up : c; o[k + 1] = up === right && up !== left && right !== down ? right : c;
        o[k + w * 2] = down === left && down !== right && left !== up ? left : c; o[k + w * 2 + 1] = right === down && right !== up && down !== left ? down : c;
      }
      a = o; w *= 2; h *= 2;
    }
    return this.big[name] = { w, h, data: a };
  }
};

// 그림 한 장을 그리는 도구. 좌표는 두 발 사이의 바닥이 (0, 0)
const HeroRig = {
  // 부위를 돌려 놓은 점 목록 [x, y, 색, ...]. anchor: 원본의 기준점, at: 놓을 자리. 90도 단위는 손실이 없다
  turned(name, anchor, at, degrees) {
    const p = HeroArt.get(name), exact = degrees % 90 === 0, src = exact ? p : HeroArt.enlarged(name), out = [];
    const ax = heroRound(at.x), ay = heroRound(at.y), t = heroRad(degrees), c = exact ? Math.round(Math.cos(t)) : Math.cos(t), s = exact ? Math.round(Math.sin(t)) : Math.sin(t);
    const corners = [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]].map(([x, y]) => [(x - anchor.x) * c - (y - anchor.y) * s, (x - anchor.x) * s + (y - anchor.y) * c]);
    const [xs, ys] = [0, 1].map(k => corners.map(q => q[k]));
    for (let y = Math.floor(Math.min(...ys)) - 1; y <= Math.max(...ys) + 1; y++) for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.max(...xs) + 1; x++) {
      const dx = x + 0.5, dy = y + 0.5; let u = c * dx + s * dy, v = -s * dx + c * dy;
      u += anchor.x - p.x; v += anchor.y - p.y;
      const i = exact ? Math.floor(u + 1e-6) : Math.floor((u + 2) * 8), j = exact ? Math.floor(v + 1e-6) : Math.floor((v + 2) * 8);
      if (i < 0 || j < 0 || i >= src.w || j >= src.h) continue;
      const color = src.data[j * src.w + i]; if (color) out.push(ax + x, ay + y, color);
    }
    return out;
  },
  low(dots) { let y = -Infinity; for (let i = 1; i < dots.length; i += 3) y = Math.max(y, dots[i]); return y; },
  put(S, dots, dy = 0) { for (let i = 0; i < dots.length; i += 3) S.put(dots[i] + S.ox, dots[i + 1] + S.oy + dy, dots[i + 2]); },
  // 몸통. 기울기만큼 줄을 옆으로 밀고, 코트 자락을 뒤로 날린다
  torso(S, hip, lean, flap, flapR, name) {
    const p = HeroArt.get('torso'), hx = heroRound(hip.x), hy = heroRound(hip.y), dots = this.flapped(flap, flapR, name);
    for (let i = 0; i < dots.length; i += 3) S.put(dots[i] - 27 + hx + heroRound(lean * (71 - dots[i + 1]) / 35) + S.ox, dots[i + 1] - 71 + hy + S.oy, dots[i + 2]);
  },
  flaps: {},
  flapped(flap = 0, flapR = 0, name = 'torso') { // 원본 좌표의 점 목록. 크게 날릴 때는 자락 끝이 위로 들린다
    const key = name + flap + ',' + flapR; if (this.flaps[key]) return this.flaps[key];
    const p = HeroArt.get(name), out = [], at = (x, y) => p.data[(y - p.y) * p.w + x - p.x];
    const reach = (power, y) => power > 5 ? heroRound(power * clamp((y - 49) / 21, 0, 1) ** 1.3) : heroRound(power * (y - 56) / 14);
    for (let y = p.y; y < p.y + p.h; y++) {
      const row = []; for (let x = p.x; x < p.x + p.w; x++) if (at(x, y)) row.push(x);
      const first = row[0], last = row[row.length - 1], open = y >= (Math.max(flap, flapR) > 5 ? 50 : 57) && y < 71, lift = (power, n) => power > 5 ? -Math.round(n * 0.34) : 0;
      const dl = open && flap && first < 20 ? Math.max(0, reach(flap, y)) : 0, dr = open && flapR && last > 35 ? Math.max(0, reach(flapR, y)) : 0;
      for (const x of row) if (!(dl && x < 20) && !(dr && x > 35)) out.push(x, y, at(x, y));
      if (dl) for (let x = first - dl; x < 20; x++) out.push(x, y + lift(flap, 20 - x), x + dl < 20 ? at(x + dl, y) || at(19, y) : at(19, y));
      if (dr) for (let x = 36; x <= last + dr; x++) out.push(x, y + lift(flapR, x - 35), x - dr > 35 ? at(x - dr, y) || at(19, y) : at(19, y));
    }
    return this.flaps[key] = out;
  },
  // 마디를 이은 팔다리. radii: 마디마다 [시작 굵기, 끝 굵기]의 절반. cut: 잘린 끝을 붉게
  limb(S, points, radii, cut = false) {
    if (HeroArt.skin) { HeroArt.skin.limb(S, points, radii, cut); return; }
    const ink = S.color(HERO_ART.ink), cloth = S.color(HERO_ART.cloth), shine = S.color(HERO_ART.shine), most = Math.max(...radii.flat()) + 1;
    const xs = points.map(p => p.x), ys = points.map(p => p.y), x0 = Math.floor(Math.min(...xs) - most), y0 = Math.floor(Math.min(...ys) - most), w = Math.ceil(Math.max(...xs) + most) - x0 + 2, h = Math.ceil(Math.max(...ys) + most) - y0 + 2;
    const side = new Float64Array(w * h).fill(99), red = cut && new Uint8Array(w * h), end = points[points.length - 1];
    for (let n = 0; n < radii.length; n++) {
      const a = points[n], b = points[n + 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.max(Math.hypot(dx, dy), 1e-6), [ra, rb] = radii[n];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const px = x + x0 + 0.5 - a.x, py = y + y0 + 0.5 - a.y, t = clamp((px * dx + py * dy) / len / len, 0, 1), r = ra + (rb - ra) * t;
        if (Math.hypot(px - t * dx, py - t * dy) >= r) continue;
        const i = y * w + x; side[i] = Math.min(side[i], 9, (px * dy - py * dx) / len / r);
        if (red && Math.hypot(x + x0 + 0.5 - end.x, y + y0 + 0.5 - end.y) < rb) red[i] = 1;
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (side[i] === 99) continue;
      const edge = side[i - 1] === 99 || side[i + 1] === 99 || side[i - w] === 99 || side[i + w] === 99, lit = side[i] < -0.45 && side[i] > -0.8 && Math.floor((y + y0 + 184) / 3) % 3 !== 0;
      S.put(x + x0 + S.ox, y + y0 + S.oy, edge ? ink : red && red[i] ? S.color(BLOOD[1]) : lit ? shine : cloth);
    }
  },
  bone(from, degrees, length) { const a = heroRad(degrees); return { x: from.x + Math.sin(a) * length, y: from.y + Math.cos(a) * length }; },
  // 골반에서 발목까지. 무릎은 앞으로 굽는다
  leg(S, hip, [x, lift, toe], air, lost) {
    const { thigh, shin } = HERO_BONES, goal = { x, y: -10 - lift }, dx = goal.x - hip.x, dy = goal.y - hip.y;
    const d = Math.max(8, Math.min(Math.hypot(dx, dy), thigh + shin - 0.05)), turn = Math.atan2(dx, dy) + Math.acos(clamp((thigh ** 2 + d * d - shin ** 2) / (2 * thigh * d), -1, 1));
    const knee = { x: hip.x + thigh * Math.sin(turn), y: hip.y + thigh * Math.cos(turn) }, kx = goal.x - knee.x, ky = goal.y - knee.y, k = shin / Math.hypot(kx, ky), ankle = { x: knee.x + kx * k, y: knee.y + ky * k };
    if (lost) { this.limb(S, [hip, between(hip, knee, 0.55)], [[7, 6]], true); return; }
    const shoe = this.turned('shoe', { x: 31, y: 109 }, { x: ankle.x, y: ankle.y + 2 }, toe), drop = lift === 0 && !air ? -1 - this.low(shoe) : 0; // 딛는 발은 늘 같은 바닥선에 닿는다
    this.put(S, shoe, drop); ankle.y += drop;
    this.limb(S, [hip, knee, { x: ankle.x - (ankle.x - knee.x) / shin, y: ankle.y - (ankle.y - knee.y) / shin }], [[7, 6], [6, 4.9]]);
  },
  // 손에 쥔 검. 바닥을 뚫으면 길이는 그대로 두고 각도만 수평 쪽으로 든다
  held(at, degrees, air) {
    for (let a = degrees, n = 0; ; a += a < 90 ? -2 : 2, n++) { const dots = this.turned('sword', HERO_GRIP, at, a); if (air || n > 60 || this.low(dots) < 0) return dots; }
  },
  // 다른 무기를 들었을 때: 그 무기의 색과 길이로
  other(S, hand, degrees, weapon) {
    const a = heroRad(90 - degrees), at = d => boneEnd(hand, a, d), { grip, blade: steel, edge, wide } = weapon.look, tip = Math.max(12, weapon.length - 2), side = d => boneEnd(at(5), a + Math.PI / 2, d);
    S.limb(at(-8), at(4), 4, 4, [grip, grip, '#2c1b22']); S.limb(at(5), at(tip - 5), wide + 1, wide + 1, [steel, steel, edge ?? steel]); S.limb(at(tip - 6), at(tip), wide, 2, [steel, steel, edge ?? steel], null); S.limb(side(-wide - 2), side(wide + 2), 3.5, 3.5, [grip, grip, '#3a2a24']);
  },

  // 자세 한 장을 그린다. f: hero-motions.js의 한 줄
  //   weapon 든 무기, missing 잃은 팔다리
  draw(S, f, { weapon, missing = {}, air = false, sway = 0, bare = false, headless = false } = {}) {
    if (f.smear) this.put(S, HeroArt.skin ? HeroArt.skin.smear(HeroSmear.dots(f, missing)) : HeroSmear.dots(f, missing)); // 늘어난 몸은 맨 뒤에 깔린다
    if (!f.back) HeroArt.skin?.cape(S, f, sway);
    const { arm, forearm, palm } = HERO_BONES, hip = { x: f.hip[0], y: f.hip[1] }, lean = (f.lean ?? 0) + sway, tilt = heroRad(f.trot ?? 0);
    const body = (x, y) => { const dx = x - 27, dy = y - 71; return f.trot === undefined ? { x: hip.x + dx + lean * (71 - y) / 35, y: hip.y + dy } : { x: hip.x + Math.cos(tilt) * dx - Math.sin(tilt) * dy, y: hip.y + Math.sin(tilt) * dx + Math.cos(tilt) * dy }; };
    const oneArm = missing.leftArm || missing.rightArm, noArms = missing.leftArm && missing.rightArm, neck = body(27, 35), [hx, hy] = f.ho ?? [0, 0];
    let shoulder = body(f.back ? 40.5 : 13.5, 43), [upper, lower] = f.near ?? [0, 0], behind = !!f.armback;
    const sword = f.sword ?? HERO_HELD, back = f.z === 'back', target = f.hand && { x: f.hand[0], y: f.hand[1] };
    if (target) { // 어깨를 돌려서라도 손을 그 자리에 둔다. 팔 길이는 그대로다
      const reach = forearm + palm; let dx = target.x - shoulder.x, dy = target.y - shoulder.y, d = Math.hypot(dx, dy);
      const roll = clamp(d - arm - reach + 0.5, 0, 10); if (roll) { shoulder = { x: shoulder.x + dx / d * roll, y: shoulder.y + dy / d * roll }; dx = target.x - shoulder.x; dy = target.y - shoulder.y; d = Math.hypot(dx, dy); }
      d = clamp(d, 5, arm + reach - 0.05);
      const base = Math.atan2(dx, dy), bend = Math.acos(clamp((arm * arm + d * d - reach * reach) / (2 * arm * d), -1, 1)), elbow = { x: shoulder.x + Math.sin(base - bend) * arm, y: shoulder.y + Math.cos(base - bend) * arm };
      upper = (base - bend) * 180 / Math.PI; lower = Math.atan2(shoulder.x + Math.sin(base) * d - elbow.x, shoulder.y + Math.cos(base) * d - elbow.y) * 180 / Math.PI;
      behind = behind || target.y < neck.y + 3; // 높이 든 팔은 얼굴을 가리지 않게 머리 뒤로
    }
    const elbow = this.bone(shoulder, upper, arm), wrist = this.bone(elbow, lower, forearm), grip = this.bone(wrist, lower, palm), far = body(f.back ? 17.5 : 36.5, 43), farElbow = this.bone(far, f.far[0], arm), farWrist = this.bone(farElbow, f.far[1], forearm);
    const drawSword = () => { if (!weapon || f.drop || bare) return; if (weapon === WEAPONS.longsword) this.put(S, this.held(grip, sword, air)); else this.other(S, grip, sword, weapon); };
    const nearArm = () => { if (noArms) { this.limb(S, [shoulder, between(shoulder, elbow, 0.7)], [[5.4, 5]], true); return; } this.limb(S, [shoulder, elbow, wrist], [[5.4, 4.8], [4.8, 4.4]]); this.put(S, this.turned('hand', { x: 8.5, y: 62.5 }, wrist, -lower)); };
    if (back) drawSword();
    if (f.back) { nearArm(); behind = null; }
    if (oneArm) this.limb(S, [far, between(far, farElbow, 0.7)], [[5, 4.6]], true); else { this.put(S, this.turned('fhand', { x: 41.5, y: 63 }, farWrist, -f.far[1])); this.limb(S, [far, farElbow, farWrist], [[5, 4.4], [4.4, 4]]); }
    // 왼쪽으로 돈 부위는 좌우로 뒤집어 그린다. 검은 계속 같은 손에 있다
    const M = { ox: S.ox, oy: S.oy, color: c => S.color(c), put: (x, y, c) => S.put(2 * S.ox - 1 - x, y, c) }, over = q => ({ x: -q.x, y: q.y }), side = f.turn || f.twist;
    const leg = (root, [x, lift, toe], lost) => f.turn || f.stride ? this.leg(M, over(root), [-x, lift, toe], air, lost) : this.leg(S, root, [x, lift, toe], air, lost);
    leg(body(31, 70), f.ff, missing.leftLeg); leg(body(24, 70), f.nf, missing.rightLeg);
    if (f.back) this.torso(S, hip, lean, f.flap, f.flapR, 'torsoBack'); else if (side && f.trot !== undefined) this.put(M, this.turned(`torso ${f.flapR ?? 0},${f.flap ?? 0}`, { x: 27, y: 71 }, over(hip), -f.trot)); else if (side) this.torso(M, over(hip), -lean, f.flapR, f.flap); else if (f.trot === undefined) this.torso(S, hip, lean, f.flap, f.flapR); else this.put(S, this.turned(f.flap || f.flapR ? `torso ${f.flap ?? 0},${f.flapR ?? 0}` : 'torso', { x: 27, y: 71 }, hip, f.trot));
    if (f.back) HeroArt.skin?.cape(S, f, sway);
    if (behind) nearArm();
    const top = { x: neck.x + hx, y: neck.y + hy }; if (!headless) { const skull = this.turned(f.back ? 'headBack' : 'head', { x: 27, y: 35 }, f.turn ? over(top) : top, 90 * (f.hq ?? 0)); this.put(f.turn ? M : S, skull); HeroArt.skin?.visage(S, skull, !!f.turn); }
    if (!back) drawSword();
    if (behind === false) nearArm();
    if (f.settle) this.shift(S, S.oy - 1 - S.y1);
    if (f.drop && weapon) { const [x, y, a] = f.drop, dots = weapon === WEAPONS.longsword ? this.turned('sword', HERO_BALANCE, { x, y }, a) : []; this.put(S, dots, y === 0 || this.low(dots) >= 0 ? -1 - this.low(dots) : 0); }
    return grip;
  },
  shift(S, dy) { // 그린 것을 통째로 위아래로 옮긴다
    if (!dy) return;
    const { x0, x1, y0, y1, w } = S, copy = S.data.slice();
    for (let y = y0; y <= y1; y++) S.data.fill(0, y * w + x0, y * w + x1 + 1);
    S.x0 = S.w; S.y0 = S.h; S.x1 = S.y1 = -1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = copy[y * w + x]; if (c) S.put(x, y + dy, c); }
  },
  // 대기: 원본 그림을 층으로 나눠 그대로 쓴다. 숨을 쉬고, 머리끝과 코트 자락이 한 점씩 흔들린다
  idle(S, i, armed) {
    const body = [0, 0, 1, 2, 2, 2, 1, 0][i], head = [0, 0, 1, 1, 2, 2, 1, 1][i], arms = [0, 0, 0, 1, 2, 2, 2, 1][i];
    const layer = (name, dy, sway) => { const p = HeroArt.get(name);
      for (let y = 0; y < p.h; y++) { const row = Array.from(p.data.subarray(y * p.w, (y + 1) * p.w)), sy = y + p.y; let shift = null;
        if (sway && sy >= sway[0] && sy < sway[1]) { const first = row.findIndex(c => c), end = sway[2] - p.x; if (first >= 0 && first < end) { shift = row[first]; for (let x = first; x < end - 1; x++) row[x] = row[x + 1] && p.data[y * p.w + x + 1]; S.put(first - 1 + p.x - 25 + S.ox, sy - 118 + S.oy + dy, shift); } }
        for (let x = 0; x < p.w; x++) if (row[x]) S.put(x + p.x - 25 + S.ox, sy - 118 + S.oy + dy, row[x]); } };
    HeroArt.skin?.idleCape(S, i);
    layer('idleLegs', 0); layer('idleFar', arms); layer('idleTorso', body, i >= 4 && [61, 71, 20]); layer('idleHead', head, i >= 3 && i <= 6 && [18, 28, 12]);
    if (armed) this.put(S, this.turned('sword', HERO_GRIP, { x: -16.5, y: -50.5 + arms }, HERO_HELD));
    layer('idleArm', arms);
    HeroArt.skin?.idleOver(S, arms, head);
  },
  // 몸을 말고 도는 그림. quarter: 90도씩 돌린 횟수. foot: 바닥에 붙일지, 공중에서 몸 가운데를 축으로 돌릴지
  ball(S, quarter, options, foot) {
    this.draw(S, BALL, { ...options, air: true, bare: true });
    const { x0, x1, y0, y1, w } = S, dots = [], q = ((quarter % 4) + 4) % 4;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = S.data[y * w + x]; if (!c) continue; let a = x - (x0 + x1 >> 1), b = y - (y0 + y1 >> 1); for (let n = 0; n < q; n++) [a, b] = [-b, a]; dots.push(a, b, c); }
    S.begin();
    const dy = foot ? -1 - this.low(dots) : -48;
    if (options.weapon === WEAPONS.longsword) this.put(S, this.turned('sword', HERO_GRIP, { x: 0, y: dy }, [-8, -130, -80, -35][q]));
    this.put(S, dots, dy);
  }
};

// 방어와 패링은 몇 번째 자세인지(act.stance)에 따라 윗몸이 바뀐다. 바뀌는 동안은 앞 자세와의 사이를 한두 장 그리고, 버티는 동안에는 숨을 쉬듯 조금씩 움직인다
const heroStances = new Map();
function heroStance(name, frame, step, { stance = 0, stanceTime = Infinity }) {
  const all = HERO_GUARDS.length, now = Math.max(0, stance) % all, moving = name !== 'parry' && stanceTime < 0.09 ? Math.floor(stanceTime / 0.045) : 2, breath = moving === 2 && name === 'guard' && stanceTime % 1.1 > 0.55 ? 1 : 0;
  const key = [name, step, now, moving, breath].join(); if (heroStances.has(key)) return heroStances.get(key);
  let f = HERO_GUARDS[now]; if (moving < 2) { const last = HERO_GUARDS[(now + all - 1) % all]; f = HeroSmear.between({ ...last, lean: last.lean ?? 0, trot: last.trot ?? 0 }, f, moving ? 0.8 : 0.45); }
  const [x, y] = f.hip, made = name === 'guardWalk' ? { ...f, hip: frame.hip, nf: frame.nf, ff: frame.ff } : name === 'parry' ? { ...f, hip: [x + 3, y - 1], hand: [f.hand[0] + 4, f.hand[1] - 1], flap: (f.flap ?? 0) + 2 } : { ...f, hip: [x, y + breath], hand: [f.hand[0], f.hand[1] + breath] };
  heroStances.set(key, made); return made;
}
// 지금 보여 줄 그림을 고른다. act: 엔진이 알려 주는 동작 { name, time, duration, attack, phase, progress, grounded, sway }
function heroFrame(act) {
  const { name = 'idle', time = 0, duration = 1, attack, phase, progress = 0 } = act, combo = HERO_COMBO[attack]?.[phase];
  if (combo) return { frame: combo[Math.min(combo.length - 1, Math.floor(progress * combo.length))], combo: true, air: act.grounded === false };
  const motion = HERO_MOTIONS[name] ?? HERO_MOTIONS.stand, n = motion.frames.length;
  const i = motion.gait ? Math.floor(((time / duration) % 1 + 1) % 1 * n) : Math.min(n - 1, Math.floor(time * motion.fps));
  return { frame: name === 'guard' || name === 'guardWalk' || name === 'parry' ? heroStance(name, motion.frames[i], i, act) : motion.frames[i], air: !!motion.air };
}
// 완성한 주인공 그림(달빛을 입히기 전)을 기억해 두었다가 다시 쓴다. 같은 자세를 매 장 부위부터 다시 만들지 않는다
const heroPictures = new Map(), HERO_PICTURES = 400; // 넘치면 먼저 넣은 것부터 버린다
const heroMarks = new WeakMap(); // 자세 그림과 무기 객체마다 붙이는 번호
let heroMarkCount = 0;
const heroMark = v => { if (!v) return 0; let n = heroMarks.get(v); if (!n) heroMarks.set(v, n = ++heroMarkCount); return n; };
// key가 같으면 같은 그림이다. key가 false면 기억하지 않는다 (물결치는 망토처럼 매번 달라지는 그림)
function heroPicture(key, draw) {
  const kept = key && heroPictures.get(key);
  if (kept) { heroSheet.show(kept); return; }
  draw(heroSheet);
  if (!key) return;
  heroPictures.set(key, heroSheet.keep());
  if (heroPictures.size > HERO_PICTURES) heroPictures.delete(heroPictures.keys().next().value);
}
function drawPixelHero(ctx, x, y, facing, pose, { weapon = null, spin = 0, tint = null, missing = {}, act = {} } = {}) {
  let slash = null;
  if (HERO_MOTIONS[act.name]?.trail && !act.attack && !tint && typeof document !== 'undefined') HeroTrail.draw(ctx, x, y, facing, act.name, act.time, missing);
  const S = heroSheet.begin(), whole = !Object.values(missing).some(Boolean), options = { weapon, missing, sway: Math.round((act.sway ?? 0) * 18) };
  const keeps = !HeroArt.skin && !HeroArt.smiling; // 갈아입은 옷(망토)과 웃는 얼굴은 기억하지 않는다
  if (spin || act.name === 'vault') HeroRig.ball(S, Math.round(spin / (Math.PI / 2)), options, false); // 몸을 말고 도는 그림도 그때그때 만든다
  else if ((act.name ?? 'idle') === 'idle' && !HERO_COMBO[act.attack] && whole && (!weapon || weapon === WEAPONS.longsword)) {
    const i = Math.floor((act.time ?? 0) * 8) % 8;
    heroPicture(keeps && `idle|${i}|${heroMark(weapon)}`, () => HeroRig.idle(S, i, !!weapon));
  } else {
    const { frame, combo, air } = heroFrame(HERO_MOTIONS[act.name] || HERO_COMBO[act.attack] ? act : { ...act, name: 'stand' });
    const drawn = air && combo ? { ...frame, nf: HERO_MOTIONS.fall.frames[0].nf, ff: HERO_MOTIONS.fall.frames[0].ff } : frame;
    const making = drawn.smear && HeroSmear.from.has(drawn) && !HeroSmear.dots(drawn, missing).length; // 스미어가 아직 만들어지는 중인 장
    const lost = whole ? '' : Object.keys(missing).filter(k => missing[k]).join();
    heroPicture(keeps && !making && `${heroMark(frame)}|${air ? combo ? 2 : 1 : 0}|${heroMark(weapon)}|${lost}|${options.sway}`, () => HeroRig.draw(S, drawn, { ...options, air }));
    if (frame.fx && !tint && weapon) slash = frame.fx;
  }
  if (tint) S.paint(tint);
  if (slash) HeroSlash.blit(ctx, x, y, facing, slash, 'back', weapon);
  S.blit(ctx, x, y, facing);
  if (slash) HeroSlash.blit(ctx, x, y, facing, slash, 'front', weapon);
}
// 손에서 떨어진 주인공의 검. 기존 그림과 같은 자리에 그린다
function drawHeroSwordOnGround(ctx, loose) {
  const S = heroSheet.begin(), a = 90 - loose.angle * 180 / Math.PI, lift = loose.stuck ? 0 : Math.max(0, Math.abs(Math.cos(loose.angle)) * loose.weapon.length / 2 - loose.h / 2);
  HeroRig.put(S, HeroRig.turned('sword', HERO_BALANCE, { x: 0, y: -80 }, a));
  S.blit(ctx, loose.x + loose.w / 2, loose.y + loose.h / 2 - lift + 80);
}
