// 두 번째 보스 '기생목'의 공격 데이터. 형식은 attacks.js와 같고, 촉수에만 쓰는 값이 세 가지 더 있다 (움직임은 enemy.js).
//   sprout  무기를 옮기지 않고 그 자리에서 돋아난다. 'body' 몸통에서, 'ground' 땅을 뚫고
//   root    { min, max } 공격을 시작할 때 본 플레이어의 자리를 x의 0으로 삼는다 (몸에서 min~max 안쪽). 그 뒤에 움직이면 빗나간다
//   turns   촉수는 사방에 있어서 플레이어가 있는 쪽을 보고 시작한다
//   beat    { at 몇 번째 촉수인지, of 모두 몇 개인지, next 다음 촉수들의 종류 } 그림에만 쓴다: 남은 촉수가 미리 고개를 들어 몇 번 찌를지 알려준다
//
// 박자의 규칙 (tests/run.js가 지킨다)
//   1. 연속 공격은 예고된 박자 그대로 나온다. 무작위는 어떤 공격을 고르는지에만 있다
//   2. 닿는 순간끼리의 간격은 BEAT_GAP 이상이다. 회피를 한 번씩만 눌러도 모두 흘릴 수 있다
//   3. 금빛은 앞에서 오는 촉수, 붉은빛은 등 뒤, 발밑, 붙잡기. 붉은 것은 회피로만 피한다
const BEAT_GAP = 0.44;
const VINE_TIME = 0.1; // 촉수가 뻗는 시간. 모든 찌르기가 같아서 박자만 외우면 된다

// 촉수 하나가 찌르는 모양
const VINE = {
  front: (y = -58) => ({ kind: 'line', sprout: 'body', clips: { ready: 'stabReady', strike: 'stabStrike' },
    ready: { x: 10, y: y - 6, angle: FRONT, length: 62 },
    path: [{ at: 0, x: 10, y: y - 6, angle: FRONT, length: 62 }, { at: 1, x: 34, y, angle: FRONT, length: 396 }] }),
  // 등 뒤의 땅에서 솟아 몸 쪽으로 찌른다
  back: (y = -56) => ({ kind: 'line', sprout: 'ground', root: { min: -460, max: 520 }, fromBehind: true, canParry: false, canGuard: false, clips: { ready: 'callReady', strike: 'callStrike' },
    ready: { x: 178, y, angle: FRONT, length: -24 },
    path: [{ at: 0, x: 178, y, angle: FRONT, length: -24 }, { at: 1, x: 168, y, angle: FRONT, length: -225 }] }),
  // 발밑에서 똑바로 솟는다
  under: () => ({ kind: 'rise', sprout: 'ground', root: { min: -520, max: 520 }, canParry: false, canGuard: false, clips: { ready: 'callReady', strike: 'callStrike' },
    ready: { x: 0, y: -2, angle: Math.PI, length: 10 },
    path: [{ at: 0, x: 0, y: -2, angle: Math.PI, length: 10 }, { at: 1, x: 0, y: -2, angle: Math.PI, length: 168 }] })
};

// 촉수 여러 개가 정해진 박자로 이어지는 공격을 만든다
//   beats [[준비 시간, 모양, 높이], ...]   last 마지막 촉수에만 쓰는 값. 마지막은 더 아프고, 그 뒤에 빈틈이 열린다
function vineString(id, name, beats, { range = { min: 0, max: 395 }, recovery = 1.35, damage = 1, last = {} } = {}) {
  return beats.reduceRight((follow, [windup, shape, y], i) => {
    const end = i === beats.length - 1;
    return { id, name, direction: 'both', turns: true, range, windup, active: VINE_TIME, recovery: end ? recovery : 0.5, radius: 8, canStep: false,
      damage: damage * (end ? 1.25 : 1), force: { pierce: 1, blunt: 0.15 }, stun: end ? 'medium' : 'light', posture: end ? 26 : 16, hitStop: end ? 0.07 : 0.05, superArmor: true, hardness: 1,
      ...VINE[shape](y), beat: { at: i, of: beats.length, next: beats.slice(i + 1).map(b => b[1]) }, ...(end ? last : { follow }) };
  }, null);
}

Object.assign(ATTACKS, {
  // ── 1페이즈: 박자를 배운다. 촉수의 수가 곧 찌르는 횟수다. 배우는 동안의 실수는 덜 아프고, 페이즈가 오를수록 아파진다 ──
  vineThrust: vineString('vineThrust', '촉수 찌르기', [[0.78, 'front', -58]], { recovery: 1.4, damage: 0.95, last: { canStep: true } }), // 밟고 넘을 수 있는 하나뿐인 촉수
  vineTwin: vineString('vineTwin', '두 갈래 찌르기', [[0.66, 'front', -64], [0.5, 'front', -50]], { damage: 0.72 }),
  vineTriple: vineString('vineTriple', '세 갈래 찌르기', [[0.66, 'front', -64], [0.46, 'front', -50], [0.46, 'front', -60]], { damage: 0.72 }),
  vineQuad: vineString('vineQuad', '네 갈래 찌르기', [[0.66, 'front', -64], [0.42, 'front', -50], [0.42, 'front', -60], [0.66, 'front', -56]], { recovery: 1.5, damage: 0.72 }), // 셋, 그리고 한 박자 쉬고 하나
  vineCross: vineString('vineCross', '앞뒤 찌르기', [[0.72, 'front', -60], [0.6, 'back'], [0.56, 'front', -54], [0.6, 'back']], { range: { min: 60, max: 395 }, recovery: 1.45, damage: 0.8 }), // 앞, 뒤, 앞, 뒤

  // ── 2페이즈: 촉수마다 박자가 다르다. 리듬을 외운다 ──
  vineRhythm: vineString('vineRhythm', '엇박 찌르기', [[0.58, 'front', -62], [0.36, 'front', -50], [0.64, 'front', -58], [0.36, 'front', -64], [0.36, 'front', -52], [0.66, 'under']], { recovery: 1.5, damage: 0.85 }), // 둘, 셋, 그리고 발밑
  vineWaltz: vineString('vineWaltz', '세 박자 찌르기', [[0.58, 'front', -60], [0.38, 'front', -52], [0.38, 'front', -62], [0.62, 'back'], [0.47, 'front', -52], [0.38, 'front', -62]], { range: { min: 40, max: 395 }, recovery: 1.5, damage: 0.85 }), // 하나둘셋, 하나둘셋
  vineBelow: vineString('vineBelow', '땅속 추적', [[0.72, 'under'], [0.46, 'under'], [0.46, 'under'], [0.62, 'back']], { range: { min: 150, max: 560 }, recovery: 1.3 }), // 멀리 달아난 상대를 따라온다

  // ── 3페이즈: 촉수와 본체가 함께 덤빈다 ──
  vineStorm: vineString('vineStorm', '촉수 난사', [[0.62, 'front', -60], [0.35, 'front', -50], [0.35, 'front', -64], [0.35, 'front', -54], [0.35, 'front', -62], [0.35, 'front', -50], [0.7, 'front', -58]], { recovery: 1.75, damage: 0.9 }), // 여섯 번 같은 박자, 그리고 크게 하나
  treeCharge: { // 뿌리로 땅을 긁다가 몸째로 밀고 들어온다. 피해는 팔이 아니라 몸이 달려오는 힘이라 배율이 크다
    id: 'treeCharge', name: '뿌리 돌진', kind: 'line', windup: 0.85, active: 0.34, recovery: 1.25, canParry: false, canGuard: false, scrape: true,
    direction: 'front', range: { min: 170, max: 640 }, radius: 16, canStep: false,
    damage: 12, force: { pierce: 0.6, blunt: 0.8 }, stun: 'heavy', posture: 36, hitStop: 0.09, superArmor: true, lunge: { x: 300, aim: { min: 110, max: 500, short: 90 } },
    ready: { x: -10, y: -66, angle: FRONT, length: 66 }, clips: { ready: 'chargeReady', strike: 'chargeStrike' },
    path: [{ at: 0, x: -10, y: -66, angle: FRONT, length: 66 }, { at: 1, x: 10, y: -58, angle: FRONT, length: 96 }]
  },
  treeSlam: { // 가장 굵은 가지를 들어 올렸다가 내려찍는다. 점프로는 못 피한다
    id: 'treeSlam', name: '고목 내려찍기', kind: 'overhead', windup: 0.82, active: 0.15, recovery: 1.45,
    direction: 'both', turns: true, range: { min: 0, max: 215 }, radius: 14, canStep: false,
    damage: 1.9, force: { blunt: 1, cut: 0.2 }, stun: 'heavy', posture: 46, hitStop: 0.1, superArmor: true, hardness: 1.2,
    ready: { x: 6, y: -150, angle: 3.5, length: 150 }, clips: { ready: 'slamReady', strike: 'slamStrike' },
    path: [{ at: 0, x: 6, y: -150, angle: 3.5, length: 150 }, { at: 1, x: 36, y: -96, angle: 1.17, length: 210 }]
  },
  thornField: { // 붉은 빛: 몸 양쪽의 땅이 갈라지고 가시가 한꺼번에 솟는다. 위빙하거나 뛰어넘는다
    id: 'thornField', name: '가시밭', kind: 'wide', windup: 0.98, active: 0.07, recovery: 1.4, canParry: false, canGuard: false, sprout: 'ground', field: true, trail: false,
    direction: 'both', range: { min: 0, max: 330 }, radius: 10, canStep: false,
    damage: 4, force: { pierce: 1 }, stun: 'heavy', posture: 40, hitStop: 0.09, superArmor: true,
    ready: { x: -380, y: -2, angle: FRONT, length: 760 }, clips: { ready: 'fieldReady', strike: 'fieldStrike' },
    path: [{ at: 0, x: -380, y: -2, angle: FRONT, length: 760 }, { at: 1, x: -380, y: -62, angle: FRONT, length: 760 }]
  },

  // ── 모든 페이즈: 덩굴 붙잡기. 나올지는 확률이지만, 나올 때의 예고와 박자는 언제나 똑같다 ──
  vineGrab: { // 붉은 빛: 모든 촉수가 멈추고 덩굴 하나가 손처럼 벌어진다. 닿으면 그 자리에서 팔 하나를 잃는다
    id: 'vineGrab', name: '덩굴 붙잡기', kind: 'line', windup: 1.05, active: 0.14, recovery: 1.7, canParry: false, canGuard: false, sprout: 'body', severs: 'arm',
    direction: 'both', turns: true, range: { min: 90, max: 380 }, radius: 13, canStep: false,
    damage: 0.55, force: { cut: 1 }, stun: 'heavy', posture: 20, hitStop: 0.1, superArmor: true,
    ready: { x: -6, y: -60, angle: FRONT, length: 86 }, clips: { ready: 'grabReady', strike: 'grabStrike' },
    path: [{ at: 0, x: -6, y: -60, angle: FRONT, length: 86 }, { at: 1, x: 34, y: -58, angle: FRONT, length: 372 }]
  }
});
