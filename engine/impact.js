// 타격의 규칙: 경직, 자세, 히트스톱. 플레이어와 적이 똑같이 쓴다.
// 공격 데이터가 적지 않은 값은 ATTACK_DEFAULTS를 쓴다. 단계 표시(mark)는 준비 0~1, 휘두르기 1~2, 빈틈 2~3이다
const ATTACK_DEFAULTS = {
  damage: 1,          // 공격력 배율. 무기의 power에 곱한다
  force: { cut: 1 },  // 무기의 힘을 쓰는 방법 { cut 베기, pierce 찌르기, blunt 때리기 } (engine/damage.js)
  stun: 'light',      // 경직 강도 (HIT_STUN)
  posture: 10,        // 자세 피해량
  hitStop: 0.03,      // 맞은 순간 멈추는 시간(초)
  punch: 1,           // 타격감 배율. 화면 흔들림, 히트스톱, 밀려나는 몸에 곱한다. 1보다 크면 마무리 일격이다
  bleed: 1,           // 출혈 배율. 같은 상처라도 이만큼 피가 더 흐른다
  superArmor: false,  // true면 준비와 휘두르기 중에 맞아도 끊기지 않는다. 피해는 그대로 받는다
  hardness: 1,        // 무기 강도 배율. 무기끼리 부딪칠 때 무기의 hardness에 곱한다
  severs: null,       // 부위의 종류('arm', 'leg'). 적으면 그 부위 하나에 맞고 반드시 잘린다. 몸의 저항과 상관없다
  cancel: {}          // 캔슬 가능 구간 { parry, weave, jump, dash: [[시작, 끝], ...] }. 단위는 mark
};
const attackValue = (attack, key) => attack[key] ?? ATTACK_DEFAULTS[key];

// 경직 강도마다 휘청이는 시간(초). 맞는 쪽의 회복 속도(recoverySpeed)로 나눈다. 뼈가 부러지면 heavy가 된다
const HIT_STUN = { light: 0.4, medium: 0.55, heavy: 0.8, crush: 0.95 }; // crush: 연타의 끝을 내는 한 방
const stunTime = (blow, wound, physique) => Math.max(HIT_STUN[attackValue(blow.attack, 'stun')], wound.fractured ? HIT_STUN.heavy : 0) / physique.recoverySpeed;

// 연속 공격의 한 대를 맞았을 때의 경직. 다음 타가 휘둘러지기 CHAIN_GRACE초 전에는 풀려서, 한 번의 실수가 피할 수 없는 연타가 되지 않는다
const CHAIN_GRACE = 0.16;
const chainStun = (attack, stun) => attack.follow ? Math.min(stun, Math.max(0.12, attack.follow.windup - CHAIN_GRACE)) : stun;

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

// 타격감: 공격 데이터 하나에서 멈추는 시간, 화면 흔들림, 이펙트와 소리의 크기를 함께 정한다.
// 무게(weight 0~1)는 hitStop에서 나온다. 그래서 공격의 hitStop만 늘려도 흔들림, 이펙트, 소리가 같이 묵직해진다
//   edge 상처의 모양: cut 베기, pierce 찌르기, blunt 때리기 (force에서 가장 큰 것. 날이 있는 무기는 묵직해도 베는 느낌이 나도록 때리기는 덜 친다)   shake 화면 흔들림(px). 공격에 직접 적을 수도 있다
const HitFeel = {
  light: 0.03, heavy: 0.11, // 무게 0과 1이 되는 hitStop(초)
  of(attack) {
    const hitStop = attackValue(attack, 'hitStop'), punch = attackValue(attack, 'punch'), force = attackValue(attack, 'force');
    const weight = clamp((hitStop - this.light) / (this.heavy - this.light), 0, 1);
    const part = k => (force[k] ?? 0) * (k === 'blunt' ? 0.7 : 1), edge = ['cut', 'pierce', 'blunt'].reduce((best, k) => part(k) > part(best) ? k : best);
    return { edge, weight, hitStop, punch, shake: (attack.shake ?? 2.5 + 7.5 * weight) * punch };
  }
};

// 히트스톱: 맞은 순간 게임이 아주 잠깐 멈춘다. 시간은 실제 초. 멈춘 동안 맞은 쪽(target)은 제자리에서 떤다
class HitStop {
  constructor() { this.clear(); }
  get active() { return this.left > 0; }
  start(seconds = 0, target = null) {
    if (target && seconds >= this.left) this.target = target;
    if (seconds > this.left) this.left = this.length = seconds;
  }
  tick(real) { this.left -= real; }
  release(left = 0.02) { this.left = Math.min(this.left, left); } // 남은 멈춤을 이 시간까지 줄인다 (회피와 막기가 바로 나가게)
  clear() { this.left = this.length = 0; this.target = null; }
  // 그림을 옆으로 미는 거리(px). 오래 멈추는 강한 타격일수록 크게 떨고 점점 잦아든다
  jolt(who) {
    if (!this.active || who !== this.target) return 0;
    const size = 2 + 40 * this.length;
    return (Math.floor(this.left * 60) % 2 ? 1 : -1) * size * this.left / this.length;
  }
}
