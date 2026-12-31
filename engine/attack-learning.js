// 공격별 학습도. 공격 하나마다 그 공격을 겪은 횟수를 따로 저장한다. 예: { clockKnight_slam: 4 }
// 저장 형식: { v: 1, levels: { clockKnight_slam: 4 } }. 형식이 바뀌면 SAVE_VERSION을 올리고 load()에서 옛 형식을 읽어 준다.
// (버전이 없는 옛 저장은 { clockKnight_slam: 4 } 그대로 이었고, 지금도 읽을 수 있다)
const SAVE_VERSION = 1;
// 어떤 적과 공격이 있는지는 모른다. 처음 보는 공격은 스스로 0으로 등록한다.
class AttackLearning {
  constructor(storage, key, stages) {
    this.storage = storage;
    this.key = key;
    this.stages = stages; // [{ at: 필요한 학습도, id: 효과 이름, name }]
    this.levels = this.load();
  }
  static keyOf(enemyType, attack) { return `${enemyType.id}_${attack.id}`; }

  load() {
    const levels = {};
    try {
      const raw = JSON.parse(this.storage.getItem(this.key)) || {};
      // 버전이 붙은 저장은 levels 안에 있고, 버전이 없는 옛 저장은 객체 전체가 학습도이다
      const saved = raw && typeof raw.v === 'number' && raw.levels && typeof raw.levels === 'object' ? raw.levels : raw;
      for (const [k, v] of Object.entries(saved)) if (Number.isInteger(v) && v >= 0) levels[k] = v;
    } catch { /* 저장소를 못 쓰거나 내용이 깨졌으면 처음부터 */ }
    return levels;
  }
  store() {
    try { this.storage.setItem(this.key, JSON.stringify({ v: SAVE_VERSION, levels: this.levels })); } catch { /* 이번 실행 동안만 기억 */ }
  }
  register(key) {
    if (key in this.levels) return;
    this.levels[key] = 0;
    this.store();
  }
  level(key) { this.register(key); return this.levels[key]; }
  // 학습도를 1 올리고, 이번에 새로 열린 단계가 있으면 돌려준다
  learn(key) {
    this.levels[key] = this.level(key) + 1;
    this.store();
    return this.stages.find(s => s.at === this.levels[key]) || null;
  }
  unlocked(key) { return this.stages.filter(s => this.level(key) >= s.at); }
  has(key, stageId) { return this.unlocked(key).some(s => s.id === stageId); }
  forget() {
    for (const k in this.levels) this.levels[k] = 0;
    this.store();
  }
}
