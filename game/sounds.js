// 효과음 데이터. 숫자를 바꾸면 소리가 바뀐다. (형식 설명은 engine/sound.js)
const layer = (wave, from, to, time, gain, delay) => ({ wave, from, to, time, gain, delay });
const SOUNDS = {
  step: [layer('noise', 500, 220, 0.06, 0.4)],
  jump: [layer('triangle', 240, 470, 0.12, 0.2), layer('noise', 700, 1400, 0.08, 0.1)],
  land: [layer('noise', 420, 130, 0.11, 0.35), layer('sine', 110, 55, 0.1, 0.35)],
  landHeavy: [layer('noise', 300, 70, 0.28, 0.9), layer('sine', 90, 34, 0.32, 0.9)],
  heavyStep: [layer('sine', 75, 38, 0.13, 0.5), layer('noise', 220, 90, 0.09, 0.3)],
  parryStart: [layer('noise', 900, 2100, 0.09, 0.25)],
  clash: [layer('triangle', 1700, 900, 0.3, 0.4), layer('square', 640, 310, 0.12, 0.2), layer('noise', 3600, 700, 0.14, 0.8)],
  disarm: [layer('triangle', 1250, 420, 0.4, 0.3)],
  enemyDisarm: [layer('triangle', 900, 260, 0.5, 0.4)],
  weaponBounce: [layer('triangle', 2100, 1500, 0.12, 0.25), layer('noise', 2400, 900, 0.05, 0.3)],
  weaponStick: [layer('noise', 900, 160, 0.12, 0.7), layer('triangle', 480, 440, 0.35, 0.2)],
  pickUp: [layer('triangle', 760, 1180, 0.12, 0.25)],
  vault: [layer('noise', 500, 2300, 0.26, 0.4), layer('sine', 130, 70, 0.12, 0.4)],
  fracture: [layer('noise', 2600, 500, 0.07, 0.9), layer('square', 210, 60, 0.09, 0.3)], // 뼈가 부러지는 소리
  hurt: [layer('noise', 1300, 200, 0.22, 0.8), layer('sine', 170, 50, 0.3, 0.6)],
  resetStart: [layer('triangle', 1500, 2300, 0.16, 0.2), layer('triangle', 620, 640, 0.07, 0.16, 0.2)],
  resetStrike: [layer('sine', 95, 32, 0.4, 0.9), layer('triangle', 1320, 330, 0.4, 0.2)],
  regressionReset: [layer('sine', 60, 50, 0.1, 0.2)],
  dash: [layer('noise', 600, 3200, 0.2, 0.45)],
  weave: [layer('noise', 1100, 4200, 0.15, 0.4), layer('sine', 620, 980, 0.12, 0.1)],
  evade: [layer('noise', 5200, 1500, 0.22, 0.35), layer('sine', 1180, 1560, 0.2, 0.14)], // 날이 스쳐 가는 소리
  postureBreak: [layer('triangle', 1900, 260, 0.5, 0.45), layer('noise', 2600, 180, 0.35, 0.9), layer('sine', 120, 34, 0.5, 0.9)],
  menuMove: [layer('triangle', 520, 560, 0.05, 0.14)],
  menuSelect: [layer('triangle', 560, 1120, 0.14, 0.22), layer('sine', 280, 560, 0.2, 0.18)],
  armor: [layer('sine', 105, 38, 0.3, 0.9), layer('noise', 700, 120, 0.2, 0.7)],
  guard: [layer('triangle', 980, 520, 0.18, 0.3), layer('noise', 1900, 400, 0.14, 0.7), layer('sine', 130, 60, 0.16, 0.5)],
  grab: [layer('noise', 700, 260, 0.08, 0.5)],
  experienced: [], // 소리 없이 기억만 남는다
  recall: [],
  recalled: [layer('sine', 1040, 210, 0.22, 0.3), layer('noise', 4200, 300, 0.24, 0.3), layer('triangle', 1560, 1560, 0.4, 0.16, 0.16)], // 기억한 순간으로 돌아왔다
  momentLost: [layer('triangle', 2100, 700, 0.22, 0.22), layer('noise', 5200, 2600, 0.12, 0.3)], // 기억이 깨졌다
  sever: [layer('noise', 3400, 300, 0.2, 0.9), layer('sine', 130, 40, 0.3, 0.7)],
  timeAnchor: [],  // 결과에 따라 save나 deny가 울린다
  swap: [layer('triangle', 640, 980, 0.09, 0.22), layer('noise', 2600, 1200, 0.07, 0.25)],
  swing: [layer('noise', 1300, 3400, 0.12, 0.35)],
  swingHeavy: [layer('noise', 700, 2600, 0.2, 0.55), layer('triangle', 170, 80, 0.18, 0.2)],
  hit: [layer('noise', 2600, 700, 0.09, 0.7), layer('square', 210, 80, 0.09, 0.22), layer('triangle', 1900, 1200, 0.16, 0.12)],
  hitHeavy: [layer('noise', 1800, 260, 0.2, 0.9), layer('sine', 150, 42, 0.28, 0.8), layer('triangle', 1500, 800, 0.3, 0.16)],
  enemyReady: [layer('triangle', 620, 640, 0.07, 0.16), layer('triangle', 470, 480, 0.09, 0.16, 0.1)], // 시계 초침
  enemySwing: [layer('noise', 420, 1700, 0.22, 0.65), layer('sawtooth', 95, 50, 0.2, 0.16)],
  enemyDown: [layer('noise', 900, 110, 0.6, 0.7), layer('triangle', 520, 70, 0.8, 0.35), layer('sine', 1040, 260, 0.9, 0.12, 0.08)],
  death: [layer('noise', 1500, 180, 0.3, 0.8), layer('sawtooth', 220, 45, 0.55, 0.28)],
  rewind: [layer('sine', 140, 900, 0.45, 0.35), layer('noise', 300, 4200, 0.42, 0.25), layer('triangle', 1320, 1320, 0.3, 0.16, 0.4)],
  save: [layer('triangle', 660, 660, 0.12, 0.25), layer('triangle', 990, 990, 0.25, 0.25, 0.09)],
  deny: [layer('square', 160, 120, 0.13, 0.12)],
  learn: [layer('sine', 520, 520, 0.14, 0.22, 0.12), layer('sine', 780, 780, 0.14, 0.22, 0.22), layer('sine', 1040, 1040, 0.35, 0.22, 0.32)],
  focus: [layer('sine', 420, 90, 0.4, 0.4), layer('noise', 1800, 200, 0.35, 0.2)], // 시간이 느려지는 소리
  attackStep: [layer('triangle', 700, 1500, 0.16, 0.35), layer('noise', 3000, 900, 0.09, 0.45), layer('sine', 1500, 1500, 0.25, 0.14, 0.06)],
  parry: [layer('triangle', 2300, 2100, 0.35, 0.35), layer('square', 1250, 1150, 0.12, 0.15), layer('noise', 4200, 1600, 0.1, 0.6)],
  danger: [layer('sawtooth', 170, 330, 0.34, 0.3), layer('triangle', 1480, 1480, 0.3, 0.22), layer('triangle', 1568, 1568, 0.3, 0.18, 0.05)], // 막을 수 없는 공격
  shoot: [layer('triangle', 330, 120, 0.14, 0.4), layer('noise', 1500, 4200, 0.16, 0.4)],
  deflect: [layer('triangle', 1500, 1100, 0.12, 0.28), layer('noise', 3200, 900, 0.07, 0.5)], // 빈틈이 없는 적에게 막혔다
  arrowStick: [layer('noise', 1200, 300, 0.06, 0.4), layer('triangle', 260, 230, 0.12, 0.2)],
  bossStart: [layer('sine', 98, 92, 2.4, 0.9), layer('triangle', 196, 192, 2, 0.4), layer('sine', 294, 290, 1.6, 0.25), layer('noise', 400, 60, 0.5, 0.6)], // 자정의 종
  rest: [layer('sine', 392, 392, 0.5, 0.2), layer('sine', 587, 587, 0.6, 0.2, 0.12), layer('sine', 784, 784, 0.9, 0.18, 0.24)],
  open: [layer('triangle', 420, 560, 0.07, 0.16)]
};
