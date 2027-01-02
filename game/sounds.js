// 효과음 데이터. 숫자를 바꾸면 소리가 바뀐다. (형식 설명은 engine/sound.js)
const layer = (wave, from, to, time, gain, delay, rise) => ({ wave, from, to, time, gain, delay, rise });
const crack = (wave, from, to, time, gain, delay = 0) => layer(wave, from, to, time, gain, delay, 0);     // 맞는 순간 바로 터지는 소리
const whoosh = (wave, from, to, time, gain, delay = 0) => layer(wave, from, to, time, gain, delay, 0.5);  // 날이 지나가는 한가운데에서 가장 커지는 소리
const SOUNDS = {
  step: [layer('noise', 500, 220, 0.06, 0.4)],
  jump: [layer('triangle', 240, 470, 0.12, 0.2), layer('noise', 700, 1400, 0.08, 0.1)],
  land: [layer('noise', 420, 130, 0.11, 0.35), layer('sine', 110, 55, 0.1, 0.35)],
  landHeavy: [layer('noise', 300, 70, 0.28, 0.9), layer('sine', 90, 34, 0.32, 0.9)],
  fallHurt: [crack('sine', 96, 30, 0.4, 1), crack('noise', 700, 90, 0.3, 0.9)], // 다리로 떨어진 충격
  liftStart: [layer('noise', 260, 420, 0.5, 0.35), layer('sawtooth', 52, 74, 0.7, 0.16), layer('triangle', 210, 180, 0.12, 0.3)], // 문이 닫히고 모터가 돈다
  liftStop: [layer('noise', 380, 160, 0.3, 0.35), layer('triangle', 988, 988, 0.35, 0.16, 0.1), layer('triangle', 784, 784, 0.5, 0.16, 0.32)], // 층에 닿은 종소리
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
  hurt: [crack('noise', 1100, 160, 0.16, 0.9), crack('sine', 165, 44, 0.26, 0.9), crack('triangle', 340, 120, 0.12, 0.25)], // 내가 맞은 소리는 낮고 둔하다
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
  sever: [layer('noise', 3400, 300, 0.2, 0.9), layer('sine', 130, 40, 0.3, 0.7)],
  timeAnchor: [],  // 결과에 따라 save나 deny가 울린다
  swap: [layer('triangle', 640, 980, 0.09, 0.22), layer('noise', 2600, 1200, 0.07, 0.25)],
  swing: [whoosh('noise', 1500, 4600, 0.14, 0.5), whoosh('noise', 5200, 7800, 0.1, 0.16)], // 길이는 휘두르는 시간에 맞춰진다
  swingHeavy: [whoosh('noise', 520, 2600, 0.18, 0.8), whoosh('noise', 3600, 6200, 0.13, 0.2), whoosh('triangle', 150, 70, 0.18, 0.3)],
  hit: [crack('noise', 1700, 380, 0.08, 0.85), crack('sine', 190, 62, 0.12, 0.7), crack('triangle', 1900, 1250, 0.14, 0.1), crack('noise', 6000, 2400, 0.035, 0.35)],
  hitHeavy: [crack('noise', 1300, 180, 0.18, 1), crack('sine', 150, 36, 0.3, 1), crack('square', 88, 40, 0.1, 0.25), crack('triangle', 1500, 800, 0.28, 0.14)],
  // 연타의 마지막 한 방. 위의 소리에 겹쳐 난다: 낮게 떨어지는 울림, 날카로운 파열, 묵직한 소음, 쇠의 여운
  swingFinish: [whoosh('noise', 260, 1400, 0.24, 1)],
  hitFinish: [crack('sine', 110, 28, 0.42, 1), crack('noise', 7800, 1800, 0.06, 0.8), crack('noise', 1500, 120, 0.26, 0.9), crack('triangle', 1400, 700, 0.35, 0.22)],
  // 상처의 종류. 위의 타격음에 겹쳐 난다
  cut: [crack('noise', 7200, 2600, 0.07, 0.6), crack('noise', 4200, 1300, 0.13, 0.3, 0.015), crack('triangle', 3100, 2200, 0.1, 0.1)],   // 얇은 날이 스윽 베고 지나간다
  pierce: [crack('noise', 5200, 700, 0.045, 0.8), crack('sine', 420, 90, 0.07, 0.5), crack('noise', 1200, 320, 0.1, 0.35, 0.04)],         // 짧게 푹 꽂히고 빠진다
  blunt: [crack('sine', 110, 40, 0.18, 0.9), crack('noise', 620, 120, 0.12, 0.8)],                                                         // 퍽 하고 울린다
  groundHit: [crack('sine', 84, 30, 0.24, 0.8), crack('noise', 480, 80, 0.2, 0.6), layer('noise', 2200, 900, 0.16, 0.12, 0.05)],           // 땅을 친 뒤 돌조각이 구른다
  enemyReady: [layer('triangle', 620, 640, 0.07, 0.16), layer('triangle', 470, 480, 0.09, 0.16, 0.1)], // 시계 초침
  enemyTell: [layer('triangle', 2100, 2300, 0.05, 0.2), layer('triangle', 3150, 3150, 0.07, 0.08, 0.02)], // 휘두르기 직전의 번뜩임
  enemyTellRed: [layer('sawtooth', 980, 740, 0.09, 0.16), layer('triangle', 1480, 1110, 0.12, 0.2)], // 막을 수 없는 공격의 번뜩임. 낮고 거칠어 귀로도 구분된다
  scrape: [layer('noise', 700, 220, 0.12, 0.45), layer('sine', 80, 50, 0.1, 0.3)], // 땅을 긁는 발
  bossPhase: [layer('sine', 98, 92, 1.8, 0.8), layer('triangle', 147, 220, 0.9, 0.35), layer('noise', 300, 1800, 0.5, 0.35)], // 다시 울리는 종
  enemySwing: [whoosh('noise', 420, 2000, 0.17, 0.85), whoosh('sawtooth', 95, 50, 0.17, 0.18)],
  enemyDown: [crack('sine', 120, 28, 0.55, 1), crack('noise', 2400, 90, 0.5, 0.9), crack('triangle', 1320, 420, 0.5, 0.22, 0.03), layer('triangle', 620, 70, 0.8, 0.3, 0.05), layer('noise', 5200, 2200, 0.3, 0.14, 0.12), layer('sine', 1040, 260, 0.9, 0.12, 0.1)], // 낮은 한 방, 깨지는 쇠, 흩어지는 태엽
  death: [crack('noise', 1500, 130, 0.34, 0.95), crack('sine', 130, 30, 0.5, 0.9), layer('sawtooth', 220, 45, 0.55, 0.22)],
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
  vineRise: [layer('noise', 260, 900, 0.16, 0.35), layer('sine', 70, 120, 0.16, 0.3)], // 촉수가 고개를 든다
  vineStrike: [whoosh('noise', 900, 5200, 0.11, 0.55), crack('sine', 150, 48, 0.12, 0.5)], // 채찍처럼 공기를 찢는다
  vineReturn: [layer('noise', 1100, 320, 0.1, 0.18)],
  rootCrack: [crack('noise', 900, 120, 0.3, 0.8), crack('sine', 62, 34, 0.5, 0.8)], // 땅이 갈라진다
  rootBurst: [crack('noise', 1600, 110, 0.5, 1), crack('sine', 84, 28, 0.7, 1), layer('sawtooth', 70, 42, 0.6, 0.25)],
  rootRoar: [layer('sawtooth', 62, 118, 1.3, 0.4), layer('noise', 240, 1300, 1.1, 0.7), layer('sine', 49, 44, 1.5, 0.9)], // 기생목의 포효
  wither: [layer('noise', 2400, 600, 0.45, 0.35), layer('triangle', 190, 80, 0.5, 0.25)], // 마른 가지가 갈라진다
  treeCollapse: [crack('noise', 900, 70, 1, 1), crack('sine', 72, 24, 1.1, 1), layer('noise', 3200, 500, 0.9, 0.3, 0.15)],
  // 왕성과 연출 장면
  doomHit: [crack('noise', 1500, 130, 0.34, 0.95), crack('sine', 130, 30, 0.6, 1), crack('noise', 5200, 700, 0.045, 0.8), layer('sawtooth', 220, 45, 0.55, 0.22)],
  heartbeat: [layer('sine', 62, 40, 0.14, 0.9), layer('sine', 54, 34, 0.18, 0.7, 0.24)],
  lesson: [layer('triangle', 784, 784, 0.16, 0.2), layer('triangle', 1175, 1175, 0.34, 0.2, 0.1)], // 하나를 떠올렸다
  blaze: [layer('noise', 260, 150, 1.9, 0.16, 0, 0.5), layer('noise', 2600, 1500, 0.05, 0.1, 0.4), layer('noise', 3200, 1700, 0.04, 0.08, 1.05)], // 먼 불길과 튀는 나무
  nightWind: [layer('noise', 420, 300, 3.4, 0.07, 0, 0.5)],
  castleFar: [layer('noise', 180, 50, 1.6, 0.55, 0, 0.2), layer('sine', 58, 32, 1.5, 0.5)], // 멀리서 탑이 무너진다
  demonRise: [layer('sawtooth', 46, 72, 1.3, 0.3), layer('sine', 41, 38, 1.8, 0.9), layer('noise', 1400, 500, 0.5, 0.35, 0.2), layer('triangle', 880, 860, 0.7, 0.1, 0.25)],
  demonFall: [crack('sine', 70, 26, 0.9, 1), crack('noise', 700, 80, 0.6, 0.8), layer('triangle', 1240, 1180, 1.2, 0.14, 0.1)], // 검을 짚고 무릎을 꿇는다
  demonFade: [layer('noise', 500, 2800, 1.4, 0.24, 0, 0.5), layer('sine', 196, 98, 1.6, 0.22)],
  portalOpen: [layer('sine', 262, 523, 1.5, 0.28, 0, 0.6), layer('sine', 392, 784, 1.7, 0.2, 0.1, 0.6), layer('noise', 600, 3600, 1.4, 0.16, 0, 0.6)],
  portalEnter: [layer('sine', 523, 1046, 1.8, 0.26, 0, 0.6), layer('noise', 900, 6200, 1.8, 0.26, 0, 0.7)],
  cityReveal: [layer('sine', 110, 55, 2.4, 0.5), layer('noise', 1800, 900, 2.6, 0.16, 0, 0.4), layer('triangle', 147, 139, 2.2, 0.16)], // 빛이 걷히고 빗소리가 밀려온다
  riftOpen: [crack('noise', 6400, 300, 0.7, 0.7), crack('sine', 62, 30, 1.6, 1), layer('triangle', 1760, 220, 1.3, 0.2), layer('sine', 330, 311, 2.4, 0.16, 0.3)],
  riftPulse: [layer('sine', 49, 46, 1.4, 0.7), layer('triangle', 620, 640, 0.07, 0.2, 0.2), layer('triangle', 470, 480, 0.09, 0.2, 0.75)], // 다시 움직이는 초침
  rest: [layer('sine', 392, 392, 0.5, 0.2), layer('sine', 587, 587, 0.6, 0.2, 0.12), layer('sine', 784, 784, 0.9, 0.18, 0.24)],
  open: [layer('triangle', 420, 560, 0.07, 0.16)]
};
