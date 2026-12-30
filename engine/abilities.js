// 횟수와 재사용 시간이 있는 능력(대쉬, 공중 점프, 앞으로 추가할 스킬)을 데이터로 관리한다.
//   charges 최대 횟수   start 처음 횟수(생략하면 최대)   cooldown 재사용 시간(초)
//   where 'ground' 땅에서만 / 'air' 공중에서만 / 생략하면 어디서나
//   refillOn, emptyOn   이 일이 생기면 가득 채우거나 비운다. 'ground'는 땅에 있는 동안 계속 발생
class AbilitySet {
  constructor(defs) {
    this.defs = defs;
    this.charges = {}; this.cooling = {};
    for (const [name, d] of Object.entries(defs)) { this.charges[name] = d.start ?? d.charges; this.cooling[name] = 0; }
  }
  clone() {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this, { charges: { ...this.charges }, cooling: { ...this.cooling } });
  }
  ready(name, body) {
    const { where } = this.defs[name];
    return this.charges[name] > 0 && this.cooling[name] <= 0 && (!where || (where === 'ground') === body.grounded);
  }
  use(name) {
    this.charges[name]--;
    this.cooling[name] = this.defs[name].cooldown || 0;
  }
  notify(event) {
    for (const [name, d] of Object.entries(this.defs)) {
      if (d.refillOn?.includes(event)) this.charges[name] = d.charges;
      if (d.emptyOn?.includes(event)) this.charges[name] = 0;
    }
  }
  update(dt, body) {
    for (const name in this.cooling) this.cooling[name] = Math.max(0, this.cooling[name] - dt);
    if (body.grounded) this.notify('ground');
  }
}
