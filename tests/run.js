// 자동 테스트. 실행: node tests/run.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
const world = vm.createContext({ console, URLSearchParams, performance });
for (const f of ['engine/loop', 'engine/frame-stats', 'engine/events', 'engine/volume', 'engine/music', 'engine/input', 'engine/tilemap', 'engine/collision', 'engine/elevator', 'engine/physics', 'engine/body', 'engine/state-machine', 'engine/abilities', 'engine/camera', 'engine/animation', 'engine/combat',
  'engine/weapon', 'engine/attack-step', 'engine/impact', 'engine/menu', 'engine/damage', 'engine/anatomy', 'engine/character', 'engine/player-states', 'engine/player-engine', 'engine/effects', 'engine/pixelfx', 'engine/snapshot', 'engine/prediction', 'engine/attack-learning', 'engine/slow-motion',
  'engine/screen-mode', 'game/level', 'game/armor', 'game/weapons', 'game/attacks', 'game/attacks-parasite', 'game/attacks-demon', 'game/controls', 'game/movesets', 'game/humanoid', 'game/models/coat-swordsman', 'game/pixel/style', 'game/pixel/sprite', 'game/pixel/foe-motion', 'game/pixel/people',
  'game/pixel/knight', 'game/pixel/hero-art', 'game/pixel/hero-motions', 'game/pixel/hero-slash', 'game/pixel/hero-smear', 'game/pixel/hero', 'game/pixel/hero-armor', 'game/skills/time-anchor', 'game/skills/shoulder-charge', 'game/skills/time-slip', 'game/models/chaerin', 'game/characters/regressor', 'game/characters/juggernaut', 'game/characters/chaerin',
  'game/characters/hero', 'game/secret-codes', 'game/enemy-art', 'game/pixel/demon-king', 'game/enemy-ai', 'game/models/foes', 'game/models/parasite', 'game/enemy-types', 'game/enemy', 'game/projectile', 'game/battle', 'game/regression', 'game/learning', 'game/stage',
  'game/prologue/chapters', 'game/prologue/tutorial', 'game/prologue/scenes', 'game/playtest', 'game/hud', 'game/pixel/ui', 'game/sounds', 'game/music', 'game/rain/props', 'game/rain/buildings', 'game/rain/street', 'game/rain/light', 'game/rain/weather', 'game/scenery', 'game/prologue/kingdom',
  'game/prologue/gates', 'game/prologue/screen', 'game/settings', 'game/title', 'game/feedback'])
  vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), world, { filename: f });
const { calmPlace, CHAPTERS, PROLOGUE, rememberDemon, LESSONS, LESSON_FLOOR, PATIENCE, Tutorial, SCENES, Cinema, Kingdom, KINGDOM, Gates, SceneView, HERO_ARMOR, GameLoop, FrameStats, Snapshot, SecretCodes, TIME_SLIP, Input, TileMap, Camera, PlayerEngine, Characters, Anatomy, Damage, GUARDS, guardOf, BODY_PARTS, STATUSES, INJURIES, CHARACTER_DEFAULTS, ARMOR, KEYS, MOVESETS, LEVEL_SECTIONS, LEVEL_ROWS, Elevator, LIFT, Buildings, BUILDINGS, HUNG, buildLevel, TILE, HUMANOID_CLIPS,
  ATTACKS, Combat, Enemy, ENEMY_TYPES, resolveBattle, CLOCK_KNIGHT_CLIPS,
  LEARNING, Prediction, Regression, SOUNDS, Events,
  AttackLearning, SlowMotion, ScreenMode, LearningSystem, LEARNING_STAGES,
  SURFACES, CollisionWorld, AttackStep, PLAYER_STATES,
  Body, WeaponPhysics, LooseWeapon, WEAPONS, Scenery, Posture, HitStop, HIT_STUN, stunTime, ATTACK_DEFAULTS, attackValue, AttackAction, Menu, TITLE_SCREENS, MENU_KEYS, Volume, TitleView, SETTINGS_SCREEN, Stage, BEAT_GAP, ArtStyle, pixelSheet, FoeMotion, SPAWNS, STORY, Projectile, PlayRecord, updateEnemies, FOE_CLIPS, Physics, HitFeel, CameraShake, Hud, Brush, Trail, Effects, PixelFx, Feedback, Animator, humanoidJoints, Street, STREET, Props, Lights, LIGHTS, Weather, RAIN, PixelSprite, heroSheet, HeroSlash, HeroSmear, HeroTrail, HeroRig, HeroArt, HERO_ART, HERO_MOTIONS, HERO_COMBO, heroPictures, HERO_PICTURES, drawPixelHero } =
  vm.runInContext('({ calmPlace, CHAPTERS, PROLOGUE, rememberDemon, LESSONS, LESSON_FLOOR, PATIENCE, Tutorial, SCENES, Cinema, Kingdom, KINGDOM, Gates, SceneView, HERO_ARMOR, Snapshot, SecretCodes, TIME_SLIP, GameLoop, FrameStats, Input, TileMap, Camera, PlayerEngine, Characters, Anatomy, Damage, GUARDS, guardOf, BODY_PARTS, STATUSES, INJURIES, CHARACTER_DEFAULTS, ARMOR, KEYS, MOVESETS, LEVEL_SECTIONS, LEVEL_ROWS, Elevator, LIFT, Buildings, BUILDINGS, HUNG, buildLevel, TILE, HUMANOID_CLIPS, ATTACKS, Combat, Enemy, ENEMY_TYPES, resolveBattle, CLOCK_KNIGHT_CLIPS, LEARNING, Prediction, Regression, SOUNDS, Events, AttackLearning, SlowMotion, ScreenMode, LearningSystem, LEARNING_STAGES, SURFACES, CollisionWorld, AttackStep, PLAYER_STATES, Body, WeaponPhysics, LooseWeapon, WEAPONS, Scenery, Posture, HitStop, HIT_STUN, stunTime, ATTACK_DEFAULTS, attackValue, AttackAction, Menu, TITLE_SCREENS, MENU_KEYS, Volume, TitleView, SETTINGS_SCREEN, Stage, BEAT_GAP, ArtStyle, pixelSheet, FoeMotion, SPAWNS, STORY, Projectile, PlayRecord, updateEnemies, FOE_CLIPS, Physics, HitFeel, CameraShake, Hud, Brush, Trail, Effects, PixelFx, Feedback, Animator, humanoidJoints, Street, STREET, Props, Lights, LIGHTS, Weather, RAIN, PixelSprite, heroSheet, HeroSlash, HeroSmear, HeroTrail, HeroRig, HeroArt, HERO_ART, HERO_MOTIONS, HERO_COMBO, heroPictures, HERO_PICTURES, drawPixelHero })', world);

const DT = 1 / 120;
const flat = new TileMap([...Array(9).fill('.'.repeat(30)), '#'.repeat(30)], 48);
const HERO = Characters.get('regressor'), HEAVY = Characters.get('juggernaut'), PLAYER_COMBO = HERO.weapons[0].moveset.combo;
const TWO = { ...HERO, weapons: [HERO.weapons[0], { weapon: WEAPONS.schoolSword, moveset: HERO.weapons[0].moveset }] }; // 무기를 둘 가진 캐릭터
const make = (x = 200, y = 432, character = HERO) => { Input.clear(); return new PlayerEngine({ x, y }, character, KEYS); };
const run = (p, map, seconds, each) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) { if (each) each(p, i); p.update(DT, map); Input.endStep(); }
};
const press = code => { Input.down[code] = Input.pressed[code] = true; };
const tapKey = code => { Input.pressed[code] = true; }; // 짧게 눌렀다 뗀다
// 점프해서 올라간 최고 높이
const jumpHeight = hold => {
  const p = make(); let top = p.y; const from = p.y;
  press('Space');
  run(p, flat, 1, (q, i) => { if (i * DT >= hold) Input.down.Space = false; top = Math.min(top, q.y); });
  return from - top;
};

// 넓은 평지에서 적과 플레이어를 싸우게 한다. brain(player, enemy, 시간)이 키를 누른다
const arena = new TileMap([...Array(9).fill('.'.repeat(60)), '#'.repeat(60)], 48);
const fight = (distance, brain, { seconds = 2, force, side = -1, seed, character } = {}) => {
  const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), p = make(1400 + side * distance, 432, character);
  if (seed) e.seed = seed;
  p.facing = -side;
  if (force) e.startAttack(force);
  const log = [];
  for (let t = 0; t < seconds && !p.dead && e.state !== 'dead'; t += DT) {
    const before = e.action;
    brain(p, e, t);
    p.update(DT, arena); e.update(DT, arena, p);
    resolveBattle(p, [e]);
    if (e.action && e.action !== before) log.push(e.action.attack.id);
    Input.endStep();
  }
  return { p, e, log };
};
// 정해진 부위를 맞히는 타격. 기본은 시곗바늘 찌르기
const blow = (part = 'torso', extra = {}) => ({ weapon: WEAPONS.clockHand, attack: ATTACKS.thrust, speed: 1000, part, dir: 1, momentum: 0, ...extra });
const tap = (extra = {}) => blow('leftArm', { weapon: { ...WEAPONS.schoolSword, power: 0.1 }, attack: { ...MOVESETS.sword.combo[0], posture: 0, ...extra } }); // 거의 다치지 않는 타격
const struck = who => who.anatomy.hits > 0; // 맞았는지 (쓰러졌는지는 무기와 맞은 부위가 정한다)
const lost = a => Object.values(a.anatomy.parts).reduce((sum, p) => sum + p.max - p.left, 0); // 잃은 내구도의 합
const KNIGHT = ENEMY_TYPES.clockKnight.attacks; // 기준이 되는 적의 공격
const still = () => {};
const jumpAt = when => (p, e, t) => { if (Math.abs(t - when) < DT / 2) press('Space'); };
const flee = key => () => { Input.down[key] = true; };

const fakeStorage = () => ({ data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });
const newWorld = character => {
  const p = make(1200, 432, character), e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 });
  return { p, e, r: new Regression(p, [e]) };
};

// 찌르기를 막 흘려 위빙에 성공한 순간을 만든다
const graze = (character = HERO, attack = ATTACKS.thrust) => {
  const events = [], listen = n => events.push(n); Events.on(listen);
  const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), p = make(1290, 432, character), from = p.x;
  e.startAttack(attack);
  for (let t = 0; t < 1.2 && !p.state.is('weaving') && !p.dead; t += DT) {
    if (!p.evading && Combat.timeToHit(e, p, 0.08) !== null) press('KeyL');
    p.update(DT, arena); e.update(DT, arena, p); resolveBattle(p, [e]); Input.endStep();
  }
  Events.handlers.splice(Events.handlers.indexOf(listen), 1);
  Input.clear();
  return { p, e, events, moved: Math.abs(p.x - from) };
};
const swinging = (attack, mark, character = HERO) => { // 원하는 단계(mark)에 있는 공격 중인 플레이어
  const p = make(200, 432, character); p.state.change(p, 'attack'); p.action = new AttackAction(attack, attack.ready);
  p.action.time = mark < 1 ? attack.windup * mark : mark < 2 ? attack.windup + attack.active * (mark - 1) : attack.windup + attack.active + attack.recovery * (mark - 2);
  return p;
};

// 기생목의 공격 하나를 받는다. 박자마다 닿기 lead초 전에 key를 한 번 누른다(막을 수 없는 공격은 회피)
const treeAttack = (character, attack, distance, lead, key, before = () => {}) => {
  const e = new Enemy(ENEMY_TYPES.parasiteTree, { x: 1400, y: 432 }), p = make(1400 - distance, 432, character), events = [], listen = (n, d) => events.push([n, d]); let beat = null, pressed = false, struck = false;
  p.facing = 1; before(p); e.startAttack(attack, p); Events.on(listen);
  while (e.action && !p.dead) {
    if (e.action !== beat) { beat = e.action; pressed = false; }
    const h = key && !pressed ? Combat.timeToHit(e, p, 0.3) : null;
    if (h !== null && h <= lead) { pressed = true; if (key === 'KeyK' && beat.attack.canParry !== false) { Input.down[e.origin.x > p.origin.x ? 'KeyD' : 'KeyA'] = true; tapKey('KeyK'); } else tapKey('KeyL'); }
    const hits = p.anatomy.hits; p.update(DT, arena); e.update(DT, arena, p); resolveBattle(p, [e]); struck ||= p.anatomy.hits > hits; Input.endStep(); Input.down = {};
  }
  Events.handlers.splice(Events.handlers.indexOf(listen), 1);
  return { p, e, events, struck };
};
// 기생목과 끝까지 싸운다. 박자마다 회피하고 빈틈에만 때리는 로봇, 또는 연타만 하는 로봇
const treeDuel = (character, seed, mash = false) => {
  const e = new Enemy(ENEMY_TYPES.parasiteTree, { x: 1400, y: 432 }, seed), p = make(1100, 432, character); let beat = null, pressed = false, t = 0;
  for (; t < 200 && !p.dead && e.state !== 'dead'; t += DT) {
    const gap = e.origin.x - p.origin.x, far = Math.abs(gap), to = gap > 0 ? 'KeyD' : 'KeyA', away = gap > 0 ? 'KeyA' : 'KeyD'; Input.down = {};
    if (e.action !== beat) { beat = e.action; pressed = false; }
    if (mash) { if (far > 80) Input.down[to] = true; tapKey('KeyJ'); } else {
      const h = pressed ? null : Combat.timeToHit(e, p, 0.3), a = e.action, open = a?.phase === 'recovery' && !a.attack.follow ? a.remaining : e.state === 'stagger' ? e.timer : 0;
      if (h !== null && h <= 0.08) { pressed = true; tapKey('KeyL'); }
      else if (open > 0.3) { if (far > 85 || p.facing !== Math.sign(gap)) Input.down[to] = true; if (far <= 85) tapKey('KeyJ'); }
      else if (!a && far < 150) Input.down[away] = true;
    }
    p.update(DT, arena); e.update(DT, arena, p); resolveBattle(p, [e]); Input.endStep();
  }
  Input.clear(); return { p, e, t, won: e.state === 'dead' };
};

const tests = {
  '타격감: 강한 공격일수록 오래 멈추고 세게 흔들리며, 상처의 종류를 구분한다'() {
    const [a, , c, d] = MOVESETS.sword.combo.map(x => HitFeel.of(x)), great = HitFeel.of(MOVESETS.greatsword.combo[2]);
    assert(a.hitStop < c.hitStop && c.hitStop < d.hitStop && d.hitStop < great.hitStop); assert(a.shake < c.shake && c.shake < d.shake && d.shake < great.shake);
    assert.equal(a.edge, 'cut'); assert.equal(HitFeel.of(ATTACKS.thrust).edge, 'pierce'); assert.equal(HitFeel.of(ATTACKS.bowBash).edge, 'blunt'); assert.equal(HitFeel.of({ shake: 1 }).shake, 1);
    for (const m of Object.values(MOVESETS)) for (const x of m.combo) { const f = HitFeel.of(x); assert(f.weight >= 0 && f.weight <= 1 && SOUNDS[f.edge] && Effects.marks[f.edge], x.id); }
    const h = new HitStop(), foe = {}; h.start(0.1, foe); assert(Math.abs(h.jolt(foe)) > 2); assert.equal(h.jolt({}), 0); h.start(0.05, {}); assert.equal(h.target, foe); h.tick(0.2); assert.equal(h.jolt(foe), 0);
  },
  '타격 이벤트는 맞은 자리와 무기가 지나간 방향을 알려준다'() {
    const seen = {}, listen = (n, d) => { seen[n] ??= d; }; Events.on(listen);
    const e = new Enemy(ENEMY_TYPES.archer, { x: 260, y: 432 }), p = make(200); press('KeyJ');
    for (let t = 0; t < 1 && !seen.hit; t += DT) { p.update(DT, flat); resolveBattle(p, [e]); Input.endStep(); }
    const { at, feel, target } = seen.hit; assert.equal(target, e); assert(at.x >= e.x && at.x <= e.x + e.w && at.y >= e.y && at.y <= e.y + e.h); assert(at.way.y > 0.3, '내려베기는 아래로'); assert.equal(feel.edge, 'cut');
    assert(seen.swing.seconds > 0); e.takeHit({ ...blow('head', { speed: 9000 }), dir: 1, momentum: 9000, at }); assert(seen.enemyDown.hitStop > feel.hitStop); assert(e.vx > 0, '마지막 일격에 밀려난다');
    e.state = 'chase'; seen.enemyDown = null; e.fallDown(); assert(!seen.enemyDown.feel, '피를 흘려 쓰러지면 타격이 없다');
    Events.handlers.splice(Events.handlers.indexOf(listen), 1);
  },
  '화면 흔들림은 잦아들고, 맵 밖을 보여주지 않는다'() {
    const s = new CameraShake(); s.add(8, 1); assert(Math.abs(s.x) > 4); s.add(3); assert.equal(s.power, 8); for (let t = 0; t < 0.6; t += DT) s.update(DT); assert.equal(s.power, 0); assert.equal(s.x, 0);
    assert.equal(CameraShake.within(100, 5, 100), 95); assert.equal(CameraShake.within(0, -5, 100), 5); assert.equal(CameraShake.within(0, 5, 0), 0);
  },
  '슬로우모션은 끄면 걸리지 않고, 끈 것을 기억한다'() {
    const saved = {}, storage = { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, s = new SlowMotion(storage);
    s.start({ scale: 0.3, seconds: 0.1 }); s.start({ scale: 0.5, seconds: 0.05 }); assert(s.active && s.scale === 0.3 && s.left === 0.1, '더 강하고 긴 쪽');
    s.toggle(); assert(!s.active && s.scale === 1, '끄는 순간 원래 속도'); s.start({ scale: 0.3, seconds: 0.1 }); assert(!s.active && s.scale === 1);
    const again = new SlowMotion(storage); assert(again.off); again.toggle(); assert(!new SlowMotion(storage).off); again.start({ scale: 0.3, seconds: 0.1 }); assert(again.active);
  },
  '전체화면: 바뀔 때마다 알리고, 쓸 수 없는 브라우저에서는 그대로 둔다'() {
    const on = {}, seen = [], doc = { fullscreenEnabled: true, fullscreenElement: null, addEventListener: (n, f) => { on[n] = f; },
      documentElement: { requestFullscreen: async () => { doc.fullscreenElement = {}; on.fullscreenchange(); } }, exitFullscreen: async () => { doc.fullscreenElement = null; on.fullscreenchange(); } };
    const s = new ScreenMode(doc, undefined, full => seen.push(full)); assert.equal(s.label, '창모드'); s.toggle(); assert(s.full && s.label === '전체화면'); s.toggle(); assert(!s.full); assert.deepEqual(seen, [true, false]);
    doc.fullscreenEnabled = false; s.toggle(); assert(!s.full && /쓸 수 없는/.test(s.label));
  },
  '경상은 약 10초 뒤 저절로 멎고, 중상과 절단은 멎지 않으며 절단이 가장 위험하다'() {
    const body = (wounds, seconds, change = {}) => { const a = new Anatomy({ ...HERO.physique, ...change }); for (const [id, o] of Object.entries(wounds)) Object.assign(a.parts[id], o); for (let t = 0; t < seconds; t += DT) a.update(DT); return a; };
    const light = { leftArm: { bleeding: 1 } }, severe = { leftArm: { bleeding: 1, left: 5 } }, broken = { leftArm: { bleeding: 1, bone: 0 } }, severed = { leftArm: { bleeding: 3, left: 0, severed: true } };
    assert(body(light, 9.5).bleeding > 0); assert.equal(body(light, 10.1).bleeding, 0); assert.equal(body(light, 0).worstBleeding, 'light'); assert.equal(body({}, 1).worstBleeding, null);
    assert(body({ ...light, rightLeg: { bone: 0 } }, 12).bleeding > 0, '크게 다친 몸에서는 경상도 10초 만에 멎지 않는다');
    for (const [w, stage] of [[severe, 'severe'], [broken, 'severe'], [severed, 'severed']]) { const a = body(w, 40); assert(a.bleeding > 0.5, stage); assert.equal(a.worstBleeding, stage); }
    assert(body(severed, 30).blood < body(severe, 30).blood && body(severe, 30).blood < body(light, 30).blood);
    assert.equal(body(severe, 70, { clots: true }).bleeding, 0, '적의 피는 멎는다'); for (const t of Object.values(ENEMY_TYPES)) assert(t.physique.clots, t.id);
    const p = make(); p.takeHit(blow('leftArm', { weapon: WEAPONS.sabre, attack: { ...ATTACKS.doubleCut, damage: 0.5 } })); run(p, flat, 8); const again = p.anatomy.parts.leftArm; assert(again.sinceCut > 7); p.anatomy.receive(blow('leftArm', { weapon: WEAPONS.sabre, attack: { ...ATTACKS.doubleCut, damage: 0.5 } })); assert.equal(again.sinceCut, 0, '다시 베이면 처음부터');
  },
  '붉은 비네트는 피가 적거나, 급소가 위태롭거나, 중상이나 절단일 때 켜지고 멀쩡하면 꺼진다'() {
    const peril = change => { const a = new Anatomy(HERO.physique); change(a); return Hud.perilOf(a); };
    assert.equal(peril(() => {}), 0); assert.equal(peril(a => { a.parts.leftArm.left *= 0.6; a.parts.leftArm.bleeding = 1; }), 0, '경상');
    const severe = peril(a => { a.parts.leftArm.left = 2; }), severed = peril(a => { a.parts.leftArm.left = 0; a.parts.leftArm.severed = true; }), low = peril(a => { a.blood = 8; }), vital = peril(a => { a.parts.head.left = 1; });
    assert(severe > 0.3 && severed > severe && low > severed && vital > severed && Math.max(low, vital) <= 1);
    Hud.reset(); const a = new Anatomy(HERO.physique); a.blood = 10; for (let t = 0; t < 1; t += DT) Hud.update(DT, a); assert(Hud.peril > 0.8); for (let t = 0; t < 2; t += DT) Hud.update(DT, null); assert(Hud.peril < 0.01); Hud.hurt(1); assert(Hud.pain > 0 && Hud.painPower === 1); Hud.reset();
  },
  '피는 땅에 자국을 남기고, 파편은 튀고, 오래된 것부터 사라진다'() {
    const was = Effects.landing; Effects.landing = (x, y) => y > 400 ? 400 : null;
    try {
      Effects.clear(); Effects.blood(100, 350, 1, 20, '#a3262b'); for (let t = 0; t < 1.3; t += DT) Effects.update(DT);
      assert(Effects.stains.length > 15 && Effects.stains.every(s => s.y === 400)); assert.equal(Effects.sparks.length, 0);
      for (let i = 0; i < 10; i++) Effects.blood(100, 350, 1, 60, '#a3262b'); Effects.update(DT); assert(Effects.sparks.length <= Effects.limit.sparks); for (let t = 0; t < 1.3; t += DT) Effects.update(DT); assert(Effects.stains.length <= Effects.limit.stains);
      Effects.clear(); assert.equal(Effects.stains.length, 0); Effects.shards(100, 390, 1, 8, '#fff'); let up = false; for (let t = 0; t < 1.2; t += DT) { Effects.update(DT); up = up || Effects.sparks.some(s => s.y > 380 && s.vy < -20 && s.life < s.max * 0.8); } assert(up, '튄다'); assert.equal(Effects.sparks.length, 0);
    } finally { Effects.landing = was; Effects.clear(); }
  },
  '검 궤적은 판정과 같은 자리를 지나고, 휘두른 무기는 자연스럽게 제자리로 돌아온다'() {
    assert.equal(Trail.kind(ATTACKS.thrust), 'thrust'); assert.equal(Trail.kind(ATTACKS.sweep), 'round'); assert.equal(Trail.kind(ATTACKS.slam), 'arc');
    const all = [...Object.values(MOVESETS).flatMap(m => m.combo), ...Object.values(ATTACKS)], rest = MOVESETS.sword.rest;
    for (const a of all) {
      const act = new AttackAction(a, a.ready); act.time = a.windup + a.active * 0.5; const rows = Trail.rows(a, Trail.span(act), { x: 0, y: 0 }, 1), s = Combat.segment(Combat.pathAt(a, act.progress), { x: 0, y: 0 }, 1);
      const [x, y] = rows[rows.length - 1].tip; assert(Math.abs(x - s.x2) < 1e-6 && Math.abs(y - s.y2) <= 18.001, a.id);
      act.time = a.windup + a.active + 1e-7; const end = a.path[a.path.length - 1]; let last = act.weapon(rest); assert(Math.abs(last.angle - end.angle) < 0.01, a.id);
      for (; act.phase === 'recovery'; act.time += DT) { const w = act.weapon(rest); assert(Math.abs(w.angle - last.angle) < 0.35 && Math.abs(w.length - last.length) < 20, `${a.id} 튐`); last = w; if (act.progress < 0.4 && end.y + Math.cos(end.angle) * end.length < -3) assert(w.y + Math.cos(w.angle) * w.length < 0, `${a.id} 땅속`); }
      act.time = a.windup + a.active + Trail.fade + 0.01; assert(!Trail.span(act));
    }
    assert(Combat.groundHit(MOVESETS.greatsword.combo[2], { x: 0, y: 100 }, 1)); assert(!Combat.groundHit(ATTACKS.thrust, { x: 0, y: 100 }, 1));
  },
  '이펙트는 두 그림 스타일 모두에서 그려지고, 픽셀에서는 점의 칸에 맞는다'() {
    let rects = 0; const good = (...v) => assert(v.every(Number.isFinite), v.join());
    const grid = (...v) => { good(...v); rects++; v.forEach(n => assert(Math.abs(n / 2 - Math.round(n / 2)) < 1e-9, `${v}`)); };
    const ctx = { save() {}, restore() {}, beginPath() {}, fill() {}, stroke() {}, moveTo: good, lineTo: good, arc: good, ellipse: good, rect: grid, fillRect: grid };
    for (const blocky of [false, true]) {
      Brush.blocky = blocky; Effects.clear(); rects = 0;
      for (const a of [MOVESETS.sword.combo[0], MOVESETS.sword.combo[2], ATTACKS.thrust, ATTACKS.bowBash]) {
        Effects.impact({ x: 50, y: 50, way: Combat.motion(a, 0.5, 1) }, HitFeel.of(a), { core: '#fff', edge: '#f00' });
        for (const k of [0.1, 0.9, 1.2]) { const act = new AttackAction(a, a.ready); act.time = a.windup + a.active * k; Effects.drawTrail(ctx, act, { x: 0, y: 0 }, -1, { core: '#fff', edge: '#f00' }); }
      }
      Effects.ground(0, 0, 1); Effects.hit(0, 0, 0, '#fff', 2);
      for (let i = 0; i < 80; i++) { Effects.draw(ctx); Effects.update(DT); } assert.equal(Effects.items.length + Effects.sparks.length, 0); assert.equal(rects > 0, blocky);
    }
    Brush.blocky = false;
  },
  'pixelfx 타격과 패링은 점의 칸에 맞고, 정한 색만 쓰고, 0.35초 안에 사라진다'() {
    const grid = (...v) => v.forEach(n => assert(Number.isFinite(n) && Math.abs(n / 2 - Math.round(n / 2)) < 1e-9, `${v}`));
    const tones = vm.runInContext('HERO_HIT.tones', world), parry = vm.runInContext('PARRY_TONES', world), used = new Set();
    let rects = 0;
    const ctx = { save() {}, restore() {}, beginPath() {}, fill() { used.add(this.fillStyle); }, rect: (...v) => { grid(...v); rects++; }, fillRect: grid };
    const at = way => ({ x: 51.3, y: 47.7, way });
    Brush.blocky = true;
    try {
      for (const [draw, colors] of [[() => Effects.marks.spark(Effects, at({ x: 1, y: 0 }), 1.2, { tones }), tones], [() => Effects.marks.crit(Effects, at({ x: -0.6, y: 0.8 }), 2, { tones }), tones], [() => PixelFx.parry(33.3, 71.9, parry), parry]]) {
        Effects.clear(); used.clear(); rects = 0; draw(); let time = 0;
        while (Effects.items.length) { Effects.draw(ctx); Effects.update(DT); time += DT; }
        assert(rects > 0 && time <= 0.35 + DT, `${time}`);
        for (const c of used) assert(colors.includes(c) && c !== '#ffe9b0' && c !== '#ff5a46', c);
      }
    } finally { Brush.blocky = false; Effects.clear(); }
  },
  '회귀자의 1~3타는 spark, 4타는 crit이고, 맞을 때는 cut 그대로다'() {
    const marks = { ...Effects.marks }, log = [], shakes = [], stops = [], was = [Feedback.shake, Feedback.sound, Hud.addCombo, Hud.hurt];
    for (const k of Object.keys(marks)) Effects.marks[k] = () => log.push(k);
    Feedback.shake = { add: v => shakes.push(v) }; Feedback.sound = { play() {} }; Hud.addCombo = Hud.hurt = () => {};
    try {
      const target = { type: { blood: '#000' }, origin: { x: 0, y: 0 } };
      for (const a of PLAYER_COMBO) {
        const feel = HitFeel.of(a), h = { at: { x: 0, y: 0, way: { x: 1, y: 0 } }, dir: 1, feel, target };
        log.length = shakes.length = 0; Feedback[a.heavy ? 'hitHeavy' : 'hit'](h);
        assert.deepEqual(log, [feel.punch > 1 ? 'crit' : 'spark'], a.id); assert.equal(shakes[0], feel.shake, a.id); stops.push([feel.hitStop, feel.shake.toFixed(2)]);
        log.length = 0; Feedback.hurt({ ...h, target: null }); assert.deepEqual(log, ['cut'], a.id);
      }
      assert.equal(stops.join(), '0.04,3.44,0.04,3.44,0.05,4.38,0.11,14.00', '히트스톱과 흔들림은 그대로');
    } finally { Object.assign(Effects.marks, marks); [Feedback.shake, Feedback.sound, Hud.addCombo, Hud.hurt] = was; Effects.clear(); }
  },
  'pixelfx의 출처와 라이선스를 적어 둔다'() {
    const text = fs.readFileSync(path.join(root, 'docs/third-party.md'), 'utf8');
    for (const part of ['5294518ce7c72e48b6100a744596e0acf57f2826', 'Copyright (c) 2026 Patch', 'Copyright (c) 2026 Hugo Duprez', 'THE SOFTWARE IS PROVIDED "AS IS"']) assert(text.includes(part), part);
  },
  '공격하는 동안 손은 판정이 있는 자리를 쥔다'() {
    for (const c of Characters.list()) for (const a of c.weapons[0].moveset.combo) {
      const p = swinging(a, 1.5, c); p.animate(DT); const w = p.action.weapon(p.rest), { armF } = humanoidJoints(p.pose), k = c.look.scale ?? 1;
      assert(Math.hypot(armF.hand.x * k - w.x, armF.hand.y * k - w.y) < 16, `${c.id} ${a.id}`);
    }
    const p = make(); press('KeyJ'); run(p, flat, 0.1); assert(p.held); run(p, flat, 1); assert(!p.held);
  },
  '걷기와 달리기는 발을 이어 가고, 공격은 걷던 동작으로 부드럽게 돌아간다'() {
    const a = new Animator(HUMANOID_CLIPS, 'walk'); a.update(0.2); a.play('run'); assert(Math.abs(a.time / HUMANOID_CLIPS.run.duration - 0.25) < 1e-9); a.play('idle'); assert.equal(a.time, 0);
    const p = make(); press('KeyJ'); let last = null, most = 0;
    run(p, flat, 1.2, () => { const q = p.anim.pose; if (last && !p.action) for (const k of ['lean', 'armF', 'sword']) most = Math.max(most, Math.abs(q[k] - last[k])); last = p.action ? null : q; });
    assert(most < 0.1, `공격 뒤 자세가 튄다: ${most}`);
  },
  '오른쪽으로 달리고 멈춘다'() {
    const p = make(); Input.down.KeyD = true; run(p, flat, 0.5);
    assert.equal(p.vx, HERO.move.speed); assert.equal(p.facing, 1);
    Input.down.KeyD = false; run(p, flat, 0.35); assert.equal(p.vx, 0);
  },
  '떨어지면 바닥 위에 정확히 선다'() {
    const p = make(200, 200); run(p, flat, 1);
    assert.equal(p.y + p.h, 432); assert(p.grounded);
  },
  '길게 누르면 3칸을 넘고, 짧게 누르면 낮게 뛴다'() {
    const high = jumpHeight(1), low = jumpHeight(0.03);
    assert(high > 3 * TILE && high < 4 * TILE, `높이 ${high}`); assert(low < high * 0.6, `짧은 점프 ${low}`);
  },
  '공중에서 한 번 더 점프할 수 없다'() {
    const p = make(); press('Space'); run(p, flat, 0.25);
    const vy = p.vy; press('Space'); run(p, flat, DT); assert(p.vy > vy);
  },
  '벽을 통과하지 않는다 (양쪽)'() {
    const map = new TileMap([...Array(9).fill('#....#'), '######'], 48);
    const p = make(140); Input.down.KeyD = true; run(p, map, 1); assert.equal(p.x + p.w, 240);
    Input.down.KeyD = false; Input.down.KeyA = true; run(p, map, 1); assert.equal(p.x, 48);
  },
  '천장에 부딪히면 떨어진다'() {
    const map = new TileMap([...Array(6).fill('....'), '####', '....', '....', '####'], 48);
    const p = make(90); press('Space'); let top = p.y;
    run(p, map, 0.6, q => { top = Math.min(top, q.y); });
    assert(top >= 7 * 48); assert(p.grounded);
  },
  '발판은 아래에서 통과하고 위에는 선다'() {
    const map = new TileMap([...Array(6).fill('....'), '====', '....', '....', '####'], 48);
    const p = make(90); press('Space'); run(p, map, 1.2);
    assert.equal(p.y + p.h, 6 * 48); assert(p.grounded);
  },
  '발판 끝을 막 벗어나도 점프된다'() {
    const map = new TileMap([...Array(5).fill('..........'), '###.......', ...Array(3).fill('..........'), '##########'], 48);
    const p = make(100, 240); Input.down.KeyD = true;
    let left = 0; run(p, map, 0.5, q => { if (!q.grounded && ++left === 6) press('Space'); });
    assert(left >= 6 && p.y < 240 - p.h, '점프가 되지 않음');
  },
  '화면 주사율이 달라도 결과가 같다'() {
    const play = fps => {
      const p = make(); let steps = 0; Input.down.KeyD = true; press('Space');
      const loop = new GameLoop(dt => { if (steps++ < 60) { p.update(dt, flat); Input.endStep(); } }, () => {});
      for (let i = 0; i < fps; i++) loop.advance(1 / fps);
      return [p.x, p.y];
    };
    assert.deepEqual(play(60), play(144)); assert.deepEqual(play(60), play(30));
  },
  '카메라가 부드럽게 따라가고 맵 밖을 보여주지 않는다'() {
    const map = buildLevel(), cam = new Camera(1280, 720), t = { x: 0, y: 700, w: 30, h: 90, facing: 1 };
    cam.snap(t, map); assert.equal(cam.x, 0);
    t.x = 2000; let before = cam.x, biggest = 0;
    for (let i = 0; i < 480; i++) { cam.update(t, map, DT); biggest = Math.max(biggest, cam.x - before); assert(cam.x >= before - 1e-6); before = cam.x; }
    assert(biggest < 100); assert(Math.abs(cam.x - (2015 + 110 - 640)) < 2);
    t.x = 99999; for (let i = 0; i < 600; i++) cam.update(t, map, DT);
    assert(cam.x <= map.width - 1280 && cam.y <= map.height - 720);
  },
  '카메라: 싸울 때는 상대와의 가운데를 비추고, 제자리 점프에는 위아래로 흔들리지 않는다'() {
    const map = buildLevel(), t = { x: 3000, y: 700, w: 30, h: 90, facing: 1, grounded: true }, settle = (cam, foe) => { for (let i = 0; i < 480; i++) cam.update(t, map, DT, foe); return cam.x; };
    const cam = new Camera(1280, 720); cam.snap(t, map); const right = settle(cam, 300); t.facing = -1; assert(Math.abs(settle(cam, 300) - right) < 1, '돌아서도 그대로'); assert(settle(cam, -300) < right - 250);
    const y = cam.y; t.grounded = false; t.y = 600; settle(cam, null); assert.equal(cam.y, y, '점프'); t.y = 250; settle(cam, null); assert(cam.y < y - 100, '높이 오르면 따라간다'); t.y = 800; settle(cam, null); assert(cam.y > y - 1, '떨어지면 따라간다');
  },
  '연속 공격의 한 대를 맞아도 다음 타 전에 몸이 풀린다'() {
    const all = Object.values(ENEMY_TYPES).flatMap(t => t.attacks.flatMap(a => { const out = []; for (; a.follow; a = a.follow) out.push([t, a]); return out; })); assert(all.length > 20);
    for (const [type, a] of all) {
      const p = make(); p.takeHit({ ...blow('leftLeg', { weapon: { ...type.weapon, power: 0.1 } }), attack: { ...a, posture: 0 } }); assert(p.state.is('hurt'));
      assert(p.stunTime <= a.follow.windup - 0.15, `${a.id} ${p.stunTime}`);
    }
  },
  '미래는 세 번 스치지만, 시간은 연속 공격의 어느 타에서도 닿기 직전에 한 번만 느려진다'() {
    const l = new AttackLearning(null, 'L', LEARNING_STAGES), slow = new SlowMotion(), s = new LearningSystem(l, slow, ENEMY_TYPES), count = linked => {
      const e = new Enemy(ENEMY_TYPES.parasiteTree, { x: 1400, y: 432 }), p = make(1200); l.levels.parasiteTree_vineTwin = 10; e.startAttack(ATTACKS.vineTwin, p); e.action.linked = linked; let slowed = 0, seen = 0;
      for (; e.action.phase !== 'recovery'; e.action.time += DT) { const was = e.action.seen; slow.clear(); s.update([e], p); if (slow.active) slowed++; if (e.action.seen !== was) seen++; } return [slowed, seen]; };
    assert.deepEqual(count(false), [1, 3]); assert.deepEqual(count(true), [1, 3], '미래는 똑같이 보인다');
    l.levels.swordsman_chop = l.levels.parasiteTree_treeSlam = 2; assert(s.experience(ENEMY_TYPES.swordsman, ATTACKS.chop).includes("'내려베기'가 ")); l.levels.gatekeeper_bossCharge = 2; assert(s.experience(ENEMY_TYPES.gatekeeper, ATTACKS.bossCharge).includes("'시침 돌진'이 "));
  },
  '맵의 줄 길이와 동작 데이터가 올바르다'() {
    LEVEL_SECTIONS.forEach((s, i) => { assert(s.length >= 14 && s.length <= LEVEL_ROWS); assert(s.slice(-3).every(r => r === '#'.repeat(20)), `구역 ${i + 1}: 바닥 구멍`); assert(!s.join('').includes('='), '떠 있는 발판'); s.forEach((r, j) => assert.equal(r.length, 20, `구역 ${i + 1}, ${j + 1}번째 줄`)); });
    assert.equal(buildLevel().rows.length, LEVEL_ROWS);
    for (const [name, clip] of [...Object.entries(HUMANOID_CLIPS), ...Object.entries(CLOCK_KNIGHT_CLIPS)]) clip.keys.forEach(k => Object.values(k).forEach(v => assert(Number.isFinite(v), name)));
  },
  '공격 데이터에 필요한 정보가 모두 있다'() {
    for (const a of ENEMY_TYPES.clockKnight.attacks) {
      for (const k of ['id', 'name', 'kind', 'windup', 'active', 'recovery', 'direction', 'range', 'path', 'radius', 'ready', 'clips'])
        assert(a[k] !== undefined, `${a.id}.${k}`);
      assert.equal(ATTACKS[a.id], a); assert.equal(a.path[0].at, 0); assert.equal(a.path[a.path.length - 1].at, 1);
      Object.values(a.clips).forEach(c => assert(CLOCK_KNIGHT_CLIPS[c], c));
      // 준비 자세와 궤적의 시작점이 같은 곳이어야 무기가 순간이동하지 않는다
      const o = { x: 0, y: 0 }, r = Combat.segment(a.ready, o, 1), s = Combat.segment(a.path[0], o, 1);
      assert(Math.hypot(r.x2 - s.x2, r.y2 - s.y2) < 1, a.id);
    }
  },
  '가만히 있으면 모든 공격에 맞고, 준비 중에는 맞지 않는다'() {
    for (const a of KNIGHT) for (const d of [Math.max(60, a.range.min), a.range.max]) {
      let deathTime = 0; const r = fight(d, (p, e, t) => { if (!deathTime && struck(p)) deathTime = t; }, { force: a });
      deathTime ||= Infinity; assert(struck(r.p), `${a.id} 거리 ${d}`); assert(deathTime >= a.windup - 2 * DT, a.id);
    }
  },
  '찌르기와 횡베기는 점프로 피할 수 있다'() {
    for (const [a, d] of [[ATTACKS.thrust, 150], [ATTACKS.thrust, 210], [ATTACKS.sweep, 80], [ATTACKS.sweep, 180]])
      assert(!fight(d, jumpAt(a.windup - 0.15), { force: a, seconds: a.windup + a.active }).p.dead, `${a.id} ${d}`);
  },
  '너무 일찍 점프하면 맞는다 (자동 회피 없음)'() {
    for (const a of [ATTACKS.thrust, ATTACKS.sweep]) assert(fight(150, jumpAt(0), { force: { ...a, windup: 0.75 } }).p.anatomy.hits, a.id);
  },
  '내려치기는 물러나거나 뒤로 빠져 피하고, 점프로는 못 피한다'() {
    const a = ATTACKS.slam, o = { force: a, seconds: a.windup + a.active };
    assert(!fight(90, flee('KeyA'), o).p.dead, '물러나기');
    assert(!fight(90, flee('KeyD'), o).p.dead, '뒤로 빠지기');
    assert(fight(90, jumpAt(a.windup - 0.15), o).p.dead, '점프');
  },
  '횡베기는 뒤에 있어도 맞는다'() {
    assert(fight(120, still, { force: ATTACKS.sweep, side: 1 }).p.anatomy.hits);
  },
  '검은 닿는 거리에서만, 한 번 휘두를 때 한 번만 맞는다'() {
    const slash = (p, e, t) => { e.cooldown = 9; if (t < DT / 2) press('KeyJ'); };
    assert.equal(fight(80, slash, { seconds: 0.4 }).e.anatomy.hits, 1); assert.equal(fight(160, slash, { seconds: 0.4 }).e.anatomy.hits, 0);
  },
  '맞은 적은 휘청이지만, 공격 준비 중에는 멈추지 않는다'() {
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 0, y: 0 });
    e.takeHit(tap()); assert.equal(e.state, 'stagger');
    e.reset(); e.startAttack(ATTACKS.slam); e.takeHit(tap()); assert.equal(e.state, 'attack'); assert(lost(e) > 0);
    e.action.time = ATTACKS.slam.windup + ATTACKS.slam.active + 0.05; e.takeHit(tap()); assert.equal(e.state, 'stagger'); assert(e.timer > 0.85, '빈틈이 줄어들면 안 됨');
    e.takeHit(blow('head', { speed: 90000 })); assert.equal(e.state, 'dead');
  },
  '공격 버튼만 반복하면 이길 수 없다'() {
    for (const character of [HERO, HEAVY]) for (const seed of [4217, 11, 222, 3333, 44444]) {
      const { p, e } = fight(300, (p, e) => { const gap = e.x - p.x; Input.down.KeyD = gap > 90; Input.down.KeyA = gap < -90; press('KeyJ'); }, { seconds: 90, seed, character });
      assert(p.dead && e.state !== 'dead', `${character.id} seed ${seed}`);
    }
  },
  '적은 다가와서 세 가지 공격을 모두 쓴다'() {
    const seen = new Set();
    for (const seed of [4217, 11, 222]) fight(300, p => { p.x = p.prevX = 1200; }, { seconds: 12, seed }).log.forEach(id => seen.add(id));
    const near = fight(100, (p, e) => { if (e.action) e.action.landed = true; }, { seconds: 15 }).log;
    near.forEach(id => seen.add(id));
    assert.equal([...seen].sort().join(), 'slam,sweep,thrust'); assert(new Set(near).size >= 2);
  },
  '피하고 파고들기, 패링, 넘어가기 어느 방법으로도 이길 수 있다'() {
    // react(p, e, a, d, to, away, left): 공격이 닿기까지 left초 남았을 때의 대응
    const styles = {
      '회피': (p, e, a, d, to, away, left) => {
        if (a.attack.id === 'slam') { if (d < 240) Input.down[away] = true; }
        else if (left < 0.16 && left > 0.1 && p.grounded) press('Space');
      },
      '위빙': (p, e, a) => { if (Combat.timeToHit(e, p, 0.1) !== null && p.sinceDodge > 0.35) press('KeyL'); },
      '패링': (p, e, a, d, to) => { if (Combat.timeToHit(e, p, 0.08) !== null && p.grounded && !p.parrying) { Input.down[to] = true; tapKey('KeyK'); } },
      '넘기': (p, e, a, d, to, away, left) => {
        if (a.attack.id === 'slam') { if (d < 240) Input.down[away] = true; }
        else if (left < 0.36 && left > 0.3 && p.grounded) press('Space');
      }
    };
    // [방법, 캐릭터]: 새 캐릭터도 같은 적을 이길 수 있어야 한다
    for (const [name, character] of [['회피', HERO], ['패링', HERO], ['넘기', HERO], ['위빙', HERO], ['회피', HEAVY], ['패링', HEAVY], ['위빙', HEAVY]]) {
      let wins = 0;
      const first = character.weapons[0].moveset.combo[0], swing = Math.max(0.28, (first.windup + first.active) * 1.05 + 0.03); // 한 번 휘두를 틈
      for (const seed of [4217, 11, 222, 3333, 44444]) {
        const r = fight(170, (p, e) => {
          const gap = e.origin.x - p.origin.x, d = Math.abs(gap), away = gap > 0 ? 'KeyA' : 'KeyD', to = gap > 0 ? 'KeyD' : 'KeyA', a = e.action;
          Input.down.KeyA = Input.down.KeyD = false;
          const open = a && a.phase === 'recovery' ? a.remaining : e.state === 'stagger' ? e.timer : 0;
          if (a && a.phase !== 'recovery') styles[name](p, e, a, d, to, away, a.attack.windup - a.time);
          else if (open > swing) {
            if (d > 95) { Input.down[to] = true; if (d > 130 && !p.weaving) press('KeyL'); }
            else if (!p.action) { if (p.facing !== Math.sign(gap)) Input.down[to] = true; press('KeyJ'); }
          } else if (d < 150) Input.down[away] = true; else if (d > ATTACKS.thrust.range.max - 15) Input.down[to] = true; // 적이 공격할 거리 안에 머문다
        }, { seconds: 90, seed, character });
        if (r.e.state === 'dead') wins++;
      }
      if (process.env.SHOW) console.log(character.id, name, `${wins}/5 승리`);
      assert(wins >= 3, `${character.id} ${name} ${wins}/5 승리`);
    }
  },
  '회귀 준비: reset하면 적의 모든 상태가 처음과 같다'() {
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), first = JSON.stringify(e);
    e.takeHit(tap()); e.startAttack(ATTACKS.slam); for (let i = 0; i < 200; i++) e.update(DT, arena, make(1300));
    e.reset(); assert.equal(JSON.stringify(e), first);
  },
  '회귀하면 플레이어와 적이 세이브 시점으로 돌아간다 (여러 번)'() {
    const { p, e, r } = newWorld();
    p.x = 1100; e.takeHit(tap()); e.takeHit(tap()); for (let i = 0; i < 30; i++) e.update(DT, arena, p);
    r.save(); const saved = JSON.stringify([p, e]);
    for (let n = 1; n <= 2; n++) {
      e.startAttack(ATTACKS.slam); e.takeHit(tap());
      for (let i = 0; i < 90; i++) { e.update(DT, arena, p); p.update(DT, arena); }
      p.die(1); p.update(DT, arena); r.regress();
      assert.equal(JSON.stringify([p, e]), saved); assert.equal(r.count, n); assert(!p.dead);
    }
  },
  '전투 스냅샷은 공중에서도 적의 공격 중에도 남기지만, 다친 몸으로는 남길 수 없다'() {
    const { p, e, r } = newWorld();
    assert.equal(r.blocked, null);
    p.grounded = false; assert.equal(r.blocked, null); p.grounded = true;
    e.startAttack(ATTACKS.slam); e.action.time = 0.75; assert.equal(r.blocked, null);
    p.anatomy.parts.leftArm.bleeding = 1; assert(/피/.test(r.blocked)); p.anatomy.parts.leftArm.bleeding = 0;
    p.anatomy.parts.leftArm.left = 1; assert(/다친/.test(r.blocked)); p.anatomy.parts.leftArm.left = p.anatomy.parts.leftArm.max;
    p.state.change(p, 'hurt'); assert(r.blocked); p.state.change(p, 'idle'); assert.equal(r.blocked, null);
    p.die(1); assert(r.blocked);
  },
  'U를 누르면 다쳤어도, 어떤 동작 중이어도 저장한 순간의 멀쩡한 몸으로 돌아간다'() {
    const { p, e, r } = newWorld(), names = [], listen = n => names.push(n); Events.on(listen);
    const u = () => { names.length = 0; press('KeyU'); p.update(DT, arena); Input.clear(); return names.includes('recall'); };
    r.keep([]); const x = p.x;
    for (const part of ['leftArm', 'rightLeg', 'leftArm']) {
      p.x += 90; p.takeHit(blow(part)); e.takeHit(tap()); assert(!p.anatomy.unhurt && p.state.is('hurt')); assert(r.blocked, '다친 채로는 새로 저장할 수 없다'); assert(u(), '맞은 순간에도');
      r.recall(); assert(p.anatomy.unhurt && e.anatomy.unhurt && p.x === x && !p.state.is('hurt')); assert(!r.blocked);
    }
    assert.equal(r.count, 3); press('Space'); p.update(DT, arena); Input.clear(); assert(!p.grounded && u(), '공중에서도'); r.recall(); press('KeyJ'); p.update(DT, arena); assert(p.action && u(), '공격 중에도');
    names.length = 0; const h = make(1200, 432, HEAVY); press('KeyU'); run(h, flat, 0.2); assert(!names.includes('recall') && new Regression(h, []).blocked, '회귀자만');
    Events.handlers.splice(Events.handlers.indexOf(listen), 1);
  },
  '죽으면 Shift로 저장한 순간으로 돌아가고, 저장한 뒤 시간의 틈을 지났으면 그곳으로 돌아간다'() {
    const { p, r } = newWorld(), die = (alive = 5) => { r.update(alive); p.die(1); r.update(9); r.regress(); assert(!p.dead && p.anatomy.unhurt); return p.x; };
    p.x = 500; r.save(); p.x = 600; assert.equal(die(), 500, '저장한 적이 없으면 시간의 틈');
    p.x = 700; r.keep([]); p.x = 800; for (let i = 0; i < 8; i++) assert.equal(die(), 700);
    p.x = 900; r.save(); assert.equal(die(), 900, '더 나중에 지난 시간의 틈'); r.recall(); assert.equal(p.x, 700, 'U는 언제나 저장한 순간'); assert.equal(die(), 700);
    for (let i = 0; i < 4; i++) assert.equal(die(0.3), 700); assert.equal(die(0.3), 900, '빠져나올 수 없는 순간에는 갇히지 않는다'); assert(!r.moment);
    r.keep([]); r.restart(); assert(!r.moment && r.count === 0);
  },
  '전투 스냅샷은 적의 공격, 화살, 보스까지 그대로 되돌려서 그 뒤가 똑같이 흘러간다'() {
    const codes = ['KeyA', 'KeyD', 'Space', 'KeyJ', 'KeyK', 'KeyL']; let shotsSaved = 0, attacksSaved = 0, runs = 0;
    for (let seed = 1; seed <= 24; seed++) {
      let n = seed * 7919; const random = () => (n = n * 16807 % 2147483647) / 2147483647;
      const p = make(900), foes = [ENEMY_TYPES[['swordsman', 'parasiteTree', 'gatekeeper', 'clockKnight'][seed % 4]], ENEMY_TYPES.archer].map((t, i) => new Enemy(t, { x: 1150 + i * 320, y: 432 }, seed * 31 + i));
      const r = new Regression(p, foes), l = new AttackLearning(null, 'L', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES); let shots = [];
      for (const id of Object.keys(ENEMY_TYPES)) for (const a of ENEMY_TYPES[id].attacks) l.levels[`${id}_${a.id}`] = 10;
      const listen = (name, d) => { if (name === 'shoot') shots.push(new Projectile(d)); }; Events.on(listen);
      const step = keys => {
        for (const c of codes) { if (keys[c] && !Input.down[c]) Input.pressed[c] = true; Input.down[c] = keys[c]; }
        p.update(DT, arena); updateEnemies(DT, arena, p, foes); shots.forEach(q => q.update(DT, arena)); shots = shots.filter(q => !q.gone); s.update([...foes, ...shots], p); resolveBattle(p, foes, shots); Input.endStep();
      };
      const plan = Array.from({ length: 40 }, () => Object.fromEntries(codes.map(c => [c, random() < 0.25]))), state = () => JSON.stringify([p, foes, shots]);
      const start = 30 + Math.floor(random() * 170); for (let i = 0; i < start && !p.dead; i++) step(plan[Math.floor(i / 12) % 40]);
      if (!r.blocked) {
        Input.clear(); r.keep(shots); runs++; shotsSaved += shots.length; attacksSaved += foes.filter(e => e.action).length;
        const once = () => { Input.clear(); const seen = [state()]; for (let i = 0; i < 200; i++) { step(plan[(i >> 3) % 40]); seen.push(state()); } return seen; };
        const first = once(); shots = r.recall(); const second = once(); assert.equal(second.findIndex((x, i) => x !== first[i]), -1, `씨앗 ${seed}`);
        shots = r.recall(); assert.equal(state(), first[0]);
      }
      Events.handlers.splice(Events.handlers.indexOf(listen), 1);
    }
    assert(runs >= 8 && shotsSaved >= 2 && attacksSaved >= 4, `${runs}번, 화살 ${shotsSaved}, 공격 ${attacksSaved}`);
  },
  '회귀자는 강한 베기에 팔다리가 잘리고, 약한 베기나 신체 강화형은 버틴다'() {
    const cut = (c, a, part, w = WEAPONS.sabre, strength = 5) => { const p = make(200, 432, c), f = WeaponPhysics.fit(a, w, strength); p.takeHit({ weapon: w, attack: f, speed: WeaponPhysics.speed(f), part, dir: 1, momentum: 0 }); return p; };
    for (const part of ['leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
      const p = cut(HERO, ATTACKS.chop, part); assert(p.anatomy.parts[part].severed && !p.dead && p.anatomy.bleeding > 2.5, part); assert.equal(Object.keys(p.anatomy.missing).join(), part);
      assert(!cut(HERO, ATTACKS.doubleCut, part).anatomy.parts[part].severed, '약한 베기'); for (const a of ENEMY_TYPES.gatekeeper.attacks) assert(!cut(HEAVY, a, part, WEAPONS.hourHand, 14).anatomy.parts[part].severed, a.id);
    }
    assert(cut(HERO, ATTACKS.chop, 'leftLeg').anatomy.scale('move') < 0.5); const p = cut(HERO, ATTACKS.chop, 'leftArm'); assert(p.arms.held && p.parryWindow < make().parryWindow / 2);
    p.anatomy.parts.rightArm.severed = true; p.anatomy.parts.rightArm.left = 0; p.takeHit({ ...blow('leftLeg') }); assert(p.handless);
  },
  '공격을 이어 누르면 4연타가 나오고, 마지막 회전베기가 가장 아프고 피도 가장 많이 난다'() {
    const used = [];
    const mash = (p, e, t) => { e.cooldown = 9; if (p.action && used[used.length - 1] !== p.action.attack.id) used.push(p.action.attack.id); if (used.length < 4) press('KeyJ'); };
    const r = fight(80, mash, { seconds: 1.6 });
    assert.equal(used.join(), PLAYER_COMBO.map(a => a.id).join()); assert.equal(r.e.anatomy.hits, 4);
    const hits = PLAYER_COMBO.map(attack => Damage.wound({ weapon: make().arms.held, attack, speed: WeaponPhysics.speed(attack) }, new Enemy(ENEMY_TYPES.swordsman, { x: 0, y: 432 }).anatomy.physique));
    const last = hits.pop();
    for (const w of hits) { assert(last.total > w.total * 2, '4타가 다른 타격의 2배보다 아프다'); assert(last.bleed > w.bleed * 4, '4타의 출혈이 4배보다 많다'); }
  },
  '연타는 쉬었다가 누르면 1타부터 다시 시작한다'() {
    const p = make(); press('KeyJ'); run(p, flat, 0.45); assert.equal(p.combo, 0); assert(!p.action);
    press('KeyJ'); run(p, flat, 0.45); assert.equal(p.combo, 1, '금방 누르면 2타');
    run(p, flat, 1); press('KeyJ'); run(p, flat, 0.05); assert.equal(p.combo, 0);
  },
  '대쉬는 짧게 돌진하고, 연속으로는 못 쓴다'() {
    const p = make(), from = p.x; press('KeyL'); run(p, flat, 0.4);
    const moved = p.x - from; assert(moved > 110 && moved < 200, `${moved}px`);
    const wall = new TileMap([...Array(9).fill('.....#....'), '##########'], 48), q = make(150);
    press('KeyL'); run(q, wall, 0.3); assert.equal(q.x + q.w, 240);
    const m = make(); press('KeyL'); run(m, flat, 0.2); press('KeyL'); run(m, flat, 0.1); assert(!m.dashing);
  },
  '공중에서는 대쉬할 수 없고, 착지하면 다시 된다'() {
    const p = make(); press('Space'); run(p, flat, 0.2); press('KeyL'); run(p, flat, 0.1); assert(!p.grounded && !p.dashing);
    run(p, flat, 1); press('KeyL'); run(p, flat, 0.05); assert(p.dashing);
  },
  '대쉬 중에도 맞는다 (무적 없음)'() {
    const a = ATTACKS.sweep;
    assert(fight(230, (p, e, t) => { if (Math.abs(t - a.windup + 0.1) < DT / 2) press('KeyL'); }, { force: a, seconds: a.windup + a.active }).p.anatomy.hits);
  },
  '게임에서 알리는 모든 일에 효과음이 있다'() {
    const names = new Set(), src = ['../engine/player-engine', '../engine/player-states', '../engine/weapon', 'enemy', 'battle', 'main', 'learning', 'stage', 'skills/time-anchor'].map(f => fs.readFileSync(path.join(root, 'game', f + '.js'), 'utf8')).join();
    for (const m of src.matchAll(/emit\(([^{;]*)/g)) for (const s of m[1].matchAll(/'(\w+)'/g)) names.add(s[1]);
    for (const t of Object.values(ENEMY_TYPES)) for (const b of [...(t.entrance?.beats ?? []), ...(t.dying?.beats ?? [])]) names.add(b.emit);
    assert(names.size >= 14); names.forEach(n => assert(SOUNDS[n], n));
    Object.values(SOUNDS).flat().forEach(l => assert(l.from > 0 && l.to > 0 && l.time > 0 && l.gain > 0));
  },
  '시간은 닿기 직전 약 0.1초만 느려지고, 처음 겪는 공격에는 느려지지 않는다'() {
    const play = (level, distance, a = ATTACKS.sweep) => {
      const l = new AttackLearning(null, 'L', LEARNING_STAGES), slow = new SlowMotion(), s = new LearningSystem(l, slow, ENEMY_TYPES);
      l.levels['clockKnight_' + a.id] = level;
      let real = 0, started = null;
      const r = fight(distance, (p, e, t) => {
        if (slow.active) { real += DT / slow.scale; started ??= t; }
        slow.tick(DT); s.update([e], p);
      }, { force: a, seconds: a.windup + a.active });
      return { real, started, dead: struck(r.p) };
    };
    for (const a of KNIGHT) {
      for (const level of [3, 5, 10]) { const r = play(level, 120, a); assert(r.dead && r.real > 0.08 && r.real < 0.15, `${a.id} ${r.real}초`); assert(r.started >= a.windup - 0.11, `${a.id} ${r.started}`); }
    }
    assert.equal(play(2, 150).started, null); assert.equal(play(10, 400).started, null, '닿지 않으면 안 느려짐');
  },
  '느려지면 같은 실제 시간에 게임이 덜 진행되고, 끝나면 돌아온다'() {
    const slow = new SlowMotion(); let steps = 0;
    const loop = new GameLoop(dt => { steps++; slow.tick(dt); }, () => {}, () => slow.scale);
    slow.start({ scale: 0.25, seconds: 0.2 });
    for (let i = 0; i < 24; i++) loop.advance(1 / 120);
    assert(steps >= 5 && steps <= 7, `${steps}`); for (let i = 0; i < 60; i++) loop.advance(1 / 120);
    assert.equal(slow.scale, 1); assert(steps >= 62 && steps <= 68, `${steps}`);
  },
  '점프는 끊김 없는 포물선이고, 낙하는 점점 빨라진다'() {
    const p = make(), v = []; press('Space'); run(p, flat, 0.9, q => { if (!q.grounded) v.push(q.vy); });
    for (let i = 2; i < v.length; i++) { assert(v[i] > v[i - 1], '항상 아래로 가속'); assert(v[i] - v[i - 1] < 60, '갑자기 꺾이지 않음'); }
    const top = v.findIndex(x => x >= 0); assert(v.length - top < top, '낙하가 상승보다 빠르다');
    const s = make(), w = []; press('Space'); run(s, flat, 0.4, (q, i) => { if (i === 5) Input.down.Space = false; if (!q.grounded) w.push(q.vy); });
    for (let i = 2; i < w.length; i++) assert(w[i] - w[i - 1] < 60, '키를 떼도 끊기지 않음');
  },
  '상태가 idle → run → jump → fall → idle, dash, attack, dead로 바뀐다'() {
    const p = make(), seen = []; const log = q => { if (seen[seen.length - 1] !== q.state.name) seen.push(q.state.name); };
    run(p, flat, 0.1, log); Input.down.KeyD = true; run(p, flat, 0.2, log); press('Space'); run(p, flat, 0.3, log);
    Input.down.KeyD = false; run(p, flat, 0.8, log); press('KeyL'); run(p, flat, 0.6, log); press('KeyJ'); run(p, flat, 0.5, log); p.die(1); log(p);
    assert.equal(seen.join(), 'idle,run,jump,fall,land,run,idle,dash,run,idle,attack,idle,dead');
    for (const n of ['idle', 'run', 'jump', 'fall', 'dash', 'dodge', 'weaving', 'broken', 'guard', 'climb', 'attack', 'parry', 'dead', 'land', 'recoil', 'vault']) assert(PLAYER_STATES[n], n);
  },
  '벽, 바닥, 천장을 각각 따로 알려준다'() {
    const map = new TileMap([...Array(6).fill('......'), '######', '....##', '....##', '######'], 48), p = make(150);
    Input.down.KeyD = true; run(p, map, 0.5); assert(p.contacts.wall.side === 1 && p.contacts.floor && !p.contacts.ceiling);
    Input.down.KeyD = false; let ceiling = false; press('Space'); run(p, map, 0.3, q => { ceiling = ceiling || !!q.contacts.ceiling; }); assert(ceiling && !p.contacts.enemy);
    let touched = false; fight(10, q => { touched = touched || !!q.contacts.enemy; }, { seconds: 0.1 }); assert(touched);
  },
  '점프 버퍼: 착지 직전에 누른 점프는 착지하자마자 나가고, 너무 일찍 누른 점프는 사라진다'() {
    const trial = (startY, shouldPress) => {
      const p = make(200, startY), names = []; let listening = true, pressed = false;
      Events.on(n => { if (listening) names.push(n); });
      run(p, flat, 0.9, (q, i) => { if (!pressed && shouldPress(q, i * DT)) { press('Space'); pressed = true; } });
      listening = false;
      assert(pressed, '점프를 눌렀다');
      const landed = names.findIndex(n => n === 'land' || n === 'landHeavy');
      assert(landed >= 0, '착지했다');
      return { before: names.slice(0, landed).includes('jump'), after: names.slice(landed).includes('jump') };
    };
    const late = trial(330, q => q.vy > 0 && 432 - (q.y + q.h) <= 10); // 바닥 10px 위에서 누른다
    assert(!late.before && late.after, '착지 직전에 누른 점프는 착지 뒤에 나간다');
    const early = trial(200, (q, t) => t >= 0.12 && q.vy > 0);          // 버퍼(0.11초)보다 오래 전에 누른다
    assert(!early.before && !early.after, '너무 일찍 누른 점프는 사라진다');
  },
  '천장 모서리에 살짝 걸려도 밀려서 통과하고, 많이 겹치면 천장에 부딪힌다 (모서리 보정)'() {
    const map = new TileMap([...Array(6).fill('..........'), '.....#....', '..........', '..........', '##########'], 48); // 블록: x 240~288, y 288~336
    const rise = overlap => { // 블록 왼쪽 모서리와 overlap(px)만큼 겹치게 서서 점프한다
      const p = make(240 + overlap - 30 + 15, 432); let top = p.y, ceiling = false; press('Space');
      run(p, map, 0.6, q => { top = Math.min(top, q.y); ceiling = ceiling || !!q.contacts.ceiling; });
      return { top, ceiling, x: p.x };
    };
    const slack = HERO.jump.corner;
    assert(slack > 0, '캐릭터 데이터에 corner가 있다');
    const near = rise(4), edge = rise(slack), far = rise(slack + 1), flush = rise(20);
    assert(near.top < 300 && !near.ceiling, `4px 겹침은 통과 (${near.top})`);
    assert(near.x < 214, '왼쪽으로 밀렸다');
    assert(edge.top < 300, `보정 한계(${slack}px)까지는 통과 (${edge.top})`);
    assert(far.top >= 335.9 && far.ceiling, `한계를 넘으면 천장에 부딪힌다 (${far.top})`);
    assert(flush.top >= 335.9 && flush.ceiling, '많이 겹치면 천장에 부딪힌다');
    const enemy = new Enemy(ENEMY_TYPES.clockKnight, { x: 229, y: 432 }); assert(!enemy.cornerSlack, '적에게는 적용되지 않는다');
  },
  '속도 상한: 아무리 세게 밀어도 한 스텝에 상한 이상 움직이지 않아 얇은 벽을 뚫지 않는다'() {
    const map = new TileMap([...Array(9).fill('.....#....'), '##########'], 48); // 벽: x 240~288
    assert(Physics.maxSpeed * DT <= 24, `한 스텝 이동량 ${Physics.maxSpeed * DT}px는 몸 폭의 절반 이하`);
    const body = { x: 100, y: 300, w: 30, h: 90, vx: 200000, vy: 0 }; let prev = body.x;
    for (let i = 0; i < 240; i++) { Physics.step(body, map, DT); assert(Math.abs(body.x - prev) <= Physics.maxSpeed * DT + 1e-6, '한 스텝 이동량'); prev = body.x; }
    assert(body.x + body.w <= 240 + 1e-6, `벽을 뚫지 않는다 (${body.x + body.w})`);
    const up = { x: 100, y: 300, w: 30, h: 30, vx: 0, vy: -200000 }; Physics.step(up, map, DT);
    assert(up.vy >= -Physics.maxSpeed && up.vy < 0, `위로 솟는 속도도 제한된다 (${up.vy})`);
    const fall = { x: 100, y: 0, w: 30, h: 30, vx: 0, vy: 200000 }; Physics.step(fall, map, DT);
    assert.equal(fall.vy, Physics.maxFallSpeed);
  },
  '예측 궤적은 실제 이동과 같은 식을 쓴다 (중력 단일화)'() {
    assert.equal(new GameLoop(() => {}, () => {}).step, Physics.fixedStep, '물리 간격은 루프 간격과 같다');
    const make1 = () => ({ x: 300, y: 100, w: 20, h: 20, vx: 300, vy: -500, gravityScale: 1.6 });
    const guess = Prediction.flight(make1(), flat, 0.5, 1 / 40), real = make1();
    assert(guess.length >= 18, `점이 충분하다 (${guess.length})`);
    guess.forEach((g, k) => {
      for (let i = 0; i < 3; i++) Physics.step(real, flat, DT);
      assert(Math.abs(g.x - (real.x + 10)) < 1e-6 && Math.abs(g.y - (real.y + 10)) < 1e-6, `${k}번째 점이 실제와 같다 (${g.y - (real.y + 10)})`);
    });
  },
  '프레임 기록: 평균 FPS와 가장 느린 프레임을 알려주고, 가득 차면 오래된 것부터 덮어쓴다'() {
    const s = new FrameStats(4);
    assert.equal(s.fps, 0); assert.equal(s.worst, 0);
    [10, 10, 10, 30].forEach(ms => s.push(ms));
    assert.equal(s.average, 15); assert.equal(s.worst, 30);
    assert(Math.abs(s.fps - 1000 / 15) < 1e-9);
    [10, 10, 10, 10].forEach(ms => s.push(ms)); // 30이 밀려난다
    assert.equal(s.worst, 10); assert.equal(s.count, 4);
  },
  '배경 층의 빈 윗부분을 찾아 건너뛴다 (Scenery.firstRow)'() {
    const w = 4, h = 5, data = new Uint8ClampedArray(w * h * 4);
    const ctx = { getImageData: () => ({ data }) };
    assert.equal(Scenery.firstRow(ctx, w, h), h, '전부 투명하면 높이를 돌려준다');
    data[(3 * w + 2) * 4 + 3] = 255; // 3번째 줄에 처음 그림이 있다
    assert.equal(Scenery.firstRow(ctx, w, h), 3);
    data[(0 * w + 1) * 4 + 3] = 1;   // 거의 투명해도 그림이다
    assert.equal(Scenery.firstRow(ctx, w, h), 0);
    assert.equal(Scenery.firstRow({}, w, h), 0, '읽을 수 없으면 전부 그린다');
    const drawn = []; // repeat는 위쪽 빈 줄을 뺀 부분만 복사한다
    const image = { width: 100, height: 40, top: 30 };
    Scenery.w = 150; Scenery.repeat({ drawImage: (...a) => drawn.push(a) }, image, 0, 5);
    assert.equal(drawn.length, 2, '화면을 덮을 만큼 이어 붙인다');
    assert.deepEqual(drawn[0].slice(1), [0, 30, 100, 10, 0, 35, 100, 10]);
  },
  '채린: 숨은 캐릭터이고, 단검 4연격과 시간 감속과 무적 대시를 가졌다'() {
    const c = Characters.get('chaerin');
    assert(c && c.secret, '숨은 캐릭터로 등록됐다');
    assert.equal(c.weapons[0].weapon.name, '단검'); assert.equal(c.weapons[0].moveset.combo.length, 4, '4연격');
    assert(c.skills.timeSlip && c.timeSlip.scale === 0.5 && c.weave === null);
    assert(!HERO.secret && !HERO.timeSlip && HERO.dash.invincible === 0, '다른 캐릭터는 그대로');
    const sword = WeaponPhysics.fit(MOVESETS.sword.combo[0], HERO.weapons[0].weapon, HERO.body.strength);
    const dagger = WeaponPhysics.fit(c.weapons[0].moveset.combo[0], c.weapons[0].weapon, c.body.strength);
    assert(dagger.windup < sword.windup * 0.6, `단검이 훨씬 빠르다 (${dagger.windup} < ${sword.windup})`);
    assert(dagger.path[1].length < sword.path[1].length, '대신 닿는 거리는 짧다');
  },
  '시간 감속: Shift로 켜고 끄며, 켜면 세상만 0.5배가 되고 죽으면 풀린다'() {
    const p = make(200, 432, Characters.get('chaerin'));
    assert.equal(p.worldScale, 1); assert(!p.timeSlip);
    const events = []; Events.on(n => events.push(n));
    press('ShiftLeft'); run(p, flat, 0.05);
    assert(p.timeSlip && p.worldScale === 0.5 && events.includes('slipOn'), '켜졌다');
    run(p, flat, 0.4); press('ShiftLeft'); run(p, flat, 0.05);
    assert(!p.timeSlip && p.worldScale === 1 && events.includes('slipOff'), '다시 누르면 풀린다');
    run(p, flat, 0.4); press('ShiftLeft'); run(p, flat, 0.05); assert(p.timeSlip);
    p.die(1); assert(p.dead && !p.timeSlip && p.worldScale === 1, '죽으면 풀린다');
    const other = make(); press('ShiftLeft'); run(other, flat, 0.1); assert.equal(other.worldScale, 1, '시간 감속이 없는 캐릭터는 영향이 없다');
  },
  '채린의 대시는 하는 동안 무적이고, 위빙 없이 회피 버튼이 늘 대시다. 다른 캐릭터의 대시는 무적이 아니다'() {
    const sweep = (character, danger) => {
      const p = make(200, 432, character); let safe = 0, dashed = false;
      if (danger) p.danger = 0.1; // 곧 닿는 공격이 있다
      press(KEYS.dodge[0]);
      run(p, flat, 0.3, q => { dashed = dashed || q.dashing; if (q.dashing && q.invincible) safe++; });
      return { dashed, safe };
    };
    const hero = Characters.get('chaerin');
    assert(sweep(hero, false).dashed && sweep(hero, false).safe > 10, '무적 대시');
    const near = sweep(hero, true); assert(near.dashed && near.safe > 10, '공격이 닿는 중에도 위빙이 아니라 대시');
    const plain = sweep(HERO, false); assert(plain.dashed && plain.safe === 0, '기존 캐릭터의 대시는 무적이 아니다');
    const p = make(200, 432, hero); let dashes = 0, was = false;
    for (let i = 0; i < 4; i++) { press(KEYS.dodge[0]); run(p, flat, 0.19, q => { if (q.dashing && !was) dashes++; was = q.dashing; }); }
    assert(dashes >= 3, `연달아 대시한다 (${dashes}번)`);
  },
  '비밀 코드: 틀리면 아무것도 얻지 못하고, 맞으면 저장되어 캐릭터 선택에 나온다'() {
    const data = {}, storage = { getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
    const name = list => list.map(c => c.id);
    SecretCodes.unlocked.clear();
    assert(!name(SecretCodes.visible()).includes('chaerin'), '얻기 전에는 숨어 있다');
    assert.equal(SecretCodes.enter('틀린 코드', storage), null); assert(!name(SecretCodes.visible()).includes('chaerin'));
    assert.equal(SecretCodes.hash(' A  b '), SecretCodes.hash('ab'), '띄어쓰기와 대소문자는 무시한다');
    assert.notEqual(SecretCodes.hash('ab'), SecretCodes.hash('ba'));
    SecretCodes.codes[SecretCodes.hash('시험 코드')] = 'chaerin'; // 진짜 코드는 소스에 없으므로 시험용 코드를 잠깐 등록한다
    const first = SecretCodes.enter('시험코드', storage); assert(first && first.id === 'chaerin' && first.fresh);
    assert(name(SecretCodes.visible()).includes('chaerin'), '얻은 뒤에는 나온다');
    assert.equal(SecretCodes.enter('시험 코드', storage).fresh, false, '두 번째는 새로 얻은 것이 아니다');
    SecretCodes.unlocked.clear(); SecretCodes.load(storage); assert(SecretCodes.has('chaerin'), '저장되어 다음 실행에도 남는다');
    delete SecretCodes.codes[SecretCodes.hash('시험 코드')]; SecretCodes.unlocked.clear(); data['unlocked-characters'] = '깨진 저장'; SecretCodes.load(storage); assert(!SecretCodes.has('chaerin'), '저장이 깨져도 멈추지 않는다');
  },
  '새 지형과 움직이는 발판을 엔진 수정 없이 추가할 수 있다'() {
    SURFACES.pad = { blocks: () => true, onContact: (b, h) => { if (h.axis === 'y' && h.dir > 0) b.vy = -1200; } };
    const map = new TileMap(flat.rows, 48); map.surfaces = { ...map.surfaces, '#': 'pad' };
    const p = make(200, 300); run(p, map, 0.5); assert(p.vy < 0, '점프 패드'); delete SURFACES.pad;
    const lift = { x: 150, y: 300, w: 100, h: 20, surface: 'platform' }, world = new CollisionWorld([flat]);
    world.add({ colliders: () => [lift] });
    const q = make(200, 250); run(q, world, 0.5); assert.equal(q.y + q.h, 300); assert.equal(q.contacts.floor.box, lift);
  },
  '찌르기와 횡베기는 밟고 상대 뒤로 넘어갈 수 있고, 내려치기는 밟을 수 없다'() {
    const frames = {};
    for (const [a, d] of [[ATTACKS.thrust, 150], [ATTACKS.sweep, 130], [ATTACKS.slam, 90]]) {
      frames[a.id] = 0;
      for (let jump = 0; jump < a.windup + 0.2; jump += 2 * DT) {
        let stepped = false;
        const r = fight(d, (p, e, t) => { if (Math.abs(t - jump) < DT / 2) press('Space'); stepped = stepped || !!p.vault; }, { force: a, seconds: jump + 1.6 });
        if (!stepped) continue;
        frames[a.id]++;
        assert(!r.p.dead, `${a.id} 넘어가는 중 사망`); assert(r.p.origin.x > r.e.origin.x, `${a.id} 뒤로 넘어감`);
        assert(r.p.grounded && !r.p.vault && !r.e.pressed); assert.equal(r.p.facing, -1, '상대의 등을 본다');
      }
    }
    if (process.env.SHOW) console.log(frames);
    assert(frames.thrust >= 6 && frames.thrust <= 24, `찌르기 ${frames.thrust}`); assert(frames.sweep >= 6 && frames.sweep <= 24, `횡베기 ${frames.sweep}`); assert.equal(frames.slam, 0);
  },
  '넘어간 뒤 바로 공격할 수 있고, 상대는 휘청인다'() {
    let state = null, hit = null;
    const r = fight(130, (p, e, t) => {
      if (Math.abs(t - ATTACKS.sweep.windup + 0.27) < DT / 2) press('Space');
      if (p.vault) state = 'vaulted'; else if (state === 'vaulted') { press('KeyJ'); if (e.anatomy.hits && !hit) hit = e.state; }
    }, { force: ATTACKS.sweep, seconds: 2.2 });
    assert.equal(state, 'vaulted'); assert.equal(hit, 'stagger'); assert(!r.p.dead);
  },
  '무거울수록 늦게 출발하고 늦게 멈추고 덜 밀린다'() {
    const motion = HERO.move.force, go = mass => { const b = { mass, vx: 0, vy: 0, grounded: true }; for (let i = 0; i < 12; i++) Body.drive(b, 300, motion, DT); return b.vx; };
    assert(go(60) > go(120) * 1.9);
    const a = { mass: 60, vx: 0, vy: 0 }, b = { mass: 120, vx: 0, vy: 0 }; Body.push(a, 6000); Body.push(b, 6000); assert.equal(a.vx, b.vx * 2);
  },
  '멈출 때 미끄러지고, 공중에서는 방향 전환이 훨씬 둔하다'() {
    const p = make(); Input.down.KeyD = true; run(p, flat, 0.5); Input.down.KeyD = false;
    const x = p.x; run(p, flat, DT); assert(p.vx > 250); assert.equal(p.anim.name, 'skid'); run(p, flat, 0.5); assert(p.x - x > 25 && p.x - x < 90, `${p.x - x}px`);
    const turn = air => { const q = make(); Input.down.KeyD = true; run(q, flat, 0.4); if (air) { press('Space'); run(q, flat, DT); } Input.down.KeyD = false; Input.down.KeyA = true; let t = 0; while (q.vx > 0 && t < 1) { run(q, flat, DT); t += DT; } return t; };
    assert(turn(true) > turn(false) * 2);
  },
  '높은 곳에서 떨어질수록 착지 충격이 크다'() {
    const drop = h => { const p = make(200, 432 - h); p.grounded = false; run(p, flat, 1); return p.landLag; };
    const high = new TileMap([...Array(20).fill('.'.repeat(10)), '#'.repeat(10)], 48), p = make(200, 200); p.grounded = false; run(p, high, 1.2);
    assert(drop(60) < drop(250) && drop(250) < p.landLag); assert(p.landLag < 1.1); assert(drop(400) < 0.35, '다치지 않는 높이에서는 금방 일어선다');
  },
  '무거운 무기는 느리지만 힘이 세다'() {
    const base = PLAYER_COMBO[0], hammer = { name: '망치', mass: 12, hardness: 1.2, reach: 1.3 }, heavy = WeaponPhysics.fit(base, hammer, 3);
    assert(heavy.windup > base.windup * 1.9 && heavy.recovery > base.recovery * 1.9); assert.equal(heavy.path[0].length, base.path[0].length * 1.3);
    assert(WeaponPhysics.momentum(heavy, hammer) > WeaponPhysics.momentum(base, WEAPONS.schoolSword) * 2);
    assert.equal(WeaponPhysics.fit(base, WEAPONS.schoolSword, 3), base);
  },
  '닿기 직전의 패링만 성공하고, 상대는 크게 휘청인다'() {
    for (const [a, d] of [[ATTACKS.thrust, 150], [ATTACKS.slam, 90], [ATTACKS.sweep, 120]]) {
      let ok = 0, tries = 0;
      for (let at = a.windup - 0.4; at < a.windup + a.active; at += DT) {
        tries++;
        const r = fight(d, (p, e, t) => { if (Math.abs(t - at) < DT / 2) tapKey('KeyK'); }, { force: a, seconds: a.windup + a.active + 0.2 });
        if (struck(r.p)) continue;
        ok++; assert.equal(r.e.state, 'stagger', a.id); assert(r.e.timer > 1.2);
      }
      assert(ok * DT > 0.11 && ok * DT < 0.17, `${a.id} ${(ok * DT).toFixed(2)}초`); assert(tries > ok * 2);
    }
    assert(fight(120, (p, e, t) => { if (Math.abs(t - 0.6) < DT / 2) { p.facing = 1; tapKey('KeyK'); } }, { force: ATTACKS.sweep, side: 1 }).p.anatomy.hits, '등지면 실패');
  },
  '패링에 실패하면 후딜 동안 아무것도 못 한다'() {
    const p = make(); tapKey('KeyK'); run(p, flat, 0.3); press('KeyL'); press('Space'); run(p, flat, 0.05);
    assert.equal(p.state.name, 'parry'); assert(p.grounded); run(p, flat, 0.4); assert.equal(p.state.name, 'idle');
  },
  '무거운 무기와 맞부딪치면 약한 쪽이 무기를 놓치고, 다시 주울 수 있다'() {
    const { p, e } = newWorld(TWO); e.startAttack(ATTACKS.thrust); e.action.time = ATTACKS.thrust.windup + 0.05; p.x = 1290; p.swapWeapon(); press('KeyJ'); p.update(DT, arena); p.action.time = 0.14;
    resolveBattle(p, [e]); assert(!p.arms.held && p.arms.loose); assert.equal(p.state.name, 'recoil'); assert(e.action.landed && e.anatomy.unhurt, '서로 막혔다');
    Input.clear(); const l = p.arms.loose; for (let i = 0; i < 300; i++) l.update(DT, arena); assert(l.grounded && Math.abs(l.vx) < 40); assert(Math.abs(l.x - p.x) > 60 && Math.abs(l.x - p.x) < 380, `${l.x - p.x}px`); assert(Math.abs(Math.cos(l.angle)) < 0.1, '바닥에 눕는다');
    const q = make(l.x); q.arms = p.arms; press('KeyJ'); run(q, arena, 0.1); assert(q.arms.held && !q.arms.loose);
  },
  '가벼운 무기를 든 적은 패링당하면 무기를 놓치고 주우러 간다'() {
    const dagger = { ...WEAPONS.clockHand, mass: 2 }, type = { ...ENEMY_TYPES.clockKnight, weapon: dagger, strength: 2, grip: 2500 };
    const e = new Enemy(type, { x: 1400, y: 432 }), p = make(1000); e.startAttack(ATTACKS.thrust); e.parried(1, e.swingMomentum, 1);
    assert(!e.arms.held); const copy = e.arms.clone(); assert.notEqual(copy.loose, e.arms.loose);
    for (let i = 0; i < 900 && !e.arms.held; i++) e.update(DT, arena, p); assert(e.arms.held);
  },
  '날아간 무기는 벽에 박히고, 낭떠러지에 떨어지면 손으로 돌아온다'() {
    const map = new TileMap([...Array(9).fill('....#'), '#####'], 48), l = new LooseWeapon(WEAPONS.schoolSword, 60, 200, 600, -100);
    for (let i = 0; i < 120; i++) l.update(DT, map); assert(l.stuck);
    const p = make(); p.arms.drop(5000, 0, 1, 12000); p.arms.loose.y = 2000; assert(p.arms.update(DT, new CollisionWorld([flat], 1000), p)); assert(p.arms.held);
  },
  '회귀하면 놓친 검도 손으로 돌아온다'() {
    const { p, r } = newWorld(); p.arms.drop(p.x, p.y, 1, 12000); r.regress(); assert(p.arms.held && !p.arms.loose);
  },
  '밟기 판정은 공격마다 데이터로 바꿀 수 있다'() {
    const action = a => ({ attack: a, time: a.windup + a.active / 2, phase: 'active', progress: 0.5 }), o = { x: 0, y: 0 };
    assert(AttackStep.surface(action(ATTACKS.thrust), o, 1)); assert.equal(AttackStep.surface(action({ ...ATTACKS.thrust, canStep: false }), o, 1), null);
    const base = AttackStep.surface(action(ATTACKS.thrust), o, 1), high = AttackStep.surface(action({ ...ATTACKS.thrust, stepCollider: { lift: 20 } }), o, 1);
    assert.equal(base.a.y - high.a.y, 20);
  },
  '캐릭터를 데이터만으로 추가할 수 있다 (고유 상태와 스킬 포함)'() {
    const c = Characters.define({ id: 'test', name: '시험용', body: { mass: 40, h: 80 }, move: { speed: 390 }, jump: { speed: 1050 },
      weapons: [{ weapon: WEAPONS.longsword, moveset: { ...MOVESETS.sword, combo: MOVESETS.sword.combo.slice(0, 2) } }],
      dash: { distance: 220, time: 0.2 }, weave: null, specialAbility: { regression: true },
      skills: { rush: { name: '돌진', button: 'skill', charges: 1, cooldown: 3, where: 'ground' } },
      states: { rush: { allow: [], clip: () => ['run', 0.05], update(p) { p.vx = p.facing * 900; }, next: (p, t) => t > 0.2 ? 'run' : null } },
      look: { clips: HUMANOID_CLIPS, draw() {} } });
    try {
      assert.equal(c.posture.max, HERO.posture.max, '안 적은 값은 기본값'); assert.equal(c.jump.gravity.fall, 1.9);
      const p = make(200, 432, c); Input.down.KeyD = true; run(p, flat, 0.5); assert.equal(p.vx, 390); assert.equal(p.h, 80);
      const w = make(200, 432, c); w.danger = 0.05; press('KeyL'); run(w, flat, DT); assert.equal(w.state.name, 'dash', '위빙하지 않는 캐릭터는 대시만');
      const q = make(200, 432, c); press('KeyL'); run(q, flat, 0.2); assert(Math.abs(q.x - 185 - 220) < 12, `${q.x - 185}px`);
      const s = make(200, 432, c); press('ShiftLeft'); run(s, flat, 0.1); assert.equal(s.state.name, 'rush'); assert.equal(s.vx, 900);
      run(s, flat, 0.6); press('ShiftLeft'); run(s, flat, 0.05); assert.notEqual(s.state.name, 'rush', '재사용 대기'); assert(s.has('regression') && !s.has('learning'));
      const used = new Set(), a = make(200, 432, c); run(a, flat, 1.5, x => { press('KeyJ'); if (x.action) used.add(x.action.attack.id); }); assert.equal([...used].join(), 'slash1,slash2');
    } finally { delete Characters.all.test; }
    assert(!PLAYER_STATES.rush, '다른 캐릭터에는 영향이 없다');
  },
  '빠뜨린 캐릭터 데이터는 시작할 때 이유를 알려준다'() {
    const ok = { id: 'x', name: 'x', weapons: HERO.weapons, look: HERO.look };
    for (const [bad, why] of [[{ weapons: [] }, /weapons/], [{ look: { clips: { idle: {} }, draw() {} } }, /동작 'run'/], [{ id: 'regressor' }, /같은 id/],
      [{ dash: { curve: '없음' } }, /대시 방식/], [{ weapons: [{ weapon: WEAPONS.longsword, moveset: { ...MOVESETS.sword, combo: [{ ...MOVESETS.sword.combo[0], stun: '셈' }] } }] }, /경직/], [{ skills: { a: { keys: [] } } }, /스킬 'a'/]])
      assert.throws(() => Characters.define({ ...ok, ...bad }), e => why.test(e.message), String(why));
    assert.equal(Characters.get('없는이름'), null); assert.equal(Characters.get('constructor'), null);
  },
  '엔진에 특정 캐릭터의 이름이나 데이터가 들어 있지 않다'() {
    const src = ['anatomy.js', 'damage.js', 'character.js', 'player-engine.js', 'player-states.js'].map(f => fs.readFileSync(path.join(root, 'engine', f), 'utf8')).join();
    assert(!/regressor|juggernaut|WEAPONS\.|MOVESETS\.|HUMANOID|\bKEYS\b/.test(src));
  },
  '신체 강화형은 느리고 무겁지만 강하다'() {
    const go = c => { const p = make(200, 432, c); Input.down.KeyD = true; run(p, flat, 0.12); const early = p.vx / c.move.speed; run(p, flat, 0.6); return [early, p.vx]; };
    const [a, b] = [go(HERO), go(HEAVY)]; assert(a[0] > b[0]); assert(a[1] > b[1]);
    const once = c => fight(80, (p, e, t) => { e.cooldown = 9; if (t < DT / 2) press('KeyJ'); }, { character: c, seconds: 1 });
    assert(lost(once(HEAVY).e) > lost(once(HERO).e) * 1.5);
    const p = make(200, 432, HERO), q = make(200, 432, HEAVY); Body.push(p, 12000); Body.push(q, 12000); assert(p.vx > q.vx * 2);
  },
  '무기를 바꾸면 길이와 힘이 달라지고, 하나뿐이면 바뀌지 않는다'() {
    assert.equal(HERO.weapons.length, 1, '회귀자는 하얀 한손검 하나만 쓴다'); const p = make(200, 432, TWO); assert(p.swapWeapon()); assert.equal(p.arms.held, WEAPONS.schoolSword);
    const slash = (swap, d) => fight(d, (q, e, t) => { e.cooldown = 9; if (!swap && t < DT / 2) q.swapWeapon(); if (Math.abs(t - 0.1) < DT / 2) press('KeyJ'); }, { seconds: 0.6, character: TWO }).e.anatomy.hits;
    const far = [...Array(60).keys()].map(i => 100 + i).find(d => !slash(false, d)); assert(slash(true, far), '하얀 한손검이 더 멀리 닿는다');
    const r = newWorld(); r.p.arms.drop(0, 0, 1, 5000); assert(!r.p.swapWeapon() && !r.p.arms.held, '놓친 동안에는 못 바꾼다');
    const q = make(200, 432, HEAVY); assert(!q.swapWeapon()); assert.equal(q.arms.held, WEAPONS.greatsword);
    p.reset(); assert.equal(p.arms.held, WEAPONS.longsword);
  },
  '대시 방식이 달라도 정한 거리를 간다'() {
    for (const c of [HERO, HEAVY]) { const p = make(200, 432, c), x = p.x; press('KeyL'); run(p, flat, c.dash.time + DT); assert(Math.abs(p.x - x - c.dash.distance) < 12, `${c.id} ${p.x - x}`); }
  },
  '슈퍼아머는 무기 충돌을 버티고, 맞아도 공격을 끊지 않지만, 부위는 똑같이 망가진다'() {
    const meet = c => {
      const p = make(1290, 432, c), e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }); p.facing = 1; e.startAttack(ATTACKS.thrust); e.action.time = ATTACKS.thrust.windup + 0.05;
      press('KeyJ'); p.update(DT, arena); p.action.time = p.action.attack.windup + p.action.attack.active * 0.8; resolveBattle(p, [e]); return { p, e };
    };
    const a = meet(HERO), b = meet(HEAVY);
    assert(a.p.state.is('recoil')); assert(b.p.state.is('attack') && b.p.arms.held && !b.p.dead); assert(b.e.anatomy.hits || !b.p.action.landed, '공격이 막히지 않는다');
const swing = when => fight(120, (p, e, t) => { if (Math.abs(t - when) < DT / 2) press('KeyJ'); }, { force: ATTACKS.thrust, character: HEAVY, seconds: ATTACKS.thrust.windup + 0.11 }).p;
    const armored = swing(ATTACKS.thrust.windup - 0.15), idle = swing(9);
    assert(armored.state.is('attack') && lost(armored) > 0); assert(idle.state.is('hurt') && lost(idle) >= lost(armored));
  },
  '회귀 능력이 없으면 세이브, 기억, 학습이 없고 처음부터 다시 시작한다'() {
    const p = make(1200, 432, HEAVY), e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), r = new Regression(p, [e]);
    assert(r.blocked); p.x = 1300; e.takeHit(tap()); p.die(1); e.startAttack(ATTACKS.slam); e.action.time = 1;
    r.regress(); assert.equal(p.x, 1200 - p.w / 2); assert(e.anatomy.unhurt); assert(!p.dead); assert.equal(r.count, 0);
    const l = new AttackLearning(null, 'L', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES, () => p.has('learning'));
    assert.equal(s.experience(ENEMY_TYPES.clockKnight, ATTACKS.slam), ''); assert.equal(l.level('clockKnight_slam'), 0);
  },
  '회귀하면 바꾼 무기와 회피 상태도 세이브 시점으로 돌아간다'() {
    const { p, r } = newWorld(TWO); p.swapWeapon(); p.update(DT, arena); r.save(); const saved = JSON.stringify(p);
    Input.clear(); p.swapWeapon(); p.danger = 0.1; press('KeyL'); p.update(DT, arena); p.evade(); p.posture.hit(30); r.regress(); assert.equal(JSON.stringify(p), saved); assert.equal(p.arms.held, WEAPONS.schoolSword); assert(!p.invincible);
  },
  '맞고 버틴 직후에도 무적이 아니다'() {
    const p = make(200, 432, HEAVY); p.takeHit(tap()); assert(p.state.is('hurt')); p.takeHit(tap()); assert.equal(p.anatomy.hits, 2);
    press('KeyJ'); run(p, flat, 0.1); assert(p.state.is('hurt')); Input.clear(); run(p, flat, 0.5); assert(p.state.is('idle'));
  },
  '매 프레임 이전 화면을 지우고, 사라진 배경은 다시 그린다'() {
    const calls = [], ctx = { fillRect: (...a) => calls.push(a.join()), drawImage: () => calls.push('image') }; let restored = null, painted = 0;
    world.document = { createElement: () => ({ getContext: () => ({}), addEventListener: (n, f) => { if (n === 'contextrestored') restored = f; } }) };
    try { Scenery.layer(10, 10, () => painted++); restored(); assert.equal(painted, 2); } finally { delete world.document; }
    Object.assign(Scenery, { w: 1280, h: 720, sky: {}, far: { width: 1600 }, near: { width: 1600 } });
    Scenery.drawBackground(ctx, 0, 0, { height: 720 }); assert.deepEqual(calls, ['0,0,1280,720'], '배경 그림이 아직 없으면 단색만. 매끈한 그림은 쓰지 않는다');
  },
  '거리의 소품은 땅 위에만 놓이고, 불빛은 모두 사람 키보다 높다'() {
    const map = buildLevel(); Street.init(map); Lights.init(Street.props);
    assert(Street.props.length > 60); assert(Object.values(STREET).flat().every(([kind]) => Props[kind]), '그릴 수 없는 소품이 표에 있다');
    for (const p of Street.props) { const c = Math.floor(p.x / TILE); if (HUNG.includes(p.kind)) assert(Street.sheltered(c), p.kind); else assert(map.isSolid(c, p.y / TILE) && !map.isSolid(c, p.y / TILE - 1), `${p.kind} ${p.x}`); }
    for (const l of Lights.list) if (l.kind !== 'tube') assert(l.ground - l.y > make().h + 30, `${l.kind}: 공격 예고와 겹치는 높이`);
  },
  '비는 지붕에서 멈추고, 웅덩이는 비를 맞는 큰길에만 고인다'() {
    const map = buildLevel(); Street.init(map); const tunnel = Street.ground.findIndex((g, c) => Street.sheltered(c)), x = (tunnel + 1.5) * TILE;
    assert(tunnel > 0); assert(Weather.roofAt(x) < Street.ground[tunnel + 1], '통로 안에는 비가 오지 않는다');
    assert(Street.puddles.length > 10);
    for (const p of Street.puddles) for (const at of [p.x, p.x + p.w]) { const c = Math.floor(at / TILE); assert.equal(Street.ground[c], Street.road); assert(!Street.sheltered(c)); }
  },
  '젖은 땅을 걸으면 물이 튀고, 웅덩이에서는 물결이 생기고, 통로 안에서는 튀지 않는다'() {
    const map = buildLevel(); Street.init(map); Weather.clear();
    const walk = from => { Weather.clear(); const b = { origin: { x: from, y: Street.road }, grounded: true }; for (let i = 0; i < 12; i++) { Weather.tread(b); b.origin = { x: b.origin.x + 5, y: Street.road }; } return { bits: Weather.bits.length, rings: Weather.rings.length }; };
    const pool = Street.puddles[0], wet = walk(pool.x + 8); assert(wet.bits > 0 && wet.rings > 0);
    const inside = Street.ground.findIndex((g, c) => Street.sheltered(c) && g === Street.road) + 1; assert.equal(walk(inside * TILE).bits, 0);
    assert(wet.bits <= 20, '작게 튄다');
  },
  '비와 물방울의 수는 정해진 만큼을 넘지 않는다 (성능)'() {
    const map = buildLevel(); Street.init(map); Weather.clear(); Weather.drops = []; Object.assign(Weather, { w: 1280, h: 720 });
    const crowd = Array.from({ length: 12 }, (_, i) => ({ origin: { x: 300 + i * 40, y: Street.road }, grounded: true }));
    try { for (let i = 0; i < 1200; i++) { crowd.forEach(b => { b.origin = { x: b.origin.x + 6, y: Street.road }; }); Weather.update(DT, 0, 240, crowd); assert(Weather.bits.length < 170 && Weather.rings.length <= 40); } }
    finally { Weather.w = 0; Weather.clear(); }
    assert.equal(Weather.drops.length, RAIN.near);
  },
  '빛은 몸의 가장자리에만 닿고, 빛이 오는 쪽을 물들인다'() {
    const S = new PixelSprite(40, 40, 20, 30), ink = S.color('#101010'); for (let y = 10; y < 20; y++) for (let x = 10; x < 20; x++) S.put(x, y, ink);
    S.light({ moon: { color: [200, 220, 240], rim: 0.8 }, near: { dx: 50, amount: 0.9, color: [255, 190, 110] } }, 1); // 빛은 왼쪽에 있다
    const at = (x, y) => S.data[y * 40 + x], red = c => c & 255, blue = c => c >> 16 & 255;
    assert.equal(at(14, 14), ink, '안쪽은 그대로'); assert(red(at(10, 14)) > blue(at(10, 14)) + 40, '왼쪽은 노란 등불'); assert(blue(at(19, 14)) > red(at(19, 14)), '오른쪽은 푸른 달빛');
  },
  '배경의 층은 캐릭터와 같은 크기의 점으로, 화면에 보이는 만큼만 이어 그린다'() {
    assert.equal(Scenery.artConfig.scale, vm.runInContext('PIXEL', world), '배경과 캐릭터의 점 크기가 같다');
    const calls = [], ctx = { fillRect() {}, save() {}, restore() {}, drawImage: (img, ...a) => calls.push([img.id, ...a].join()) };
    const img = (id, width, height) => ({ id, width, height }), map = { height: 960 }, l = { name: 'mid', image: img('mid', 1600, 360), parallax: 0.3, vertical: 0.3, top: 100 };
    Object.assign(Scenery, { w: 1280, h: 720, art: { back: [l], front: { name: 'front', image: img('fg', 1600, 360), parallax: 1.25, vertical: 1 } } });
    try {
      Scenery.drawBackground(ctx, 1001, 240, map); assert.deepEqual(calls, ['mid,150,100,640,260,0,200,1280,520']); // 가로 300칸 = 150점, 빈 윗줄 100줄은 건너뛴다
      calls.length = 0; Scenery.drawBackground(ctx, 1001, 0, map); assert.equal(calls[0], 'mid,150,100,640,224,0,272,1280,448', '카메라가 올라가면 내려가고, 화면 밖은 그리지 않는다');
      calls.length = 0; Scenery.drawBackground(ctx, 9000, 240, map); assert.deepEqual(calls, ['mid,1350,100,250,260,0,200,500,520', 'mid,0,100,390,260,500,200,780,520'], '그림의 끝과 처음이 빈틈없이 이어진다');
      calls.length = 0; Scenery.hidden.add('mid'); Scenery.drawBackground(ctx, 0, 240, map); assert.equal(calls.length, 0, '층 하나만 끌 수 있다');
      Scenery.drawForeground(ctx, 0, 240, map); assert.equal(calls[0], 'fg,0,0,640,360,0,0,1280,720');
      Scenery.art = null; calls.length = 0; Scenery.drawForeground(ctx, 0, 0, map); assert.equal(calls.length, 0); // 그림이 없으면 아무것도 안 그린다
    } finally { Scenery.hidden.clear(); Scenery.art = null; }
  },
  '배경의 층은 이름이 겹치지 않고, 가까울수록 카메라를 더 많이 따라간다'() {
    const all = [...Scenery.artConfig.back, Scenery.artConfig.front], names = all.map(l => l.name), files = all.filter(l => l.file);
    assert.equal(new Set(names).size, names.length); for (const l of files) assert(fs.existsSync(path.join(root, Scenery.artConfig.dir, l.file)), l.file);
    files.reduce((a, b) => { assert(b.parallax >= a.parallax, b.name); return b; }); assert.equal(files.find(l => l.name === 'moon').parallax, 0, '달이 움직이면 빛의 방향이 틀어진다');
    assert(vm.runInContext('MOON', world).side === 1 && Scenery.artConfig.back.find(l => l.name === 'moon').at[0] + 300 > 640, '달은 오른쪽에 있고 달빛도 오른쪽에서 온다');
  },
  '위빙은 제자리에서 모든 공격을 흘리고, 성공하면 0.15초 무적이 된다'() {
    for (const c of [HERO, HEAVY]) for (const a of KNIGHT) {
      const { p, e, events, moved } = graze(c, a);
      assert(p.state.is('weaving') && !p.dead && p.anatomy.unhurt, `${c.id} ${a.id}`); assert(moved < 20, `${moved}px`); assert(e.action.landed);
      assert.equal(events.filter(n => n === 'evade').length, 1); assert(p.invincible); assert.equal(p.facing, 1);
    }
    const { p, e } = graze(); e.startAttack(ATTACKS.slam); while (!e.action.hits(e.origin, e.facing, p) && !e.action.done) e.action.time += DT; assert(e.action.hits(e.origin, e.facing, p), '실제로 닿는 순간'); let safe = 0;
    while (p.invincible) { resolveBattle(p, [e]); assert(!p.dead); p.update(DT, arena); safe += DT; } assert(Math.abs(safe - 0.15) < 0.02, `${safe}초`);
    e.action.landed = false; resolveBattle(p, [e]); assert(p.dead, '무적이 끝나면 맞는다');
  },
  '위빙을 너무 일찍 하거나 헛하면 무적이 없고 이어지지 않는다'() {
    const p = make(); press('KeyL'); let wove = false, safe = false; run(p, flat, 0.6, q => { wove = wove || q.state.is('weaving'); safe = safe || q.invincible; }); assert(!wove && !safe);
    const early = when => fight(120, (q, e, t) => { if (Math.abs(t - when) < DT / 2) press('KeyL'); }, { force: ATTACKS.thrust, seconds: 1 }).p, near = ATTACKS.thrust.windup - 0.05;
    assert(early(near - 0.3).dead, '이른 위빙'); assert(!early(near).dead, '맞는 위빙');
    assert(fight(120, (q, e, t) => { if (Math.abs(t - near) < DT / 2) press('KeyL'); }, { force: { ...ATTACKS.thrust, canWeave: false }, seconds: 1 }).p.dead, 'canWeave: false');
    let ok = 0; for (let k = 30; k < 90; k++) if (!fight(120, (q, e, t) => { if (t >= k * DT) press('KeyL'); }, { force: ATTACKS.thrust, seconds: 1 }).p.dead) ok++; assert(ok <= 40, `연타 ${ok}/60`);
    const air = make(); press('Space'); run(air, flat, 0.1); press('KeyL'); run(air, flat, DT); assert(!air.state.is('dodge'));
  },
  '위빙은 성공한 뒤 횟수 제한 없이 이어지고, 늦으면 끊기고, 맞으면 끝난다'() {
    const { p, e } = graze(), x = p.x;
    for (let n = 1; n <= 40; n++) {
      press('KeyL'); p.update(DT, arena); Input.endStep(); assert(p.state.is('dodge') && p.weaving, `${n}번째`); assert.equal(p.dodge.chain, n);
      while (p.state.is('dodge')) p.update(DT, arena); assert(p.state.is('weaving')); Input.clear();
    }
    assert(Math.abs(p.x - x) < 30, '제자리'); assert(!p.invincible, '흘리지 않은 위빙에는 무적이 없다');
    const q = graze().p; run(q, arena, 0.17); press('KeyL'); run(q, arena, DT); assert(!q.weaving, '늦은 입력');
    e.startAttack(ATTACKS.sweep); e.action.time = ATTACKS.sweep.windup + 0.2; p.state.change(p, 'weaving'); resolveBattle(p, [e]); assert(struck(p) && !p.weaving);
    const g = graze().p; press('KeyJ'); g.update(DT, arena); assert.equal(g.state.name, 'attack', '반격');
  },
  '회귀자의 위빙은 세 자세가 차례로 이어지고, 반걸음만 움직이고, 검은 한 손에만 쥔다'() {
    const names = [], { p } = graze(), x = p.x; names.push(p.dodge.clip);
    for (let n = 1; n < 7; n++) { Input.down.KeyD = true; press('KeyL'); p.update(DT, arena); Input.endStep(); names.push(p.dodge.clip); const from = p.x; while (p.state.is('dodge')) p.update(DT, arena); assert(Math.abs(p.x - from) < 16, `한 번에 ${p.x - from}px`); Input.clear(); }
    assert.equal(names.join(), 'weave1,weave2,weave3,weave1,weave2,weave3,weave1');
    const again = graze().p, first = again.dodge.beat; run(again, arena, 0.6); again.danger = 0.05; press('KeyL'); again.update(DT, arena); assert.equal(again.dodge.beat, first + 1, '잠깐 쉬어도 다음 자세'); Input.clear();
    run(again, arena, 2); again.danger = 0.05; press('KeyL'); again.update(DT, arena); assert.equal(again.dodge.beat, 0, '오래 쉬면 처음부터'); Input.clear();
    for (const n of names.slice(0, 3)) { const { frames, trail, tones } = HERO_MOTIONS[n]; assert.equal(new Set(tones).size, 3, '잔상 색은 모두 다르다'); assert(frames.every(f => !f.hand && f.sword >= 0 && f.sword < 30 && f.near[0] < 0 && f.hip[1] <= -33), n); assert(trail && [0, 1, 2].every(k => HeroTrail.dots(n, k, {}).length > 100), `${n} 잔상`); }
  },
  '대시는 이어서 쓰면 쉬어야 하고, 위빙과 따로 움직인다'() {
    const p = make(300), starts = []; let was = false;
    run(p, arena, 4, (q, i) => { press('KeyL'); if (q.dashing && !was) starts.push(i * DT); was = q.dashing; });
    const gaps = starts.slice(1).map((t, i) => t - starts[i]); assert(Math.max(...gaps) > 0.8 && Math.min(...gaps) >= 0.34, gaps.map(g => g.toFixed(2)).join()); assert(starts.length <= 8);
    const q = make(); press('KeyL'); run(q, flat, 0.05); assert(q.dashing && !q.evading && !q.invincible); const w = make(); w.danger = 0.1; press('KeyL'); run(w, flat, 0.05); assert(w.evading && !w.dashing); assert(Math.abs(w.vx) < 150);
  },
  '공격은 데이터로 정한 구간에서만 패링, 위빙, 점프, 대시로 캔슬된다'() {
    const [light] = MOVESETS.sword.combo, base = { ...light, windup: 0.3, active: 0.2, recovery: 0.4, cancel: { parry: [[0, 0.5]], weave: [[2.5, 3]], jump: [[1, 2]] } };
    for (const [key, state, inside, outside] of [['KeyK', 'parry', 0.2, 0.8], ['KeyL', 'dodge', 2.7, 2.1], ['Space', 'jump', 1.4, 0.5], ['KeyL', 'dash', null, 1.5]]) {
      const go = mark => { const p = swinging(base, mark); if (state === 'dodge') p.danger = 0.05; press(key); p.update(DT, flat); return p; };
      if (inside !== null) { const p = go(inside); assert.equal(p.state.name, state); assert(!p.action, '공격이 끊긴다'); }
      assert.equal(go(outside).state.name, 'attack', `${key} ${outside}`);
    }
    for (const m of Object.values(MOVESETS)) for (const a of m.combo) for (const k of ['damage', 'stun', 'posture', 'hitStop', 'superArmor', 'hardness', 'cancel']) assert(a[k] !== undefined, `${a.id}.${k}`);
    for (const a of KNIGHT) for (const k of ['damage', 'stun', 'posture', 'hitStop', 'superArmor', 'hardness']) assert(a[k] !== undefined, `${a.id}.${k}`);
  },
  '강한 공격일수록 경직과 히트스톱이 길다'() {
    assert(HIT_STUN.light < HIT_STUN.medium && HIT_STUN.medium < HIT_STUN.heavy);
    const enemyStun = stun => { const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 0, y: 0 }); e.takeHit(tap({ stun })); return e.timer; };
    assert(enemyStun('light') < enemyStun('heavy'));
    const mine = stun => { const p = make(200, 432, HEAVY); p.takeHit(tap({ stun })); let t = 0; while (p.state.is('hurt')) { p.update(DT, flat); t += DT; } return t; };
    assert(mine('light') < mine('medium') && mine('medium') < mine('heavy'));
    for (const a of [...MOVESETS.sword.combo, ...MOVESETS.greatsword.combo, ...KNIGHT]) assert(a.hitStop >= 0.03 && a.hitStop <= 0.12, a.id);
    assert(MOVESETS.sword.combo[0].hitStop < MOVESETS.greatsword.combo[2].hitStop);
    const h = new HitStop(); h.start(0.05); h.start(0.03); h.start(undefined); assert.equal(h.left, 0.05); h.tick(0.06); assert(!h.active);
  },
  '슈퍼아머는 공격마다 데이터로 정한다'() {
    const [slash] = MOVESETS.greatsword.combo, hit = (a, mark) => { const p = swinging(a, mark, HEAVY); p.takeHit(tap()); return p; };
    const a = hit(slash, 0.5); assert(a.state.is('attack') && lost(a) > 0); assert(hit({ ...slash, superArmor: false }, 0.5).state.is('hurt')); assert(hit(slash, 2.5).state.is('hurt'), '빈틈에는 없다');
    const e = new Enemy(ENEMY_TYPES.archer, { x: 0, y: 0 }); e.startAttack({ ...ATTACKS.slam, superArmor: false }); e.takeHit(tap()); assert.equal(e.state, 'stagger');
  },
  '자세는 강공격, 패링, 연속 공격으로 깎이고, 0이 되면 크게 무너진 뒤 돌아온다'() {
    const g = new Posture({ max: 100, delay: 1, recover: 50, breakTime: 2 });
    g.hit(10); assert.equal(g.left, 90); g.hit(10); assert(g.left < 80, '연속 공격은 더 아프다'); for (let i = 0; i < 90; i++) g.update(DT); assert(g.left < 80); for (let i = 0; i < 200; i++) g.update(DT); assert.equal(g.left, 100);
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), p = make(1000); e.startAttack(ATTACKS.slam); e.loosen(80); assert.equal(e.state, 'attack'); e.loosen(80);
    assert(e.broken && e.timer > 2 && !e.action, '슈퍼아머도 무너진다'); const copy = e.posture.clone(); let t = 0; while (e.state === 'stagger') { e.update(DT, arena, p); t += DT; } assert(t > 2.4 && !e.broken); assert.equal(e.posture.ratio, 1); assert.equal(copy.left, 0);
    const parry = fight(120, (q, n, time) => { if (Math.abs(time - ATTACKS.thrust.windup + 0.05) < DT / 2) tapKey('KeyK'); }, { force: ATTACKS.thrust, seconds: 0.95 }); assert(parry.e.posture.ratio < 1 && !parry.p.dead);
    const q = make(200, 432, HEAVY); q.loosen(9999); assert(q.broken); press('KeyJ'); run(q, flat, 0.3); assert(q.broken); Input.clear(); run(q, flat, 1); assert(!q.broken); assert.equal(q.posture.ratio, 1);
  },
  '메뉴는 데이터만으로 항목을 늘리고 숨기고 잠글 수 있다'() {
    const log = [], m = new Menu({ a: { items: [{ id: '1', run: () => log.push('1') }, { id: 'hidden', show: c => c.saved }, { id: 'dlc', locked: () => '준비 중', run: () => log.push('dlc') }, { id: 'b', go: 'b' }] }, b: { items: () => [{ id: 'x', go: 'back' }] } }, { saved: false }, w => log.push(w));
    assert(!m.isOpen); m.open('a'); assert.equal(m.items.length, 3); m.choose(); m.move(1); m.choose(); assert(!log.includes('dlc') && log.includes('locked'));
    m.move(1); m.choose(); assert.equal(m.place.name, 'b'); m.choose(); assert.equal(m.place.name, 'a'); assert.equal(m.current.id, 'b', '있던 자리로'); m.back(); assert(m.isOpen, '첫 화면에 남는다');
    m.move(1); assert.equal(m.current.id, '1', '끝에서 처음으로'); m.ctx.saved = true; assert.equal(m.items.length, 4); m.close(); assert(!m.isOpen);
  },
  '음량은 따로 조절해 저장하고, 예전의 꺼짐 설정을 이어받는다'() {
    const store = fakeStorage(), changed = [], v = new Volume(store, n => changed.push(n));
    assert.equal([v.get('master'), v.get('bgm'), v.get('sfx'), v.gain('sfx')].join(), '100,100,100,1');
    assert(v.set('bgm', 33.6)); assert.equal(v.get('bgm'), 34); assert(!v.set('bgm', 34) && !v.set('bgm', NaN)); assert(v.set('sfx', -20)); assert.equal(v.get('sfx'), 0); assert(!v.set('master', 150));
    assert.equal(changed.join(), 'bgm,sfx'); assert.equal(v.get('master'), 100);
    v.set('master', 50); v.set('sfx', 50); assert.equal(v.gain('sfx'), 0.0625);
    const again = new Volume(store); assert.equal([again.get('master'), again.get('bgm'), again.get('sfx')].join(), '50,34,50');
    again.set('master', 0); assert.equal(again.gain('bgm'), 0); assert.equal(again.gain('sfx'), 0);
    const old = fakeStorage(); old.data['regressor.muted'] = '1'; assert.equal(new Volume(old).get('sfx'), 0); assert.equal(new Volume(old).get('bgm'), 100);
    old.data['regressor.muted'] = '0'; old.data['regressor.music-muted'] = '1'; assert.equal(new Volume(old).get('bgm'), 0); assert.equal(new Volume(old).get('sfx'), 100);
    for (const bad of ['{', 'null', '{"master":"큼","bgm":null}']) { const s = fakeStorage(); s.data['regressor.volume'] = bad; assert.equal(new Volume(s).gain('bgm'), 1, bad); }
    for (const blocked of [null, { getItem() { throw Error('막힘'); }, setItem() { throw Error('막힘'); } }]) { const b = new Volume(blocked); assert(b.set('bgm', 10)); assert.equal(b.get('bgm'), 10); }
  },
  '설정의 슬라이더는 좌우로 5%씩, 누르고 있으면 계속 바뀌고, 바꾸는 항목은 좌우로도 바뀐다'() {
    const log = [], volume = new Volume(fakeStorage()); let slow = 0;
    const m = new Menu({ settings: SETTINGS_SCREEN }, { volume, settings: { slow: { label: '슬로우모션', text: () => '켜짐', toggle: () => slow++ } }, leave: () => log.push('leave') }, w => log.push(w));
    const step = (seconds = DT) => { for (let i = 0; i < Math.round(seconds / DT); i++) { TitleView.control(m, DT); Input.endStep(); } };
    Input.clear(); m.open('settings'); assert.equal(m.items.map(i => i.id).join(), 'master,bgm,sfx,slow,back');
    log.length = 0; m.choose(); assert.equal(log.length, 0, '슬라이더는 고르는 것이 없다');
    press('ArrowLeft'); step(); assert.equal(volume.get('master'), 95); step(0.3); assert.equal(volume.get('master'), 95);
    step(0.06); assert.equal(volume.get('master'), 90); step(0.2); assert.equal(volume.get('master'), 70); assert(log.every(w => w === 'slide'));
    Input.down.ArrowLeft = false; step(0.5); assert.equal(volume.get('master'), 70);
    Input.down.ArrowRight = true; step(0.6); assert.equal(volume.get('master'), 70, '누른 적 없는 키로는 시작하지 않는다');
    press('ArrowRight'); step(); press('ArrowDown'); step(0.6); assert.equal(m.current.id, 'bgm'); assert.equal(volume.get('bgm'), 100, '줄을 옮기면 멈춘다');
    m.slideTo(41.4); assert.equal(volume.get('bgm'), 41); log.length = 0; m.slideTo(41); assert.equal(log.length, 0);
    Input.clear(); m.focus(3); press('ArrowRight'); step(); press('ArrowLeft'); step(); assert.equal(slow, 2);
    m.focus(4); press('ArrowLeft'); step(); assert.equal(m.current.id, 'back', '설정에서는 좌우로 줄을 옮기지 않는다');
    press('Enter'); step(); assert.equal(log.at(-1), 'leave'); Input.clear();
    const t = new Menu(TITLE_SCREENS, { character: HERO, volume, openCode() {} }); t.open('title'); press('ArrowRight'); TitleView.control(t, DT); assert.equal(t.place.index, 1, '다른 화면에서는 좌우로도 옮긴다');
    Input.clear(); t.go('settings'); assert.equal(t.items.map(i => i.id).join(), 'master,bgm,sfx,code,back'); t.focus(4); t.choose(); assert.equal(t.place.name, 'title');
  },
  '타이틀에서 캐릭터를 고르면 그 데이터로 시작하고, 새 캐릭터는 저절로 나온다'() {
    const started = [], m = new Menu(TITLE_SCREENS, { character: HERO, start: c => started.push(c), exit() {} }); m.open('title');
    assert.equal(m.items.map(i => i.label).join(), 'Game Start,Character Select,Settings,Exit'); m.choose(); assert.equal(started[0], HERO);
    m.move(1); m.choose(); assert.equal(m.items.map(i => i.id).join(), 'regressor,juggernaut,back'); assert(m.items[0].hint && m.items[1].hint); m.move(1); m.choose(); assert.equal(started[1], HEAVY);
    Characters.define({ id: 'extra', name: '새 캐릭터', weapons: HERO.weapons, look: HERO.look, locked: () => '보스를 쓰러뜨리면 열립니다' });
    try { assert.equal(m.items.length, 4); m.move(1); m.choose(); assert.equal(started.length, 2, '잠긴 캐릭터'); } finally { delete Characters.all.extra; }
    const p = make(); p.become(HEAVY); assert.equal(p.arms.held, WEAPONS.greatsword); assert.equal(p.w, HEAVY.body.w); assert(p.anatomy.unhurt); assert.equal(p.anatomy.physique, HEAVY.physique);
  },
  '모든 몸은 여섯 부위를 갖고, 맞은 높이에 있는 부위가 다친다'() {
    for (const who of [make(), make(200, 432, HEAVY), new Enemy(ENEMY_TYPES.clockKnight, { x: 0, y: 0 })]) {
      assert.equal(Object.keys(who.anatomy.parts).join(), 'head,torso,leftArm,rightArm,leftLeg,rightLeg');
      for (const p of Object.values(who.anatomy.parts)) assert(p.max > 0 && p.left === p.max && p.bone === 1 && p.bleeding === 0);
    }
    const partHit = a => Object.entries(fight(110, still, { force: a, character: HEAVY, seconds: a.windup + a.active + 0.1 }).p.anatomy.parts).find(([, p]) => p.left < p.max)[0];
    assert.equal(partHit(ATTACKS.slam), 'head'); assert(/torso|Arm/.test(partHit(ATTACKS.thrust))); assert(/Leg/.test(partHit(ATTACKS.sweep)));
    const a = new Anatomy(HEAVY.physique), seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(a.partAt(0.4)); a.hits++; } assert.equal(seen.size, 3, '몸통과 두 팔');
  },
  '피해는 무기의 물리 특성과 몸의 저항이 함께 정한다'() {
    const w = { ...WEAPONS.longsword }, attack = { force: { cut: 1, pierce: 1, blunt: 1 } }, body = Anatomy.physique(), base = Damage.wound({ weapon: w, attack, speed: 1000 }, body);
    const more = (key, change) => { const n = Damage.wound({ weapon: { ...w, ...change.weapon }, attack: { ...attack, ...change.attack }, speed: change.speed ?? 1000, power: change.power }, { ...body, ...change.body }, change.on)[key]; return n / base[key]; };
    for (const [key, change] of [['total', { weapon: { power: 20 } }], ['blunt', { weapon: { mass: 12 } }], ['blunt', { weapon: { impact: 2 } }], ['cut', { weapon: { sharpness: 1.5 } }], ['cut', { weapon: { cutting: 2 } }], ['pierce', { weapon: { penetration: 2 } }],
      ['bleed', { weapon: { bleeding: 2 } }], ['bleed', { weapon: { sharpness: 1.5 } }], ['bleed', { weapon: { cutting: 2 } }], ['total', { speed: 1500 }], ['total', { attack: { damage: 2 } }], ['total', { on: { guard: GUARDS.exposed } }]]) assert(more(key, change) > 1.05, key + JSON.stringify(change));
    for (const [key, change] of [['cut', { body: { cutResistance: 2 } }], ['blunt', { body: { impactResistance: 2 } }], ['stress', { body: { boneStrength: 2 } }], ['bleed', { body: { bleedingResistance: 2 } }], ['blunt', { on: { guard: GUARDS.superArmor } }], ['cut', { on: { armor: { cut: 2 } } }], ['total', { power: 0.5 }]]) assert(more(key, change) < 0.95, key + JSON.stringify(change));
    assert.equal(more('cut', { on: { guard: HERO.guard } }), 0); assert.equal(more('bleed', { on: { guard: HERO.guard } }), 0);
    for (const x of Object.values(WEAPONS)) for (const k of ['power', 'mass', 'impact', 'sharpness', 'penetration', 'bleeding', 'cutting']) assert(x[k] > 0, `${x.name}.${k}`);
  },
  '둔기는 부러뜨리고 밀어내고, 검은 베어 피를 내고, 창은 꿰뚫는다'() {
    const like = { hardness: 1, length: 60, look: {} }, mace = { ...like, power: 12, mass: 9, impact: 2, sharpness: 0.1, penetration: 0.2, bleeding: 0.3, cutting: 0.1 }, spear = { ...like, power: 11, mass: 4, impact: 0.6, sharpness: 1, penetration: 1.8, bleeding: 1, cutting: 0.4 };
    const strike = (weapon, force, part = 'leftLeg') => { const a = new Anatomy(Anatomy.physique()); return { a, wound: a.receive(blow(part, { weapon, attack: { force }, speed: 1200 })) }; };
    const m = strike(mace, { blunt: 1 }), s = strike(WEAPONS.longsword, { cut: 1 }), p = strike(spear, { pierce: 1 });
    assert(m.wound.fractured && /골절/.test(m.wound.text)); assert(!s.wound.fractured && !p.wound.fractured); assert(/깊은 상처/.test(s.wound.text)); assert(/관통상/.test(p.wound.text));
    assert(s.a.bleeding > m.a.bleeding * 5 && p.a.bleeding > m.a.bleeding * 5); assert(WeaponPhysics.shove(mace) > WeaponPhysics.shove(WEAPONS.longsword));
    const dizzy = strike(mace, { blunt: 0.5 }, 'head').a; assert(dizzy.scale('move') < 1 && dizzy.blur > 0); for (let t = 0; t < 1.7; t += DT) dizzy.update(DT); assert.equal(dizzy.blur, 0);
    const broken = make(200, 432, HEAVY), light = tap(); broken.takeHit({ ...light, weapon: { ...mace, power: 60 }, attack: { ...light.attack, force: { blunt: 1 } }, part: 'rightLeg' }); assert(broken.stunTime > HIT_STUN.light, '골절은 크게 휘청인다');
  },
  '같은 공격을 받아도 신체 강화형이 훨씬 잘 버틴다'() {
    const hits = (c, a) => { const p = make(200, 432, c); let n = 0; while (!p.anatomy.fatal && n < 50) { p.anatomy.receive(blow(undefined, { attack: a, height: a === ATTACKS.slam ? 0.1 : a === ATTACKS.sweep ? 0.8 : 0.35 })); n++; } return n; };
    for (const a of KNIGHT) { const [hero, heavy] = [hits(HERO, a), hits(HEAVY, a)]; assert(hero <= 3 && heavy >= hero * 2, `${a.id} ${hero} ${heavy}`); }
    const h = new Anatomy(HERO.physique), j = new Anatomy(HEAVY.physique); h.receive(blow('leftArm')); j.receive(blow('leftArm'));
    assert(h.bleeding > j.bleeding * 3); assert(h.parts.leftArm.bone < j.parts.leftArm.bone); assert(HERO.physique.cutResistance < 1 && !Object.keys(HERO.physique.armor).length);
  },
  '다친 부위는 능력을 떨어뜨리고, 새 효과는 데이터로 더한다'() {
    const hurtPart = (id, c = HEAVY) => { const p = make(200, 432, c); p.anatomy.parts[id].left = 0; return p; };
    const walk = p => { Input.down.KeyD = true; run(p, flat, 0.6); return p.vx; }, hop = p => { let top = p.y; press('Space'); run(p, flat, 0.8, q => { top = Math.min(top, q.y); }); return p.spawn.y - p.h - top; };
    assert(walk(hurtPart('leftLeg')) < walk(make(200, 432, HEAVY)) * 0.7); assert(hop(hurtPart('rightLeg')) < hop(make(200, 432, HEAVY)) * 0.7);
    const windup = p => { press('KeyJ'); p.update(DT, flat); return p.action.attack.windup; }; assert(windup(hurtPart('leftArm')) > windup(make(200, 432, HEAVY)) * 1.2);
    const guard = p => { tapKey('KeyK'); let t = 0; run(p, flat, 0.3, () => { if (p.parrying) t += DT; }); return t; }; assert(guard(hurtPart('leftArm')) < guard(make(200, 432, HEAVY)) * 0.7);
    assert(hurtPart('rightArm').grip < make(200, 432, HEAVY).grip); const cracked = new Anatomy(HEAVY.physique); cracked.parts.leftLeg.bone = 0; assert.equal(cracked.level('leftLeg'), 'impaired');
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 0, y: 0 }), speed = e.speed; e.anatomy.parts.leftLeg.left = 0; assert(e.speed < speed); e.startAttack(ATTACKS.slam); const { windup: normal } = e.action.attack; e.anatomy.parts.rightArm.left = 0; e.startAttack(ATTACKS.slam); assert(e.action.attack.windup > normal);
    const made = [], define = (id, extra) => { made.push(id); return Characters.define({ name: 'x', weapons: HERO.weapons, look: HERO.look, id, ...extra }); };
    try {
      const one = { ...MOVESETS.sword, combo: MOVESETS.sword.combo.slice(0, 1) }, c = define('t1', { physique: { agility: 1.2, weight: 70 }, injuries: { leftLeg: { disabled: { move: 0.5, blocks: ['dash'], clips: { run: 'skid' } } }, leftArm: { disabled: { blocks: ['parry'], moveset: one } } } });
      assert.equal(c.move.speed, CHARACTER_DEFAULTS.move.speed * 1.2); assert.equal(CHARACTER_DEFAULTS.move.speed, 330, '기본값은 그대로'); assert.equal(c.body.mass, 70);
      const p = hurtPart('leftLeg', c); assert(Math.abs(walk(p) - c.move.speed / 2) < 1e-6); assert.equal(p.anim.name, 'skid'); press('KeyL'); run(p, flat, DT); assert(!p.dashing);
      const q = hurtPart('leftArm', c); tapKey('KeyK'); run(q, flat, DT); assert(!q.parrying); assert.equal(q.combos.length, 1);
      STATUSES.poison = { name: '독', seconds: 1, drain: 10, effects: { move: 0.9 } }; const a = new Anatomy(c.physique); a.afflict('poison'); for (let t = 0; t < 2; t += DT) a.update(DT); assert(Math.abs(a.blood - 90) < 0.5); delete STATUSES.poison;
      for (const [extra, why] of [[{ physique: { health: 0 } }, /health/], [{ physique: { durability: { arm: 0 } } }, /arm/], [{ injuries: { tail: {} } }, /tail/], [{ physique: { armor: { wing: {} } } }, /wing/]]) assert.throws(() => define('t2', extra), e => why.test(e.message), String(why));
      const { battleRecall } = HERO.skills; assert.throws(() => define('t3', { skills: { battleRecall } }), /regression/);
    } finally { made.forEach(id => delete Characters.all[id]); }
  },
  '출혈은 시간이 지날수록 능력을 떨어뜨리고, 심하면 쓰러뜨리고, 원인을 남긴다'() {
    const p = make(), events = [], listen = (n, d) => events.push([n, d]); Events.on(listen);
    p.takeHit(blow('leftArm', { source: ENEMY_TYPES.clockKnight, attack: { ...ATTACKS.sweep, posture: 0 } })); assert(!p.dead && p.anatomy.parts.leftArm.severed); const bloodAt = []; let t = 0;
    while (!p.dead && t < 120) { p.update(DT, flat); t += DT; if (bloodAt.length < 3 && t > bloodAt.length * 5 + 5) bloodAt.push([p.anatomy.blood, p.anatomy.scale('move')]); }
    Events.handlers.splice(Events.handlers.indexOf(listen), 1);
    assert(p.dead && t > 10, `${t}초`); assert(bloodAt[1][0] < bloodAt[0][0]); const d = events.find(([n]) => n === 'death')[1]; assert.equal(d.attack.id, 'sweep'); assert.equal(d.enemyType, ENEMY_TYPES.clockKnight);
    const h = make(200, 432, HEAVY); h.takeHit(blow('leftArm')); run(h, flat, 60); assert(!h.dead && h.anatomy.bleeding === 0, '저절로 멎는다'); const low = new Anatomy(HERO.physique); low.blood = 25; assert(low.scale('move') < 1 && low.scale('power') < 1);
    const w = newWorld(); w.p.anatomy.parts.leftArm.bleeding = 1; assert(/피/.test(w.r.blocked)); w.p.anatomy.parts.leftArm.bleeding = 0; assert(!w.r.blocked);
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }); e.anatomy.blood = 0.01; e.anatomy.parts.torso.bleeding = 5; e.update(DT, arena, make(200)); assert.equal(e.state, 'dead', '적도 출혈로 쓰러진다');
  },
  '회귀자는 크게 한 번 다쳐도 만회할 시간이 있고, 거듭 다치면 출혈로 쓰러진다'() {
    // 적의 모든 공격을 팔다리와 급소에 times번 맞고, 그대로 두면 몇 초 만에 피를 모두 잃는지 (살아남으면 Infinity)
    const bleedOut = (type, attack, part, times) => {
      const a = new Anatomy(HERO.physique), f = WeaponPhysics.fit(attack, type.weapon, type.strength), hit = { weapon: type.weapon, attack: f, speed: WeaponPhysics.speed(f), part };
      for (let i = 0; i < times; i++) if (a.receive(hit).fatal) return null; // 급소를 맞아 바로 쓰러졌다
      const severed = a.parts[part].severed; for (let t = 0; a.bleeding > 0; t += DT) if (a.update(DT)) return { severed, t };
      return { severed, t: Infinity };
    };
    let deadly = 0;
    for (const type of Object.values(ENEMY_TYPES)) for (const attack of type.attacks) if (!attack.shot) for (const part of ['torso', 'leftArm', 'leftLeg']) {
      const once = bleedOut(type, attack, part, 1), name = `${type.id} ${attack.id} ${part} ${once?.t}초`; if (!once) continue;
      if (type === ENEMY_TYPES.clockKnight && once.severed) assert(once.t > 12 && once.t < 25, name); // 시침의 기사에게 잘리면 여전히 치명적이지만 마지막 기회는 있다
      else assert(once.t > 45, name); // 시간의 틈에 닿거나 회귀할 시간이 있다
      if (bleedOut(type, attack, part, 2)?.t < 60) deadly++;
    }
    assert(deadly >= 5, `두 번 맞으면 위험한 공격 ${deadly}`);
  },
  '패링하면 다치지 않고, 부상은 회귀하면 저장한 때로 돌아간다'() {
    const parry = fight(120, (q, n, time) => { if (Math.abs(time - 0.5) < DT / 2) tapKey('KeyK'); }, { force: ATTACKS.thrust, seconds: 0.7 }).p; assert(parry.anatomy.unhurt);
    const { p, e, r } = newWorld(); p.takeHit(blow('leftArm')); e.takeHit(tap()); assert(!p.anatomy.unhurt && !e.anatomy.unhurt); r.regress(); assert(p.anatomy.unhurt && e.anatomy.unhurt); p.takeHit(blow('leftArm')); r.regress(); assert(p.anatomy.unhurt, '저장본은 바뀌지 않는다');
  },
  '모든 캐릭터가 같은 일곱 행동만 쓰고, 키가 겹치지 않는다'() {
    assert.equal(Object.keys(KEYS).join(), 'left,right,jump,attack,guard,dodge,skill,regress'); const codes = Object.values(KEYS).flat(); assert.equal(new Set(codes).size, codes.length);
    for (const c of Characters.list()) { assert(c.move.sprint === undefined); for (const k of Object.values(c.skills)) assert(['skill', 'regress'].includes(k.button)); }
    for (const old of ['KeyQ', 'KeyF', 'KeyE', 'KeyC', 'KeyW']) { const p = make(); press(old); run(p, flat, 0.1); assert.equal(p.state.name, 'idle', old); }
    assert.throws(() => Characters.define({ id: 'bad', name: 'x', weapons: HERO.weapons, look: HERO.look, skills: { a: { button: 'KeyP', run() {} } } }), /button/);
  },
  'K를 짧게 누르면 패링, 누르고 있으면 방어가 된다'() {
    const hold = make(); press('KeyK'); hold.update(DT, flat); Input.endStep(); assert(hold.parrying); run(hold, flat, 0.3); assert(hold.guarding);
    Input.down.KeyD = true; run(hold, flat, 0.3); assert(Math.abs(hold.vx - HERO.move.speed * HERO.guard.moveScale) < 1); Input.down.KeyD = false; Input.down.KeyA = true; run(hold, flat, 0.1); assert.equal(hold.facing, 1, '방어 중에는 방향 고정');
    Input.clear(); run(hold, flat, DT * 2); assert(!hold.guarding); tapKey('KeyK'); run(hold, flat, DT); assert(!hold.parrying, '방어를 풀자마자 패링할 수 없다'); run(hold, flat, 0.3); tapKey('KeyK'); run(hold, flat, DT); assert(hold.parrying);
    const quick = make(); tapKey('KeyK'); run(quick, flat, 0.25); assert(quick.state.is('parry') && !quick.parrying, '뗐으면 후딜');
  },
  '방어는 출혈을 막고 피해를 줄이지만 자세를 깎고, 뒤에서 온 공격은 못 막는다'() {
    const hitBy = (c, guard, extra = {}) => { const p = make(200, 432, c); if (guard) { Input.down.KeyK = true; run(p, flat, 0.3); assert(p.guarding); } p.takeHit(blow('torso', { dir: -1, attack: ATTACKS.sweep, ...extra })); return p; };
    for (const c of [HERO, HEAVY]) {
      const open = hitBy(c, false), shut = hitBy(c, true); assert(lost(shut) > 0 && lost(shut) < lost(open) * 0.6, `${c.id} ${lost(shut)} ${lost(open)}`); assert(open.anatomy.bleeding > 0); assert.equal(shut.anatomy.bleeding, 0, '막으면 피가 나지 않는다'); assert(shut.posture.ratio < 1 && shut.guarding && !shut.state.is('hurt'));
    }
    assert(hitBy(HEAVY, true).posture.ratio > hitBy(HERO, true).posture.ratio); const back = hitBy(HEAVY, true, { dir: 1 }); assert(back.state.is('hurt')); assert(hitBy(HEAVY, true, { attack: { ...ATTACKS.sweep, canGuard: false } }).state.is('hurt'));
    const p = make(200, 432, HEAVY); Input.down.KeyK = true; run(p, flat, 0.3); let n = 0; while (!p.broken && !p.dead && n < 30) { p.takeHit(blow('leftArm', { dir: -1, weapon: { ...WEAPONS.clockHand, power: 0.5 } })); n++; } assert(p.broken && n > 2 && n < 12, `${n}번`);
    const lasting = fight(120, p => { Input.down.KeyK = true; }, { seconds: 60 }).p; assert(lasting.dead || !lasting.anatomy.unhurt, '방어만으로는 버틸 수 없다');
    const good = make(); good.posture.hit(50); good.parried(-1, 0); assert(good.posture.left > 50, '패링하면 자세를 되찾는다');
  },
  '막을 수 있는 공격은 막으면 피가 나지도 잘리지도 않고 충격만 남는다. 멀쩡한 몸은 한 번 막고 쓰러지지 않는다'() {
    let broke = 0;
    for (const c of [HERO, HEAVY]) for (const type of Object.values(ENEMY_TYPES)) for (const first of type.attacks) for (let a = first; a; a = a.follow) {
      if (a.canGuard === false) continue;
      for (const part of Object.keys(BODY_PARTS)) {
        const p = make(200, 432, c), attack = WeaponPhysics.fit(a, type.weapon, type.strength), hit = { weapon: type.weapon, attack, speed: WeaponPhysics.speed(attack), part, dir: -1, momentum: 0 }, name = `${c.id} ${type.id} ${a.id} ${part}`;
        Input.down.KeyK = true; run(p, flat, 0.3); assert(p.guarding); p.takeHit(hit);
        assert(!p.dead && !p.anatomy.bleeding && !p.anatomy.parts[part].severed, name); assert(lost(p) > 0 && p.posture.ratio < 1, name);
        const q = make(200, 432, c); q.takeHit(hit); assert(lost(p) < lost(q) * 0.45 || q.dead, name);
      }
    }
    const worn = make(); Input.down.KeyK = true; run(worn, flat, 0.3); while (!worn.dead && broke < 20 && worn.anatomy.parts.leftArm.bone > 0) { worn.takeHit(blow('leftArm', { dir: -1, attack: { ...ATTACKS.slam, posture: 0 } })); broke++; }
    assert(broke > 1 && worn.anatomy.parts.leftArm.bone === 0, '거듭 막으면 충격에 뼈가 부러진다');
    const bled = make(); bled.takeHit(blow('leftArm', { dir: -1, attack: ATTACKS.sweep })); const before = bled.anatomy.bleeding; run(bled, flat, 1); Input.down.KeyK = true; run(bled, flat, 0.3); const now = bled.anatomy.bleeding; bled.takeHit(blow('torso', { dir: -1, attack: ATTACKS.sweep }));
    assert(before > 0 && now > 0 && bled.anatomy.bleeding === now, '이미 난 피는 그대로이고 새로 나지 않는다');
  },
  '패링은 아무것도 잃지 않고, 어떤 방어보다 큰 반격 기회를 준다'() {
    const low = make(); low.posture.hit(95); low.parried(-1, 20000); assert(low.anatomy.unhurt && !low.broken && low.posture.left > 5, '자세가 바닥이어도 무너지지 않는다'); assert.equal(low.state.name, 'idle');
    for (const type of Object.values(ENEMY_TYPES)) for (const first of type.attacks) for (let a = first; a; a = a.follow) {
      if (a.canParry === false || a.follow) continue;
      const fit = WeaponPhysics.fit(a, type.weapon, type.strength); assert(type.parryStun > fit.active + fit.recovery, `${type.id} ${a.id}: 패링한 뒤의 빈틈이 위빙한 뒤보다 길다`);
    }
    const hurt = how => { const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }); how(e); e.takeHit(blow('torso')); return lost(e); };
    const weaved = hurt(e => { e.startAttack(ATTACKS.thrust); e.action.time = ATTACKS.thrust.windup + ATTACKS.thrust.active + 0.1; }), countered = hurt(e => e.parried(-1, 5000, 1.2)), shoved = hurt(e => e.stagger(1));
    assert(countered > weaved && weaved > shoved, `${countered} ${weaved} ${shoved}`);
    const after = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }); after.parried(-1, 5000, 1.2); assert(after.countered && guardOf(after) === GUARDS.exposed); after.stagger(0.5); assert(!after.countered);
    // 튕겨 낸 바로 그 자리에서 공격 버튼만 눌러도 닿는다
    for (const type of ['clockKnight', 'swordsman', 'guardsman', 'assassin'].map(id => ENEMY_TYPES[id])) {
      const a = type.attacks[0], e = new Enemy(type, { x: 1400, y: 432 }), p = make(1400 - 95); e.facing = -1; p.facing = 1; e.startAttack(a); let hits = 0;
      for (let t = 0; t < a.windup * 2 + 2.2 && !hits; t += DT) {
        if (e.state !== 'stagger' && !p.parrying && Combat.timeToHit(e, p, 0.06) !== null) tapKey('KeyK');
        if (e.state === 'stagger' && !p.action) tapKey('KeyJ');
        p.update(DT, arena); e.update(DT, arena, p); resolveBattle(p, [e]); Input.endStep(); hits = e.state === 'stagger' ? e.anatomy.hits : 0;
      }
      assert(hits && p.anatomy.unhurt, `${type.id} 반격`);
    }
  },
  '회피 버튼은 공격이 닿기 직전이면 위빙, 아니면 대시가 되고, 연타로는 위빙이 되지 않는다'() {
    const go = (danger, c = HERO) => { const p = make(300, 432, c); p.danger = danger; press('KeyL'); run(p, flat, DT); return p.state.name; };
    assert.equal(go(null), 'dash'); assert.equal(go(0.34), 'dash'); assert.equal(go(0.1), 'dodge'); assert.equal(go(0.18), 'dodge'); assert.equal(go(0.18, HEAVY), 'dash', '몸이 큰 캐릭터는 더 늦게 눌러야 한다');
    const at = (lead, a = ATTACKS.slam) => fight(90, (p, e, t) => { const d = Combat.timeToHit(e, p, 0.35); if (d !== null && d <= lead && !p.pressedOnce) { p.pressedOnce = true; press('KeyL'); } }, { force: a, seconds: 1 }).p; for (const a of KNIGHT) assert(at(0.15, a).anatomy.unhurt, a.id);
    let safe = 0; for (let k = 0; k < 30; k++) { const p = fight(120, (q, e, t) => { if (Math.round(t / DT) % 12 === k % 12) press('KeyL'); }, { force: ATTACKS.thrust, seconds: 0.75, side: k % 2 ? 1 : -1 }).p; if (p.weaving || p.dodge) safe++; } assert.equal(safe, 0, '연타');
    const fixed = { ...ATTACKS.thrust, canWeave: false }; const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), p = make(1280); e.startAttack(fixed); e.action.time = fixed.windup - 0.02; resolveBattle(p, [e]); assert.equal(p.danger, null); e.startAttack(ATTACKS.thrust); e.action.time = ATTACKS.thrust.windup - 0.02; resolveBattle(p, [e]); assert(p.danger < 0.15);
  },
  '낮은 벽에 점프해 다가가면 저절로 잡고 올라간다'() {
    const wall = rows => new TileMap([...Array(9 - rows).fill('.'.repeat(12)), ...Array(rows).fill('......######'), '#'.repeat(12)], 48);
    const go = (rows, c = HERO, keep = true) => { const p = make(200, 432, c), seen = new Set(); Input.down.KeyD = true; run(p, wall(rows), 0.12); press('Space'); run(p, wall(rows), 2, (q, i) => { if (i > 60) Input.down.Space = false; if (!keep) Input.down.KeyD = false; seen.add(q.state.name); }); return { p, seen }; };
    for (const c of [HERO, HEAVY]) { const { p, seen } = go(4, c); assert(seen.has('climb'), c.id); assert.equal(p.y + p.h, 432 - 4 * 48); assert(p.x > 250); }
    assert(!go(6).seen.has('climb'), '손이 닿지 않는 벽'); assert(!go(4, HERO, false).seen.has('climb'), '벽 쪽으로 누르지 않으면 잡지 않는다');
    const roof = new TileMap([...Array(4).fill('......######'), '............', ...Array(4).fill('......######'), '#'.repeat(12)], 48), low = make(200); Input.down.KeyD = true; run(low, roof, 0.12); press('Space'); run(low, roof, 1.5, q => assert(!q.state.is('climb'), '설 자리가 없는 틈'));
    const p = make(200), m = wall(4); Input.down.KeyD = true; run(p, m, 0.12); press('Space'); run(p, m, 1.2, q => { if (q.state.is('climb') && q.state.time > 0.1) { q.takeHit(tap()); } }); assert(p.anatomy.hits > 0);
  },
  '떨어진 무기는 다가가면 저절로 줍고, 움직임이 끊기지 않는다'() {
    const p = make(300); p.arms.drop(300, 380, 1, 1500); run(p, flat, 1.2); assert(!p.arms.held || p.arms.held); if (!p.arms.held) { Input.down.KeyD = p.arms.loose.x > p.x; Input.down.KeyA = !Input.down.KeyD; const seen = new Set(); run(p, flat, 1, q => seen.add(q.state.name)); assert(p.arms.held); assert.deepEqual([...seen].filter(s => s !== 'run' && s !== 'idle'), []); }
    const q = make(300); q.arms.drop(q.origin.x + 50, 400, 1, 0); q.arms.loose.age = 1; q.arms.loose.vy = 0; run(q, flat, DT); assert(q.arms.held, '손이 닿는 거리');
  },
  '공격을 겪을수록 예측이 1, 3, 5, 10회에 하나씩 열린다'() {
    const storage = fakeStorage(), l = new AttackLearning(storage, 'L', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES), at = {};
    for (let n = 0; n <= 10; n++) { at[n] = l.unlocked('clockKnight_slam').map(x => x.id).join(); s.experience(ENEMY_TYPES.clockKnight, ATTACKS.slam); }
    assert.equal(at[0], ''); assert.equal(at[1], 'omen'); assert.equal(at[3], 'omen,range'); assert.equal(at[5], 'omen,range,timing'); assert.equal(at[9], at[5]); assert.equal(at[10], 'omen,range,timing,path');
    assert.equal(l.level('clockKnight_thrust'), 0); assert.equal(new AttackLearning(storage, 'L', LEARNING_STAGES).level('clockKnight_slam'), 11, '다시 켜도 기억한다'); assert(/찌르기.*기척/.test(s.experience(ENEMY_TYPES.clockKnight, ATTACKS.thrust)));
    // 저장 형식 버전: 새 저장은 { v, levels }, 버전이 없는 옛 저장도 그대로 읽는다
    assert.deepEqual(JSON.parse(storage.getItem('L')), { v: 1, levels: l.levels }, '버전이 붙어 저장된다');
    assert.equal(new AttackLearning({ getItem: () => '{"clockKnight_slam":4}', setItem() {} }, 'L', []).level('clockKnight_slam'), 4, '옛 저장을 읽는다');
    assert.equal(new AttackLearning({ getItem: () => '{"v":1,"levels":{"clockKnight_slam":7,"x":-1}}', setItem() {} }, 'L', []).level('clockKnight_slam'), 7);
    for (const bad of ['{깨짐', 'null', '{"a":"x","b":-1}']) assert.equal(Object.keys(new AttackLearning({ getItem: () => bad, setItem() {} }, 'L', []).levels).length, 0);
    const bite = { ...ATTACKS.thrust, id: 'bite', name: '물기' }, slime = { id: 'slime', attacks: [bite] }, t = new LearningSystem(l, new SlowMotion(), { slime }); assert.equal(l.levels.slime_bite, 0); assert(t.experience(slime, bite)); assert.equal(new LearningSystem(l, new SlowMotion(), ENEMY_TYPES, () => false).experience(slime, bite), '');
  },
  '맞기, 패링, 위빙, 방어가 모두 경험이 되고, 보기만 한 공격은 아니다'() {
    const count = (brain, distance = 120) => { let n = 0; const listen = name => { if (name === 'experienced') n++; }; Events.on(listen); fight(distance, brain, { force: ATTACKS.thrust, seconds: ATTACKS.thrust.windup + 0.17 }); Events.handlers.splice(Events.handlers.indexOf(listen), 1); return n; };
    const once = (key, lead) => (p, e) => { const d = Combat.timeToHit(e, p, lead); if (d !== null && !p.did) { p.did = true; tapKey(key); } };
    assert.equal(count(still), 1); assert.equal(count(once('KeyK', 0.06)), 1); assert.equal(count(once('KeyL', 0.1)), 1); assert.equal(count(() => { Input.down.KeyK = true; }), 1); assert.equal(count(still, 500), 0);
  },
  '타이밍을 익힌 공격은 패링과 위빙이 쉬워진다'() {
    const l = new AttackLearning(null, 'L', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES), { p, e } = newWorld(); e.startAttack(ATTACKS.slam);
    s.update([e], p); assert.equal(p.insight, 1); const parry = p.parryWindow, weave = p.weaveWindow; l.levels.clockKnight_slam = 5; s.update([e], p); assert(p.parryWindow > parry * 1.2 && p.weaveWindow > weave * 1.2);
    e.startAttack(ATTACKS.thrust); s.update([e], p); assert.equal(p.insight, 1, '모르는 공격'); e.action = null; s.update([e], p); assert.equal(p.insight, 1);
  },
  '미래의 모습은 실제 공격과 같은 궤적이고, 던진 물체의 경로도 실제와 같다'() {
    const drawn = [], ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), moveTo: (x, y) => drawn.push([x, y]) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 500, y: 432 }), l = new AttackLearning(null, 'L', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES); e.startAttack(ATTACKS.slam); e.action.time = 0.4; const p = make(420);
    const count = level => { l.levels.clockKnight_slam = level; drawn.length = 0; delete e.action.seen; delete e.action.seenAt; let most = 0; for (e.action.time = 0.4; e.action.phase !== 'recovery'; e.action.time += DT) { drawn.length = 0; s.update([e], p); s.draw(ctx, e); most = Math.max(most, drawn.length); } return most; }; assert.equal(count(0), 0); assert(count(1) > 0); assert(count(3) > count(1)); for (const [level, before] of [[3, 0.1], [5, 0.3], [10, 0.5]]) {
      const seen = []; l.levels.clockKnight_slam = level; e.startAttack(ATTACKS.slam); while (e.action.phase !== 'recovery') { const was = e.action.seen; s.update([e], p); if (e.action.seen !== was) seen.push(e.action.seen); e.action.time += DT; } assert.equal(seen[0], before); assert.equal(seen.length, { 3: 1, 5: 2, 10: 3 }[level]); }
    e.startAttack(ATTACKS.slam); drawn.length = 0; e.action.time = 0.1; s.draw(ctx, e); const calm = drawn.length; e.action.seenAt = 0.1; s.draw(ctx, e); assert(drawn.length > calm * 2 + 5, '스치는 순간에만'); drawn.length = 0; e.action.time = 0.1 + LEARNING.fade; s.draw(ctx, e); assert.equal(drawn.length, calm, '곧 사라진다');
    drawn.length = 0; Prediction.drawSlash(ctx, e, '1,1,1', 1); const path = Array.from({ length: 201 }, (_, i) => Combat.segment(Combat.pathAt(e.action.attack, i / 200), e.origin, -1)); drawn.forEach(([x, y]) => assert(path.some(g => Math.hypot(g.x1 - x, g.y1 - y) < 2 || Math.hypot(g.x2 - x, g.y2 - y) < 2)));
    const w = new LooseWeapon(WEAPONS.longsword, 300, 100, 300, -200), guess = Prediction.flight(w, flat); let t = 0; while (!w.grounded && t < 1) { w.update(DT, flat); t += DT; } const end = guess.at(-1); assert(Math.abs(end.x - w.x - 6) < 25 && Math.abs(end.y - w.y - 6) < 40, `${end.x - w.x} ${end.y - w.y}`);
  },
  'Shift는 캐릭터마다 다른 고유 스킬이다'() {
    const names = [], listen = n => names.push(n); Events.on(listen); const p = make(); press('ShiftLeft'); run(p, flat, DT); assert(names.includes('timeAnchor') && p.state.is('idle')); names.length = 0;
    const e = new Enemy(ENEMY_TYPES.clockKnight, { x: 1400, y: 432 }), q = make(1220, 432, HEAVY); e.cooldown = 9; press('ShiftLeft'); for (let t = 0; t < 1.2; t += DT) { q.update(DT, arena); e.update(DT, arena, q); resolveBattle(q, [e]); Input.endStep(); if (t < 0.1) assert(q.state.is('shoulderCharge')); }
    assert(e.anatomy.hits === 1 && e.posture.ratio < 1 && q.x > 1240); assert(!names.includes('timeAnchor')); press('ShiftLeft'); run(q, arena, DT); assert(!q.state.is('shoulderCharge'), '재사용 대기'); Events.handlers.splice(Events.handlers.indexOf(listen), 1);
  },
  '스테이지: 적과 보스가 땅 위에 서 있고, 이야기와 시간의 틈이 순서대로 나온다'() {
    const map = buildLevel(), foes = Stage.spawn(map), said = [], stage = new Stage(map, foes, (text, key) => said.push(text || key)), p = make();
    for (const id of Object.values(SPAWNS).filter(x => x !== 'demonKing')) assert(foes.some(e => e.type.id === id), id);
    assert.equal(foes.filter(e => e.type.boss).map(e => e.type.id).join(), 'gatekeeper,parasiteTree'); assert(foes.at(-1).type.boss, '보스는 마지막');
    for (const e of foes) { const x = e.x, y = e.y; for (let i = 0; i < 30; i++) e.update(DT, map, make(10, 100)); assert(e.grounded && e.x === x && e.y === y, `${e.type.id} ${x / TILE}칸`); }
    let rests = 0; for (let x = 0; x < stage.fights.at(-1).gate.x; x += 20) { p.x = x; p.grounded = true; if (x === 5000) p.anatomy.receive(blow('leftLeg')); if (stage.update(DT, p)) { rests++; assert(p.anatomy.unhurt, '상처가 낫는다'); } }
    assert.equal(rests, stage.rests.length, '시간의 틈'); assert.equal(said[0], STORY[1].text); assert.equal(new Set(said).size, said.length);
  },
  '보스전이 시작되면 문이 닫히고, 회귀하면 다시 열리고, 이기면 끝난다'() {
    const map = buildLevel(), foes = Stage.spawn(map), stage = new Stage(map, foes), p = make(), r = new Regression(p, foes, [stage]), at = x => { p.x = x; p.grounded = true; stage.update(DT, p); };
    at(stage.gate.x - 100); r.save(); assert(!stage.locked); at(stage.gate.x + 60); assert(stage.locked && stage.colliders().length); stage.boss.takeHit(tap()); r.regress(); assert(!stage.locked && stage.boss.anatomy.unhurt);
    at(stage.gate.x + 60); stage.boss.fallDown(); assert(!stage.locked); for (let t = 0; t < 8; t += DT) at(stage.gate.x + 60); assert(!stage.cleared, '아직 기생목이 남았다');
    const last = stage.fights[1]; at(last.gate.x + 60); assert(stage.locked && stage.boss === last.boss); stage.boss.fallDown(); for (let t = 0; t < 8; t += DT) at(last.gate.x + 60); assert(stage.cleared);
  },
  '기생목: 모든 공격은 박자마다 회피를 한 번씩만 누르면 다 흘리고, 막을 수 있는 찌르기는 패링도 된다'() {
    const tree = ENEMY_TYPES.parasiteTree;
    for (const [c, how, leads] of [[HERO, 'KeyL', [0.04, 0.11, 0.18]], [HERO, 'KeyK', [0.07, 0.13]], [HEAVY, 'KeyK', [0.06]], [Characters.get('chaerin'), 'KeyK', [0.07]]]) for (const a of tree.attacks)
      for (let d = Math.max(20, a.range.min); d <= a.range.max - 10; d += 70) for (const lead of leads) assert(!treeAttack(c, a, d, lead, how).struck, `${c.id} ${how} ${a.id} ${d} ${lead}초 전`);
  },
  '기생목: 촉수가 닿는 간격은 회피가 다시 준비되는 시간보다 짧지 않고, 팔다리를 잃어도 박자가 그대로다'() {
    const tree = ENEMY_TYPES.parasiteTree;
    for (const a of tree.attacks) {
      const play = part => { const e = new Enemy(tree, { x: 1400, y: 432 }), p = make(1400 - a.range.min - 30), times = []; if (part) { e.anatomy.parts[part].left = 0; e.anatomy.parts[part].severed = true; } e.startAttack(a, p); let was = null; for (let t = 0; e.action; t += DT) { if (e.action.phase === 'active' && e.action !== was) { was = e.action; times.push(t); } e.update(DT, arena, p); } return times; };
      const beats = play(); beats.slice(1).forEach((t, i) => assert(t - beats[i] >= BEAT_GAP - DT, `${a.id} ${i + 2}번째 ${t - beats[i]}`));
      for (const part of ['leftArm', 'rightLeg']) assert.deepEqual(play(part), beats, `${a.id} ${part}`);
    }
  },
  '기생목: 덩굴에 잡히면 팔 하나가 바로 잘리고, 피할 수 있고, 회귀하면 돌아온다'() {
    for (const c of Object.values(Characters.all)) for (let d = 60; d <= 260; d += 100) {
      const { p, events } = treeAttack(c, ATTACKS.vineGrab, d, 0, null, p => { p.keep = new Regression(p, []); p.keep.save(); }); // 가만히 서 있는다
      const arms = Object.keys(p.anatomy.missing); assert.equal(arms.length, 1, `${c.id} ${d}`); assert(/Arm$/.test(arms[0]) && !p.dead); assert(events.find(([n]) => n === 'sever')[1].seized);
      p.keep.regress(); assert.equal(Object.keys(p.anatomy.missing).length, 0, '회귀하면 팔이 돌아온다');
    }
    assert.equal(ATTACKS.vineGrab.canParry, false); assert(ATTACKS.vineGrab.windup >= 1, '가장 위험한 만큼 길게 알린다');
    for (const t of Object.values(ENEMY_TYPES)) for (const a of t.attacks) if (a !== ATTACKS.vineGrab) assert(!a.severs, a.id);
  },
  '기생목: 한 대도 맞지 않고 이길 수 있고, 연타로는 이길 수 없다'() {
    for (const seed of [1, 2]) { const r = treeDuel(HERO, seed); assert(r.won && r.p.anatomy.hits === 0, `씨앗 ${seed}: ${r.p.anatomy.hits}번 맞음`); assert.equal(r.e.phase, 2, '세 단계를 모두 거친다'); assert(r.t > 35 && r.t < 120, `${r.t}초`); }
    for (const c of Object.values(Characters.all)) for (const seed of [1, 2]) { const r = treeDuel(c, seed, true); assert(r.p.dead && r.e.anatomy.vitality > 0.6, `${c.id} 연타`); }
  },
  '보스 등장: 나타나는 동안에는 서로 때릴 수 없고, 다시 도전하면 짧고, 쓰러뜨려야 문이 열린다'() {
    const map = buildLevel(), foes = Stage.spawn(map), stage = new Stage(map, foes), p = make(), r = new Regression(p, foes, [stage]), [first, second] = stage.fights, tree = second.boss;
    const at = x => { p.x = x; p.grounded = true; stage.update(DT, p); }, open = f => !stage.colliders().some(w => w.x === f.door.x - 24);
    assert(tree.dormant && tree.absent && !open(first)); at(first.gate.x + 60); first.boss.fallDown(); at(first.gate.x + 60); assert(open(first) && !stage.cleared);
    at(second.gate.x - 100); r.save(); at(second.gate.x + 60); assert(stage.scene === tree && stage.locked); const long = tree.entering; assert(tree.absent);
    p.x = tree.x - 20; p.state.change(p, 'idle'); press('KeyJ'); for (let i = 0; i < 60; i++) { p.update(DT, flat); resolveBattle(p, [tree]); Input.endStep(); } assert(tree.anatomy.unhurt && p.anatomy.unhurt);
    stage.skipScene(); assert(tree.entering < long); while (tree.absent) tree.update(DT, map, p); assert(!stage.scene && tree.cooldown > 0.5, '숨 고를 틈');
    r.regress(); assert(tree.dormant && !stage.locked && open(first), '회귀하면 다시 잠든다'); at(second.gate.x + 60); assert(tree.entering < long / 2, '두 번째는 짧다'); assert(new Stage(map, Stage.spawn(map)).met.size === 0);
  },
  '화살은 겨눈 곳으로 날아가 맞고, 패링, 위빙, 방어가 되고, 경험이 쌓인다'() {
    const duel = brain => {
      const e = new Enemy(ENEMY_TYPES.archer, { x: 1400, y: 432 }), p = make(900), log = []; p.facing = 1; let shots = []; const listen = (n, d) => { log.push(n); if (n === 'shoot') shots.push(new Projectile(d)); }; Events.on(listen);
      e.startAttack(ATTACKS.shoot); for (let t = 0; t < 2; t += DT) { const s = shots[0]; brain(p, s ? s.timeToHit(p, 0.3) : null, e); p.update(DT, arena); if (e.action) e.update(DT, arena, p); shots.forEach(q => q.update(DT, arena)); resolveBattle(p, [e], shots); Input.endStep(); }
      Events.handlers.splice(Events.handlers.indexOf(listen), 1); return { p, log, shot: shots[0] };
    };
    const once = key => (p, d) => { if (d !== null && d < 0.08 && !p.did) { p.did = true; tapKey(key); } };
    const hit = duel(still); assert.equal(hit.p.anatomy.hits, 1); assert(hit.shot.gone); assert.equal(hit.log.filter(n => n === 'experienced').length, 1);
    for (const [key, name] of [['KeyK', 'parry'], ['KeyL', 'evade']]) { const r = duel(once(key)); assert(r.p.anatomy.unhurt && r.log.includes(name) && r.log.includes('experienced'), name); }
    const block = duel(() => { Input.down.KeyK = true; }); assert(block.log.includes('guard') && lost(block.p.anatomy ? block.p : hit.p) < lost(hit.p));
    assert(duel((p, d, e) => { if (e.action?.phase === 'recovery') Input.down.KeyD = true; else if (e.action && e.action.time > 0.85) Input.down.Space = Input.pressed.Space = true; }).p.anatomy.hits <= 1);
  },
  '화살의 예상 궤적은 실제로 날아간 길과 같고, 미래가 스치는 순간에 보인다'() {
    const e = new Enemy(ENEMY_TYPES.archer, { x: 1400, y: 432 }), p = make(900), dots = [], ctx = new Proxy({ arc: (x, y, r) => { if (r === 2.6) dots.push([x, y]); } }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
    const l = new AttackLearning(null, 'L', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES); let shot = null; const listen = (n, d) => { if (n === 'shoot') shot = new Projectile(d); }; Events.on(listen);
    e.startAttack(ATTACKS.shoot); while (e.action.attack.windup - e.action.time > 0.1) e.update(DT, arena, p);
    s.draw(ctx, e, arena); assert.equal(dots.length, 0, '처음 보는 화살'); l.levels.archer_shoot = 10; s.update([e], make(1180)); assert(e.action.seen); s.draw(ctx, e, arena); assert(dots.length > 5);
    while (!shot) e.update(DT, arena, p); Events.handlers.pop(); const guess = [...dots], real = []; while (!shot.stuck && real.length < 400) { shot.update(DT, arena); real.push([shot.tip.x, shot.tip.y]); }
    for (const [x, y] of guess) assert(Math.min(...real.map(q => Math.hypot(q[0] - x, q[1] - y))) < 16, `${x},${y}`);
  },
  '몸을 던지는 공격도 예측과 실제가 같고, 뛰어올랐다가 땅에 내려온다'() {
    for (const a of [ATTACKS.bossCharge, ATTACKS.bossLeap, ATTACKS.pierce]) {
      const type = a === ATTACKS.pierce ? ENEMY_TYPES.spearman : ENEMY_TYPES.gatekeeper, e = new Enemy(type, { x: 1400, y: 432 }), p = make(1050); e.startAttack(a, p); while (e.action.phase === 'windup') e.update(DT, arena, p);
      const from = Combat.originAt(e, e.action.progress), end = Combat.originAt(e, 1); assert(Math.abs(end.x - from.x) > 40, a.id); let top = e.y; while (e.action?.phase === 'active') { e.update(DT, arena, p); top = Math.min(top, e.y); }
      assert(Math.abs(e.origin.x - end.x) < 14 && Math.abs(e.origin.y - end.y) < 14, `${a.id} ${e.origin.x - end.x} ${e.origin.y - end.y}`); if (a.lunge.jump) assert(top < 432 - type.h - 60, '높이 뛴다');
    }
  },
  '연속 공격은 이어지고, 보스는 패링 한 번에 멈추지 않는 대신 자세가 깎인다'() {
    const string = (id, first) => { const e = new Enemy(ENEMY_TYPES[id], { x: 1400, y: 432 }), p = make(300), seen = new Set(); e.startAttack(first, p); while (e.action) { seen.add(e.action.attack.kind + e.action.attack.windup); e.update(DT, arena, p); } return seen.size; };
    assert.equal(string('gatekeeper', ATTACKS.bossFlurry), 3); assert.equal(string('swordsman', ATTACKS.doubleCut), 2); assert.equal(string('swordsman', ATTACKS.chop), 1);
    const boss = new Enemy(ENEMY_TYPES.gatekeeper, { x: 1400, y: 432 }), foe = new Enemy(ENEMY_TYPES.swordsman, { x: 1400, y: 432 }); boss.startAttack(ATTACKS.bossFlurry); foe.startAttack(ATTACKS.doubleCut);
    for (const e of [boss, foe]) e.parried(1, 5000, 1.2, HERO.parry); assert.equal(boss.state, 'attack'); assert(boss.posture.ratio < 1); assert.equal(foe.state, 'stagger');
  },
  '붉은 공격은 패링도 방어도 안 되고 위빙은 된다'() {
    for (const [id, a, d] of [['spearman', ATTACKS.pierce, 150], ['gatekeeper', ATTACKS.bossReap, 130]]) {
      const go = key => { const e = new Enemy(ENEMY_TYPES[id], { x: 1400, y: 432 }), p = make(1400 - d); p.facing = 1; e.startAttack(a, p); while (e.action && e.action.phase !== 'recovery') { const h = Combat.timeToHit(e, p, 0.1); if (h !== null && h < 0.08 && !p.did) { p.did = true; tapKey(key); } p.update(DT, arena); e.update(DT, arena, p); resolveBattle(p, [e]); Input.endStep(); } return p; };
      assert.equal(go('KeyK').anatomy.hits, 1, id); assert(go('KeyL').anatomy.unhurt, id);
    }
  },
  '적마다 개성이 있다: 속도, 준비, 빈틈, 거리, 공격 빈도가 모두 다르다'() {
    const of = id => { const t = ENEMY_TYPES[id], a = t.attacks[0]; let last = a; while (last.follow) last = last.follow; return { style: t.style, speed: t.speed, windup: a.windup, active: a.active, recovery: last.recovery, reach: a.range.max, rest: t.cooldown[0] }; };
    const all = Object.fromEntries(['swordsman', 'spearman', 'guardsman', 'assassin', 'clockKnight'].map(id => [id, of(id)])), list = Object.values(all), { swordsman, spearman, guardsman, assassin, clockKnight } = all;
    for (const key of ['style', 'speed', 'windup', 'active', 'recovery', 'reach', 'rest']) assert.equal(new Set(list.map(o => o[key])).size, list.length, `${key} ${list.map(o => o[key]).join()}`);
    assert.equal(Math.max(...list.map(o => o.speed)), assassin.speed, '빠른 적'); assert.equal(Math.min(...list.map(o => o.speed)), clockKnight.speed, '느린 적');
    assert(assassin.windup < swordsman.windup && swordsman.windup < clockKnight.windup); assert(swordsman.recovery > guardsman.recovery && swordsman.recovery > spearman.recovery, '빈틈이 큰 적'); assert(spearman.reach > 300, '돌진형');
    assert(guardsman.rest > 1 && ENEMY_TYPES.guardsman.wary.cut < 0.05, '방어형');
  },
  '모든 공격은 예고한다: 첫 공격은 0.45초, 이어지는 공격은 0.3초 이상 준비하고, 닿기 전에 무기가 번뜩인다'() {
    for (const type of Object.values(ENEMY_TYPES)) for (const first of type.attacks) for (let a = first, least = 0.45; a; a = a.follow, least = 0.3) {
      assert(a.windup >= least, `${type.id} ${a.id} ${a.windup}`); if (a.follow) continue;
      const e = new Enemy(type, { x: 1400, y: 432 }), p = make(1200), tells = []; Events.on((n, d) => { if (n === 'enemyTell' && e.action) tells.push([e.action.attack.windup - e.action.time, d.red, e.action.attack]); });
      e.startAttack(first, p); let parts = 0; for (let b = first; b; b = b.follow) parts++; while (e.action) e.update(DT, arena, p);
      assert.equal(tells.length, parts, `${type.id} ${a.id} ${tells.length}`); for (const [left, red, b] of tells) assert(left > 0.18 && left < 0.23 && red === (b.canParry === false), `${b.id} ${left}`);
    }
  },
  '억울한 공격은 없다: 모든 공격은 가만히 서 있으면 맞고, 때맞춰 회피하면 다치지 않는다'() {
    for (const type of Object.values(ENEMY_TYPES)) for (const a of type.attacks) if (!a.shot) for (const avoid of [false, true]) {
      const d = a.id === 'bossLeap' ? 260 : a.range.min > 0 ? a.range.min + 40 : Math.min(80, a.range.max - 10), e = new Enemy(type, { x: 1400, y: 432 }), p = make(1400 - d); p.facing = 1; e.startAttack(a, p);
      while (e.action && !p.dead && (p.anatomy.unhurt || avoid)) { const h = Combat.timeToHit(e, p, 0.12); if (avoid && h !== null && h < 0.09 && !p.weaving) press('KeyL'); else if (avoid && h !== null && h < 0.09 && p.state.is('weaving')) press('KeyL');
        p.update(DT, arena); e.update(DT, arena, p); if (e.action?.phase === 'windup') assert(p.anatomy.unhurt || e.action.attack !== a, `${a.id} 준비 중에 맞음`); resolveBattle(p, [e]); Input.endStep(); }
      assert.equal(p.anatomy.unhurt, avoid, `${type.id} ${a.id} ${avoid ? '회피했는데 맞음' : '맞지 않음'}`); Input.clear();
    }
  },
  '첫 보스는 세 페이즈로 싸운다: 기본 공격, 돌진, 광역 공격. 되돌아가지 않고, 회귀하면 페이즈도 돌아온다'() {
    const e = new Enemy(ENEMY_TYPES.gatekeeper, { x: 1400, y: 432 }), p = make(1150), told = []; Events.on((n, d) => { if (n === 'bossPhase') told.push(d.phase); });
    const watch = (seconds, gap) => { const used = []; let was = e.action; for (let t = 0; t < seconds; t += DT) { if (!e.action) e.x = e.prevX = 1400; p.x = p.prevX = Math.max(200, e.x - gap); p.vx = 0; e.update(DT, arena, p); if (e.action && e.action !== was && e.action.attack.name && !(was && was.attack.follow === e.action.attack)) used.push(e.action.attack.id); was = e.action; } return used; };
    const wound = ratio => { const torso = e.anatomy.parts.torso; torso.left = torso.max * ratio; };
    const first = watch(12, 120); assert.equal(e.phase, 0); assert(first.length > 2 && first.every(id => ['bossCleave', 'bossFlurry'].includes(id)), first.join());
    wound(0.65); const second = watch(16, 320); assert.equal(e.phase, 1); assert.equal(second[0], 'bossCharge', '새 페이즈는 새 공격으로 연다'); assert(second.filter(id => id === 'bossCharge').length > 1, second.join()); const saved = Snapshot.take([e]);
    wound(0.35); const third = watch(16, 180); assert.equal(e.phase, 2); assert(['bossReap', 'bossLeap'].includes(third[0]) && third.includes('bossReap'), third.join()); assert(!third.includes('bossCharge'));
    wound(1); watch(6, 180); assert.equal(e.phase, 2, '되돌아가지 않는다'); assert.equal(told.join(), '1,2'); Snapshot.restore([e], saved); assert.equal(e.phase, 1); e.reset(); assert.equal(e.phase, 0);
  },
  '빈틈이 없는 적은 거의 다치지 않고, 피하거나 막아 낸 뒤의 빈틈에는 크게 다친다'() {
    const hurt = set => { const e = new Enemy(ENEMY_TYPES.swordsman, { x: 1400, y: 432 }); set(e); e.takeHit(blow('torso', { weapon: WEAPONS.longsword, attack: PLAYER_COMBO[0] })); return lost(e); }, after = e => { e.startAttack(ATTACKS.chop); e.action.time = 0.8; };
    const ready = hurt(e => { e.state = 'chase'; }), open = hurt(after), scored = hurt(e => { after(e); e.action.scored = true; }); assert(open > ready * 5 && scored < open / 5, `${ready} ${open} ${scored}`);
    for (const c of [HERO, HEAVY]) for (const seed of [977, 1954, 2931, 3908]) { const e = new Enemy(ENEMY_TYPES.gatekeeper, { x: 1400, y: 432 }, seed), p = make(1100, 432, c); for (let t = 0; t < 60 && !p.dead; t += DT) { const g = e.x - p.x; Input.down.KeyD = g > 70; Input.down.KeyA = g < -70; press('KeyJ'); p.update(DT, arena); e.update(DT, arena, p); resolveBattle(p, [e]); Input.endStep(); } assert(e.state !== 'dead', `${c.id} 연타로 보스를 이김`); }
  },
  '여러 적이 한꺼번에 공격을 시작하지 않는다'() {
    const foes = [1300, 1360, 1050].map((x, i) => new Enemy(ENEMY_TYPES.swordsman, { x, y: 432 }, 100 + i)), p = make(1200); let most = 0;
    for (let t = 0; t < 12; t += DT) { p.anatomy = new Anatomy(HERO.physique); updateEnemies(DT, arena, p, foes); most = Math.max(most, foes.filter(e => e.action && e.action.phase !== 'recovery').length); } assert.equal(most, 1);
  },
  '새 적의 공격과 동작 데이터가 올바르다'() {
    for (const type of Object.values(ENEMY_TYPES)) for (let a of type.attacks) for (; a; a = a.follow) {
      for (const c of Object.values(a.clips)) assert(type.clips[c], `${type.id} ${a.id} ${c}`); assert.equal(ATTACKS[a.id].id, a.id); assert(attackValue(a, 'hitStop') <= 0.1);
      const o = { x: 0, y: 0 }, r = Combat.segment(a.ready, o, 1), s = Combat.segment(a.path[0], o, 1); if (!['bossCharge', 'demonThrust', 'bossLeap', 'bowBash'].includes(a.id)) assert(Math.hypot(r.x2 - s.x2, r.y2 - s.y2) < 1, a.id);
    }
    for (const [mark, id] of Object.entries(SPAWNS)) assert(ENEMY_TYPES[id], mark);
  },
  '느리게 움직이면 걷고, 방어한 채 움직이면 방어 걸음이 된다'() {
    const p = make(); Input.down.KeyD = true; run(p, flat, 0.4); assert.equal(p.anim.name, 'run'); p.anatomy.receive(blow('leftLeg', { speed: 5000 })); p.anatomy.receive(blow('rightLeg', { speed: 5000 })); p.anatomy.parts.torso.left = 26; run(p, flat, 0.4); assert.equal(p.anim.name, 'walk');
    const q = make(); Input.down.KeyK = Input.down.KeyD = true; tapKey('KeyK'); run(q, flat, 0.6); assert.equal(q.anim.name, 'guardWalk');
  },
  '맵을 처음부터 끝까지 갈 수 있다'() {
    for (const c of [HERO, HEAVY]) {
      const map = buildLevel(), s = map.find('P'), p = make((s.col + 0.5) * TILE, (s.row + 1) * TILE, c), end = map.width - 2 * TILE, stage = new Stage(map, Stage.spawn(map)), ground = new CollisionWorld([map, stage.lifts]);
      Input.down.KeyD = true; let high = Infinity;
      run(p, ground, 130, q => { // 앞이 벽이면 점프하는 간단한 로봇. 엘리베이터에서는 기다리게 된다
        const col = Math.floor((q.x + q.w + 14) / TILE), feet = Math.floor((q.y + q.h - 1) / TILE);
        if (q.grounded && map.isSolid(col, feet)) press('Space'); else if (q.grounded) Input.down.Space = false;
        stage.lifts.update(DT, q); high = Math.min(high, q.y + q.h);
      });
      assert.equal(high <= (LEVEL_ROWS - 3 - 15) * TILE, true, '옥상을 지난다'); assert(p.anatomy.unhurt, '정해진 길에서는 다치지 않는다');
      assert.equal(p.x + p.w, end, `${c.id} ${p.x / TILE}칸에서 멈춤`);
    }
  },
  '떠 있는 덩어리가 없다: 땅에 이어지지 않은 지형은 안쪽 벽이나 기둥이 있는 건물의 층뿐이다'() {
    const map = buildLevel(); Buildings.init(map); const seen = new Set(), todo = [];
    for (let c = 0; c < map.cols; c++) todo.push([c, map.rows.length - 1]);
    while (todo.length) { const [c, r] = todo.pop(), k = c + ',' + r; if (c < 0 || r < 0 || c >= map.cols || r >= map.rows.length || seen.has(k) || !(map.isSolid(c, r) || map.isStair(c, r))) continue; seen.add(k); todo.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1], [c + 1, r - 1], [c - 1, r - 1], [c + 1, r + 1], [c - 1, r + 1]); }
    for (let c = 0; c < map.cols; c++) for (let r = 0; r < map.rows.length; r++) if (map.isSolid(c, r) && !seen.has(c + ',' + r)) assert(Buildings.has(c, r), `${c}칸 ${r}줄`);
  },
  '계단: 걸어서 오르내리고, 발은 늘 계단 면에 있고, 위와 아래에서 걸리지 않는다'() {
    const stair = i => '.'.repeat(8 - i) + '/' + (i ? '.'.repeat(6 + 2 * i) : '######') + '%' + '.'.repeat(8 - i), map = new TileMap([...Array(4).fill('.'.repeat(24)), ...[0, 1, 2, 3].map(stair), '#'.repeat(24)], 48);
    for (const c of Object.values(Characters.all)) for (const dir of [1, -1]) {
      const p = make(dir > 0 ? 100 : 1050, 384, c), seen = new Set(); Input.down[dir > 0 ? 'KeyD' : 'KeyA'] = true; let top = 999, last = p.x;
      run(p, map, 3.6, (q, i) => { if (i < 5) return; assert(q.grounded, `${c.id} ${q.x} 떠 있다`); assert(i < 40 || q.x > 1080 || q.x < 20 || (q.x - last) * dir > 1, `${c.id} ${q.x} 걸렸다`); last = q.x; top = Math.min(top, q.y + q.h); seen.add(q.state.name); });
      assert.equal(top, 192, '꼭대기'); assert.equal(p.y + p.h, 384); assert([...seen].every(s => s === 'run' || s === 'idle'), [...seen].join());
    }
    const q = make(350, 384); q.y = 150; q.grounded = false; run(q, map, 0.8); assert(q.grounded && q.stairs, '떨어지면 계단에 선다'); const at = q.y; run(q, map, 1); assert.equal(q.y, at, '서 있으면 미끄러지지 않는다');
    press('Space'); run(q, map, 0.1); assert(!q.grounded && q.y < at - 40, '계단에서 뛴다'); Input.clear();
    const under = make(470, 384); run(under, map, 0.2); assert.equal(under.y + under.h, 384, '계단 밑에 서 있으면 끌려 올라가지 않는다');
    const foe = new Enemy(ENEMY_TYPES.swordsman, { x: 200, y: 384 }), prey = make(450, 192); for (let t = 0; t < 4; t += DT) { prey.update(DT, map); foe.update(DT, map, prey); } assert(foe.y + foe.h < 290, '적도 계단을 오른다');
  },
  '엘리베이터: 안에 서 있으면 다른 층으로, 문 앞에 서면 그 층으로 온다. 회귀하면 함께 돌아간다'() {
    const map = new TileMap(['..........', '...E......', ...Array(4).fill('##...#....'), '#.........', '#.........', '#..E......', '##########'], 48);
    const lift = new Elevator(map, map.findAll('E')), box = new CollisionWorld([map, lift]), step = (p, s, each) => run(p, box, s, q => { each?.(q); lift.update(DT, q); });
    for (const l of Elevator.of(buildLevel())) for (const y of l.stops) assert(!buildLevel().colliders({ x: l.x + 1, y: y - LIFT.room - 12, w: l.w - 2, h: LIFT.room + 12 }).length, '칸이 천장에 끼지 않는다');
    assert.equal(lift.stops.join(), '96,432'); const p = make(168, 432); step(p, 0.3); assert(!lift.moving, '지나가는 사람은 태우지 않는다');
    step(p, 3.5, q => { assert(q.y + q.h <= lift.y + 0.01 && (!lift.moving || lift.y > 431 || q.grounded), '바닥을 뚫지 않는다'); }); assert.equal(p.y + p.h, 96); assert.equal(lift.y, 96); const still = p.y; step(p, 2); assert.equal(p.y, still, '내릴 때까지 기다린다');
    const low = make(330, 432); step(low, 0.5); assert(lift.moving, '아래층에서 부른다'); const shut = lift.colliders().filter(b => b.h === LIFT.door); assert.equal(shut.length, lift.doors.length, '움직이는 동안 문이 모두 닫힌다'); step(low, 3); assert.equal(lift.y, 432);
    lift.reset(); const hop = make(168, 432); step(hop, 3.5, (q => { if (q.grounded) press('Space'); assert(q.x === 153, '옆으로 튕기지 않는다'); })); assert(lift.y === 96); Input.clear();
    const level = buildLevel(), stage = new Stage(level, Stage.spawn(level)), r = new Regression(p, [], [stage]); stage.lifts.list[0].y = 700; r.regress(); assert.equal(stage.lifts.list[0].y, stage.lifts.list[0].stops.at(-1));
  },
  '연결 통로에서 골목으로 떨어져도 갇히지 않는다'() {
    const map = buildLevel(), stage = new Stage(map, Stage.spawn(map)), ground = new CollisionWorld([map, stage.lifts]), p = make((13 * 20 + 8) * TILE, (LEVEL_ROWS - 3) * TILE);
    Input.down.KeyD = true; run(p, ground, 12, q => stage.lifts.update(DT, q)); assert(p.x > 14 * 20 * TILE, `${p.x / TILE}칸`);
  },
  '낙하 피해: 한 층은 괜찮고, 두 층 넘게 떨어지면 다리를 다치고, 아파트 옥상에서는 뼈가 부러진다'() {
    const from = (height, c = HERO) => { const heard = [], listen = n => heard.push(n); Events.on(listen); const map = new TileMap([...Array(30).fill('.'.repeat(10)), '#'.repeat(10)], 48), p = make(200, 1440 - height, c); p.grounded = false; run(p, map, 2); Events.handlers.splice(Events.handlers.indexOf(listen), 1); return { p, heard, legs: ['leftLeg', 'rightLeg'].map(id => p.anatomy.parts[id]) }; };
    assert(from(240).p.anatomy.unhurt); assert(from(240 + 153).p.anatomy.unhurt, '뛰어서 내려와도'); const two = from(480); assert(!two.p.anatomy.unhurt && two.legs.every(l => l.bone > 0) && two.heard.includes('fallHurt'));
    const roof = from(720); assert(roof.legs.filter(l => l.bone === 0).length === 1 && roof.heard.includes('fracture')); assert(roof.p.anatomy.scale('move') < 1 && !roof.p.dead && roof.p.anatomy.bleeding === 0);
    assert(from(1000).legs.every(l => l.bone === 0), '더 높으면 두 다리'); assert(!from(1300).p.dead); assert(from(720, HEAVY).legs.every(l => l.bone > 0), '단단한 몸은 버틴다');
    const p = make(); press('Space'); run(p, flat, 1.5); assert(p.anatomy.unhurt); 
  },
  '적은 벽과 층 바닥 너머의 플레이어를 알아채지 못한다'() {
    const map = new TileMap([...Array(4).fill('.'.repeat(20)), '#'.repeat(20), ...Array(4).fill('.'.repeat(20)), '#'.repeat(20)], 48), e = new Enemy(ENEMY_TYPES.swordsman, { x: 500, y: 432 });
    for (let i = 0; i < 60; i++) e.update(DT, map, make(600, 192)); assert.equal(e.state, 'idle'); e.update(DT, map, make(700, 432)); assert.equal(e.state, 'chase');
  },
  '게임은 언제나 픽셀 아트이고, 예전에 고른 그림 설정을 따르지 않는다'() {
    const draw = ArtStyle.pick(() => '기존', () => '픽셀');
    ArtStyle.load(); assert.equal(draw(), '픽셀'); ArtStyle.load('?style=classic'); assert.equal(draw(), '기존', '비교용 주소'); ArtStyle.load(''); assert.equal(draw(), '픽셀');
    assert(!Object.values(TITLE_SCREENS).some(s => s.items instanceof Array && s.items.some(i => i.id === 'style')));
  },
  '픽셀 그림에서는 화면의 모든 연출이 점의 칸에 맞고, 매끈한 선과 그라데이션을 쓰지 않는다'() {
    const grid = (...v) => v.forEach(n => assert(Number.isFinite(n) && Math.abs(n / 2 - Math.round(n / 2)) < 1e-9, `${v}`)), images = [];
    const smooth = name => () => assert.fail(`매끈한 그리기: ${name}`);
    const ctx = { save() {}, restore() {}, beginPath() {}, fill() {}, rect: grid, fillRect: grid, drawImage: (image, x, y, w, h) => { grid(x, y, w, h); images.push(image); } };
    for (const n of ['stroke', 'arc', 'ellipse', 'lineTo', 'moveTo', 'createLinearGradient', 'createRadialGradient', 'setLineDash', 'rotate', 'scale']) ctx[n] = smooth(n);
    world.document = { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData(d) { this.data = d; } }) }) };
    Brush.blocky = true;
    try {
      Object.assign(Hud, { recall: 0.2, cut: 0.7, rewind: 0.3, pain: 0.3 });
      Hud.drawMoment(ctx, { x: 101.3, y: 500.7 }, 88); Hud.drawRecall(ctx, 1280, 720); Hud.drawSever(ctx, 1280, 720); Hud.drawRewind(ctx, { x: 33.3, y: 71.9 });
      Object.assign(Hud, { painPower: 1, peril: 1 }); Hud.drawPeril(ctx, 1280, 720); Effects.blood(33.3, 40, 1, 3, '#a3262b'); Effects.stains.push({ x: 31.7, y: 96, w: 11.3, color: '#a3262b', life: 9 }); Effects.star(50.1, 60.7, 1, '#ffffff'); Effects.embers(3.3, 4.4, 0, 3, '#ffffff'); Effects.drawStains(ctx); Effects.draw(ctx); Effects.clear(); Hud.drawBlur(ctx, 1280, 720, 0.8); Hud.drawSlow(ctx, 1280, 720); Hud.reset();
      const l = new AttackLearning(null, 'P', LEARNING_STAGES), s = new LearningSystem(l, new SlowMotion(), ENEMY_TYPES), p = make(1200);
      for (const [type, id] of [['clockKnight', 'slam'], ['clockKnight', 'thrust'], ['gatekeeper', 'bossCharge']]) {
        const e = new Enemy(ENEMY_TYPES[type], { x: 1301.3, y: 432 }); l.levels[`${type}_${id}`] = 10; e.startAttack(ATTACKS[id], p); e.action.time = e.action.seenAt = ATTACKS[id].windup * 0.9;
        s.draw(ctx, e); s.drawAwakening(ctx, [e], p); e.action.attack = { ...ATTACKS[id], canParry: false }; Hud.drawDanger(ctx, e);
      }
      Prediction.drawFlight(ctx, { x: 10.3, y: 20, w: 4, h: 4, vx: 400, vy: -100 }, { colliders: () => [] }, '127,208,255', 1.8);
      const level = buildLevel(), stage = new Stage(level, Stage.spawn(level)); stage.fight = 0; stage.draw(ctx, 1.37);
      assert(images.length > 6); assert.equal(Brush.mask('glow', 62, 62, '127,208,255', () => assert.fail('다시 만들지 않는다')), images.find(i => i.width === 62));
    } finally { Brush.blocky = false; Brush.masks.clear(); delete world.document; Hud.reset(); }
  },
  '주인공은 모든 동작에서 얼굴이 원본 그대로이고, 원본의 색만 쓰고, 발은 바닥에 닿는다'() {
    const S = heroSheet, colors = new Set(HERO_ART.palette.split(' ').map(c => S.color('#' + c))), head = HeroArt.get('head'), face = [];
    for (let y = 14; y < 34; y++) for (let x = 20; x < 40; x++) { const c = head.data[(y - head.y) * head.w + x - head.x]; if (c) face.push([x - 20, y - 14, c]); } // 눈, 눈썹, 입, 피부
    const turned = [0, 1, 2, 3].map(q => face.map(([a, b, c]) => { for (let n = 0; n < q; n++) [a, b] = [-b, a]; return [a, b, c]; }));
    const same = () => { for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) if (turned.some(t => t.every(([a, b, c]) => S.data[(y + b) * S.w + x + a] === c))) return true; return false; };
    const check = (what, act, ground, extra = {}) => {
      HERO.look.draw({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act, ...extra });
      S.each(c => { assert(colors.has(c), `${what}: 원본에 없는 색`); return c; }); assert(same(), `${what}: 얼굴이 가려지거나 바뀌었다`);
      assert(S.x0 > 1 && S.y0 > 1 && S.x1 < S.w - 2 && S.y1 < S.h - 2, `${what}: 도화지를 벗어났다`); if (ground) assert.equal(S.y1, S.oy - 1, `${what}: 발이 바닥에 없다`);
    };
    for (const name of Object.keys(HERO.look.clips)) if (!name.startsWith('cut')) assert(name === 'idle' || name === 'vault' || HERO_MOTIONS[name], `그림이 없는 동작 ${name}`);
    for (let i = 0; i < 8; i++) check(`idle ${i}`, { name: 'idle', time: (i + 0.5) / 8 }, true);
    for (const [name, m] of Object.entries(HERO_MOTIONS)) m.frames.forEach((f, i) => check(`${name} ${i}`, { name, time: m.gait ? (i + 0.5) / m.frames.length : (i + 0.5) / m.fps, duration: 1 }, !m.air && name !== 'dash' && !(name === 'run' && i % 4 === 3)));
    for (const name of ['guard', 'guardWalk', 'parry']) for (let stance = 0; stance < 4; stance++) for (const stanceTime of [0, 0.05, 1]) check(`${name} 자세 ${stance} ${stanceTime}`, { name, stance, stanceTime, time: 0.2 }, true);
    for (let q = 0; q < 4; q++) check(`공중제비 ${q}`, { name: 'vault' }, false, { spin: q * Math.PI / 2 });
  },
  '방어는 할 때마다 네 자세를 차례로 바꾸고, 패링에서 이어진 방어는 그 자세 그대로다'() {
    const p = make(), seen = []; for (let i = 0; i < 5; i++) { press('KeyK'); run(p, flat, 0.3); assert(p.guarding); seen.push(p.drawing.act.stance); Input.clear(); run(p, flat, 0.6); } assert.equal(seen.join(), '0,1,2,3,0');
    const { p: q, e } = newWorld(); q.facing = 1; press('KeyK'); run(q, flat, 0.3); const was = q.stance; q.takeHit({ ...tap(), dir: -1 }); assert(q.stance !== was, '막아 낼 때마다 바뀐다');
    const S = heroSheet, white = S.color('#fcf6f9'), pictures = new Set(); let blades = 0;
    for (const name of ['guard', 'guardWalk', 'parry']) for (let stance = 0; stance < 4; stance++) for (const stanceTime of [0, 0.05, 0.2, 0.8]) {
      HERO.look.draw({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act: { name, stance, stanceTime, time: 0.2, duration: 1 } }); let n = 0, sum = 0; S.each(c => { n++; if (c === white) blades++; sum = (sum * 31 + c + n) >>> 0; return c; }); assert(blades > 0); assert.equal(S.y1, S.oy - 1, `${name} ${stance}: 발`);
      if (name === 'guard' && stanceTime === 0.2) pictures.add(sum);
    }
    assert.equal(pictures.size, 4); assert(e);
    assert.equal(CHARACTER_DEFAULTS.guard.stances, 1);
  },
  '4연타는 모든 장에서 얼굴과 검 길이가 그대로이고, 검기는 판정이 닿는 곳까지 뻗는다'() {
    const S = heroSheet, head = HeroArt.get('head'), ground = S.oy - 1, face = [], held = HeroRig.held; let sword = null;
    for (let y = 14; y < 34; y++) for (let x = 20; x < 40; x++) { const c = head.data[(y - head.y) * head.w + x - head.x]; if (c) face.push([x - 20, y - 14, c]); }
    const views = [face, face.map(([a, b, c]) => [-a, b, c])], same = () => { for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) if (views.some(t => t.every(([a, b, c]) => S.data[(y + b) * S.w + x + a] === c))) return true; return false; };
    HeroRig.held = function (...args) { return sword = held.apply(this, args); };
    heroPictures.clear(); // 기억한 그림을 쓰면 검을 다시 그리지 않으므로, 여기서는 장마다 새로 그린다
    try {
      for (const a of PLAYER_COMBO) {
        const base = MOVESETS.sword.combo.find(x => x.id === a.id), phases = HERO_COMBO[a.id], count = Object.values(phases).flat().length;
        for (const k of ['windup', 'active', 'recovery', 'damage', 'stun', 'posture', 'hitStop', 'step']) if (a.id !== 'slash4') assert.equal(a[k], base[k], `${a.id}.${k}`);
        assert.equal(count, a.id === 'slash4' ? 17 : 8, a.id);
        for (const [phase, frames] of Object.entries(phases)) frames.forEach((f, i) => {
          HERO.look.draw({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act: { attack: a.id, phase, progress: (i + 0.5) / frames.length, grounded: true } });
          const what = `${a.id} ${phase} ${i}`; assert.equal(same(), !f.back, `${what}: 얼굴이 가려지거나 바뀌었다`); assert.equal(S.y1, ground, `${what}: 발`);
          const away = m => { let best = 0, far = 0; for (let n = 0; n < sword.length; n += 3) { const d = Math.hypot(sword[n] - sword[m], sword[n + 1] - sword[m + 1]); if (d > far) { far = d; best = n; } } return [best, far]; }, far = away(away(0)[0])[1]; assert(far > 74 && far < 86, `${what}: 검 길이 ${far}`);
        });
        const reach = side => Math.max(...Array.from({ length: 29 }, (_, i) => i / 28).map(t => Combat.pathAt(a, t)).map(w => side * (w.x + Math.sin(w.angle) * w.length)));
        const drawn = side => { let most = 0; for (const f of phases.active) { const { back, front } = HeroSlash.dots(f.fx); for (const list of [back, front]) for (let n = 0; n < list.length; n += 3) most = Math.max(most, side * list[n]); } return most; };
        for (const side of [1, -1]) if (reach(side) > 40) assert(drawn(side) > reach(side) - 6, `${a.id}: 검기가 판정보다 짧다 ${drawn(side)} ${reach(side)}`);
      }
    } finally { HeroRig.held = held; }
  },
  '스미어: 공격마다 두세 장만 몸을 늘이고, 얼굴은 끌지 않고, 원본의 색만 쓰고, 곧바로 원래 그림으로 돌아온다'() {
    const S = heroSheet, colors = new Set(HERO_ART.palette.split(' ').map(c => S.color('#' + c))), turned = HeroRig.turned; let heads = 0;
    HeroRig.turned = function (name, ...args) { if (name.startsWith('head')) heads++; return turned.call(this, name, ...args); };
    try {
      for (const [id, { windup, active, recovery }] of Object.entries(HERO_COMBO)) {
        const all = [...windup, ...active, ...recovery], smeared = all.filter(f => f.smear), first = all.indexOf(smeared[0]);
        assert(smeared.length >= 2 && smeared.length <= 3, `${id}: 스미어 ${smeared.length}장`); assert(all.slice(first, first + smeared.length).every(f => f.smear), `${id}: 이어진 장에만 쓴다`); assert(!all[all.length - 1].smear && !all[0].smear, id);
        for (const f of smeared) { HeroSmear.made.delete(f); const dots = HeroSmear.dots(f); assert(dots.length > 900, `${id}: 늘어난 몸이 보이지 않는다`); for (let i = 0; i < dots.length; i += 3) { assert(colors.has(dots[i + 2]), `${id}: 원본에 없는 색`); assert(dots[i + 1] < 0, `${id}: 땅속`); } }
      }
      assert.equal(heads, 0, '머리를 끌었다');
    } finally { HeroRig.turned = turned; }
  },
  '주인공은 팔다리나 무기를 잃은 모습, 다른 무기, 잔상도 그린다'() {
    const S = heroSheet, draw = extra => { HERO.look.draw({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act: { name: 'idle' }, ...extra }); let n = 0; S.each(c => { n++; return c; }); return n; };
    const whole = draw(), blade = S.color('#fcf6f9'), sees = c => { let found = false; S.each(v => { found ||= v === c; return v; }); return found; };
    draw(); assert(sees(blade) && !sees(S.color('#71d6f8')), '검은 하얗고 푸른 검은 없다'); assert(draw({ weapon: null }) < whole); assert(draw({ weapon: null }) < whole - 200, '빈손');
    draw({ missing: { leftArm: true } }); assert(sees(S.color('#a3262b')) && sees(blade), '한 팔로 검을 든다'); draw({ weapon: WEAPONS.schoolSword }); assert(sees(S.color(WEAPONS.schoolSword.look.blade)));
    draw({ tint: '#a9dcff' }); S.each(c => { assert.equal(c, S.color('#a9dcff')); return c; });
    const p = make(); press('KeyJ'); run(p, flat, 0.12); const { act } = p.drawing; assert.equal(act.attack, 'slash1'); assert.equal(act.phase, 'active'); assert(Number.isFinite(act.weapon.length));
  },
  '픽셀 그림은 모든 동작을 그리고, 발은 바닥에, 무기 끝은 판정 끝에 닿는다'() {
    const S = pixelSheet, near = (x, y) => { const q = S.at({ x, y }); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (S.has(Math.floor(q.x) + a, Math.floor(q.y) + b)) return true; return false; };
    for (const c of Object.values(Characters.all)) if (c !== HERO) for (const [name, clip] of Object.entries(c.look.clips)) for (const pose of clip.keys) {
      c.look.draw({}, 0, 0, 1, pose, { look: c.look, weapon: c.weapons[0].weapon, flow: { x: 300, y: 0, time: 1 } });
      assert(S.y1 - S.y0 > 15 && S.y1 <= S.oy + (pose.sword === undefined ? 200 : 60), `${c.id} ${name}`);
    }
    for (const type of Object.values(ENEMY_TYPES)) for (const attack of type.attacks) {
      const e = { type, arms: { held: type.weapon }, anim: { pose: type.clips[attack.clips.ready].keys[0], time: 0 }, weapon: attack.ready, facing: 1, flash: 0, state: 'attack', action: null };
      type.draw({}, 0, 0, e);
      assert(S.y1 >= S.oy - 3, `${type.id}의 발`);
      if (type.weapon === WEAPONS.bow) continue;
      const g = Combat.segment(e.weapon, { x: 0, y: 0 }, 1); S.spin = 0; assert(near(g.x2 / S.scale, g.y2 / S.scale), `${type.id} ${attack.name}의 무기 끝`);
    }
  },
  '적의 공격: 몸은 좁아지지 않고, 돌려베는 날은 사라지지 않고, 팔은 정한 만큼만 늘어난다'() {
    for (const type of Object.values(ENEMY_TYPES)) for (const [name, clip] of Object.entries(type.clips)) for (const key of clip.keys) assert(key.turn === undefined, `${type.id} ${name}의 turn`);
    const S = pixelSheet, seen = [], original = FoeMotion.arm;
    FoeMotion.arm = function (shoulder, target, bone, slide) { const a = original.call(this, shoulder, target, bone, slide); seen.push(a.bone / bone); return a; };
    const blit = S.blit;
    try {
      // 몸통의 폭: twist를 바꿔도 옷(cloth)의 가장 넓은 줄은 좁아지지 않는다
      const color = hex => S.color(hex), widest = hex => { const c = color(hex), rows = new Map(); S.each(v => v); for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) if (S.data[y * S.w + x] === c) { const r = rows.get(y) ?? [x, x]; r[1] = x; rows.set(y, r); } return Math.max(0, ...[...rows.values()].map(([a, b]) => b - a + 1)); };
      for (const [id, cloth] of [['swordsman', '#7d3f38'], ['gatekeeper', '#432a55'], ['demonKing', '#37334a']]) {
        const type = ENEMY_TYPES[id], e = new Enemy(type, { x: 0, y: 432 }), width = twist => { e.anim = { pose: { ...type.clips.idle.keys[0], twist }, time: 0 }; type.draw({}, 0, 0, e); return widest(cloth); };
        const stand = width(0);
        for (const twist of [-1, 1]) assert(width(twist) >= stand * 0.8, `${id} twist ${twist}`);
      }
      // 모든 공격을 처음부터 끝까지 그린다
      for (const type of Object.values(ENEMY_TYPES)) {
        if (type.id === 'parasiteTree') continue;
        for (const first of type.attacks) {
          const e = new Enemy(type, { x: 1400, y: 432 }), p = make(1400 - Math.max(90, first.range.min + 30), 432);
          e.facing = -1; e.update(DT, arena, p); e.startAttack(first, p);
          for (let i = 0; i < 900 && e.action; i++) {
            e.update(DT, arena, p);
            const a = e.action; if (!a || i % 3) continue;
            type.draw({}, 0, 0, e);
            const w = FoeMotion.weapon(e), { path } = a.attack;
            if (a.phase === 'active' && path[0].length * path[path.length - 1].length < 0) {
              const real = Combat.pathAt(a.attack, a.progress);
              assert(w.length >= 20, `${type.id} ${a.attack.name} 날이 짧다 ${w.length}`);
              assert(Math.abs(w.x + Math.sin(w.angle) * w.length - real.x - Math.sin(real.angle) * real.length) < 1e-6 && w.x === real.x, '가로 위치는 판정과 같다');
              for (const t of [0, 1]) { const q = FoeMotion.round(Combat.pathAt(a.attack, t), t, 200), r = Combat.pathAt(a.attack, t); assert(Math.abs(q.y + Math.cos(q.angle) * q.length - r.y - Math.cos(r.angle) * r.length) < 1e-6, '시작과 끝은 판정과 같다'); }
            }
          }
        }
      }
      assert(seen.length > 1000 && Math.max(...seen) <= FoeMotion.MOST + 0.01, `뼈 ${Math.max(...seen)}`);
    } finally { FoeMotion.arm = original; S.blit = blit; }
  },
  '적의 스미어: 휘두를 때만, 빠를수록 길게, 새 색 없이, 그린 것을 덮지 않는다'() {
    const S = pixelSheet, sweep = PixelSprite.prototype.sweep;
    const at = (type, attack, p) => { const e = new Enemy(type, { x: 0, y: 432 }); e.facing = 1; e.startAttack(attack); e.action.time = attack.windup + attack.active * p; e.weapon = e.action.weapon(type.rest); e.anim.play(attack.clips.strike, 0.001); e.anim.update(0.05); return e; };
    const gate = ENEMY_TYPES.gatekeeper, cleave = gate.attacks.find(a => a.id === 'bossCleave');
    for (const p of [0.05, 0.96]) assert(!FoeMotion.smear(at(gate, cleave, p)), '세 장면 밖');
    const e = at(gate, cleave, 0.5), m = FoeMotion.smear(e), slow = at(gate, { ...cleave, active: cleave.active * 3 }, 0.5);
    assert(m.lag > (FoeMotion.smear(slow)?.lag ?? 0), '빠를수록 길다');
    e.action.time = cleave.windup * 0.5; assert(!FoeMotion.smear(e), '준비 중에는 없다');
    const leap = gate.attacks.find(a => a.id === 'bossLeap'); // 여러 토막의 경로: 가장 빨리 움직이는 토막(내려찍기) 안에서 세 장면
    assert(!FoeMotion.smear(at(gate, leap, 0.15)) && !FoeMotion.smear(at(gate, leap, 0.5)) && FoeMotion.smear(at(gate, leap, 0.86)).blade === 1, '내려찍는 순간이 가장 크다');
    try {
      for (const type of Object.values(ENEMY_TYPES)) for (const attack of type.attacks) {
        if (attack.shot) continue;
        const foe = at(type, attack, 0.5), shot = () => { type.draw({}, 0, 0, foe); return S.data.slice(); };
        PixelSprite.prototype.sweep = () => {}; const bare = shot(), allowed = new Set(bare);
        PixelSprite.prototype.sweep = sweep; const full = shot(), again = shot(), ink = S.color('#0b0a12');
        assert.deepEqual([...full], [...again], '같은 상태는 같은 그림');
        for (const other of [0.2, 0.8]) { const o = at(type, attack, other); PixelSprite.prototype.sweep = () => {}; type.draw({}, 0, 0, o); S.data.forEach(c => allowed.add(c)); PixelSprite.prototype.sweep = sweep; }
        full.forEach((c, i) => {
          assert(!c || c === ink || allowed.has(c) || Object.values(type.weapon.look ?? {}).includes(c), `${type.id} ${attack.name} 새 색 ${c.toString(16)}`);
          if (bare[i] && bare[i] !== ink && attack.id !== 'treeSlam') assert.equal(c, bare[i], `${type.id} ${attack.name}: 그린 것을 덮었다`);
        });
      }
    } finally { PixelSprite.prototype.sweep = sweep; }
  },
  '음악은 정확히 되풀이되고, 스테이지와 보스에 따라 바뀌고, 보스가 절반 약해지면 편곡이 넘어간다'() {
    const [MusicPlayer, SOUNDTRACK, Soundtrack, Tape] = vm.runInContext('[MusicPlayer, SOUNDTRACK, Soundtrack, Tape]', world), saved = {};
    for (const [id, t] of Object.entries(SOUNDTRACK)) {
      assert(t.length > 0 && t.pad >= 1 && t.volume > 0 && t.volume <= 1 && (t.enter ?? 0) < t.length, id);
      t.layers.forEach(src => assert(fs.existsSync(path.join(root, src)), `${id}의 음원 ${src}`));
    }
    const param = () => ({ value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }), context = { currentTime: 0, destination: {}, createGain: () => ({ gain: param(), connect() {}, disconnect() {} }) };
    const volume = new Volume({ getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }), m = new MusicPlayer(SOUNDTRACK, volume);
    const opened = []; m.open = () => { if (m.context && m.track) opened.push(m.name); m.tape = m.track && { closed: 0, close() { this.closed++; }, out: { to() {} }, intensity(i, s) { this.at = [i, s]; } }; };
    const boss = { type: {}, anatomy: { vitality: 1 } }, stage = { locked: false, boss };
    m.unlock(context); assert.equal(m.level, 0, '타이틀에서는 조용하다');
    const go = () => { Soundtrack.follow(m, stage); return m.name; };
    assert.equal(go(), 'street'); go(); go(); assert.deepEqual(opened, ['street'], '같은 곡을 다시 틀지 않는다');
    stage.locked = true; assert.equal(go(), 'street', '곡이 없는 보스는 스테이지의 곡이 이어진다');
    const old = m.tape; boss.type.music = 'demonKing'; assert.equal(go(), 'demonKing'); assert.equal(old.closed, 1); assert.equal(m.stage, 0);
    boss.anatomy.vitality = 0.51; go(); assert.equal(m.stage, 0);
    boss.anatomy.vitality = 0.5; go(); assert.equal(m.stage, 1); assert.deepEqual([...m.tape.at], [1, SOUNDTRACK.demonKing.blend]);
    boss.anatomy.vitality = 1; go(); assert.equal(m.stage, 0, '회귀하면 처음 편곡으로'); assert.equal(opened.length, 2, '곡은 끊기지 않는다');
    stage.locked = false; stage.music = null; assert.equal(go(), null); assert.equal(m.level, 0);
    stage.music = 'street'; go(); m.dim(true); assert(m.level > 0 && m.level < SOUNDTRACK.street.volume);
    m.dim(false); volume.set('sfx', 0); assert.equal(m.level, SOUNDTRACK.street.volume, '효과음은 음악과 상관없다');
    volume.set('bgm', 50); assert.equal(m.level, SOUNDTRACK.street.volume / 4); volume.set('master', 50); assert.equal(m.level, SOUNDTRACK.street.volume / 16);
    volume.set('bgm', 0); assert.equal(m.level, 0);
    stage.music = null; Soundtrack.follow(m, stage, true); assert.equal(m.name, 'street', '설정에서는 곡이 없는 곳에서도 흐른다'); assert.equal(go(), null);
    const tape = new Tape(context, SOUNDTRACK.demonKing, () => new Promise(() => {}), () => {});
    tape.intensity(1, 8); context.currentTime = 4; assert.deepEqual(tape.layers.map(l => l.mix.value).join(), '0.5,0.5', '절반쯤 넘어가면 두 편곡이 반씩');
  },

  '데모: 왕성, 옥상, 부산이 차례로 이어지고, 장면은 저절로 끝나거나 건너뛸 수 있다'() {
    const order = []; for (let id = PROLOGUE; id; id = CHAPTERS[id].next) order.push(id); assert.equal(order.join(), 'castle,rooftop,busan'); assert(SCENES.end.title === '계속...' && SCENES.end.hold);
    for (const c of Object.values(CHAPTERS)) { const map = c.build(), at = map.find('P'); assert(map.isSolid(at.col, at.row + 1), '땅 위에서 시작한다'); assert(SCENES[c.intro] && SCENES[c.done]); if (c.hero) assert(Characters.get(c.hero)); if (c.view) assert(KINGDOM[c.view]); }
    for (const [name, scene] of Object.entries(SCENES)) {
      for (const [, cue] of scene.cues ?? []) assert(SOUNDS[cue], cue); for (const [from, to] of scene.lines ?? []) assert(to - from >= 2.5 && to <= scene.seconds + 0.01, `${name} 읽을 시간`);
      const c = new Cinema(), p = make(600); p.calm = true; let done = 0; c.play(name, () => done++); for (let t = 0; t < scene.seconds + 0.1 && c.active; t += DT) { c.update(DT, p, flat); Input.endStep(); }
      if (scene.hold) { assert(c.active && c.waiting); c.skip(); } assert.equal(done, 1, name); assert(!p.dead && p.grounded && !Input.down.KeyD);
      const s = new Cinema(); let skipped = 0; s.play(name, () => skipped++); s.update(DT, p, flat); s.skip(); assert.equal(skipped, scene.hold ? 0 : 1, '마지막 글은 읽은 뒤에만 넘어간다'); }
    const c = new Cinema(), p = make(600); p.calm = true; c.play('rift'); for (let t = 0; t < 9; t += DT) { c.update(DT, p, flat); Input.endStep(); } const gap = Math.abs(c.gate.x - p.origin.x); assert(gap > 90 && gap < 260, `틈새는 눈앞에 ${gap}`); assert.equal(Math.sign(c.gate.x - p.origin.x), p.facing);
    c.play('homecoming'); for (let t = 0; t < 8; t += DT) c.update(DT, p, flat); assert(c.smiling && c.line.text.includes('드디어 돌아왔다')); for (let t = 0; t < 10; t += DT) c.update(DT, p, flat); assert(!c.smiling && c.value('veil') === 0, '부산을 보면 웃음이 사라진다');
  },
  '마왕전: 공격, 방어, 패링, 위빙, 저장, 회귀를 차례로 떠올리고, 막혀도 넘어가며, 배우는 동안 마왕은 쓰러지지 않는다'() {
    assert.equal(LESSONS.map(l => l.id).join(), 'move,attack,guard,parry,weave,save,recall'); for (const l of LESSONS) for (const a of l.foe.attacks) assert(l.id === 'weave' ? a.canGuard === false : a.canGuard !== false, l.id);
    const begin = () => { const map = CHAPTERS.castle.build(), foes = Stage.spawn(map), stage = new Stage(map, foes); stage.rouse(); const p = make(stageX(stage) + 96, 13 * TILE, Characters.get('hero')); let finished = 0; const coach = new Tutorial(stage, p, () => finished++); stage.start?.(0); p.grounded = true; for (let t = 0; t < 6; t += DT) { stage.update(DT, p); foes[0].update(DT, map, p); coach.update(DT); } return { foes, coach, p, map, stage, done: () => finished }; }, stageX = s => s.fights[0].gate.x;
    const a = begin(); assert(a.coach.active, '문을 지나면 시작한다'); assert(a.foes[0].state !== 'attack', '첫 가르침에서는 공격하지 않는다'); assert.equal(a.p.anatomy.unhurt, true);
    a.foes[0].anatomy.parts.torso.left = 1; a.coach.update(DT); assert(a.foes[0].anatomy.parts.torso.left >= a.foes[0].anatomy.parts.torso.max * LESSON_FLOOR);
    assert.equal(a.coach.lesson.id, 'move'); for (let i = 0; i < 100; i++) a.coach.update(DT); assert.equal(a.coach.rest, 0, '서 있으면 해낸 것이 아니다'); a.p.x += 400; a.coach.update(DT); assert.equal(a.coach.rest, 0, '순간이동은 걸은 것이 아니다');
    for (let i = 0; i < 158; i++) { a.p.x -= 1; a.coach.update(DT); } assert.equal(a.coach.rest, 0); for (let i = 0; i < 4; i++) { a.p.x -= 1; a.coach.update(DT); } assert(a.coach.rest > 0, '160px 움직이면 해낸 것'); for (let t = 0; t < 1.5; t += DT) a.coach.update(DT);
    for (const l of LESSONS.slice(1)) { assert.equal(a.coach.lesson, l); a.coach.note('dash'); assert.equal(a.coach.count, 0); for (let i = 0; i < l.times; i++) a.coach.note(l.on[0]); for (let t = 0; t < 1.5; t += DT) a.coach.update(DT); } assert.equal(a.done(), 1); assert.equal(a.foes[0].lesson, null, '이제 마왕은 온 힘으로 싸운다');
    const b = begin(); for (let t = 0; t < (PATIENCE + 1) * LESSONS.length; t += 0.05) b.coach.update(0.05); assert.equal(b.done(), 1, '아무도 여기서 막히지 않는다');
  },
  '프롤로그: 마왕이 선 채로 시작해 찌르기에 쓰러지고, 3807번째 글 뒤에 같은 자리에서 다시 시작한다. 장면마다 건너뛸 수 있다'() {
    const castle = CHAPTERS.castle; assert.equal(castle.intro, 'doom'); assert.equal(SCENES.doom.then, 'count'); assert.equal(SCENES.count.reload, 'again'); assert(!SCENES.again.then && !SCENES.again.reload && !SCENES.opening);
    assert.equal(SCENES.count.title, '...3807번째 회귀'); assert(!SCENES.count.hold && !SCENES.doom.lines && SCENES.again.lines[0][2] === '……다시, 여기다.');
    const begin = () => { const map = castle.build(), world = new CollisionWorld([map]), foes = Stage.spawn(map), stage = new Stage(map, foes); stage.rouse(); world.add(stage); const at = map.find('P'), p = make((at.col + 0.5) * TILE, (at.row + 1) * TILE, Characters.get('hero')); return { map, world, foes, stage, p, boss: foes[0] }; };
    const a = begin(); assert(!a.boss.dormant && !a.boss.absent, '처음부터 서 있다'); assert.equal(a.boss.facing, -1); assert(a.p.origin.x < a.boss.origin.x && a.p.origin.x > a.stage.gate.x + 40, '문 안쪽에서 마주 선다');
    const reg = new Regression(a.p, a.foes, [a.stage]); reg.restart(); assert(!a.boss.dormant, '처음부터 다시 해도 서 있다'); a.boss.dormant = true; reg.regress(); assert(!a.boss.dormant, '회귀해도 서 있다');
    const names = [], saved = Events.handlers; Events.handlers = [n => names.push(n)];
    try {
      const c = new Cinema(), x = a.boss.origin.x; let done = 0, fell = null; a.p.calm = true; c.play('doom', () => done++, a.boss);
      for (let t = 0; t < SCENES.doom.seconds + 0.1 && c.active; t += DT) { c.update(DT, a.p, a.world); if (c.time < SCENES.doom.strike.at) assert(a.boss.origin.x === x && !a.boss.action && !a.p.dead, '때가 되기 전에는 서로 바라본다'); if (!fell && a.p.dead) fell = { time: c.time, attack: a.boss.action?.attack.id, phase: a.boss.action?.phase }; Input.endStep(); }
      assert.equal(done, 1); assert(c.struck > 0 && a.boss.facing === 1 && a.boss.origin.x - a.p.origin.x > 220, `마왕은 등을 돌려 멀어진다 ${a.boss.origin.x - a.p.origin.x}`); assert(SCENES.doom.seconds <= 11); assert(fell && fell.time > 5.5 && fell.time < 6, `칼이 닿는 때 ${fell?.time}`); assert.equal(fell.attack, 'demonThrust'); assert.equal(fell.phase, 'active');
      assert(names.includes('doomHit')); for (const n of ['death', 'hurt', 'experienced', 'sever', 'bossStart']) assert(!names.includes(n), `기록에 남지 않는다: ${n}`);
      const rec = new PlayRecord(); names.forEach(n => rec.note(n)); assert(!rec.counts.death && !rec.counts.hurt);
      const s = new Cinema(); s.play('doom', () => {}, begin().boss); s.skip(); assert(!s.active, '쓰러지기 전에도 건너뛴다');
    } finally { Events.handlers = saved; }
    const b = begin(), c = new Cinema(); b.p.calm = true; c.play('again', () => {}, b.boss); for (let t = 0; t < 3.1 && c.active; t += DT) { c.update(DT, b.p, b.world); Input.endStep(); }
    assert(!c.active && !b.p.dead && b.p.anatomy.unhurt && b.p.grounded); const coach = new Tutorial(b.stage, b.p); b.stage.update(DT, b.p); coach.update(DT);
    assert(b.stage.locked && !b.stage.scene, '등장 장면 없이 바로 보스전'); assert(coach.active && coach.lesson.id === 'move'); const at = b.boss.origin.x; for (let t = 0; t < 3; t += DT) { b.boss.update(DT, b.world, b.p); coach.update(DT); } assert.equal(b.boss.origin.x, at, '거리를 재는 동안 마왕은 다가오지 않는다');
  },
  '걷기: 싸우지 않는 곳에서는 150 아래로 걷고, 보스전과 덤비는 적 앞에서는 기존 속도로 달린다'() {
    const go = calm => { const p = make(100); p.calm = calm; press(KEYS.right[0]); run(p, flat, 0.6); const out = { vx: p.vx, clip: p.anim.name, p }; Input.clear(); return out; };
    const walk = go(true), dash = go(false); assert(walk.vx > 100 && walk.vx <= 150, `걷기 ${walk.vx}`); assert.equal(walk.clip, 'walk'); assert.equal(dash.vx, HERO.move?.speed ?? dash.p.character.move.speed); assert.equal(dash.clip, 'run');
    const hop = make(100); hop.calm = true; press(KEYS.right[0]); press('Space'); let top = 0, air = 0; run(hop, flat, 0.6, q => { if (!q.grounded) { air++; top = Math.max(top, Math.abs(q.vx)); } }); Input.clear(); assert(air > 30 && top > 100 && top <= 150, `걷는 곳에서는 공중에서도 빨라지지 않는다 ${top}`);
    run(walk.p, flat, 0.05); assert.notEqual(walk.p.anim.name, 'skid', '걷다가 설 때는 미끄러지지 않는다');
    const at = col => ({ origin: { x: (col + 0.5) * TILE, y: 0 } }), open = { locked: false }, foe = state => [{ state, absent: false }];
    assert(calmPlace(CHAPTERS.rooftop, at(40), open, []) && calmPlace(CHAPTERS.busan, at(0), open, foe('idle')) && calmPlace(CHAPTERS.busan, at(22), open, foe('dead')));
    assert(!calmPlace(CHAPTERS.busan, at(23), open, []) && !calmPlace(CHAPTERS.castle, at(33), open, []));
    assert(!calmPlace(CHAPTERS.rooftop, at(2), { locked: true }, []), '보스전'); assert(!calmPlace(CHAPTERS.busan, at(5), open, foe('chase')), '덤비는 적');
    const busan = CHAPTERS.busan.build(); assert(Stage.spawn(busan).every(e => e.spawn.x / TILE > 40), '첫 거리에는 적이 없다');
  },
  '포탈과 시간의 틈새는 점으로만 그리고, 열린 만큼 보인다'() {
    const draw = (kind, open) => { let dots = 0; const ctx = new Proxy({ fillRect: (x, y, w, h) => { assert([x, y, w, h].every(Number.isFinite), kind); dots++; } }, { get: (o, k) => { if (['stroke', 'arc', 'ellipse', 'createRadialGradient', 'createLinearGradient'].includes(k)) throw Error(`${kind} ${k}`); return o[k] ?? (() => {}); }, set: () => true }); Gates[kind](ctx, 400, 400, open, 3.3); return dots; };
    const was = Brush.blocky; Brush.blocky = true; for (const kind of ['portal', 'rift']) { assert.equal(draw(kind, 0), 0); assert(draw(kind, 1) > draw(kind, 0.3) && draw(kind, 0.3) > 0, kind); } Brush.blocky = was;
  },
  '용사: 회귀자와 같은 몸과 얼굴에 갑옷만 다르고, 고를 수 있는 캐릭터 목록에는 나오지 않는다'() {
    const h = Characters.get('hero'); assert.equal(h.weapons[0].moveset, HERO.weapons[0].moveset); assert.equal(h.specialAbility.regression, HERO.specialAbility.regression); assert(h.secret || h.story);
    assert(!Object.keys(HERO_ARMOR).some(k => /helm|face|head/i.test(k)), '투구는 없다'); assert(Object.values(h.physique?.armor ?? {}).length > 0 && !h.physique.armor.head, '머리에는 아무것도 쓰지 않는다');
  },
};

Object.assign(tests, {
  '기억해 둔 주인공 그림은 새로 그린 그림과 점 하나까지 같다'() {
    const S = heroSheet, picture = () => JSON.stringify([S.x0, S.x1, S.y0, S.y1, Array.from(S.keep().dots)]), draw = (act, extra = {}) => { drawPixelHero({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act, ...extra }); return picture(); };
    const acts = [{ name: 'idle', time: 0.3 }, { name: 'run', time: 0.2, duration: 0.5 }, { name: 'guard', stance: 2, stanceTime: 1, time: 1 }, { name: 'stand', sway: 0.2 },
      { attack: 'slash4', phase: 'active', progress: 0.5, grounded: true }, { attack: 'slash1', phase: 'active', progress: 0.5, grounded: false }, { name: 'jump', time: 0.1 }];
    for (const extra of [{}, { missing: { leftArm: true } }, { weapon: WEAPONS.schoolSword }, { weapon: null }]) {
      heroPictures.clear();
      const fresh = acts.map(a => { const first = draw(a, extra); heroPictures.clear(); assert.equal(draw(a, extra), first); return first; });
      acts.forEach(a => draw(a, extra)); const size = heroPictures.size;
      acts.forEach((a, i) => assert.equal(draw(a, extra), fresh[i], JSON.stringify([a, extra])));
      assert.equal(heroPictures.size, size, '두 번째에는 새로 만들지 않는다');
    }
    const whole = draw(acts[3]); assert.notEqual(draw(acts[3], { missing: { leftArm: true } }), whole);
    draw(acts[3], { tint: '#a9dcff' }); assert.equal(draw(acts[3]), whole, '색을 입혀도 기억한 원본은 그대로다');
  },
  '갈아입은 옷과 도는 그림은 기억하지 않고, 기억은 정해진 수를 넘지 않는다'() {
    heroPictures.clear(); const act = { name: 'run', time: 0.1, duration: 0.5 };
    Characters.get('hero').look.draw({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act }); drawPixelHero({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act: { name: 'vault' }, spin: 1.6 }); assert.equal(heroPictures.size, 0);
    for (let i = 0; i <= HERO_PICTURES + 20; i++) drawPixelHero({}, 0, 0, 1, {}, { weapon: WEAPONS.longsword, act: { name: 'stand', sway: i / 18 } });
    assert.equal(heroPictures.size, HERO_PICTURES); heroPictures.clear();
  },
  '회귀자의 4타는 1~3타보다 히트스톱, 흔들림, 경직이 모두 크다'() {
    const [a, b, c, d] = PLAYER_COMBO, last = HitFeel.of(d), stop = x => x.hitStop * x.punch, physique = { recoverySpeed: 1 }, stun = x => stunTime({ attack: x }, { fractured: false }, physique);
    for (const x of [a, b, c]) { const f = HitFeel.of(x); assert.equal(f.punch, 1); assert(stop(last) > stop(f) && last.shake > f.shake && stun(d) > stun(x), x.id); }
    assert.equal(last.punch, 1.4); assert(stun(d) > HIT_STUN.heavy && stunTime({ attack: d }, { fractured: true }, physique) >= stun(d), '뼈가 부러져도 경직이 짧아지지 않는다');
  },
  '히트스톱은 남은 멈춤을 줄일 수 있다'() {
    const h = new HitStop(); h.start(0.15); h.release(); assert.equal(h.left, 0.02); h.release(0.1); assert.equal(h.left, 0.02); h.tick(0.03); assert(!h.active); h.release(); assert(!h.active);
  },
  '공격을 끊을 수 없는 동안 0.1초 먼저 누른 회피가 살아 있다'() {
    const p = make(); press('KeyJ'); run(p, flat, DT); const { attack } = p.action, opens = attack.windup + attack.active + attack.recovery; // 회피 취소가 없는 공격으로 바꿔 끝날 때까지 기다리게 한다
    p.action.attack = { ...attack, cancel: {} }; run(p, flat, opens - p.action.time - 0.1); assert(p.action, '아직 휘두르는 중');
    Input.clear(); tapKey('KeyL'); let dodged = false; run(p, flat, 0.16, q => { dodged ||= q.dashing; }); assert(dodged);
  },
  '화살은 전투 회귀 뒤에도 쏜 적의 몸 상태를 본다'() {
    const archer = new Enemy(ENEMY_TYPES.archer, { x: 600, y: 432 }), p = make(200), r = new Regression(p, [archer]);
    const shot = new Projectile({ x: 500, y: 390, shooter: archer, attack: ENEMY_TYPES.archer.attacks.find(x => x.shot), aim: { vx: -300, vy: 0 } });
    r.keep([shot]); const [back] = r.recall(); assert.equal(back.anatomy, archer.anatomy);
  },
});

// 일부만: node tests/run.js 출혈 (이름에 들어 있는 글자)   나눠서: node tests/run.js 1/4
let failed = 0;
const [, , pick = ''] = process.argv, shard = pick.match(/^(\d+)\/(\d+)$/);
Object.keys(tests).forEach((name, i) => { if (shard ? i % shard[2] !== shard[1] - 1 : !name.includes(pick)) delete tests[name]; });
for (const [name, test] of Object.entries(tests)) {
  try { test(); console.log('통과  ' + name); } catch (e) { failed++; console.log('실패  ' + name + '\n      ' + e.message); }
}
console.log(`\n${Object.keys(tests).length - failed}/${Object.keys(tests).length} 통과`);
process.exit(failed ? 1 : 0);
