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
  }
};
