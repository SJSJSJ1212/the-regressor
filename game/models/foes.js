// 일반 적(검병, 창병, 궁수)의 임시 모델. 다리와 몸은 사람 뼈대(humanoidJoints)를 쓰고, 팔은 실제 무기 위치를 잡도록 계산한다.
// 정식 모델로 바꾸려면 enemy-types.js의 draw를 바꾼다. draw(ctx, x, y, enemy)
// 적의 자세에는 사람 뼈대에 세 값을 더한다. twist 무기를 든 어깨(-1 뒤로 감음, 1 앞으로 밀어 넣음), shieldX, shieldY 방패의 가운데
const FOE_STAND = { ...STAND, twist: 0, shieldX: 21, shieldY: -40 };
const foeKey = (changes, base = {}) => ({ ...FOE_STAND, ...base, ...changes });
const foe = (...keys) => ({ duration: keys.length > 1 ? 0.6 : 1, loop: false, keys: keys.map(k => foeKey(k)) });
// 서 있는 자세(stance)만으로 어떤 적인지 알 수 있게 한다. gait: 걸음걸이의 자세들
const foeStance = (stance, sway, duration, gait, change = k => k) => ({
  idle: { duration: 3, loop: true, keys: [foeKey(stance), foeKey({ ...stance, ...sway })] },
  walk: { duration, loop: true, keys: gait.map(k => foeKey(change(k))) }
});
const SHIELD_DOWN = { shieldX: 2, shieldY: -24 }; // 방패를 내리면 몸이 드러난다
const FOE_CLIPS = {
  ...foeStance({}, { lean: 0.06, head: 0.05 }, 0.9, WALK_KEYS),
  // 예고 자세(Ready)는 서로 한눈에 달라야 한다: 머리 위, 몸 돌리기, 낮게 웅크리기, 창 당기기
  highReady: foe({ lean: -0.35, head: 0.15, hipF: -0.2, kneeF: 0.2, hipB: 0.5, kneeB: 1.0, twist: -0.8 }),
  highStrike: foe({ lean: 0.45, head: -0.15, hipF: -0.75, kneeF: 0.2, hipB: 0.9, kneeB: 0.6, twist: 0.9 }),
  overreach: foe({ lean: 0.52, head: -0.15, hipF: -0.85, kneeF: 0.2, hipB: 1.0, kneeB: 0.6, twist: 0.9 }, { lean: 0.95, head: 0.3, hipF: 0.5, kneeF: 1.1, hipB: 0.9, kneeB: 1.4, twist: 1 }), // 휘두른 힘에 끌려가 고꾸라진다
  sideReady: foe({ lean: -0.05, head: 0.2, hipF: 0.1, kneeF: 0.7, hipB: 0.5, kneeB: 1.0, twist: -1 }),
  sideStrike: { duration: 0.3, loop: false, keys: [foeKey({ lean: 0.28, head: -0.1, hipF: -0.75, kneeF: 0.15, hipB: 0.8, kneeB: 0.6, twist: 0.7 }), foeKey({ lean: 0.36, head: -0.05, hipF: -0.75, kneeF: 0.15, hipB: 0.8, kneeB: 0.6, twist: 1 })] },
  lowReady: foe({ lean: 0.3, head: -0.1, hipF: 0.7, kneeF: 1.5, hipB: 0.8, kneeB: 1.8, twist: -1 }),
  lowStrike: { duration: 0.35, loop: false, keys: [foeKey({ lean: 0.55, head: -0.25, hipF: -0.5, kneeF: 0.6, hipB: 0.95, kneeB: 1.1, twist: 0.7 }), foeKey({ lean: 0.62, head: -0.25, hipF: -0.5, kneeF: 0.6, hipB: 0.95, kneeB: 1.1, twist: 1 })] },
  lineReady: foe({ lean: -0.25, head: 0.2, hipF: -0.3, kneeF: 0.4, hipB: 0.5, kneeB: 1.3, twist: -0.9 }),
  lineStrike: foe({ lean: 0.5, head: -0.3, hipF: -0.95, kneeF: 0.1, hipB: 1.05, kneeB: 0.6, twist: 1 }),
  chargeReady: foe({ lean: 0.5, head: -0.3, hipF: 0.5, kneeF: 1.1, hipB: -0.4, kneeB: 0.7, twist: -0.5 }, { lean: 0.85, head: -0.55, hipF: 0.95, kneeF: 1.5, hipB: -0.75, kneeB: 0.5, twist: -0.8 }), // 달리기 직전처럼 몸을 낮춘다
  chargeStrike: foe({ lean: 0.85, head: -0.6, hipF: -1.0, kneeF: 0.15, hipB: 1.1, kneeB: 0.4, twist: 0.8 }),
  aim: foe({ lean: -0.06, head: 0.05, hipF: -0.4, kneeF: 0.1, hipB: 0.42, kneeB: 0.3 }),
  loose: foe({ lean: 0.04, head: 0, hipF: -0.4, kneeF: 0.1, hipB: 0.42, kneeB: 0.3 }),
  stagger: foe({ lean: -0.45, head: -0.25, hipF: 0.45, kneeF: 0.3, hipB: 0.05, kneeB: 0.8, ...SHIELD_DOWN }),
  dead: { duration: 0.45, loop: false, keys: [0, 1, 2].map(i => foeKey({ ...HUMANOID_CLIPS.die.keys[i], ...SHIELD_DOWN })) }
};
// 검병: 검을 어깨에 얹고 삐딱하게 선다
const SWORDSMAN_CLIPS = { ...FOE_CLIPS, ...foeStance({ lean: -0.12, head: 0.1, hipF: -0.3, hipB: 0.3 }, { lean: -0.06, head: 0.14, hipF: -0.3, hipB: 0.3 }, 0.95, WALK_KEYS, k => ({ ...k, lean: -0.02 })) };
// 창병: 앞으로 숙이고 창을 겨눈 채 당장이라도 달려올 듯 선다
const SPEARMAN_CLIPS = { ...FOE_CLIPS, ...foeStance({ lean: 0.34, head: -0.15, hipF: 0.35, kneeF: 0.7, hipB: -0.35, kneeB: 0.3 }, { lean: 0.42, head: -0.2, hipF: 0.42, kneeF: 0.85, hipB: -0.38, kneeB: 0.35 }, 0.7, WALK_KEYS, k => ({ ...k, lean: 0.34, head: -0.15 })) };
// 방패병: 방패 뒤에 웅크린다. 칠 때만 방패가 내려간다
const SHIELD_UP = { lean: 0.2, head: 0.1, hipF: 0.35, kneeF: 0.6, hipB: -0.2, kneeB: 0.35 };
const GUARDSMAN_CLIPS = { ...FOE_CLIPS, ...foeStance(SHIELD_UP, { ...SHIELD_UP, lean: 0.24, shieldY: -38 }, 1.1, WALK_KEYS, k => ({ ...k, lean: 0.2, head: 0.1, kneeF: k.kneeF * 0.6 + 0.35, kneeB: k.kneeB * 0.6 + 0.35 })),
  bashReady: foe({ lean: -0.5, head: 0.4, hipF: -0.75, kneeF: 0.55, hipB: 0.5, kneeB: 1.35, shieldX: -12, shieldY: -56, twist: -0.8 }),
  bashStrike: foe({ lean: 0.55, head: -0.2, hipF: -0.9, kneeF: 0.15, hipB: 0.95, kneeB: 0.6, shieldX: 44, shieldY: -46, twist: 0.9 }, { lean: 0.5, head: 0.1, hipF: -0.6, kneeF: 0.1, hipB: 0.8, kneeB: 0.7, twist: 0.5, ...SHIELD_DOWN }),
  maceReady: foe({ lean: -0.4, head: 0.15, hipF: -0.25, kneeF: 0.2, hipB: 0.5, kneeB: 1.0, twist: -0.8, ...SHIELD_DOWN }),
  maceStrike: foe({ lean: 0.6, head: -0.1, hipF: -0.85, kneeF: 0.2, hipB: 0.95, kneeB: 0.7, twist: 0.9, ...SHIELD_DOWN }, { lean: 0.75, head: 0.2, hipF: -0.6, kneeF: 0.4, hipB: 0.9, kneeB: 1.0, twist: 1, ...SHIELD_DOWN })
};
// 자객: 땅에 붙을 듯 낮추고 쉬지 않고 흔들린다
const PROWL = { lean: 0.7, head: -0.45, hipF: 0.75, kneeF: 1.35, hipB: -0.25, kneeB: 0.95 };
const ASSASSIN_CLIPS = { ...FOE_CLIPS, ...foeStance(PROWL, { ...PROWL, lean: 0.62, hipF: 0.6, kneeF: 1.15, hipB: -0.2, kneeB: 0.8 }, 0.42, RUN_KEYS, k => ({ ...k, lean: 0.75, head: -0.45, kneeF: k.kneeF + 0.3, kneeB: k.kneeB + 0.3 })),
  fangReady: foe({ ...PROWL, lean: 0.35, head: 0, twist: -1 }),
  fangHigh: foe({ lean: -0.18, head: 0.1, hipF: -0.2, kneeF: 0.4, hipB: 0.5, kneeB: 1.1, twist: -0.8 }),
  fangStrike: foe({ lean: 0.55, head: -0.3, hipF: -0.9, kneeF: 0.15, hipB: 0.95, kneeB: 0.6, twist: 1 }),
  dartReady: foe({ ...PROWL, lean: 0.6, twist: -0.5 }, { lean: 1.05, head: -0.7, hipF: 1.0, kneeF: 1.9, hipB: -0.3, kneeB: 1.5, twist: -0.9 }),
  dartStrike: foe({ lean: 0.9, head: -0.6, hipF: -1.05, kneeF: 0.15, hipB: 1.15, kneeB: 0.4, twist: 1 }, { lean: 0.6, head: 0.1, hipF: -0.5, kneeF: 0.4, hipB: 0.8, kneeB: 1.0, twist: 0.5 })
};
// hat: 멀리서도 구분되는 머리 모양
const FOE_LOOKS = {
  swordsman: { cloth: '#6b3a35', dark: '#3a2022', trim: '#d2a75c', hat: 'helm' },
  spearman: { cloth: '#3f5a45', dark: '#22342b', trim: '#d2a75c', hat: 'wide' },
  guardsman: { cloth: '#4c5f80', dark: '#2a3348', trim: '#c9d2dc', hat: 'bucket', shield: true },
  assassin: { cloth: '#523570', dark: '#2a1a3c', trim: '#b9a7d6', hat: 'mask' },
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
  ctx.save(); ctx.scale(p.turn ?? 1, 1); // 몸을 돌린다. 무기는 그대로다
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
  if (L.hat === 'hood' || L.hat === 'mask') shape(L.dark, () => { ctx.moveTo(-12, 3); ctx.quadraticCurveTo(-18, -22, -1, -30); ctx.quadraticCurveTo(14, -26, 11, -4); });
  shape(L.trim, () => ctx.arc(2, -13, 11, 0, 7));
  shape('#efe4c8', () => ctx.arc(2.5, -13, 8.5, 0, 7));
  limb({ x: 2.5, y: -13 }, { x: 2.5, y: -19 }, 1.8, '#3a2022'); limb({ x: 2.5, y: -13 }, { x: 7, y: -11 }, 1.8, '#3a2022');
  if (L.hat === 'helm') { shape(L.dark, () => { ctx.moveTo(-11, -13); ctx.quadraticCurveTo(-9, -28, 3, -27); ctx.quadraticCurveTo(14, -26, 13, -17); ctx.lineTo(-2, -18); ctx.lineTo(-4, -4); }); limb({ x: 1, y: -27 }, { x: -9, y: -34 }, 4, '#b3343f'); }
  if (L.hat === 'wide') shape(L.dark, () => { ctx.moveTo(-20, -17); ctx.lineTo(2, -33); ctx.lineTo(23, -16); ctx.quadraticCurveTo(2, -23, -20, -17); });
  if (L.hat === 'bucket') { shape(L.trim, () => ctx.rect(-12, -28, 25, 12)); shape(L.trim, () => ctx.rect(-12, -28, 9, 27)); }
  if (L.hat === 'mask') { limb({ x: -6, y: -2 }, { x: -30, y: -8 }, 5, '#c93f49'); limb({ x: -3, y: -9 }, { x: 12, y: -7 }, 7, L.dark); }
  ctx.restore();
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
  if (L.shield && armed) { const { shieldX: sx, shieldY: sy } = p; shape('#2a3348', () => ctx.rect(sx - 7, sy - 34, 14, 68)); shape('#8d9db5', () => ctx.rect(sx - 2, sy - 31, 7, 62)); shape(L.trim, () => ctx.arc(sx + 3, sy, 6, 0, 7)); }
  arm(armed ? { x: w.x, y: w.y } : { x: 10, y: hip.y + 2 }, L.cloth);
  ctx.restore();
}
