// 타격의 규칙: 경직, 자세, 히트스톱. 플레이어와 적이 똑같이 쓴다.
// 공격 데이터가 적지 않은 값은 ATTACK_DEFAULTS를 쓴다. 단계 표시(mark)는 준비 0~1, 휘두르기 1~2, 빈틈 2~3이다
const ATTACK_DEFAULTS = {
  damage: 1,          // 공격력 배율. 무기의 power에 곱한다
  force: { cut: 1 },  // 무기의 힘을 쓰는 방법 { cut 베기, pierce 찌르기, blunt 때리기 } (engine/damage.js)
  stun: 'light',      // 경직 강도 (HIT_STUN)
  posture: 10,        // 자세 피해량
  hitStop: 0.03,      // 맞은 순간 멈추는 시간(초)
  superArmor: false,  // true면 준비와 휘두르기 중에 맞아도 끊기지 않는다. 피해는 그대로 받는다
  hardness: 1,        // 무기 강도 배율. 무기끼리 부딪칠 때 무기의 hardness에 곱한다
  cancel: {}          // 캔슬 가능 구간 { parry, weave, jump, dash: [[시작, 끝], ...] }. 단위는 mark
};
const attackValue = (attack, key) => attack[key] ?? ATTACK_DEFAULTS[key];

// 경직 강도마다 휘청이는 시간(초). 맞는 쪽의 회복 속도(recoverySpeed)로 나눈다. 뼈가 부러지면 heavy가 된다
const HIT_STUN = { light: 0.4, medium: 0.55, heavy: 0.8 };
const stunTime = (blow, wound, physique) => HIT_STUN[wound.fractured ? 'heavy' : attackValue(blow.attack, 'stun')] / physique.recoverySpeed;

// 자세 게이지. 0이 되면 무너져(broken) 큰 경직에 빠진다
//   max 최대치   delay 이만큼 맞지 않으면 회복 시작(초)   recover 초당 회복량   breakTime 무너졌을 때의 경직(초)
class Posture {
  static chainTime = 1.5; // 이 안에 다시 맞으면 연속 공격
  static chainBonus = 0.15; // 연속으로 맞을 때마다 늘어나는 자세 피해 (최대 +60%)
  constructor(options) { this.options = options; this.refill(); }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  refill() { this.left = this.options.max; this.quiet = Infinity; this.chain = 0; }
  get broken() { return this.left <= 0; }
  get ratio() { return this.left / this.options.max; }
  // 자세를 깎는다. 이번에 무너졌으면 true
  hit(amount) {
    if (this.broken || amount <= 0) return false;
    this.chain = this.quiet < Posture.chainTime ? this.chain + 1 : 0;
    this.quiet = 0;
    this.left = Math.max(0, this.left - amount * (1 + Math.min(0.6, this.chain * Posture.chainBonus)));
    return this.broken;
  }
  gain(amount) { if (!this.broken) this.left = Math.min(this.options.max, this.left + amount); }
  update(dt) { // 무너진 자세는 경직이 끝날 때 refill로 돌아온다
    this.quiet += dt;
    if (!this.broken && this.quiet > this.options.delay) this.left = Math.min(this.options.max, this.left + this.options.recover * dt);
  }
}

// 히트스톱: 맞은 순간 게임이 아주 잠깐 멈춘다. 시간은 실제 초
class HitStop {
  constructor() { this.left = 0; }
  get active() { return this.left > 0; }
  start(seconds = 0) { this.left = Math.max(this.left, seconds); }
  tick(real) { this.left -= real; }
  clear() { this.left = 0; }
}
