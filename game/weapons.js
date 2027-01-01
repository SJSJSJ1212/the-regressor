// 무기 데이터. 새 무기는 여기에 추가하고 캐릭터의 weapons나 ENEMY_TYPES의 weapon에 넣는다.
//   mass     무거울수록 느리고 강하다     hardness  충돌에서 버티는 강도
//   power 공격력, impact 충격력(둔기일수록 큼), sharpness 날카로움, penetration 관통력, bleeding 출혈 수치, cutting 절단력
//            이 값으로 상처, 골절, 출혈이 정해진다. 계산은 engine/damage.js
//   reach    공격 궤적 길이 배율(생략하면 1)   length, look  그림 (edge는 날의 어두운 쪽)
const WEAPONS = {
  schoolSword: { name: '한손검', mass: 3, hardness: 1,
    power: 9, impact: 0.6, sharpness: 1, penetration: 0.7, bleeding: 0.9, cutting: 0.8,
    length: 58, look: { blade: '#eef6fa', edge: '#8fa6b8', grip: '#c9a14f', wide: 4 } },
  // 단검: 가볍고 빨라서 같은 연타가 훨씬 빠르게 나간다. 대신 닿는 거리가 짧다 (reach)
  dagger: { name: '단검', mass: 0.8, hardness: 0.9, reach: 0.6,
    power: 6.5, impact: 0.3, sharpness: 1.1, penetration: 1, bleeding: 0.8, cutting: 0.6,
    length: 34, look: { blade: '#f8ecf4', edge: '#b88aa8', grip: '#e0438a', wide: 3 } },
  longsword: { name: '하얀 한손검', mass: 4.5, hardness: 1.2, reach: 1.18,
    power: 10, impact: 0.8, sharpness: 1, penetration: 0.8, bleeding: 1, cutting: 1,
    length: 62, look: { blade: '#fcf6f9', edge: '#b8a3b8', grip: '#ffcf70', wide: 5 } },
  greatsword: { name: '대검', mass: 11, hardness: 1.4,
    power: 11.5, impact: 1.5, sharpness: 0.8, penetration: 0.7, bleeding: 0.9, cutting: 1.4,
    length: 104, look: { blade: '#c6ced2', edge: '#5d676e', grip: '#6e4a2c', wide: 11 } },
  clockHand: { name: '시곗바늘', mass: 12, hardness: 1,
    power: 16, impact: 1.3, sharpness: 0.85, penetration: 1.3, bleeding: 0.55, cutting: 1.1,
    length: 150, look: { blade: '#e2d3ac', grip: '#2a2029', wide: 9 } },
  // 일반 적의 무기: 상처는 나지만 피가 오래 흐르지는 않는다 (구간이 길어서 한 번의 실수로 끝나지 않게)
  sabre: { name: '낡은 검', mass: 5, hardness: 1,
    power: 8, impact: 0.7, sharpness: 0.8, penetration: 0.7, bleeding: 0.35, cutting: 0.9,
    length: 78, look: { blade: '#cdb98a', edge: '#7d6a45', grip: '#3b2a24', wide: 5 } },
  spear: { name: '초침 창', mass: 6, hardness: 1,
    power: 8, impact: 0.7, sharpness: 0.9, penetration: 1, bleeding: 0.4, cutting: 0.7,
    length: 130, look: { blade: '#e2d3ac', edge: '#7d6a45', grip: '#3a2c2a', wide: 5 } },
  mace: { name: '태엽 철퇴', mass: 7, hardness: 1.1,
    power: 8, impact: 1, sharpness: 0.3, penetration: 0.3, bleeding: 0.15, cutting: 0.2,
    length: 58, look: { blade: '#c3ccd6', edge: '#66707e', grip: '#3b2a24', wide: 9 } },
  stiletto: { name: '초침 단검', mass: 2, hardness: 0.9,
    power: 7, impact: 0.4, sharpness: 1, penetration: 1, bleeding: 0.35, cutting: 0.8,
    length: 42, look: { blade: '#e9e2f2', edge: '#8d7fa6', grip: '#3a2440', wide: 3 } },
  bow: { name: '활', mass: 3, hardness: 0.8,
    power: 7, impact: 0.7, sharpness: 0.3, penetration: 0.3, bleeding: 0.2, cutting: 0.2,
    length: 70, look: { blade: '#8a6a4a', edge: '#5d452f', grip: '#3a2c2a', wide: 4 } },
  arrow: { name: '화살', mass: 0.3, hardness: 0.6,
    power: 9, impact: 0.4, sharpness: 1, penetration: 1, bleeding: 0.4, cutting: 0.3,
    length: 44, look: { blade: '#e9dcb8', edge: '#7d6a45', grip: '#b3343f', wide: 3 } },
  hourHand: { name: '자정의 시침', mass: 14, hardness: 1.1,
    power: 7, impact: 1, sharpness: 0.85, penetration: 1, bleeding: 0.45, cutting: 1,
    length: 170, look: { blade: '#f0dfae', grip: '#1f1522', wide: 11 } },
  demonBlade: { name: '마왕의 대검', mass: 14, hardness: 1.15,
    power: 7, impact: 1, sharpness: 0.85, penetration: 1, bleeding: 0.35, cutting: 1,
    length: 170, look: { blade: '#4a4658', edge: '#1d1926', grip: '#7a2a38', wide: 13 } },
  vine: { name: '기생 촉수', mass: 8, hardness: 1,
    power: 7, impact: 0.8, sharpness: 0.8, penetration: 0.8, bleeding: 0.25, cutting: 1,
    length: 120, look: { blade: '#8fae5a', edge: '#3f5a34', grip: '#2b3322', wide: 9 } }
};

function drawLooseWeapon(ctx, loose) {
  if (!loose) return;
  const { length, look } = loose.weapon;
  // 세워진 만큼 들어 올려 그려야 구를 때 바닥에 파묻히지 않는다
  const lift = loose.stuck ? 0 : Math.max(0, Math.abs(Math.cos(loose.angle)) * length / 2 - loose.h / 2);
  ctx.save();
  ctx.translate(loose.x + loose.w / 2, loose.y + loose.h / 2 - lift);
  ctx.rotate(-loose.angle);
  ctx.lineCap = 'round';
  ctx.strokeStyle = look.grip; ctx.lineWidth = look.wide + 1;
  ctx.beginPath(); ctx.moveTo(0, -length * 0.5); ctx.lineTo(0, -length * 0.25); ctx.moveTo(-6, -length * 0.25); ctx.lineTo(6, -length * 0.25); ctx.stroke();
  ctx.strokeStyle = look.blade; ctx.lineWidth = look.wide;
  ctx.beginPath(); ctx.moveTo(0, -length * 0.25); ctx.lineTo(0, length * 0.5); ctx.stroke();
  ctx.restore();
}
