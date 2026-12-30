// 적의 판단: 언제 다가가고, 돌아서고, 어떤 공격을 할지 정한다. (몸의 움직임은 enemy.js)
const EnemyAI = {
  decide(e, player, dt, crowded = false) {
    const dx = (player.x + player.w / 2) - e.origin.x, distance = Math.abs(dx);
    const sight = e.state === 'chase' ? e.type.sight * 1.5 : e.type.sight; // 한번 발견하면 더 멀리까지 쫓는다
    const heightGap = Math.abs((player.y + player.h) - e.origin.y);
    if (!e.arms.held) { // 무기를 놓쳤으면 플레이어가 멀어도 주우러 간다
      const gap = e.arms.loose.x + e.arms.loose.w / 2 - e.origin.x;
      e.state = 'chase';
      if (Math.abs(gap) > 10) { e.facing = Math.sign(gap); e.want = e.facing * e.speed; }
      return;
    }
    if (player.dead || distance > sight || heightGap > (e.type.sightHeight ?? 260)) { e.state = 'idle'; return; }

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
    const next = e.origin.x + side * 10;
    if (distance < (e.type.keepAway ?? 0)) { // 활을 든 적은 물러나며 거리를 벌린다
      if (Math.abs(e.origin.x - side * 10 - e.home) < e.type.territory) e.want = -side * e.speed;
    } else if (distance > e.type.closeRange && Math.abs(next - e.home) < e.type.territory) e.want = side * e.speed;
  },

  choose(e, distance, behind) {
    if (e.cooldown > 0) return null;
    const usable = e.type.attacks.filter(a =>
      distance >= a.range.min && distance <= a.range.max && (!behind || a.direction === 'both') &&
      (a.below === undefined || e.anatomy.vitality < a.below) && // 다쳐야 꺼내는 공격
      ((a.id !== e.lastAttack?.id || e.type.attacks.length === 1) || e.cooldown < -0.6)); // 같은 공격만 반복하지 않게 뜸을 들인다
    return usable[Math.floor(e.random() * usable.length)] || null;
  }
};
