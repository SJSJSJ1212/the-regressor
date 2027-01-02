// 두 번째 보스 '기생목'의 그림과 몸동작. 기존 그림과 픽셀 그림이 같은 뼈대를 쓰고, 붓(pen)만 다르다.
// 자세: lean 기울기, crouch 몸 낮춤, open 가슴의 입이 벌어진 정도, crown 가지가 솟은 정도, raise 쉬는 촉수가 고개를 든 정도
const TREE_STAND = { lean: 0.03, crouch: 0, open: 0.15, crown: 0, raise: 0 };
const tree = changes => ({ ...TREE_STAND, ...changes });
const treePose = (changes, duration = 1) => ({ duration, loop: false, keys: [tree(changes)] });
const PARASITE_CLIPS = {
  idle: { duration: 3.2, loop: true, keys: [tree({}), tree({ crouch: 5, open: 0.3, crown: 4, lean: -0.02 })] },
  walk: { duration: 1.6, loop: true, keys: [tree({ lean: 0.1, crouch: 2 }), tree({ lean: 0.03, crouch: 8 }), tree({ lean: 0.1, crouch: 2 }), tree({ lean: 0.17, crouch: 8 })] },
  stabReady: treePose({ lean: -0.16, crouch: 6, open: 0.35, crown: 6, raise: 1 }), stabStrike: treePose({ lean: 0.14, crouch: 8, open: 0.55, raise: 0.8 }),
  callReady: treePose({ lean: 0.1, crouch: 20, open: 0.2, crown: -6, raise: 0.5 }), callStrike: treePose({ lean: -0.06, crouch: 4, open: 0.7, crown: 10, raise: 0.9 }), // 뿌리를 땅에 박고 부른다
  grabReady: { duration: 1, loop: false, keys: [tree({ lean: -0.1, open: 0.6, crown: -8, raise: -1 }), tree({ lean: -0.24, crouch: 10, open: 1, crown: -12, raise: -1 })] }, // 다른 촉수는 모두 늘어뜨리고 입을 벌린다
  grabStrike: treePose({ lean: 0.24, crouch: 10, open: 1, crown: 4, raise: -1 }),
  chargeReady: { duration: 0.8, loop: false, keys: [tree({ lean: -0.1, crouch: 8, crown: 6 }), tree({ lean: -0.26, crouch: 24, open: 0.5, crown: -6 })] },
  chargeStrike: treePose({ lean: 0.52, crouch: 14, open: 1, crown: -14 }),
  slamReady: treePose({ lean: -0.26, crouch: -8, open: 0.5, crown: 16 }), slamStrike: treePose({ lean: 0.42, crouch: 20, open: 0.8, crown: -10 }),
  fieldReady: { duration: 0.9, loop: false, keys: [tree({ crouch: 10, open: 0.3 }), tree({ crouch: 34, open: 0, crown: -16, raise: -1 })] }, // 온몸을 땅에 누른다
  fieldStrike: treePose({ crouch: -10, open: 1, crown: 20, raise: 1 }),
  rouse: { duration: 0.9, loop: false, keys: [tree({ crouch: 26, crown: -14 }), tree({ crouch: -12, open: 1, crown: 22, raise: 1 }), tree({ crouch: -10, open: 1, crown: 20, raise: 1 })] },
  stagger: treePose({ lean: -0.3, crouch: 20, open: 0.9, crown: -12, raise: -1 }),
  dead: { duration: 2.6, loop: false, keys: [tree({ lean: -0.2, crouch: 10, open: 1, crown: 10 }), tree({ lean: 0.05, crouch: 26, open: 0.7, crown: -14, raise: -1 }), tree({ lean: 0.22, crouch: 44, open: 0.3, crown: -26, raise: -1 })] }
};

const TREE_TONES = {
  bark: ['#7d6a55', '#4a3b35', '#2a2027'], deep: ['#57473f', '#33282b', '#1d161d'], vine: ['#9dbb5f', '#55743c', '#2c4230'],
  tip: ['#f3e3b0', '#c9a86a', '#7d5a3c'], leaf: ['#5d6a3a', '#333f2b', '#1b2420'], thorn: ['#ff9a80', '#c2413a', '#6b1d2b']
};
const TREE_DRY = ['#a99a86', '#6f6259', '#3d3538']; // 말라 죽은 색
const TREE_GLOW = ['#c9f26b', '#ffc247', '#ff5138'];  // 페이즈마다 심장의 빛
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');

// 두 그림 스타일의 붓. limb 둥근 막대, poly 다각형, dot 점
const treePixelPen = S => ({ limb: (a, b, wa, wb, tones, sep) => S.limb(a, b, wa, wb, tones, sep), poly: (q, tones) => S.poly(q, tones), dot: (at, r, color) => S.disc(at, r / PIXEL, color), sheet: S }); // sheet: 스미어는 픽셀 붓에서만 그린다
function treeInkPen(ctx, flash) {
  const fill = (color, draw) => { ctx.fillStyle = flash ? '#fff6e0' : color; ctx.beginPath(); draw(); ctx.fill(); };
  return {
    limb(a, b, wa, wb, [, base]) {
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d / 2, ny = (b.x - a.x) / d / 2;
      fill(base, () => { ctx.moveTo(a.x + nx * wa, a.y + ny * wa); ctx.lineTo(b.x + nx * wb, b.y + ny * wb); ctx.lineTo(b.x - nx * wb, b.y - ny * wb); ctx.lineTo(a.x - nx * wa, a.y - ny * wa); });
      fill(base, () => ctx.arc(a.x, a.y, wa / 2, 0, 7)); fill(base, () => ctx.arc(b.x, b.y, wb / 2, 0, 7));
    },
    poly: (q, [, base]) => fill(base, () => q.forEach(p => ctx.lineTo(p.x, p.y))),
    dot: (at, r, color) => fill(color, () => ctx.arc(at.x, at.y, r, 0, 7))
  };
}

const TREE_SIZE = 1.28; // 몸통 그림의 크기. 판정 상자와 촉수의 길이는 그대로다
// 쉬는 촉수 여섯 가닥: 몸통의 어디에서(up 높이, side 좌우), 얼마나 길게, 흔들리는 박자
const TREE_VINES = [
  { up: 150, side: 20, long: 104, sway: 0 }, { up: 126, side: 26, long: 88, sway: 1.7 }, { up: 100, side: 27, long: 74, sway: 3.1 },
  { up: 148, side: -20, long: 100, sway: 2.3 }, { up: 122, side: -26, long: 92, sway: 4.4 }, { up: 98, side: -27, long: 72, sway: 5.2 }
];

const ParasiteArt = {
  // e에는 전투 중인 적뿐 아니라 인벤토리의 견본(action이 없다)도 들어온다
  state(e) {
    const dead = e.state === 'dead', gone = dead ? clamp(e.timer / (e.fadeTime ?? 1.4), 0, 1) : 0, emerged = e.emerged ?? 1;
    return { p: Body.leaned(e.anim.pose, e), dead, gone, time: (e.anim.time ?? 0) + (e.timer ?? 0),
      grow: dead ? 1 - 0.72 * clamp((gone - 0.55) / 0.35, 0, 1) ** 2 : 0.24 + 0.76 * clamp((emerged - 0.3) / 0.45, 0, 1) ** 0.7, // 땅에서 자라나고, 말라서 주저앉는다
      dry: dead ? clamp(gone / 0.6, 0, 1) : clamp(1 - emerged * 1.6, 0, 1), left: dead ? clamp((1 - gone) / 0.22, 0, 1) : 1 };
  },
  paint(pen, e) {
    const s = this.state(e), { p, grow, dry } = s, { action } = e, attack = action?.attack ?? null, phase = e.phase ?? 0;
    const tones = Object.fromEntries(Object.entries(TREE_TONES).map(([k, c]) => [k, dry ? c.map((x, i) => mixHex(x, TREE_DRY[i], dry)) : c]));
    const place = q => ({ x: q.x * (0.45 + 0.55 * grow), y: q.y * grow });
    const draw = { limb: (a, b, wa, wb, t, sep) => pen.limb(place(a), place(b), wa * (0.5 + 0.5 * grow), wb * (0.5 + 0.5 * grow), t, sep), poly: (q, t) => pen.poly(q.map(place), t), dot: (at, r, c) => pen.dot(place(at), r * (0.4 + 0.6 * grow), c) };
    // 몸통은 뿌리가 박힌 채 활처럼 휜다: 높이 올라갈수록 많이 기운다 (아래 0.4배, 꼭대기 1.15배)
    const up = (d, side = 0) => { const h = d * TREE_SIZE, w = side * TREE_SIZE, a = p.lean * (0.4 + 0.75 * clamp(d / 184, 0, 1)); return { x: Math.sin(a) * h + w * Math.cos(a), y: -(h - p.crouch * Math.min(1, d / 90)) * Math.cos(a) + w * Math.sin(a) }; };
    const time = Math.floor(s.time * 10) / 10, glow = dry ? mixHex(TREE_GLOW[Math.min(2, phase)], '#4a4040', dry) : TREE_GLOW[Math.min(2, phase)];
    const rush = attack?.id !== 'treeCharge' || action.phase === 'windup' ? 0 : action.phase === 'active' ? clamp(action.progress * 4, 0, 1) : 1 - action.progress; // 돌진하는 정도
    const scene = { draw, tones, up, p, time, glow, dry, s, rush };
    const waiting = action && action.phase !== 'recovery' ? attack.beat?.next ?? [] : []; // 아직 찌르지 않은 촉수들
    const used = TREE_VINES.map((_, i) => attack?.beat && action.phase !== 'recovery' && attack.sprout === 'body' && i === this.vineOf(attack.beat.at));

    this.canopy(scene, -1);
    TREE_VINES.forEach((v, i) => { if (v.side < 0 && !used[i]) this.idleVine(scene, v, i, this.poised(attack, waiting, i)); });
    this.trunk(scene);
    this.canopy(scene, 1);
    TREE_VINES.forEach((v, i) => { if (v.side > 0 && !used[i]) this.idleVine(scene, v, i, this.poised(attack, waiting, i)); });
    const striking = e.state === 'attack' && !(action && action.phase === 'recovery' && action.progress > 0.25), slam = attack?.id === 'treeSlam';
    const smear = () => { if (pen.sheet && attack && !attack.field) this.smear(pen.sheet, scene, e, attack); };
    if (slam) smear(); // 내려찍는 가지의 궤적은 앞쪽 잎 위를 지나간다
    if (striking) this.weapon(scene, e, attack, action);
    if (!slam) smear();
  },
  // 덩굴, 붙잡는 손, 내려찍는 가지, 발밑 촉수의 스미어. 돌진할 때는 몸통의 뒤쪽 선도 끌린다
  smear(S, { tones, up }, e, attack) {
    const rig = ago => {
      const w = attack.sprout ? Combat.pathAt(attack, clamp(e.action.progress - ago / attack.active, 0, 1)) : FoeMotion.weapon(e, ago);
      return { w, along: k => ({ x: w.x + Math.sin(w.angle) * w.length * k, y: w.y + Math.cos(w.angle) * w.length * k }) };
    };
    const slam = attack.id === 'treeSlam';
    foeSmear(S, e, rig, [
      { blade: true, wide: attack.severs ? 40 : slam ? 30 : attack.sprout === 'ground' ? 20 : 18, over: slam, tones: slam ? tones.tip : attack.severs || attack.sprout === 'ground' ? tones.thorn : attack.lunge ? tones.tip : tones.vine, seg: r => [r.along(slam ? 0.5 : 0.75), r.along(1)] },
      ...(attack.lunge ? [{ tones: tones.bark, seg: () => [up(40, -30), up(170, -30)] }] : [])
    ]);
  },
  vineOf(beat) { return [0, 1, 2, 3, 4, 5][beat % 6]; }, // 몇 번째 박자에 어느 가닥이 찌르는지
  // 차례를 기다리는 촉수는 고개를 든다. 1은 바로 다음, 그 뒤로 갈수록 낮다. 기다리지 않으면 0
  poised(attack, waiting, i) {
    const ahead = waiting.findIndex((shape, n) => shape === 'front' && this.vineOf(attack.beat.at + 1 + n) === i);
    return ahead < 0 ? 0 : 1 - Math.min(3, ahead) * 0.16;
  },

  // 휘어진 촉수. from에서 mid를 지나 to까지
  curve({ draw }, from, mid, to, wa, wb, tones, tip = null) {
    const n = 7, at = t => ({ x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * mid.x + t * t * to.x, y: Math.min(-2, (1 - t) ** 2 * from.y + 2 * t * (1 - t) * mid.y + t * t * to.y) });
    for (let i = 0; i < n; i++) {
      const end = i === n - 1;
      draw.limb(at(i / n), at((i + 1) / n), lerp(wa, wb, i / n), end && tip ? 2 : lerp(wa, wb, (i + 1) / n), end && tip ? tip : tones, i ? null : undefined);
    }
  },
  idleVine(scene, v, i, poised) {
    const { up, p, time, tones, dry } = scene, root = up(v.up, v.side), out = Math.sign(v.side), lift = poised || Math.max(0, p.raise) * 0.35, hang = Math.max(0, -p.raise);
    const sway = Math.sin(time * (poised ? 9 : 2.4) + v.sway) * (poised ? 3 : 9) * (1 - dry);
    const to = poised ? { x: root.x * 0.5 + 34 + i * 7, y: root.y - 62 * poised + sway - i * 3 } // 앞을 겨누고 멈춘다
      : { x: root.x + out * v.long * (0.55 + 0.25 * lift - 0.3 * hang) + sway, y: Math.min(-3, root.y + v.long * (0.75 - 1.2 * lift + 0.3 * hang)) };
    const mid = poised ? { x: root.x + out * 66, y: root.y - 72 * poised } : { x: root.x + out * v.long * 0.7, y: root.y - 26 - 30 * lift + 30 * hang };
    this.curve(scene, root, mid, to, 11, 5, tones.vine, tones.tip);
  },
  trunk({ draw, tones, up, p, time, glow, dry, rush }) {
    for (const [x, w, dx] of [[-112, 10, -24], [-74, 14, -16], [-36, 17, -8], [114, 10, 24], [76, 14, 17], [38, 17, 9]]) { // 땅을 움켜쥔 뿌리. 걸을 때 꿈틀거린다
      const out = x * (1 + rush * (x > 0 ? 0.18 : 0.32)), low = x < 0 ? 15 * rush : 0; // 돌진할 때 앞 뿌리는 뻗고 뒤 뿌리는 끌린다
      const knee = { x: out * 0.62, y: -27 + low - 6 * Math.sin(time * 3 + x) * (1 - dry) };
      draw.limb(up(30, dx), knee, w + 7, w, tones.bark); draw.limb(knee, { x: out, y: -3 }, w, 4, tones.bark);
    }
    draw.poly([{ x: -50, y: -2 }, up(40, -30), up(92, -35), up(136, -26), up(176, -32), up(184, -6), up(178, 28), up(134, 27), up(94, 36), up(40, 31), { x: 52, y: -2 }], tones.bark);
    for (const [a, b, c, d] of [[20, -22, 84, -27], [96, -26, 160, -22], [18, 17, 60, 23], [118, 21, 168, 20]]) draw.limb(up(a, b), up(c, d), 3, 3, tones.deep, null); // 나무껍질의 결
    // 가슴의 입: 세로로 찢어져 안쪽에서 빛난다
    const wide = 5 + 17 * clamp(p.open, 0, 1), low = 56, high = 132, beat = 0.5 + 0.5 * Math.sin(time * (4 + 5 * p.open));
    draw.poly([up(low, 0), up(lerp(low, high, 0.3), -wide), up(lerp(low, high, 0.7), -wide), up(high, 0), up(lerp(low, high, 0.7), wide), up(lerp(low, high, 0.3), wide)], ['#3a1622', '#220c18', '#14080f']);
    draw.dot(up(94), (6 + 6 * p.open) + 2 * beat * (1 - dry), glow); draw.dot(up(96), 2 + 3 * p.open * (1 - dry), dry > 0.6 ? '#4a4040' : '#fff6d0');
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { const d = lerp(low, high, 0.2 + i * 0.2); draw.limb(up(d, side * (wide + 2)), up(d + 3, side * wide * 0.35), 5, 1.5, tones.tip, null); } // 가시 이빨
    for (const [d, side, r] of [[154, -14, 4.5], [162, 2, 6], [151, 15, 4.5], [144, -2, 3]]) draw.dot(up(d, side), r, glow); // 눈
  },
  canopy({ draw, tones, up, p, time, dry }, layer) { // layer -1 몸 뒤, 1 몸 앞
    const branches = layer < 0 ? [[-20, -70, 222], [-6, -26, 250], [14, 44, 238]] : [[-26, -98, 186], [24, 92, 196]];
    for (const [side, x, y] of branches) {
      const wind = Math.sin(time * 1.6 + x) * 3 * (1 - dry), root = up(170, side), end = up(y + p.crown, x + wind), mid = { x: lerp(root.x, end.x, 0.5) + x * 0.12, y: lerp(root.y, end.y, 0.5) };
      draw.limb(root, mid, 20, 12, tones.deep); draw.limb(mid, end, 12, 5, tones.deep);
      draw.limb(mid, { x: mid.x + x * 0.55, y: mid.y - 34 }, 7, 2, tones.deep); draw.limb(end, { x: end.x + x * 0.28, y: end.y - 26 }, 5, 1.5, tones.deep); draw.limb(end, { x: end.x - x * 0.12, y: end.y - 32 }, 4, 1.5, tones.deep); // 마른 가지
      const full = 1 - clamp(dry * 1.5, 0, 1); // 마르면 잎부터 떨어진다
      if (full > 0.05) for (const [dx, dy, r] of [[-4, 6, 24], [-20, 15, 16], [15, 13, 18]]) draw.limb({ x: end.x + dx, y: end.y + dy }, { x: end.x + dx + 3, y: end.y + dy + 5 }, r * full, r * 0.8 * full, tones.leaf);
      for (const dx of [-16, 10]) draw.limb({ x: end.x + dx, y: end.y + 14 }, { x: end.x + dx + wind, y: end.y + 54 }, 4, 2, tones.vine, null); // 늘어진 덩굴
    }
  },

  // 지금 찌르는 촉수. 끝은 실제 판정의 끝과 같다
  weapon(scene, e, attack, action) {
    const { tones, up, time, draw, glow } = scene, w = e.weapon, tip = { x: w.x + Math.sin(w.angle) * w.length, y: w.y + Math.cos(w.angle) * w.length };
    const windup = !action || action.phase === 'windup', t = action ? action.progress : 1, shake = windup && t > 0.55 ? Math.round(Math.sin(time * 60)) * 1.5 : 0;
    if (attack?.field) return this.thorns(scene, attack, action);
    if (attack?.sprout === 'ground') {
      const rise = windup ? clamp(t / 0.45, 0, 1) : 1, straight = Math.abs(Math.cos(w.angle)) > 0.9;
      if (straight) { // 발밑: 땅이 부풀고 끝이 떨린다
        for (const side of [-1, 1]) draw.limb({ x: w.x + side * 20 * rise, y: -2 }, { x: w.x + side * 5, y: -5 - 7 * rise }, 5, 7, tones.deep);
        this.curve(scene, { x: w.x, y: -1 }, { x: w.x + shake * 2, y: tip.y / 2 }, tip, 24, 12, tones.vine, tones.thorn);
      } else { // 등 뒤: 땅에서 솟아 고개를 숙여 겨눈다
        const base = { x: w.x + 26, y: -2 }, head = { x: lerp(base.x, tip.x, rise), y: lerp(-4, tip.y, rise) + shake };
        draw.limb({ x: base.x - 20, y: -2 }, { x: base.x + 20, y: -2 }, 9, 7, tones.deep);
        this.curve(scene, base, { x: base.x + 16, y: tip.y * 1.7 * rise }, head, 18, 9, tones.vine, tones.thorn);
      }
      return;
    }
    if (attack?.severs) return this.claw(scene, w, tip, windup ? clamp(t * 1.6, 0, 1) : 1 - 0.8 * t, shake);
    if (attack?.id === 'treeCharge') { for (const [dy, a] of [[-14, 20], [14, 14], [0, 24]]) { // 몸통 앞으로 크게 내민 이빨 가지. 낮은 곳에서 뻗어야 휜 몸통에 묻히지 않는다
      const root = up(58 - dy, a), end = { x: tip.x - Math.abs(dy), y: tip.y + dy }, bend = { x: lerp(root.x, end.x, 0.6), y: lerp(root.y, end.y, 0.6) - 5 };
      draw.limb(root, bend, 22, 13, tones.bark); draw.limb(bend, end, 13, 3, tones.tip);
    } return; }
    if (attack?.id === 'treeSlam' || (!action && e.weapon.angle > 2)) { // 굵은 가지
      this.curve(scene, up(140, 22), { x: w.x + 12, y: w.y - 18 }, { x: lerp(w.x, tip.x, 0.75), y: lerp(w.y, tip.y, 0.75) }, 20, 24, tones.bark);
      draw.limb({ x: lerp(w.x, tip.x, 0.68), y: lerp(w.y, tip.y, 0.68) }, tip, 34, 20, tones.bark);
      for (const k of [0.72, 0.86]) for (const s of [-1, 1]) { const q = { x: lerp(w.x, tip.x, k), y: lerp(w.y, tip.y, k) }; draw.limb(q, { x: q.x + Math.cos(w.angle) * 24 * s, y: q.y - Math.sin(w.angle) * 24 * s }, 9, 2, tones.tip); }
      return;
    }
    const v = TREE_VINES[this.vineOf(attack?.beat?.at ?? 0)], root = up(v.up, v.side * 0.6); // 몸에서 뻗는 촉수. 당길 때는 크게 휘고, 찌를 때는 곧다
    const back = windup ? clamp(t / 0.6, 0, 1) : 0, mid = windup ? { x: root.x - 46 * back, y: lerp(root.y, tip.y, 0.35) - 22 * back } : { x: lerp(root.x, tip.x, 0.4), y: lerp(root.y, tip.y, 0.85) };
    this.curve(scene, root, mid, { x: tip.x, y: tip.y + shake }, 17, 9, tones.vine, tones.tip);
    if (windup && t > 0.5) draw.dot({ x: tip.x - 12, y: tip.y + shake }, 4, glow);
  },
  claw(scene, w, tip, open, shake) { // 덩굴 손: 다섯 갈래로 벌어졌다가 오므린다
    const { tones, up, draw } = scene, palm = { x: tip.x - 30, y: tip.y + shake };
    this.curve(scene, up(112, 10), { x: lerp(up(112).x, palm.x, 0.45), y: palm.y - 34 * open }, palm, 20, 15, tones.thorn);
    for (const a of [-1, -0.5, 0.5, 1]) { const knuckle = { x: palm.x + 14, y: palm.y + a * 34 * open }; draw.limb(palm, knuckle, 11, 8, tones.thorn); draw.limb(knuckle, { x: tip.x + 4 - Math.abs(a) * 5, y: palm.y + a * (12 + 26 * open) }, 8, 2, tones.tip); }
    draw.limb(palm, tip, 9, 3, tones.thorn);
  },
  thorns({ tones, draw }, attack, action) { // 가시밭: 준비하는 동안 금이 가고 끝만 내민다
    const windup = !action || action.phase === 'windup', t = action?.progress ?? 1, { x, length } = attack.ready, height = windup ? 3 + 9 * clamp(t * 1.5, 0, 1) : 8 + 66 * clamp(action.phase === 'active' ? t * 1.3 : 1, 0, 1);
    for (let i = 0; i <= 18; i++) {
      const at = x + length * i / 18, tall = height * (windup ? 1 : 0.72 + 0.28 * ((i * 7) % 5) / 4);
      draw.limb({ x: at, y: -2 }, { x: at + ((i * 5) % 3 - 1) * 4, y: -2 - tall }, windup ? 9 : 15, 2, windup ? tones.deep : tones.thorn, null);
    }
  }
};
const drawParasite = ArtStyle.pick(
  (ctx, x, y, e) => {
    const { left } = ParasiteArt.state(e);
    ctx.save(); ctx.globalAlpha = left; ctx.translate(x, y); ctx.scale(e.facing, 1);
    ParasiteArt.paint(treeInkPen(ctx, e.flash > 0), e);
    ctx.restore();
  },
  (ctx, x, y, e) => pixelFigure(ctx, x, y, e.facing, { flash: e.flash > 0, left: ParasiteArt.state(e).left }, S => ParasiteArt.paint(treePixelPen(S), e)));
