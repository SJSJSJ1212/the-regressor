// Player Engine: 모든 플레이어 캐릭터가 함께 쓰는 조작·이동·전투의 몸통.
// 입력을 받아 상태(player-states.js)가 허락한 행동을 하고, 수치는 전부 character(character.js)에서 읽는다.
// 특정 캐릭터를 위한 if문을 여기에 넣지 않는다. 다른 점은 Character Data에 적는다.
const CANCELS = ['parry', 'weave', 'jump', 'dash']; // 공격을 끊고 이어 갈 수 있는 행동

class PlayerEngine {
  // keys: { left, right, jump, attack, guard, dodge, skill, regress } 행동마다 키 목록
  constructor(spawn, character, keys) {
    this.spawn = spawn;       // 시작할 때 발이 놓이는 위치
    this.keys = keys;
    this.become(character);
  }
  // 이 캐릭터가 되어 처음 상태로 시작한다
  become(character) {
    this.character = character;
    this.w = character.body.w; this.h = character.body.h; // 충돌 상자 (그림보다 조금 작음)
    this.mass = character.body.mass;
    this.states = { ...PLAYER_STATES, ...character.states };
    this.reset();
  }
  // 상태가 허락하고, 다친 부위 때문에 막히지 않은 행동인지
  can(action) {
    return this.state.allows(action) && !this.anatomy.blocks(action)
      && (!CANCELS.includes(action) || !this.action || this.action.cancelable(action)); // 공격 중이면 캔슬 가능 구간에서만
  }
  has(trait) { return !!this.character.specialAbility[trait]; }
  reset() {
    this.x = this.prevX = this.spawn.x - this.w / 2;
    this.y = this.prevY = this.spawn.y - this.h;
    this.vx = this.vy = 0;
    this.gravityScale = 1;
    this.contacts = Collision.noContacts();
    this.grounded = true;
    this.stairs = false;                // 계단을 밟고 있는지 (Physics.walkStairs)
    this.peak = this.spawn.y;           // 땅에서 떨어진 뒤 가장 높았던 발의 높이. 낙하 피해를 정한다
    this.landImpact = this.landLag = 0; // 마지막 착지의 충격(0~1)과 웅크리는 시간
    this.lagVx = this.sway = 0;         // 관성으로 상체가 쏠리는 정도
    this.anatomy = new Anatomy(this.character.physique, this.character.injuries); // 여섯 부위와 출혈
    this.posture = new Posture(this.character.posture);
    this.stunTime = 0;      // 이번에 맞은 경직의 길이
    this.weaponIndex = 0;
    this.arms = new Armament(this.loadout.weapon);
    this.vault = null;      // 넘어가는 중인 상대 { enemy, dir, flying, from, spin }
    this.facing = 1;
    this.turn = 1;          // 그림의 방향. facing을 부드럽게 따라간다
    this.state = new StateMachine(this.states, 'idle');
    this.abilities = new AbilitySet(this.character.abilities);
    this.dodge = null;      // 마지막 위빙 { dir 움직이는 방향, clip 동작, chain 몇 번째 연속 위빙인지, beat 몇 번째 동작인지 }
    this.sinceWeave = Infinity; // 마지막 위빙부터 지난 시간
    this.stance = -1;        // 몇 번째 방어 자세인지 (guard.stances)
    this.sinceStance = Infinity; // 방어 자세를 바꾼 뒤 지난 시간
    this.danger = null;     // 적의 공격이 닿기까지 남은 시간(초). 곧 닿을 공격이 없으면 null (전투 규칙이 알려준다)
    this.insight = 1;       // 외운 공격을 상대할 때 패링과 위빙의 판정 시간이 늘어나는 배율
    this.sinceDodge = Infinity; // 회피를 마지막으로 누른 뒤 지난 시간
    this.mashed = false;    // 회피를 연달아 눌러 위빙할 수 없는 상태
    this.parryRest = 0;     // 다시 패링할 수 있을 때까지
    this.ledge = null;      // 붙잡은 벽 끝 { dir, from, to }
    this.safe = 0;          // 위빙 성공으로 얻은 남은 무적 시간
    this.slip = false;      // 시간 감속을 켰는지 (game/skills/time-slip.js)
    this.jumpWait = this.dodgeWait = this.attackWait = this.parryWait = 0; // 미리 누른 키를 기억하는 시간
    this.coyote = 0;
    this.cornerSlack = this.character.jump.corner ?? 0; // 천장 모서리 보정 거리 (Physics.slip)
    this.jumping = false;   // 점프 키로 올라가는 중인지 (짧은 점프 판정용)
    this.action = null;     // 진행 중인 검 공격
    this.combo = 0;         // 몇 번째 연타인지
    this.comboLeft = 0;     // 연타가 이어지는 남은 시간
    this.held = null;       // 공격하는 동안 무기 위치에 손을 맞춘 자세
    this.stride = 0;        // 발소리를 내기 위한 이동 거리
    this.calm = false;      // 싸우지 않는 곳이라 걷는다. 게임이 매 순간 정한다
    this.anim = new Animator(this.character.look.clips, 'idle');
  }
  get origin() { return { x: this.x + this.w / 2, y: this.y + this.h }; } // 두 발 사이
  get inputDir() { return Input.isDown(...this.keys.right) - Input.isDown(...this.keys.left); }
  get dead() { return this.state.is('dead'); }
  get deadTime() { return this.dead ? this.state.time : 0; }
  get parryWindow() { return this.character.parry.window * this.anatomy.scale('parry') * this.insight; }
  get weaveWindow() { return this.character.weave.window * this.insight; }
  get parrying() { return this.state.is('parry') && this.state.time <= this.parryWindow; }
  get guarding() { return this.state.is('guard'); }
  get holdingGuard() { return Input.isDown(...this.keys.guard); }
  get pickRange() { return this.character.pickRange; }
  get swingMomentum() { return this.action ? WeaponPhysics.momentum(this.action.attack, this.arms.held) : 0; }
  get dashing() { return this.state.is('dash'); }
  get evading() { return this.state.is('dodge') && this.state.time <= this.weaveWindow; } // 지금 닿는 공격은 흘린다
  get weaving() { return this.state.is('weaving') || (this.state.is('dodge') && this.dodge.chain > 0); } // 잔상이 남는 동안
  get invincible() { return this.safe > 0 || (this.dashing && this.character.dash.invincible > 0); } // 위빙에 성공한 직후, 또는 무적 대시를 하는 동안
  get timeSlip() { return this.slip && !this.dead && !!this.character.timeSlip; }
  get worldScale() { return this.timeSlip ? this.character.timeSlip.scale : 1; } // 세상의 시간 배율. 적과 화살, 스테이지에 곱한다
  get handless() { const { leftArm, rightArm } = this.anatomy.parts; return leftArm.severed && rightArm.severed; }
  get broken() { return this.state.is('broken'); } // 자세가 무너져 무방비인지
  get twist() { // 몸을 비틀면 옆모습이 좁아졌다가 돌아온다
    const { window, hold } = this.character.weave, { time } = this.state;
    const p = this.state.is('dodge') ? Math.min(1, time / window) * 0.5 : 0.5 + Math.min(1, time / hold) * 0.5;
    return this.facing * (1 - 0.55 * Math.sin(Math.PI * p));
  }
  get loadout() { // 다친 부위가 콤보를 바꿀 수 있다
    const { weapon, moveset } = this.character.weapons[this.weaponIndex];
    return { weapon, moveset: this.anatomy.moveset ?? moveset };
  } // 지금 쓰는 무기와 콤보
  get combos() { return this.loadout.moveset.combo; }
  get rest() { // 평소 무기를 든 위치. 긴 무기는 그만큼 길다
    const { moveset, weapon } = this.loadout;
    return { ...moveset.rest, length: moveset.rest.length * (weapon.reach ?? 1) };
  }
  // 슈퍼아머로 버티는 중인지. 공격이 끊기지 않을 뿐, 피해는 똑같이 받는다
  get armored() { return !!this.action?.armored; }
  get grip() { return this.character.body.grip * this.anatomy.scale('grip') * (this.armored ? this.character.combat.armorGrip : 1); }
  emit(name, extra) { Events.emit(name, { ...this.origin, facing: this.facing, ...extra }); }

  update(dt, world) {
    this.prevX = this.x; this.prevY = this.y;
    this.readTimers(dt);
    if (!this.dead && this.anatomy.update(dt)) this.bleedOut();

    this.trySkills();
    if (this.can('parry')) this.tryParry();
    this.tryDodge();
    if (this.can('attack')) this.tryAttack();
    this.state.update(this, dt);
    if (this.can('move')) this.move(dt);
    if (this.can('jump')) this.tryJump();

    this.fall(dt, world);
    if (this.can('climb')) this.tryClimb(world);
    this.state.settle(this);
    this.turn = this.state.current.turn?.(this) ?? lerp(this.turn, this.facing, damp(24, dt));
    if (this.arms.update(dt, world, this, !this.dead && !this.handless)) this.emit('pickUp');
    Body.updateSway(this, dt);
    this.countSteps(dt);
    this.animate(dt);
  }
  readTimers(dt) {
    const { jump, dodgeBuffer, combat, parry, weave } = this.character;
    const wait = (keys, time, left) => Input.wasPressed(...keys) ? time : left - dt;
    this.jumpWait = wait(this.keys.jump, jump.buffer, this.jumpWait);
    this.dodgeWait = wait(this.keys.dodge, dodgeBuffer, this.dodgeWait);
    this.sinceDodge += dt;
    if (Input.wasPressed(...this.keys.dodge)) { this.mashed = this.sinceDodge < (weave?.rest ?? 0); this.sinceDodge = 0; }
    this.parryRest = Math.max(0, this.parryRest - dt);
    this.attackWait = wait(this.keys.attack, combat.buffer, this.attackWait);
    this.parryWait = wait(this.keys.guard, parry.buffer, this.parryWait);
    this.coyote = this.grounded ? jump.coyote : this.coyote - dt;
    this.comboLeft -= dt; this.sinceWeave += dt; this.sinceStance += dt;
    this.posture.update(dt * this.anatomy.scale('posture') * (this.guarding ? 0.3 : 1));
    this.safe = Math.max(0, this.safe - dt);
    this.abilities.update(dt, this);
  }
  fall(dt, world) {
    if (this.vy >= 0) this.jumping = false;
    const holding = !this.jumping || Input.isDown(...this.keys.jump);
    this.gravityScale = this.grounded ? 1
      : this.state.current.gravity?.(this) ?? Physics.airGravity(this.vy, this.character.jump.gravity, holding);
    const wasGrounded = this.grounded, speed = this.vy;
    Physics.step(this, world, dt);
    const { y } = this.origin, drop = wasGrounded ? 0 : y - this.peak;
    if (this.grounded || this.vy <= 0) this.peak = y;
    if (!this.grounded || wasGrounded) return;
    const { landing } = this.character, impact = Body.impact(speed, landing);
    this.landImpact = impact;
    this.landLag = landing.lag + landing.heavyLag * impact * impact;
    this.emit(impact > 0.6 ? 'landHeavy' : 'land', { impact });
    if (drop > landing.safe && !this.dead) this.crash((drop - landing.safe) / (landing.bone * this.character.physique.boneStrength - landing.safe));
  }
  // 너무 높은 곳에서 떨어졌다: 다리를 다치고, 높을수록 오래 일어나지 못한다
  crash(force) {
    const { fractured, text } = this.anatomy.tumble(force, this.facing > 0 ? 'rightLeg' : 'leftLeg');
    this.landLag += 0.2 + 0.35 * Math.min(force, 1.5);
    this.emit('fallHurt', { text, force });
    if (fractured) this.emit('fracture', { height: this.h * 0.4 });
  }

  // 회피 버튼: 공격이 곧 닿으면 위빙, 아니면 대시. 위빙에 성공한 흐름 안에서는 항상 위빙으로 이어진다
  tryDodge() {
    if (this.dodgeWait <= 0 || !this.grounded) return;
    const { weave } = this.character, chained = this.state.is('weaving');
    const close = weave && !this.mashed && this.danger !== null && this.danger <= this.weaveWindow;
    if (weave && this.can('weave') && (chained || (close && this.abilities.ready('weave', this)))) this.weave(chained);
    else if (this.can('dash') && this.abilities.ready('dash', this)) {
      this.abilities.use('dash');
      this.dodgeWait = 0;
      this.state.change(this, 'dash');
    }
  }
  weave(chained) {
    const { weave } = this.character;
    if (!chained) this.abilities.use('weave');
    this.dodgeWait = 0;
    const dir = this.inputDir, chain = chained ? this.dodge.chain + 1 : 0, beat = chained || this.sinceWeave < weave.flow ? this.dodge.beat + 1 : 0; // 바라보는 방향은 바뀌지 않는다
    const clips = weave.clips[!dir ? 'still' : dir === this.facing ? 'front' : 'back'];
    this.dodge = { dir, clip: clips[beat % clips.length], chain, beat };
    this.sinceWeave = 0;
    this.state.change(this, 'dodge');
  }
  // 비트는 몸 옆으로 공격이 스쳐 지나갔다
  evade() {
    const { weave } = this.character;
    this.safe = weave.invincible;
    this.sinceDodge = Infinity;
    this.state.change(this, 'weaving');
    this.emit('evade', { color: weave.ghost.color });
  }
  trySkills() { // anytime: 동작 중에도 쓸 수 있는 스킬
    const free = this.can('skill');
    for (const [id, skill] of Object.entries(this.character.skills)) {
      if (this.dead || !(free || skill.anytime)) continue;
      if (!Input.wasPressed(...this.keys[skill.button]) || !this.abilities.ready(id, this)) continue;
      this.abilities.use(id);
      if (skill.run) skill.run(this); else this.state.change(this, id);
      return;
    }
  }
  // 다음 무기로 바꾼다 (메뉴에서 쓴다). 바꿨으면 true
  swapWeapon() {
    const { weapons } = this.character;
    if (weapons.length < 2 || !this.arms.held || !this.grounded || !this.state.allows('skill')) return false;
    this.weaponIndex = (this.weaponIndex + 1) % weapons.length;
    this.arms = new Armament(this.loadout.weapon);
    this.comboLeft = 0; // 다른 무기의 콤보는 1타부터
    this.emit('swap', { weapon: this.loadout.weapon });
    return true;
  }
  tryJump() {
    if (this.jumpWait <= 0) return;
    if (this.coyote <= 0) {
      if (!this.abilities.ready('airJump', this)) return;
      this.abilities.use('airJump');
    }
    this.leap(this.character.jump.speed * this.anatomy.scale('jump'));
    this.jumping = true;
    this.emit('jump');
  }
  leap(speed) { // 위로 튀어 오른다. 베던 중이면 공격을 캔슬한다
    this.vy = -speed;
    this.grounded = false;
    this.jumpWait = this.coyote = 0;
    this.jumping = false;
    this.state.change(this, 'jump');
  }
  stepOnAttack(enemy) { // 적의 공격을 밟았다: 무기를 누르고 상대를 넘어간다
    const dir = Math.sign(enemy.origin.x - this.origin.x) || -enemy.facing;
    this.vault = { enemy, dir, flying: false, from: 0, spin: 0, clone() { return { ...this }; } };
    this.jumping = false;
    this.state.change(this, 'vault');
  }
  shiftStance() { this.stance = (this.stance + 1) % this.character.guard.stances; this.sinceStance = 0; }
  // 방어 버튼: 누른 순간은 패링, 계속 누르고 있으면 방어. 방어를 막 풀었다면 방어만 된다
  tryParry() {
    if (!this.grounded || !this.arms.held) return;
    const fresh = this.parryWait > 0 && this.parryRest <= 0;
    if (!fresh && !(this.holdingGuard && !this.action)) return;
    this.parryWait = 0;
    this.facing = this.inputDir || this.facing;
    this.state.change(this, fresh ? 'parry' : 'guard');
  }
  // 앞에 잡을 수 있는 벽 끝이 있으면 붙잡고 올라간다. 빠르게 솟구치는 중이면 그대로 넘게 둔다
  tryClimb(world) {
    const { climb } = this.character, dir = this.inputDir, { wall } = this.contacts;
    if (!climb || this.grounded || !dir || wall?.side !== dir || this.vy < -climb.rise) return;
    const x = dir > 0 ? wall.box.x : wall.box.x + wall.box.w - this.w; // 올라선 뒤의 위치
    const column = { x: dir > 0 ? wall.box.x : wall.box.x + wall.box.w - 1, y: this.y - climb.reach, w: 1, h: climb.reach + this.h * climb.low };
    const solid = area => world.colliders(area).filter(b => SURFACES[b.surface].blocks({ body: this, axis: 'x', dir, box: b, before: 0 }) && Collision.overlaps(area, b));
    for (const { y } of solid(column).sort((a, b) => a.y - b.y)) {
      if (y < column.y) continue; // 손이 닿지 않는다
      const stand = { x, y: y - this.h, w: this.w, h: this.h }, rise = { x: this.x, y: y - this.h, w: this.w, h: this.h };
      if (solid(stand).length || solid(rise).length) continue; // 설 자리가 없다
      this.ledge = { dir, from: { x: this.x, y: this.y }, to: { x, y: y - this.h } };
      this.jumping = false;
      this.state.change(this, 'climb');
      return;
    }
  }
  // 패링 성공: 받은 운동량만큼 뒤로 밀리지만 다치지 않고, 자세를 되찾고, 바로 움직일 수 있다
  parried(dir, momentum) {
    const load = WeaponPhysics.load({ momentum: 0, hardness: this.arms.held.hardness, grip: this.character.parry.brace }, { momentum, hardness: 1 });
    Body.push(this, dir * momentum * 0.7 * Math.min(load, 1.5));
    this.state.change(this, 'idle');
    this.posture.gain(this.character.parry.reward);
  }
  // 자세를 깎는다. 0이 되면 하던 행동이 무엇이든 무너진다
  loosen(amount) { if (this.posture.hit(amount)) this.state.change(this, 'broken'); }
  // 무기끼리 부딪혀 졌다
  loseClash(outcome, dir, momentum) {
    this.state.change(this, 'recoil');
    Body.push(this, dir * momentum);
    if (outcome !== 'drop') return;
    this.arms.drop(this.origin.x, this.origin.y - 66, dir, momentum);
    this.emit('disarm');
  }
  tryAttack() {
    if (this.attackWait <= 0 || !this.arms.held) return;
    const { combos } = this, { chainAt, comboTime } = this.character.combat;
    const last = this.combo === combos.length - 1; // 마지막 일격은 빈틈이 끝나야 한다
    const chain = this.action && this.action.phase === 'recovery' && this.action.progress >= chainAt && !last;
    if (this.action && !chain) return;
    this.combo = this.comboLeft > 0 ? (this.combo + 1) % combos.length : 0;
    this.facing = this.inputDir || this.facing;
    this.state.change(this, 'attack');
    const fitted = WeaponPhysics.fit(combos[this.combo], this.arms.held, this.character.body.strength);
    const attack = WeaponPhysics.paced(fitted, this.anatomy.scale('attackSpeed'), this.character.combat.tempo), pose = this.anim.pose;
    this.action = new AttackAction(attack, { ...attack.ready, angle: pose.sword, length: pose.blade * this.rest.length });
    this.comboLeft = this.action.remaining + comboTime;
    this.attackWait = 0;
  }
  // 공격에 맞았다 (blow: engine/damage.js). 얼마나 다치는지는 무기와 몸이 정한다. 쓰러졌으면 true
  takeHit(blow) {
    const { dir, momentum, attack } = blow, { guard } = this.character, feel = HitFeel.of(attack), hit = { dir, feel, at: blow.at, hitStop: feel.hitStop, target: this };
    const blocked = this.guarding && dir !== this.facing && attack.canGuard !== false; // 앞에서 온 공격만 막는다
    const wound = this.anatomy.receive(blow, blocked ? guard : guardOf(this));
    if (wound.severed) {
      this.emit('sever', { part: wound.part, dir, height: this.h, at: blow.at, seized: !!attackValue(attack, 'severs') });
      if (this.handless && this.arms.held) this.arms.drop(this.origin.x, this.origin.y - 50, dir, momentum);
    }
    if (wound.fatal) { this.die(dir, momentum); return true; }
    if (blocked) {
      this.shiftStance();
      Body.push(this, dir * momentum * 0.5);
      this.emit('guard', { ...hit, text: wound.fractured ? wound.text : '' }); // 충격에 뼈가 부러졌을 때만 말로 알린다
      if (wound.fractured) this.emit('fracture', { height: this.h });
      this.loosen(attackValue(attack, 'posture') * guard.posture);
      return false;
    }
    if (this.armored) this.action.absorb(this.character.combat.armorForce);
    else {
      this.stunTime = chainStun(attack, stunTime(blow, wound, this.character.physique));
      this.state.change(this, 'hurt');
      Body.push(this, dir * momentum * WeaponPhysics.shove(blow.weapon));
    }
    this.combo %= this.combos.length; // 콤보가 짧은 것으로 바뀌었을 수 있다
    Body.flinch(this, dir, 120 + 80 * feel.weight);
    this.emit('hurt', { ...hit, text: wound.text });
    if (wound.fractured) this.emit('fracture', { height: this.h });
    this.loosen(attackValue(attack, 'posture'));
    return false;
  }
  // 피를 너무 많이 흘렸다. 다치게 한 공격이 죽음의 원인이 된다
  bleedOut() {
    const { source, attack } = this.anatomy.cause ?? {};
    this.die(-this.facing, 0);
    this.emit('death', { dir: 0, enemyType: source, attack, bled: true });
  }
  die(dir, momentum = 12000) { // dir: 밀려나는 방향, momentum: 맞은 무기의 운동량
    this.state.change(this, 'dead');
    this.facing = -dir;
    this.vx = dir * momentum / Body.mass(this); this.vy = -260;
    this.jumping = false;
  }
  get walkSpeed() { const { walk, speed } = this.character.move; return walk ?? Math.min(150, speed * 0.45); }
  move(dt) {
    const dir = this.inputDir, a = this.action, m = this.character.move;
    if (dir && !a && !this.state.current.lockFacing) this.facing = dir; // 베는 동안에는 방향 고정
    const speed = a && this.grounded ? m.speed * m.attack : this.guarding ? m.speed * this.character.guard.moveScale : this.calm ? this.walkSpeed : m.speed; // 걷는 곳에서는 뛰어올라도 빨라지지 않는다
    Body.drive(this, dir * speed * (this.state.current.moveScale ?? 1) * this.anatomy.scale('move'), m.force, dt);
  }
  countSteps(dt) {
    const speed = Math.abs(this.vx);
    if (!this.grounded || speed < 60 || this.dashing || this.dead) return;
    this.stride += speed * dt;
    if (this.stride < 80) return;
    this.stride = 0;
    this.emit('step');
  }

  get pose() { return this.held ?? this.anim.pose; } // 지금 보여 줄 자세
  animate(dt) {
    this.held = null;
    if (this.action) { this.animateAttack(dt); return; }
    const a = this.anim, m = this.character.move;
    const [wanted, fade, snap] = this.state.current.clip(this), clip = this.anatomy.clip(wanted);
    const name = clip === 'run' && Math.abs(this.vx) < m.speed * 0.68 ? 'walk' : clip; // 다리를 다쳤거나 막 출발했으면 걷는다
    a.play(name, fade, false, snap);
    // 발이 미끄러져 보이지 않게 달리는 속도에 맞춰 재생
    this.playPaced(name, dt);
  }
  playPaced(name, dt) {
    const pace = { run: this.character.move.speed, walk: this.walkSpeed, guardWalk: 130 }[name];
    this.anim.update(dt, pace ? Math.max(0.4, Math.abs(this.vx) / pace) : 1);
  }
  animateAttack(dt) {
    const { phase, progress, attack } = this.action;
    if (phase === 'windup') this.anim.play(attack.clips.ready, attack.windup * 0.75); // 힘을 모은 자세로 잠깐 멈췄다가
    else if (phase === 'active') this.anim.play(attack.clips.strike, attack.active * 0.7, false, true); // 단번에 휘두르고
    else if (progress > 0.4) { // 다음 행동(서기, 걷기, 떨어지기)으로 서서히 풀린다
      const next = !this.grounded ? 'fall' : Math.abs(this.vx) > 60 && this.inputDir ? 'walk' : 'idle';
      this.anim.play(this.anatomy.clip(next), attack.recovery * 0.55);
    }
    this.playPaced(this.anim.name, dt);
    const { rest } = this, w = this.action.weapon(rest); // 검은 실제 판정과 같은 각도로 그린다
    this.anim.pose = { ...this.anim.pose, sword: w.angle, blade: w.length / rest.length };
    const { look } = this.character, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    const follow = phase === 'windup' ? smooth(progress / 0.6) : phase === 'active' ? 1 : 1 - smooth((progress - 0.35) / 0.5);
    this.held = look.reach ? look.reach(this.anim.pose, w, follow, look.scale) : null; // 손도 판정이 있는 자리를 쥔다
  }
  draw(ctx, alpha) {
    const x = lerp(this.prevX, this.x, alpha) + this.w / 2;
    const y = lerp(this.prevY, this.y, alpha) + this.h;
    this.character.look.draw(ctx, x, y, this.turn, Body.leaned(this.pose, this), this.drawing);
  }
  // 지금 하는 동작. 관절 대신 프레임 그림을 쓰는 모델이 몇 번째 그림인지 고를 때 본다
  //   weapon 공격 판정이 있는 무기의 위치. length는 평소 길이에 대한 비율이고 음수면 반대쪽이다
  get acting() {
    const { anim, action, rest } = this, out = { name: anim.name, time: anim.time, duration: anim.clips[anim.name].duration, grounded: this.grounded, sway: (this.sway ?? 0) * this.facing, stance: this.stance, stanceTime: this.sinceStance };
    if (!action) return out;
    const w = action.weapon(rest);
    return { ...out, attack: action.attack.id, phase: action.phase, progress: action.progress, weapon: { ...w, length: w.length / rest.length } };
  }
  get drawing() { return { look: this.character.look, weapon: this.arms.held, spin: this.vault ? this.vault.spin : 0, missing: this.anatomy.missing,
    act: this.acting,
    flow: { x: this.lagVx * this.facing, y: this.grounded ? 0 : this.vy, time: this.anim.time } }; } // flow: 옷자락과 머리카락이 날리는 방향(px/s)
  // 지금 모습을 기억해 두었다가 잔상으로 그리는 함수. tint: 한 가지 색으로 칠할 때
  afterimage(tint) {
    const { x, y } = this.origin, { turn, drawing, character } = this, { pose } = this;
    return ctx => character.look.draw(ctx, x, y, turn, pose, { ...drawing, tint });
  }
}
