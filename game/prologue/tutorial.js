// 마왕전에서 조작을 하나씩 떠올린다. 새 규칙은 없고, 마왕이 무엇을 쓸지만 순서대로 정한다.
//   on     이 일이 일어나면 한 번 해낸 것으로 센다 (Events의 이름)     times  몇 번
//   walk   일이 아니라 움직인 거리(px)로 해낸 것을 센다
//   foe    그동안의 마왕: attacks 쓰는 공격 (없으면 지켜보기만 한다), open 빈틈을 감추지 않는다, speed 걷는 속도
//   key    조작 안내. 오래 해내지 못하면 PATIENCE초 뒤에 그냥 넘어간다. 아무도 여기서 막히지 않게
const LESSONS = [
  { id: 'move', text: '몸은 기억하고 있다. 먼저 거리를 재라.', key: '← → 이동   Space 점프', on: [], walk: 160, times: 1, foe: { attacks: [], open: true, speed: 0 } },
  { id: 'attack', text: '마왕은 아직 움직이지 않는다. 먼저 베어라.', key: 'J  공격.  이어서 누르면 4연타', on: ['hit', 'hitHeavy'], times: 4, foe: { attacks: [], open: true } },
  { id: 'guard', text: '방금 나를 찌른 검이다. 이번에는 막아라.', key: 'K 누르고 있기  방어', on: ['guard', 'parry'], times: 2, foe: { attacks: [ATTACKS.demonCleave] } },
  { id: 'parry', text: '막는 것만으로는 이길 수 없다. 튕겨 내라.', key: '금빛이 번뜩인 직후에  K 짧게  패링', on: ['parry'], times: 2, foe: { attacks: [ATTACKS.demonCleave] } },
  { id: 'weave', text: '붉은 빛은 막을 수 없다. 흘려라.', key: '닿기 직전에  L  위빙', on: ['evade'], times: 2, foe: { attacks: [ATTACKS.demonReap] } },
  { id: 'save', text: '숨을 고르고, 이 순간을 새겨 둬라.', key: 'Shift  지금 이 순간을 기억', on: ['save'], times: 1, foe: { attacks: [] } },
  { id: 'recall', text: '방금처럼. 죽어도, 새겨 둔 순간으로 돌아온다.', key: 'U  기억한 순간으로 회귀', on: ['recalled'], times: 1, foe: { attacks: [] } }
];
const PATIENCE = 50;       // 한 가지를 붙들고 있을 최대 시간(초)
const LESSON_REST = 1.3;   // 해낸 뒤 다음으로 넘어가기 전의 숨 고르기(초)
const LESSON_FLOOR = 0.8;  // 배우는 동안 마왕의 생명은 이 아래로 내려가지 않는다. 2페이즈(0.5)는 마지막 싸움에서 시작된다
const LAST_WORDS = { text: '몇 번이고 본 검이다. 이제, 끝낸다.', key: '배운 것을 모두 써서 마왕을 쓰러뜨려라' };

class Tutorial {
  // finish: 모두 배웠을 때 부를 일
  constructor(stage, player, finish = () => {}) {
    this.stage = stage; this.player = player; this.boss = stage.fights[0].boss; this.finish = finish;
    this.at = 0; this.count = 0; this.time = 0; this.rest = 0;
    this.walked = 0; this.lastX = null;
  }
  get lesson() { return LESSONS[this.at] ?? null; }
  get active() { return !!this.lesson && this.stage.locked && !this.boss.absent; }
  get text() { return this.lesson.text; }
  get key() { const { key, times } = this.lesson; return this.rest > 0 ? '해냈다' : times > 1 ? `${key}   ${this.count} / ${times}` : key; }

  note(name) {
    if (!this.active || this.rest > 0 || !this.lesson.on.includes(name)) return;
    if (++this.count >= this.lesson.times) this.done();
  }
  done() { this.rest = LESSON_REST; Events.emit('lesson', this.player.origin); }
  // 걸은 거리를 잰다. 회귀처럼 순간이동한 것은 세지 않는다
  measure() {
    const { x } = this.player.origin, step = Math.abs(x - (this.lastX ?? x)); this.lastX = x;
    if (step < 40 && (this.walked += step) >= this.lesson.walk) this.done();
  }
  // 회귀가 마왕의 몸을 되돌려도 배운 순서는 남는다. 그래서 매 순간 다시 알려 준다
  update(dt) {
    const { boss } = this;
    boss.lesson = this.lesson && { ...boss.type, attacks: [], cooldown: [0.9, 0.3], ...(this.rest > 0 ? { open: this.lesson.foe.open } : this.lesson.foe) };
    if (!this.active) return;
    this.hold();
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.next(); return; }
    if (this.lesson.walk) this.measure();
    if ((this.time += dt) > PATIENCE && !this.player.dead) this.next();
  }
  next() {
    this.at++; this.count = this.time = this.rest = 0;
    const { player: p } = this; if (!p.dead) { p.anatomy = new Anatomy(p.character.physique, p.character.injuries); p.posture.refill(); } // 다음 것을 멀쩡한 몸으로 배운다
    if (!this.lesson) { this.boss.lesson = null; this.boss.cooldown = 1.2; this.finish(); }
  }
  hold() { // 배우는 동안 마왕은 쓰러지지 않는다
    const { parts, physique } = this.boss.anatomy, { anatomy } = this.boss;
    for (const id of ['head', 'torso']) parts[id].left = Math.max(parts[id].left, parts[id].max * LESSON_FLOOR);
    anatomy.blood = Math.max(anatomy.blood, physique.health * LESSON_FLOOR);
  }
}
