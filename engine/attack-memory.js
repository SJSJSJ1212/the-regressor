// 경험한 공격의 기억. 회귀해도, 브라우저를 닫아도 사라지지 않는다.
class AttackMemory {
  constructor(storage, key) {
    this.storage = storage;
    this.key = key;
    this.learned = new Set(this.load());
    this.awaken();
  }
  load() {
    try {
      const ids = JSON.parse(this.storage.getItem(this.key));
      return Array.isArray(ids) ? ids : [];
    } catch { return []; } // 저장소를 못 쓰거나 내용이 깨졌으면 빈 기억으로 시작
  }
  store() {
    try { this.storage.setItem(this.key, JSON.stringify([...this.learned])); } catch { /* 이번 실행 동안만 기억 */ }
  }
  learn(id) { // 처음 배운 공격이면 true
    if (this.learned.has(id)) return false;
    this.learned.add(id);
    this.store();
    return true;
  }
  // 배운 공격은 다음 회귀부터 예측할 수 있다
  awaken() { this.foreseen = new Set(this.learned); }
  canForesee(id) { return this.foreseen.has(id); }
  forget() { this.learned.clear(); this.awaken(); this.store(); }
}
