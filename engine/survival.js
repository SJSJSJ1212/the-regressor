// 생존 방식: 공격에 맞았을 때 무슨 일이 생기는지. 캐릭터의 survival.system으로 하나를 고른다.
//   'regression' 한 번 맞으면 죽고, 세이브 포인트로 회귀한다
//   'health'     체력 { max }. 공격의 damage(생략하면 1)만큼 줄고 0이 되면 쓰러진다
//   'bodyParts'  부위 파괴 { order, effects }. 맞을 때마다 order 순서대로 몸이 망가진다
//   'oneHit'     한 번 맞으면 죽고, 회귀도 없다
// 새 방식은 SURVIVAL_SYSTEMS에 추가하면 엔진 수정 없이 캐릭터가 고를 수 있다.

// 부위 상태. part는 못 쓰게 된 부위이고, Normal(멀쩡함)은 아무 부위도 다치지 않은 상태다
const BODY_STATES = {
  LeftArmDisabled: { part: 'leftArm', name: '왼팔 사용 불가' },
  LeftLegDisabled: { part: 'leftLeg', name: '왼쪽 다리 사용 불가' },
  RightArmDisabled: { part: 'rightArm', name: '오른팔 사용 불가' },
  RightLegDisabled: { part: 'rightLeg', name: '오른쪽 다리 사용 불가' },
  Defeated: { part: null, name: '전투 불능' }
};

// 모든 생존 방식의 공통 형식. hit()은 { fatal 쓰러졌는지, text 알릴 말 }을 돌려준다
class Survival {
  constructor(options) { this.options = options; }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  hit() { return { fatal: true }; }
  // 지금 몸 상태가 행동에 주는 영향 (형식은 BodyParts 참고). 없으면 빈 목록
  get effects() { return []; }
  blocks(action) { return this.effects.some(e => e.blocks?.includes(action)); }
  get moveScale() { return this.effects.reduce((scale, e) => scale * (e.moveScale ?? 1), 1); }
  clip(name) { return this.effects.reduce((now, e) => e.clips?.[name] ?? now, name); } // 나중에 다친 부위가 우선
  get moveset() { return this.effects.reduce((now, e) => e.moveset ?? now, null); }
  static problem() { return null; } // 데이터가 잘못됐으면 이유
}

class Health extends Survival {
  constructor(options) { super(options); this.left = options.max; }
  hit(damage) {
    this.left = Math.max(0, this.left - damage);
    return { fatal: this.left === 0 };
  }
  static problem({ max }) { return max > 0 ? null : '체력(survival.max)이 필요합니다'; }
}

// effects: { 부위상태: { moveScale 이동 속도 비율, blocks 못 하는 행동 목록, clips { 원래 동작: 바꿀 동작 }, moveset 바꿀 콤보 } }
class BodyParts extends Survival {
  constructor(options) { super(options); this.damaged = 0; }
  hit() {
    this.damaged = Math.min(this.damaged + 1, this.options.order.length);
    return { fatal: this.state === 'Defeated', text: BODY_STATES[this.state].name };
  }
  get history() { return this.options.order.slice(0, this.damaged); } // 지금까지 겪은 부위 상태
  get state() { return this.history.at(-1) ?? 'Normal'; }
  isDisabled(part) { return this.history.some(s => BODY_STATES[s].part === part); }
  get effects() { return this.history.map(s => this.options.effects?.[s]).filter(Boolean); }
  static problem({ order, effects = {} }) {
    if (!order?.length || order.at(-1) !== 'Defeated') return "부위 파괴 순서(survival.order)는 'Defeated'로 끝나야 합니다";
    const unknown = [...order, ...Object.keys(effects)].find(s => !BODY_STATES[s]);
    return unknown ? `없는 부위 상태 '${unknown}'` : null;
  }
}

// grants: 이 방식을 고르면 함께 생기는 고유 능력
const SURVIVAL_SYSTEMS = {
  oneHit: { type: Survival },
  regression: { type: Survival, grants: { regression: true } },
  health: { type: Health },
  bodyParts: { type: BodyParts }
};
