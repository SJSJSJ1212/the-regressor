// 시침의 기사와 보스(자정의 문지기)의 픽셀 그림. 기존 그림(enemy-art.js)과 같은 자세와 무기 위치를 쓴다
const KNIGHT_TONES = {
  clockKnight: { coat: ['#a84c6c', '#6b2f4b', '#40192e'], sleeve: ['#b85d7c', '#7d3a57', '#4b2036'], sleeveB: ['#5a2b42', '#3b1c2d', '#25111d'] },
  gatekeeper: { coat: ['#7d5396', '#432a55', '#271733'], sleeve: ['#8f63a8', '#54366a', '#301d3f'], sleeveB: ['#3f2850', '#291936', '#190f22'], cape: ['#d2455a', '#8a2840', '#541628'], glow: '#ff7a4d' }
};
function drawPixelKnight(ctx, x, y, e) {
  const C = KNIGHT_TONES[e.type?.id] ?? KNIGHT_TONES.clockKnight, scale = e.type?.scale ?? 1, raw = Body.leaned(e.anim.pose, e), turn = raw.turn ?? 1, armed = !e.arms || !!e.arms.held;
  const p = { ...raw, lean: snapAngle(raw.lean), tilt: snapAngle(raw.tilt), crouch: pixelSnap(raw.crouch), foot: pixelSnap(raw.foot), step: pixelSnap(raw.step) };
  const hip = { x: 0, y: -62 + p.crouch }, up = (d, side = 0) => ({ x: hip.x + Math.sin(p.lean) * d + Math.cos(p.lean) * side, y: hip.y - Math.cos(p.lean) * d + Math.sin(p.lean) * side });
  const shoulder = up(44), neck = up(52), w = { ...e.weapon, x: e.weapon.x / scale, y: e.weapon.y / scale, length: e.weapon.length / scale }, dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) };
  const along = (d, off = 0) => ({ x: w.x + dir.x * d + dir.y * off, y: w.y + dir.y * d - dir.x * off });
  const iron = ['#6b5a72', '#3b2d3c', '#221823'], angry = C.glow && e.enraged, time = Math.floor((e.anim.time ?? 0) * 8) / 8;
  pixelFigure(ctx, x, y, e.facing, { scale, flash: e.flash > 0, left: e.state === 'dead' ? clamp((1.4 - e.timer) * 1.2, 0, 1) : 1 }, S => {
    S.turn = turn;
    if (C.cape) { // 찢어진 망토
      const flow = clamp((e.lagVx ?? 0) * e.facing * 0.06, -26, 40), hem = Math.min(-3, hip.y + 56), t = time * 2.2;
      S.poly([up(48, 8), up(44, -18), { x: hip.x - 36 - flow * 0.6, y: hip.y - 6 }, { x: hip.x - 46 - flow, y: hem + Math.sin(t) * 2 },
        ...[[-35, -11], [-28, 0], [-19, -14], [-9, -1], [4, -12]].map(([dx, dy], i) => ({ x: hip.x + dx - flow * 0.6, y: Math.min(-3, hem + dy + Math.sin(t + i) * 2) })), { x: hip.x + 8, y: hip.y }], C.cape);
    }
    for (const [fx, lift, tones] of [[-p.foot, Math.max(0, -p.step), ['#4a3a4c', '#2b2030', '#1a121d']], [p.foot, Math.max(0, p.step), iron]]) { // 다리: 무릎과 발목에 놋쇠
      const knee = { x: fx * 0.7 + 5, y: (hip.y - lift) / 2 }, foot = { x: fx, y: -6 - lift };
      S.limb(hip, knee, 14, 11, tones); S.limb(knee, foot, 11, 10, tones); S.limb(knee, knee, 9, 9, BRASS);
      S.limb({ x: fx - 1, y: -4 - lift }, { x: fx + 10, y: -4 - lift }, 9, 7, tones); S.limb({ x: fx - 3, y: -9 - lift }, { x: fx + 4, y: -9 - lift }, 3, 3, BRASS, null);
    }
    S.turn = 1; reachArm(S, shoulder, along(-w.length * 0.15), 30, 11, C.sleeveB, BRASS); S.turn = turn;
    const hem = [[24, 34], [13, 27], [7, 41], [-5, 29], [-15, 45], [-23, 31], [-33, 38]].map(([hx, hy]) => ({ x: hx, y: Math.min(-3, hip.y + hy) })); // 찢어진 밑단
    S.poly([up(44, -18), up(53, -10), up(53, 10), up(42, 18), { x: hip.x + 15, y: hip.y }, ...hem, { x: hip.x - 15, y: hip.y - 4 }], C.coat);
    for (const [a, b] of [[-9, -16], [6, 9]]) S.line({ x: hip.x + a * 0.6, y: hip.y + 2 }, { x: hip.x + b, y: Math.min(-5, hip.y + 26) }, C.coat[2]); // 옷 주름
    S.line(up(42, 1), up(3, 1), BRASS[1]); S.line(up(42, 3), up(3, 3), BRASS[2]);
    for (const d of [34, 24, 14]) S.limb(up(d, 7), up(d, 7), 3.5, 3.5, BRASS, null); // 단추
    S.limb({ x: hip.x - 14, y: hip.y }, { x: hip.x + 15, y: hip.y }, 6, 6, ['#7d4a3a', '#3d2028', '#241218'], null); S.limb({ x: hip.x + 3, y: hip.y }, { x: hip.x + 5, y: hip.y }, 7, 7, BRASS, null);
    const face = { x: neck.x + 3 + p.tilt * 12, y: neck.y - 16 }, r = Math.round(9 * scale) + 0.4;
    if (C.glow) { // 머리 뒤의 부서진 시계 고리
      const gold = e.phase > 0 ? ['#ffd0a0', C.glow, '#b8402a'] : BRASS, ring = a => ({ x: face.x - 3 + Math.cos(a) * 30, y: face.y - 3 + Math.sin(a) * 30 });
      for (let a = 2.4; a < 6.5; a += 0.2) S.limb(ring(a), ring(a + 0.2), 4, 4, gold, null);
      for (let i = 0; i < 6; i++) { const a = 2.5 + i * 0.78, q = ring(a); S.limb(q, { x: q.x + Math.cos(a) * 12, y: q.y + Math.sin(a) * 12 }, 5, 1.5, gold, null); }
    }
    S.poly([up(44, -12), up(60, -12), up(56, 0), up(60, 13), up(44, 13)], C.sleeve); // 세운 깃
    const c = pixelClock(S, face, r, { cream: angry ? '#ffd9b0' : '#f3e8cc', hands: angry ? '#c22a1e' : '#4a2338' });
    for (const [x1, y1, x2, y2] of [[-0.75, -0.5, -0.4, -0.3], [-0.4, -0.3, -0.45, 0.1], [-0.45, 0.1, -0.25, 0.3]]) S.stroke(c.x + x1 * r, c.y + y1 * r, c.x + x2 * r, c.y + y2 * r, '#8d7a63'); // 금
    S.turn = 1;
    if (armed) { // 시곗바늘 무기: 날 끝은 실제 판정의 끝과 같다
      const s = Math.sign(w.length) || 1, blade = Math.min(70, Math.abs(w.length) * 0.45) * s, from = w.length - blade, belly = from + blade * 0.28, metal = ['#fff6d8', '#e2d3ac', '#a58a58'];
      S.limb(along(-w.length * 0.35), along(from), 6, 6, iron); S.limb(along(-w.length * 0.35), along(-w.length * 0.35), 10, 10, BRASS);
      S.limb(along(from), along(belly), 3, 21, metal); S.limb(along(belly), along(w.length), 21, 1.5, metal, null);
      S.line(along(from + 6 * s), along(w.length - 8 * s), '#8a6a34'); S.limb(along(from - 2 * s), along(from + 2 * s), 9, 9, BRASS);
    }
    reachArm(S, shoulder, along(w.length * 0.08), 30, 12, C.sleeve, BRASS);
    S.limb(up(44, -12), up(46, -4), 16, 14, BRASS); // 어깨 갑옷
  });
}
