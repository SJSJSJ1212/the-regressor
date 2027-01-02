// 모든 플레이어 캐릭터가 함께 쓰는 상태. 수치는 전부 p.character(Character Data)에서 읽는다.
// 모든 캐릭터가 쓸 새 동작(벽타기, 사다리 등)은 여기에, 한 캐릭터만의 동작은 그 캐릭터의 states에 추가한다.
//   allow      이 상태에서 할 수 있는 행동 (move, jump, dash, weave, attack, parry, skill, climb)
//   clip       보여줄 동작 [이름, 전환 시간, 확 바뀌는 동작인지(animation.js의 snap)]
//   moveScale  이동 속도 비율 (생략하면 1)
//   gravity    공중에서의 중력 배율을 직접 정할 때
//   lockFacing true면 움직여도 바라보는 방향이 바뀌지 않는다
//   turn       그림의 방향을 직접 정할 때 (몸을 비트는 동작)
const FREE = ['move', 'jump', 'dash', 'weave', 'attack', 'parry', 'skill'];
const AIR = [...FREE, 'climb'];

// 특별한 동작이 없을 때의 상태: 땅이면 idle/run, 공중이면 jump/fall
const locomotion = p => p.grounded ? (Math.abs(p.vx) > 25 ? 'run' : 'idle') : p.vy < 0 ? 'jump' : 'fall';
const airborne = p => p.grounded ? 'land' : locomotion(p);
const settleFeet = (p, dt) => Body.drive(p, 0, p.character.move.force, dt);

const PLAYER_STATES = {
  idle: { allow: FREE, next: locomotion, clip: () => ['idle', 0.24] },
  run: { allow: FREE, next: locomotion,
    clip: p => {
      if (Math.abs(p.vx) > (p.calm ? p.walkSpeed + 20 : 60) && (!p.inputDir || p.inputDir * p.vx < 0)) return ['skid', 0.07]; // 미끄러지며 멈춘다
      return ['run', 0.14]; // 느리면 걷는 동작이 된다 (player-engine.js의 animate)
    } },
  jump: { allow: AIR, next: airborne, clip: () => ['jump', 0.08] },
  fall: { allow: AIR, next: airborne, clip: () => ['fall', 0.16] },
  // 착지: 충격이 클수록 오래 몸을 웅크린다
  land: { allow: ['move'], moveScale: 0.35, clip: p => [p.landImpact > 0.6 ? 'landHeavy' : 'land', 0.04],
    next: (p, time) => time >= p.landLag || !p.grounded ? locomotion(p) : null },

  // 대시: 이동 기술. 짧게 돌진한다. 무적은 없다
  dash: { allow: ['jump'], gravity: () => 0, clip: () => ['dash', 0.06, true],
    enter(p) {
      p.facing = p.inputDir || p.facing;
      p.comboLeft = 0;
      p.emit('dash');
    },
    update(p) {
      const { distance, time, curve } = p.character.dash;
      p.vx = p.facing * distance * p.anatomy.scale('dash') / time * DASH_CURVES[curve](Math.min(1, p.state.time / time));
      p.vy = 0;
    },
    next(p, time) {
      if (time < p.character.dash.time) return null;
      p.vx = p.facing * Math.min(p.character.move.speed, Math.abs(p.vx));
      return locomotion(p);
    } },

  // 회피(위빙 시도): 거의 제자리에서 몸을 비튼다. window 안에 공격이 닿으면 성공해 weaving이 된다 (p.evade)
  dodge: { allow: [], clip: p => [p.dodge.clip, 0.05], turn: p => p.twist,
    enter(p) {
      p.comboLeft = 0;
      p.emit('weave');
    },
    update(p) { // 처음에 조금 움직이고 멈춘다
      const { distance, window, step } = p.character.weave, time = step ?? window;
      p.vx = p.state.time < time ? p.dodge.dir * distance / time : 0;
    },
    next(p, time) {
      if (time < p.character.weave[p.dodge.chain ? 'linkTime' : 'time']) return p.grounded ? null : 'fall';
      return p.dodge.chain ? 'weaving' : locomotion(p); // 이어진 위빙은 맞기 전까지 흐름이 끊기지 않는다
    } },
  // 위빙 성공: hold초 동안 회피를 다시 누르면 횟수 제한 없이 이어지고, 반격할 수도 있다
  weaving: { allow: ['jump', 'dash', 'weave', 'attack', 'parry', 'skill'], clip: p => [p.dodge.clip, 0.06], turn: p => p.twist,
    update: settleFeet,
    next: (p, time) => time >= p.character.weave.hold || !p.grounded ? locomotion(p) : null },

  attack: { allow: FREE.filter(a => a !== 'skill'), // 캔슬할 수 있는지는 공격 데이터의 cancel이 정한다
    update(p, dt) {
      const before = p.action.phase;
      p.action.update(dt);
      const { attack, phase } = p.action;
      if (before === 'windup' && phase === 'active') {
        p.emit(attack.heavy ? 'swingHeavy' : 'swing', { feel: HitFeel.of(attack), seconds: attack.active, grounded: p.grounded });
        if (p.grounded) p.vx = p.facing * Math.max(attack.step, p.vx * p.facing); // 발을 내딛는다
      }
      if (before === 'active' && phase !== 'active') { // 무기의 운동량이 몸을 끌고 간다
        Body.push(p, p.facing * p.swingMomentum * WeaponPhysics.carry);
        const ground = attack.heavy && p.grounded && Combat.groundHit(attack, p.origin, p.facing);
        if (ground) p.emit('groundHit', { ...ground, feel: HitFeel.of(attack) });
      }
    },
    exit(p) { p.action = null; },
    next: p => p.action.phase === 'done' ? locomotion(p) : null },

  // 패링: 처음 window초만 막는다. 그때까지 버튼을 누르고 있으면 방어로 이어지고, 뗐으면 무방비인 후딜
  parry: { allow: [], clip: p => [p.parrying ? 'parry' : 'parryMiss', p.parrying ? 0.03 : 0.12],
    enter(p) { p.shiftStance(); p.emit('parryStart'); },
    update: settleFeet,
    next: (p, time) => time <= p.parryWindow ? null : p.holdingGuard && time - p.parryWindow < 0.05 ? 'guard'
      : time >= p.character.parry.window + p.character.parry.recovery ? locomotion(p) : null },
  // 방어: 누르고 있는 동안 앞에서 온 공격을 받아낸다. 자세가 다 깎이면 무너진다
  guard: { allow: ['move', 'jump', 'dash', 'weave', 'attack'], lockFacing: true, clip: p => [Math.abs(p.vx) > 25 ? 'guardWalk' : 'guard', 0.08],
    enter(p) { if (p.sinceStance > p.parryWindow + 0.1) p.shiftStance(); }, // 패링에서 이어졌으면 그 자세 그대로 버틴다
    exit(p) { p.parryRest = p.character.parry.rest; },
    next: p => p.holdingGuard && p.grounded && p.arms.held ? null : locomotion(p) },
  // 자동 파쿠르: 벽 끝을 잡고(hang) → 몸을 끌어올려(pull) 위에 선다
  climb: { allow: [], gravity: () => 0, clip: p => p.state.time < p.character.climb.hang ? ['hang', 0.05] : ['climb', 0.1],
    enter(p) { p.facing = p.ledge.dir; p.emit('grab'); },
    update(p) {
      const { hang, pull } = p.character.climb, { from, to } = p.ledge, t = clamp((p.state.time - hang) / pull, 0, 1);
      p.vx = p.vy = 0;
      const grip = Math.max(from.y, to.y + p.h - 10), settle = Math.min(1, p.state.time / hang); // 손이 벽 끝에 닿는 높이로 매달렸다가
      p.y = lerp(lerp(from.y, grip, settle), to.y, Math.min(1, t / 0.7));                        // 먼저 위로, 발이 턱을 넘은 뒤에 앞으로
      p.x = lerp(from.x, to.x, clamp((t - 0.7) / 0.3, 0, 1));
    },
    exit(p) { p.ledge = null; },
    next: (p, time) => time >= p.character.climb.hang + p.character.climb.pull ? 'idle' : null },

  // 무기가 튕겨 나가 자세가 무너졌다
  recoil: { allow: [], clip: () => ['recoil', 0.07, true],
    update: settleFeet,
    next: (p, time) => time >= p.character.combat.recoilTime ? locomotion(p) : null },

  // 맞았지만 쓰러지지 않았다 (부위 손상은 anatomy에 남는다). 이 동안에도 무적은 아니다
  hurt: { allow: [], clip: () => ['hurt', 0.07, true],
    enter(p) { p.action = null; p.comboLeft = 0; },
    update: settleFeet,
    next: (p, time) => time >= p.stunTime ? locomotion(p) : null },

  // 자세가 무너졌다: 큰 경직. 끝나면 자세가 다시 찬다. 처형 시스템은 p.broken을 확인하면 된다
  broken: { allow: [], clip: () => ['recoil', 0.09, true],
    enter(p) { p.action = null; p.comboLeft = 0; p.emit('postureBreak', { height: p.h }); },
    exit(p) { p.posture.refill(); },
    update: settleFeet,
    next: (p, time) => time >= p.character.posture.breakTime ? locomotion(p) : null },

  // 공격 밟기: 무기를 누르고(press) → 상대를 짚고 회전하며 넘어가 → 뒤로 내려온다
  vault: { allow: [], clip: p => p.vault.flying ? ['vault', 0.08] : ['press', 0.04],
    gravity: p => p.vault.flying ? 1 : 0,
    enter(p) {
      p.facing = p.vault.dir;
      p.vault.enemy.pressed = true;
      p.emit('attackStep');
    },
    update(p) {
      const v = p.vault, VAULT = p.character.vault, time = p.state.time - VAULT.press;
      if (time < 0) { p.vx = 0; p.vy = VAULT.sink; return; } // 무기와 함께 눌려 내려간다
      if (!v.flying) {
        v.flying = true;
        const height = Math.max(20, p.origin.y - (v.enemy.origin.y - v.enemy.h - VAULT.clearance));
        const rise = Math.sqrt(2 * height / Physics.gravity);
        const drop = Math.sqrt(2 * (v.enemy.h + VAULT.clearance) / Physics.gravity);
        const distance = Math.abs(v.enemy.origin.x - p.origin.x) + VAULT.behind;
        v.from = (v.enemy.origin.x - p.origin.x) * v.dir || 1; // 상대까지의 거리
        p.vy = -Physics.gravity * rise;
        p.vx = v.dir * distance / (rise + drop);
        v.enemy.shoved(-v.dir * Body.mass(p) * VAULT.shove);
        p.emit('vault');
      }
      // 상대 바로 위에서 정확히 거꾸로 서서 짚고, 조작이 풀릴 때 한 바퀴가 끝난다
      const past = (p.origin.x - v.enemy.origin.x) * v.dir;
      const turn = past < 0 ? 1 + past / v.from : 1 + past / (VAULT.behind * VAULT.release);
      v.spin = clamp(turn, 0, 2) * Math.PI;
    },
    next(p, time) {
      const v = p.vault, VAULT = p.character.vault, passed = (p.origin.x - v.enemy.origin.x) * v.dir > VAULT.behind * VAULT.release;
      return (v.flying && (passed || p.grounded)) || time > 1.2 ? airborne(p) : null;
    },
    exit(p) {
      p.vault.enemy.pressed = false;
      p.facing = -p.vault.dir; // 상대의 등을 바라본다
      p.vault = null;
      p.abilities.notify('step'); // 공중에서 다시 점프할 수 있다
    } },

  dead: { allow: [], clip: () => ['die', 0.05],
    enter(p) { p.action = null; },
    update(p, dt) { if (p.grounded) p.vx *= 1 - damp(8, dt); } }
};
