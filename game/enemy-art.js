// 시침의 기사: 시계 얼굴에 찢어진 외투, 거대한 시곗바늘을 든 적의 그림과 몸동작
// lean 몸 기울기, crouch 몸 낮춤, foot 앞뒤 발 벌림, step 걸음 높이, tilt 머리 기울기, twist 무기를 든 어깨(-1 뒤로 감음, 1 앞으로 밀어 넣음)
const KNIGHT_STAND = { lean: 0.14, crouch: 4, foot: 15, step: 0, tilt: 0.08, twist: 0 };
const knight = changes => ({ ...KNIGHT_STAND, ...changes });

const CLOCK_KNIGHT_CLIPS = {
  idle: { duration: 3, loop: true, keys: [knight({}), knight({ crouch: 8, tilt: 0.16 })] },
  walk: { duration: 1.3, loop: true, keys: [
    knight({ lean: 0.2, foot: 22, crouch: 6 }), knight({ lean: 0.16, foot: 0, step: 9, crouch: -2 }),
    knight({ lean: 0.2, foot: -22, crouch: 6 }), knight({ lean: 0.16, foot: 0, step: -9, crouch: -2 })] },
  // 준비와 휘두른 자세는 반대다: 기울기, 비틀기, 발 벌림이 모두 바뀐다
  thrustReady: { duration: 1, loop: false, keys: [knight({ lean: -0.3, crouch: 18, foot: 22, tilt: 0.15, twist: -0.9 })] },
  thrustStrike: { duration: 1, loop: false, keys: [knight({ lean: 0.5, crouch: 16, foot: 40, tilt: -0.2, twist: 1 })] },
  slamReady: { duration: 1, loop: false, keys: [knight({ lean: -0.36, crouch: -4, foot: 16, tilt: -0.2, twist: -0.8 })] },
  slamStrike: { duration: 1, loop: false, keys: [knight({ lean: 0.52, crouch: 20, foot: 36, tilt: -0.1, twist: 0.9 })] },
  sweepReady: { duration: 1, loop: false, keys: [knight({ lean: 0.2, crouch: 30, foot: 24, tilt: -0.2, twist: -1 })] }, // 몸을 감는다
  chargeReady: { duration: 0.8, loop: false, keys: [knight({ lean: 0.3, crouch: 20, foot: 26, tilt: -0.2 }), knight({ lean: 0.48, crouch: 32, foot: 30, tilt: -0.35, twist: -0.8 })] }, // 몸을 낮추며 땅을 민다
  chargeStrike: { duration: 1, loop: false, keys: [knight({ lean: 0.62, crouch: 22, foot: 42, tilt: -0.4, twist: 0.8 })] },
  leapReady: { duration: 0.6, loop: false, keys: [knight({ lean: 0.2, crouch: 24, foot: 18, tilt: -0.3 }), knight({ lean: 0.34, crouch: 42, foot: 20, tilt: -0.45 })] }, // 뛰어오르기 전에 깊이 웅크린다
  rouse: { duration: 0.9, loop: false, keys: [knight({ lean: 0.4, crouch: 26, foot: 20, tilt: 0.5 }), knight({ lean: -0.3, crouch: -8, foot: 24, tilt: -0.4 }), knight({ lean: -0.34, crouch: -8, foot: 24, tilt: -0.45 })] }, // 몸을 폈다가 하늘을 본다
  sweepStrike: { duration: 0.35, loop: false, keys: [knight({ lean: 0.28, crouch: 24, foot: 40, tilt: -0.1, twist: 0.7 }), knight({ lean: 0.36, crouch: 24, foot: 40, tilt: -0.05, twist: 1 })] }, // 휘두른 힘에 상체가 더 돌아간다
  stagger: { duration: 1, loop: false, keys: [knight({ lean: -0.38, crouch: 12, foot: 20, tilt: -0.35 })] },
  dead: { duration: 0.5, loop: false, keys: [knight({ lean: -0.2, crouch: 20 }), knight({ lean: 0.9, crouch: 50, foot: 24, tilt: 0.5 })] }
};

const KNIGHT_COLORS = { coat: '#56273d', sleeve: '#6b3049', sleeveB: '#3b1c2d', cape: null, glow: null };
function drawClockKnight(ctx, x, y, e) {
  const C = { ...KNIGHT_COLORS, ...e.type?.palette }, scale = e.type?.scale ?? 1;
  const p = Body.leaned(e.anim.pose, e), armed = !e.arms || !!e.arms.held, paint = c => e.flash > 0 ? '#fff6e0' : c; // 맞은 순간 하얗게
  const shape = (color, draw) => { ctx.fillStyle = paint(color); ctx.beginPath(); draw(); ctx.fill(); };
  const line = (points, width, color) => {
    ctx.strokeStyle = paint(color); ctx.lineWidth = width; ctx.beginPath();
    points.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
  };
  ctx.save();
  if (e.state === 'dead') ctx.globalAlpha = clamp(1.4 - e.timer, 0, 1);
  ctx.translate(x, y);
  ctx.scale(e.facing * scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';

  const hip = { x: 0, y: -62 + p.crouch };
  const up = d => ({ x: hip.x + Math.sin(p.lean) * d, y: hip.y - Math.cos(p.lean) * d });
  const shoulder = up(44), neck = up(52);

  if (C.cape) { // 보스의 찢어진 망토
    const flow = clamp((e.lagVx ?? 0) * e.facing * 0.06, -26, 40), top = up(46), t = e.anim.time * 2.2, hem = Math.min(-3, hip.y + 56);
    shape(C.cape, () => { ctx.moveTo(top.x + 8, top.y); ctx.lineTo(top.x - 18, top.y + 6);
      ctx.quadraticCurveTo(hip.x - 34 - flow * 0.6, hip.y - 6, hip.x - 44 - flow, hem + Math.sin(t) * 2);
      [[-34, -9], [-27, 0], [-18, -12], [-9, -1], [4, -10]].forEach(([dx, dy]) => ctx.lineTo(hip.x + dx - flow * 0.6, Math.min(-3, hem + dy)));
      ctx.lineTo(hip.x + 8, hip.y); });
  }
  // 다리
  [[-p.foot, Math.max(0, -p.step), '#231a26'], [p.foot, Math.max(0, p.step), '#30232f']].forEach(([fx, lift, c]) => {
    line([hip, { x: fx * 0.7 + 5, y: (hip.y - lift) / 2 }, { x: fx, y: -6 - lift }], 12, c);
    line([{ x: fx, y: -4 - lift }, { x: fx + 9, y: -4 - lift }], 8, c);
  });

  // 두 마디 팔: 손이 시곗바늘을 잡도록 팔꿈치 위치를 계산
  const arm = (hand, color) => {
    const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y, d = Math.max(1, Math.hypot(dx, dy));
    const bone = Math.max(30, d / 2 + 0.1), h = Math.sqrt(bone * bone - d * d / 4);
    const elbow = { x: shoulder.x + dx / 2 - dy / d * h, y: shoulder.y + dy / 2 + dx / d * h };
    line([shoulder, elbow, hand], 11, color);
    shape('#b88d45', () => ctx.arc(hand.x, hand.y, 6, 0, 7));
  };
  const w = { ...e.weapon, x: e.weapon.x / scale, y: e.weapon.y / scale, length: e.weapon.length / scale }, dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) };
  const along = d => ({ x: w.x + dir.x * d, y: w.y + dir.y * d });
  arm(along(-w.length * 0.15), C.sleeveB);
  ctx.save(); ctx.scale(p.turn ?? 1, 1);

  // 찢어진 외투
  shape(C.coat, () => {
    const l = up(48), r = up(46);
    ctx.moveTo(l.x - 17, l.y + 4); ctx.quadraticCurveTo(neck.x, neck.y - 8, r.x + 17, r.y + 5);
    ctx.lineTo(hip.x + 16, hip.y);
    [[24, 34], [13, 27], [7, 41], [-5, 29], [-15, 45], [-23, 31], [-33, 38]] // 찢어진 밑단 (땅 아래로는 안 내려감)
      .forEach(([hx, hy]) => ctx.lineTo(hx, Math.min(-2, hip.y + hy)));
    ctx.lineTo(hip.x - 15, hip.y - 4);
  });
  line([up(40), up(2)], 3, '#b88d45');
  line([{ x: hip.x - 14, y: hip.y }, { x: hip.x + 15, y: hip.y }], 5, '#2d1521');

  // 시계 얼굴
  ctx.save();
  ctx.translate(neck.x + 3, neck.y - 16); ctx.rotate(p.lean * 0.4 + p.tilt);
  if (C.glow) { // 머리 뒤의 부서진 시계 고리
    ctx.strokeStyle = paint(e.phase > 0 ? C.glow : '#b88d45'); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(-3, -3, 30, 2.4, 6.6); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = 2.5 + i * 0.78; line([{ x: -3 + Math.cos(a) * 30, y: -3 + Math.sin(a) * 30 }, { x: -3 + Math.cos(a) * 39, y: -3 + Math.sin(a) * 39 }], 3, e.phase > 0 ? C.glow : '#b88d45'); }
  }
  shape('#b88d45', () => ctx.arc(0, 0, 19, 0, 7));
  shape('#f0e6cd', () => ctx.arc(0, 0, 15, 0, 7));
  for (let i = 0; i < 12; i += 3) {
    const a = i * Math.PI / 6;
    line([{ x: Math.sin(a) * 11, y: Math.cos(a) * 11 }, { x: Math.sin(a) * 13, y: Math.cos(a) * 13 }], 2, '#4a2338');
  }
  line([{ x: 0, y: 0 }, { x: 7, y: -4 }], 3, '#4a2338');
  line([{ x: 0, y: 0 }, { x: -2, y: 10 }], 2, '#4a2338');
  line([{ x: -12, y: -8 }, { x: -6, y: -5 }, { x: -7, y: 1 }], 1.2, '#8d7a63'); // 금
  ctx.restore();
  ctx.restore();

  // 시곗바늘 무기: 날 끝은 실제 판정의 끝과 같다
  if (armed) {
  const s = Math.sign(w.length) || 1, side = { x: dir.y, y: -dir.x };
  const blade = Math.min(70, Math.abs(w.length) * 0.45) * s, neckAt = w.length - blade, wide = 11;
  line([along(-w.length * 0.35), along(neckAt)], 6, '#2a2029');
  const at = (d, off) => { const q = along(d); return [q.x + side.x * off, q.y + side.y * off]; };
  shape('#e2d3ac', () => { ctx.moveTo(...at(w.length, 0)); ctx.lineTo(...at(neckAt + blade * 0.25, wide));
    ctx.lineTo(...at(neckAt, 0)); ctx.lineTo(...at(neckAt + blade * 0.25, -wide)); });
  line([along(neckAt), along(w.length - 6 * s)], 1.5, '#8a6a34');
  }
  arm(along(w.length * 0.08), C.sleeve);
  ctx.restore();
}
