// 조작 체계. 모든 캐릭터가 이 일곱 행동만 쓴다. 새 캐릭터도 키를 늘리지 않고 skill에 자기 능력을 넣는다.
//   dodge  상황에 따라 대시나 위빙       guard  짧게 누르면 패링, 누르고 있으면 방어
//   skill  캐릭터 고유 스킬             regress  회귀 능력이 있는 캐릭터만
// A, D는 왼손으로 움직이고 싶을 때 쓰는 화살표와 같은 키다
const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space'],
  attack: ['KeyJ'],
  guard: ['KeyK'],
  dodge: ['KeyL'],
  skill: ['ShiftLeft', 'ShiftRight'],
  regress: ['KeyU']
};
