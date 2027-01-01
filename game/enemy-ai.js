// 적의 판단. 성격은 전부 데이터(enemy-types.js, 보스는 phases)에서 온다:  언제 다가가고, 돌아서고, 어떤 공격을 할지 정한다. (몸의 움직임은 enemy.js)
const WAIT_RANGE = 165; // 차례를 기다리는 거리(px). 겹쳐 서서 예고를 가리지 않게
const EnemyAI = {
  decide(e, player, dt, crowded = false, map = null) {
    const dx = (player.x + player.w / 2) - e.origin.x, distance = Math.abs(dx);
    const sight = e.state === 'chase' ? e.type.sight * 1.5 : e.type.sight; // 한번 발견하면 더 멀리까지 쫓는다
    const heightGap = Math.abs((player.y + player.h) - e.origin.y);
    if (!e.arms.held) { // 무기를 놓쳤으면 플레이어가 멀어도 주우러 간다
      const gap = e.arms.loose.x + e.arms.loose.w / 2 - e.origin.x;
      e.state = 'chase';
      if (Math.abs(gap) > 10) { e.facing = Math.sign(gap); e.want = e.facing * e.speed; }
      return;
    }
    if (player.dead || distance > sight || heightGap > (e.type.sightHeight ?? 260) || (map && !this.sees(e, player, map))) { e.state = 'idle'; return; }

    e.state = 'chase';
    e.cooldown -= dt;
    const side = Math.sign(dx) || e.facing, behind = side !== e.facing;

    const attack = crowded ? null : this.choose(e, distance, behind); // 여럿이 한꺼번에 덤비지 않는다
    if (attack) { e.startAttack(attack, player); return; }

    if (behind) { // 돌아서는 데 시간이 걸린다: 뒤로 빠진 플레이어에게 주는 기회
      e.turning += dt;
      if (e.turning >= e.type.turnTime) { e.facing = side; e.turning = 0; }
      return;
    }
    e.turning = 0;
    const { keepAway = 0 } = e.tactics, closeRange = crowded ? Math.max(e.tactics.closeRange, WAIT_RANGE) : e.tactics.closeRange; // 다른 적이 공격하는 동안에는 한 걸음 밖에서 차례를 기다린다
    const next = e.origin.x + side * 10;
    if (distance < keepAway) { // 궁수, 창병, 자객은 물러나며 자기 거리를 만든다
      if (Math.abs(e.origin.x - side * 10 - e.home) < e.type.territory) e.want = -side * e.speed;
    } else if (distance > closeRange && Math.abs(next - e.home) < e.type.territory) e.want = side * e.speed;
  },

  // 벽이나 층 사이의 바닥에 가려 있으면 알아채지 못한다
  sees(e, player, map) {
    const x = e.origin.x, y = e.y + e.h * 0.3, dx = player.x + player.w / 2 - x, dy = player.y + player.h * 0.3 - y, n = Math.ceil(Math.hypot(dx, dy) / 24);
    for (let i = 1; i < n; i++) { const at = { x: x + dx * i / n, y: y + dy * i / n, w: 1, h: 1 }; if (map.colliders(at).some(b => b.surface === 'solid' && Collision.overlaps(at, b))) return false; }
    return true;
  },

  choose(e, distance, behind) {
    if (e.cooldown > 0) return null;
    const { attacks, main = [], patience = 0 } = e.tactics;
    const usable = attacks.filter(a =>
      distance >= a.range.min && distance <= a.range.max && (!behind || a.direction === 'both') &&
      ((a.id !== e.lastAttack?.id || attacks.length === 1) || main.includes(a) || e.cooldown < -0.6)); // 같은 공격만 반복하지 않게 뜸을 들인다
    const mains = usable.filter(a => main.includes(a)); // 이 페이즈의 얼굴이 되는 공격을 더 자주 쓴다
    if (e.opening && !mains.length && e.cooldown > -1.5) return null; // 새 페이즈는 그 공격으로 연다. 거리가 맞을 때까지 기다린다
    if (mains.length && (e.opening || e.random() < 0.55)) { e.opening = false; return mains[Math.floor(e.random() * mains.length)]; }
    if (e.cooldown > -patience) return null;
    return usable[Math.floor(e.random() * usable.length)] || null;
  }
};
