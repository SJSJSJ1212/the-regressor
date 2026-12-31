// 채린의 임시 모델: 긴 머리에 분홍 리본, 흰 블라우스와 분홍 재킷, 주름치마. 간단한 도형으로만 그렸다.
// 정식 일러스트가 나오면 game/characters/chaerin.js의 look.draw만 바꾸면 된다 (인자 형식은 coat-swordsman.js와 같다)
const CHAERIN_COLORS = {
  hair: '#3b2434', hairLight: '#8a5676', ribbon: '#ff5fa2', skin: '#ffe2d2', blush: '#ff9fb4', eye: '#2a1822',
  blouse: '#fff5f9', jacket: '#f2719f', jacketBack: '#c4507c', skirt: '#322e56', skirtBack: '#221f40', skirtEdge: '#ff8fbd',
  leg: '#ffe2d2', legBack: '#e9c4b2', sock: '#f8f3fa', sockBack: '#cfc7d6', shoe: '#6a3550', glove: '#ffe2d2'
};
function drawChaerin(ctx, x, y, facing, p, { look = {}, weapon = null, spin = 0, tint = null, missing = {}, flow = { x: 0, y: 0, time: 0 } } = {}) {
  const C = { ...CHAERIN_COLORS, ...look.colors }, scale = look.scale ?? 1;
  const { hip, neck, shoulder, legF, legB, armF, armB } = humanoidJoints(p);
  const limb = (a, b, width, color) => {
    ctx.strokeStyle = tint || color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const shape = (color, draw) => { ctx.fillStyle = tint || color; ctx.beginPath(); draw(); ctx.fill(); };
  // 바람: 달리면 머리카락이 뒤로, 떨어지면 위로 날린다
  const back = clamp(flow.x / 330, -1.3, 1.6), up = clamp(flow.y / 900, -0.5, 1), wind = Math.min(1, Math.abs(back) + Math.abs(up));
  const blow = (at, phase) => -(back * 0.75 + up * 0.9) * at + Math.sin(flow.time * 9 - at * 3 + phase) * (0.05 + 0.12 * wind) * at;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.abs(facing) < 0.2 ? (facing < 0 ? -0.2 : 0.2) : facing, 1);
  ctx.scale(scale, scale);
  if (spin) { ctx.translate(0, -48); ctx.rotate(spin); ctx.translate(0, 48); }
  ctx.lineCap = ctx.lineJoin = 'round';

  const leg = ({ knee, ankle, flat }, skin, sock) => {
    limb(hip, knee, 8, skin); limb(knee, ankle, 7, sock);
    limb({ x: ankle.x - 1, y: ankle.y + 1 }, { x: ankle.x + Math.cos(flat) * 8, y: ankle.y + 1 - Math.sin(flat) * 8 }, 6, C.shoe);
  };
  const arm = ({ elbow, hand }, sleeve) => {
    limb(shoulder, elbow, 7, sleeve); limb(elbow, hand, 6, sleeve);
    shape(C.glove, () => ctx.arc(hand.x, hand.y, 3.6, 0, 7));
  };
  const lost = side => missing[side];
  // 긴 머리: 목 뒤에서 아래로 늘어진다. 끝이 바람에 날린다
  const strand = (dx, dy, length, tilt, phase, width) => {
    const root = { x: neck.x + dx, y: neck.y + dy }, ang = tilt + blow(1, phase) * 0.9;
    const tip = boneEnd(root, ang, length), mid = boneEnd(root, ang - 0.25, length * 0.55);
    shape(C.hair, () => { ctx.moveTo(root.x, root.y - width); ctx.quadraticCurveTo(mid.x - width, mid.y, tip.x, tip.y);
      ctx.quadraticCurveTo(mid.x + width, mid.y + 2, root.x + width * 0.6, root.y + width); });
  };

  if (!lost('leftArm')) arm(armB, C.jacketBack);
  strand(-5, -12, 34, -0.18, 0, 6); strand(-7, -8, 30, -0.3, 1.4, 5);
  if (!lost('leftLeg')) leg(legB, C.legBack, C.sockBack);
  if (!lost('rightLeg')) leg(legF, C.leg, C.sock);

  // 몸통: 흰 블라우스 위에 분홍 재킷
  ctx.save();
  ctx.translate(hip.x, hip.y); ctx.rotate(p.lean);
  shape(C.jacket, () => { ctx.moveTo(-7, 2); ctx.lineTo(-8, -24); ctx.quadraticCurveTo(-7, -31, 0, -31); ctx.quadraticCurveTo(7, -30, 8, -23); ctx.lineTo(7, 2); ctx.closePath(); });
  shape(C.blouse, () => { ctx.moveTo(1, -31); ctx.lineTo(7.5, -28); ctx.lineTo(6, -9); ctx.lineTo(1, -8); });
  shape(C.ribbon, () => { ctx.moveTo(4, -26); ctx.lineTo(8, -29); ctx.lineTo(8, -23); ctx.closePath(); ctx.moveTo(4, -26); ctx.lineTo(0, -29); ctx.lineTo(0, -23); ctx.closePath(); }); // 가슴 리본
  if (!tint) limb({ x: -6, y: -3 }, { x: 6, y: -3 }, 2.2, C.skirtEdge);
  ctx.restore();

  // 치마: 허리에서 퍼지고 걸을 때 다리 쪽으로 흔들린다
  const sway = clamp((p.hipF + p.hipB) * 0.18, -0.35, 0.35), wave = Math.sin(flow.time * 9) * 1.2 * wind;
  const waistL = { x: hip.x - 7 + Math.sin(p.lean) * 3, y: hip.y - 4 }, waistR = { x: hip.x + 7 + Math.sin(p.lean) * 3, y: hip.y - 4 };
  const hemY = hip.y + 14, hemL = { x: hip.x - 13 + sway * 10 + wave, y: hemY }, hemR = { x: hip.x + 13 + sway * 10 - wave, y: hemY - 1 };
  shape(C.skirt, () => { ctx.moveTo(waistL.x, waistL.y); ctx.lineTo(hemL.x, hemL.y); ctx.lineTo(hemR.x, hemR.y); ctx.lineTo(waistR.x, waistR.y); ctx.closePath(); });
  if (!tint) {
    limb(hemL, hemR, 2, C.skirtEdge); // 단 장식
    for (const t of [0.3, 0.55, 0.8]) limb({ x: lerp(waistL.x, waistR.x, t), y: waistL.y + 1 }, { x: lerp(hemL.x, hemR.x, t), y: hemY - 2 }, 1, C.skirtBack); // 주름
  }

  // 머리
  const tilt = p.lean * 0.4 + p.head;
  ctx.save();
  ctx.translate(neck.x, neck.y); ctx.rotate(tilt);
  limb({ x: 0, y: 1 }, { x: 1, y: -6 }, 5, C.skin);
  shape(C.skin, () => ctx.ellipse(2.5, -14, 8.6, 9.6, 0, 0, 7));
  if (!tint) {
    shape(C.blush, () => ctx.ellipse(7, -10.5, 2.2, 1.4, 0, 0, 7)); // 볼
    shape(C.eye, () => ctx.ellipse(7.6, -14, 1.6, 2.6, 0, 0, 7));   // 큰 눈
    shape('#fff', () => ctx.arc(8, -15, 0.7, 0, 7));                // 눈의 빛
    limb({ x: 5.8, y: -17.6 }, { x: 9.6, y: -17.2 }, 1.2, C.hair);  // 속눈썹
  }
  shape(C.hair, () => { // 앞머리와 윗머리
    ctx.moveTo(-8, -5); ctx.quadraticCurveTo(-14, -17, -7, -25); ctx.quadraticCurveTo(3, -31, 11, -23);
    ctx.quadraticCurveTo(13, -19, 11, -16); ctx.lineTo(8, -20); ctx.lineTo(5, -15.5); ctx.lineTo(2, -21); ctx.lineTo(-1, -14); ctx.lineTo(-4, -3); });
  if (!tint) { ctx.strokeStyle = C.hairLight; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-6, -23); ctx.quadraticCurveTo(1, -28, 9, -22); ctx.stroke(); }
  shape(C.ribbon, () => { ctx.moveTo(-5, -23); ctx.lineTo(-12, -28); ctx.lineTo(-11, -20); ctx.closePath(); ctx.moveTo(-5, -23); ctx.lineTo(-10, -17); ctx.lineTo(-13, -22); ctx.closePath(); }); // 머리 리본
  ctx.restore();

  if (weapon) drawHeldSword(limb, armF.hand, p, weapon, scale);
  if (!lost('rightArm')) arm(armF, C.jacket);
  ctx.restore();
}
