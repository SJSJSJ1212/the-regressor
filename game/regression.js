// 회귀. 시간을 되감지 않는다. 기억해 둔 상태(스냅샷)를 그대로 다시 넣을 뿐이다. 경험(LearningSystem)만 남는다.
//   rest    시간의 틈에서 저절로 남는 기억. 쓰러지거나, 다친 채로 회귀하면 여기로 돌아간다
//   moment  전투 스냅샷. Shift로 언제든 남기고 U로 즉시 돌아간다. 다치는 순간 사라진다
// 스냅샷 하나 = { saved: [플레이어, 적들, 스테이지]의 복사본, shots: 날아가던 화살의 복사본, point, hits }
// 회귀 능력이 없는 캐릭터는 쓰러지면 처음부터 다시 시작한다.
class Regression {
  // others: 함께 되돌아가는 것 (맵의 진행 상황 등). reset()이 있어야 한다
  constructor(player, enemies, others = []) {
    this.objects = [player, ...enemies, ...others];
    this.player = player;
    this.count = 0;
    this.moment = null;
    this.save();
  }
  take(shots = []) {
    return { saved: Snapshot.take(this.objects), shots: shots.map(s => s.clone()), point: this.player.origin, hits: this.player.anatomy.hits };
  }
  // 되돌리고, 그때 날아가던 화살을 돌려준다. 같은 스냅샷으로 몇 번이든 되돌릴 수 있다
  put(snapshot) {
    Snapshot.restore(this.objects, snapshot.saved);
    return snapshot.shots.map(s => s.clone());
  }

  // ── 전투 스냅샷 ──
  // 저장할 수 없는 이유 (저장할 수 있으면 null). 다친 몸은 기억할 수 없다
  get blocked() {
    const { player: p } = this;
    if (!p.has('regression')) return '이 캐릭터는 회귀할 수 없습니다';
    if (p.dead || p.state.current.noSave) return '지금은 저장할 수 없습니다';
    if (p.anatomy.bleeding > 0) return '피가 멎어야 저장할 수 있습니다';
    if (p.anatomy.damaged) return '다친 몸으로는 저장할 수 없습니다';
    if (p.state.is('hurt') || p.state.is('broken')) return '맞은 순간에는 저장할 수 없습니다';
    return null;
  }
  keep(shots) {
    this.player.remembers = true; // 회귀 버튼이 전투 회귀가 된다
    this.moment = this.take(shots);
  }
  recall() {
    this.count++;
    return this.put(this.moment);
  }
  // 저장한 뒤로 다쳤으면 기억을 버린다. 이번에 사라졌으면 true
  watch() {
    if (!this.moment || (!this.player.dead && this.player.anatomy.hits === this.moment.hits)) return false;
    this.forget();
    return true;
  }
  forget() { this.moment = null; this.player.remembers = false; }

  // ── 시간의 틈 ──
  save() { this.forget(); this.rest = this.take(); }
  regress() {
    this.forget();
    if (!this.player.has('regression')) { this.restart(); return; }
    this.put(this.rest);
    this.count++;
  }
  restart() { // 처음부터. 경험은 유지
    this.objects.forEach(o => o.reset());
    this.count = 0;
    this.save();
  }
}
