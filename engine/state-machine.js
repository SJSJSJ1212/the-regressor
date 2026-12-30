// 상태 머신. 상태 = {
//   allow: ['move', 'jump', ...]  이 상태에서 할 수 있는 행동
//   enter(owner), update(owner, dt), exit(owner)   (모두 선택)
//   next(owner, time) → 옮겨 갈 상태 이름, 그대로면 null
// }
class StateMachine {
  constructor(states, first) {
    this.states = states;
    this.name = first;
    this.time = 0; // 이 상태에 머문 시간
  }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  get current() { return this.states[this.name]; }
  is(name) { return this.name === name; }
  allows(action) { return this.current.allow.includes(action); }
  change(owner, name) {
    this.current.exit?.(owner);
    this.name = name;
    this.time = 0;
    this.current.enter?.(owner);
  }
  update(owner, dt) {
    this.time += dt;
    this.current.update?.(owner, dt);
  }
  settle(owner) { // 조건이 바뀌었으면 다음 상태로
    const next = this.current.next?.(owner, this.time);
    if (next && next !== this.name) this.change(owner, next);
  }
}
