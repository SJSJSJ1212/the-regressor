// 대상을 부드럽게 따라가는 카메라. 바라보는 방향을 조금 더 넓게 보여준다.
class Camera {
  constructor(viewW, viewH) {
    this.w = viewW; this.h = viewH;
    this.x = this.y = this.prevX = this.prevY = 0;
    this.look = 0;
    this.lookAhead = 110;  // 앞쪽을 더 보여주는 거리(px)
    this.followRate = 6;   // 클수록 빠르게 따라감
    this.shake = new CameraShake();
    this.lookRate = 2.5;   // 방향을 바꿀 때 화면이 넘어가는 빠르기
  }
  goal(target, map) {
    return {
      x: clamp(target.x + target.w / 2 + this.look - this.w / 2, 0, Math.max(0, map.width - this.w)),
      y: clamp(target.y + target.h / 2 - this.h * 0.58, 0, Math.max(0, map.height - this.h))
    };
  }
  update(target, map, dt) {
    this.prevX = this.x; this.prevY = this.y;
    this.look = lerp(this.look, target.facing * this.lookAhead, damp(this.lookRate, dt));
    const g = this.goal(target, map);
    this.x = lerp(this.x, g.x, damp(this.followRate, dt));
    this.y = lerp(this.y, g.y, damp(this.followRate, dt));
  }
  // 시작/회귀처럼 순간이동할 때 즉시 맞춘다
  snap(target, map) {
    this.look = target.facing * this.lookAhead;
    const g = this.goal(target, map);
    this.x = this.prevX = g.x;
    this.y = this.prevY = g.y;
  }
}

// 화면 흔들림. 히트스톱과 슬로우모션 중에도 멈추지 않도록 실제 시간으로 움직인다.
// 두 가지를 더한다: 사방으로 떠는 흔들림(power)과, 때린 방향으로 한 번 밀렸다 돌아오는 반동(kick)
class CameraShake {
  constructor() { this.fade = 11; this.clear(); } // fade: 클수록 빨리 잦아든다
  clear() { this.power = this.kickX = this.kickY = this.time = 0; }
  // power: 세기(px). 이미 더 세게 흔들리고 있으면 그대로 둔다. (dirX, dirY): 반동의 방향
  add(power, dirX = 0, dirY = 0) {
    if (!(power >= this.power)) return;
    this.power = power; this.kickX = dirX * power; this.kickY = dirY * power;
    this.time = 0;
  }
  update(real) {
    this.time += real;
    const left = 1 - damp(this.fade, real);
    this.power *= left; this.kickX *= left; this.kickY *= left;
    if (this.power < 0.3) this.clear();
  }
  get x() { return this.power * 0.45 * Math.sin(this.time * 97 + 0.6) + this.kickX * Math.cos(this.time * 42); }
  get y() { return this.power * 0.45 * Math.sin(this.time * 83 + 2.1) + this.kickY * Math.cos(this.time * 42); }
  // 흔들린 화면 위치. 맵 끝에서는 밖이 보이지 않게 안쪽으로 되튕긴다
  static within(at, offset, max) {
    const v = at + offset;
    return clamp(v < 0 ? -v : v > max ? 2 * max - v : v, 0, Math.max(0, max));
  }
}
