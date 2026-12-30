// 회귀 능력이 없는 캐릭터는 세이브할 수 없고, 죽으면 처음부터 다시 시작한다.
// 회귀: 월드는 세이브 시점으로 돌아가고, 공격의 기억만 남는다
class Regression {
  constructor(player, enemies, memory) {
    this.player = player; this.enemies = enemies; this.memory = memory;
    this.count = 0;
    this.save();
  }
  get objects() { return [this.player, ...this.enemies]; }

  // 저장할 수 없는 이유 (저장할 수 있으면 null). 회귀하자마자 죽는 저장을 막는다.
  get blocked() {
    if (this.player.state.current.noSave) return '지금은 세이브할 수 없습니다'; // 회귀 도중에 저장하면 회귀가 끝없이 반복된다
    if (!this.player.has('regression')) return '이 캐릭터는 회귀할 수 없습니다';
    if (this.player.dead) return '쓰러진 상태입니다';
    if (!this.player.grounded) return '공중에서는 세이브할 수 없습니다';
    if (this.player.anatomy.bleeding > 0) return '피가 멎기 전에는 세이브할 수 없습니다'; // 피를 흘리며 죽는 순간이 되풀이된다
    if (this.enemies.some(e => e.action && e.action.phase !== 'recovery')) return '적이 공격하는 동안에는 세이브할 수 없습니다';
    return null;
  }
  save() {
    this.saved = Snapshot.take(this.objects);
    this.point = this.player.origin;
  }
  regress() {
    if (!this.player.has('regression')) { this.restart(); return; }
    Snapshot.restore(this.objects, this.saved);
    this.memory.awaken();
    this.count++;
  }
  restart() { // 처음부터: 세이브 포인트도 시작 위치로. 기억은 유지
    this.objects.forEach(o => o.reset());
    this.memory.awaken();
    this.count = 0;
    this.save();
  }
  // 휘두르는 것을 본 순간 기억한다 (피했어도 경험이다). 새로 배운 공격을 돌려준다
  observe() {
    if (!this.player.has('foresight')) return [];
    return this.enemies.filter(e => e.action && e.action.phase !== 'windup')
      .map(e => e.action.attack).filter(a => this.memory.learn(a.id));
  }
}
