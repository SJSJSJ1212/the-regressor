// 여러 객체의 현재 상태를 통째로 저장하고 되돌린다.
// 시간에 따라 변하는 부품(애니메이션, 진행 중인 공격)은 clone()으로 복사해 원본과 섞이지 않게 한다.
const Snapshot = {
  copy(state) {
    const out = {};
    for (const k of Object.keys(state)) out[k] = state[k] && state[k].clone ? state[k].clone() : state[k];
    return out;
  },
  take(objects) { return objects.map(o => this.copy(o)); },
  // 같은 저장본으로 몇 번이든 되돌릴 수 있도록 다시 복사해서 넣는다
  restore(objects, saved) { objects.forEach((o, i) => Object.assign(o, this.copy(saved[i]))); }
};
