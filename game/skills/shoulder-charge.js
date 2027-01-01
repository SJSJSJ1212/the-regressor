// 어깨 돌진: 슈퍼아머로 버티며 밀고 들어가 상대의 자세를 무너뜨린다. 피해는 작다.
// 공격 데이터 하나로 만든 스킬의 예. 새 캐릭터의 공격 스킬도 attackSkill(공격 데이터)로 만든다
const attackSkill = attack => ({
  allow: [],
  enter(p) {
    p.facing = p.inputDir || p.facing;
    p.comboLeft = 0;
    p.action = new AttackAction(WeaponPhysics.paced(attack, p.anatomy.scale('attackSpeed')), attack.ready);
  },
  update: (p, dt) => PLAYER_STATES.attack.update(p, dt),
  exit: p => PLAYER_STATES.attack.exit(p),
  next: p => PLAYER_STATES.attack.next(p)
});
const SHOULDER_CHARGE = {
  skill: { name: '어깨 돌진', button: 'skill', charges: 1, cooldown: 4, where: 'ground', refillOn: ['ground'] },
  state: attackSkill({
    id: 'shoulderCharge', windup: 0.28, active: 0.24, recovery: 0.5, radius: 20, step: 720, heavy: true,
    damage: 0.6, force: { blunt: 0.6 }, stun: 'medium', posture: 45, hitStop: 0.085, superArmor: true, hardness: 1.6, cancel: {},
    ready: { x: 0, y: -62, angle: FRONT, length: 18 }, clips: { ready: 'guard', strike: 'dash' },
    path: [{ at: 0, x: 4, y: -62, angle: FRONT, length: 18 }, { at: 1, x: 12, y: -62, angle: FRONT, length: 24 }]
  })
};
