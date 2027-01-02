// 스테이지를 처음부터 끝까지 플레이하는 로봇. 걸리는 시간, 죽는 곳, 쓰는 기술을 재서 균형을 맞출 때 쓴다.
// 실행: node tests/playtest-bot.js [판 수] [캐릭터]   데모 전체의 길이: node tests/playtest-bot.js demo [판 수]     화면이 없으므로 '재미'가 아니라 '수치'만 알 수 있다
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1]).filter(f => !/main|title|hud|inventory|feedback|scenery|sound|pixel\/ui|prologue\/(kingdom|gates|screen)/.test(f));
const box = vm.createContext({ console });
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f });
const G = vm.runInContext('({ CHAPTERS, SCENES, calmPlace, Tutorial, rememberDemon, Input, PlayerEngine, Characters, KEYS, Stage, buildLevel, TILE, CollisionWorld, Regression, AttackLearning, LearningSystem, LEARNING_STAGES, LEARNING, SlowMotion, ENEMY_TYPES, Events, Projectile, PlayRecord, updateEnemies, resolveBattle, Combat, Enemy, TileMap, MOVESETS, ATTACKS, Damage, WeaponPhysics, Anatomy })', box);
const DT = 1 / 120;

// skill: miss 박자를 놓칠 확률, 모르는 공격일수록 자주 놓친다. style: parry, weave, mix, guard, mash
function play({ seed = 1, miss = 0.35, style = 'mix', limit = 1800, character = 'regressor', only = null, tune, chapter = 'busan' } = {}) {
  let r = seed * 7919 % 2147483647; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  const { Input, Combat } = G, tap = k => { Input.pressed[k] = true; };
  Input.clear(); const down = Input.down; G.Events.handlers.length = 0;
  const place = G.CHAPTERS[chapter]; character = place.hero ?? character;
  const level = place.build(), world = new G.CollisionWorld([level], level.height + 120), start = level.find('P');
  const c = G.Characters.get(character), p = new G.PlayerEngine({ x: (start.col + 0.5) * G.TILE, y: (start.row + 1) * G.TILE }, c, G.KEYS);
  let enemies = G.Stage.spawn(level); if (only) enemies = enemies.filter(e => e.type.id === only || e.type.boss);
  const stage = new G.Stage(level, enemies); world.add(stage); if (place.awake) stage.rouse();
  const learning = new G.AttackLearning(null, 'x', G.LEARNING_STAGES), slow = new G.SlowMotion(), sys = new G.LearningSystem(learning, slow, G.ENEMY_TYPES, () => p.has('learning'));
  if (place.hero) G.rememberDemon(learning); const coach = level.find('M') ? new G.Tutorial(stage, p, () => G.rememberDemon(learning, 10)) : null, lessons = {};
  const exit = level.find('O'), reg = new G.Regression(p, enemies, [stage]), rec = new G.PlayRecord(), deaths = {}, places = {}; let shots = [], real = 0, wait = 0;
  G.Events.on((n, d) => { rec.note(n); coach?.note(n);
    if (n === 'shoot') shots.push(new G.Projectile(d));
    if (n === 'experienced') sys.experience(d.enemyType, d.attack);
    if (n === 'death') { const k = d.enemyType ? d.enemyType.id + '_' + d.attack.id : '?'; deaths[k] = (deaths[k] ?? 0) + 1; if (d.attack) sys.experience(d.enemyType, d.attack, G.LEARNING.death - (d.bled ? 0 : 1)); const s = Math.floor(p.x / 960) + 1; places[s] = (places[s] ?? 0) + 1; } });
  const plan = new WeakMap(); let idle = 0, best = 0, stall = 0, bossStart = 0, bossWins = [], calm = 0;
  for (let t = 0; t < limit && !stage.cleared && !(exit && p.x > (exit.col + 0.5) * G.TILE); t += DT) {
    for (const k of ['KeyA', 'KeyD', 'KeyK']) down[k] = false;
    const threats = [...enemies.filter(e => e.action && e.action.phase !== 'recovery'), ...shots.filter(s => s.flying)], ox = p.origin.x;
    let acting = false;
    if (coach?.active) { const { id } = coach.lesson; lessons[id] = (lessons[id] ?? 0) + DT; if (!coach.rest && coach.time > 1.5 && p.grounded && !p.action) { if (id === 'save') { reg.save(); G.Events.emit('save'); } if (id === 'recall') { reg.regress(); G.Events.emit('recalled'); } } }
    for (const e of threats) {
      const a = e.action, d = Combat.timeToHit(e, p, 0.3); if (d === null) continue;
      if (!plan.has(a)) { const known = learning.level(G.AttackLearning.keyOf(e.type, a.attack)), m = miss * (p.has('learning') ? Math.max(0.3, 1 - known * 0.08) : 0.8);
        const want = style === 'mix' ? (rnd() < 0.5 ? 'parry' : 'weave') : style;
        plan.set(a, { how: a.attack.canParry === false && want !== 'mash' ? 'weave' : want, lead: rnd() < m ? (rnd() < 0.5 ? 0.29 : -1) : 0.05 + rnd() * 0.07 }); }
      const { how, lead } = plan.get(a), side = Math.sign(e.origin.x - ox) || 1;
      if (how === 'mash') continue;
      acting = true;
      if (how === 'guard') { if (p.facing !== side) down[side > 0 ? 'KeyD' : 'KeyA'] = true; down.KeyK = true; }
      else if (d <= lead && !a.answered) { a.answered = true; if (how === 'parry') { down[side > 0 ? 'KeyD' : 'KeyA'] = true; tap('KeyK'); } else tap('KeyL'); }
    }
    const foes = enemies.filter(e => e.state !== 'dead' && e.state !== 'idle' && !e.absent && Math.abs(e.y + e.h - p.y - p.h) < 60 && (e.type.boss || e.origin.x > ox - 170)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)), foe = foes[0];
    const busy = threats.length > 0; idle = foe && !busy && !p.action ? idle + DT : busy ? 0 : idle; if (idle > 3) idle = 0; // 상대가 가만히 있으면 먼저 친다
    if (style === 'mash' && foe && Math.abs(foe.origin.x - ox) < 300) { const gap = foe.origin.x - ox; if (Math.abs(gap) > 80) down[gap > 0 ? 'KeyD' : 'KeyA'] = true; tap('KeyJ'); acting = true; }
    if (!acting && foe && Math.abs(foe.origin.x - ox) < 520) {
      const gap = foe.origin.x - ox, d = Math.abs(gap), to = gap > 0 ? 'KeyD' : 'KeyA', away = gap > 0 ? 'KeyA' : 'KeyD';
      const open = idle > 1.5 ? 0.6 : foe.action?.phase === 'recovery' ? foe.action.remaining : foe.state === 'stagger' ? foe.timer : foe.type.id === 'archer' ? 0.5 : 0;
      const far = foe.type.boss ? 170 : 130;
      if (open > 0.28 && (!busy || foes.length === 1)) { if (d > 92) { down[to] = true; if (d > 200) tap('KeyL'); } else if (!p.action || p.action.phase === 'recovery') { if (p.facing !== Math.sign(gap)) down[to] = true; tap('KeyJ'); } }
      else if (!p.action) { if (d < far - 25) down[away] = true; else if (d > far + 40) down[to] = true; }
      calm = 0;
    } else if (!acting && !p.dead) { // 앞으로 나아간다. 사람처럼 가끔 멈춰 둘러본다
      calm += DT;
      if (wait > 0) wait -= DT; else { down.KeyD = true; if (rnd() < DT * 0.12) wait = rnd() * 1.6; }
      const col = Math.floor((p.x + p.w + 14) / G.TILE), feet = Math.floor((p.y + p.h - 1) / G.TILE);
      const gap = ![1, 2, 3, 4, 5, 6, 7, 8, 9].some(k => level.isSolid(col, feet + k) || level.isPlatform(col, feet + k));
      if (p.grounded && down.KeyD && (level.isSolid(col, feet) || gap)) down.Space = Input.pressed.Space = true; else if (p.grounded) down.Space = false;
      if (!p.grounded) down.KeyD = true;
    }
    if (p.grounded && p.contacts.wall && p.inputDir === p.contacts.wall.side) down.Space = Input.pressed.Space = true; // 벽에 막히면 뛴다
    if (p.x > best + 200) { best = p.x; stall = 0; } else if ((stall += DT) > 900) break; // 15분 동안 나아가지 못하면 그만둔다
    p.calm = G.calmPlace(place, p, stage, enemies);
    if (stage.scene) Input.ignored(() => p.update(DT, world)); else p.update(DT, world); // 보스가 나타나는 동안에는 main.js처럼 조작이 듣지 않는다
    G.updateEnemies(DT, world, p, enemies); shots.forEach(s => s.update(DT, world)); shots = shots.filter(s => !s.gone);
    const was = stage.fight; rec.update(DT, stage.locked);
    if (stage.update(DT, p) && p.has('regression')) reg.save();
    if (stage.fight > was) bossStart = t; if (stage.fighting && stage.boss.state === 'dead' && bossWins.length <= stage.fight) bossWins[stage.fight] = t - bossStart;
    slow.tick(DT); sys.update([...enemies, ...shots], p); G.resolveBattle(p, enemies, shots);
    real += DT; coach?.update(DT);
    if (p.y > world.bottom || p.deadTime > (p.has('regression') ? 1.1 : 2.6)) { if (p.y > world.bottom) places.pit = (places.pit ?? 0) + 1; reg.regress(); shots = []; }
    Input.endStep();
  }
  return { cleared: stage.cleared || !!exit, lessons, time: real, bossWins, x: p.x / 960, rec, deaths, places, levels: learning.levels, p, enemies };
}
// 데모 전체: 장마다 플레이한 시간과 연출의 길이를 더한다
function demo(o) {
  const parts = {}; let time = 0, cleared = true;
  for (const [name, c] of Object.entries(G.CHAPTERS)) { const run = play({ ...o, chapter: name }), intro = n => n ? G.SCENES[n].seconds + intro(G.SCENES[n].then ?? G.SCENES[n].reload) : 0, scenes = intro(c.intro) + G.SCENES[c.done].seconds; parts[name] = +(run.time / 60).toFixed(1); parts[name + ' 연출'] = +(scenes / 60).toFixed(1); time += run.time + scenes; cleared &&= run.cleared; }
  return { time, cleared, parts };
}
module.exports = { play, demo, G };
if (require.main === module && process.argv[2] === 'demo') {
  for (const miss of [0.1, 0.35, 0.6]) for (let seed = 1; seed <= Number(process.argv[3] ?? 2); seed++) { const d = demo({ seed, miss }); console.log(`놓침 ${miss * 100}% #${seed}: ${d.cleared ? '완주' : '실패'} ${(d.time / 60).toFixed(1)}분`, JSON.stringify(d.parts)); }
} else if (require.main === module) {
  const n = Number(process.argv[2] ?? 6), character = process.argv[3] ?? 'regressor', mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  for (const [name, o] of [['능숙(놓침 10%)', { miss: 0.1 }], ['보통(35%)', { miss: 0.35 }], ['초보(60%)', { miss: 0.6 }], ['패링만', { style: 'parry' }], ['위빙만', { style: 'weave' }], ['방어만', { style: 'guard' }], ['공격 연타', { style: 'mash', limit: 600 }]]) {
    const all = Array.from({ length: n }, (_, i) => play({ seed: i + 1, character, ...o })), sum = k => all.reduce((out, a) => { for (const [x, v] of Object.entries(a[k])) out[x] = +((out[x] ?? 0) + v / n).toFixed(1); return out; }, {});
    const counts = all.reduce((out, a) => { for (const [x, v] of Object.entries(a.rec.counts)) out[x] = +((out[x] ?? 0) + v / n).toFixed(1); return out; }, {});
    console.log(`\n${name}: 완주 ${all.filter(a => a.cleared).length}/${n}, 평균 ${(mean(all.map(a => a.time)) / 60).toFixed(1)}분, 멈춘 구역 ${all.map(a => (a.x + 1).toFixed(1)).join()}, 보스 도전 ${mean(all.map(a => a.rec.bossTries)).toFixed(1)}번, 이긴 판 ${[0, 1].map(i => mean(all.map(a => a.bossWins[i]).filter(Boolean)).toFixed(0) + '초').join(' / ')}`);
    console.log('  구역별 죽음', JSON.stringify(sum('places')), '\n  원인', JSON.stringify(sum('deaths')), '\n  기록', JSON.stringify(counts));
  }
}
