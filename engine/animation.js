// 자세(pose) 애니메이션. 자세는 { 관절이름: 숫자 } 형태라 어떤 캐릭터에도 쓸 수 있다.
// clip = { duration: 초, loop: 반복 여부, gait: 걸음걸이인지(걷기, 달리기), keys: [자세, 자세, ...] }
class Animator {
  constructor(clips, first) {
    this.clips = clips;
    this.fadeTime = 0.09;
    this.name = first;
    this.time = 0;
    this.fade = 1;
    this.pose = this.sample();
    this.from = this.pose;
  }
  // fadeTime: 이전 동작과 섞이는 시간(초). restart: 같은 동작도 처음부터 다시
  // snap: true면 처음에 확 바뀌고 끝에서 부드럽게 멈춘다 (타격, 피격처럼 순간적인 동작)
  play(name, fadeTime = 0.09, restart = false, snap = false) {
    if (name === this.name && !restart) return;
    const before = this.clips[this.name], next = this.clips[name];
    this.fadeTime = Math.max(0.001, fadeTime);
    this.snap = snap;
    this.from = this.pose;
    this.name = name;
    this.time = before.gait && next.gait ? this.time / before.duration % 1 * next.duration : 0; // 걷기와 달리기 사이에서는 내딛던 발을 이어 간다
    this.fade = 0;
  }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  get finished() {
    const clip = this.clips[this.name];
    return !clip.loop && this.time >= clip.duration;
  }
  update(dt, speed = 1) {
    this.time += dt * speed;
    this.fade = Math.min(1, this.fade + dt / this.fadeTime);
    const to = this.sample(), f = this.fade, blend = this.snap ? 1 - (1 - f) ** 3 : f * f * (3 - 2 * f); // 보통은 천천히 시작하고 천천히 끝나게
    this.pose = {};
    for (const k in to) this.pose[k] = lerp(this.from[k], to[k], blend);
  }
  // 현재 시각의 자세를 앞뒤 키 자세 사이의 부드러운 곡선으로 구한다
  sample() {
    const { duration, loop, keys } = this.clips[this.name];
    const n = keys.length;
    const p = loop ? (this.time / duration % 1) * n : Math.min(1, this.time / duration) * (n - 1);
    const i = Math.floor(p), t = p - i;
    const key = j => keys[loop ? (j + n) % n : clamp(j, 0, n - 1)];
    const [a, b, c, d] = [key(i - 1), key(i), key(i + 1), key(i + 2)];
    const out = {};
    for (const k in b) {
      out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
        + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    }
    return out;
  }
}
