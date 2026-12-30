// 공격 데이터. 공격을 추가하거나 고칠 때는 이 파일만 수정하면 된다.
//   id, name    기억 데이터에 등록할 이름 (9단계에서 사용)
//   kind        공격 종류
//   windup      준비 시간(초) = 공격이 시작되는 시점. 짧을수록 피하기 어렵다
//   ready       준비 동작에서 무기를 드는 위치      clips  준비/공격 때의 몸동작
//   active      휘두르는 시간(초) = 공격 속도. 이 동안에만 맞는다
//   recovery    공격 뒤의 빈틈(초)
//   direction   'front' 앞쪽만 / 'both' 뒤에 있어도 사용
//   range       적이 이 공격을 고르는 거리(px)
//   canParry, canWeave  false면 패링, 위빙할 수 없다 (생략하면 가능)
//   damage 공격력 배율, force 베기/찌르기/때리기의 비율 (engine/damage.js)
//   stun, posture, hitStop, superArmor, hardness, cancel  타격 데이터 (설명은 engine/impact.js)
//   canStep     true면 위에서 밟을 수 있다 (자세한 설정은 engine/attack-step.js)
//   follow      휘두른 뒤 빈틈 없이 이어지는 다음 공격     below  생명이 이 비율 아래일 때만 쓴다
//   lunge       몸을 던지는 거리 { x, jump 뛰어오르는지, aim { min, max, short } 시작할 때 본 플레이어의 자리까지 거리를 맞춘다 }
//   shot        활처럼 쏘는 공격 { speed, gravityScale, lock 놓기 몇 초 전에 방향이 굳는지, radius }
//   canParry가 false인 공격은 무기가 붉게 빛나 방어도 패링도 안 된다고 알려준다
//   path        공격 궤적. at 0(시작)~1(끝)    radius  실제 피격 판정의 두께
// 무기 위치의 x, y, angle, length 설명은 engine/combat.js 참고
const FRONT = Math.PI / 2;

const ATTACKS = {
  thrust: { // 점프로 넘거나 멀리 물러나서 피한다
    id: 'thrust', name: '찌르기', kind: 'line',
    windup: 0.55, active: 0.13, recovery: 0.75,
    direction: 'front', range: { min: 90, max: 215 }, radius: 8, canStep: true,
    damage: 1, force: { pierce: 1, blunt: 0.2 }, stun: 'medium', posture: 30, hitStop: 0.06, superArmor: true, hardness: 1,
    ready: { x: -45, y: -62, angle: FRONT, length: 110 },
    clips: { ready: 'thrustReady', strike: 'thrustStrike' },
    path: [
      { at: 0, x: -45, y: -62, angle: FRONT, length: 110 },
      { at: 1, x: 50, y: -62, angle: FRONT, length: 185 }
    ]
  },
  slam: { // 높은 곳까지 덮으므로 점프로는 못 피한다. 물러나거나 뒤로 빠진다
    id: 'slam', name: '내려치기', kind: 'overhead',
    windup: 0.7, active: 0.16, recovery: 1.1,
    direction: 'front', range: { min: 0, max: 150 }, radius: 10, canStep: false,
    damage: 1, force: { cut: 0.5, blunt: 0.8 }, stun: 'heavy', posture: 45, hitStop: 0.08, superArmor: true, hardness: 1.1,
    ready: { x: 6, y: -120, angle: 3.6, length: 160 },
    clips: { ready: 'slamReady', strike: 'slamStrike' },
    path: [
      { at: 0, x: 6, y: -120, angle: 3.6, length: 160 },
      { at: 1, x: 26, y: -74, angle: 1.14, length: 165 }
    ]
  },
  sweep: { // 앞뒤를 모두 쓸지만 낮다. 점프로 넘는다
    id: 'sweep', name: '횡베기', kind: 'wide',
    windup: 0.65, active: 0.26, recovery: 0.85,
    direction: 'both', range: { min: 0, max: 190 }, radius: 9, canStep: true,
    damage: 1, force: { cut: 0.8, blunt: 0.3 }, stun: 'medium', posture: 35, hitStop: 0.07, superArmor: true, hardness: 1,
    ready: { x: -8, y: -38, angle: FRONT * 3, length: 200 },
    clips: { ready: 'sweepReady', strike: 'sweepStrike' },
    path: [ // 옆에서 본 회전이라 길이가 -(뒤) → +(앞)로 변한다
      { at: 0, x: -8, y: -38, angle: FRONT, length: -200 },
      { at: 1, x: 10, y: -34, angle: FRONT, length: 240 }
    ]
  },

  // ── 검병 ──
  chop: {
    id: 'chop', name: '내려베기', kind: 'overhead', windup: 0.55, active: 0.12, recovery: 0.8,
    direction: 'front', range: { min: 0, max: 100 }, radius: 8, canStep: false,
    force: { cut: 0.9, blunt: 0.2 }, stun: 'medium', posture: 22, hitStop: 0.05, superArmor: true, lunge: { x: 26 },
    ready: { x: 0, y: -84, angle: 3.7, length: 76 }, clips: { ready: 'highReady', strike: 'highStrike' },
    path: [{ at: 0, x: 0, y: -84, angle: 3.7, length: 76 }, { at: 1, x: 20, y: -52, angle: 1.05, length: 82 }]
  },
  doubleCut: { // 하나, 둘. 같은 박자로 두 번 막는다
    id: 'doubleCut', name: '두 번 베기', kind: 'wide', windup: 0.5, active: 0.12, recovery: 0.4,
    direction: 'front', range: { min: 0, max: 105 }, radius: 8, canStep: false,
    force: { cut: 0.8, blunt: 0.2 }, stun: 'light', posture: 16, hitStop: 0.05, superArmor: true, lunge: { x: 24 },
    ready: { x: -6, y: -58, angle: FRONT, length: -70 }, clips: { ready: 'sideReady', strike: 'sideStrike' },
    path: [{ at: 0, x: -6, y: -58, angle: FRONT, length: -70 }, { at: 1, x: 16, y: -58, angle: FRONT, length: 84 }],
    follow: {
      id: 'doubleCut', name: '두 번 베기', kind: 'overhead', windup: 0.42, active: 0.12, recovery: 0.95,
      direction: 'front', range: { min: 0, max: 105 }, radius: 8, canStep: false,
      force: { cut: 0.9, blunt: 0.2 }, stun: 'medium', posture: 22, hitStop: 0.05, superArmor: true, lunge: { x: 30 },
      ready: { x: 0, y: -84, angle: 3.7, length: 76 }, clips: { ready: 'highReady', strike: 'highStrike' },
      path: [{ at: 0, x: 0, y: -84, angle: 3.7, length: 76 }, { at: 1, x: 20, y: -52, angle: 1.05, length: 82 }]
    }
  },

  // ── 창병 ──
  doubleJab: { // 두 번 찌른다. 위빙을 이어서 흘린다
    id: 'doubleJab', name: '연속 찌르기', kind: 'line', windup: 0.5, active: 0.1, recovery: 0.4,
    direction: 'front', range: { min: 70, max: 205 }, radius: 7, canStep: true,
    force: { pierce: 0.9, blunt: 0.1 }, stun: 'light', posture: 16, hitStop: 0.05, superArmor: true, lunge: { x: 14 },
    ready: { x: -34, y: -58, angle: FRONT, length: 112 }, clips: { ready: 'lineReady', strike: 'lineStrike' },
    path: [{ at: 0, x: -34, y: -58, angle: FRONT, length: 112 }, { at: 1, x: 36, y: -58, angle: FRONT, length: 165 }],
    follow: {
      id: 'doubleJab', name: '연속 찌르기', kind: 'line', windup: 0.3, active: 0.1, recovery: 0.95,
      direction: 'front', range: { min: 70, max: 205 }, radius: 7, canStep: true,
      force: { pierce: 0.9, blunt: 0.1 }, stun: 'medium', posture: 18, hitStop: 0.05, superArmor: true, lunge: { x: 14 },
      ready: { x: -34, y: -62, angle: FRONT, length: 112 }, clips: { ready: 'lineReady', strike: 'lineStrike' },
      path: [{ at: 0, x: -34, y: -62, angle: FRONT, length: 112 }, { at: 1, x: 40, y: -62, angle: FRONT, length: 170 }]
    }
  },
  pierce: { // 붉은 빛: 막을 수 없다
    id: 'pierce', name: '꿰뚫기', kind: 'line', windup: 0.8, active: 0.14, recovery: 1.1, canParry: false, canGuard: false,
    direction: 'front', range: { min: 90, max: 260 }, radius: 9, canStep: true,
    damage: 1.2, force: { pierce: 1, blunt: 0.3 }, stun: 'heavy', posture: 30, hitStop: 0.07, superArmor: true, lunge: { x: 70 },
    ready: { x: -44, y: -56, angle: FRONT, length: 112 }, clips: { ready: 'lineReady', strike: 'lineStrike' },
    path: [{ at: 0, x: -44, y: -56, angle: FRONT, length: 112 }, { at: 1, x: 40, y: -58, angle: FRONT, length: 172 }]
  },
  lowSweep: { // 붙은 상대를 낮게 쓴다
    id: 'lowSweep', name: '발목 쓸기', kind: 'wide', windup: 0.5, active: 0.18, recovery: 0.8,
    direction: 'front', range: { min: 0, max: 95 }, radius: 7, canStep: true,
    damage: 1.4, force: { cut: 0.4, blunt: 0.5 }, stun: 'medium', posture: 20, hitStop: 0.05, superArmor: true,
    ready: { x: 0, y: -40, angle: FRONT, length: -90 }, clips: { ready: 'sideReady', strike: 'sideStrike' },
    path: [{ at: 0, x: 0, y: -40, angle: FRONT, length: -90 }, { at: 1, x: 8, y: -24, angle: FRONT, length: 125 }]
  },

  // ── 궁수 ──
  shoot: {
    id: 'shoot', name: '화살', kind: 'shot', windup: 0.95, active: 0.04, recovery: 0.5,
    direction: 'front', range: { min: 120, max: 760 }, radius: 5, canStep: false,
    force: { pierce: 0.8, blunt: 0.1 }, stun: 'light', posture: 14, hitStop: 0.05, superArmor: false,
    shot: { speed: 900, gravityScale: 0.28, lock: 0.18 },
    ready: { x: 20, y: -64, angle: FRONT, length: 34 }, clips: { ready: 'aim', strike: 'loose' },
    path: [{ at: 0, x: 20, y: -64, angle: FRONT, length: 34 }, { at: 1, x: 62, y: -64, angle: FRONT, length: 34 }]
  },
  bowBash: {
    id: 'bowBash', name: '활로 치기', kind: 'wide', windup: 0.5, active: 0.12, recovery: 0.9,
    direction: 'front', range: { min: 0, max: 80 }, radius: 8, canStep: false,
    damage: 0.8, force: { blunt: 0.8 }, stun: 'medium', posture: 18, hitStop: 0.05, superArmor: false,
    ready: { x: 0, y: -76, angle: 3.4, length: 40 }, clips: { ready: 'highReady', strike: 'highStrike' },
    path: [{ at: 0, x: 0, y: -76, angle: 3.4, length: 50 }, { at: 1, x: 22, y: -54, angle: 1.1, length: 52 }]
  },

  // ── 첫 번째 보스: 자정의 문지기 ──
  bossCleave: { // 강공격: 느리지만 아프다. 패링하면 크게 무너진다
    id: 'bossCleave', name: '자정 내려치기', kind: 'overhead', windup: 0.85, active: 0.16, recovery: 1.15,
    direction: 'front', range: { min: 0, max: 190 }, radius: 11, canStep: false,
    force: { cut: 0.6, blunt: 0.7 }, stun: 'heavy', posture: 40, hitStop: 0.08, superArmor: true, hardness: 1.1, lunge: { x: 40 },
    ready: { x: 4, y: -146, angle: 3.6, length: 170 }, clips: { ready: 'slamReady', strike: 'slamStrike' },
    path: [{ at: 0, x: 4, y: -146, angle: 3.6, length: 170 }, { at: 1, x: 30, y: -86, angle: 1.12, length: 185 }]
  },
  bossFlurry: { // 연속 베기: 박자에 맞춰 세 번 막거나, 위빙을 세 번 잇는다
    id: 'bossFlurry', name: '초침 연격', kind: 'wide', windup: 0.6, active: 0.14, recovery: 0.4,
    direction: 'front', range: { min: 0, max: 200 }, radius: 10, canStep: false,
    damage: 0.7, force: { cut: 0.8, blunt: 0.3 }, stun: 'light', posture: 18, hitStop: 0.05, superArmor: true, lunge: { x: 40 },
    ready: { x: -10, y: -76, angle: FRONT, length: -150 }, clips: { ready: 'sweepReady', strike: 'sweepStrike' },
    path: [{ at: 0, x: -10, y: -76, angle: FRONT, length: -150 }, { at: 1, x: 24, y: -66, angle: FRONT, length: 180 }],
    follow: {
      id: 'bossFlurry', name: '초침 연격', kind: 'overhead', windup: 0.38, active: 0.14, recovery: 0.4,
      direction: 'front', range: { min: 0, max: 200 }, radius: 10, canStep: false,
      damage: 0.7, force: { cut: 0.8, blunt: 0.3 }, stun: 'light', posture: 18, hitStop: 0.05, superArmor: true, lunge: { x: 46 },
      ready: { x: 4, y: -140, angle: 3.4, length: 160 }, clips: { ready: 'slamReady', strike: 'slamStrike' },
      path: [{ at: 0, x: 4, y: -140, angle: 3.4, length: 160 }, { at: 1, x: 28, y: -84, angle: 1.15, length: 175 }],
      follow: {
        id: 'bossFlurry', name: '초침 연격', kind: 'line', windup: 0.46, active: 0.13, recovery: 1.1,
        direction: 'front', range: { min: 0, max: 200 }, radius: 10, canStep: true,
        damage: 0.9, force: { pierce: 0.9, blunt: 0.3 }, stun: 'medium', posture: 28, hitStop: 0.06, superArmor: true, lunge: { x: 50 },
        ready: { x: -54, y: -68, angle: FRONT, length: 135 }, clips: { ready: 'thrustReady', strike: 'thrustStrike' },
        path: [{ at: 0, x: -54, y: -68, angle: FRONT, length: 135 }, { at: 1, x: 56, y: -64, angle: FRONT, length: 200 }]
      }
    }
  },
  bossCharge: { // 돌진: 멀리 있어도 안전하지 않다. 위빙, 점프로 밟기, 패링
    id: 'bossCharge', name: '시침 돌진', kind: 'line', windup: 0.75, active: 0.34, recovery: 1.05,
    direction: 'front', range: { min: 210, max: 620 }, radius: 10, canStep: true,
    damage: 2.2, force: { pierce: 1, blunt: 0.4 }, stun: 'heavy', posture: 34, hitStop: 0.07, superArmor: true, lunge: { x: 300, aim: { min: 160, max: 460, short: 120 } },
    ready: { x: -54, y: -64, angle: FRONT, length: 135 }, clips: { ready: 'thrustReady', strike: 'thrustStrike' },
    path: [{ at: 0, x: -20, y: -64, angle: FRONT, length: 150 }, { at: 1, x: 56, y: -62, angle: FRONT, length: 195 }]
  },
  bossLeap: { // 점프 공격: 뛰어오를 때 본 자리에 떨어진다. 움직이면 빗나간다
    id: 'bossLeap', name: '종탑 낙하', kind: 'overhead', windup: 0.6, active: 0.62, recovery: 1.2, below: 0.75,
    direction: 'front', range: { min: 170, max: 560 }, radius: 12, canStep: false,
    damage: 1.6, force: { cut: 0.6, blunt: 0.9 }, stun: 'heavy', posture: 45, hitStop: 0.09, superArmor: true, lunge: { x: 260, jump: true, aim: { min: 80, max: 460, short: 95 } },
    ready: { x: 4, y: -140, angle: 3.5, length: 165 }, clips: { ready: 'slamReady', strike: 'slamStrike' },
    path: [{ at: 0, x: 4, y: -146, angle: 3.5, length: 165 }, { at: 0.72, x: 4, y: -146, angle: 3.7, length: 165 }, { at: 1, x: 30, y: -80, angle: 1.1, length: 185 }]
  },
  bossReap: { // 붉은 빛: 막을 수 없다. 위빙하거나 밟고 넘는다
    id: 'bossReap', name: '시간 거두기', kind: 'wide', windup: 0.95, active: 0.24, recovery: 1.2, canParry: false, canGuard: false,
    direction: 'both', range: { min: 0, max: 210 }, radius: 11, canStep: true,
    damage: 0.9, force: { cut: 0.9, blunt: 0.4 }, stun: 'heavy', posture: 40, hitStop: 0.08, superArmor: true,
    ready: { x: -8, y: -46, angle: FRONT * 3, length: 210 }, clips: { ready: 'sweepReady', strike: 'sweepStrike' },
    path: [{ at: 0, x: -8, y: -46, angle: FRONT, length: -210 }, { at: 1, x: 14, y: -42, angle: FRONT, length: 255 }]
  }
};
