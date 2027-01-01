// 게임 전체의 시간을 잠시 늦춘다. 시간은 모두 실제 초 기준이다.
class SlowMotion {
  constructor() { this.clear(); }
  clear() { this.scale = this.depth = 1; this.left = this.ease = 0; this.quiet = false; }
  get active() { return this.left > 0; }
  // ease: 끝나기 전 이 시간(초) 동안 서서히 원래 속도로 돌아온다
  // quiet: 화면 가장자리의 푸른 표시를 켜지 않는다 (예측이나 위빙과 헷갈리지 않게)
  start({ scale, seconds, ease = 0, quiet = false }) { // 이미 느린 중이면 더 강하고 긴 쪽을 따른다
    this.quiet = quiet && (!this.active || this.quiet);
    this.scale = this.depth = Math.min(this.scale, scale);
    if (seconds >= this.left) this.ease = ease;
    this.left = Math.max(this.left, seconds);
  }
  // 게임 시간 dt가 지나는 동안 흐른 실제 시간을 돌려준다
  tick(dt) {
    const real = dt / this.scale;
    if (this.active && (this.left -= real) <= 0) this.clear();
    else if (this.left < this.ease) this.scale = lerp(1, this.depth, this.left / this.ease);
    return real;
  }
}
