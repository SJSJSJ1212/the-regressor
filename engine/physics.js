// 물리: 중력과 이동. body = { x, y, w, h, vx, vy } (x, y는 왼쪽 위)
// 결과는 body.contacts(무엇에 닿았는지)와 body.grounded에 남는다.
const Physics = {
  gravity: 2400,       // 초당 속도 증가량(px/s²)
  maxFallSpeed: 1800,

  // 점프 곡선. 중력은 항상 작용하고, 구간마다 세기만 달라진다.
  // profile = { apexSpeed, rise, apex, fall, release }
  airGravity(vy, profile, holding) {
    if (vy < 0 && !holding) return profile.release;          // 키를 일찍 떼면 빨리 꺾여 낮게 뛴다
    if (Math.abs(vy) < profile.apexSpeed) return profile.apex; // 최고점에서 살짝 머문다
    return vy > 0 ? profile.fall : profile.rise;                        // 떨어질 때는 더 묵직하게
  },

  step(body, world, dt) {
    body.contacts = Collision.noContacts();
    body.vy = Math.min(body.vy + this.gravity * (body.gravityScale ?? 1) * dt, this.maxFallSpeed);
    // 축을 나눠 움직여야 벽에 닿은 채로도 자연스럽게 떨어지고 미끄러진다
    this.move(body, world, 'x', body.vx * dt);
    this.move(body, world, 'y', body.vy * dt);
    body.grounded = !!body.contacts.floor;
  },

  move(body, world, axis, delta) {
    if (!delta) return;
    const size = axis === 'x' ? 'w' : 'h', dir = Math.sign(delta);
    const before = dir > 0 ? body[axis] + body[size] : body[axis];
    body[axis] += delta;
    let nearest = null;
    for (const box of world.colliders(body)) {
      if (!Collision.overlaps(body, box)) continue;
      const hit = { body, axis, dir, box, before };
      if (!SURFACES[box.surface].blocks(hit)) continue;
      if (!nearest || (box[axis] - nearest.box[axis]) * dir < 0) nearest = hit; // 먼저 부딪힌 것
    }
    if (!nearest) return;
    const { box } = nearest;
    body[axis] = dir > 0 ? box[axis] - body[size] : box[axis] + box[size];
    body[axis === 'x' ? 'vx' : 'vy'] = 0;
    const contact = { box, surface: box.surface, side: dir };
    body.contacts[axis === 'x' ? 'wall' : dir > 0 ? 'floor' : 'ceiling'] = contact;
    SURFACES[box.surface].onContact?.(body, nearest);
  }
};
