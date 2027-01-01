// 날아가는 화살. 전투 규칙(battle.js)이 적과 똑같이 다루도록 적과 같은 이름의 값(type, action, origin, facing ...)을 갖는다.
// 그래서 패링, 위빙, 방어, 학습, 슬로우모션이 화살에도 저절로 적용된다.
class Projectile {
  constructor({ x, y, shooter, attack, aim }) {
    this.w = this.h = 4;
    this.x = x - 2; this.y = y - 2;
    this.vx = aim.vx; this.vy = aim.vy;
    this.gravityScale = attack.shot.gravityScale;
    this.facing = Math.sign(aim.vx) || 1;
    this.type = shooter.type;                 // 경험은 쏜 적의 공격으로 쌓인다
    this.arms = { held: WEAPONS.arrow };
    this.anatomy = shooter.anatomy;           // 다친 궁수의 화살은 약하다
    this.arm({ attack, phase: 'active', progress: 0.5, time: attack.windup, landed: false, force: 1 });
    this.angle = Math.atan2(this.vx, this.vy);
    this.spin = 0; this.age = 0; this.rest = 0; this.gone = false;
  }
  arm(action) { this.action = { ...action, contact: (origin, facing, box) => this.contact(box), hits: (origin, facing, box) => !!this.contact(box) }; }
  clone() { // 스냅샷에 담을 복사본
    const c = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
    c.arm(this.action);
    return c;
  }
  get tip() { return { x: this.x + 2, y: this.y + 2 }; }
  get flying() { return !this.action.landed && !this.stuck && !this.gone; }
  get origin() { return { x: this.tip.x - this.facing * 60, y: this.tip.y }; } // 날아온 쪽
  get way() { const d = Math.hypot(this.vx, this.vy) || 1; return { x: this.vx / d, y: this.vy / d }; } // 날아가는 방향
  get swingMomentum() { return WEAPONS.arrow.mass * Math.abs(this.vx) * 8; }
  contact(box) {
    if (!this.flying) return null;
    const { x, y } = this.tip, back = { x: x - this.vx / 60, y: y - this.vy / 60 };
    return Combat.contact({ x1: x, y1: y, x2: back.x, y2: back.y }, this.action.attack.radius, box);
  }
  timeToHit(player, limit) {
    if (!this.flying) return null;
    const g = Physics.gravity * this.gravityScale, r = this.action.attack.radius;
    for (let t = 0; t <= limit; t += 1 / 120) {
      const x = this.tip.x + this.vx * t, y = this.tip.y + this.vy * t + g * t * t / 2, px = player.x + player.vx * t;
      if (x > px - r && x < px + player.w + r && y > player.y - r && y < player.y + player.h + r) return t;
    }
    return null;
  }
  update(dt, world) {
    this.age += dt;
    if (this.age > 6 || this.tip.y > (world.bottom ?? Infinity)) this.gone = true;
    if (this.stuck) { if ((this.rest += dt) > 2) this.gone = true; return; }
    this.vy += Physics.gravity * this.gravityScale * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.angle = this.spin ? this.angle + this.spin * dt : Math.atan2(this.vx, this.vy);
    if (world.colliders(this).some(b => b.surface === 'solid' && Collision.overlaps(this, b))) { this.stuck = true; Events.emit('arrowStick', this.tip); }
  }
  struck() { this.gone = true; } // 몸에 맞았다
  parried(dir) { // 튕겨 나간 화살은 돌며 떨어진다
    this.vx = dir * 420; this.vy = -380; this.gravityScale = 1; this.spin = 18 * dir;
  }
  draw(ctx) {
    const { length, look } = WEAPONS.arrow, { x, y } = this.tip, d = { x: Math.sin(this.angle), y: Math.cos(this.angle) }, at = k => [x - d.x * k, y - d.y * k];
    ctx.save();
    ctx.globalAlpha = this.stuck ? clamp((2 - this.rest) * 2, 0, 1) : 1; ctx.lineCap = 'round';
    ctx.strokeStyle = look.edge; ctx.lineWidth = look.wide; ctx.beginPath(); ctx.moveTo(...at(4)); ctx.lineTo(...at(length)); ctx.stroke();
    ctx.strokeStyle = look.blade; ctx.lineWidth = look.wide + 2; ctx.beginPath(); ctx.moveTo(...at(0)); ctx.lineTo(...at(7)); ctx.stroke();
    ctx.strokeStyle = look.grip; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...at(length - 8)); ctx.lineTo(...at(length)); ctx.stroke();
    ctx.restore();
  }
}
