// 대상을 부드럽게 따라가는 카메라. 바라보는 방향을 조금 더 넓게 보여준다.
class Camera {
  constructor(viewW, viewH) {
    this.w = viewW; this.h = viewH;
    this.x = this.y = this.prevX = this.prevY = 0;
    this.look = 0;
    this.lookAhead = 110;  // 앞쪽을 더 보여주는 거리(px)
    this.followRate = 6;   // 클수록 빠르게 따라감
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
