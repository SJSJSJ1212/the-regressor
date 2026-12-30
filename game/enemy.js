// 적: 상태, 움직임, 피격. 새로운 적은 ENEMY_TYPES에 추가한다.
//   상태: idle 대기 → chase 추적 → attack 공격 → chase ... / stagger 휘청임 / dead 쓰러짐
const PARRY_FORCE = 6000; // 패링이 상대 무기에 더하는 충격

const ENEMY_TYPES = {
  clockKnight: {
    name: '시침의 기사', w: 46, h: 130,
    // 태엽으로 움직이는 몸이라 피(태엽 기름)가 잘 새지 않고 뼈대가 단단하다
    physique: { health: 100, durability: { head: 150, torso: 170, arm: 70, leg: 75 }, boneStrength: 2, cutResistance: 1,
      bleedingResistance: 2.5, impactResistance: 1.6, weight: 130, agility: 1, recoverySpeed: 1.4,
      armor: { head: ARMOR.clockFace, torso: ARMOR.clockPlate } },
    weapon: WEAPONS.clockHand,
    strength: 12, grip: 16000, // 플레이어와 같은 뜻 (engine/character.js 참고)
    motion: { drive: 60000, brake: 110000, turn: 110000, air: 20000, glide: 5000 },
    parryStun: 1.6, vaultStun: 0.9, clashStun: 0.8, // 패링당했을 때, 넘어갈 때 짚였을 때 휘청이는 시간
    speed: 130, sight: 420, territory: 480, // territory: 처음 자리에서 벗어날 수 있는 거리
    closeRange: 110, turnTime: 0.25,
    posture: { max: 150, delay: 2, recover: 18, breakTime: 2.6 }, // 자세 게이지 (engine/impact.js)
    rest: { x: 24, y: -80, angle: 2.95, length: 120 },
    dropped: { x: 40, y: -8, angle: 1.57, length: 120 }, // 쓰러졌을 때
    attacks: [ATTACKS.thrust, ATTACKS.slam, ATTACKS.sweep],
    clips: CLOCK_KNIGHT_CLIPS, draw: drawClockKnight
  }
};
for (const [id, type] of Object.entries(ENEMY_TYPES)) {
  type.id = id; // 학습도 이름에 쓰인다 (예: clockKnight_slam)
  type.physique = Anatomy.physique(type.physique);
  type.injuries ??= {};
  const problem = Anatomy.problem(type.physique, type.injuries);
  if (problem) throw new Error(`적 '${id}': ${problem}`);
}

class Enemy {
  constructor(type, spawn) {
    this.type = type;
    this.w = type.w; this.h = type.h;
    this.mass = type.physique.weight;
    this.spawn = spawn;
    this.reset();
  }
  reset() {
    this.x = this.prevX = this.spawn.x - this.w / 2;
    this.y = this.prevY = this.spawn.y - this.h;
    this.home = this.spawn.x;
    this.vx = this.vy = 0;
    this.grounded = true;
    this.contacts = Collision.noContacts();
    this.facing = -1;
    this.anatomy = new Anatomy(this.type.physique, this.type.injuries);
    this.state = 'idle';
    this.timer = 0;          // 현재 상태(stagger, dead)의 시간
    this.cooldown = 0.35;    // 다음 공격까지 기다리는 시간
    this.turning = 0;
    this.action = null;      // 진행 중인 공격
    this.lastAttack = null;
    this.posture = new Posture(this.type.posture);
    this.canStagger = true;  // 연속으로 휘청이지 않게 공격 한 번마다 회복
    this.seed = 4217;        // 회귀하면 같은 흐름이 되도록 무작위 값도 상태로 둔다
    this.flash = 0;
    this.want = 0;           // AI가 원하는 이동 속도
    this.lagVx = this.sway = 0;
    this.stride = 0;
    this.arms = new Armament(this.type.weapon);
    this.pressed = false;    // 플레이어가 무기를 밟고 누르는 중
    this.knocked = 0;        // 무기가 튕겨 올라간 시간
    this.weapon = this.type.rest;
    this.anim = new Animator(this.type.clips, 'idle');
  }
  get origin() { return { x: this.x + this.w / 2, y: this.y + this.h }; }
  get swingMomentum() { return this.action ? WeaponPhysics.momentum(this.action.attack, this.arms.held) : 0; }
  random() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  update(dt, map, player) {
    this.prevX = this.x; this.prevY = this.y;
    this.want = 0;
    this.knocked = Math.max(0, this.knocked - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.posture.update(dt * this.anatomy.scale('posture') * this.type.physique.recoverySpeed);
    if (this.state !== 'dead' && this.anatomy.update(dt)) this.fallDown(); // 출혈
    if (this.state === 'dead') this.timer += dt;
    else if (this.state === 'stagger') {
      if ((this.timer -= dt) <= 0) { this.state = 'chase'; if (this.posture.broken) this.posture.refill(); }
    }
    else if (this.pressed) { /* 눌린 무기를 빼내지 못한다 */ }
    else if (this.state === 'attack') {
      const before = this.action.phase;
      this.action.update(dt);
      if (before === 'windup' && this.action.phase === 'active') Events.emit('enemySwing', this.origin);
      // 판정이 끝난 뒤 무기의 운동량이 몸을 끌고 간다 (판정 중에는 움직이지 않아 예측과 일치)
      if (before === 'active' && this.action.phase === 'recovery') Body.push(this, this.facing * this.swingMomentum * WeaponPhysics.carry);
      if (this.action.phase === 'done') this.endAttack();
    } else EnemyAI.decide(this, player, dt);

    Body.drive(this, this.want, this.type.motion, dt);
    Physics.step(this, map, dt);
    if (this.arms.update(dt, map, this, this.state !== 'dead')) Events.emit('pickUp', this.origin);
    Body.updateSway(this, dt);
    this.countSteps(dt);
    this.moveWeapon(dt);
    this.animate(dt);
  }
  moveWeapon(dt) {
    const { rest, dropped } = this.type;
    if (this.pressed) { // 밟힌 무기는 아래로 눌린다
      this.weapon = { ...this.weapon, y: this.weapon.y + 60 * dt, angle: this.weapon.angle - 0.9 * dt * Math.sign(this.weapon.length) };
    } else if (this.action) this.weapon = this.action.weapon(rest);
    else {
      const to = this.state === 'dead' ? dropped : this.knocked > 0 ? { ...rest, angle: rest.angle + 1.1 } : rest;
      this.weapon = Combat.mix(this.weapon, to, damp(this.knocked > 0 ? 18 : 8, dt));
    }
  }
  countSteps(dt) { // 무거운 발소리
    if (!this.want || !this.grounded) return;
    this.stride += Math.abs(this.vx) * dt;
    if (this.stride < 58) return;
    this.stride = 0;
    Events.emit('heavyStep', this.origin);
  }
  startAttack(attack) { // 공격 중에는 방향이 고정된다
    this.state = 'attack';
    Events.emit('enemyReady', this.origin);
    this.lastAttack = attack;
    this.action = new AttackAction(WeaponPhysics.paced(WeaponPhysics.fit(attack, this.arms.held, this.type.strength), this.anatomy.scale('attackSpeed')), this.weapon);
  }
  endAttack() {
    this.action = null;
    this.state = 'chase';
    this.cooldown = 0.3 + this.random() * 0.4;
    this.canStagger = true;
  }

  get speed() { return this.type.speed * this.type.physique.agility * this.anatomy.scale('move'); }
  get grip() { return this.type.grip * this.anatomy.scale('grip'); }
  get armored() { return !!this.action?.armored; }
  get broken() { return this.state === 'stagger' && this.posture.broken; } // 자세가 무너져 무방비인지. 처형 시스템은 이 값을 확인하면 된다
  // 자세를 깎는다. 0이 되면 하던 공격이 무엇이든 무너진다
  loosen(amount) {
    if (this.state === 'dead' || !this.posture.hit(amount)) return;
    this.pressed = false;
    this.stagger(this.type.posture.breakTime);
    Events.emit('postureBreak', { ...this.origin, height: this.h });
  }

  // 플레이어와 똑같은 타격(blow)을 받고, 똑같은 방법으로 다친다
  takeHit(blow) {
    const { dir, momentum, attack } = blow, wound = this.anatomy.receive(blow, guardOf(this));
    this.flash = 0.09;
    if (wound.fractured) Events.emit('fracture', { ...this.origin, height: this.h });
    if (wound.fatal) { this.fallDown(); return; }
    // 슈퍼아머 공격은 준비·공격 중에 맞아도 멈추지 않는다. 그래서 공격 버튼만 반복하면 진다.
    const open = !this.armored;
    if (open) Body.push(this, dir * momentum * WeaponPhysics.shove(blow.weapon));
    else this.action.absorb(this.type.armorForce ?? 1);
    if (open && this.canStagger) this.stagger(Math.max(stunTime(blow, wound, this.type.physique), this.action ? this.action.remaining : 0));
    this.loosen(attackValue(attack, 'posture'));
  }
  fallDown() {
    this.state = 'dead'; this.timer = 0; this.action = null; this.pressed = false;
    Events.emit('enemyDown', { x: this.origin.x, y: this.origin.y - this.h / 2 });
  }
  stagger(time) {
    this.timer = time;
    this.state = 'stagger';
    this.action = null;
    this.cooldown = 0.2;
    this.canStagger = false;
  }
  // 공격이 패링당했다: 자기 무기의 운동량을 그대로 돌려받아 크게 휘청인다
  parried(dir, momentum, hardness, { stun = 1, posture = 0 } = {}) { // stun: 휘청이는 시간의 배율
    const own = this.arms.held, load = WeaponPhysics.load({ momentum: 0, hardness: own.hardness, grip: this.grip },
      { momentum: momentum * 0.5 + PARRY_FORCE, hardness });
    this.stagger(this.type.parryStun * stun);
    this.knocked = 0.5;
    Body.push(this, dir * momentum * 1.5);
    if (WeaponPhysics.outcome(load) === 'drop') this.dropWeapon(dir, momentum + PARRY_FORCE);
    this.loosen(posture);
  }
  loseClash(outcome, dir, momentum) {
    this.stagger(this.type.clashStun);
    this.knocked = 0.4;
    Body.push(this, dir * momentum);
    if (outcome === 'drop') this.dropWeapon(dir, momentum);
  }
  dropWeapon(dir, momentum) {
    this.arms.drop(this.origin.x, this.origin.y - 90, dir, momentum);
    Events.emit('enemyDisarm', this.origin);
  }
  // 플레이어가 짚고 넘어갔다
  shoved(impulse) {
    this.pressed = false;
    this.stagger(this.type.vaultStun);
    Body.push(this, impulse);
  }

  animate(dt) {
    let clip = this.state === 'chase' ? (this.vx ? 'walk' : 'idle') : this.state, fade = 0.12;
    if (this.state === 'attack') {
      const ready = this.action.phase === 'windup';
      clip = this.action.attack.clips[ready ? 'ready' : 'strike'];
      fade = ready ? 0.25 : 0.07;
    }
    this.anim.play(clip, fade);
    this.anim.update(dt);
  }
  draw(ctx, alpha) {
    if (this.state === 'dead' && this.timer > 1.4) return;
    const x = lerp(this.prevX, this.x, alpha) + this.w / 2, y = lerp(this.prevY, this.y, alpha) + this.h;
    this.type.draw(ctx, x, y, this);
  }
}
