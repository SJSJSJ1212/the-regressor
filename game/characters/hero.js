// 프롤로그의 용사. 회귀자와 같은 사람이고, 같은 검술과 능력을 쓴다. 다른 것은 회색 철제 갑옷뿐이다 (그림은 pixel/hero-armor.js)
// story: 캐릭터 선택에 나오지 않고 이야기에서만 쓴다 (chapters.js)
Characters.define({ ...Characters.get('regressor'), id: 'hero', name: '용사', story: true, secret: true,
  combat: { tempo: 1.12, chainAt: 0.35 }, // 무거운 갑옷: 회귀자보다 조금 느리다 (기본값)
  summary: '마왕 앞에 선 마지막 용사', features: ['하얀 한손검', '회색 철제 갑옷과 하얀 망토', '회귀 능력'],
  // 갑옷이 급소를 지켜 준다. 그래도 거듭 맞으면 쓰러진다
  physique: { ...Characters.get('regressor').physique, durability: { head: 46, torso: 70, arm: 48, leg: 50 }, severResistance: 4, boneStrength: 2, bleedingResistance: 2.4,
    armor: { torso: ARMOR.heroPlate, leftArm: ARMOR.heroPlate, rightArm: ARMOR.heroPlate, leftLeg: ARMOR.heroPlate, rightLeg: ARMOR.heroPlate } },
  look: { clips: HERO_CLIPS, reach: humanoidReach, draw: drawArmoredHero, ownGhost: true, ownSlash: true } });
