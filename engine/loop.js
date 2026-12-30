// 고정 간격 게임 루프.
// 모니터 주사율과 상관없이 항상 1/120초씩 계산하므로 점프 높이와 판정이 모든 PC에서 같다.
class GameLoop {
  // timeScale: 지금의 시간 배율을 돌려주는 함수 (0.4면 게임이 0.4배속)
  constructor(update, render, timeScale = () => 1) {
    this.step = 1 / 120;
    this.update = update;
    this.render = render;
    this.timeScale = timeScale;
    this.accumulator = 0;
    this.last = null;
  }
  // 지난 시간(초)만큼 업데이트하고 한 번 그린다
  advance(seconds) {
    this.accumulator += Math.min(seconds, 0.1); // 긴 멈춤 뒤에 계산이 몰리는 것 방지
    // 느려질 때도 한 번에 계산하는 간격은 같다. 대신 한 번에 드는 실제 시간이 길어진다
    let cost = this.step / this.timeScale();
    while (this.accumulator >= cost) {
      this.accumulator -= cost;
      this.update(this.step);
      cost = this.step / this.timeScale();
    }
    // 0~1: 직전 상태와 현재 상태 사이의 위치. 화면을 부드럽게 그리는 데 쓴다
    this.render(this.accumulator / cost);
  }
  start() {
    const frame = time => {
      if (this.last !== null) this.advance((time - this.last) / 1000);
      this.last = time;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

// 자주 쓰는 계산
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
// 프레임 간격이 달라도 같은 속도로 목표에 다가가는 비율
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
