// 스테이지 진행: 적 배치, 이야기, 시간의 틈(체크포인트), 보스전의 문, 끝. 위치는 전부 level.js의 글자가 정한다.
const SPAWNS = { s: 'swordsman', l: 'spearman', g: 'guardsman', n: 'assassin', a: 'archer', K: 'clockKnight', B: 'gatekeeper', T: 'parasiteTree', M: 'demonKing' };

// 지나갈 때 화면 아래에 나오는 말. 글자가 짧을수록 좋다. key: 조작 안내
const STORY = {
  r: { text: '꺼진 집들마다 다시 등불이 켜졌다. 이 세계에서 할 일은, 이제 끝났다.', key: '→ 난간 쪽으로' },
  1: { text: '시계가 자정에 멈춘 그날 밤, 부산도 멈췄다.' },
  2: { text: '집은 이 길 끝에 있다. 몇 번을 죽더라도, 걸어서 간다.', key: '← → 이동   Space 점프' },
  3: { key: '벽을 향해 뛰면 저절로 잡고 올라간다' },
  4: { text: '멈춘 시간의 병사들. 검이 떨어지는 순간을 노려라.', key: 'K 짧게: 패링   K 길게: 방어   J: 공격' },
  5: { text: '창은 검보다 길다. 흘리고 파고들어라. 붉은 빛은 막을 수 없다.', key: '닿기 직전에 L: 위빙   평소에 L: 대시' },
  x: { text: '방패를 든 놈은 서두르지 않는다. 기다리거나, 부숴라.' },
  y: { text: '빠른 놈일수록 가볍다. 한 번만 튕겨 내면 무너진다.' },
  v: { text: '둘이 덤벼도 검은 한 번에 하나씩 떨어진다. 차례를 보아라.' },
  6: { text: '화살. 맞아 본 적이 있다. 몇 번이고.', key: '여러 번 겪은 공격은 미래가 푸르게 보인다' },
  7: { text: '저 종소리. 지난번에도, 그 지난번에도 여기서 끝났다.', key: '금빛 공격은 K로 막거나 튕기고, 붉은빛 공격은 L로 흘린다' },
  8: { text: '이번에는 넘는다.', key: '회귀자  싸우기 전에 Shift로 저장. 다치거나 죽어도 그 순간으로 돌아간다' },
  q: { text: '문 너머에 가족은 없었다. 뿌리에 먹힌 거리가 이어져 있을 뿐.' },
  w: { text: '저 시침. 이제는 떨어지는 때를 안다.' },
  u: { text: '숨 쉬는 나무. 고개를 든 촉수의 수만큼 찌른다. 붉은 덩굴에 잡히면 팔을 잃는다.', key: '회귀자  Shift로 저장하고 부딪쳐라. 겪을수록 푸른 미래가 또렷해진다' },
  e: { key: '엘리베이터 안에 서 있으면 저절로 움직인다' },
  j: { text: '건너편에 엘리베이터가 있다. 여기서 뛰어내리면 다리가 부러진다.' },
  9: { text: '방금 전의 나를 기억한다. 다쳐도, 죽어도, 그 순간으로 돌아간다.', key: '회귀자  Shift: 지금 이 순간을 기억   U: 그 순간으로 회귀' }
};

class Stage {
  // tell(말, 안내): 화면에 보여주는 함수
  constructor(level, enemies, tell = () => {}) {
    this.level = level; this.enemies = enemies; this.tell = tell;
    const at = mark => level.findAll(mark).map(({ col, row }) => ({ mark, x: (col + 0.5) * level.size, y: (row + 1) * level.size }));
    this.stories = Object.keys(STORY).flatMap(at);
    this.rests = at('C');
    const bosses = enemies.filter(e => e.type.boss).sort((a, b) => a.spawn.x - b.spawn.x), doors = at('D');
    this.fights = at('G').map((gate, i) => ({ gate, boss: bosses[i], door: doors[i] ?? null })); // 왼쪽부터 차례로 싸운다
    this.lifts = new Elevators(Elevator.of(level));
    this.told = [];  // 회귀해도 같은 말을 되풀이하지 않는다
    this.awake = false; // 보스가 처음부터 서 있는지 (rouse)
    this.met = new Set(); // 등장 장면을 본 보스. 다시 도전할 때는 짧게 나타난다. 스냅샷과 같은 Set을 함께 쓰므로 회귀해도 남는다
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
    this.fight = -1;       // 시작한 보스전 (fights의 몇 번째인지)
    this.endTime = 0;      // 마지막 보스가 쓰러진 뒤 지난 시간
    this.lifts.reset();
    for (const { boss } of this.fights) { boss.sleep(); if (this.awake) boss.dormant = false; }
  }
  rouse() { this.awake = true; for (const { boss } of this.fights) boss.dormant = false; } // 보스가 처음부터 서 있는 장 (chapters.js의 awake)
  get now() { return this.fights[Math.max(0, this.fight)]; } // 지금의(아직 시작하지 않았으면 첫) 보스전
  get boss() { return this.now.boss; }
  get gate() { return this.now.gate; }
  get fighting() { return this.fight >= 0; }
  get locked() { return this.fighting && this.boss.state !== 'dead'; }
  get scene() { return this.locked && this.boss.absent ? this.boss : null; } // 나타나는 중인 보스. 그동안 조작을 멈추고 비춘다
  // 엘리베이터, 보스전 동안 닫히는 문, 보스를 쓰러뜨려야 열리는 문 (CollisionWorld의 공급원 형식)
  colliders() {
    const wall = ({ x, y }) => ({ x: x - 24, y: 0, w: 24, h: y, surface: 'solid' });
    return [...this.lifts.colliders(), ...(this.locked ? [wall(this.gate)] : []), ...this.fights.filter(f => f.door && f.boss.state !== 'dead').map(f => wall(f.door))];
  }
  get cleared() { return !!this.fights.length && this.endTime > Math.max(2.2, this.fights.at(-1).boss.fadeTime + 0.4); }
  skipScene() { if (this.scene) this.boss.entering = Math.min(this.boss.entering, this.boss.entrance * 0.25); }

  // 이번에 시간의 틈에 닿았으면 true (main.js가 세이브한다)
  update(dt, player) {
    const x = player.origin.x;
    this.lifts.update(dt, player);
    for (const s of this.stories) {
      if (x < s.x || this.told.includes(s.mark)) continue;
      this.told = [...this.told, s.mark];
      const { text, key } = STORY[s.mark];
      if (text || key) this.tell(text, key);
    }
    const next = this.fights[this.fight + 1];
    if (next && !this.locked && x > next.gate.x + 40 && !player.dead) {
      this.fight++;
      const { boss } = next, { id, entrance } = boss.type;
      if (entrance) boss.wake(this.met.has(id) ? entrance.again : entrance.seconds);
      this.met.add(id);
      Events.emit('bossStart', { ...boss.origin, rises: !!entrance });
    }
    if (this.fighting && this.fight === this.fights.length - 1 && this.boss.state === 'dead') this.endTime += dt;
    const rest = this.rests[this.rested + 1];
    if (!rest || x < rest.x || player.dead || !player.grounded || player.action) return false;
    this.rested++;
    player.anatomy = new Anatomy(player.character.physique, player.character.injuries); // 시간의 틈에서는 상처가 없던 때로 돌아간다
    player.posture.refill();
    Events.emit('rest', player.origin);
    return true;
  }
  draw(ctx, time) {
    for (const l of this.lifts.list) Buildings.drawLift(ctx, l, time);
    this.rests.forEach(({ x, y }, i) => { // 시간의 틈: 공중에 떠 있는 빛의 고리
      const used = i <= this.rested, pulse = 0.6 + 0.4 * Math.sin(time * 2 + i);
      const turn = used ? 0 : time * 0.4, cy = y - 74, hand = (a, r) => [x, cy, x + Math.sin(a + turn) * r, cy - Math.cos(a + turn) * r];
      ctx.save();
      Brush.ring(ctx, x, cy, 30, 3, '#ffe2a8', used ? 0.35 : 0.5 + 0.4 * pulse, 1, { count: 8, turn });
      Brush.lines(ctx, [hand(0, 20), hand(2.16, 14)], 2, '#ffe2a8', used ? 0.35 : 0.5 + 0.4 * pulse);
      ctx.restore();
    });
    for (const { door, boss } of this.fights) if (door) { // 멈춘 문: 보스가 쓰러지면 열린다
      const { x, y } = door, open = boss.state === 'dead';
      ctx.fillStyle = '#15141b'; ctx.fillRect(x - 34, y - 260, 44, 20); if (!open) ctx.fillRect(x - 24, y - 240, 24, 240);
      ctx.fillStyle = '#8a6534'; ctx.fillRect(x - 34, y - 244, 44, 4);
      if (!open) for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#3a3944' : '#54372a'; ctx.fillRect(x - 20, y - 232 + i * 46, 16, 38); }
    }
    if (this.locked) { // 닫힌 시간의 문
      const { x, y } = this.gate;
      Brush.band(ctx, x - 40, y - 420, 46, 420, '255,122,77', [[0, 0], [0.7, 1], [1, 0]], 0.45);
    }
  }
}
