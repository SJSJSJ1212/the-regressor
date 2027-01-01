// 무기의 물리. 무기 = { name, mass 질량, hardness 강도, reach 길이 배율(기본 1), length, look } + 피해 데이터(engine/damage.js)
// 대검, 창, 망치도 이 값만 정하면 휘두르는 속도, 밀어내는 힘, 충돌 결과가 정해진다.
const WeaponPhysics = {
  carry: 1.5,      // 휘두른 뒤 몸이 무기에 끌려가는 정도
  knock: 4,        // 맞은 상대를 밀어내는 정도
  deflectAt: 1,    // 부하가 이 이상이면 튕겨 나간다
  dropAt: 2,       // 이 이상이면 손에서 놓친다
  speeds: new WeakMap(),

  // 힘(strength)에 비해 무거운 무기일수록 시작이 느리고 뒤끝이 길다. 딱 맞으면 공격 데이터 그대로
  fit(attack, weapon, strength) {
    const weight = Math.sqrt(weapon.mass / strength), reach = weapon.reach ?? 1;
    if (Math.abs(weight - 1) < 0.01 && reach === 1) return attack;
    const stretch = w => ({ ...w, length: w.length * reach });
    return { ...attack, windup: attack.windup * weight, active: attack.active * Math.sqrt(weight),
      recovery: attack.recovery * weight, ready: stretch(attack.ready), path: attack.path.map(stretch) };
  },
  // 다친 몸으로 휘두르면 느려진다. rate는 공격 속도의 배율, tempo는 준비와 빈틈에만 곱하는 배율 (무기 속도가 같으므로 피해는 그대로)
  paced(attack, rate, tempo = 1) {
    return rate * tempo === 1 && tempo === 1 ? attack : { ...attack, windup: attack.windup / rate / tempo, active: attack.active / rate, recovery: attack.recovery / rate / tempo };
  },
  // 휘두르는 동안 무기 중심의 평균 속도(px/s)
  speed(attack) {
    if (!this.speeds.has(attack)) {
      let length = 0, last = null;
      for (let i = 0; i <= 20; i++) {
        const s = Combat.segment(Combat.pathAt(attack, i / 20), { x: 0, y: 0 }, 1);
        const mid = { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 };
        if (last) length += Math.hypot(mid.x - last.x, mid.y - last.y);
        last = mid;
      }
      this.speeds.set(attack, length / attack.active);
    }
    return this.speeds.get(attack);
  },
  shove(weapon) { return 0.7 + 0.3 * weapon.impact; }, // 충격력이 큰 무기(둔기)일수록 맞은 상대가 멀리 밀린다
  momentum(attack, weapon) { return weapon.mass * this.speed(attack); },

  // 상대가 주는 힘을 버티는 힘으로 나눈 부하. side = { momentum, hardness, grip 쥐는 힘 }
  load(side, other) { return other.momentum * other.hardness / ((side.momentum + side.grip) * side.hardness); },
  outcome(load) { return load >= this.dropAt ? 'drop' : load >= this.deflectAt ? 'deflect' : 'hold'; },
  clash(a, b) { return [this.outcome(this.load(a, b)), this.outcome(this.load(b, a))]; }
};

// 손에서 떨어져 나간 무기. 튕기고, 구르고, 빠르게 날아가면 벽에 박힌다
class LooseWeapon {
  constructor(weapon, x, y, vx, vy) {
    this.w = this.h = 12;
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.mass = weapon.mass;
    this.weapon = weapon;
    this.angle = 0;
    this.spin = Math.sign(vx || 1) * 14;
    this.stuck = false;
    this.age = 0;
  }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  update(dt, world) {
    this.age += dt;
    if (this.stuck) return;
    const { vx, vy } = this;
    Physics.step(this, world, dt);
    this.angle += this.spin * dt;
    if (this.contacts.wall) {
      if (Math.abs(vx) > 380) { // 세게 부딪히면 박힌다
        this.stuck = true; this.vx = this.vy = this.spin = 0;
        this.angle = Math.sign(vx) * Math.PI / 2;
        Events.emit('weaponStick', { x: this.x, y: this.y });
        return;
      }
      this.vx = -vx * 0.35; this.spin *= -0.5;
    }
    if (this.grounded) {
      if (vy > 160) { this.vy = -vy * 0.35; this.spin *= 0.6; Events.emit('weaponBounce', { x: this.x, y: this.y }); }
      this.vx *= 1 - damp(5, dt); // 바닥을 구르며 느려진다
      if (Math.abs(this.vx) < 90) { // 눕는다
        this.spin = 0;
        const flat = Math.round(this.angle / Math.PI - 0.5) * Math.PI + Math.PI / 2;
        this.angle = lerp(this.angle, flat, damp(10, dt));
      }
    }
  }
}

// 무기를 쥔 손. held가 null이면 맨손이고 loose에 떨어진 무기가 있다
class Armament {
  constructor(weapon) { this.held = weapon; this.loose = null; }
  clone() {
    const c = new Armament(this.held);
    c.loose = this.loose && this.loose.clone();
    return c;
  }
  // momentum: 무기가 받은 충격
  drop(x, y, dir, momentum) {
    this.loose = new LooseWeapon(this.held, x, y, dir * Math.min(720, momentum / this.held.mass * 0.11), -430);
    this.held = null;
  }
  // 떨어진 무기를 움직이고, 주인이 닿으면 줍는다. 주웠으면 true (canPick: 쓰러진 주인은 못 줍는다)
  update(dt, world, owner, canPick = true) {
    const l = this.loose;
    if (!l) return false;
    l.update(dt, world);
    const r = owner.pickRange ?? 14, near = { x: owner.x - r, y: owner.y - r, w: owner.w + r * 2, h: owner.h + r * 2 };
    if (!canPick) return false;
    // 낭떠러지에 떨어졌거나 오래 못 주운 무기는 되찾을 길이 없을 수 있으므로 손으로 돌아온다
    const lost = l.y > (world.bottom ?? Infinity) || l.age > 12;
    if (!lost && (l.age < 0.35 || !Collision.overlaps(near, l))) return false;
    this.held = l.weapon;
    this.loose = null;
    return true;
  }
}
