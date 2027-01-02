// 회귀. 시간을 되감지 않는다. 기억해 둔 상태(스냅샷)를 그대로 다시 넣을 뿐이다. 경험(LearningSystem)만 남는다.
//   moment  Shift로 남긴 순간. 다쳐도 죽어도 사라지지 않고, U를 누르면 언제나 여기로 돌아간다
//   rest    시간의 틈을 지날 때 저절로 남는다. 죽었을 때만 쓴다 (U로는 가지 않는다)
// 죽으면 둘 중 더 나중 것으로 돌아간다. Shift로 저장하고 싸우다 죽으면 저장한 순간이다.
// 스냅샷 하나 = { saved: [플레이어, 적들, 스테이지]의 복사본, shots: 날아가던 화살의 복사본, point, hits }
// 회귀 능력이 없는 캐릭터는 쓰러지면 처음부터 다시 시작한다.
const TRAPPED = { within: 1.2, times: 5 };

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
    const owners = shots.map(s => this.objects.findIndex(o => o.anatomy === s.anatomy)); // 화살은 쏜 적의 몸 상태를 함께 본다
    return { saved: Snapshot.take(this.objects), shots: shots.map(s => s.clone()), owners, point: this.player.origin, hits: this.player.anatomy.hits };
  }
  // 되돌리고, 그때 날아가던 화살을 돌려준다. 같은 스냅샷으로 몇 번이든 되돌릴 수 있다
  put(snapshot) {
    Snapshot.restore(this.objects, snapshot.saved);
    return snapshot.shots.map((s, i) => { // 되돌린 적의 몸에 다시 잇는다
      const shot = s.clone(), owner = this.objects[snapshot.owners[i]];
      if (owner) shot.anatomy = owner.anatomy;
      return shot;
    });
  }

  // ── 전투 스냅샷 ──
  // 저장할 수 없는 이유 (저장할 수 있으면 null). 다친 몸은 기억할 수 없다
  get blocked() {
    const { player: p } = this;
    if (!p.has('regression')) return '이 캐릭터는 회귀할 수 없습니다';
    if (p.dead) return '지금은 저장할 수 없습니다';
    if (p.anatomy.bleeding > 0) return '피가 멎어야 저장할 수 있습니다';
    if (p.anatomy.damaged) return '다친 몸으로는 저장할 수 없습니다';
    if (p.state.is('hurt') || p.state.is('broken')) return '맞은 순간에는 저장할 수 없습니다';
    return null;
  }
  keep(shots) {
    this.latest = this.moment = this.take(shots);
    this.age = this.quick = 0;
  }
  // U: 저장한 순간으로. 다쳤어도 그때의 멀쩡한 몸으로 돌아간다. 날아가던 화살을 돌려준다
  recall() {
    this.latest = this.moment;
    return this.back();
  }
  // 죽었다. 돌아오자마자(TRAPPED.within초 안에) TRAPPED.times번 잇달아 죽으면 빠져나올 수 없는 순간이므로 버리고 시간의 틈으로 간다
  regress() {
    if (!this.player.has('regression')) { this.restart(); return []; }
    if (this.latest === this.moment) {
      this.quick = this.age < TRAPPED.within ? this.quick + 1 : 0;
      if (this.quick >= TRAPPED.times) { this.moment = null; this.latest = this.rest; }
    }
    return this.back();
  }
  back() {
    this.count++;
    this.age = 0;
    return this.put(this.latest);
  }
  update(dt) { if (!this.player.dead) this.age += dt; } // 돌아온 뒤 살아 있는 시간

  // ── 시간의 틈 ──
  save() { this.latest = this.rest = this.take(); this.age = this.quick = 0; }
  restart() { // 처음부터. 경험은 유지
    this.objects.forEach(o => o.reset());
    this.count = 0;
    this.moment = null;
    this.save();
  }
}
