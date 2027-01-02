// 시침의 기사와 보스(자정의 문지기)의 픽셀 그림. 기존 그림(enemy-art.js)과 같은 자세와 무기 위치를 쓴다
const KNIGHT_TONES = {
  clockKnight: { coat: ['#a84c6c', '#6b2f4b', '#40192e'], sleeve: ['#b85d7c', '#7d3a57', '#4b2036'], sleeveB: ['#5a2b42', '#3b1c2d', '#25111d'] },
  gatekeeper: { coat: ['#7d5396', '#432a55', '#271733'], sleeve: ['#8f63a8', '#54366a', '#301d3f'], sleeveB: ['#3f2850', '#291936', '#190f22'], cape: ['#d2455a', '#8a2840', '#541628'], glow: '#ff7a4d' }
};
// 기사와 마왕의 관절과 무기 (그림 크기로 나눈 좌표). ago초 전의 것도 구한다 (스미어). adjust: 자세를 더 바꾸는 함수
function knightRig(e, ago, scale, { grips, widths, adjust = p => p, weapon = w => w }) {
  const raw = adjust(FoeMotion.pose(e, ago));
  const p = { ...raw, lean: snapAngle(raw.lean), tilt: snapAngle(raw.tilt), crouch: pixelSnap(raw.crouch), foot: pixelSnap(raw.foot), step: pixelSnap(raw.step) }, tw = p.twist ?? 0;
  const hip = { x: 0, y: -62 + p.crouch }, up = (d, side = 0) => ({ x: hip.x + Math.sin(p.lean) * d + Math.cos(p.lean) * side, y: hip.y - Math.cos(p.lean) * d + Math.sin(p.lean) * side });
  const held = weapon(FoeMotion.weapon(e, ago)), w = { ...held, x: held.x / scale, y: held.y / scale, length: held.length / scale }, dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) };
  const along = (d, off = 0) => ({ x: w.x + dir.x * d + dir.y * off, y: w.y + dir.y * d - dir.x * off });
  const armed = !e.arms || !!e.arms.held;
  const arm = (side, [from, to]) => FoeMotion.arm(up(44, tw * side), along(w.length * from), 30, { weapon: w, from, to });
  const legs = [[-p.foot, Math.max(0, -p.step)], [p.foot, Math.max(0, p.step)]].map(([fx, lift]) => ({ fx, lift, knee: { x: fx * 0.7 + widths.knee, y: (hip.y - lift) / 2 } }));
  return { p, tw, hip, up, w, dir, along, armed, legs, neck: up(52, tw * 1.5), armB: arm(-9, grips.back), armF: arm(9, grips.front) };
}
const KNIGHT_GRIPS = { knee: 5 };
function drawPixelKnight(ctx, x, y, e) {
  const C = KNIGHT_TONES[e.type?.id] ?? KNIGHT_TONES.clockKnight, scale = e.type?.scale ?? 1;
  const rig = ago => knightRig(e, ago, scale, { grips: { back: [-0.15, 0.3], front: [0.08, -0.3] }, widths: KNIGHT_GRIPS });
  const r = rig(0), { p, tw, hip, up, w, along, armed, legs, neck, armB, armF } = r;
  const iron = ['#6b5a72', '#3b2d3c', '#221823'], metal = ['#fff6d8', '#e2d3ac', '#a58a58'], angry = C.glow && e.enraged, time = Math.floor((e.anim.time ?? 0) * 8) / 8, drag = foeDrag(e, p);
  const flow = clamp((e.lagVx ?? 0) * e.facing * 0.06, -26, 40) - drag, clothHem = Math.min(-3, hip.y + 56);
  pixelFigure(ctx, x, y, e.facing, { scale, flash: e.flash > 0, left: e.state === 'dead' ? clamp((1.4 - e.timer) * 1.2, 0, 1) : 1 }, S => {
    if (C.cape) { // 찢어진 망토
      const t = time * 2.2;
      S.poly([up(48, 8 + tw * 3), up(44, -18 + tw * 3), { x: hip.x - 36 - flow * 0.6, y: hip.y - 6 }, { x: hip.x - 46 - flow, y: clothHem + Math.sin(t) * 2 },
        ...[[-35, -11], [-28, 0], [-19, -14], [-9, -1], [4, -12]].map(([dx, dy], i) => ({ x: hip.x + dx - flow * 0.6, y: Math.min(-3, clothHem + dy + Math.sin(t + i) * 2) })), { x: hip.x + 8, y: hip.y }], C.cape);
    }
    legs.forEach(({ fx, lift, knee }, i) => { // 다리: 무릎과 발목에 놋쇠
      const tones = i ? iron : ['#4a3a4c', '#2b2030', '#1a121d'], foot = { x: fx, y: -6 - lift };
      S.limb(hip, knee, 14, 11, tones); S.limb(knee, foot, 11, 10, tones); S.limb(knee, knee, 9, 9, BRASS);
      S.limb({ x: fx - 1, y: -4 - lift }, { x: fx + 10, y: -4 - lift }, 9, 7, tones); S.limb({ x: fx - 3, y: -9 - lift }, { x: fx + 4, y: -9 - lift }, 3, 3, BRASS, null);
    });
    drawArm(S, armB, 11, C.sleeveB, BRASS);
    const shift = -tw * 4 + drag;
    const hem = [[24, 34], [13, 27], [7, 41], [-5, 29], [-15, 45], [-23, 31], [-33, 38]].map(([hx, hy]) => ({ x: hx + shift, y: Math.min(-3, hip.y + hy) })); // 찢어진 밑단
    const top = (d, side) => up(d, side + tw * 3);
    S.poly([top(44, -18), top(53, -10), top(53, 10), top(42, 18), { x: hip.x + 15, y: hip.y }, ...hem, { x: hip.x - 15, y: hip.y - 4 }], C.coat);
    for (const [a, b] of [[-9, -16], [6, 9]]) S.line({ x: hip.x + a * 0.6, y: hip.y + 2 }, { x: hip.x + b + shift * 0.5, y: Math.min(-5, hip.y + 26) }, C.coat[2]); // 옷 주름
    S.line(up(42, 1 + tw * 4), up(3, 1), BRASS[1]); S.line(up(42, 3 + tw * 4), up(3, 3), BRASS[2]);
    for (const d of [34, 24, 14]) S.limb(up(d, 7 + tw * 4 * d / 34), up(d, 7 + tw * 4 * d / 34), 3.5, 3.5, BRASS, null); // 단추
    S.limb({ x: hip.x - 14, y: hip.y }, { x: hip.x + 15, y: hip.y }, 6, 6, ['#7d4a3a', '#3d2028', '#241218'], null); S.limb({ x: hip.x + 3, y: hip.y }, { x: hip.x + 5, y: hip.y }, 7, 7, BRASS, null);
    const head = () => {
      const face = { x: neck.x + 3 + p.tilt * 12, y: neck.y - 16 }, n = Math.round(9 * scale) + 0.4;
      if (C.glow) { // 머리 뒤의 부서진 시계 고리
        const gold = e.phase > 0 ? ['#ffd0a0', C.glow, '#b8402a'] : BRASS, ring = a => ({ x: face.x - 3 + Math.cos(a) * 30, y: face.y - 3 + Math.sin(a) * 30 });
        for (let a = 2.4; a < 6.5; a += 0.2) S.limb(ring(a), ring(a + 0.2), 4, 4, gold, null);
        for (let i = 0; i < 6; i++) { const a = 2.5 + i * 0.78, q = ring(a); S.limb(q, { x: q.x + Math.cos(a) * 12, y: q.y + Math.sin(a) * 12 }, 5, 1.5, gold, null); }
      }
      S.poly([up(44, -12 + tw * 1.5), up(60, -12 + tw * 1.5), up(56, tw * 1.5), up(60, 13 + tw * 1.5), up(44, 13 + tw * 1.5)], C.sleeve); // 세운 깃
      const c = pixelClock(S, face, n, { cream: angry ? '#ffd9b0' : '#f3e8cc', hands: angry ? '#c22a1e' : '#4a2338' });
      for (const [x1, y1, x2, y2] of [[-0.75, -0.5, -0.4, -0.3], [-0.4, -0.3, -0.45, 0.1], [-0.45, 0.1, -0.25, 0.3]]) S.stroke(c.x + x1 * n, c.y + y1 * n, c.x + x2 * n, c.y + y2 * n, '#8d7a63'); // 금
    };
    const near = !!e.action && Math.abs(w.length) < e.type.rest.length / scale * 0.6; // 돌려베는 날이 보는 사람 쪽을 지나는 순간에는 팔 앞에 그린다
    const short = e.action ? clamp(Math.abs(w.length) * scale / e.type.rest.length, 0.25, 1) : 1; // 그때는 손잡이 뒤쪽과 날밑도 줄어 보인다
    const raised = armed && (near || armF.hand.y < neck.y + 12);
    if (!raised) head();
    const weapon = () => { // 시곗바늘 무기: 날 끝은 실제 판정의 끝과 같다
      const s = Math.sign(w.length) || 1, long = Math.max(Math.abs(w.length), e.type.rest.length / scale * 0.6), blade = Math.min(70, long * 0.45) * s, from = w.length - blade, belly = from + blade * 0.28;
      const butt = along(-w.length * 0.35 * short); S.limb(butt, along(from), 6, 6, iron); S.limb(butt, butt, 10 * short, 10 * short, BRASS);
      S.limb(along(from), along(belly), 3, 21, metal); S.limb(along(belly), along(w.length), 21, 1.5, metal, null);
      S.line(along(from + 6 * s), along(w.length - 8 * s), '#8a6a34'); S.limb(along(from - 2 * s), along(from + 2 * s), 9 * short, 9 * short, BRASS);
    };
    if (armed && !near) weapon();
    drawArm(S, armF, 12, C.sleeve, BRASS);
    if (armed && near) weapon();
    S.limb(up(44, -12 + tw * 4), up(46, -4 + tw * 4), 16, 14, BRASS); // 어깨 갑옷
    if (raised) head();
    const tail = (r, i) => { const f = clamp((e.lagVx ?? 0) * e.facing * 0.06, -26, 40); return i ? { x: r.hip.x - 46 - f, y: Math.min(-3, r.hip.y + 56) } : { x: r.hip.x - 36 - f * 0.6, y: r.hip.y - 6 }; };
    foeSmear(S, e, rig, [
      ...(armed ? [{ blade: true, wide: 20, tones: metal, seg: r => [r.along(r.w.length * 0.35), r.along(r.w.length)] }] : []),
      { tones: C.sleeve, seg: r => [r.armF.elbow, r.armF.hand] },
      { tones: C.coat, seg: r => [r.hip, r.up(46, -15)] },
      { tones: iron, seg: r => [r.legs[1].knee, { x: r.legs[1].fx, y: -6 - r.legs[1].lift }] },
      ...(C.cape ? [{ tones: C.cape, seg: r => [tail(r, 0), tail(r, 1)] }] : [])
    ], scale);
  });
}
