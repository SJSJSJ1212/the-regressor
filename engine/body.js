// 질량을 가진 몸. 플레이어, 적, 떨어진 무기가 같은 규칙으로 움직인다.
//   body.mass    몸의 질량. 들고 있는 무기(body.arms)의 질량이 더해진다
//   motion       몸이 낼 수 있는 힘 { drive 가속, brake 멈춤, turn 방향 전환, air 공중 조작, glide 공중에서 손을 뗐을 때 }
// 가속도 = 힘 / 질량. 그래서 무거울수록 늦게 출발하고 늦게 멈춘다.
const Body = {
  mass(body) { return body.mass + (body.arms?.held?.mass ?? 0); },
  momentum(body) { return this.mass(body) * body.vx; },
  // 충격량(질량 × 속도)을 받는다. 같은 충격도 무거운 몸은 덜 밀린다
  push(body, jx, jy = 0) {
    const m = this.mass(body);
    body.vx += jx / m; body.vy += jy / m;
  },
  // 원하는 속도(want)를 향해 힘을 준다
  drive(body, want, motion, dt) {
    const v = body.vx, against = want * v < 0, slower = Math.abs(want) < Math.abs(v);
    const force = !body.grounded ? (want ? motion.air : motion.glide)
      : against ? motion.turn : slower ? motion.brake : motion.drive;
    const change = force / this.mass(body) * dt;
    body.vx += clamp(want - v, -change, change);
  },
  // 관성으로 상체가 늦게 따라오는 정도. 급히 멈추면 앞으로 쏠린다
  updateSway(body, dt) {
    body.lagVx = lerp(body.lagVx ?? 0, body.vx, damp(9, dt));
    body.sway = clamp((body.lagVx - body.vx) * 0.0016, -0.3, 0.3);
  },
  // 맞은 방향으로 상체가 꺾였다 돌아온다 (그림에만 쓴다). speed: 꺾이는 세기(px/s), 180이면 최대
  flinch(body, dir, speed) { body.lagVx = body.vx + dir * speed; },
  leaned(pose, body) {
    return body.sway ? { ...pose, lean: pose.lean + body.sway * body.facing } : pose;
  },
  // 착지 충격 0~1. 빠르게 떨어질수록 급격히 커진다
  impact(speed, { soft, hard }) { return clamp((speed - soft) / (hard - soft), 0, 1); }
};
