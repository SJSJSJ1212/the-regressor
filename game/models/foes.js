// 일반 적(검병, 창병, 궁수)의 임시 모델. 다리와 몸은 사람 뼈대(humanoidJoints)를 쓰고, 팔은 실제 무기 위치를 잡도록 계산한다.
// 정식 모델로 바꾸려면 enemy-types.js의 draw를 바꾼다. draw(ctx, x, y, enemy)
const foe = changes => ({ duration: 1, loop: false, keys: [{ ...STAND, ...changes }] });
const FOE_CLIPS = {
  idle: { duration: 3, loop: true, keys: [{ ...STAND }, { ...STAND, lean: 0.06, head: 0.05 }] },
  walk: { duration: 0.9, loop: true, keys: WALK_KEYS },
  highReady: foe({ lean: -0.18, head: 0.1, hipF: -0.3, kneeF: 0.25, hipB: 0.6, kneeB: 0.8 }),
  highStrike: foe({ lean: 0.42, head: -0.15, hipF: -0.65, kneeF: 0.1, hipB: 0.85, kneeB: 0.8 }),
  sideReady: foe({ lean: 0.08, head: 0.15, hipF: 0.1, kneeF: 0.4, hipB: 0.5, kneeB: 0.8 }),
  sideStrike: foe({ lean: 0.3, head: -0.1, hipF: -0.6, kneeF: 0.1, hipB: 0.75, kneeB: 0.7 }),
  lineReady: foe({ lean: -0.12, head: 0.15, hipF: -0.45, kneeF: 0.2, hipB: 0.55, kneeB: 1.1 }),
  lineStrike: foe({ lean: 0.45, head: -0.3, hipF: -0.85, kneeF: 0.05, hipB: 1.0, kneeB: 0.9 }),
  aim: foe({ lean: -0.06, head: 0.05, hipF: -0.4, kneeF: 0.1, hipB: 0.42, kneeB: 0.3 }),
  loose: foe({ lean: 0.04, head: 0, hipF: -0.4, kneeF: 0.1, hipB: 0.42, kneeB: 0.3 }),
  stagger: foe({ lean: -0.45, head: -0.25, hipF: 0.45, kneeF: 0.3, hipB: 0.05, kneeB: 0.8 }),
  dead: { duration: 0.45, loop: false, keys: [HUMANOID_CLIPS.die.keys[0], HUMANOID_CLIPS.die.keys[1], HUMANOID_CLIPS.die.keys[2]] }
};
// hat: 멀리서도 구분되는 머리 모양
const FOE_LOOKS = {
  swordsman: { cloth: '#6b3a35', dark: '#3a2022', trim: '#d2a75c', hat: 'helm' },
  spearman: { cloth: '#3f5a45', dark: '#22342b', trim: '#d2a75c', hat: 'wide' },
  archer: { cloth: '#7a6238', dark: '#40341f', trim: '#e3c98d', hat: 'hood' }
};
function drawFoe(ctx, x, y, e) {
  const L = e.type.look, p = Body.leaned(e.anim.pose, e), { hip, neck, shoulder, legF, legB } = humanoidJoints(p), paint = c => e.flash > 0 ? '#fff6e0' : c;
  const limb = (a, b, width, color) => { ctx.strokeStyle = paint(color); ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  const shape = (color, draw) => { ctx.fillStyle = paint(color); ctx.beginPath(); draw(); ctx.fill(); };
  ctx.save();
  if (e.state === 'dead') ctx.globalAlpha = clamp((1.4 - e.timer) * 2, 0, 1);
  ctx.translate(x, y); ctx.scale(e.facing, 1);
  ctx.lineCap = ctx.lineJoin = 'round';
  const arm = (hand, color) => { // 손이 무기를 잡도록 팔꿈치를 정한다
    const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y, d = Math.max(1, Math.hypot(dx, dy)), bone = Math.max(17, d / 2 + 0.1), h = Math.sqrt(bone * bone - d * d / 4);
    const elbow = { x: shoulder.x + dx / 2 - dy / d * h, y: shoulder.y + dy / 2 + dx / d * h };
    limb(shoulder, elbow, 9, color); limb(elbow, hand, 8, color);
    shape(L.trim, () => ctx.arc(hand.x, hand.y, 4.2, 0, 7));
  };
  const leg = ({ knee, ankle }, color) => { limb(hip, knee, 11, color); limb(knee, ankle, 9, color); limb({ x: ankle.x, y: ankle.y + 1 }, { x: ankle.x + 9, y: ankle.y + 1 }, 6, '#1b1518'); };
  const armed = !!e.arms.held, w = e.weapon, dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) }, along = d => ({ x: w.x + dir.x * d, y: w.y + dir.y * d });
  const isBow = e.type.weapon === WEAPONS.bow, aiming = isBow && !!e.action?.attack.shot && e.action.phase === 'windup', draw = aiming ? Math.min(1, e.action.progress * 1.6) : 0;
  const string = { x: w.x - dir.x * (4 + draw * 22), y: w.y - dir.y * (4 + draw * 22) }; // 활시위를 당긴 손
  arm(!armed ? { x: -8, y: hip.y + 4 } : aiming ? string : isBow ? { x: -6, y: hip.y + 2 } : along(-w.length * 0.12), L.dark);
  leg(legB, L.dark);
  leg(legF, L.cloth);
  ctx.save(); // 낡은 겉옷
  ctx.translate(hip.x, hip.y); ctx.rotate(p.lean);
  shape(L.cloth, () => { ctx.moveTo(-11, 2); ctx.lineTo(-12, -26); ctx.quadraticCurveTo(-9, -34, 0, -34); ctx.quadraticCurveTo(10, -33, 12, -25); ctx.lineTo(11, 2);
    ctx.lineTo(13, 15); ctx.lineTo(6, 11); ctx.lineTo(1, 18); ctx.lineTo(-5, 12); ctx.lineTo(-13, 18); });
  limb({ x: -10, y: -4 }, { x: 10, y: -4 }, 3, L.trim);
  if (isBow) limb({ x: -9, y: -32 }, { x: -17, y: -6 }, 7, L.dark); // 화살통
  ctx.restore();
  // 멈춘 시계 가면
  ctx.save();
  ctx.translate(neck.x, neck.y); ctx.rotate(p.lean * 0.4 + p.head);
  if (L.hat === 'hood') shape(L.dark, () => { ctx.moveTo(-12, 3); ctx.quadraticCurveTo(-18, -22, -1, -30); ctx.quadraticCurveTo(14, -26, 11, -4); });
  shape(L.trim, () => ctx.arc(2, -13, 11, 0, 7));
  shape('#efe4c8', () => ctx.arc(2.5, -13, 8.5, 0, 7));
  limb({ x: 2.5, y: -13 }, { x: 2.5, y: -19 }, 1.8, '#3a2022'); limb({ x: 2.5, y: -13 }, { x: 7, y: -11 }, 1.8, '#3a2022');
  if (L.hat === 'helm') { shape(L.dark, () => { ctx.moveTo(-11, -13); ctx.quadraticCurveTo(-9, -28, 3, -27); ctx.quadraticCurveTo(14, -26, 13, -17); ctx.lineTo(-2, -18); ctx.lineTo(-4, -4); }); limb({ x: 1, y: -27 }, { x: -9, y: -34 }, 4, '#b3343f'); }
  if (L.hat === 'wide') shape(L.dark, () => { ctx.moveTo(-20, -17); ctx.lineTo(2, -33); ctx.lineTo(23, -16); ctx.quadraticCurveTo(2, -23, -20, -17); });
  ctx.restore();
  if (armed && isBow) { // 활: 겨눈 방향에 수직으로 선다
    const { look, length } = WEAPONS.bow, side = { x: dir.y, y: -dir.x }, end = s => ({ x: w.x + side.x * s * length / 2 - dir.x * (8 + draw * 5), y: w.y + side.y * s * length / 2 - dir.y * (8 + draw * 5) });
    const [a, b] = [end(1), end(-1)];
    ctx.strokeStyle = paint(look.blade); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(w.x + dir.x * 14, w.y + dir.y * 14, b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#efe4c8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(string.x, string.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (aiming) { limb(string, { x: string.x + dir.x * 40, y: string.y + dir.y * 40 }, 2.5, WEAPONS.arrow.look.edge); limb({ x: string.x + dir.x * 38, y: string.y + dir.y * 38 }, { x: string.x + dir.x * 43, y: string.y + dir.y * 43 }, 4.5, WEAPONS.arrow.look.blade); }
  } else if (armed) { // 날 끝은 실제 판정의 끝과 같다
    const { look } = e.type.weapon, long = e.type.weapon === WEAPONS.spear, s = Math.sign(w.length) || 1;
    if (long) {
      limb(along(-w.length * 0.35), along(w.length - 20 * s), 4.5, look.grip);
      const side = { x: dir.y, y: -dir.x }, at = (d, o) => { const q = along(d); return [q.x + side.x * o, q.y + side.y * o]; };
      shape(look.blade, () => { ctx.moveTo(...at(w.length, 0)); ctx.lineTo(...at(w.length - 22 * s, 6)); ctx.lineTo(...at(w.length - 28 * s, 0)); ctx.lineTo(...at(w.length - 22 * s, -6)); });
    } else {
      limb(along(-9 * s), along(3 * s), 5, look.grip); limb(along(4 * s), along(w.length), look.wide + 0.5, look.edge); limb(along(4 * s), along(w.length), look.wide * 0.5, look.blade);
    }
  }
  arm(armed ? { x: w.x, y: w.y } : { x: 10, y: hip.y + 2 }, L.cloth);
  ctx.restore();
}
