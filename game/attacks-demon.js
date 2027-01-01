// 마왕의 공격 데이터. 형식은 attacks.js와 같다. 첫 싸움에서 방어, 패링, 위빙을 배우는 상대라서
// 새로운 움직임 대신 문지기의 공격을 더 느리고 큰 예고로 바꿔 쓴다
const demonCopy = (attack, id, name, changes = {}, next = a => a) => ({ ...attack, id, name, ...changes, ...(attack.follow ? { follow: next(demonCopy(attack.follow, id, name)) } : {}) });

Object.assign(ATTACKS, {
  demonCleave: demonCopy(ATTACKS.bossCleave, 'demonCleave', '마검 내려치기', { windup: 1, recovery: 1.35, damage: 0.8 }), // 금빛: 방어와 패링을 배운다
  demonReap: demonCopy(ATTACKS.bossReap, 'demonReap', '붉은 반월', { windup: 1.15, recovery: 1.4, damage: 0.8 }),        // 붉은빛: 위빙을 배운다
  demonTwin: { // 하나, 둘. 두 번 막거나 두 번 흘린다
    ...demonCopy(ATTACKS.bossFlurry, 'demonTwin', '쌍격', { windup: 0.74, damage: 0.7 }),
    follow: { ...demonCopy({ ...ATTACKS.bossFlurry.follow, follow: undefined }, 'demonTwin', '쌍격'), windup: 0.55, recovery: 1.25, damage: 0.8, stun: 'medium', posture: 28 }
  },
  demonThrust: demonCopy(ATTACKS.bossCharge, 'demonThrust', '흑검 돌진', { windup: 0.95, recovery: 1.25, damage: 1.7, canParry: true, canGuard: true })
});
