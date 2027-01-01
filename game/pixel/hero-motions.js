// 주인공의 동작표. 한 줄이 그림 한 장이다. 숫자만 바꾸면 자세가 바뀌고 얼굴, 옷, 검은 그대로다.
// 좌표는 두 발 사이의 바닥이 (0, 0), 오른쪽과 아래가 +. 각도는 도(°)이고 팔은 0 = 아래, + = 앞. 검은 0 = 앞, + = 아래
//   hip 골반   lean 기울기(점), trot 크게 기울일 때의 각도   near 검을 든 팔 [위팔, 아래팔], far 먼 팔   hand 검을 쥔 손의 위치(near 대신)
//   nf, ff 가까운 발과 먼 발 [x, 바닥에서의 높이(0이면 딛는다), 발끝 각도]   sword 검의 각도, z 'back'이면 몸 뒤
//   flap 코트 자락이 날리는 정도   ho 머리 위치, hq 머리를 90도씩 돌린 횟수   drop 떨어진 검 [x, y, 각도]   settle 가장 낮은 점을 바닥에 맞춘다
//   fps 초당 장수. gait 걸음걸이: 이동 속도에 맞춰 돈다   air 공중 동작
const BALL = { hip: [-10, -40], trot: 58, near: [0, 55], far: [-10, 50], armback: 1, nf: [-1, 15, 0], ff: [5, 16, 0], ho: [-10, 3] }; // 몸을 만 자세. 구르기와 공중제비는 이 그림을 90도씩 돌린다
const GUARD_ARMS = { near: [82, 98], far: [60, 100], sword: -62, z: 'back' };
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
  parry: { fps: 1, frames: [{ hip: [1, -42], lean: 4, near: [86, 104], far: [62, 96], sword: -78, z: 'back', nf: [-15, 0, 0], ff: [14, 0, 0], flap: 1 }] },
  parryMiss: { fps: 1, frames: [{ hip: [6, -40], lean: 12, near: [42, 50], far: [-30, -15], sword: 36, z: 'front', nf: [-18, 0, 10], ff: [23, 0, 0], flap: 1 }] },
  guard: { fps: 1, frames: [{ ...GUARD_ARMS, hip: [0, -39], lean: 6, nf: [-16, 0, 0], ff: [14, 0, 0] }] },
  recoil: { fps: 1, frames: [{ hip: [-6, -42], lean: -12, near: [-130, -160], far: [70, 115], sword: -118, z: 'back', armback: 1, nf: [-19, 0, 0], ff: [9, 4, -18], ho: [-2, 1] }] },
  press: { fps: 1, frames: [{ hip: [0, -28], lean: 9, near: [-45, -35], far: [60, 40], sword: 172, z: 'back', flap: 2, nf: [-8, 0, 0], ff: [9, 0, 0] }] },
  hang: { fps: 1, air: true, frames: [{ hip: [-3, -48], lean: 3, hand: [10, -82], far: [98, 110], sword: 112, z: 'back', nf: [-8, 2, 34], ff: [4, 9, 22] }] },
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
// 방어하며 걷기: 걷는 발에 방어하는 팔
HERO_MOTIONS.guardWalk = { gait: true, frames: HERO_MOTIONS.walk.frames.map(f => ({ ...f, ...GUARD_ARMS, hip: [0, f.hip[1] + 3], lean: 5 })) };
HERO_MOTIONS.stand = { fps: 1, frames: [{ hip: [0, -46], lean: 0, near: [-16, -4], far: [4, 12], sword: 34, nf: [-10, 0, 0], ff: [7, 0, 0] }] }; // 무기나 팔다리를 잃었을 때의 대기

// 4연타. 한 줄이 그림 한 장이고, 손과 검과 검기까지 모두 여기서 정한다. 검의 길이는 언제나 같다
//   windup 힘을 모은다, active 휘두른다(판정이 있는 동안), recovery 후딜. 마지막 장은 다음 타의 첫 장으로 이어진다
//   twist 허리를 왼쪽으로 돌린 몸통, turn 몸 전체를 왼쪽으로 돌린 순간, back 등을 보인 순간   flapR 오른쪽 코트 자락
//   fx 검기(hero-slash.js): arc(여럿이면 arcs) 지나간 자리 { at 중심, r [가로, 세로] 반지름, tilt 기울기, from~to 각도(0 = 앞, 90 = 아래), wide 두께, fade 0~1 사라진 정도 }
//      burst 부딪힌 자리의 섬광 [x, y, 크기], gather 모이는 기운 [x, y, 반지름], dust 발밑에서 튀는 조각 [x, 방향, 크기]
const HERO_ARCS = {
  down: { at: [6, -62], r: [104, 100], tilt: 0, from: -158, to: 52, wide: 0.5 },                 // 왼쪽 위 → 오른쪽 아래
  left: { at: [0, -60], r: [112, 34], tilt: 8, from: -25, to: 190, wide: 0.72, split: true },     // 오른쪽 → 왼쪽
  right: { at: [10, -53], r: [128, 24], tilt: -3, from: 200, to: -20, wide: 0.8, split: true },   // 왼쪽 → 오른쪽
  // 4타: 머리 높이 → 대각선 위 → 대각선 아래 → 가운데로 크게 한 바퀴
  head: { at: [4, -88], r: [118, 24], tilt: 0, from: 195, to: -8, wide: 0.5, split: true },
  rise: { at: [4, -64], r: [122, 30], tilt: -27, from: 195, to: -8, wide: 0.66, split: true },
  fall: { at: [4, -62], r: [122, 30], tilt: 27, from: 195, to: -8, wide: 0.66, split: true },
  spin: { at: [6, -54], r: [138, 46], tilt: 0, from: 0, to: -360, wide: 0.5, split: true },
  ring: { at: [6, -50], r: [138, 46], tilt: 0, from: 180, to: -190, wide: 0.62, split: true }
};
const heroArc = (name, more = {}) => ({ ...HERO_ARCS[name], ...more });
const HERO_COMBO = {
  slash1: { // 1타: 왼쪽 위에서 오른쪽 아래로 내려베기. 몸을 젖혔다가 통째로 내리꽂는다
    windup: [
      { hip: [-3, -44], lean: -4, hand: [-24, -88], sword: -118, z: 'back', far: [40, 70], nf: [-14, 0, 0], ff: [10, 3, -8] },
      { hip: [-8, -42], lean: -11, hand: [-34, -96], sword: -146, z: 'back', far: [75, 100], nf: [-18, 0, 0], ff: [14, 10, -18] },
      { hip: [-10, -41], lean: -14, hand: [-38, -95], sword: -160, z: 'back', far: [88, 108], nf: [-20, 0, 0], ff: [17, 14, -24] }],
    active: [
      { hip: [4, -41], lean: 9, hand: [16, -92], sword: -52, z: 'back', far: [20, 50], flap: 7, nf: [-22, 0, 14], ff: [27, 4, -14], fx: { arc: heroArc('down', { to: -48 }) } },
      { hip: [13, -31], lean: 20, hand: [30, -44], sword: 40, far: [-70, -50], flap: 15, nf: [-25, 0, 26], ff: [34, 0, 0], fx: { arc: heroArc('down'), burst: [86, -8, 17], dust: [76, 1, 1] } }],
    recovery: [
      { hip: [14, -30], lean: 22, hand: [30, -40], sword: 43, far: [-78, -60], flap: 12, nf: [-25, 0, 28], ff: [34, 0, 0], fx: { arc: heroArc('down', { fade: 0.4 }), dust: [80, 1, 2] } },
      { hip: [13, -31], lean: 20, hand: [30, -42], sword: 38, far: [-64, -48], flap: 5, nf: [-25, 0, 26], ff: [34, 0, 0], fx: { arc: heroArc('down', { fade: 0.75 }) } },
      { hip: [11, -34], lean: 17, hand: [30, -50], sword: 22, far: [-40, -25], flap: 2, nf: [-23, 0, 18], ff: [32, 0, 0] }]
  },
  slash2: { // 2타: 허리를 왼쪽으로 돌려 오른쪽에서 왼쪽으로 횡베기
    windup: [
      { hip: [11, -34], lean: 18, hand: [32, -49], sword: 10, far: [-50, -30], flap: 2, nf: [-23, 0, 18], ff: [32, 0, 0] },
      { hip: [13, -32], lean: 21, hand: [37, -49], sword: -6, far: [-64, -48], flap: 1, nf: [-24, 0, 22], ff: [33, 0, 0] },
      { hip: [14, -31], lean: 23, hand: [39, -48], sword: -12, far: [-76, -60], nf: [-24, 0, 24], ff: [33, 0, 0] }],
    active: [
      { hip: [2, -38], lean: 3, hand: [14, -48], sword: 26, far: [30, 60], flapR: 5, nf: [-20, 0, 0], ff: [24, 3, 8], fx: { arc: heroArc('left', { to: 75 }), burst: [104, -48, 13] } },
      { hip: [-10, -34], lean: -18, twist: true, hand: [-41, -50], sword: 185, far: [70, 88], flap: 3, flapR: 15, nf: [-28, 0, 0], ff: [22, 0, 24], fx: { arc: heroArc('left'), dust: [-34, -1, 1] } }],
    recovery: [
      { hip: [-12, -32], lean: -21, twist: true, hand: [-43, -50], sword: 189, far: [76, 94], flap: 3, flapR: 12, nf: [-29, 0, 0], ff: [22, 0, 26], fx: { arc: heroArc('left', { fade: 0.4 }), dust: [-38, -1, 2] } },
      { hip: [-12, -32], lean: -20, twist: true, hand: [-43, -49], sword: 186, far: [66, 86], flap: 2, flapR: 7, nf: [-29, 0, 0], ff: [22, 0, 24], fx: { arc: heroArc('left', { fade: 0.75 }) } },
      { hip: [-11, -33], lean: -18, twist: true, hand: [-41, -48], sword: 178, far: [56, 78], flap: 1, flapR: 3, nf: [-28, 0, 0], ff: [21, 0, 20] }]
  },
  slash3: { // 3타: 허리를 되돌리며 왼쪽에서 오른쪽으로. 가장 빠르고 멀리 뻗는다
    windup: [
      { hip: [-12, -32], lean: -19, twist: true, hand: [-41, -48], sword: 172, far: [62, 86], flap: 1, nf: [-28, 0, 0], ff: [20, 0, 18] },
      { hip: [-14, -29], lean: -21, twist: true, hand: [-43, -43], sword: 166, far: [80, 104], nf: [-28, 0, 0], ff: [17, 0, 14] },
      { hip: [-15, -28], lean: -22, twist: true, hand: [-44, -42], sword: 164, far: [88, 112], nf: [-28, 0, 0], ff: [15, 4, 8] }],
    active: [
      { hip: [2, -36], lean: 8, hand: [4, -44], sword: 34, far: [10, 30], flap: 8, nf: [4, 9, 20], ff: [-14, 0, 12], fx: { arc: heroArc('right', { to: 80 }) } },
      { hip: [17, -31], lean: 22, hand: [46, -50], sword: -6, far: [-92, -84], flap: 17, nf: [37, 0, 0], ff: [-20, 0, 34], fx: { arc: heroArc('right'), burst: [118, -58, 19], dust: [-24, -1, 1] } }],
    recovery: [
      { hip: [18, -30], lean: 24, hand: [48, -50], sword: -9, far: [-98, -90], flap: 14, nf: [37, 0, 0], ff: [-19, 0, 36], fx: { arc: heroArc('right', { fade: 0.4 }), dust: [-28, -1, 2] } },
      { hip: [17, -31], lean: 22, hand: [44, -48], sword: -3, far: [-80, -66], flap: 5, nf: [37, 0, 0], ff: [-19, 0, 32], fx: { arc: heroArc('right', { fade: 0.75 }) } },
      { hip: [10, -36], lean: 13, hand: [24, -50], sword: 16, far: [-40, -20], flap: 2, nf: [30, 0, 0], ff: [-15, 0, 16] }]
  },
  slash4: { // 4타 피니시: 깊이 웅크려 모았다가 몸 전체를 한 바퀴 돌린다
    windup: [
      { hip: [3, -35], lean: 2, twist: true, hand: [-30, -52], sword: 170, far: [30, 70], flap: 1, nf: [22, 0, 0], ff: [-18, 0, 10] },
      { hip: [-4, -28], lean: -12, twist: true, hand: [-39, -40], sword: 172, far: [60, 104], flap: 1, nf: [24, 0, 0], ff: [-24, 0, 14], fx: { gather: [-62, -36, 44] } },
      { hip: [-6, -26], lean: -15, twist: true, hand: [-42, -36], sword: 174, far: [72, 116], flap: 2, nf: [25, 0, 0], ff: [-25, 0, 16], fx: { gather: [-66, -32, 24] } }],
    active: [ // 세 바퀴 반을 돈다. 한 바퀴는 등(back) → 왼쪽(turn) → 정면(twist) → 오른쪽. 벨 때마다 높이와 기울기가 다르다
      { hip: [-1, -43], lean: -3, twist: true, hand: [-18, -62], sword: -8, far: [60, 80], flap: 10, flapR: 10, nf: [4, 0, 0], ff: [14, 14, 10], fx: { arcs: [heroArc('head', { to: 75 })] } },
      { hip: [5, -44], lean: 9, hand: [30, -86], sword: -4, z: 'back', far: [-85, -75], flap: 17, flapR: 6, nf: [5, 0, 0], ff: [-18, 14, 46], fx: { arcs: [heroArc('head')], burst: [108, -90, 13] } },
      { hip: [2, -45], lean: 0, back: true, hand: [10, -62], sword: 166, z: 'back', far: [-80, -84], flap: 14, flapR: 14, nf: [3, 0, 0], ff: [14, 16, 30], fx: { arcs: [heroArc('head', { fade: 0.45 })] } },
      { hip: [-3, -42], lean: -9, turn: true, hand: [-36, -46], sword: 156, far: [80, 88], flap: 7, flapR: 17, nf: [0, 0, 0], ff: [20, 14, 44], fx: { arcs: [heroArc('head', { fade: 0.8 })] } },
      { hip: [-1, -41], lean: -2, twist: true, hand: [-16, -48], sword: -18, far: [66, 84], flap: 12, flapR: 12, nf: [4, 0, 0], ff: [16, 12, 10], fx: { arcs: [heroArc('rise', { to: 75 })] } },
      { hip: [6, -46], lean: 7, hand: [30, -88], sword: -28, z: 'back', far: [-80, -66], flap: 18, flapR: 7, nf: [5, 0, 0], ff: [-19, 15, 50], fx: { arcs: [heroArc('rise')], burst: [106, -112, 14] } },
      { hip: [2, -46], lean: 0, back: true, hand: [10, -70], sword: 192, z: 'back', far: [-84, -90], flap: 15, flapR: 15, nf: [3, 0, 0], ff: [14, 17, 30], fx: { arcs: [heroArc('rise', { fade: 0.45 })] } },
      { hip: [-4, -45], lean: -8, turn: true, hand: [-34, -84], sword: 206, z: 'back', far: [84, 92], flap: 7, flapR: 18, nf: [0, 0, 0], ff: [20, 16, 46], fx: { arcs: [heroArc('rise', { fade: 0.8 })] } },
      { hip: [-1, -43], lean: -2, twist: true, hand: [-18, -66], sword: 24, far: [66, 84], flap: 12, flapR: 12, nf: [4, 0, 0], ff: [16, 12, 10], fx: { arcs: [heroArc('fall', { to: 75 })] } },
      { hip: [8, -38], lean: 15, hand: [34, -44], sword: 27, far: [-96, -92], flap: 19, flapR: 7, nf: [10, 0, 0], ff: [-22, 10, 46], fx: { arcs: [heroArc('fall')], burst: [102, -14, 15], dust: [88, 1, 1] } },
      { hip: [2, -44], lean: 0, back: true, hand: [10, -58], sword: 180, z: 'back', far: [-84, -90], flap: 17, flapR: 17, nf: [3, 0, 0], ff: [14, 17, 30], fx: { arcs: [heroArc('fall', { fade: 0.5 }), heroArc('spin', { to: -85 })] } },
      { hip: [-4, -42], lean: -10, turn: true, hand: [-38, -56], sword: 180, far: [84, 92], flap: 8, flapR: 19, nf: [0, 0, 0], ff: [20, 15, 46], fx: { arcs: [heroArc('spin', { to: -180 })] } },
      { hip: [1, -40], lean: 2, twist: true, hand: [-14, -50], sword: 4, far: [66, 84], flap: 15, flapR: 15, nf: [8, 0, 0], ff: [-12, 8, 20], fx: { arcs: [heroArc('spin', { to: -275 })] } },
      { hip: [9, -35], lean: 20, hand: [40, -50], sword: 3, far: [-96, -92], flap: 20, flapR: 10, nf: [30, 0, 0], ff: [-22, 0, 24], fx: { arcs: [heroArc('spin', { at: [6, -56], r: [152, 50] })], burst: [122, -52, 27], dust: [30, 0, 1] } }],
    recovery: [
      { hip: [11, -27], lean: 23, hand: [38, -44], sword: 16, far: [-98, -96], flap: 17, flapR: 6, nf: [35, 0, 0], ff: [-25, 0, 32], fx: { arc: heroArc('ring', { at: [6, -61], r: [166, 55], from: 180, to: -360, wide: 0.4, fade: 0.3 }), burst: [118, -30, 15], dust: [30, 0, 2] } },
      { hip: [11, -26], lean: 23, hand: [37, -40], sword: 20, far: [-92, -86], flap: 11, flapR: 3, nf: [35, 0, 0], ff: [-25, 0, 32], fx: { arc: heroArc('ring', { at: [6, -63], r: [176, 59], from: 180, to: -360, wide: 0.32, fade: 0.65 }), dust: [30, 0, 3] } },
      { hip: [10, -29], lean: 19, hand: [32, -40], sword: 24, far: [-60, -44], flap: 4, nf: [33, 0, 0], ff: [-22, 0, 24], fx: { arc: heroArc('ring', { at: [6, -64], r: [182, 62], from: 180, to: -360, wide: 0.26, fade: 0.86 }) } },
      { hip: [4, -41], lean: 7, hand: [8, -46], sword: 32, far: [-14, 4], flap: 1, nf: [16, 0, 0], ff: [-10, 0, 6] }]
  }
};
