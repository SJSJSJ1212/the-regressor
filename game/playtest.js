// 플레이 기록. 재미를 검증하기 위해 무엇을 얼마나 썼는지 센다. 게임의 규칙에는 영향을 주지 않는다.
const PLAY_COUNTS = { parry: '패링 성공', evade: '위빙 성공', guard: '방어', dash: '대시', attackStep: '공격 밟기', grab: '파쿠르', hurt: '맞음', death: '죽음', enemyDown: '쓰러뜨린 적', focus: '미래를 봄', sever: '절단', recalled: '전투 회귀' };
class PlayRecord {
  constructor(boss = null) { this.boss = boss; this.reset(); }
  reset() { this.time = 0; this.counts = {}; this.bossTries = 0; this.bossTime = 0; }
  note(name) {
    if (PLAY_COUNTS[name]) this.counts[name] = (this.counts[name] ?? 0) + 1;
    if (name === 'bossStart') { this.bossTries++; this.bossTime = 0; }
  }
  update(dt, fighting) { this.time += dt; if (fighting) this.bossTime += dt; }
  static clock(seconds) { return `${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초`; }
  get rows() {
    return [['플레이 시간', PlayRecord.clock(this.time)], ['보스 도전', `${this.bossTries}번 (마지막 ${PlayRecord.clock(this.bossTime)})`],
      ...Object.entries(PLAY_COUNTS).map(([k, name]) => [name, `${this.counts[k] ?? 0}번`])];
  }
}
