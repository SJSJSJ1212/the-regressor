// 적: 상태, 움직임, 피격. 적의 데이터는 enemy-types.js에 있다.
//   상태: idle 대기 → chase 추적 → attack 공격 → chase ... / stagger 휘청임 / dead 쓰러짐
const TELL = 0.22;        // 휘두르기 몇 초 전에 무기를 한 번 더 당기며 번뜩이는지. 모든 공격이 같아서 몸으로 익힐 수 있다
const ROUSE = 0.9;        // 보스의 페이즈가 바뀔 때 자세를 바꾸는 시간(초)
const PARRY_FORCE = 6000; // 패링이 상대 무기에 더하는 충격

// 여러 적을 함께 움직인다. 한 번에 하나씩만 공격을 시작해 패링과 위빙의 박자가 겹치지 않는다
function updateEnemies(dt, map, player, enemies) {
  for (const e of enemies) {
    const crowded = enemies.some(o => o !== e && o.action && o.action.phase !== 'recovery' && Math.abs(o.x - e.x) < 900);
    e.update(dt, map, player, crowded);
  }
}

class Enemy {
  // seed: 공격을 고르는 무작위의 씨앗. 적마다 다르게 주면 서로 다르게 싸운다
  constructor(type, spawn, seed = 4217) {
    this.type = type; this.firstSeed = seed;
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
    this.grounded = true; this.stairs = false;
    this.contacts = Collision.noContacts();
    this.facing = -1;
    this.anatomy = new Anatomy(this.type.physique, this.type.injuries);
    this.state = 'idle';
    this.timer = 0;          // 현재 상태(stagger, dead)의 시간
    this.cooldown = 0.35;    // 다음 공격까지 기다리는 시간
    this.turning = 0;
    this.phase = 0;          // 보스의 페이즈 (type.phases의 몇 번째인지). 되돌아가지 않는다
    this.rousing = 0;        // 페이즈가 바뀌며 자세를 바꾸는 남은 시간
    this.dormant = false;    // 보스전이 시작될 때까지 죽은 듯이 서 있는지 (stage.js가 깨운다)
    this.entering = this.entrance = 0; // 나타나는 동안 남은 시간과 전체 시간
    this.lesson = null;      // 가르치는 동안의 싸우는 방식 (prologue/tutorial.js). open이면 빈틈을 감추지 않는다
    this.opening = false;    // 새 페이즈의 첫 공격을 아직 쓰지 않았는지
    this.action = null;      // 진행 중인 공격
    this.lastAttack = null;
    this.posture = new Posture(this.type.posture);
    this.countered = false;  // 패링당해 휘청이는 중인지. 그동안은 무방비라 더 크게 다친다
    this.canStagger = true;  // 연속으로 휘청이지 않게 공격 한 번마다 회복
    this.seed = this.firstSeed;        // 회귀하면 같은 흐름이 되도록 무작위 값도 상태로 둔다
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

  // crowded: 다른 적이 공격하는 중이면 true. 차례를 기다린다
  update(dt, map, player, crowded = false) {
    this.prevX = this.x; this.prevY = this.y;
    this.want = 0;
    this.knocked = Math.max(0, this.knocked - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.posture.update(dt * this.anatomy.scale('posture') * this.type.physique.recoverySpeed);
    if (this.state !== 'dead' && this.anatomy.update(dt)) this.fallDown(); // 출혈
    if (this.state === 'dead') { this.timer += dt; this.playBeats(this.type.dying, (this.timer - dt) / this.fadeTime, this.timer / this.fadeTime); }
    else if (this.absent) this.enter(dt);
    else if (this.state === 'stagger') {
      if ((this.timer -= dt) <= 0) { this.state = 'chase'; if (this.posture.broken) this.posture.refill(); }
    }
    else if (this.pressed) { /* 눌린 무기를 빼내지 못한다 */ }
    else if (this.state === 'attack') {
      const before = this.action.phase, since = this.action.time;
      this.action.update(dt);
      if (before === 'windup') this.foretell(since);
      if (this.action.attack.shot && before === 'windup') this.aim(player);
      if (before === 'windup' && this.action.phase === 'active') this.release();
      const { lunge, active } = this.action.attack;
      if (lunge && this.action.phase === 'active') this.vx = this.facing * lunge.x / active; // 몸을 던진다
      // 판정이 끝난 뒤 무기의 운동량이 몸을 끌고 간다 (판정 중에는 움직이지 않아 예측과 일치)
      if (before === 'active' && this.action.phase === 'recovery') {
        if (this.action.attack.sprout) Events.emit('vineReturn', { ...Combat.segment(Combat.pathAt(this.action.attack, 1), this.origin, this.facing), attack: this.action.attack });
        if (this.action.attack.follow) { // 연속 공격은 빈틈 없이 이어지고, 앞의 한 대라도 맞혔으면 빈틈을 감춘다
          const { scored } = this.action; this.startAttack(this.action.attack.follow, player); this.action.scored = scored; this.action.linked = true; return this.settle(dt, map);
        }
        const { attack } = this.action, ground = attackValue(attack, 'stun') === 'heavy' && Combat.groundHit(attack, this.origin, this.facing);
        if (ground) Events.emit('groundHit', { ...ground, feel: HitFeel.of(attack) });
        if (lunge) this.vx *= 0.3; else Body.push(this, this.facing * this.swingMomentum * WeaponPhysics.carry);
      }
      if (this.action.phase === 'done') this.endAttack();
    } else if (this.rousing > 0 || this.nextPhase()) { this.rousing -= dt; }
    else {
      EnemyAI.decide(this, player, dt, crowded, map);
      if (this.want && this.grounded && !this.groundAhead(map)) this.want = 0; // 낭떠러지로 걸어 나가지 않는다
    }
    this.settle(dt, map);
  }
  // ── 등장과 최후: 적의 데이터(entrance, dying)에 { seconds, beats: [{ at 0~1, emit 알릴 일 }] }가 있는 적만 쓴다 ──
  get absent() { return this.dormant || this.entering > 0; } // 아직 싸움에 들어오지 않았다. 때릴 수도, 맞을 수도 없다
  get emerged() { return this.dormant ? 0 : this.entering > 0 ? 1 - this.entering / this.entrance : 1; } // 나타난 정도 0~1
  get fadeTime() { return this.type.dying?.seconds ?? 1.4; } // 쓰러진 뒤 사라질 때까지
  sleep() { this.dormant = !!this.type.entrance; }
  wake(seconds) { if (this.dormant) { this.dormant = false; this.entering = this.entrance = seconds; } }
  enter(dt) {
    if (this.dormant) return;
    const before = this.emerged;
    this.entering = Math.max(0, this.entering - dt);
    this.playBeats(this.type.entrance, before, this.emerged);
    if (!this.entering) { this.state = 'chase'; this.cooldown = 0.9; } // 숨을 고를 틈을 준다
  }
  playBeats(scene, before, after) {
    for (const { at, emit } of scene?.beats ?? []) if (before < at && after >= at) Events.emit(emit, { ...this.origin, facing: this.facing, height: this.h });
  }
  // 지금의 싸우는 방식. 보스는 페이즈마다 달라진다
  get tactics() { return this.lesson ?? this.type.phases?.[this.phase] ?? this.type; }
  // 다친 만큼 다음 페이즈로 넘어간다. 넘어갔으면 true
  nextPhase() {
    const next = this.type.phases?.[this.phase + 1];
    if (!next || this.lesson || this.anatomy.vitality > next.below) return false;
    this.phase++; this.rousing = ROUSE; this.opening = true; this.cooldown = 0.1; this.lastAttack = null;
    Events.emit('bossPhase', { ...this.origin, height: this.h, phase: this.phase, say: next.say });
    return true;
  }
  // 공격 예고: 돌진은 발로 땅을 긁고, 모든 공격은 휘두르기 TELL초 전에 무기 끝이 번뜩인다
  foretell(since) {
    const { attack, time } = this.action, crossed = at => since < at && time >= at;
    if (attack.scrape) for (let at = 0.2; at < attack.windup - TELL; at += 0.2) if (crossed(at)) Events.emit('scrape', { ...this.origin, facing: this.facing });
    if (!crossed(attack.windup - TELL)) return;
    const s = Combat.segment(this.weapon, this.origin, this.facing);
    Events.emit('enemyTell', { x: s.x2, y: s.y2, red: attack.canParry === false });
  }
  // 휘두르기 직전에 무기를 반대쪽으로 더 당겼다가 놓는다. 그림에만 쓴다
  coiled(weapon) {
    const { attack, time, phase } = this.action, t = (time - attack.windup + TELL) / TELL;
    if (phase !== 'windup' || attack.shot || t <= 0) return weapon;
    const [a, b] = attack.path, k = Math.sin(Math.PI * t), back = (key, rate, most) => clamp((b[key] - a[key]) * rate, -most, most) * k;
    return { ...weapon, x: weapon.x - back('x', 0.3, 16), angle: weapon.angle - back('angle', 0.14, 0.35) };
  }
  groundAhead(map) {
    const x = this.want > 0 ? this.x + this.w + 6 : this.x - 8;
    return map.colliders({ x, y: this.y + this.h + 2, w: 2, h: 4 }).length > 0 || (map.stairAt?.(x, this.y + this.h - 40, this.y + this.h + 40) ?? null) !== null;
  }
  settle(dt, map) { // 몸과 무기를 움직인다
    Body.drive(this, this.want, this.type.motion, dt);
    Physics.step(this, map, dt);
    if (this.y > (map.bottom ?? Infinity) && this.state !== 'dead') this.fallDown(); // 낭떠러지로 떨어졌다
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
    } else if (this.action) {
      this.weapon = this.coiled(this.action.weapon(rest));
      const { aim, time, attack } = this.action; // 활은 겨눈 쪽으로 기울인다
      if (aim && this.action.phase !== 'recovery') this.weapon = { ...this.weapon, angle: lerp(this.weapon.angle, Math.atan2(aim.vx * this.facing, aim.vy), Math.min(1, time / (attack.windup * 0.4))) };
    }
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
  startAttack(attack, player = null) { // 공격 중에는 방향이 고정된다
    if (attack.lunge?.aim && player) { // 시작할 때 본 자리로 몸을 던진다
      const { min, max, short } = attack.lunge.aim, gap = Math.abs(player.origin.x - this.origin.x);
      attack = { ...attack, lunge: { ...attack.lunge, x: clamp(gap - short, min, max) } };
    }
    if (attack.turns && player) this.facing = Math.sign(player.origin.x - this.origin.x) || this.facing;
    if (attack.root && player) { // 시작할 때 본 자리의 땅에서 솟는다
      const at = clamp((player.origin.x - this.origin.x) * this.facing, attack.root.min, attack.root.max), move = w => ({ ...w, x: w.x + at });
      attack = { ...attack, ready: move(attack.ready), path: attack.path.map(move) };
    }
    this.state = 'attack';
    Events.emit(attack.canParry === false ? 'danger' : 'enemyReady', this.origin);
    this.lastAttack = attack;
    if (attack.sprout) { this.weapon = attack.ready; Events.emit('vineRise', { ...Combat.segment(attack.ready, this.origin, this.facing), ground: this.origin.y, attack }); }
    this.action = new AttackAction(WeaponPhysics.paced(WeaponPhysics.fit(attack, this.arms.held, this.type.strength), this.anatomy.scale('attackSpeed')), this.weapon);
  }
  // 활을 겨눈다. 놓기 lock초 전에는 방향이 굳어 그 뒤에 움직이면 빗나간다
  aim(player) {
    const a = this.action, { speed, gravityScale, lock } = a.attack.shot;
    if (a.aim && a.attack.windup - a.time < lock) return;
    const from = this.muzzle, dx = player.origin.x - from.x, dy = player.y + player.h * 0.42 - from.y, time = Math.max(0.12, Math.abs(dx) / speed);
    a.aim = { vx: this.facing * speed, vy: dy / time - Physics.gravity * gravityScale * time / 2 };
  }
  get muzzle() { return { x: this.origin.x + this.facing * 26, y: this.origin.y - 64 }; } // 화살이 떠나는 곳
  release() { // 준비가 끝나고 휘두르거나 쏘는 순간
    const a = this.action, { shot, lunge, sprout } = a.attack;
    if (sprout) Events.emit('vineStrike', { ...Combat.segment(a.attack.path[0], this.origin, this.facing), ground: this.origin.y, facing: this.facing, attack: a.attack });
    if (shot) { a.landed = true; Events.emit('shoot', { ...this.muzzle, shooter: this, attack: a.attack, aim: a.aim }); return; }
    if (lunge?.jump) { this.vy = -Physics.gravity * a.attack.active / 2; this.grounded = false; }
    Events.emit('enemySwing', { ...this.origin, feel: HitFeel.of(a.attack), seconds: a.attack.active });
  }
  endAttack() {
    this.action = null;
    this.state = 'chase';
    const [least, spread] = this.tactics.cooldown ?? [0.3, 0.4];
    this.cooldown = least + this.random() * spread;
    this.canStagger = true;
  }

  get enraged() { return this.phase > 1; } // 마지막 페이즈의 보스는 얼굴까지 붉게 달아오른다
  get speed() { return (this.lesson?.speed ?? this.type.speed) * this.type.physique.agility * this.anatomy.scale('move'); }
  get grip() { return this.type.grip * this.anatomy.scale('grip'); }
  get armored() { return !!this.action?.armored; }
  // 빈틈이 없는 동안(다가오거나 공격하는 중)에는 무기로 흘려 받는다. 내 공격이 플레이어에게 그대로 맞았다면(scored) 끝난 뒤에도 빈틈이 없다.
  // 피하거나 막아 낸 공격의 빈틈, 휘청일 때는 그대로 다친다
  get warding() {
    return this.type.wary && !this.lesson?.open && this.arms.held && (this.state === 'chase' || (this.action && (this.action.scored || this.action.phase !== 'recovery'))) && !this.pressed ? this.type.wary : null;
  }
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
    const { dir, momentum, attack } = blow, { warding } = this, feel = HitFeel.of(attack);
    const wound = this.anatomy.receive(blow, guardOf(this));
    this.flash = 0.09;
    if (wound.fractured) Events.emit('fracture', { ...this.origin, height: this.h });
    if (wound.fatal) { // 마지막 일격에 몸이 날아가며 쓰러진다
      Body.push(this, dir * momentum * WeaponPhysics.shove(blow.weapon) * 1.5);
      this.fallDown({ dir, feel, at: blow.at, target: this, hitStop: feel.hitStop + 0.04 });
      return;
    }
    // 슈퍼아머 공격은 준비·공격 중에 맞아도 멈추지 않는다. 그래서 공격 버튼만 반복하면 진다.
    const open = !this.armored && !warding;
    if (open) Body.push(this, dir * momentum * WeaponPhysics.shove(blow.weapon));
    else this.action?.absorb(this.type.armorForce ?? 1);
    Body.flinch(this, dir, warding ? 60 : (130 + 90 * feel.weight) * feel.punch);
    if (open && this.canStagger) this.stagger(Math.max(stunTime(blow, wound, this.type.physique), this.action ? this.action.remaining : 0));
    this.loosen(attackValue(attack, 'posture') * (warding?.posture ?? 1));
  }
  // hit: 마지막 일격의 타격감. 피를 흘렸거나 떨어져서 쓰러졌으면 없다
  fallDown(hit = {}) {
    this.state = 'dead'; this.timer = 0; this.action = null; this.pressed = false;
    Events.emit('enemyDown', { x: this.origin.x, y: this.origin.y - this.h / 2, height: this.h, boss: !!this.type.boss, ...hit });
  }
  stagger(time) {
    this.timer = time;
    this.countered = false;
    this.state = 'stagger';
    this.action = null;
    this.cooldown = 0.2;
    this.canStagger = false;
  }
  // 공격이 패링당했다: 자기 무기의 운동량을 그대로 돌려받아 크게 휘청인다
  parried(dir, momentum, hardness, { stun = 1, posture = 0 } = {}) { // stun: 휘청이는 시간의 배율
    if (this.action?.attack.follow && this.type.relentless) { // 연속 공격은 한 번 막았다고 멈추지 않는다. 대신 자세가 깎인다
      this.loosen(posture);
      return;
    }
    const own = this.arms.held, load = WeaponPhysics.load({ momentum: 0, hardness: own.hardness, grip: this.grip },
      { momentum: momentum * 0.5 + PARRY_FORCE, hardness });
    this.stagger(this.type.parryStun * stun);
    this.countered = true;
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
    let clip = this.state === 'chase' ? (this.rousing > 0 ? 'rouse' : this.vx ? 'walk' : 'idle') : this.state, fade = this.state === 'stagger' ? 0.08 : 0.2, snap = this.state === 'stagger' || this.state === 'dead';
    if (this.state === 'attack') {
      const { phase, progress, attack } = this.action, ready = phase === 'windup';
      clip = attack.clips[ready ? 'ready' : 'strike'];
      fade = ready ? Math.min(0.3, attack.windup * 0.6) : Math.min(0.1, attack.active * 0.7);
      snap = !ready;
      if (phase === 'recovery' && progress > 0.6) { clip = 'idle'; fade = attack.recovery * 0.4; snap = false; } // 빈틈이 끝나 갈 때 서서히 몸을 세운다
    }
    this.anim.play(clip, fade, false, snap);
    this.anim.update(dt);
  }
  draw(ctx, alpha) {
    if (this.state === 'dead' && this.timer > this.fadeTime) return;
    const x = lerp(this.prevX, this.x, alpha) + this.w / 2, y = lerp(this.prevY, this.y, alpha) + this.h;
    this.type.draw(ctx, x, y, this);
  }
}
