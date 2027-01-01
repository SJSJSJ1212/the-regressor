// 물리: 중력과 이동. body = { x, y, w, h, vx, vy } (x, y는 왼쪽 위)
// 결과는 body.contacts(무엇에 닿았는지)와 body.grounded에 남는다.
const Physics = {
  gravity: 2400,       // 초당 속도 증가량(px/s²)
  maxFallSpeed: 1800,
  maxSpeed: 2400,      // 가로와 위로 솟는 속도의 상한(px/s). 한 스텝에 20px 넘게 움직여 얇은 벽을 뚫는 일을 막는다 (정상 플레이의 최대는 약 1200)
  fixedStep: 1 / 120,  // 물리 한 번의 시간(초). GameLoop.step과 같아야 한다 (테스트가 확인한다)

  // 점프 곡선. 중력은 항상 작용하고, 구간마다 세기만 달라진다.
  // profile = { apexSpeed, rise, apex, fall, release }
  airGravity(vy, profile, holding) {
    if (vy < 0 && !holding) return profile.release;          // 키를 일찍 떼면 빨리 꺾여 낮게 뛴다
    if (Math.abs(vy) < profile.apexSpeed) return profile.apex; // 최고점에서 살짝 머문다
    return vy > 0 ? profile.fall : profile.rise;                        // 떨어질 때는 더 묵직하게
  },

  // 중력을 받은 뒤의 세로 속도. 몸의 이동(step)과 예측 궤적(Prediction.flight)이 같은 식을 쓰도록 한 곳에 둔다
  fall(vy, gravityScale, dt) { return Math.min(vy + this.gravity * gravityScale * dt, this.maxFallSpeed); },
  cap(v) { return clamp(v, -this.maxSpeed, this.maxSpeed); },

  step(body, world, dt) {
    const grounded = body.grounded, feet = body.y + body.h, from = body.x;
    body.contacts = Collision.noContacts();
    body.vy = this.cap(this.fall(body.vy, body.gravityScale ?? 1, dt));
    body.vx = this.cap(body.vx);
    // 축을 나눠 움직여야 벽에 닿은 채로도 자연스럽게 떨어지고 미끄러진다
    this.move(body, world, 'x', body.vx * dt);
    this.move(body, world, 'y', body.vy * dt);
    this.walkStairs(body, world, grounded, feet, Math.abs(body.x - from));
    body.grounded = !!body.contacts.floor;
  },

  // 계단: 몸의 가운데가 계단 면을 따라간다. 걷던 몸은 오르내리고, 떨어지던 몸은 면을 지날 때 선다. 솟구칠 때와 아래쪽에서는 통과한다
  //   before: 움직이기 전 발의 높이, moved: 이번에 가로로 움직인 거리
  walkStairs(body, world, grounded, before, moved) {
    const was = body.stairs; body.stairs = false;
    if (!world.stairAt || body.vy < 0) return;
    const feet = body.y + body.h, slack = moved + (grounded ? 2 : 1);
    let y = world.stairAt(body.x + body.w / 2, Math.min(before, feet) - slack, feet + (grounded ? slack : 0)), box = null;
    if (y !== null) body.stairs = true;
    else if (was && grounded) { // 계단이 끝났다: 이어지는 바닥에 올라선다
      const floors = world.colliders({ x: body.x, y: feet - slack - 2, w: body.w, h: slack * 2 + 4 }).filter(b => b.y >= feet - slack - 2);
      if (floors.length) { box = floors.reduce((a, b) => b.y < a.y ? b : a); y = box.y; }
    }
    if (y === null) return;
    body.y = y - body.h; body.vy = 0;
    body.contacts.floor = { box: box ?? { x: body.x, y, w: body.w, h: 4 }, surface: box?.surface ?? 'stairs', side: 1 };
  },

  move(body, world, axis, delta) {
    if (!delta) return;
    const size = axis === 'x' ? 'w' : 'h', dir = Math.sign(delta);
    const before = dir > 0 ? body[axis] + body[size] : body[axis];
    body[axis] += delta;
    let nearest = null;
    for (const box of world.colliders(body)) {
      if (!Collision.overlaps(body, box)) continue;
      if (body.stairs && box.y > body.y + body.h - body.w / 2 - 6) continue; // 계단 끝에서 발보다 조금 높은 바닥은 걸리지 않는다
      const hit = { body, axis, dir, box, before };
      if (!SURFACES[box.surface].blocks(hit)) continue;
      if (!nearest || (box[axis] - nearest.box[axis]) * dir < 0) nearest = hit; // 먼저 부딪힌 것
    }
    if (!nearest) return;
    if (axis === 'y' && dir < 0 && this.slip(body, world)) return; // 천장 모서리에 살짝 걸렸으면 밀어서 통과
    const { box } = nearest;
    body[axis] = dir > 0 ? box[axis] - body[size] : box[axis] + box[size];
    body[axis === 'x' ? 'vx' : 'vy'] = 0;
    const contact = { box, surface: box.surface, side: dir };
    body.contacts[axis === 'x' ? 'wall' : dir > 0 ? 'floor' : 'ceiling'] = contact;
    SURFACES[box.surface].onContact?.(body, nearest);
  },

  // 솟아오르다 천장 모서리에 걸렸을 때, 옆으로 slack(px) 안에서 밀어 걸리지 않는 가장 가까운 자리가 있으면 거기로 옮긴다.
  // body.cornerSlack이 있는 몸(플레이어)에만 적용된다. 옮겼으면 true
  slip(body, world) {
    const slack = body.cornerSlack ?? 0;
    for (let d = 1; d <= slack; d++) {
      for (const side of [-1, 1]) {
        const moved = { x: body.x + side * d, y: body.y, w: body.w, h: body.h };
        const blocked = world.colliders(moved).some(b => Collision.overlaps(moved, b) && SURFACES[b.surface].blocks({ body, axis: 'x', dir: side, box: b, before: 0 }));
        if (!blocked) { body.x = moved.x; return true; }
      }
    }
    return false;
  }
};
