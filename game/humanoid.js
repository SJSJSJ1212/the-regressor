// 사람 캐릭터가 함께 쓰는 그림과 동작 데이터. 캐릭터마다 다른 점은 look(색, 크기, 굵기)으로 바꾼다.
// 일러스트 이미지로 바꿀 때는 캐릭터의 look.draw에 새 그리기 함수를 넣으면 된다.
// 각도(라디안): 0 = 아래, + = 앞쪽. F = 화면에 가까운 팔다리, B = 먼 쪽.
const STAND = {
  lean: 0.03, head: 0, bob: 0,
  hipF: -0.1, kneeF: 0.05, hipB: 0.16, kneeB: 0.1,
  armF: -0.25, elbowF: 0.3, armB: 0.12, elbowB: 0.25, sword: -0.75,
  blade: 1 // 보이는 칼날 길이 비율. 음수면 반대쪽 (돌려벨 때 사용)
};
const pose = changes => ({ ...STAND, ...changes });

// 달리기: 한쪽 다리의 6개 자세를 만들고 반대쪽 다리는 반 바퀴 늦춘다
const RUN_LEG = [[0.65, 0.15], [0.1, 0.3], [-0.5, 0.2], [-0.65, 1.1], [0.15, 1.8], [0.8, 1.0]];
const RUN_KEYS = RUN_LEG.map(([hipF, kneeF], i) => {
  const [hipB, kneeB] = RUN_LEG[(i + 3) % 6];
  return pose({
    lean: 0.24, head: -0.12, bob: i % 3 === 2 ? 5 : 0,
    hipF, kneeF, hipB, kneeB,
    armF: -0.45 - hipF * 0.35, elbowF: 0.35,   // 검을 든 팔은 작게 흔든다
    armB: -hipB * 0.95, elbowB: 1.35, sword: -1.35 - hipF * 0.1
  });
});

// 걷기: 다리를 다쳤거나 막 움직이기 시작했을 때
const WALK_LEG = [[0.42, 0.1], [0.12, 0.08], [-0.25, 0.1], [-0.42, 0.45], [-0.02, 0.95], [0.36, 0.5]];
const WALK_KEYS = WALK_LEG.map(([hipF, kneeF], i) => {
  const [hipB, kneeB] = WALK_LEG[(i + 3) % 6];
  return pose({ lean: 0.09, head: -0.03, bob: i % 3 === 1 ? 1.5 : 0, hipF, kneeF, hipB, kneeB,
    armF: -0.3 - hipF * 0.2, elbowF: 0.3, armB: -hipB * 0.7, elbowB: 0.45, sword: -0.95 - hipF * 0.08 });
});

const HUMANOID_CLIPS = {
  idle: { duration: 2.6, loop: true, keys: [
    pose({}), pose({ lean: 0.05, head: 0.04, armF: -0.2, armB: 0.16, sword: -0.7 })] },
  walk: { duration: 0.8, loop: true, gait: true, keys: WALK_KEYS },
  run: { duration: 0.48, loop: true, gait: true, keys: RUN_KEYS },
  guardWalk: { duration: 0.8, loop: true, gait: true, keys: WALK_KEYS.map(k => ({ ...k, lean: 0.18, head: 0.12, hipF: k.hipF * 0.6 + 0.2, kneeF: k.kneeF * 0.6 + 0.45, hipB: k.hipB * 0.6 - 0.05, kneeB: k.kneeB * 0.6 + 0.45, armF: 1.1, elbowF: 0.9, armB: 1.0, elbowB: 1.1, sword: 2.6 })) },
  jump: { duration: 0.2, loop: false, keys: [
    pose({ lean: 0.12, hipF: -0.2, kneeF: 0.3, hipB: 0.5, kneeB: 0.8 }),
    pose({ lean: 0.1, head: -0.15, hipF: -0.35, kneeF: 0.5, hipB: 0.95, kneeB: 1.45,
      armF: -0.7, elbowF: 0.4, armB: 1.5, elbowB: 0.6, sword: -1.2 })] },
  fall: { duration: 0.3, loop: false, keys: [
    pose({ hipF: 0, kneeF: 0.6, hipB: 0.6, kneeB: 0.9 }),
    pose({ lean: 0.06, head: 0.16, hipF: -0.15, kneeF: 0.35, hipB: 0.45, kneeB: 0.6,
      armF: -1.1, elbowF: 0.3, armB: 1.7, elbowB: 0.3, sword: -2.0 })] },
  land: { duration: 0.16, loop: false, keys: [
    pose({ lean: 0.35, head: 0.1, hipF: 0.35, kneeF: 1.2, hipB: 0.95, kneeB: 1.4, armB: 0.6, sword: -1.2 }),
    pose({})] },
  landHeavy: { duration: 0.34, loop: false, keys: [ // 큰 착지: 깊게 웅크렸다가 일어난다
    pose({ lean: 0.65, head: 0.25, hipF: 0.75, kneeF: 1.9, hipB: 1.25, kneeB: 2.0, armF: -0.5, armB: 0.9, elbowB: 0.2, sword: -1.4 }),
    pose({ lean: 0.55, head: 0.2, hipF: 0.65, kneeF: 1.7, hipB: 1.15, kneeB: 1.8, armF: -0.4, armB: 0.7, sword: -1.3 }), pose({ lean: 0.12 })] },
  parry: { duration: 1, loop: false, keys: [ // 검을 세워 받아낸다
    pose({ lean: 0.1, hipF: -0.45, kneeF: 0.15, hipB: 0.6, kneeB: 0.7, armF: 1.35, elbowF: 0.5, armB: 1.2, elbowB: 0.6, sword: 2.9 })] },
  guard: { duration: 1, loop: false, keys: [ // 검을 비스듬히 세우고 몸을 낮춰 버틴다
    pose({ lean: 0.18, head: 0.12, hipF: 0.45, kneeF: 0.7, hipB: -0.35, kneeB: 0.6, armF: 1.1, elbowF: 0.9, armB: 1.0, elbowB: 1.1, sword: 2.6 })] },
  hang: { duration: 1, loop: false, keys: [ // 벽 끝을 두 손으로 잡고 매달린다
    pose({ lean: 0.05, head: -0.25, hipF: 0.35, kneeF: 0.9, hipB: 0.05, kneeB: 0.5, armF: 2.75, elbowF: 0.15, armB: 2.95, elbowB: 0.1, sword: -0.5 })] },
  climb: { duration: 1, loop: false, keys: [ // 팔로 밀며 무릎을 끌어올린다
    pose({ lean: 0.7, head: -0.35, hipF: 1.45, kneeF: 1.8, hipB: 0.1, kneeB: 0.7, armF: 0.9, elbowF: 0.6, armB: 0.7, elbowB: 0.7, sword: -1.2 })] },
  parryMiss: { duration: 1, loop: false, keys: [
    pose({ lean: 0.4, head: 0.1, hipF: -0.4, kneeF: 0.3, hipB: 0.7, kneeB: 0.9, armF: 0.9, elbowF: 0.1, armB: -0.5, sword: 0.9 })] },
  recoil: { duration: 1, loop: false, keys: [
    pose({ lean: -0.4, head: -0.2, hipF: 0.45, kneeF: 0.2, hipB: 0.05, kneeB: 0.8, armF: 2.3, elbowF: 0.3, armB: 1.6, elbowB: 0.3, sword: 3.6 })] },
  hurt: { duration: 1, loop: false, keys: [ // 맞고도 버틴다
    pose({ lean: 0.55, head: 0.35, hipF: 0.35, kneeF: 0.9, hipB: 0.9, kneeB: 1.3, armF: -0.3, elbowF: 0.5, armB: 0.9, elbowB: 1.7, sword: -1.3 })] },
  press: { duration: 1, loop: false, keys: [ // 무기를 밟고 누른다
    pose({ lean: 0.45, hipF: 0.9, kneeF: 1.9, hipB: 1.1, kneeB: 2.0, armF: -0.6, armB: 1.3, elbowB: 0.2, sword: -1.5 })] },
  vault: { duration: 1, loop: false, keys: [ // 몸을 말고 먼 쪽 손을 뻗어 상대를 짚는다
    pose({ lean: 0.2, head: 0.2, hipF: 1.1, kneeF: 1.6, hipB: 1.3, kneeB: 1.7, armF: -0.3, elbowF: 0.4, armB: 2.9, elbowB: 0, sword: -0.9 })] },
  skid: { duration: 1, loop: false, keys: [
    pose({ lean: -0.22, head: 0.12, hipF: 0.55, kneeF: 0.15, hipB: 0.15, kneeB: 0.75, armF: -0.6, armB: 0.9, elbowB: 0.5, sword: -1.1 })] },
  dash: { duration: 1, loop: false, keys: [
    pose({ lean: 0.75, head: -0.5, hipF: 0.75, kneeF: 0.95, hipB: -0.75, kneeB: 0.3, armF: -1.2, elbowF: 0.1, armB: -0.9, elbowB: 0.2, sword: -1.75 })] },
  // 위빙: 발은 거의 그대로 두고 윗몸만 비튼다
  weaveFront: { duration: 1, loop: false, keys: [ // 어깨를 말아 넣으며 앞으로 숙인다
    pose({ lean: 0.95, head: 0.35, hipF: -0.35, kneeF: 0.5, hipB: 0.75, kneeB: 1.2, armF: -0.7, elbowF: 0.4, armB: -0.4, elbowB: 1.2, sword: -1.5 })] },
  weaveBack: { duration: 1, loop: false, keys: [ // 윗몸을 뒤로 젖혀 코앞으로 흘려보낸다
    pose({ lean: -0.95, head: -0.25, hipF: 0.75, kneeF: 0.85, hipB: -0.15, kneeB: 0.75, armF: -1.0, elbowF: 0.4, armB: 0.7, elbowB: 0.7, sword: -1.4 })] },
  weaveSide: { duration: 1, loop: false, keys: [ // 어깨를 빼며 옆으로 비튼다
    pose({ lean: -0.45, head: 0.45, hipF: 0.35, kneeF: 0.6, hipB: 0.3, kneeB: 0.95, armF: -1.2, elbowF: 0.6, armB: 1.3, elbowB: 1.5, sword: -1.7 })] },
  // 연타 동작. 검의 각도는 movesets.js의 궤적을 그대로 따르므로 여기서는 몸만 정한다
  cut1Ready: { duration: 1, loop: false, keys: [
    pose({ lean: -0.08, hipF: -0.25, hipB: 0.35, armF: 2.4, elbowF: 0.4, armB: 0.7, elbowB: 0.8 })] },
  cut1Strike: { duration: 1, loop: false, keys: [
    pose({ lean: 0.3, hipF: -0.55, hipB: 0.7, kneeB: 0.7, armF: 0.95, elbowF: 0.1, armB: -0.7, elbowB: 0.6 })] },
  cut2Ready: { duration: 1, loop: false, keys: [
    pose({ lean: 0.38, hipF: -0.4, kneeF: 0.3, hipB: 0.75, kneeB: 0.95, armF: 0.2, elbowF: 0.2, armB: -0.4, elbowB: 0.6 })] },
  cut2Strike: { duration: 1, loop: false, keys: [
    pose({ lean: -0.06, head: 0.1, hipF: -0.4, hipB: 0.5, kneeB: 0.3, armF: 2.1, elbowF: 0.2, armB: -0.8, elbowB: 0.4 })] },
  cut3Ready: { duration: 1, loop: false, keys: [
    pose({ lean: 0.12, hipF: 0.1, kneeF: 0.35, hipB: 0.45, kneeB: 0.7, armF: -1.2, elbowF: 0.1, armB: 1.1, elbowB: 0.7 })] },
  cut3Strike: { duration: 1, loop: false, keys: [
    pose({ lean: 0.26, hipF: -0.65, hipB: 0.75, kneeB: 0.6, armF: 1.45, elbowF: 0.05, armB: -1.3, elbowB: 0.2 })] },
  cut4Ready: { duration: 1, loop: false, keys: [
    pose({ lean: -0.26, head: 0.1, hipF: -0.3, kneeF: 0.4, hipB: 0.8, kneeB: 1.3, armF: 2.9, elbowF: 0.4, armB: 2.7, elbowB: 0.4 })] },
  cut4Strike: { duration: 1, loop: false, keys: [
    pose({ lean: 0.58, head: -0.25, hipF: -0.85, kneeF: 0.1, hipB: 1.05, kneeB: 1.05, armF: 0.9, elbowF: 0.1, armB: 0.8, elbowB: 0.2 })] },
  die: { duration: 0.45, loop: false, keys: [
    pose({ lean: -0.35, head: -0.3, hipF: 0.3, kneeF: 0.3, hipB: 0.5, kneeB: 0.6, armF: 0.9, armB: 1.2, sword: 0.6 }),
    pose({ lean: -0.9, head: -0.2, hipF: 1.0, kneeF: 0.7, hipB: 1.1, kneeB: 0.9, armF: -0.6, armB: 0.4, sword: -1.2 }),
    pose({ lean: -1.42, head: -0.1, hipF: 1.42, kneeF: 0.1, hipB: 1.35, kneeB: 0.25, armF: -1.3, elbowF: 0, armB: -1.0, sword: -1.5 })] }
};

// 자세(pose) → 관절 위치. 모든 사람 모델이 같은 뼈대를 쓰므로 그림만 바꿔도 동작과 거리감은 그대로다
//   (0, 0)은 두 발 사이의 바닥. 낮은 쪽 발이 바닥에 닿도록 골반 높이를 정한다
const BONES = { leg: 23, arm: 17, forearm: 15, spine: 31 };
const boneEnd = (from, angle, length) => ({ x: from.x + Math.sin(angle) * length, y: from.y + Math.cos(angle) * length });
function humanoidJoints(p) {
  const { leg, arm, forearm, spine } = BONES;
  const reach = (hip, knee) => Math.cos(hip) * leg + Math.cos(hip - knee) * leg;
  const hip = { x: 0, y: -Math.max(reach(p.hipF, p.kneeF), reach(p.hipB, p.kneeB)) - 4 - p.bob };
  const neck = { x: hip.x + Math.sin(p.lean) * spine, y: hip.y - Math.cos(p.lean) * spine };
  const shoulder = { x: lerp(hip.x, neck.x, 0.88), y: lerp(hip.y, neck.y, 0.88) };
  const legOf = (angle, bend) => { const knee = boneEnd(hip, angle, leg); return { knee, ankle: boneEnd(knee, angle - bend, leg), flat: (angle - bend) * 0.6 }; }; // 신발은 발목을 조금만 따라 기운다
  const armOf = (angle, bend) => { const elbow = boneEnd(shoulder, angle, arm); return { elbow, hand: boneEnd(elbow, angle + bend, forearm) }; };
  return { hip, neck, shoulder, legF: legOf(p.hipF, p.kneeF), legB: legOf(p.hipB, p.kneeB), armF: armOf(p.armF ?? 0, p.elbowF ?? 0), armB: armOf(p.armB ?? 0, p.elbowB ?? 0) };
}
// 손(hand)이 정해진 자리에 오도록 앞팔의 각도를 바꾼 자세. 공격할 때 그려진 검과 판정, 궤적이 어긋나지 않는다
//   amount: 얼마나 따라갈지 0~1. scale: 그림의 크기(look.scale)
function humanoidReach(p, hand, amount, scale = 1) {
  const { arm, forearm } = BONES, { shoulder } = humanoidJoints(p), dx = hand.x / scale - shoulder.x, dy = hand.y / scale - shoulder.y;
  const d = clamp(Math.hypot(dx, dy), 4, arm + forearm - 0.5), bend = Math.acos(clamp((d * d - arm * arm - forearm * forearm) / (2 * arm * forearm), -1, 1));
  let armF = Math.atan2(dx, dy) - Math.atan2(forearm * Math.sin(bend), arm + forearm * Math.cos(bend));
  armF += Math.round((p.armF - armF) / (2 * Math.PI)) * 2 * Math.PI; // 가까운 쪽으로 돈다
  return { ...p, armF: lerp(p.armF, armF, amount), elbowF: lerp(p.elbowF, bend, amount) };
}
// 손에 든 검. limb(a, b, 굵기, 색)으로 그린다
function drawHeldSword(limb, hand, p, weapon, scale) {
  const { grip, blade, edge, wide } = weapon.look, length = (weapon.length - 2) / scale * p.blade, side = p.blade < 0 ? -1 : 1;
  limb(boneEnd(hand, p.sword, -9 * side), hand, wide, '#4a2f35');
  const guard = boneEnd(hand, p.sword, 5 * side);
  limb(guard, boneEnd(hand, p.sword, length), wide + 0.5, edge ?? blade);
  limb(guard, boneEnd(hand, p.sword, length + side), wide * 0.5, blade);
  limb(boneEnd(guard, p.sword + Math.PI / 2, wide + 2), boneEnd(guard, p.sword - Math.PI / 2, wide + 2), 3.5, grip);
}

const HUMANOID_COLORS = {
  jacket: '#263a61', sleeveF: '#2f4775', sleeveB: '#1d2b48', collar: '#3a5285', shirt: '#f1f3f5', tie: '#b3343f', button: '#d9b45b',
  legF: '#4b5268', legB: '#3d4356', shoeF: '#292d3a', shoeB: '#20232e', skin: '#f5cfae', hand: '#f0c6a4', neck: '#deb08d', hair: '#2b2430'
};
// (x, y)는 두 발 사이의 바닥. look: { colors, scale 크기, bulk 몸의 굵기 }
// weapon: 손에 든 무기(맨손이면 null), spin: 공중제비 각도, tint: 전부 한 색으로 (잔상)
function drawHumanoid(ctx, x, y, facing, p, { look = {}, weapon = null, spin = 0, tint = null, missing = {} } = {}) {
  const C = { ...HUMANOID_COLORS, ...look.colors }, scale = look.scale ?? 1, bulk = look.bulk ?? 1;
  const joints = humanoidJoints(p), { hip, neck } = joints;
  const limb = (a, b, width, color) => {
    ctx.strokeStyle = tint || color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const shape = (color, draw) => { ctx.fillStyle = tint || color; ctx.beginPath(); draw(); ctx.fill(); };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.abs(facing) < 0.2 ? (facing < 0 ? -0.2 : 0.2) : facing, 1); // 돌아서는 중간에도 사라지지 않게
  ctx.scale(scale, scale);
  if (spin) { ctx.translate(0, -48); ctx.rotate(spin); ctx.translate(0, 48); }
  ctx.lineCap = ctx.lineJoin = 'round';

  const leg = ({ knee, ankle, flat }, cloth, shoe) => {
    limb(hip, knee, 11 * bulk, cloth); limb(knee, ankle, 9 * bulk, cloth);
    limb({ x: ankle.x - 1, y: ankle.y + 1 }, { x: ankle.x + Math.cos(flat) * 8, y: ankle.y + 1 - Math.sin(flat) * 8 }, 6, shoe);
  };
  const arm = ({ elbow, hand }, cloth) => {
    limb(joints.shoulder, elbow, 9 * bulk, cloth); limb(elbow, hand, 8 * bulk, cloth);
    limb({ x: lerp(elbow.x, hand.x, 0.8), y: lerp(elbow.y, hand.y, 0.8) }, hand, 6 * bulk, C.shirt); // 셔츠 소매
    shape(C.hand, () => ctx.arc(hand.x, hand.y, 4, 0, 7));
  };

  if (!missing.leftArm && !missing.rightArm) arm(joints.armB, C.sleeveB);
  if (!missing.leftLeg) leg(joints.legB, C.legB, C.shoeB);

  // 몸통: 셔츠와 넥타이가 보이는 남색 재킷
  ctx.save();
  ctx.translate(hip.x, hip.y); ctx.rotate(p.lean); ctx.scale(bulk, 1);
  shape(C.jacket, () => { ctx.moveTo(-9, 4); ctx.lineTo(-10, -27); ctx.quadraticCurveTo(-8, -33, 0, -33);
    ctx.quadraticCurveTo(9, -32, 10, -25); ctx.lineTo(9, 5); ctx.quadraticCurveTo(0, 7, -9, 4); });
  shape(C.shirt, () => { ctx.moveTo(1, -33); ctx.lineTo(9, -30); ctx.lineTo(7, -15); });
  shape(C.tie, () => { ctx.moveTo(5, -31); ctx.lineTo(8, -29); ctx.lineTo(8, -16); ctx.lineTo(6, -18); });
  limb({ x: 1, y: -32 }, { x: 7, y: -14 }, 2, C.collar); // 깃
  shape(C.button, () => ctx.arc(6.5, -8, 1.3, 0, 7));     // 단추
  ctx.restore();

  if (!missing.rightLeg) leg(joints.legF, C.legF, C.shoeF);

  // 머리
  ctx.save();
  ctx.translate(neck.x, neck.y); ctx.rotate(p.lean * 0.4 + p.head);
  limb({ x: 0, y: 1 }, { x: 1, y: -6 }, 6, C.neck);
  shape(C.skin, () => ctx.ellipse(2, -14, 10, 11, 0, 0, 7));
  shape(C.hair, () => { // 머리카락
    ctx.moveTo(-9, -6); ctx.quadraticCurveTo(-14, -18, -6, -25); ctx.quadraticCurveTo(4, -31, 11, -23);
    ctx.quadraticCurveTo(14, -19, 12, -15); ctx.lineTo(8, -20); ctx.lineTo(6, -14); ctx.lineTo(2, -20);
    ctx.lineTo(0, -13); ctx.lineTo(-2, -9); ctx.lineTo(-5, -4); });
  limb({ x: 8, y: -14 }, { x: 8, y: -11 }, 2.2, C.hair); // 눈
  ctx.restore();

  if (weapon) drawHeldSword(limb, joints.armF.hand, p, weapon, scale); // 검을 팔 뒤에 그린다
  if (!missing.leftArm || !missing.rightArm) arm(joints.armF, C.sleeveF);
  ctx.restore();
}
