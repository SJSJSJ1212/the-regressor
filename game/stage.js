// 스테이지 진행: 적 배치, 이야기, 시간의 틈(체크포인트), 보스전의 문, 끝. 위치는 전부 level.js의 글자가 정한다.
const SPAWNS = { s: 'swordsman', l: 'spearman', g: 'guardsman', n: 'assassin', a: 'archer', K: 'clockKnight', B: 'gatekeeper' };

// 지나갈 때 화면 아래에 나오는 말. 글자가 짧을수록 좋다. key: 조작 안내
const STORY = {
  1: { text: '부산이 멸망했다. 시계가 자정에 멈춘 그날 밤에.' },
  2: { text: '가족은 저 문 너머에 있다. 몇 번을 죽더라도, 다시 간다.', key: '← → 이동   Space 점프' },
  3: { key: '벽을 향해 뛰면 저절로 잡고 올라간다' },
  4: { text: '멈춘 시간의 병사들. 검이 떨어지는 순간을 노려라.', key: 'K 짧게: 패링   K 길게: 방어   J: 공격' },
  5: { text: '창은 검보다 길다. 흘리고 파고들어라. 붉은 빛은 막을 수 없다.', key: '닿기 직전에 L: 위빙   평소에 L: 대시' },
  x: { text: '방패를 든 놈은 서두르지 않는다. 기다리거나, 부숴라.' },
  y: { text: '빠른 놈일수록 가볍다. 한 번만 튕겨 내면 무너진다.' },
  6: { text: '화살. 맞아 본 적이 있다. 몇 번이고.', key: '여러 번 겪은 공격은 미래가 푸르게 보인다' },
  7: { text: '저 종소리. 지난번에도, 그 지난번에도 여기서 끝났다.' },
  8: { text: '이번에는 넘는다.', key: '회귀자  싸우기 전에 Shift로 저장. 다치거나 죽어도 그 순간으로 돌아간다' },
  9: { text: '방금 전의 나를 기억한다. 다쳐도, 죽어도, 그 순간으로 돌아간다.', key: '회귀자  Shift: 지금 이 순간을 기억   U: 그 순간으로 회귀' }
};
const ENDING = ['자정의 문지기가 쓰러졌다.', '문 너머에 가족은 없었다. 시계 하나가 아직 돌고 있을 뿐.', '다음 종이 울리기 전에.'];

class Stage {
  // tell(말, 안내): 화면에 보여주는 함수
  constructor(level, enemies, tell = () => {}) {
    this.level = level; this.enemies = enemies; this.tell = tell;
    this.boss = enemies.find(e => e.type.boss) ?? null;
    const at = mark => level.findAll(mark).map(({ col, row }) => ({ mark, x: (col + 0.5) * level.size, y: (row + 1) * level.size }));
    this.stories = Object.keys(STORY).flatMap(at);
    this.rests = at('C');
    this.gate = at('G')[0] ?? null;
    this.told = [];  // 회귀해도 같은 말을 되풀이하지 않는다
    this.reset();
  }
  // 적을 배치한다
  static spawn(level) {
    return Object.entries(SPAWNS).flatMap(([mark, id]) => level.findAll(mark).map(({ col, row }) =>
      new Enemy(ENEMY_TYPES[id], { x: (col + 0.5) * level.size, y: (row + 1) * level.size }, 4217 + col * 131)))
      .sort((a, b) => a.spawn.x - b.spawn.x);
  }
  // 회귀하면 되돌아가는 값 (Snapshot이 복사한다)
  reset() {
    this.rested = -1;      // 마지막으로 지난 시간의 틈
    this.fighting = false; // 보스전이 시작됐는지
    this.endTime = 0;      // 보스가 쓰러진 뒤 지난 시간
  }
  get locked() { return this.fighting && this.boss.state !== 'dead'; }
  // 보스전 동안 닫히는 문 (CollisionWorld의 공급원 형식)
  colliders() { return this.locked ? [{ x: this.gate.x - 24, y: 0, w: 24, h: this.gate.y, surface: 'solid' }] : []; }
  get cleared() { return this.endTime > 2.2; }

  // 이번에 시간의 틈에 닿았으면 true (main.js가 세이브한다)
  update(dt, player) {
    const x = player.origin.x;
    for (const s of this.stories) {
      if (x < s.x || this.told.includes(s.mark)) continue;
      this.told = [...this.told, s.mark];
      const { text, key } = STORY[s.mark];
      if (text || key) this.tell(text, key);
    }
    if (this.gate && !this.fighting && x > this.gate.x + 40 && !player.dead) {
      this.fighting = true;
      Events.emit('bossStart', this.boss.origin);
    }
    if (this.fighting && this.boss.state === 'dead') this.endTime += dt;
    const next = this.rests[this.rested + 1];
    if (!next || x < next.x || player.dead || !player.grounded || player.action) return false;
    this.rested++;
    player.anatomy = new Anatomy(player.character.physique, player.character.injuries); // 시간의 틈에서는 상처가 없던 때로 돌아간다
    player.posture.refill();
    Events.emit('rest', player.origin);
    return true;
  }
  draw(ctx, time) {
    this.rests.forEach(({ x, y }, i) => { // 시간의 틈: 공중에 떠 있는 빛의 고리
      const used = i <= this.rested, pulse = 0.6 + 0.4 * Math.sin(time * 2 + i);
      ctx.save(); ctx.translate(x, y - 74); ctx.rotate(used ? 0 : time * 0.4);
      ctx.strokeStyle = used ? 'rgba(255,226,168,.35)' : `rgba(255,226,168,${0.5 + 0.4 * pulse})`; ctx.lineWidth = 3; ctx.setLineDash([16, 7]);
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 0); ctx.lineTo(12, 8); ctx.stroke();
      ctx.restore();
    });
    if (this.locked) { // 닫힌 시간의 문
      const { x, y } = this.gate;
      const g = ctx.createLinearGradient(x - 40, 0, x + 6, 0); g.addColorStop(0, 'rgba(255,122,77,0)'); g.addColorStop(0.7, 'rgba(255,122,77,.45)'); g.addColorStop(1, 'rgba(255,122,77,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 40, y - 420, 46, 420);
    }
  }
}
