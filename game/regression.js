// 회귀 능력이 없는 캐릭터는 세이브할 수 없고, 죽으면 처음부터 다시 시작한다.
// 회귀: 월드는 세이브 시점으로 돌아가고, 공격의 경험(LearningSystem)만 남는다
class Regression {
  // others: 함께 되돌아가는 것 (맵의 진행 상황 등). reset()이 있어야 한다
  constructor(player, enemies, others = []) {
    this.player = player; this.enemies = enemies; this.others = others;
    this.count = 0;
    this.save();
  }
  get objects() { return [this.player, ...this.enemies, ...this.others]; }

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
    this.count++;
  }
  restart() { // 처음부터: 세이브 포인트도 시작 위치로. 경험은 유지
    this.objects.forEach(o => o.reset());
    this.count = 0;
    this.save();
  }
}
