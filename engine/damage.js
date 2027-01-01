// 물리 기반 피해 계산. 무기 × 휘두르는 방법 × 속도 → 부위의 저항 → 상처. 누가 때리고 맞는지는 모른다.
//
// 무기   power 공격력, mass 질량, impact 충격력, sharpness 날카로움, penetration 관통력, bleeding 출혈 수치, cutting 절단력
// 공격   damage 공격력 배율, bleed 출혈 배율, force { cut 베기, pierce 찌르기, blunt 때리기 } 무기의 어떤 힘을 얼마나 쓰는지
// 타격(blow) = { weapon, attack, speed 무기 속도(px/s), power 때린 쪽의 힘 비율, height 맞은 높이(0 머리~1 발), part 부위를 직접 정할 때,
//                dir, momentum 밀려나는 방향과 운동량, source 때린 적의 종류 }
const DAMAGE = {
  speed: 1000,   // 이 속도로 휘두를 때가 기준(1배)
  mass: 5,       // 이 질량일 때가 기준. 무거울수록 충격이 커진다
  bone: 25,      // 골격 강도 1인 뼈가 부러지는 충격의 합
  bleed: 0.18,   // 상처 1마다 초당 흘리는 피
  dizzy: 9,      // 머리에 이만큼 충격을 받으면 어지럽다
  severe: 0.25,  // 부위 내구도의 이만큼을 한 번에 잃으면 깊은 상처
  sever: 0.5,    // 한 번에 베인 피해가 내구도의 이만큼이면 팔다리가 잘린다 (신체의 severResistance를 곱한다)
  severBleed: 3  // 잘린 팔다리는 피가 이만큼 더 흐른다
};
// 방어 상태마다 받는 비율. 캐릭터의 방어(engine/character.js의 guard)도 같은 모양이다
//   shock 막아 낸 날(베기와 찌르기)의 힘이 충격으로 바뀌어 전해지는 비율. 충격은 타박상과 골절을 남기지만 피는 나지 않는다. 없으면 0
const GUARDS = {
  open: { cut: 1, pierce: 1, blunt: 1 },
  superArmor: { cut: 1, pierce: 1, blunt: 0.8 }, // 몸에 힘을 주고 버틴다
  opening: { cut: 1.6, pierce: 1.6, blunt: 1.6 }, // 공격이 끝난 빈틈을 맞았다 (반격)
  exposed: { cut: 1.7, pierce: 1.7, blunt: 1.7 } // 자세가 무너졌거나 패링당해 무방비
};

// 플레이어와 적의 지금 방어 상태. warding: 빈틈이 없을 때 따로 정한 비율 (game/enemy.js)
const guardOf = who => who.warding ?? (who.broken || who.countered ? GUARDS.exposed : who.armored ? GUARDS.superArmor : who.action?.phase === 'recovery' ? GUARDS.opening : GUARDS.open);

const Damage = {
  // 저항을 만나기 전의 힘
  force({ weapon, attack, speed, power = 1 }) {
    const { cut = 0, pierce = 0, blunt = 0 } = attackValue(attack, 'force');
    const base = weapon.power * attackValue(attack, 'damage') * power * speed / DAMAGE.speed;
    return {
      cut: base * cut * weapon.cutting * weapon.sharpness,
      pierce: base * pierce * weapon.penetration * (1 + weapon.sharpness) / 2,
      blunt: base * blunt * weapon.impact * Math.sqrt(weapon.mass / DAMAGE.mass)
    };
  },
  // 몸(physique)과 그 부위의 방어구(armor)를 거쳐 남은 상처
  //   total 내구도 피해, stress 뼈가 받은 부담(1이면 부러짐), bleed 초당 출혈
  wound(blow, physique, { armor = {}, guard = GUARDS.open } = {}) {
    const f = this.force(blow), cutResist = physique.cutResistance * (armor.cut ?? 1);
    const cut = f.cut * guard.cut / cutResist;
    const pierce = f.pierce * guard.pierce / ((cutResist + physique.boneStrength) / 2 * (armor.pierce ?? 1));
    const shock = (f.cut + f.pierce) * (guard.shock ?? 0);
    const blunt = (f.blunt * guard.blunt + shock) / (physique.impactResistance * (armor.impact ?? 1));
    return { cut, pierce, blunt, total: cut + pierce + blunt,
      stress: (blunt + cut * 0.3 + pierce * 0.4) / (DAMAGE.bone * physique.boneStrength),
      bleed: (cut + pierce * 0.8) * blow.weapon.bleeding * DAMAGE.bleed * attackValue(blow.attack, 'bleed') / physique.bleedingResistance };
  }
};
