// Character 03 (비밀 캐릭터): 채린. 설정의 코드창에 비밀 코드를 넣어야 얻는다 (game/secret-codes.js)
// 게임을 잘 못해도 즐길 수 있게 일부러 사기로 만들었다.
//   Shift: 세상의 시간이 0.5배속이 되고 채린만 원래 속도로 움직인다 (다시 누르면 풀린다)
//   대시: 하는 동안 무적이고 여러 번 연달아 쓴다. 위빙은 없다 (회피 버튼이 늘 대시)
//   단검: 가볍고 빨라서 4연격이 눈 깜짝할 새에 나간다
// 적지 않은 값은 기본값을 쓴다 (목록과 설명은 engine/character.js)
Characters.define({
  id: 'chaerin', name: '채린', secret: true,
  summary: '시간을 늦추고 단검으로 몰아치는 숨은 캐릭터',
  features: ['단검 4연격', '시간 감속', '무적 대시', '잔상'],
  body: { strength: 3 },
  // 가볍고 튼튼하다. 실수를 해도 한 번에 쓰러지지 않게 넉넉하게 잡았다
  physique: { health: 160, durability: { head: 40, torso: 60, arm: 45, leg: 45 }, boneStrength: 1.5, cutResistance: 1.3,
    severResistance: 3, bleedingResistance: 2, impactResistance: 1.4, weight: 52, agility: 1.18, recoverySpeed: 1.6 },
  weapons: [{ weapon: WEAPONS.dagger, moveset: MOVESETS.dagger }],
  move: { attack: 0.5 },    // 공격하면서도 잘 움직인다
  jump: { speed: 1000 },
  combat: { tempo: 1, buffer: 0.28, chainAt: 0.2, comboTime: 0.45 }, // 연타가 쉽게 이어진다
  // 무적 대시를 여러 번 연달아 쓴다
  dash: { distance: 190, time: 0.17, charges: 4, cooldown: 0.08, recharge: 0.35, invincible: 0.17 },
  weave: null,
  posture: { max: 200, delay: 0.6, recover: 60, breakTime: 0.6 },
  skills: { timeSlip: TIME_SLIP },                      // Shift
  timeSlip: { scale: 0.5 },
  look: { clips: HUMANOID_CLIPS, reach: humanoidReach, draw: ArtStyle.pick(drawChaerin, drawPixelChaerin), scale: 0.95 }
});
