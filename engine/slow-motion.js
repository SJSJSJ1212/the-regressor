// 게임 전체의 시간을 잠시 늦춘다. 시간은 모두 실제 초 기준이다.
// 공격이 닿기 직전에 타이밍을 알아보게 하는 데만 쓴다. 타격감은 히트스톱(engine/impact.js)이 맡는다
class SlowMotion {
  constructor(storage = null) { // 끄고 켠 것을 기억한다
    this.storage = storage;
    try { this.off = storage?.getItem('regressor.slow-off') === '1'; } catch { this.off = false; }
    this.clear();
  }
  clear() { this.scale = 1; this.left = 0; }
  get active() { return this.left > 0; }
  toggle() {
    this.off = !this.off;
    if (this.off) this.clear();
    try { this.storage?.setItem('regressor.slow-off', this.off ? '1' : '0'); } catch { /* 이번 실행 동안만 */ }
  }
  start({ scale, seconds }) { // 이미 느린 중이면 더 강하고 긴 쪽을 따른다
    if (this.off) return;
    this.scale = Math.min(this.scale, scale);
    this.left = Math.max(this.left, seconds);
  }
  // 게임 시간 dt가 지나는 동안 흐른 실제 시간을 돌려준다
  tick(dt) {
    const real = dt / this.scale;
    if (this.active && (this.left -= real) <= 0) this.clear();
    return real;
  }
}
