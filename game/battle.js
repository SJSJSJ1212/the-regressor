// 전투 규칙: 몸, 무기 충돌, 내 공격, 패링, 밟기, 적의 공격을 각각 따로 확인한다
const hitPoint = (target, dir) => ({ x: target.origin.x, y: target.origin.y - target.h * 0.6, dir });
const segmentOf = who => Combat.segment(Combat.pathAt(who.action.attack, who.action.progress), who.origin, who.facing);
const CLASH_POSTURE = 0.5; // 무기가 부딪쳤을 때 서로 받는 자세 피해의 비율
// 때린 쪽의 무기, 속도, 힘과 맞은 높이를 모아 타격을 만든다 (engine/damage.js)
const learnFrom = enemy => Events.emit('experienced', { enemyType: enemy.type, attack: enemy.action.attack }); // 이 공격을 몸으로 겪었다
// 맞은 자국: 무기가 몸에 닿은 자리와 무기가 지나가는 방향. 이펙트에만 쓴다
function markOf(who, target, contact) {
  const { attack, progress } = who.action, inside = target.w * 0.3;
  const way = who.way ?? Combat.motion(attack, progress, who.facing); // 화살은 날아가던 방향(way)을 스스로 알려준다
  return { x: clamp(contact.x, target.x + inside, target.x + target.w - inside), y: clamp(contact.y, target.y + 8, target.y + target.h - 12), way };
}
function blowFrom(who, target, contact, dir, momentum, source = null) {
  const { attack } = who.action;
  return { at: markOf(who, target, contact), weapon: who.arms.held, attack, speed: WeaponPhysics.speed(attack), power: who.anatomy.scale('power') * who.action.force,
    height: (contact.y - target.y) / target.h, dir, momentum, source };
}
const isSwinging = who => who.action && who.action.phase === 'active' && !who.action.landed;

// 적의 몸에 닿음. 지금은 통과할 수 있고 닿은 사실만 기록한다
function touchEnemy(player, enemy) {
  if (Collision.overlaps(player, enemy)) player.contacts.enemy = enemy;
}
// 휘두르는 무기끼리 부딪힘: 두 휘두르기는 서로 막혀 힘을 잃고, 약한 쪽은 튕기거나 무기를 놓친다
function clashWeapons(player, enemy) {
  if (!isSwinging(player) || !isSwinging(enemy)) return;
  const mine = segmentOf(player), theirs = segmentOf(enemy);
  const point = Combat.meeting(mine, theirs, player.action.attack.radius + enemy.action.attack.radius);
  if (!point) return;
  const a = { momentum: player.swingMomentum, hardness: player.arms.held.hardness * attackValue(player.action.attack, 'hardness'), grip: player.grip };
  const b = { momentum: enemy.swingMomentum, hardness: enemy.arms.held.hardness * attackValue(enemy.action.attack, 'hardness'), grip: enemy.grip };
  const [mineResult, theirResult] = WeaponPhysics.clash(a, b);
  // 슈퍼아머로 버텨 내면 상대 무기만 막히고 내 공격은 그대로 밀고 나간다
  const strain = [player, enemy].map(who => attackValue(who.action.attack, 'posture') * CLASH_POSTURE);
  const pushThrough = player.armored && mineResult === 'hold';
  player.action.landed = !pushThrough;
  enemy.action.landed = true;
  if (!pushThrough) enemy.action.scored = true; // 무기끼리 부딪친 것은 막아 낸 것이 아니다. 적은 곧바로 다시 빈틈을 감춘다
  Events.emit('clash', { ...point, dir: enemy.facing, hitStop: 0.05 });
  if (pushThrough) Events.emit('armor', { ...point, dir: player.facing });
  if (theirResult !== 'hold') enemy.loseClash(theirResult, player.facing, a.momentum);
  if (mineResult !== 'hold') player.loseClash(mineResult, enemy.facing, b.momentum);
  enemy.loosen(strain[0]);
  player.loosen(strain[1]);
}
function hitEnemy(player, enemy) {
  const contact = player.action?.contact(player.origin, player.facing, enemy);
  if (!contact) return;
  player.action.landed = true;
  const { attack } = player.action, feel = HitFeel.of(attack);
  const warded = enemy.warding; // 빈틈이 없는 상대: 불꽃만 튄다
  const blow = blowFrom(player, enemy, contact, player.facing, player.swingMomentum * WeaponPhysics.knock);
  Events.emit(warded ? 'deflect' : attack.heavy ? 'hitHeavy' : 'hit', { ...hitPoint(enemy, player.facing), at: blow.at, feel, target: enemy, hitStop: feel.hitStop * (warded ? 0.7 : 1) }); // 막힌 공격은 덜 멈춘다
  enemy.takeHit(blow);
}
// 닿는 순간 패링 중이고 상대를 보고 있으면 성공
function parryAttack(player, enemy) {
  const a = enemy.action;
  if (!player.parrying || !a || a.attack.canParry === false || !a.hits(enemy.origin, enemy.facing, player)) return;
  const dir = Math.sign(enemy.origin.x - player.origin.x) || player.facing;
  if (dir !== player.facing) return;
  learnFrom(enemy);
  const blow = blowFrom(enemy, player, player.origin, -dir, enemy.swingMomentum, enemy.type);
  a.landed = true;
  const momentum = enemy.swingMomentum, { parry } = player.character;
  const more = !!a.attack.follow && !!enemy.type.relentless; // 아직 이어지는 공격: 짧게 멈춰 박자를 지킨다
  Events.emit('parry', { x: player.origin.x + dir * 34, y: player.origin.y - 58, dir, more, hitStop: parry.hitStop * (more ? 0.6 : 1) });
  player.parried(-dir, momentum, attackValue(a.attack, 'posture'), blow);
  enemy.parried(dir, momentum, player.arms.held.hardness, parry);
}
// 공격을 밟으면 그 휘두르기는 끝난 것으로 보고 피해를 주지 않는다. 다른 공격에는 여전히 맞는다
function stepOnEnemyAttack(player, enemy) {
  if (!player.character.vault || !AttackStep.lands(player, AttackStep.surface(enemy.action, enemy.origin, enemy.facing))) return;
  enemy.action.landed = true;
  learnFrom(enemy);
  player.stepOnAttack(enemy);
}
function hitPlayer(player, enemy) {
  const contact = player.invincible ? null : enemy.action?.contact(enemy.origin, enemy.facing, player);
  if (!contact) return;
  enemy.action.landed = true;
  enemy.action.scored = !player.guarding;
  player.contacts.attack = enemy.action.attack;
  learnFrom(enemy);
  const dir = (Math.sign(player.origin.x - enemy.origin.x) || 1) * (enemy.action.attack.fromBehind ? -1 : 1); // 등 뒤에서 온 촉수는 적 쪽으로 민다
  // 쓰러지는지는 캐릭터의 신체와 맞은 부위가 정한다. 회귀자의 몸은 보통 사람이라 급소에 맞으면 한 번에 쓰러진다
  const blow = blowFrom(enemy, player, contact, dir, enemy.swingMomentum, enemy.type), feel = HitFeel.of(blow.attack);
  const fell = player.takeHit(blow);
  enemy.struck?.(); // 화살은 맞으면 사라진다
  if (!fell) return;
  Events.emit('death', { ...hitPoint(player, dir), enemyType: enemy.type, attack: enemy.action.attack, at: blow.at, feel, target: player, hitStop: 0.1 });
}
// 몸을 비트는 동안 공격이 닿으면 흘려 보낸다. 그 휘두르기는 끝난 것으로 보고, 짧은 무적과 위빙 상태를 얻는다
function weaveAttack(player, enemy) {
  const a = enemy.action;
  if (!player.evading || !a || a.attack.canWeave === false || !a.hits(enemy.origin, enemy.facing, player)) return;
  a.landed = true;
  learnFrom(enemy);
  player.evade(!!a.attack.follow);
}

// 위빙할 수 있는 공격이 몇 초 뒤에 닿는지. 회피 버튼이 대시와 위빙을 고르는 데 쓴다
const SENSE = 0.35; // 이보다 먼 공격은 살피지 않는다
function senseDanger(player, enemies) {
  const times = enemies.filter(e => e.action && e.action.attack.canWeave !== false).map(e => Combat.timeToHit(e, player, SENSE)).filter(t => t !== null);
  player.danger = times.length ? Math.min(...times) : null;
}

// shots: 날아다니는 화살 (projectile.js)
function resolveBattle(player, enemies, shots = []) {
  for (const enemy of enemies) {
    if (enemy.state === 'dead' || enemy.absent) continue;
    touchEnemy(player, enemy);
    clashWeapons(player, enemy);
    hitEnemy(player, enemy);
    if (player.dead) continue;
    parryAttack(player, enemy);
    weaveAttack(player, enemy);
    stepOnEnemyAttack(player, enemy); // 맞는 판정보다 먼저: 위에서 밟았다면 맞은 것이 아니다
    hitPlayer(player, enemy);
  }
  for (const shot of shots) {
    if (player.dead || !shot.flying) continue;
    parryAttack(player, shot);
    weaveAttack(player, shot);
    hitPlayer(player, shot);
  }
  senseDanger(player, [...enemies, ...shots]);
}
