// 적의 데이터. 새 적은 여기에 추가하고, 맵에 세울 글자는 stage.js의 SPAWNS에 적는다.
//   physique 신체, weapon 무기, strength 힘, grip 쥐는 힘, motion 몸을 움직이는 힘 (플레이어와 같은 뜻: engine/character.js)
//   speed 걷는 속도, sight 알아채는 거리, sightHeight 알아채는 높이 차이, territory 처음 자리에서 벗어날 수 있는 거리, closeRange 이만큼 다가오면 멈춘다
//   keepAway 이보다 가까우면 물러난다, cooldown [공격 사이에 쉬는 최소 시간, 더해질 수 있는 시간], turnTime 돌아서는 시간
//   parryStun, vaultStun, clashStun 패링당했을 때, 넘어갈 때 짚였을 때, 무기가 부딪쳐 졌을 때 휘청이는 시간
//   wary 빈틈이 없을 때 맞으면 받는 피해와 자세 피해의 비율. 버튼 연타로 이길 수 없게 한다. 없으면 그대로 다친다
//   relentless 연속 공격이 패링 한 번에 멈추지 않는다, rage 생명이 이 비율 아래면 쉬는 시간이 짧아진다, boss 큰 생명 표시와 이름
// 일반 몬스터(검병, 창병, 궁수)는 약하다: 패링이나 위빙 한 번이면 큰 빈틈이 생기고 몇 번 베면 쓰러진다. 긴장은 엘리트(시침의 기사)와 보스가 맡는다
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
    clips: CLOCK_KNIGHT_CLIPS, draw: ArtStyle.pick(drawClockKnight, drawPixelKnight)
  },

  // 1. 검병: 느리고 큰 베기. 패링을 연습하는 상대
  swordsman: {
    name: '멈춘 검병', w: 34, h: 94,
    physique: { durability: { head: 42, torso: 50, arm: 24, leg: 26 }, boneStrength: 1.4, bleedingResistance: 2, weight: 75, recoverySpeed: 0.9 },
    weapon: WEAPONS.sabre, strength: 5, grip: 12000,
    motion: { drive: 60000, brake: 90000, turn: 90000, air: 20000, glide: 5000 },
    wary: { cut: 0.12, pierce: 0.12, blunt: 0.12, posture: 0.15 },
    parryStun: 2.1, vaultStun: 0.9, clashStun: 0.7,
    speed: 125, sight: 460, territory: 700, closeRange: 78, turnTime: 0.25, cooldown: [0.95, 0.6],
    posture: { max: 40, delay: 2.5, recover: 10, breakTime: 2.8 },
    rest: { x: 14, y: -50, angle: 1.0, length: 74 }, dropped: { x: 30, y: -6, angle: 1.57, length: 74 },
    attacks: [ATTACKS.chop, ATTACKS.doubleCut],
    clips: FOE_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.swordsman
  },
  // 2. 창병: 검이 닿지 않는 거리에서 찌른다. 위빙으로 흘리고 파고드는 상대
  spearman: {
    name: '멈춘 창병', w: 34, h: 94,
    physique: { durability: { head: 34, torso: 44, arm: 24, leg: 26 }, boneStrength: 1.4, bleedingResistance: 2, weight: 78, recoverySpeed: 0.9 },
    weapon: WEAPONS.spear, strength: 6, grip: 12000,
    motion: { drive: 60000, brake: 90000, turn: 90000, air: 20000, glide: 5000 },
    wary: { cut: 0.3, pierce: 0.3, blunt: 0.3, posture: 0.2 },
    parryStun: 1.8, vaultStun: 1.2, clashStun: 0.7,
    speed: 115, sight: 520, territory: 700, closeRange: 165, turnTime: 0.35, cooldown: [1.05, 0.6],
    posture: { max: 40, delay: 2.5, recover: 10, breakTime: 2.8 },
    rest: { x: 4, y: -58, angle: 1.9, length: 112 }, dropped: { x: 30, y: -6, angle: 1.57, length: 112 },
    attacks: [ATTACKS.doubleJab, ATTACKS.pierce, ATTACKS.lowSweep],
    clips: FOE_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.spearman
  },
  // 3. 궁수: 멀리서 화살을 쏜다. 화살의 미래를 보는 상대. 붙으면 약하다
  archer: {
    name: '멈춘 궁수', w: 32, h: 92,
    physique: { durability: { head: 24, torso: 32, arm: 20, leg: 22 }, bleedingResistance: 2, weight: 62 },
    weapon: WEAPONS.bow, strength: 3, grip: 9000,
    motion: { drive: 60000, brake: 90000, turn: 90000, air: 20000, glide: 5000 },
    parryStun: 2, vaultStun: 1, clashStun: 0.9,
    speed: 110, sight: 760, sightHeight: 420, territory: 150, closeRange: 700, keepAway: 210, turnTime: 0.3, cooldown: [1.5, 0.8],
    posture: { max: 28, delay: 2.5, recover: 9, breakTime: 2.8 },
    rest: { x: 16, y: -56, angle: 1.1, length: 34 }, dropped: { x: 26, y: -6, angle: 1.57, length: 34 },
    attacks: [ATTACKS.shoot, ATTACKS.bowBash],
    clips: FOE_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.archer
  },

  // 첫 번째 보스: 시침의 기사와 같은 몸과 기술에, 지금까지 배운 것을 모두 쓰게 하는 공격을 더했다
  gatekeeper: {
    name: '자정의 문지기', boss: true, w: 58, h: 158, scale: 1.22,
    palette: { coat: '#2b1a33', sleeve: '#3a2445', sleeveB: '#1c1022', cape: '#7a2435', glow: '#ff7a4d' },
    physique: { health: 100, durability: { head: 260, torso: 360, arm: 130, leg: 140 }, boneStrength: 2.4, cutResistance: 1,
      bleedingResistance: 9, impactResistance: 1.6, weight: 170, agility: 1, recoverySpeed: 1.3, armor: { head: ARMOR.clockFace } },
    weapon: WEAPONS.hourHand, strength: 14, grip: 40000,
    motion: { drive: 80000, brake: 140000, turn: 140000, air: 20000, glide: 5000 },
    wary: { cut: 0.3, pierce: 0.3, blunt: 0.3, posture: 0.3 },
    parryStun: 1.1, vaultStun: 0.9, clashStun: 0.6,
    speed: 165, sight: 620, territory: 900, closeRange: 130, turnTime: 0.22, cooldown: [0.45, 0.45],
    relentless: true, rage: 0.5,
    posture: { max: 280, delay: 3, recover: 10, breakTime: 3 },
    rest: { x: 28, y: -98, angle: 2.95, length: 145 }, dropped: { x: 46, y: -8, angle: 1.57, length: 145 },
    attacks: [ATTACKS.bossCleave, ATTACKS.bossFlurry, ATTACKS.bossCharge, ATTACKS.bossLeap, ATTACKS.bossReap],
    clips: CLOCK_KNIGHT_CLIPS, draw: ArtStyle.pick(drawClockKnight, drawPixelKnight)
  }
};
for (const [id, type] of Object.entries(ENEMY_TYPES)) {
  type.id = id; // 학습도 이름에 쓰인다 (예: clockKnight_slam)
  type.physique = Anatomy.physique(type.physique);
  type.injuries ??= {};
  const problem = Anatomy.problem(type.physique, type.injuries);
  if (problem) throw new Error(`적 '${id}': ${problem}`);
}

