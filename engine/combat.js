// 공격과 피격 판정. 플레이어와 적이 똑같은 규칙을 쓴다.
//
// 무기 위치(weapon) = { x, y, angle, length }
//   x, y: 손잡이 위치 (공격자의 두 발 사이가 0,0 / x는 앞쪽이 + / y는 위쪽이 -)
//   angle: 0 = 아래, PI/2 = 앞, PI = 위    length: 손잡이에서 날 끝까지 (음수면 반대 방향)
const Combat = {
  mix(a, b, t) {
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), angle: lerp(a.angle, b.angle, t), length: lerp(a.length, b.length, t) };
  },

  // 공격 궤적: 진행도 p(0~1)일 때의 무기 위치.
  // 실제 판정, 무기 그림, (10단계의) 예측 도트가 모두 이 함수를 써서 서로 어긋나지 않는다.
  pathAt(attack, p) {
    const path = attack.path;
    let i = 0;
    while (i < path.length - 2 && p > path[i + 1].at) i++;
    const a = path[i], b = path[i + 1];
    return this.mix(a, b, clamp((p - a.at) / (b.at - a.at), 0, 1));
  },

  // 무기 위치를 월드 좌표의 선분으로 바꾼다
  segment(weapon, origin, facing) {
    const x1 = origin.x + weapon.x * facing, y1 = origin.y + weapon.y;
    return { x1, y1,
      x2: x1 + Math.sin(weapon.angle) * weapon.length * facing,
      y2: y1 + Math.cos(weapon.angle) * weapon.length };
  },

  // 날 끝이 움직이는 방향(단위 벡터). 베인 자국과 피가 튀는 방향에 쓴다
  motion(attack, p, facing) {
    const at = q => this.segment(this.pathAt(attack, clamp(q, 0, 1)), { x: 0, y: 0 }, facing);
    const a = at(p - 0.15), b = at(p + 0.15), dx = b.x2 - a.x2, dy = b.y2 - a.y2, d = Math.hypot(dx, dy);
    return d < 1e-6 ? { x: facing, y: 0 } : { x: dx / d, y: dy / d };
  },
  // 휘두르기가 끝날 때 날 끝이 땅에 닿는 공격이면 그 지점, 아니면 null (먼지와 충격파)
  groundHit(attack, origin, facing) {
    const { path } = attack, from = this.segment(path[0], origin, facing), to = this.segment(path[path.length - 1], origin, facing);
    return to.y2 > origin.y - 16 && to.y2 - from.y2 > 60 ? { x: to.x2, y: origin.y } : null;
  },

  // 두 선분이 거리 reach 안에서 만나면 그 지점, 아니면 null
  meeting(a, b, reach) {
    const nearest = (px, py, s) => { // 점에서 가장 가까운 선분 위의 점
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
      const t = clamp(((px - s.x1) * dx + (py - s.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return { x: s.x1 + dx * t, y: s.y1 + dy * t };
    };
    const ax = a.x2 - a.x1, ay = a.y2 - a.y1, bx = b.x2 - b.x1, by = b.y2 - b.y1, cross = ax * by - ay * bx;
    if (cross) { // 실제로 교차하는 경우
      const t = ((b.x1 - a.x1) * by - (b.y1 - a.y1) * bx) / cross, u = ((b.x1 - a.x1) * ay - (b.y1 - a.y1) * ax) / cross;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: a.x1 + ax * t, y: a.y1 + ay * t };
    }
    for (const [x, y, s] of [[a.x1, a.y1, b], [a.x2, a.y2, b], [b.x1, b.y1, a], [b.x2, b.y2, a]]) {
      const n = nearest(x, y, s);
      if (Math.hypot(n.x - x, n.y - y) <= reach) return { x: (n.x + x) / 2, y: (n.y + y) / 2 };
    }
    return null;
  },

  // 두께가 radius인 선분이 상자에 처음 닿는 지점. 닿지 않으면 null
  contact(seg, radius, box) {
    let enter = 0, leave = 1;
    const axes = [[seg.x1, seg.x2 - seg.x1, box.x - radius, box.x + box.w + radius],
      [seg.y1, seg.y2 - seg.y1, box.y - radius, box.y + box.h + radius]];
    for (const [start, delta, min, max] of axes) {
      if (Math.abs(delta) < 1e-9) {
        if (start < min || start > max) return null;
        continue;
      }
      const a = (min - start) / delta, b = (max - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    return enter <= leave ? { x: lerp(seg.x1, seg.x2, enter), y: lerp(seg.y1, seg.y2, enter) } : null;
  },
  hits(seg, radius, box) { return !!this.contact(seg, radius, box); },

  // 몸을 던지는 공격(attack.lunge)에서 진행도 p일 때 공격자의 두 발 위치. lunge = { x 앞으로 나가는 거리(px), jump 뛰어오르는지 }
  originAt(who, p) {
    const { origin, action: { attack, phase, progress } } = who, { lunge } = attack;
    if (!lunge) return origin;
    const now = phase === 'windup' ? 0 : phase === 'active' ? progress : 1;
    const high = q => lunge.jump ? -Physics.gravity * attack.active ** 2 / 2 * q * (1 - q) : 0; // 시작과 끝에 땅을 딛는 포물선
    return { x: origin.x + who.facing * lunge.x * (p - now), y: origin.y + high(p) - high(now) };
  },
  // 앞으로 지나갈 무기의 위치. 예측 그림과 timeToHit이 함께 쓴다
  future(who, p) { return this.segment(this.pathAt(who.action.attack, p), this.originAt(who, p), who.facing); },

  // 지금 움직임대로라면 몇 초 뒤에 맞는지. limit 안에 맞지 않으면 null
  timeToHit(enemy, player, limit) {
    if (enemy.timeToHit) return enemy.timeToHit(player, limit); // 날아오는 것은 스스로 계산한다
    const { action } = enemy;
    if (!action || action.landed) return null;
    const { windup, active, radius } = action.attack, step = 1 / 120;
    for (let t = 0; t <= limit; t += step) {
      const p = (action.time + t - windup) / active;
      if (p < 0) continue;
      if (p >= 1) return null;
      const fall = player.grounded ? 0 : player.vy * t + Physics.gravity * player.gravityScale * t * t / 2;
      const box = { x: player.x + player.vx * t, w: player.w, h: player.h,
        y: Math.min(player.y + fall, Math.max(player.y, enemy.origin.y - player.h)) }; // 바닥 아래로는 떨어지지 않는다
      if (Combat.hits(Combat.future(enemy, p), radius, box)) return t;
    }
    return null;
  }
};

// 진행 중인 공격 하나: 준비(windup) → 판정(active) → 빈틈(recovery) → 끝(done)
class AttackAction {
  constructor(attack, from) {
    this.attack = attack;
    this.from = from;      // 공격을 시작할 때의 무기 위치
    this.time = 0;
    this.landed = false;   // 한 번 휘두를 때 한 번만 맞는다
    this.force = 1;        // 남은 힘. 슈퍼아머로 맞고 버티면 줄어든다
  }
  update(dt) { this.time += dt; }
  // 지금이 어느 단계의 어디쯤인지: 준비 0~1, 휘두르기 1~2, 빈틈 2~3
  get mark() { return { windup: 0, active: 1, recovery: 2, done: 3 }[this.phase] + (this.phase === 'done' ? 0 : this.progress); }
  cancelable(action) { return (attackValue(this.attack, 'cancel')[action] ?? []).some(([from, to]) => this.mark >= from && this.mark <= to); }
  absorb(kept) { this.force *= kept; } // 맞고도 밀고 나가지만 휘두르는 힘은 깎인다
  get armored() { return attackValue(this.attack, 'superArmor') && this.mark < 2; }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  get phase() {
    const { windup, active, recovery } = this.attack;
    if (this.time < windup) return 'windup';
    if (this.time < windup + active) return 'active';
    return this.time < windup + active + recovery ? 'recovery' : 'done';
  }
  get progress() { // 현재 단계 안에서의 진행도 0~1
    const { windup, active, recovery } = this.attack;
    if (this.time < windup) return this.time / windup;
    if (this.time < windup + active) return (this.time - windup) / active;
    return Math.min(1, (this.time - windup - active) / recovery);
  }
  get remaining() {
    const { windup, active, recovery } = this.attack;
    return windup + active + recovery - this.time;
  }
  // 지금 무기가 있는 위치. rest = 평소 들고 있는 위치
  weapon(rest) {
    const { ready, path } = this.attack, p = this.progress;
    const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    if (this.phase === 'windup') return Combat.mix(this.from, ready, smooth(p / 0.6)); // 준비 자세로 멈춰 예고
    if (this.phase === 'active') return Combat.pathAt(this.attack, p);
    return Combat.mix(this.followThrough(p), rest, smooth((p - 0.4) / 0.6));
  }
  // 휘두른 뒤 무기가 관성으로 조금 더 나아갔다가 멈춘 위치. 그림에만 쓰고 판정은 이미 끝났다
  followThrough(p) {
    const { path } = this.attack, end = path[path.length - 1], before = path[path.length - 2];
    const t = 1 - (1 - clamp(p / 0.35, 0, 1)) ** 3, far = (k, most) => clamp((end[k] - before[k]) * 0.16, -most, most);
    const at = k => ({ x: end.x + far('x', 6) * k, y: end.y + far('y', 5) * k, angle: end.angle + far('angle', 0.34) * k, length: end.length + far('length', 12) * k });
    const give = [1, 0.5, 0.25].find(k => { const w = at(k); return w.y + Math.cos(w.angle) * w.length < -3; }) ?? 0; // 날이 땅속으로 들어가지 않는 만큼만
    return at(t * give);
  }
  // 지금 상자에 닿았으면 그 지점, 아니면 null
  contact(origin, facing, box) {
    if (this.phase !== 'active' || this.landed) return null;
    return Combat.contact(Combat.segment(Combat.pathAt(this.attack, this.progress), origin, facing), this.attack.radius, box);
  }
  hits(origin, facing, box) { return !!this.contact(origin, facing, box); }
}
