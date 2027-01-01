// 적의 데이터. 새 적은 여기에 추가하고, 맵에 세울 글자는 stage.js의 SPAWNS에 적는다.
//   physique 신체, weapon 무기, strength 힘, grip 쥐는 힘, motion 몸을 움직이는 힘 (플레이어와 같은 뜻: engine/character.js)
//   speed 걷는 속도, sight 알아채는 거리, sightHeight 알아채는 높이 차이, territory 처음 자리에서 벗어날 수 있는 거리, closeRange 이만큼 다가오면 멈춘다
//   keepAway 이보다 가까우면 물러난다, cooldown [공격 사이에 쉬는 최소 시간, 더해질 수 있는 시간], turnTime 돌아서는 시간
//   parryStun, vaultStun, clashStun 패링당했을 때, 넘어갈 때 짚였을 때, 무기가 부딪쳐 졌을 때 휘청이는 시간. parryStun은 위빙으로 흘린 뒤의 빈틈보다 길어야 한다 (tests/run.js가 지킨다)
//   wary 빈틈이 없을 때 맞으면 받는 피해와 자세 피해의 비율. 버튼 연타로 이길 수 없게 한다. 없으면 그대로 다친다
//   relentless 연속 공격이 패링 한 번에 멈추지 않는다, boss 큰 생명 표시와 이름
//   style 싸우는 방식. 화면에는 나오지 않는다. 실루엣과 자세만 보고 알 수 있어야 한다
//   phases 보스의 페이즈 [{ below 생명이 이 비율 이하가 되면 시작, attacks 쓰는 공격, main 그중 자주 쓰는 공격, cooldown, closeRange, keepAway, patience 자주 쓰는 공격의 기회를 이만큼(초) 더 기다린다, say 바뀔 때 나오는 말 }]. 적지 않은 값은 적의 값을 쓴다. attacks에 같은 공격을 여러 번 적으면 그만큼 자주 나온다
//   blood 몸에서 튀고 바닥에 남는 자국의 색
//   music 이 보스와 싸우는 동안 흐르는 곡 (game/music.js의 이름). 없으면 스테이지의 곡이 이어진다
//   trail 무기가 지나간 자리의 색, glow 페이즈마다 몸에서 나는 빛의 색
//   entrance 보스전이 시작될 때 나타나는 장면 { seconds 처음 볼 때, again 다시 도전할 때, beats [{ at 0~1, emit 알릴 일 }] }. dying 쓰러져 사라지는 장면 { seconds, beats }
// 이동 속도, 선딜, 휘두르는 시간, 후딜, 거리, 쉬는 시간은 적마다 모두 다르다 (tests/run.js가 확인한다)
// 일반 몬스터는 약하다: 패링이나 위빙 한 번이면 큰 빈틈이 생기고 몇 번 베면 쓰러진다. 긴장은 엘리트(시침의 기사)와 보스가 맡는다
const ROOTED = Object.fromEntries(Object.keys(BODY_PARTS).map(id => [id, { impaired: {}, disabled: {}, severed: {} }])); // 어디를 다쳐도 그대로인 몸

const ENEMY_TYPES = {
  // 느리지만 강한 적: 거대한 시침을 땅에 끌며 다가온다. 느리게 들어 올리지만 한 번 맞으면 치명적이다
  clockKnight: {
    blood: '#8a5526', // 태엽 기름
    name: '시침의 기사', style: '느리지만 강함', w: 46, h: 130,
    // 태엽으로 움직이는 몸이라 피(태엽 기름)가 잘 새지 않고 뼈대가 단단하다
    physique: { health: 100, durability: { head: 115, torso: 130, arm: 60, leg: 65 }, boneStrength: 2, cutResistance: 1,
      bleedingResistance: 2.5, impactResistance: 1.6, weight: 130, agility: 1, recoverySpeed: 1.4,
      armor: { head: ARMOR.clockFace, torso: ARMOR.clockPlate } },
    weapon: WEAPONS.clockHand,
    wary: { cut: 0.55, pierce: 0.55, blunt: 0.55, posture: 0.5 },
    strength: 12, grip: 16000, // 플레이어와 같은 뜻 (engine/character.js 참고)
    motion: { drive: 60000, brake: 110000, turn: 110000, air: 20000, glide: 5000 },
    parryStun: 1.9, vaultStun: 0.9, clashStun: 0.8, // 패링당했을 때, 넘어갈 때 짚였을 때 휘청이는 시간
    speed: 68, cooldown: [0.4, 0.45], sight: 460, territory: 480, // territory: 처음 자리에서 벗어날 수 있는 거리
    closeRange: 110, turnTime: 0.4,
    posture: { max: 150, delay: 2, recover: 18, breakTime: 2.6 }, // 자세 게이지 (engine/impact.js)
    rest: { x: -6, y: -62, angle: -1.15, length: 120 }, // 땅에 끈다
    dropped: { x: 40, y: -8, angle: 1.57, length: 120 }, // 쓰러졌을 때
    attacks: [ATTACKS.thrust, ATTACKS.slam, ATTACKS.sweep],
    clips: CLOCK_KNIGHT_CLIPS, draw: ArtStyle.pick(drawClockKnight, drawPixelKnight)
  },

  // 공격 뒤의 빈틈이 큰 적: 긴 검을 어깨에 얹고 온몸으로 휘두른다. 패링을 연습하는 상대
  swordsman: {
    name: '멈춘 검병', style: '빈틈이 큼', w: 34, h: 94,
    physique: { durability: { head: 42, torso: 50, arm: 24, leg: 26 }, boneStrength: 1.4, bleedingResistance: 2, weight: 75, recoverySpeed: 0.9 },
    weapon: WEAPONS.sabre, strength: 5, grip: 12000,
    motion: { drive: 60000, brake: 90000, turn: 90000, air: 20000, glide: 5000 },
    wary: { cut: 0.05, pierce: 0.05, blunt: 0.05, posture: 0.08 },
    parryStun: 2.1, vaultStun: 0.9, clashStun: 0.7,
    speed: 130, sight: 460, territory: 700, closeRange: 86, turnTime: 0.25, cooldown: [0.9, 0.5],
    posture: { max: 40, delay: 2.5, recover: 10, breakTime: 2.8 },
    rest: { x: 8, y: -60, angle: 4.0, length: 80 }, dropped: { x: 30, y: -6, angle: 1.57, length: 80 },
    attacks: [ATTACKS.chop, ATTACKS.doubleCut],
    clips: SWORDSMAN_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.swordsman
  },
  // 돌진형: 창을 앞으로 겨눈 채 물러나 거리를 만들고 달려든다. 위빙으로 흘리고 파고드는 상대
  spearman: {
    name: '멈춘 창병', style: '돌진', w: 34, h: 94,
    physique: { durability: { head: 34, torso: 44, arm: 24, leg: 26 }, boneStrength: 1.4, bleedingResistance: 2, weight: 78, recoverySpeed: 0.9 },
    weapon: WEAPONS.spear, strength: 6, grip: 12000,
    motion: { drive: 60000, brake: 90000, turn: 90000, air: 20000, glide: 5000 },
    wary: { cut: 0.2, pierce: 0.2, blunt: 0.2, posture: 0.1 },
    parryStun: 1.8, vaultStun: 1.2, clashStun: 0.7,
    speed: 165, sight: 560, territory: 700, closeRange: 330, keepAway: 190, turnTime: 0.35, cooldown: [1.05, 0.5],
    posture: { max: 40, delay: 2.5, recover: 10, breakTime: 2.8 },
    rest: { x: -14, y: -52, angle: 1.48, length: 112 }, dropped: { x: 30, y: -6, angle: 1.57, length: 112 },
    attacks: [ATTACKS.pierce, ATTACKS.doubleJab, ATTACKS.lowSweep],
    clips: SPEARMAN_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.spearman
  },
  // 방어형: 큰 방패 뒤에서 천천히 다가온다. 방패를 내리고 칠 때까지 기다리거나, 계속 두드려 자세를 무너뜨린다
  guardsman: {
    name: '멈춘 방패병', style: '방어', w: 40, h: 96,
    physique: { durability: { head: 40, torso: 48, arm: 28, leg: 30 }, boneStrength: 1.6, bleedingResistance: 2, weight: 105, recoverySpeed: 0.9 },
    weapon: WEAPONS.mace, strength: 7, grip: 16000,
    motion: { drive: 60000, brake: 90000, turn: 90000, air: 20000, glide: 5000 },
    wary: { cut: 0.02, pierce: 0.02, blunt: 0.02, posture: 0.25 },
    parryStun: 2, vaultStun: 1.3, clashStun: 0.6,
    speed: 92, sight: 440, territory: 420, closeRange: 72, turnTime: 0.5, cooldown: [1.5, 0.7],
    posture: { max: 62, delay: 1.6, recover: 16, breakTime: 2.8 },
    rest: { x: -8, y: -50, angle: 3.0, length: 54 }, dropped: { x: 30, y: -6, angle: 1.57, length: 54 },
    attacks: [ATTACKS.shieldBash, ATTACKS.maceDrop],
    clips: GUARDSMAN_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.guardsman
  },
  // 빠른 적: 몸을 낮추고 달려와 여러 번 베고 물러난다. 한 번만 막으면 무너진다
  assassin: {
    name: '멈춘 자객', style: '빠름', w: 30, h: 84,
    physique: { durability: { head: 24, torso: 30, arm: 18, leg: 20 }, boneStrength: 1.2, bleedingResistance: 2, weight: 56, recoverySpeed: 1 },
    weapon: WEAPONS.stiletto, strength: 2, grip: 9000,
    motion: { drive: 90000, brake: 110000, turn: 120000, air: 20000, glide: 5000 },
    wary: { cut: 0.08, pierce: 0.08, blunt: 0.08, posture: 0.08 },
    parryStun: 1.7, vaultStun: 1, clashStun: 0.8,
    speed: 280, sight: 540, territory: 600, closeRange: 185, keepAway: 130, turnTime: 0.14, cooldown: [0.55, 0.35],
    posture: { max: 26, delay: 2.5, recover: 10, breakTime: 2.4 },
    rest: { x: -16, y: -36, angle: -1.2, length: 38 }, dropped: { x: 26, y: -6, angle: 1.57, length: 38 },
    attacks: [ATTACKS.fangs, ATTACKS.dart],
    clips: ASSASSIN_CLIPS, draw: ArtStyle.pick(drawFoe, drawPixelFoe), look: FOE_LOOKS.assassin
  },
  // 원거리: 멀리서 화살을 쏜다. 화살의 미래를 보는 상대. 붙으면 약하다
  archer: {
    name: '멈춘 궁수', style: '원거리', w: 32, h: 92,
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

  // 첫 번째 보스: 페이즈마다 싸우는 방식이 바뀐다. 1 기본 공격 → 2 물러나서 돌진 → 3 앞뒤를 쓸어 버리는 광역 공격
  gatekeeper: {
    blood: '#8a5526',
    name: '자정의 문지기', style: '보스', boss: true, w: 58, h: 158, scale: 1.22,
    palette: { coat: '#2b1a33', sleeve: '#3a2445', sleeveB: '#1c1022', cape: '#7a2435', glow: '#ff7a4d' },
    physique: { health: 100, durability: { head: 260, torso: 360, arm: 130, leg: 140 }, boneStrength: 2.4, cutResistance: 1,
      bleedingResistance: 9, impactResistance: 1.6, weight: 170, agility: 1, recoverySpeed: 1.3, armor: { head: ARMOR.clockFace } },
    weapon: WEAPONS.hourHand, strength: 14, grip: 40000,
    motion: { drive: 80000, brake: 140000, turn: 140000, air: 20000, glide: 5000 },
    wary: { cut: 0.3, pierce: 0.3, blunt: 0.3, posture: 0.3 },
    parryStun: 2, vaultStun: 0.9, clashStun: 0.6,
    speed: 165, sight: 620, territory: 900, closeRange: 130, turnTime: 0.22, cooldown: [0.6, 0.4],
    relentless: true,
    posture: { max: 280, delay: 3, recover: 10, breakTime: 3 },
    rest: { x: 28, y: -98, angle: 2.95, length: 145 }, dropped: { x: 46, y: -8, angle: 1.57, length: 145 },
    attacks: [ATTACKS.bossCleave, ATTACKS.bossFlurry, ATTACKS.bossCharge, ATTACKS.bossLeap, ATTACKS.bossReap],
    phases: [
      { attacks: [ATTACKS.bossCleave, ATTACKS.bossFlurry] },
      { below: 0.7, attacks: [ATTACKS.bossCharge, ATTACKS.bossCleave, ATTACKS.bossFlurry], main: [ATTACKS.bossCharge], cooldown: [0.55, 0.35], keepAway: 230, closeRange: 320, patience: 0.8, say: '문지기가 물러서며 시침 끝을 겨눈다. 붉게 달아오른 끝은 흘려야 한다.' },
      { below: 0.4, attacks: [ATTACKS.bossReap, ATTACKS.bossLeap, ATTACKS.bossFlurry], main: [ATTACKS.bossReap, ATTACKS.bossLeap], cooldown: [0.4, 0.3], say: '멈춘 시계가 달아오른다. 광장 전체가 시침의 길이다.' }
    ],
    clips: CLOCK_KNIGHT_CLIPS, draw: ArtStyle.pick(drawClockKnight, drawPixelKnight)
  },

  // 마왕: 데모의 첫 싸움. 가르치는 순서는 prologue/tutorial.js, 공격은 attacks-demon.js, 그림은 pixel/demon-king.js
  // 1 막고 흘리는 법을 다시 떠올린다 → 2 절반이 깎이면 쉴 틈이 줄고 돌진이 섞인다
  demonKing: {
    name: '마왕', title: '왕국을 불태운 자', style: '보스', boss: true, music: 'demonKing', tint: '#ff7a6a', w: 58, h: 158, scale: 1.26,
    physique: { health: 100, durability: { head: 250, torso: 330, arm: 150, leg: 160 }, boneStrength: 3, cutResistance: 1, severResistance: 20,
      bleedingResistance: 12, impactResistance: 1.6, weight: 180, agility: 1, recoverySpeed: 1.3, armor: {} },
    weapon: WEAPONS.demonBlade, strength: 14, grip: 400000,
    motion: { drive: 80000, brake: 140000, turn: 140000, air: 20000, glide: 5000 },
    wary: { cut: 0.3, pierce: 0.3, blunt: 0.3, posture: 0.3 },
    parryStun: 2.1, vaultStun: 0.9, clashStun: 0.6,
    speed: 150, sight: 900, territory: 760, closeRange: 130, turnTime: 0.3, cooldown: [0.8, 0.4],
    relentless: true,
    posture: { max: 230, delay: 3, recover: 9, breakTime: 3.2 },
    rest: { x: 28, y: -98, angle: 2.95, length: 145 }, dropped: { x: 46, y: -8, angle: 1.57, length: 145 },
    entrance: { seconds: 3.6, again: 0.9, beats: [{ at: 0.3, emit: 'demonRise' }] },
    dying: { seconds: 3.6, beats: [{ at: 0.3, emit: 'demonFall' }, { at: 0.62, emit: 'demonFade' }] },
    attacks: [ATTACKS.demonCleave, ATTACKS.demonTwin, ATTACKS.demonReap, ATTACKS.demonThrust],
    phases: [
      { attacks: [ATTACKS.demonCleave, ATTACKS.demonTwin, ATTACKS.demonReap] },
      { below: 0.5, attacks: [ATTACKS.demonThrust, ATTACKS.demonCleave, ATTACKS.demonTwin, ATTACKS.demonReap], main: [ATTACKS.demonThrust, ATTACKS.demonReap], cooldown: [0.5, 0.35], say: '마왕의 눈이 붉게 타오른다. 이제, 마지막이다.' }
    ],
    clips: DEMON_CLIPS, draw: drawPixelDemon, trail: { core: '#ffd9d2', edge: '#b02a3a' }
  },

  // 두 번째 보스: 박자를 외워야 하는 상대. 공격은 attacks-parasite.js, 그림은 models/parasite.js
  // 1 촉수의 수만큼 찌른다 → 2 촉수마다 다른 박자 → 3 촉수와 본체가 함께. 붙잡기는 모든 페이즈에 가끔 나온다
  parasiteTree: {
    blood: '#7f9a3a', // 수액
    name: '기생목', title: '도시를 삼킨 뿌리', style: '보스', boss: true, w: 84, h: 168,
    physique: { health: 100, durability: { head: 260, torso: 315, arm: 135, leg: 170 }, boneStrength: 3, cutResistance: 1, severResistance: 20,
      bleedingResistance: 60, impactResistance: 1.4, weight: 900, agility: 1, recoverySpeed: 1.3 },
    injuries: ROOTED, // 다쳐도 느려지지 않는다. 몸으로 외운 박자가 싸움 도중에 바뀌면 안 된다
    weapon: WEAPONS.vine, strength: 8, grip: 400000, // 촉수는 손에서 놓칠 수 없다
    motion: { drive: 500000, brake: 800000, turn: 800000, air: 20000, glide: 5000 },
    wary: { cut: 0.25, pierce: 0.25, blunt: 0.25, posture: 0.3 },
    parryStun: 1.95, vaultStun: 1, clashStun: 0.5,
    speed: 105, sight: 1100, territory: 1200, closeRange: 235, turnTime: 0.3, cooldown: [0.7, 0.35],
    relentless: true,
    posture: { max: 230, delay: 3, recover: 9, breakTime: 3 },
    rest: { x: 20, y: -70, angle: FRONT, length: 60 }, dropped: { x: 20, y: -10, angle: FRONT, length: 60 },
    entrance: { seconds: 4.2, again: 1.3, beats: [{ at: 0.12, emit: 'rootCrack' }, { at: 0.26, emit: 'rootCrack' }, { at: 0.4, emit: 'rootBurst' }, { at: 0.56, emit: 'rootBurst' }, { at: 0.72, emit: 'rootRoar' }] },
    dying: { seconds: 5, beats: [0.1, 0.22, 0.34, 0.45, 0.55].map(at => ({ at, emit: 'wither' })).concat({ at: 0.68, emit: 'treeCollapse' }, { at: 0.8, emit: 'wither' }) },
    attacks: [ATTACKS.vineThrust, ATTACKS.vineTwin, ATTACKS.vineTriple, ATTACKS.vineQuad, ATTACKS.vineCross, ATTACKS.vineRhythm, ATTACKS.vineWaltz, ATTACKS.vineBelow, ATTACKS.vineStorm, ATTACKS.treeCharge, ATTACKS.treeSlam, ATTACKS.thornField, ATTACKS.vineGrab],
    phases: [
      { attacks: [ATTACKS.vineThrust, ATTACKS.vineThrust, ATTACKS.vineTwin, ATTACKS.vineTwin, ATTACKS.vineTriple, ATTACKS.vineQuad, ATTACKS.vineCross, ATTACKS.vineCross, ATTACKS.vineGrab] },
      { below: 0.72, attacks: [ATTACKS.vineRhythm, ATTACKS.vineWaltz, ATTACKS.vineBelow, ATTACKS.vineCross, ATTACKS.vineQuad, ATTACKS.vineGrab], main: [ATTACKS.vineRhythm, ATTACKS.vineWaltz], cooldown: [0.55, 0.3], say: '땅속의 촉수가 모두 깨어난다. 저마다 다른 박자로 뛴다.' },
      { below: 0.42, attacks: [ATTACKS.vineStorm, ATTACKS.treeCharge, ATTACKS.treeSlam, ATTACKS.thornField, ATTACKS.vineRhythm, ATTACKS.vineWaltz, ATTACKS.vineGrab], main: [ATTACKS.vineStorm, ATTACKS.treeCharge, ATTACKS.treeSlam, ATTACKS.thornField], cooldown: [0.42, 0.25], say: '기생목이 뿌리를 뽑아 들고 일어선다.' }
    ],
    clips: PARASITE_CLIPS, draw: drawParasite, trail: { core: '#f8ffe0', edge: '#a6d84c' }, glow: TREE_GLOW
  }
};
// 전투의 속도감: 다가오는 속도와 공격 사이에 쉬는 시간을 모든 적에게 한꺼번에 곱한다. 예고(준비)와 빈틈의 길이는 그대로라서 보고 대응하는 시간은 줄지 않는다
const FOE_TEMPO = { speed: 1.1, rest: 0.82 };
const quicken = ({ speed, cooldown }) => ({ ...(speed && { speed: speed * FOE_TEMPO.speed }), ...(cooldown && { cooldown: cooldown.map(t => t * FOE_TEMPO.rest) }) });
for (const [id, type] of Object.entries(ENEMY_TYPES)) {
  type.id = id; // 학습도 이름에 쓰인다 (예: clockKnight_slam)
  type.physique = Anatomy.physique({ clots: true, ...type.physique });
  type.blood ??= '#7a2528';
  Object.assign(type, quicken(type));
  type.injuries ??= {};
  type.phases = type.phases?.map(p => ({ ...type, ...p, ...quicken(p) })); // 적지 않은 값은 적의 값을 쓴다
  const problem = Anatomy.problem(type.physique, type.injuries);
  if (problem) throw new Error(`적 '${id}': ${problem}`);
}

