// 전투 규칙: 몸, 무기 충돌, 내 공격, 패링, 밟기, 적의 공격을 각각 따로 확인한다
const hitPoint = (target, dir) => ({ x: target.origin.x, y: target.origin.y - target.h * 0.6, dir });
const segmentOf = who => Combat.segment(Combat.pathAt(who.action.attack, who.action.progress), who.origin, who.facing);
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
  const a = { momentum: player.swingMomentum, hardness: player.arms.held.hardness, grip: player.grip };
  const b = { momentum: enemy.swingMomentum, hardness: enemy.arms.held.hardness, grip: enemy.type.grip };
  const [mineResult, theirResult] = WeaponPhysics.clash(a, b);
  // 슈퍼아머로 버텨 내면 상대 무기만 막히고 내 공격은 그대로 밀고 나간다
  const pushThrough = player.armored && mineResult === 'hold';
  player.action.landed = !pushThrough;
  enemy.action.landed = true;
  Events.emit('clash', { ...point, dir: enemy.facing });
  if (pushThrough) Events.emit('armor', { ...point, dir: player.facing });
  if (theirResult !== 'hold') enemy.loseClash(theirResult, player.facing, a.momentum);
  if (mineResult !== 'hold') player.loseClash(mineResult, enemy.facing, b.momentum);
}
function hitEnemy(player, enemy) {
  if (!player.action || !player.action.hits(player.origin, player.facing, enemy)) return;
  player.action.landed = true;
  const { damage, heavy } = player.action.attack;
  Events.emit(heavy ? 'hitHeavy' : 'hit', hitPoint(enemy, player.facing));
  enemy.takeHit(damage, player.facing * player.swingMomentum * WeaponPhysics.knock);
}
// 닿는 순간 패링 중이고 상대를 보고 있으면 성공
function parryAttack(player, enemy) {
  const a = enemy.action;
  if (!player.parrying || !a || a.attack.canParry === false || !a.hits(enemy.origin, enemy.facing, player.hurtbox)) return;
  const dir = Math.sign(enemy.origin.x - player.origin.x) || player.facing;
  if (dir !== player.facing) return;
  a.landed = true;
  const momentum = enemy.swingMomentum;
  Events.emit('parry', { x: player.origin.x + dir * 34, y: player.origin.y - 58, dir });
  player.parried(-dir, momentum);
  enemy.parried(dir, momentum, player.arms.held.hardness, player.character.parry.stun);
}
// 공격을 밟으면 그 휘두르기는 끝난 것으로 보고 피해를 주지 않는다. 다른 공격에는 여전히 맞는다
function stepOnEnemyAttack(player, enemy) {
  if (!player.character.vault || !AttackStep.lands(player, AttackStep.surface(enemy.action, enemy.origin, enemy.facing))) return;
  enemy.action.landed = true;
  player.stepOnAttack(enemy);
}
function hitPlayer(player, enemy) {
  if (!enemy.action || !enemy.action.hits(enemy.origin, enemy.facing, player.hurtbox)) return;
  enemy.action.landed = true;
  player.contacts.attack = enemy.action.attack;
  const dir = Math.sign(player.origin.x - enemy.origin.x) || 1;
  // 쓰러지는지는 캐릭터의 생존 방식이 정한다. 회귀자는 한 번이라도 맞으면 즉시 사망
  if (!player.takeHit(dir, enemy.swingMomentum, enemy.action.attack.damage)) return;
  Events.emit('death', { ...hitPoint(player, dir), enemyType: enemy.type, attack: enemy.action.attack });
}
// 회피 성공: 서 있던 자리나 선 키 그대로였다면 맞았을 공격이 몸을 비켜 갔다.
// 안전해지는 것이 아니라 위빙으로 이어질 자격만 얻는다. 같은 공격이라도 몸에 닿으면 맞는다
function evadeAttack(player, enemy) {
  if (player.dead || !player.dodging || !enemy.action) return;
  if ([player.dodge.from, player].some(body => enemy.action.hits(enemy.origin, enemy.facing, body))) player.evaded();
}

function resolveBattle(player, enemies) {
  for (const enemy of enemies) {
    if (enemy.state === 'dead') continue;
    touchEnemy(player, enemy);
    clashWeapons(player, enemy);
    hitEnemy(player, enemy);
    if (player.dead) continue;
    parryAttack(player, enemy);
    stepOnEnemyAttack(player, enemy); // 맞는 판정보다 먼저: 위에서 밟았다면 맞은 것이 아니다
    hitPlayer(player, enemy);
    evadeAttack(player, enemy);
  }
}
