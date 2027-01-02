// 방어구 데이터. 캐릭터나 적의 physique.armor에 부위마다 하나씩 넣는다. 예: armor: { torso: ARMOR.clockPlate }
//   cut, pierce, impact   그 부위의 베기, 관통, 충격 저항에 곱하는 값 (생략하면 1)
const ARMOR = {
  clockFace: { name: '시계 가면', cut: 1.5, pierce: 1.2, impact: 1.3 },
  heroPlate: { name: '회색 철제 갑옷', cut: 1.5, pierce: 1.35, impact: 1.25 },
  clockPlate: { name: '태엽 갑옷', cut: 1.2, pierce: 1.1, impact: 1 }
};
