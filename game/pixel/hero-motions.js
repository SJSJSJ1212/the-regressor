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
  weaveFront: { fps: 14, frames: [
    { hip: [-3, -40], lean: 14, near: [-45, -20], far: [-10, 50], sword: 166, z: 'back', flap: 1, nf: [-15, 0, 4], ff: [14, 0, 0] },
    { hip: [-6, -37], trot: 38, near: [-50, -25], far: [-15, 60], sword: 170, z: 'back', flap: 2, nf: [-17, 0, 10], ff: [14, 0, 0], ho: [-2, 3] }
  ] },
  weaveBack: { fps: 14, frames: [
    { hip: [2, -41], lean: -13, near: [-50, -20], far: [35, 70], sword: 160, z: 'back', nf: [-11, 0, 0], ff: [16, 0, 0] },
    { hip: [5, -38], trot: -34, near: [-62, -35], far: [40, 85], sword: 164, z: 'back', flap: 2, nf: [-10, 0, 0], ff: [20, 0, -6], ho: [1, 2] }
  ] },
  weaveSide: { fps: 14, frames: [
    { hip: [-1, -41], lean: -7, near: [-50, -25], far: [60, 110], sword: 164, z: 'back', flap: 1, nf: [-12, 0, 0], ff: [12, 0, 0] },
    { hip: [-4, -38], lean: -14, near: [-68, -40], far: [75, 135], sword: 172, z: 'back', flap: 3, nf: [-14, 0, 0], ff: [12, 0, 0], ho: [-1, 1] }
  ] }
};
// 방어하며 걷기: 걷는 발에 방어하는 팔
HERO_MOTIONS.guardWalk = { gait: true, frames: HERO_MOTIONS.walk.frames.map(f => ({ ...f, ...GUARD_ARMS, hip: [0, f.hip[1] + 3], lean: 5 })) };
HERO_MOTIONS.stand = { fps: 1, frames: [{ hip: [0, -46], lean: 0, near: [-16, -4], far: [4, 12], sword: 34, nf: [-10, 0, 0], ff: [7, 0, 0] }] }; // 무기나 팔다리를 잃었을 때의 대기

// 4연타. 몸은 이 표를 따르고, 손과 검은 실제 판정이 지나는 자리를 매 순간 따라간다.
//   lift 그 자리에서 손을 조금 옮긴다 (높이 든 손이 얼굴을 가리지 않게)
//   windup 힘을 모은다, active 휘두른다(판정이 있는 동안), recovery 자세를 거둔다. 다음 타는 recovery의 중간에서 이어진다
const HERO_COMBO = {
  slash1: { // 1타: 내려베기. 먼 발을 내딛으며 위에서 아래로
    windup: [
      { hip: [-2, -45], lean: -2, far: [20, 45], nf: [-12, 0, 0], ff: [9, 0, 0] },
      { hip: [-4, -44], lean: -5, far: [50, 85], nf: [-14, 0, 0], ff: [10, 3, -10] },
      { hip: [-4, -43], lean: -5, far: [60, 95], nf: [-16, 0, 0], ff: [14, 5, -12] }],
    active: [
      { hip: [3, -42], lean: 5, far: [20, 50], flap: 2, nf: [-18, 0, 8], ff: [23, 2, -10] },
      { hip: [7, -39], lean: 11, far: [-35, -15], flap: 4, nf: [-20, 0, 14], ff: [28, 0, 0] }],
    recovery: [
      { hip: [8, -38], lean: 13, far: [-48, -32], flap: 3, nf: [-20, 0, 14], ff: [28, 0, 0] },
      { hip: [6, -40], lean: 9, far: [-30, -10], flap: 1, nf: [-18, 0, 9], ff: [25, 0, 0] },
      { hip: [2, -44], lean: 3, far: [-5, 8], nf: [-13, 0, 0], ff: [14, 0, 0] }]
  },
  slash2: { // 2타: 올려베기. 낮게 모았다가 몸을 펴며 위로
    windup: [
      { hip: [7, -38], lean: 12, far: [-35, -15], flap: 1, nf: [-19, 0, 12], ff: [27, 0, 0] },
      { hip: [6, -36], lean: 15, far: [-50, -30], nf: [-19, 0, 12], ff: [27, 0, 0] },
      { hip: [5, -35], lean: 16, far: [-58, -40], nf: [-19, 0, 12], ff: [27, 0, 0] }],
    active: [
      { hip: [5, -40], lean: 7, far: [-62, -45], flap: 2, nf: [-17, 0, 10], ff: [24, 0, 0] },
      { hip: [4, -45], lean: -3, far: [-75, -55], flap: 3, nf: [-12, 0, 6], ff: [18, 0, 0] }],
    recovery: [
      { hip: [3, -46], lean: -6, far: [-70, -50], flap: 2, nf: [-11, 0, 6], ff: [17, 0, 0] },
      { hip: [2, -45], lean: -3, far: [-40, -20], flap: 1, nf: [-11, 0, 0], ff: [15, 0, 0] },
      { hip: [1, -45], lean: 1, far: [0, 12], nf: [-10, 0, 0], ff: [10, 0, 0] }]
  },
  slash3: { // 3타: 돌려베기. 검을 등 뒤로 뺐다가 가까운 발을 내딛으며 앞으로 쓸어 낸다
    windup: [
      { hip: [1, -44], lean: 3, far: [40, 70], nf: [-12, 0, 0], ff: [14, 0, 0] },
      { hip: [-2, -42], lean: 0, far: [60, 90], nf: [-14, 0, 0], ff: [13, 0, 0] },
      { hip: [-3, -41], lean: -2, far: [68, 98], nf: [-15, 0, 0], ff: [13, 0, 0] }],
    active: [
      { hip: [3, -41], lean: 6, far: [0, 35], flap: 3, nf: [-2, 6, 12], ff: [8, 0, 0] },
      { hip: [8, -40], lean: 10, far: [-70, -58], flap: 4, nf: [25, 0, 0], ff: [-10, 0, 16] }],
    recovery: [
      { hip: [9, -39], lean: 12, far: [-82, -68], flap: 3, nf: [25, 0, 0], ff: [-10, 0, 16] },
      { hip: [7, -41], lean: 8, far: [-50, -30], flap: 1, nf: [23, 0, 0], ff: [-8, 0, 10] },
      { hip: [2, -44], lean: 3, far: [-8, 6], nf: [5, 4, -4], ff: [-2, 0, 0] }]
  },
  slash4: { // 4타: 크게 내려찍기. 머리 위로 들고 한 박자 버틴 뒤 온몸을 싣는다
    windup: [
      { hip: [2, -44], lean: -1, far: [45, 85], flap: 1, nf: [17, 0, 0], ff: [-10, 0, 4] },
      { hip: [-2, -45], lean: -6, far: [95, 135], lift: [-12, -9], nf: [10, 4, -8], ff: [-12, 0, 0] },
      { hip: [-4, -46], lean: -9, far: [115, 150], lift: [-17, -12], nf: [7, 9, -4], ff: [-13, 0, 0] }],
    active: [
      { hip: [5, -42], lean: 6, far: [70, 100], lift: [-5, -11], flap: 3, nf: [24, 5, -12], ff: [-16, 0, 14] },
      { hip: [12, -33], lean: 18, far: [25, 45], flap: 4, nf: [33, 0, 0], ff: [-14, 0, 26] }],
    recovery: [
      { hip: [13, -31], lean: 20, far: [20, 38], flap: 2, nf: [33, 0, 0], ff: [-13, 0, 28] },
      { hip: [12, -33], lean: 17, far: [14, 30], flap: 1, nf: [32, 0, 0], ff: [-12, 0, 24] },
      { hip: [5, -41], lean: 7, far: [5, 15], nf: [17, 0, 0], ff: [-9, 0, 6] }]
  }
};
