// Character 02: 신체 강화형. 회귀하지 못하는 대신 무겁고, 맞아도 공격을 밀고 나간다
const shoulderSword = 3.75; // 대검은 어깨에 얹는다
const twoHanded = changes => ({ duration: 1, loop: false, keys: [{ ...HUMANOID_CLIPS.idle.keys[0], ...changes }] });
const JUGGERNAUT_CLIPS = {
  ...Object.fromEntries(Object.entries(HUMANOID_CLIPS).map(([name, clip]) =>
    [name, { ...clip, keys: clip.keys.map(k => k.sword < 0 ? { ...k, sword: shoulderSword, armF: k.armF * 0.4 + 0.35, elbowF: 1.5 } : k) }])),
  dash: twoHanded({ lean: 0.5, head: -0.2, hipF: -0.7, kneeF: 0.2, hipB: 0.85, kneeB: 1.0, armF: 0.5, elbowF: 1.6, armB: 0.9, elbowB: 1.4, sword: shoulderSword }), // 어깨로 밀고 나간다
  great1Ready: twoHanded({ lean: -0.2, head: 0.1, hipF: -0.35, kneeF: 0.3, hipB: 0.7, kneeB: 1.0, armF: 2.9, elbowF: 0.5, armB: 2.7, elbowB: 0.6 }),
  great1Strike: twoHanded({ lean: 0.5, head: -0.2, hipF: -0.8, kneeF: 0.1, hipB: 0.95, kneeB: 0.95, armF: 1.0, elbowF: 0.1, armB: 0.95, elbowB: 0.2 }),
  great2Ready: twoHanded({ lean: 0.15, hipF: 0.15, kneeF: 0.5, hipB: 0.55, kneeB: 0.9, armF: -1.2, elbowF: 0.1, armB: -0.5, elbowB: 0.3 }),
  great2Strike: twoHanded({ lean: 0.3, hipF: -0.75, hipB: 0.85, kneeB: 0.7, armF: 1.45, elbowF: 0.05, armB: 1.2, elbowB: 0.2 }),
  great3Ready: twoHanded({ lean: -0.35, head: 0.2, hipF: -0.4, kneeF: 0.6, hipB: 0.9, kneeB: 1.5, armF: 3.0, elbowF: 0.6, armB: 2.9, elbowB: 0.6 }),
  great3Strike: twoHanded({ lean: 0.8, head: -0.4, hipF: -0.95, kneeF: 0.2, hipB: 1.2, kneeB: 1.4, armF: 0.95, elbowF: 0.1, armB: 0.9, elbowB: 0.1 })
};

Characters.define({
  id: 'juggernaut', name: '신체 강화형',
  summary: '맞아도 멈추지 않고 대검을 밀어붙이는 거구',
  features: ['대검', '어깨 돌진', '단단한 신체', '회귀 불가'],
  body: { w: 36, h: 94, strength: 10, grip: 14000 },
  // 뼈와 근육이 사람의 한계를 넘었다. 같은 공격을 받아도 훨씬 잘 버티고, 피도 빨리 멎는다
  physique: { health: 140, durability: { head: 40, torso: 62, arm: 44, leg: 48 }, boneStrength: 2.2, severResistance: 3, cutResistance: 1.6,
    bleedingResistance: 2.2, impactResistance: 1.6, weight: 125, agility: 0.82, recoverySpeed: 1.2 },
  move: { attack: 0.2, force: { drive: 100000, brake: 95000, turn: 120000, air: 52000, glide: 14000 } },
  jump: { speed: 965, gravity: { fall: 2.2 } },
  landing: { soft: 600, hard: 1500, lag: 0.05, heavyLag: 0.38 },
  weapons: [{ weapon: WEAPONS.greatsword, moveset: MOVESETS.greatsword }],
  combat: { buffer: 0.3, chainAt: 0.75, comboTime: 0.45, armorGrip: 4, armorForce: 0.4 },
  dash: { distance: 150, time: 0.3, curve: 'shove', charges: 1, cooldown: 0.7, recharge: 1 }, // 어깨로 밀고 나간다
  weave: { window: 0.12, time: 0.38, distance: 8, cooldown: 0.7 }, // 몸이 커서 흘리기 어렵다
  posture: { max: 170, breakTime: 1 },
  parry: { window: 0.11, recovery: 0.55, brace: 40000, stun: 1.4, posture: 55, strain: 0.2 }, // 받아내기 어렵지만 상대가 더 오래 휘청인다
  guard: { cut: 0.25, pierce: 0.35, blunt: 0.35, posture: 0.8 }, // 버티는 힘이 다르다
  skills: { shoulderCharge: SHOULDER_CHARGE.skill }, // Shift
  states: { shoulderCharge: SHOULDER_CHARGE.state },
  look: { clips: JUGGERNAUT_CLIPS, reach: humanoidReach, draw: ArtStyle.pick(drawHumanoid, drawPixelHeavy), scale: 1.05, bulk: 1.3,
    colors: { jacket: '#4a2c2c', sleeveF: '#5f3936', sleeveB: '#331f21', collar: '#8a5a48', tie: '#c9a14f', legF: '#3b3a42', legB: '#2c2b33', hair: '#6b6460' } }
});
