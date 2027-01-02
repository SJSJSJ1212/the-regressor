// 사람 모델의 픽셀 그림: 신체 강화형, 채린, 일반 적(검병, 창병, 궁수).
// 기존 그림과 같은 뼈대(humanoidJoints)와 같은 인자를 쓰므로 동작, 판정, 무기 거리는 그대로다.
// 얼굴과 머리는 글자 그림(rows)이다. 글자 하나가 점 하나이고 색은 각 palette에 있다. 오른쪽을 본다.
const snapAngle = v => Math.round(v / 0.09) * 0.09; // 각도를 계단처럼 나눠 도트 애니메이션처럼 뚝뚝 끊어 움직인다
function pixelPose(p) {
  const q = { ...p };
  for (const k in q) if (k !== 'sword' && k !== 'blade' && k !== 'bob') q[k] = snapAngle(q[k]);
  q.bob = pixelSnap(q.bob ?? 0);
  return q;
}
const between = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const BLOOD = ['#e0483f', '#a3262b', '#6d161d'];

// 몸에 붙은 점 찍기 도구. S: 도화지, j: 관절
function pixelKit(S, j, p) {
  const torso = (x, y) => ({ x: j.hip.x + x * Math.cos(p.lean) - y * Math.sin(p.lean), y: j.hip.y + x * Math.sin(p.lean) + y * Math.cos(p.lean) }); // 몸통 안의 좌표
  return {
    torso,
    leg(l, w, cloth, boot, bootTop = 0.55) {
      S.limb(j.hip, l.knee, w + 1, w, cloth); S.limb(l.knee, l.ankle, w, w - 2, cloth);
      if (bootTop < 1) S.limb(between(l.knee, l.ankle, bootTop), l.ankle, w - 0.5, w - 1, boot, null);
      S.limb({ x: l.ankle.x - 1, y: l.ankle.y + 0.5 }, { x: l.ankle.x + Math.cos(l.flat) * 7, y: l.ankle.y + 1 - Math.sin(l.flat) * 7 }, 6.5, 5.5, boot, null);
    },
    arm(a, w, cloth, hand, cuff) {
      S.limb(j.shoulder, a.elbow, w + 1, w, cloth); S.limb(a.elbow, a.hand, w, w - 1.5, cloth);
      if (cuff) S.limb(between(a.elbow, a.hand, 0.68), between(a.elbow, a.hand, 0.8), w - 0.5, w - 0.5, cuff, null);
      S.limb(a.hand, a.hand, w - 0.5, w - 0.5, hand, null);
    },
    stump(root, joint, w, cloth) { const end = between(root, joint, 0.55); S.limb(root, end, w, w, cloth); S.limb(end, end, w, w, BLOOD, null); }, // 잘린 자리
    // 손에 든 검. 길이와 위치는 drawHeldSword와 같다
    sword(hand, weapon, scale) {
      const { grip, blade, edge, wide } = weapon.look, side = p.blade < 0 ? -1 : 1, length = (weapon.length - 2) / scale * p.blade, at = d => boneEnd(hand, p.sword, d);
      const steel = [blade, blade, edge ?? blade], hilt = [grip, grip, '#3a2a24'], guard = at(5 * side);
      S.limb(at(-9 * side), hand, 4, 4, ['#6b4a45', '#4a2f35', '#2c1b22']);
      S.limb(guard, at(length - 5 * side), wide + 1, wide + 0.5, steel); S.limb(at(length - 6 * side), at(length), wide, 2, steel, null);
      S.limb(boneEnd(guard, p.sword + Math.PI / 2, wide + 2), boneEnd(guard, p.sword - Math.PI / 2, wide + 2), 3.5, 3.5, hilt);
    }
  };
}
// 도화지를 준비하고, 다 그리면 테두리를 두르고 화면에 붙인다
function pixelFigure(ctx, x, y, facing, { scale = 1, spin = 0, tint = null, flash = false, left = 1 }, draw) {
  const S = pixelSheet.begin({ scale, spin });
  draw(S);
  if (tint) S.paint(tint); else { S.outline(); if (flash) S.flash(); }
  if (left < 1) S.dissolve(left);
  S.blit(ctx, x, y, facing);
}
const pixelWind = flow => { // 바람: 달리면 뒤로, 떨어지면 위로 날린다. 끝(at 1)이 크게 움직인다
  const back = clamp(flow.x / 330, -1.3, 1.6), up = clamp(flow.y / 900, -0.5, 1), wind = Math.min(1, Math.abs(back) + Math.abs(up)), time = Math.floor(flow.time * 10) / 10;
  return (at, phase) => -(back * 0.75 + up * 0.9) * at + Math.sin(time * 9 - at * 3 + phase) * (0.06 + 0.12 * wind) * at;
};
const STILL = { x: 0, y: 0, time: 0 };

// ---- 신체 강화형: 짧은 잿빛 머리와 수염, 낡은 가죽 재킷을 걸친 거구 ----
const HEAVY_HEAD = [
  '....gGGGGggg....',
  '..ggGGGGGgggg...',
  '..gGGggggggggg..',
  '.ggggggggggsgg..',
  '.gggggggssssss..',
  '.ggggSssssssss..',
  '.gggSsskkksskk..',
  '.ggsSsssewsses..',
  '..gSSrssssssss..',
  '..gSSrssssSsss..',
  '..gSrssbbbbbb...',
  '...SSsbbBBbbb...',
  '...SSbbbkkbb....',
  '..lSSSbbbbb.....',
  '.lllSSSSSSll....',
  'llllllSSllllll..'];
const HEAVY_TONES = {
  coat: ['#a3654c', '#6a3c34', '#402424'], sleeve: ['#b5735a', '#7a463c', '#492a29'], sleeveB: ['#5d3733', '#402424', '#281719'], leg: ['#5d5b66', '#3f3d48', '#292831'], legB: ['#3f3d48', '#292831', '#1b1a21'],
  boot: ['#6e5140', '#45322b', '#291e1c'], hand: ['#f0bf98', '#d19a76', '#9a6b54'], shirt: ['#e8dcc0', '#bfae90', '#85775f'],
  face: { g: '#77706f', G: '#b3aba6', s: '#e6b28b', S: '#b07f62', k: '#3b3030', e: '#2a2024', w: '#ffffff', r: '#a84a42', b: '#625a59', B: '#8a817e', l: '#8a5a48' }
};
function drawPixelHeavy(ctx, x, y, facing, pose, { look = {}, weapon = null, spin = 0, tint = null, missing = {} } = {}) {
  const p = pixelPose(pose), j = humanoidJoints(p), scale = look.scale ?? 1, C = HEAVY_TONES, { hip, shoulder, neck } = j;
  pixelFigure(ctx, x, y, facing, { scale, spin, tint }, S => {
    const K = pixelKit(S, j, p), oneArm = missing.leftArm || missing.rightArm;
    if (oneArm) K.stump(shoulder, j.armB.elbow, 11, C.sleeveB); else K.arm(j.armB, 11, C.sleeveB, C.hand);
    if (missing.leftLeg) K.stump(hip, j.legB.knee, 12, C.legB); else K.leg(j.legB, 12, C.legB, C.boot, 0.4);
    if (missing.rightLeg) K.stump(hip, j.legF.knee, 12, C.leg); else K.leg(j.legF, 12, C.leg, C.boot, 0.4);
    S.poly([[-12, 6], [-15, -24], [-11, -33], [9, -34], [15, -25], [12, 6]].map(q => K.torso(...q)), C.coat);
    S.poly([[3, -33], [10, -31], [11, -8], [7, -6]].map(q => K.torso(...q)), C.shirt);
    S.limb(K.torso(-11, 0), K.torso(11, 0), 4, 4, ['#d9b45b', '#4a3229', '#2c1e1b'], null);
    S.line(K.torso(-12, -12), K.torso(10, -30), C.boot[0]); // 대검을 메는 끈
    S.stamp(HEAVY_HEAD, C.face, neck, [7, 13], p.lean * 0.4 + p.head);
    if (weapon) K.sword(j.armF.hand, weapon, scale);
    if (oneArm && missing.leftArm && missing.rightArm) K.stump(shoulder, j.armF.elbow, 12, C.sleeve); else K.arm(j.armF, 11.5, C.sleeve, C.hand, C.boot);
  });
}

// ---- 채린: 긴 머리에 분홍 리본, 흰 블라우스와 분홍 재킷, 주름치마 ----
const CHAERIN_HEAD = [
  '....hhhhhhh.....',
  'pp.hhHHHHhhhh...',
  'pPphHHhhhhhhhh..',
  '.pPphhhhhhhHhhh.',
  'pPphhhhhhhhhHhh.',
  'pphhhhhhhhhhhhhh',
  '.hhhhhhhhshhhshh',
  '.hhhhhhsshhsshh.',
  '.hhhhskkksskks..',
  '.hhhSswesssws...',
  '.hhhSsvesssve...',
  '.hhhSrrsssssr...',
  '..hhSSsssmss....',
  '..hh.SSssss.....',
  '......SSs.......'];
const CHAERIN_TONES = {
  hair: ['#9c6488', '#4e3048', '#331e30'], jacket: ['#ffa3c6', '#ee6a9b', '#b84676'], jacketB: ['#d35a88', '#b84676', '#83305a'], blouse: ['#ffffff', '#f6e6f0', '#cbb3c6'],
  skirt: ['#5a5392', '#3a3566', '#242045'], skin: ['#ffeadc', '#ffd9c4', '#d9a48f'], skinB: ['#e9c4b2', '#cf9f8d', '#a87866'], sock: ['#ffffff', '#ece4f2', '#b9aecb'], shoe: ['#a5587f', '#6a3550', '#442033'],
  face: { h: '#4e3048', H: '#9c6488', p: '#ff5fa2', P: '#ffb0d2', s: '#ffe2d2', S: '#dba893', k: '#331e30', e: '#5a2440', v: '#c2497f', w: '#ffffff', r: '#ff9fb4', m: '#d86a78' }
};
function drawPixelChaerin(ctx, x, y, facing, pose, { look = {}, weapon = null, spin = 0, tint = null, missing = {}, flow = STILL } = {}) {
  const p = pixelPose(pose), j = humanoidJoints(p), scale = look.scale ?? 1, C = CHAERIN_TONES, blow = pixelWind(flow), { hip, neck, shoulder } = j;
  pixelFigure(ctx, x, y, facing, { scale, spin, tint }, S => {
    const K = pixelKit(S, j, p);
    if (missing.leftArm) K.stump(shoulder, j.armB.elbow, 7, C.jacketB); else K.arm(j.armB, 6.5, C.jacketB, C.skinB);
    for (const [dx, dy, length, tilt, phase] of [[-5, -12, 42, -0.16, 0], [-8, -9, 38, -0.3, 1.4], [-2, -6, 34, -0.1, 2.3]]) { // 허리까지 오는 긴 머리
      const root = { x: neck.x + dx, y: neck.y + dy }, angle = tilt + blow(1, phase) * 0.9, mid = boneEnd(root, angle - 0.15, length * 0.6);
      S.limb(root, mid, 10, 8, C.hair, null); S.limb(mid, boneEnd(root, angle, length), 8, 2, C.hair, null);
    }
    if (missing.leftLeg) K.stump(hip, j.legB.knee, 7, C.skinB); else { K.leg(j.legB, 7, C.skinB, C.sock, 0.05); S.limb({ x: j.legB.ankle.x - 1, y: j.legB.ankle.y + 1 }, { x: j.legB.ankle.x + 7, y: j.legB.ankle.y + 1 }, 6, 5, C.shoe, null); }
    if (missing.rightLeg) K.stump(hip, j.legF.knee, 7, C.skin); else { K.leg(j.legF, 7, C.skin, C.sock, 0.05); S.limb({ x: j.legF.ankle.x - 1, y: j.legF.ankle.y + 1 }, { x: j.legF.ankle.x + 7, y: j.legF.ankle.y + 1 }, 6, 5, C.shoe, null); }
    const sway = clamp((p.hipF + p.hipB) * 0.18, -0.35, 0.35) * 10, l = { x: hip.x - 14 + sway, y: hip.y + 14 }, r = { x: hip.x + 14 + sway, y: hip.y + 13 };
    S.poly([K.torso(-7, -5), l, r, K.torso(7, -5)], C.skirt);
    for (const t of [0.35, 0.65]) S.line(between(K.torso(-7, -3), K.torso(7, -3), t), between(l, r, t), C.skirt[2]); // 주름
    S.line({ x: l.x + 1, y: l.y - 2 }, { x: r.x - 2, y: r.y - 2 }, '#ff8fbd');
    S.poly([[-7, -2], [-8, -25], [-5, -31], [5, -31], [8, -24], [7, -2]].map(q => K.torso(...q)), C.jacket);
    S.poly([[2, -31], [7, -29], [7, -6], [3, -6]].map(q => K.torso(...q)), C.blouse, { sep: null });
    S.limb(K.torso(3, -26), K.torso(8, -26), 4, 4, ['#ff8fbd', '#ff5fa2', '#c2497f'], null); // 가슴 리본
    S.stamp(CHAERIN_HEAD, C.face, neck, [7, 13], p.lean * 0.4 + p.head);
    if (weapon) K.sword(j.armF.hand, weapon, scale);
    if (missing.rightArm) K.stump(shoulder, j.armF.elbow, 7, C.jacket); else K.arm(j.armF, 7, C.jacket, C.skin, C.blouse);
  });
}

// ---- 일반 적: 멈춘 시계 가면을 쓴 병사들. 모자와 색으로 구분한다 ----
const FOE_TONES = {
  swordsman: { cloth: ['#b8604f', '#7d3f38', '#4b2528'], dark: ['#6a4650', '#40282f', '#26171d'], hat: 'helm' },
  spearman: { cloth: ['#79a078', '#48684f', '#2b4136'], dark: ['#4a6455', '#2a3f35', '#182621'], hat: 'wide' },
  guardsman: { cloth: ['#7f93b5', '#4c5f80', '#2d3a54'], dark: ['#56657f', '#323d54', '#1d2536'], hat: 'bucket', shield: true, bulk: 1.25 },
  assassin: { cloth: ['#8a5fb0', '#523570', '#301e45'], dark: ['#503a68', '#2c1d3e', '#190f26'], hat: 'mask', bulk: 0.8 },
  archer: { cloth: ['#c29d58', '#846a3d', '#534127'], dark: ['#7a6238', '#4a3c25', '#2c2417'], hat: 'hood' }
};
const BRASS = ['#ffe09a', '#d2a75c', '#8a6534'];
// 시계 얼굴. r: 반지름(점), 바늘은 자정 앞에서 멈췄다
function pixelClock(S, center, r, { cream = '#f3e8cc', hands = '#3a2022', ticks = true } = {}) {
  S.disc(center, r + 0.8, PIXEL_INK);
  const c = S.disc(center, r, BRASS[1]);
  for (let a = -2.4; a < 0.6; a += 0.12) S.stroke(c.x + Math.cos(a + 0.6) * (r - 0.6) + 0.5, c.y + Math.sin(a + 0.6) * (r - 0.6) + 0.5, c.x + Math.cos(a + 0.6) * (r - 0.6) + 0.5, c.y + Math.sin(a + 0.6) * (r - 0.6) + 0.5, BRASS[0]); // 빛을 받는 테
  S.disc(center, r - 1.7, '#cdb894');
  const k = S.color(cream), q = r - 2.2;
  for (let y = -Math.ceil(q); y <= q; y++) for (let x = -Math.ceil(q); x <= q; x++) if (x * x + y * y <= q * q) S.put(c.x + x + (r > 7 ? 1 : 0), c.y + y, k);
  if (ticks) for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) S.put(c.x + Math.round(dx * (r - 3)), c.y + Math.round(dy * (r - 3)), S.color('#8a5a3c'));
  S.stroke(c.x + 0.5, c.y + 0.5, c.x + 0.5, c.y + 0.5 - (r - 3), hands); S.stroke(c.x + 0.5, c.y + 0.5, c.x + 0.5 + (r - 3) * 0.75, c.y + 0.5 + (r - 3) * 0.4, hands);
  return c;
}
// 두 마디 팔: 손이 무기를 잡도록 팔꿈치를 정한다
function drawArm(S, a, w, cloth, glove) {
  S.limb(a.shoulder, a.elbow, w + 1, w, cloth); S.limb(a.elbow, a.hand, w, w - 1, cloth); S.limb(between(a.elbow, a.hand, 0.7), a.hand, w, w, glove, null);
}
// 밑단, 망토, 목도리는 몸보다 늦게 따라온다. 몸이 방금 돈 만큼 반대로 민다
function foeDrag(e, p) {
  const was = FoeMotion.pose(e, 0.06);
  return clamp(-((p.twist ?? 0) - (was.twist ?? 0)) * 8 - (p.lean - was.lean) * 16, -10, 10);
}
// 공격의 스미어. rig(ago)는 ago초 전의 관절, parts는 [{ tones 색, seg: r → [안쪽 점, 바깥쪽 점], blade 무기인지, wide 날의 굵기 }]
function foeSmear(S, e, rig, parts, scale = 1) {
  const m = FoeMotion.smear(e);
  if (!m) return;
  const { path } = e.action.attack, round = path[0].length * path[path.length - 1].length < 0; // 돌려베기
  const seen = new Map(), at = ago => { if (!seen.has(ago)) seen.set(ago, rig(ago)); return seen.get(ago); };
  parts.forEach(({ tones, seg: part, blade, wide = 8, over }, i) => {
    const seg = blade && round ? r => { const [, end] = part(r); return [{ x: end.x, y: end.y + wide * 0.65 }, { x: end.x, y: end.y - wide * 0.65 }]; } : part;
    let lag = m.lag * (blade ? 1 : m.body), shape = 'brush', width = () => 1;
    if (blade && round) { // 돌려베기: 날 끝에서 뾰족하게 시작해 지나온 호를 따라 가늘어지는 띠
      lag *= 1.8;
      width = f => Math.min(1, 0.08 + 3.6 * f) * (1 - 0.85 * f);
    } else if (blade) {
      const [from, to] = seg(at(0)), [, was] = seg(at(lag)), drift = FoeMotion.drift(e, lag), move = { x: to.x - was.x - drift.x / scale, y: to.y - was.y - drift.y / scale };
      const dx = to.x - from.x, dy = to.y - from.y, long = Math.hypot(dx, dy) || 1, along = move.x * dx + move.y * dy;
      if (Math.abs(along) > 0.85 * long * Math.hypot(move.x, move.y)) { // 찌르기: 날 끝보다 뒤에서 시작해 뒤로 뻗는, 위아래가 다른 뾰족한 선
        const ux = dx / long, uy = dy / long, length = (24 + 100 * m.power) * m.blade;
        [[0.4, 10, 1], [-0.36, 16, 0.6]].forEach(([side, back, part], k) => S.sweep(ago => {
          const f = ago / lag, d = back + length * part * f, x = to.x - ux * d + uy * wide * side, y = to.y - uy * d - ux * wide * side, half = 3.2 * (1 - f);
          return { a: { x: x + uy * half, y: y - ux * half }, b: { x: x - uy * half, y: y + ux * half } };
        }, lag, tones, { seed: i * 3 + k + 1, over, shape: 'needle' }));
        return;
      }
      lag *= 1.6; shape = 'crescent'; // 내려베기: 날 모양은 머리에 남고 바깥 끝이 긴 초승달
    }
    S.sweep(ago => {
      const drift = FoeMotion.drift(e, ago), [a, b] = seg(at(ago)).map(q => ({ x: q.x + drift.x / scale, y: q.y + drift.y / scale })), thin = (1 - width(ago / lag)) / 2;
      return { a: between(a, b, thin), b: between(b, a, thin) };
    }, lag, tones, { seed: i * 3 + 1, over, shape });
  });
}
// 일반 적의 관절과 무기. ago초 전의 것도 구한다 (스미어)
function foeRig(e, ago = 0) {
  const L = FOE_TONES[e.type.id] ?? FOE_TONES.swordsman, p = pixelPose(FoeMotion.pose(e, ago)), j = humanoidJoints(p), { hip, shoulder } = j, tw = p.twist ?? 0;
  const across = (q, side) => ({ x: q.x + Math.cos(p.lean) * side, y: q.y + Math.sin(p.lean) * side });
  const torso = (x, y) => ({ x: hip.x + x * Math.cos(p.lean) - y * Math.sin(p.lean), y: hip.y + x * Math.sin(p.lean) + y * Math.cos(p.lean) });
  const armed = !!e.arms.held, w = FoeMotion.weapon(e, ago), dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) }, along = d => ({ x: w.x + dir.x * d, y: w.y + dir.y * d });
  const isBow = e.type.weapon === WEAPONS.bow, aiming = isBow && !!e.action?.attack.shot && e.action.phase === 'windup', draw = aiming ? Math.min(1, e.action.progress * 1.6) : 0;
  const string = { x: w.x - dir.x * (4 + draw * 22), y: w.y - dir.y * (4 + draw * 22) };
  const slide = (from, to) => e.type.weapon === WEAPONS.spear ? { weapon: w, from, to } : null; // 긴 자루만 손이 미끄러진다
  const back = across(shoulder, -tw * 7), front = across(shoulder, tw * 7), bone = 17;
  const armB = FoeMotion.arm(back, !armed ? { x: -8, y: hip.y + 4 } : aiming ? string : isBow ? { x: -6, y: hip.y + 2 } : along(-w.length * 0.12), bone, armed && !isBow ? slide(-0.12, 0.4) : null);
  const armF = FoeMotion.arm(front, armed ? { x: w.x, y: w.y } : { x: 10, y: hip.y + 2 }, bone, armed ? slide(0, -0.32) : null);
  return { L, p, j, tw, torso, w, dir, along, armed, isBow, aiming, draw, string, armB, armF, neck: across(j.neck, tw * 1.5), bulk: L.bulk ?? 1 };
}
function drawPixelFoe(ctx, x, y, e) {
  const r = foeRig(e), { L, p, j, tw, torso, w, dir, along, armed, isBow, aiming, draw, string, armB, armF, neck, bulk } = r, { hip } = j;
  const boot = ['#4b3a3c', '#2c2124', '#191315'], scarf = ['#ff7a6a', '#c93f49', '#7f2430'], t = p.lean * 0.4 + p.head, drag = foeDrag(e, p);
  const onHead = (hx, hy) => ({ x: neck.x + hx * Math.cos(t) - hy * Math.sin(t), y: neck.y + hx * Math.sin(t) + hy * Math.cos(t) });
  const scarfOf = (r, drag = 0) => { // 뒤로 길게 날리는 붉은 목도리
    const wave = Math.sin(Math.floor((e.anim.time ?? 0) * 8) / 8 * 5) * 4, tail = clamp((e.vx ?? 0) * e.facing * 0.06, -8, 20), a = { x: r.neck.x - 4, y: r.neck.y - 3 }, b = { x: a.x - 20 + drag, y: a.y - 4 - tail * 0.3 + wave * 0.5 };
    return [a, b, { x: b.x - 18 - tail + drag, y: b.y + 6 - tail * 0.6 + wave }];
  };
  const metal = ['#fff2cc', e.type.weapon.look?.blade ?? '#e9dcb8', e.type.weapon.look?.edge ?? '#a08f68'];
  pixelFigure(ctx, x, y, e.facing, { flash: e.flash > 0, left: e.state === 'dead' ? clamp((1.4 - e.timer) * 1.4, 0, 1) : 1 }, S => {
    const K = pixelKit(S, j, p), head = () => {
      if (L.hat === 'hood') S.poly([[-13, 4], [-16, -10], [-10, -25], [1, -31], [12, -25], [13, -6], [8, 4]].map(q => onHead(...q)), L.dark);
      pixelClock(S, onHead(3, -13), 5.6, { ticks: false });
      if (L.hat === 'helm') {
        S.poly([[-11, -2], [-12, -15], [-8, -25], [2, -29], [12, -25], [15, -17], [-3, -17], [-5, -2]].map(q => onHead(...q)), L.dark);
        S.limb(onHead(1, -29), onHead(-6, -35), 5, 6, scarf); S.limb(onHead(-6, -35), onHead(-16, -30), 6, 2, scarf, null); // 깃털 장식
      }
      if (L.hat === 'wide') { S.poly([[-22, -15], [-8, -24], [1, -34], [10, -24], [25, -14], [12, -18], [-8, -18]].map(q => onHead(...q)), ['#d8bd7c', '#a08350', '#6b5433']); S.line(onHead(-8, -22), onHead(10, -22), '#c93f49'); }
      if (L.hat === 'bucket') { // 눈구멍만 남은 통짜 투구
        S.poly([[-13, 0], [-14, -24], [-8, -31], [8, -31], [15, -24], [15, -18], [-2, -18], [-2, 0]].map(q => onHead(...q)), ['#dbe3ec', '#93a1b5', '#566378']);
        S.poly([[-2, -9], [15, -9], [14, 0], [-2, 1]].map(q => onHead(...q)), ['#dbe3ec', '#93a1b5', '#566378']);
      }
      if (L.hat === 'mask') { // 뾰족한 두건과 입가리개
        S.poly([[-12, 2], [-14, -14], [-22, -27], [-4, -28], [9, -24], [13, -17], [-1, -18], [-3, 2]].map(q => onHead(...q)), L.dark);
        S.poly([[-3, -10], [12, -9], [9, 0], [-3, 2]].map(q => onHead(...q)), L.dark);
      }
    };
    const near = !!e.action && Math.abs(w.length) < e.type.rest.length * 0.6; // 돌려베는 날이 보는 사람 쪽을 지나는 순간에는 팔 앞에 그린다
    const short = e.action ? clamp(Math.abs(w.length) / e.type.rest.length, 0.25, 1) : 1; // 그때는 손잡이 뒤쪽과 날밑도 줄어 보인다
    const raised = armed && !isBow && (near || armF.hand.y < neck.y + 6); // 머리 위로 든 무기나 앞을 지나는 날: 머리를 마지막에 그려 얼굴이 늘 보이게
    drawArm(S, armB, 8, L.dark, BRASS);
    if (L.hat === 'mask') { const [a, b, c] = scarfOf(r, drag); S.limb(a, b, 6, 5, scarf, null); S.limb(b, c, 5, 2, scarf, null); }
    K.leg(j.legB, 10, L.dark, boot); K.leg(j.legF, 10, L.cloth, boot);
    if (isBow) { S.limb(torso(-10, -34), torso(-17, -6), 8, 7, L.dark); S.line(torso(-9, -36), torso(-7, -42), '#e0483f'); S.line(torso(-12, -36), torso(-12, -42), '#e9dcb8'); } // 화살통
    const hem = [[13, 15], [6, 10], [1, 18], [-5, 11], [-13, 18]].map(([hx, hy]) => { const q = torso(hx * bulk - tw * 4 + drag, hy); return { x: q.x, y: Math.min(-3, q.y) }; });
    S.poly([...[[-12, -2], [-12, -26], [-8, -34], [8, -34], [12, -26], [11, -2]].map(([a, b]) => torso(a * bulk + (b < -2 ? tw * 3 : 0), b)), ...hem], L.cloth); // 낡은 겉옷
    S.limb(torso(-11, -4), torso(11, -4), 3.5, 3.5, BRASS, null);
    S.line(torso(-8 + tw * 4, -31), torso(8 + tw * 4, -8), L.dark[1]);
    if (L.hat !== 'hood' && L.hat !== 'mask') S.limb(torso(-9 + tw * 4, -29), torso(-4 + tw * 4, -31), 9, 9, L.dark); // 어깨 갑옷
    if (!raised) head();
    if (armed && isBow) {
      const { look, length } = WEAPONS.bow, side = { x: dir.y, y: -dir.x }, end = s => ({ x: w.x + side.x * s * length / 2 - dir.x * (8 + draw * 5), y: w.y + side.y * s * length / 2 - dir.y * (8 + draw * 5) });
      const a = end(1), b = end(-1), wood = ['#c79a68', look.blade, look.edge], q = [a, between(a, along(6), 0.5), along(4), between(b, along(6), 0.5), b];
      q[1].x += dir.x * 4; q[1].y += dir.y * 4; q[3].x += dir.x * 4; q[3].y += dir.y * 4;
      S.line(a, string, '#efe4c8'); S.line(string, b, '#efe4c8');
      q.slice(1).forEach((v, i) => S.limb(q[i], v, i === 0 ? 2.5 : 4.5, i === 3 ? 2.5 : 4.5, wood));
      if (aiming) { const at = d => ({ x: string.x + dir.x * d, y: string.y + dir.y * d }); S.limb(at(0), at(38), 2.2, 2.2, ['#c9ad74', '#c9ad74', '#7d6a45']); S.limb(at(37), at(43), 5, 2, ['#fff4d6', '#e9dcb8', '#a08f68'], null); }
    }
    const blade = () => { // 날 끝은 실제 판정의 끝과 같다
      const { look } = e.type.weapon, s = Math.sign(w.length) || 1, long = s * Math.max(Math.abs(w.length), e.type.rest.length * 0.5), root = w.length - long; // 날이 짧아 보이는 순간에도 날머리는 그대로
      if (e.type.weapon === WEAPONS.spear) {
        S.limb(along(-w.length * 0.35 * short), along(w.length - 20 * s), 4, 4, ['#7a5d4c', '#54413a', '#33272a']);
        S.limb(along(w.length - 24 * s), along(w.length - 16 * s), 4, 11, metal); S.limb(along(w.length - 16 * s), along(w.length), 11, 1.5, metal, null);
        S.limb(along(w.length - 27 * s), along(w.length - 25 * s), 7, 7, scarf);
      } else if (e.type.weapon === WEAPONS.mace) { // 태엽 톱니가 달린 철퇴
        S.limb(along(-w.length * 0.2 * short), along(w.length - 8 * s), 4.5, 4.5, ['#6b4a3c', look.grip, '#241916']);
        S.limb(along(w.length - 13 * s), along(w.length - 6 * s), 15, 15, ['#e6ecf2', look.blade, look.edge]);
        for (const off of [-9, 9]) { const q = along(w.length - 9 * s); S.limb({ x: q.x + dir.y * off, y: q.y - dir.x * off }, { x: q.x + dir.y * off * 1.3, y: q.y - dir.x * off * 1.3 }, 5, 3, BRASS, null); }
        S.limb(along(w.length - 5 * s), along(w.length), 5, 3, BRASS, null);
      } else {
        S.limb(along(root + 4 * s), along(w.length - 8 * s), look.wide + 1, look.wide + 2, metal); S.limb(along(w.length - 8 * s), along(w.length), look.wide + 2, 1.5, metal, null);
        S.limb(along(-9 * s * short), along(3 * s), 4.5, 4.5, ['#6b4a3c', look.grip, '#241916']);
        const guard = along(4 * s), half = 7 * short; S.limb({ x: guard.x + dir.y * half, y: guard.y - dir.x * half }, { x: guard.x - dir.y * half, y: guard.y + dir.x * half }, 3.5, 3.5, BRASS);
      }
    };
    if (armed && !isBow && !near) blade();
    drawArm(S, armF, 9, L.cloth, BRASS);
    if (armed && !isBow && near) blade();
    if (raised) head();
    if (L.shield && armed) { // 몸을 가리는 큰 방패. 내려가 있으면 빈틈이다
      const { shieldX: sx, shieldY: sy } = p, low = y => Math.min(-2, sy + y);
      S.poly([[sx - 7, sy - 32], [sx + 2, sy - 37], [sx + 9, sy - 30], [sx + 12, sy], [sx + 9, low(28)], [sx + 1, low(36)], [sx - 7, low(30)]].map(([x, y]) => ({ x, y })), ['#dbe3ec', '#7f8fa8', '#465268']);
      S.line({ x: sx + 2, y: sy - 32 }, { x: sx + 2, y: low(32) }, '#465268');
      S.limb({ x: sx + 4, y: sy - 1 }, { x: sx + 4, y: sy + 1 }, 13, 13, BRASS); S.limb({ x: sx + 5, y: sy }, { x: sx + 5, y: sy }, 6, 6, ['#fff2cc', '#f3e8cc', '#cdb894'], null);
    }
    const head0 = e.type.weapon === WEAPONS.spear ? 30 : e.type.weapon === WEAPONS.mace ? 18 : 0; // 스미어가 끌리는 날의 길이
    foeSmear(S, e, ago => foeRig(e, ago), [
      ...(armed ? [{ blade: true, wide: e.type.weapon === WEAPONS.mace ? 18 : 10, tones: isBow ? ['#c79a68', e.type.weapon.look.blade, e.type.weapon.look.edge] : metal,
        seg: r => [r.along(head0 ? Math.max(0, r.w.length - head0) : r.w.length * 0.35), r.along(r.w.length)] }] : []),
      { tones: L.cloth, seg: r => [r.armF.elbow, r.armF.hand] },
      { tones: L.cloth, seg: r => [r.torso(-11 * r.bulk, -4), r.torso(-11 * r.bulk, -28)] },
      { tones: L.cloth, seg: r => [r.j.legF.knee, r.j.legF.ankle] },
      ...(L.hat === 'mask' ? [{ tones: scarf, seg: r => { const [, b, c] = scarfOf(r); return [b, c]; } }] : [])
    ]);
  });
}
