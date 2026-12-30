// 회귀자의 임시 모델: 검은 롱코트, 날리는 머리카락, 롱소드.
// 정식 모델로 바꾸는 방법: 같은 형식의 함수를 만들어 game/characters/regressor.js의 look.draw에 넣는다.
//   draw(ctx, x, y, facing, pose, { look, weapon, spin, tint, flow })   (x, y)는 두 발 사이의 바닥
//   관절 위치는 humanoidJoints(pose)가 계산하므로 이미지나 스프라이트를 관절에 붙여도 동작과 판정이 어긋나지 않는다
const COAT_COLORS = {
  coat: '#15171f', coatBack: '#0c0d13', edge: '#4d5a70', sleeve: '#1b1e29', sleeveB: '#0e1016', inner: '#5b2530',
  leg: '#22252f', legB: '#13151c', shoe: '#0a0b10', skin: '#e8cdb8', glove: '#2b2f3c', hair: '#0b0c12', hairLight: '#39445a', belt: '#8b6a3a'
};
function drawCoatSwordsman(ctx, x, y, facing, p, { look = {}, weapon = null, spin = 0, tint = null, missing = {}, flow = { x: 0, y: 0, time: 0 } } = {}) {
  const C = { ...COAT_COLORS, ...look.colors }, scale = look.scale ?? 1;
  const { hip, neck, shoulder, legF, legB, armF, armB } = humanoidJoints(p);
  const limb = (a, b, width, color) => {
    ctx.strokeStyle = tint || color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const shape = (color, draw) => { ctx.fillStyle = tint || color; ctx.beginPath(); draw(); ctx.fill(); };
  // 바람: 앞으로 달리면 뒤로, 떨어지면 위로 날린다. 뿌리(at 0)보다 끝(at 1)이 크게 움직인다
  const back = clamp(flow.x / 330, -1.3, 1.6), up = clamp(flow.y / 900, -0.5, 1), wind = Math.min(1, Math.abs(back) + Math.abs(up));
  const blow = (at, phase) => -(back * 0.75 + up * 0.9) * at + Math.sin(flow.time * 9 - at * 3 + phase) * (0.04 + 0.1 * wind) * at;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.abs(facing) < 0.2 ? (facing < 0 ? -0.2 : 0.2) : facing, 1); // 돌아서는 중간에도 사라지지 않게
  ctx.scale(scale, scale);
  if (spin) { ctx.translate(0, -48); ctx.rotate(spin); ctx.translate(0, 48); }
  ctx.lineCap = ctx.lineJoin = 'round';

  const leg = ({ knee, ankle, flat }, color) => {
    limb(hip, knee, 10, color); limb(knee, ankle, 8, color);
    limb({ x: ankle.x - 1, y: ankle.y + 1 }, { x: ankle.x + Math.cos(flat) * 9, y: ankle.y + 1 - Math.sin(flat) * 9 }, 6, C.shoe);
  };
  const arm = ({ elbow, hand }, color) => {
    limb(shoulder, elbow, 9, color); limb(elbow, hand, 8, color);
    shape(C.glove, () => ctx.arc(hand.x, hand.y, 4, 0, 7));
  };
  // 잘린 자리: 뿌리만 남고 끝이 붉다
  const stump = (root, joint, width, color) => {
    const end = { x: lerp(root.x, joint.x, 0.55), y: lerp(root.y, joint.y, 0.55) };
    limb(root, end, width, color); if (!tint) shape('#a3262b', () => ctx.arc(end.x, end.y, width * 0.52, 0, 7));
  };
  const oneArm = missing.leftArm || missing.rightArm, noArms = missing.leftArm && missing.rightArm; // 하나만 남았으면 남은 팔로 검을 든다
  const ground = -3; // 옷자락은 땅 아래로 내려가지 않는다
  // 코트 자락 한 장. from~to 허리의 양 끝, swing 다리를 따라 벌어지는 각도
  const tail = (color, from, to, length, swing, phase) => {
    const drop = (root, at) => { const q = boneEnd(root, swing * at + blow(at, phase), length * at); return { x: q.x, y: Math.min(ground, q.y) }; };
    const [a1, a2, b1, b2] = [drop(from, 0.5), drop({ x: from.x - 5, y: from.y }, 1), drop(to, 0.5), drop({ x: to.x + 1, y: to.y }, 0.94)];
    shape(color, () => { ctx.moveTo(from.x, from.y); ctx.quadraticCurveTo(a1.x - 3, a1.y, a2.x, a2.y);
      ctx.lineTo(lerp(a2.x, b2.x, 0.45), Math.min(ground, lerp(a2.y, b2.y, 0.45) - 5)); // 갈라진 끝단
      ctx.lineTo(b2.x, b2.y); ctx.quadraticCurveTo(b1.x + 1, b1.y, to.x, to.y); });
    if (!tint) { ctx.strokeStyle = C.edge; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.quadraticCurveTo(a1.x - 3, a1.y, a2.x, a2.y); ctx.stroke(); }
  };
  const waist = side => ({ x: hip.x + Math.cos(p.lean) * side + Math.sin(p.lean) * 3, y: hip.y + Math.sin(p.lean) * side - 4 });

  if (oneArm) stump(shoulder, armB.elbow, 9, C.sleeveB); else arm(armB, C.sleeveB);
  tail(C.coatBack, waist(-9), waist(5), 42, Math.min(p.hipF, p.hipB) * 0.6 - 0.12, 0);
  if (!tint) tail(C.inner, waist(-3), waist(5), 34, Math.min(p.hipF, p.hipB) * 0.4, 0.4);
  if (missing.leftLeg) stump(hip, legB.knee, 10, C.legB); else leg(legB, C.legB);
  if (missing.rightLeg) stump(hip, legF.knee, 10, C.leg); else leg(legF, C.leg);

  // 몸통
  ctx.save();
  ctx.translate(hip.x, hip.y); ctx.rotate(p.lean);
  shape(C.coat, () => { ctx.moveTo(-9, 2); ctx.lineTo(-11, -26); ctx.quadraticCurveTo(-9, -34, 0, -34);
    ctx.quadraticCurveTo(9, -33, 10, -25); ctx.lineTo(8, 2); ctx.quadraticCurveTo(0, 5, -9, 2); });
  if (!tint) {
    limb({ x: -10, y: -4 }, { x: -11, y: -25 }, 1.3, C.edge);  // 등에 걸린 빛
    limb({ x: 3, y: -31 }, { x: 7, y: -12 }, 1.6, C.edge);     // 깃
    limb({ x: -8, y: -5 }, { x: 8, y: -5 }, 2.6, C.belt);
  }
  ctx.restore();
  tail(C.coat, waist(-8), waist(8), 36, clamp(p.hipF, -0.6, 0.9) * 0.55 - 0.05, 1.7); // 앞자락은 앞다리를 덮는다

  // 머리
  const tilt = p.lean * 0.4 + p.head;
  ctx.save();
  ctx.translate(neck.x, neck.y); ctx.rotate(tilt);
  shape(C.coat, () => { ctx.moveTo(-8, 3); ctx.lineTo(-9, -8); ctx.lineTo(-2, -5); ctx.lineTo(7, -7); ctx.lineTo(8, 3); }); // 세운 깃
  shape(C.skin, () => ctx.ellipse(2.5, -14, 8.5, 10, 0, 0, 7));
  if (!tint) limb({ x: 8, y: -14.5 }, { x: 8.3, y: -11.5 }, 2, C.hair); // 눈
  shape(C.hair, () => { ctx.moveTo(-8, -5); ctx.quadraticCurveTo(-14, -17, -7, -25); ctx.quadraticCurveTo(3, -31, 11, -23);
    ctx.quadraticCurveTo(14, -18, 11, -11); ctx.lineTo(8, -19); ctx.lineTo(5, -12); ctx.lineTo(1, -20); ctx.lineTo(-1, -11); ctx.lineTo(-4, -3); });
  for (const [hx, hy, length, phase] of [[-7, -22, 17, 0], [-9, -16, 20, 1], [-8, -10, 17, 2.1]]) { // 뒤로 날리는 머리카락
    const angle = -0.75 - tilt + blow(1, phase) * 0.8, tip = boneEnd({ x: hx, y: hy }, angle, length), mid = boneEnd({ x: hx, y: hy }, angle - 0.35, length * 0.6);
    shape(C.hair, () => { ctx.moveTo(hx, hy - 4); ctx.quadraticCurveTo(mid.x - 2, mid.y - 2, tip.x, tip.y); ctx.quadraticCurveTo(mid.x + 3, mid.y + 3, hx + 3, hy + 5); });
  }
  if (!tint) { ctx.strokeStyle = C.hairLight; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-7, -23); ctx.quadraticCurveTo(1, -29, 9, -23); ctx.stroke(); }
  ctx.restore();

  if (weapon) drawHeldSword(limb, armF.hand, p, weapon, scale);
  if (noArms) stump(shoulder, armF.elbow, 9, C.sleeve); else arm(armF, C.sleeve);
  ctx.restore();
}
