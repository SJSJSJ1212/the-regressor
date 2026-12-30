// 공격 밟기: 휘두르는 무기의 윗면을 발판처럼 밟는다. 어떤 적의 공격이든 데이터만 있으면 된다.
//   canStep: true        밟을 수 있는 공격 (없거나 false면 밟을 수 없음)
//   stepCollider: {...}  (선택) 밟기 판정을 따로 정할 때. 생략한 값은 아래 기본값을 쓴다
const AttackStep = {
  defaults: {
    from: 0.2, to: 1,  // 무기의 어느 부분을 밟을 수 있는지 (0 손잡이 ~ 1 끝)
    lift: 0,           // 발판 높이를 위로 올리는 정도(px)
    depth: 12,         // 발이 윗면보다 이만큼 내려가 있어도 인정(px)
    grace: 0.12        // 휘두른 뒤 무기가 뻗어 있는 동안 더 밟을 수 있는 시간(초)
  },
  collider(attack) { return { ...this.defaults, ...attack.stepCollider }; },

  // 지금 밟을 수 있는 선분. 없으면 null
  surface(action, origin, facing) {
    const a = action && action.attack;
    if (!a || !a.canStep || action.landed || action.phase === 'windup') return null;
    const c = this.collider(a), after = action.time - a.windup - a.active;
    if (after > c.grace) return null;
    const s = Combat.segment(Combat.pathAt(a, after > 0 ? 1 : action.progress), origin, facing);
    const at = t => ({ x: lerp(s.x1, s.x2, t), y: lerp(s.y1, s.y2, t) - a.radius - c.lift });
    return { a: at(c.from), b: at(c.to), depth: c.depth };
  },
  // 떨어지던 발이 윗면에 닿았는지. body.prevY = 직전 위치
  lands(body, surface) {
    if (!surface || body.grounded || body.vy <= 0) return false;
    let { a, b } = surface;
    if (a.x > b.x) [a, b] = [b, a];
    if (body.x + body.w < a.x || body.x > b.x) return false;
    const x = clamp(body.x + body.w / 2, a.x, b.x);
    const y = a.x === b.x ? a.y : lerp(a.y, b.y, (x - a.x) / (b.x - a.x));
    return body.y + body.h >= y && body.prevY + body.h <= y + surface.depth;
  }
};
