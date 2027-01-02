// 주인공의 동작표. 한 줄이 그림 한 장이다. 숫자만 바꾸면 자세가 바뀌고 얼굴, 옷, 검은 그대로다.
// 좌표는 두 발 사이의 바닥이 (0, 0), 오른쪽과 아래가 +. 각도는 도(°)이고 팔은 0 = 아래, + = 앞. 검은 0 = 앞, + = 아래
//   hip 골반   lean 기울기(점), trot 크게 기울일 때의 각도   near 검을 든 팔 [위팔, 아래팔], far 먼 팔   hand 검을 쥔 손의 위치(near 대신)
//   nf, ff 가까운 발과 먼 발 [x, 바닥에서의 높이(0이면 딛는다), 발끝 각도]   sword 검의 각도, z 'back'이면 몸 뒤
//   flap 코트 자락이 날리는 정도   ho 머리 위치, hq 머리를 90도씩 돌린 횟수   drop 떨어진 검 [x, y, 각도]   settle 가장 낮은 점을 바닥에 맞춘다
//   fps 초당 장수. gait 걸음걸이: 이동 속도에 맞춰 돈다   air 공중 동작
const BALL = { hip: [-10, -40], trot: 58, near: [0, 55], far: [-10, 50], armback: 1, nf: [-1, 15, 0], ff: [5, 16, 0], ho: [-10, 3] }; // 몸을 만 자세. 구르기와 공중제비는 이 그림을 90도씩 돌린다
// 방어 자세 넷. 검은 오른손에만 쥐고 왼팔은 뒤나 아래로 빼서 균형을 잡는다. 막을 때마다 차례로 바뀐다
const HERO_GUARDS = [
  { hip: [0, -39], lean: 5, hand: [22, -50], sword: -78, far: [-32, 8], nf: [-16, 0, 0], ff: [14, 0, 0], flap: 1 },                       // 정면: 검을 몸 앞에 곧게 세운다
  { hip: [-2, -37], lean: 2, hand: [25, -74], sword: -24, far: [-24, 10], nf: [-18, 0, 0], ff: [13, 0, 0], flap: 1 },         // 위쪽: 검을 머리 위로 들어 내려오는 공격을 받는다
  { hip: [2, -38], lean: 8, hand: [20, -42], sword: -52, far: [-46, -14], nf: [-17, 0, 8], ff: [18, 0, 0], flap: 2 },                     // 사선: 낮게 쥐고 칼끝을 비스듬히 올린다
  { hip: [-1, -38], trot: -9, twist: true, hand: [21, -65], sword: 58, far: [48, 24], nf: [-15, 0, 0], ff: [16, 0, -6], flapR: 3 }        // 비틀기: 왼쪽 어깨를 빼고 손을 높여 칼끝을 아래로 늘어뜨린다
];
const HERO_MOTIONS = {
  walk: { gait: true, frames: [
    { hip: [1, -45], lean: 1, near: [-2, 8], far: [-18, -6], sword: 34, flap: 1, nf: [-13, 0, 28], ff: [13, 0, -12] },
    { hip: [1, -44], lean: 1, near: [-5.51, 3.9], far: [-11.56, -0.73], sword: 34, flap: 1, nf: [-8.58, 4.95, 18], ff: [6.5, 0, 0] },
    { hip: [1, -45], lean: 1, near: [-14, -6], far: [4, 12], sword: 34, flap: 0, nf: [0, 6.3, 8], ff: [0, 0, 0] },
    { hip: [1, -45], lean: 1, near: [-22.49, -15.9], far: [19.56, 24.73], sword: 34, flap: 1, nf: [8.58, 3.96, -2], ff: [-6.5, 0, 0] },
    { hip: [1, -45], lean: 1, near: [-26, -20], far: [26, 30], sword: 34, flap: 1, nf: [13, 0, -12], ff: [-13, 0, 28] },
    { hip: [1, -44], lean: 1, near: [-22.49, -15.9], far: [19.56, 24.73], sword: 34, flap: 1, nf: [6.5, 0, 0], ff: [-8.58, 4.95, 18] },
    { hip: [1, -45], lean: 1, near: [-14, -6], far: [4, 12], sword: 34, flap: 0, nf: [0, 0, 0], ff: [0, 6.3, 8] },
    { hip: [1, -45], lean: 1, near: [-5.51, 3.9], far: [-11.56, -0.73], sword: 34, flap: 1, nf: [-6.5, 0, 0], ff: [8.58, 3.96, -2] }
  ] },
  run: { gait: true, frames: [
    { hip: [-3, -45], lean: 8, near: [-48, -32], far: [-47, 23], sword: 158, flap: 3, z: 'back', nf: [-20, 20, 70], ff: [17, 0, -14] },
    { hip: [-3, -43], lean: 8, near: [-45.07, -28.49], far: [-34.7, 32.37], sword: 158, flap: 2, z: 'back', nf: [-2, 20, 45], ff: [4, 0, 0] },
    { hip: [-3, -46], lean: 8, near: [-38, -20], far: [-5, 55], sword: 158, flap: 3, z: 'back', nf: [16, 13, 10], ff: [-12, 0, 18] },
    { hip: [-3, -49], lean: 8, near: [-30.93, -11.51], far: [24.7, 77.63], sword: 158, flap: 4, z: 'back', nf: [25, 5, -14], ff: [-24, 10, 50] },
    { hip: [-3, -45], lean: 8, near: [-28, -8], far: [37, 87], sword: 158, flap: 3, z: 'back', nf: [17, 0, -14], ff: [-20, 20, 70] },
    { hip: [-3, -43], lean: 8, near: [-30.93, -11.51], far: [24.7, 77.63], sword: 158, flap: 2, z: 'back', nf: [4, 0, 0], ff: [-2, 20, 45] },
    { hip: [-3, -46], lean: 8, near: [-38, -20], far: [-5, 55], sword: 158, flap: 3, z: 'back', nf: [-12, 0, 18], ff: [16, 13, 10] },
    { hip: [-3, -49], lean: 8, near: [-45.07, -28.49], far: [-34.7, 32.37], sword: 158, flap: 4, z: 'back', nf: [-24, 10, 50], ff: [25, 5, -14] }
  ] },
  hurt: { fps: 12, frames: [
    { hip: [-2, -46], lean: -6, near: [-35, 10], far: [40, 80], sword: 45, nf: [-12, 0, 0], ff: [8, 0, 0], ho: [-2, 0] },
    { hip: [-7, -43], lean: -14, near: [-60, -5], far: [60, 110], sword: 52, nf: [-20, 0, 0], ff: [10, 4, -20], ho: [-3, 1] },
    { hip: [-5, -42], lean: -7, near: [-35, 5], far: [35, 70], sword: 42, nf: [-18, 0, 0], ff: [8, 0, 0], ho: [-1, 1] },
    { hip: [0, -45], lean: -1, near: [-18, -2], far: [8, 20], sword: 34, nf: [-11, 0, 0], ff: [7, 0, 0] }
  ] },
  die: { fps: 10, frames: [
    { hip: [-3, -45], lean: -9, near: [-45, 0], far: [50, 95], sword: 42, nf: [-14, 0, 0], ff: [8, 0, 0], ho: [-2, 1] },
    { hip: [-3, -40], lean: -2, near: [-10, 10], far: [10, 25], sword: 38, nf: [-16, 0, 0], ff: [9, 0, 0], ho: [1, 1] },
    { hip: [-5, -31], lean: 5, near: [0, 15], far: [10, 20], drop: [44, -20, 20], nf: [-16, 0, 0], ff: [8, 0, 0], ho: [2, 2] },
    { hip: [-8, -19], lean: -5, near: [-25, -5], far: [20, 40], drop: [62, -7, -8], nf: [10, 0, 0], ff: [19, 0, 0], ho: [0, 2] },
    { hip: [-3, -13], trot: -40, near: [-60, -40], far: [40, 85], drop: [64, 0, 0], nf: [22, 0, -8], ff: [30, 0, -8], ho: [-1, 2], settle: 1 },
    { hip: [5, -14], trot: -90, hq: 3, near: [120, 150], far: [150, 165], drop: [64, 0, 0], nf: [30, 9, -50], ff: [37, 12, -50], settle: 1 },
    { hip: [5, -14], trot: -90, hq: 3, near: [95, 100], far: [110, 95], drop: [64, 0, 0], nf: [36, 1, -65], ff: [41, 3, -65], settle: 1 },
    { hip: [5, -14], trot: -90, hq: 3, near: [84, 90], far: [95, 90], drop: [64, 0, 0], nf: [39, -3, -80], ff: [43, -1, -80], settle: 1 }
  ] },
  // ---- 시트에 없던 게임 동작 ----
  jump: { fps: 12, air: true, frames: [
    { hip: [0, -46], lean: 4, near: [-30, -10], far: [40, 75], sword: 158, z: 'back', flap: 1, nf: [-9, 1, 22], ff: [8, 7, 4] },
    { hip: [0, -47], lean: 5, near: [-45, -20], far: [70, 110], sword: 156, z: 'back', flap: 2, nf: [-13, 3, 48], ff: [12, 17, 6] }
  ] },
  fall: { fps: 9, air: true, frames: [
    { hip: [0, -46], lean: 2, near: [-60, -35], far: [80, 110], sword: 172, z: 'back', flap: 3, nf: [-9, 4, 28], ff: [11, 10, 6] },
    { hip: [0, -47], lean: 1, near: [-78, -58], far: [92, 122], sword: 192, z: 'back', flap: 4, nf: [-6, 1, 18], ff: [9, 5, 2] }
  ] },
  land: { fps: 14, frames: [
    { hip: [0, -36], lean: 8, near: [-42, -12], far: [35, 55], sword: 162, z: 'back', flap: 1, nf: [-14, 0, 0], ff: [12, 0, 0] },
    { hip: [1, -43], lean: 3, near: [-28, -8], far: [12, 25], sword: 160, z: 'back', nf: [-11, 0, 0], ff: [9, 0, 0] }
  ] },
  landHeavy: { fps: 8, frames: [
    { hip: [-3, -28], lean: 15, near: [-55, -25], far: [25, 15], sword: 168, z: 'back', flap: 2, nf: [-20, 0, 24], ff: [13, 0, 0] },
    { hip: [-2, -31], lean: 13, near: [-48, -20], far: [25, 20], sword: 166, z: 'back', flap: 1, nf: [-18, 0, 16], ff: [12, 0, 0] },
    { hip: [0, -41], lean: 5, near: [-32, -10], far: [15, 28], sword: 162, z: 'back', nf: [-12, 0, 0], ff: [10, 0, 0] }
  ] },
  skid: { fps: 12, frames: [{ hip: [-7, -41], lean: -8, near: [-42, -12], far: [55, 80], sword: 160, z: 'back', flap: 0, nf: [-13, 0, 0], ff: [17, 0, -12] }] },
  dash: { fps: 14, frames: [
    { hip: [-3, -38], lean: 16, near: [-66, -52], far: [-45, -25], sword: 172, z: 'back', flap: 3, nf: [-25, 0, 40], ff: [16, 3, -8] },
    { hip: [-4, -35], lean: 19, near: [-78, -68], far: [-62, -48], sword: 176, z: 'back', flap: 4, nf: [-30, 4, 55], ff: [20, 1, -6] }
  ] },
  parry: { fps: 1, frames: [{ ...HERO_GUARDS[0], hip: [2, -41], flap: 3 }] },
  parryMiss: { fps: 1, frames: [{ hip: [6, -40], lean: 12, near: [42, 50], far: [-30, -15], sword: 36, z: 'front', nf: [-18, 0, 10], ff: [23, 0, 0], flap: 1 }] },
  guard: { fps: 1, frames: [HERO_GUARDS[0]] },
  recoil: { fps: 1, frames: [{ hip: [-6, -42], lean: -12, near: [-130, -160], far: [70, 115], sword: -118, z: 'back', armback: 1, nf: [-19, 0, 0], ff: [9, 4, -18], ho: [-2, 1] }] },
  press: { fps: 1, frames: [{ hip: [0, -28], lean: 9, near: [-45, -35], far: [60, 40], sword: 172, z: 'back', flap: 2, nf: [-8, 0, 0], ff: [9, 0, 0] }] },
  hang: { fps: 1, air: true, frames: [{ hip: [-3, -48], lean: 3, near: [-34, -14], far: [112, 138], sword: 150, z: 'back', nf: [-8, 2, 34], ff: [4, 9, 22] }] },
  climb: { fps: 1, air: true, frames: [{ hip: [0, -38], lean: 14, near: [-20, 20], far: [25, 40], sword: 165, z: 'back', flap: 1, nf: [-15, 2, 45], ff: [13, 17, 2] }] },
  // 위빙 셋. 발은 반걸음만 옮기고, 골반은 반대로 빠지며 윗몸이 돌아간다(trot). 검은 오른손에만 쥐고 왼손은 비워 둔다. 이어 누르면 1 → 2 → 3 → 1
  //   trail 네온 잔상이 늘어지는 쪽 [x, y]. 몸이 움직인 반대 방향이다. tones 잔상의 색 순서 (hero-slash.js의 HeroTrail)
  weave1: { fps: 20, trail: [1, 0], tones: [0, 1, 2], frames: [ // 왼쪽으로 허리를 틀며 어깨를 뺀다
    { hip: [1, -43], trot: -10, twist: true, near: [-34, -20], far: [30, 60], sword: 20, flapR: 7, nf: [-14, 4, 10], ff: [11, 0, 0], ho: [-1, 0] },
    { hip: [3, -41], trot: -29, twist: true, near: [-74, -38], far: [72, 104], sword: 8, flapR: 15, nf: [-17, 0, 0], ff: [13, 0, -8], ho: [-3, 2] },
    { hip: [3, -40], trot: -26, twist: true, near: [-68, -30], far: [64, 90], sword: 11, flapR: 11, nf: [-17, 0, 0], ff: [13, 0, -4], ho: [-2, 2] },
    { hip: [2, -41], trot: -22, twist: true, near: [-58, -22], far: [52, 70], sword: 15, flapR: 6, nf: [-17, 0, 0], ff: [12, 0, 0], ho: [-1, 1] },
    { hip: [1, -42], trot: -13, twist: true, near: [-42, -14], far: [32, 46], sword: 20, flapR: 2, nf: [-16, 0, 0], ff: [11, 0, 0] },
    { hip: [0, -44], lean: -3, near: [-26, -8], far: [16, 30], sword: 26, flap: 1, nf: [-15, 0, 0], ff: [10, 0, 0] }] },
  weave2: { fps: 20, trail: [-1, 0], tones: [1, 2, 0], frames: [ // 틀었던 허리를 오른쪽으로 풀며 어깨를 밀어 넣는다
    { hip: [0, -43], trot: 8, near: [-44, -40], far: [6, 20], sword: 24, flap: 8, nf: [-16, 0, 4], ff: [14, 4, -10], ho: [1, 0] },
    { hip: [-1, -40], trot: 31, near: [-88, -74], far: [-24, 14], sword: 16, flap: 16, nf: [-18, 0, 14], ff: [19, 0, 0], ho: [3, 2] },
    { hip: [0, -40], trot: 27, near: [-80, -62], far: [-10, 30], sword: 15, flap: 12, nf: [-17, 0, 12], ff: [18, 0, 0], ho: [2, 2] },
    { hip: [1, -41], trot: 23, near: [-68, -50], far: [6, 42], sword: 16, flap: 7, nf: [-17, 0, 8], ff: [17, 0, 0], ho: [1, 1] },
    { hip: [1, -42], trot: 13, near: [-48, -30], far: [14, 36], sword: 20, flap: 2, nf: [-15, 0, 4], ff: [16, 0, 0] },
    { hip: [1, -44], lean: 4, near: [-30, -14], far: [14, 30], sword: 25, nf: [-14, 0, 0], ff: [14, 0, 0] }] },
  weave3: { fps: 20, trail: [-1, -1], tones: [2, 0, 1], frames: [ // 오른쪽 아래로 비스듬히 돌아 내려간다. 무릎은 살짝만 굽힌다
    { hip: [1, -41], trot: 14, twist: true, near: [-50, -30], far: [44, 70], sword: 20, flap: 6, nf: [-16, 0, 4], ff: [16, 4, -8], ho: [1, 1] },
    { hip: [3, -34], trot: 42, near: [-70, -34], far: [66, 112], sword: 12, flap: 17, nf: [-19, 0, 18], ff: [22, 0, 0], ho: [3, 7] },
    { hip: [4, -34], trot: 38, near: [-66, -30], far: [60, 102], sword: 12, flap: 13, nf: [-18, 0, 15], ff: [21, 0, 0], ho: [3, 6] },
    { hip: [4, -35], trot: 33, near: [-60, -28], far: [56, 92], sword: 14, flap: 7, nf: [-18, 0, 12], ff: [20, 0, 0], ho: [2, 5] },
    { hip: [3, -38], trot: 18, near: [-54, -36], far: [40, 62], sword: 17, flap: 2, nf: [-16, 0, 5], ff: [18, 0, 0], ho: [1, 2] },
    { hip: [1, -43], lean: 4, near: [-30, -14], far: [14, 28], sword: 25, nf: [-14, 0, 0], ff: [14, 0, 0] }] }
};
// 기본 위빙 이름을 쓰는 캐릭터가 이 그림을 빌려도 새 자세로 보인다
Object.assign(HERO_MOTIONS, { weaveSide: HERO_MOTIONS.weave1, weaveFront: HERO_MOTIONS.weave2, weaveBack: HERO_MOTIONS.weave1 });
// 방어하며 걷기: 걷는 발에 방어하는 윗몸
HERO_MOTIONS.guardWalk = { gait: true, frames: HERO_MOTIONS.walk.frames.map(f => ({ ...HERO_GUARDS[0], nf: f.nf, ff: f.ff, hip: [0, f.hip[1] + 3] })) };
HERO_MOTIONS.stand = { fps: 1, frames: [{ hip: [0, -46], lean: 0, near: [-16, -4], far: [4, 12], sword: 34, nf: [-10, 0, 0], ff: [7, 0, 0] }] }; // 무기나 팔다리를 잃었을 때의 대기

// 4연타. 한 줄이 그림 한 장이고, 손과 검과 검기까지 모두 여기서 정한다. 검의 길이는 언제나 같다
//   windup 힘을 모은다, active 휘두른다(판정이 있는 동안), recovery 후딜. 마지막 장은 다음 타의 첫 장으로 이어진다
//   twist 허리를 왼쪽으로 돌린 몸통, turn 몸 전체를 왼쪽으로 돌린 순간, back 등을 보인 순간, stride 다리만 왼쪽으로 내디딘 자세   flapR 오른쪽 코트 자락
//   trot 몸통을 통째로 돌리는 각도(도). 앞으로 숙이면 +   smear 스미어 세기(hero-smear.js). 한 동작에 두세 장만
//   fx 검기(hero-slash.js): arc(여럿이면 arcs) 지나간 자리 { at 중심, r [가로, 세로] 반지름, tilt 기울기, from~to 각도(0 = 앞, 90 = 아래), wide 두께, fade 0~1 사라진 정도 }
//      burst 부딪힌 자리의 섬광 [x, y, 크기], gather 모이는 기운 [x, y, 반지름], dust 발밑에서 튀는 조각 [x, 방향, 크기]
const HERO_ARCS = {
  down: { at: [12, -62], r: [108, 100], tilt: 0, from: -158, to: 52, wide: 0.5 },                 // 왼쪽 위 → 오른쪽 아래
  left: { at: [-5, -60], r: [126, 34], tilt: 8, from: -25, to: 190, wide: 0.72, split: true },     // 오른쪽 → 왼쪽
  right: { at: [15, -53], r: [132, 24], tilt: -3, from: 200, to: -20, wide: 0.8, split: true },   // 왼쪽 → 오른쪽
  heavy: { at: [6, -58], r: [142, 42], tilt: 11, from: 0, to: -368, wide: 0.64, split: true }      // 4타: 비스듬히 기운 큰 한 바퀴. 뒤쪽이 높고 벤 쪽이 낮다
};
const heroArc = (name, more = {}) => ({ ...HERO_ARCS[name], ...more });
const HERO_COMBO = {
  slash1: { // 1타: 왼쪽 위에서 오른쪽 아래로 내려베기. 온몸을 뒤로 젖혔다가 앞발을 크게 내디디며 통째로 내리꽂는다
    windup: [
      { hip: [-5, -43], trot: -8, hand: [-28, -86], sword: -118, z: 'back', far: [50, 80], nf: [-16, 0, 0], ff: [11, 4, -8] },
      { hip: [-12, -40], trot: -18, hand: [-42, -90], sword: -148, z: 'back', far: [85, 108], flapR: 3, nf: [-20, 0, 0], ff: [14, 13, -20] },
      { hip: [-15, -38], trot: -24, hand: [-48, -86], sword: -166, z: 'back', far: [98, 118], flapR: 4, nf: [-23, 0, 0], ff: [17, 18, -28] }],
    active: [
      { hip: [7, -40], trot: 14, hand: [22, -94], sword: -44, z: 'back', far: [10, 36], flap: 12, nf: [-20, 0, 20], ff: [36, 8, -16], smear: 1.2, fx: { arc: heroArc('down', { to: -48 }) } },
      { hip: [21, -26], trot: 35, hand: [44, -38], sword: 44, far: [-100, -84], flap: 20, nf: [-13, 0, 36], ff: [51, 0, 0], smear: 1.2, fx: { arc: heroArc('down'), burst: [96, -8, 17], dust: [84, 1, 1] } }],
    recovery: [
      { hip: [22, -25], trot: 37, hand: [44, -35], sword: 46, far: [-108, -94], flap: 16, nf: [-12, 0, 38], ff: [51, 0, 0], smear: 0.55, lag: 2, fx: { arc: heroArc('down', { fade: 0.4 }), dust: [88, 1, 2] } },
      { hip: [21, -26], trot: 34, hand: [43, -38], sword: 40, far: [-92, -76], flap: 7, nf: [-13, 0, 35], ff: [51, 0, 0], fx: { arc: heroArc('down', { fade: 0.75 }) } },
      { hip: [18, -29], trot: 28, hand: [41, -45], sword: 24, far: [-66, -46], flap: 3, nf: [-14, 0, 28], ff: [48, 0, 0] }]
  },
  slash2: { // 2타: 골반부터 어깨까지 통째로 왼쪽으로 돌려 오른쪽에서 왼쪽으로 횡베기. 무게가 앞발에서 뒷발로 넘어간다
    windup: [
      { hip: [18, -29], trot: 28, hand: [42, -45], sword: 12, far: [-68, -50], flap: 2, nf: [-14, 0, 28], ff: [48, 0, 0] },
      { hip: [20, -26], trot: 32, hand: [47, -43], sword: -4, far: [-86, -70], flap: 1, nf: [-13, 0, 33], ff: [49, 0, 0] },
      { hip: [21, -25], trot: 34, hand: [49, -42], sword: -11, far: [-98, -84], nf: [-12, 0, 35], ff: [49, 0, 0] }],
    active: [
      { hip: [3, -38], trot: 4, hand: [16, -47], sword: 26, far: [36, 66], flapR: 12, nf: [-26, 0, 0], ff: [28, 8, 14], smear: 1.25, fx: { arc: heroArc('left', { to: 75 }), burst: [108, -48, 13] } },
      { hip: [-19, -28], trot: -29, twist: true, stride: true, ho: [2, -2], hand: [-52, -44], sword: 185, far: [84, 102], flap: 4, flapR: 20, nf: [-50, 0, 0], ff: [14, 0, 34], smear: 1.2, fx: { arc: heroArc('left'), dust: [-52, -1, 1] } }],
    recovery: [
      { hip: [-21, -26], trot: -32, twist: true, stride: true, ho: [2, -2], hand: [-54, -43], sword: 189, far: [92, 110], flap: 4, flapR: 16, nf: [-51, 0, 0], ff: [12, 0, 37], smear: 0.55, lag: 2, fx: { arc: heroArc('left', { fade: 0.4 }), dust: [-56, -1, 2] } },
      { hip: [-20, -27], trot: -30, twist: true, stride: true, ho: [2, -2], hand: [-53, -43], sword: 186, far: [78, 98], flap: 3, flapR: 8, nf: [-51, 0, 0], ff: [12, 0, 35], fx: { arc: heroArc('left', { fade: 0.75 }) } },
      { hip: [-18, -29], trot: -26, twist: true, stride: true, ho: [2, -1], hand: [-50, -43], sword: 178, far: [64, 86], flap: 1, flapR: 3, nf: [-49, 0, 0], ff: [13, 0, 30] }]
  },
  slash3: { // 3타: 뒷다리로 땅을 박차고, 감았던 허리를 되돌리며 왼쪽에서 오른쪽으로. 가장 빠르고 멀리 뻗는다
    windup: [
      { hip: [-18, -29], trot: -26, twist: true, stride: true, hand: [-50, -44], sword: 172, far: [70, 94], flap: 1, nf: [-49, 0, 0], ff: [12, 0, 28] },
      { hip: [-22, -25], trot: -32, twist: true, stride: true, ho: [2, -2], hand: [-53, -38], sword: 166, far: [92, 114], nf: [-50, 0, 0], ff: [8, 0, 26] },
      { hip: [-23, -24], trot: -34, twist: true, stride: true, ho: [2, -3], hand: [-54, -36], sword: 164, far: [102, 122], nf: [-50, 0, 0], ff: [5, 5, 16] }],
    active: [
      { hip: [6, -37], trot: 10, hand: [8, -46], sword: 34, far: [0, 20], flap: 14, nf: [14, 14, 24], ff: [-20, 0, 18], smear: 1.25, fx: { arc: heroArc('right', { to: 80 }) } },
      { hip: [26, -27], trot: 33, hand: [54, -49], sword: -6, far: [-108, -98], flap: 20, nf: [55, 0, 0], ff: [-7, 0, 42], smear: 1.2, fx: { arc: heroArc('right'), burst: [128, -58, 19], dust: [-20, -1, 1] } }],
    recovery: [
      { hip: [27, -26], trot: 35, hand: [56, -48], sword: -9, far: [-114, -104], flap: 17, nf: [55, 0, 0], ff: [-6, 0, 44], smear: 0.55, lag: 2, fx: { arc: heroArc('right', { fade: 0.4 }), dust: [-24, -1, 2] } },
      { hip: [25, -28], trot: 31, hand: [51, -46], sword: -3, far: [-90, -74], flap: 6, nf: [54, 0, 0], ff: [-7, 0, 39], fx: { arc: heroArc('right', { fade: 0.75 }) } },
      { hip: [15, -34], trot: 18, hand: [32, -49], sword: 14, far: [-46, -26], flap: 2, nf: [38, 0, 0], ff: [-12, 0, 22] }]
  },
  slash4: { // 4타 피니시: 깊이 웅크려 모았다가 몸 전체를 묵직하게 한 바퀴 돌려 벤다
    windup: [ // 석 장은 앞으로 깊이 웅크려 모으고, 여섯 장은 오른쪽에서 출발해 등 → 왼쪽 → 정면으로 한 바퀴를 돈다. 처음은 느리고 끝은 빠르다
      { hip: [9, -35], trot: 17, hand: [30, -46], sword: 16, far: [-30, -12], flap: 2, nf: [30, 0, 0], ff: [-16, 0, 12] },
      { hip: [9, -27], trot: 27, twist: true, hand: [26, -36], sword: 20, far: [-52, -36], flap: 1, nf: [34, 0, 0], ff: [-22, 0, 26], fx: { gather: [56, -24, 46] } },
      { hip: [8, -23], trot: 32, twist: true, hand: [22, -33], sword: 22, far: [-66, -50], nf: [35, 0, 0], ff: [-24, 0, 30], fx: { gather: [50, -22, 26] } },
      { hip: [5, -33], trot: 12, hand: [26, -52], sword: 2, far: [-70, -60], flap: 8, flapR: 3, nf: [16, 0, 0], ff: [-16, 0, 20], fx: { arcs: [heroArc('heavy', { to: -24 })], dust: [10, 0, 1] } },
      { hip: [2, -38], lean: 3, back: true, hand: [14, -60], sword: 176, z: 'back', far: [-58, -70], flap: 12, flapR: 15, nf: [8, 0, 0], ff: [-8, 4, 14], fx: { arcs: [heroArc('heavy', { to: -70 })] } },
      { hip: [0, -42], lean: -4, back: true, hand: [6, -66], sword: 190, z: 'back', far: [-80, -88], flap: 18, flapR: 18, nf: [3, 0, 0], ff: [13, 13, 24], fx: { arcs: [heroArc('heavy', { to: -115 })] } },
      { hip: [-5, -43], trot: -17, turn: true, hand: [-37, -61], sword: 190, far: [82, 92], flap: 9, flapR: 20, nf: [0, 0, 0], ff: [26, 20, 52], fx: { arcs: [heroArc('heavy', { to: -180 })] } },
      { hip: [-6, -41], trot: -20, turn: true, hand: [-39, -57], sword: 184, far: [88, 98], flap: 11, flapR: 20, nf: [-2, 0, 0], ff: [28, 17, 44], fx: { arcs: [heroArc('heavy', { to: -205 })] } },
      { hip: [-2, -41], trot: -10, twist: true, hand: [-22, -60], sword: 16, far: [72, 90], flap: 16, flapR: 14, nf: [-6, 0, 0], ff: [30, 14, 6], smear: 1.2, fx: { arcs: [heroArc('heavy', { to: -262 })] } }],
    active: [ // 앞발을 내리찍으며 벤다. 마지막 두 장은 같은 자세로 멈춰 무게를 보여 준다
      { hip: [9, -36], trot: 16, hand: [30, -54], sword: 12, far: [-50, -40], flap: 20, flapR: 8, nf: [-16, 0, 14], ff: [40, 6, -12], smear: 1.25, fx: { arcs: [heroArc('heavy', { to: -325, wide: 0.66 })] } },
      { hip: [20, -26], trot: 35, hand: [47, -40], sword: 14, far: [-98, -94], flap: 20, flapR: 6, nf: [-14, 0, 30], ff: [50, 0, 0], smear: 1.2, fx: { arcs: [heroArc('heavy', { at: [8, -58], r: [170, 50], wide: 0.8 })], burst: [124, -24, 44], dust: [40, 0, 1] } },
      { hip: [21, -25], trot: 37, hand: [47, -38], sword: 16, far: [-100, -96], flap: 18, flapR: 5, nf: [-14, 0, 30], ff: [50, 0, 0], fx: { arcs: [heroArc('heavy', { at: [8, -58], r: [176, 52], wide: 0.74, fade: 0.12 })], burst: [126, -22, 34], dust: [40, 0, 2] } }],
    recovery: [
      { hip: [21, -25], trot: 37, hand: [47, -37], sword: 17, far: [-98, -94], flap: 14, flapR: 3, nf: [-14, 0, 30], ff: [50, 0, 0], fx: { arcs: [heroArc('heavy', { at: [8, -60], r: [180, 53], wide: 0.6, fade: 0.35 })], burst: [126, -22, 18], dust: [40, 0, 3] } },
      { hip: [21, -25], trot: 36, hand: [46, -37], sword: 18, far: [-92, -86], flap: 9, nf: [-14, 0, 30], ff: [50, 0, 0], fx: { arcs: [heroArc('heavy', { at: [8, -61], r: [184, 54], wide: 0.48, fade: 0.62 })], dust: [40, 0, 4] } },
      { hip: [19, -27], trot: 33, hand: [43, -38], sword: 20, far: [-78, -66], flap: 5, nf: [-14, 0, 26], ff: [50, 0, 0], fx: { arcs: [heroArc('heavy', { at: [8, -62], r: [187, 55], wide: 0.34, fade: 0.84 })] } },
      { hip: [13, -32], trot: 22, hand: [32, -42], sword: 24, far: [-50, -34], flap: 2, nf: [-16, 0, 18], ff: [37, 0, 0] },
      { hip: [4, -41], lean: 7, hand: [8, -46], sword: 32, far: [-14, 4], flap: 1, nf: [-13, 0, 4], ff: [16, 0, 0] }]
  }
};
