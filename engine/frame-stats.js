// 최근 프레임들의 시간(ms)을 기록해 평균 FPS와 가장 느렸던 프레임을 알려준다. F3 성능 표시가 쓴다.
// 고정 크기 배열을 돌려 쓰므로 오래 켜 둬도 메모리가 늘지 않는다
class FrameStats {
  constructor(size = 120) {
    this.times = new Float32Array(size);
    this.count = 0; // 기록된 개수 (최대 size)
    this.next = 0;  // 다음에 쓸 자리
  }
  push(ms) {
    this.times[this.next] = ms;
    this.next = (this.next + 1) % this.times.length;
    this.count = Math.min(this.count + 1, this.times.length);
  }
  get average() {
    let sum = 0;
    for (let i = 0; i < this.count; i++) sum += this.times[i];
    return this.count ? sum / this.count : 0;
  }
  get worst() {
    let max = 0;
    for (let i = 0; i < this.count; i++) max = Math.max(max, this.times[i]);
    return max;
  }
  get fps() { return this.average > 0 ? 1000 / this.average : 0; }
}
