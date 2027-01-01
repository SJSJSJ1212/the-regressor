// 게임 조립: 엔진 부품과 회귀자 콘텐츠를 연결한다
const VIEW_W = 1280, VIEW_H = 720; // 게임 안의 화면 크기. 실제 창 크기에 맞춰 확대/축소된다
const $ = id => document.getElementById(id);
const screen2d = $('screen').getContext('2d');
// 픽셀 스타일은 1280x720 도화지에 그린 뒤 화면 크기에 맞춰 붙인다. 기존 그림은 화면에 바로 그린다
const pixelScreen = Object.assign(document.createElement('canvas'), { width: VIEW_W, height: VIEW_H }), pixel2d = pixelScreen.getContext('2d');
let canvas = $('screen'), ctx = screen2d; // 지금 그리는 도화지. applyStyle이 정한다

const level = buildLevel();
const markPoint = mark => { const t = level.find(mark); return { x: (t.col + 0.5) * TILE, y: (t.row + 1) * TILE }; };
const deathTime = () => player.has('regression') ? 1.1 : 2.6; // 쓰러진 뒤 다시 시작할 때까지(초)
let anchoring = false; // 이번 계산이 끝나면 전투 스냅샷을 남긴다
let recalling = false; // 이번 계산이 끝나면 전투 스냅샷으로 돌아간다
const world = new CollisionWorld([level], level.height + 120); // 이동 발판 같은 지형은 world.add()로 추가한다
const RECALL = { hold: 0.16, fade: 0.32 }; // 전투 회귀: 어두운 채 멈춰 있는 시간, 다시 밝아지는 시간(초)
const STARTER = 'regressor';
let storage = null;
try { storage = window.localStorage; } catch { /* 저장소가 막힌 브라우저: 이번 실행 동안만 기억 */ }
const player = new PlayerEngine(markPoint('P'), firstCharacter(), KEYS);
const enemies = Stage.spawn(level);
const stage = new Stage(level, enemies, (text, key) => Hud.tell(text, key));
world.add(stage); // 보스전의 문
const record = new PlayRecord();
let shots = [];   // 날아다니는 화살
let ended = false; // 끝 화면을 이미 보여줬는지
const camera = new Camera(VIEW_W, VIEW_H);
const sound = new SoundPlayer(SOUNDS, storage), music = new MusicPlayer(SOUNDTRACK, storage);
const slow = new SlowMotion(storage), hitStop = new HitStop();
Feedback.init(sound, hitStop, camera.shake);
Effects.landing = (x, y) => { // 피와 파편이 떨어지는 땅
  const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
  return !level.isSolid(c, r) && !level.isPlatform(c, r) ? null : level.isSolid(c, r - 1) ? false : r * TILE;
};
const screenMode = new ScreenMode(document, navigator.keyboard, full => { if (!full) pauseIfAway(); showSettings(); }); // ESC로 전체화면을 벗어나면 메뉴를 연다
let regression, learning, learningSystem; // 캐릭터마다 따로 기억한다. startGame이 만든다
Events.on((name, data) => {
  if (name !== 'death') return;
  if (data.bled) Hud.say('피를 너무 많이 흘렸습니다');
  if (data.attack) Events.emit('experienced', { ...data, times: LEARNING.death - (data.bled ? 0 : 1) }); // 맞은 순간 이미 한 번 셌다
});
Events.on((name, data) => {
  if (name !== 'experienced') return;
  const text = learningSystem.experience(data.enemyType, data.attack, data.times);
  if (!text) return;
  Hud.say(text);
  Events.emit('learn');
});
Events.on((name, data) => {
  record.note(name);
  if (name === 'shoot') shots.push(new Projectile(data));
  if (name === 'timeAnchor') anchoring = true;
  if (name === 'recall') recalling = true;
});
// 설정: 타이틀의 Settings와 ESC 메뉴의 설정이 함께 쓴다. text 지금 상태, toggle 바꾸기
const SETTINGS = {
  slow: { label: '슬로우모션', text: () => slow.off ? '꺼짐' : '켜짐', toggle: () => slow.toggle() },
  'screen-mode': { label: '화면', text: () => screenMode.label, toggle: () => screenMode.toggle() },
  mute: { label: '효과음', text: () => sound.muted ? '꺼짐' : '켜짐', toggle: () => sound.toggleMute() },
  music: { label: '배경 음악', text: () => music.muted ? '꺼짐' : '켜짐', toggle: () => music.toggleMute() }
};
for (const s of Object.values(SETTINGS)) { const { toggle } = s; s.toggle = async () => { if (await toggle() === false) Events.emit('deny'); showSettings(); }; }
function showSettings() {
  for (const [id, { label, text }] of Object.entries(SETTINGS)) $(id).textContent = `${label}: ${text()}`;
  if (title.isOpen) TitleView.render($('title'), title);
}
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)'); // 화면 흔들림을 원하지 않는 사용자
const PANELS = ['menu', 'settings', 'inventory', 'result'];
const title = new Menu(TITLE_SCREENS, { character: player.character, start: startGame, exit: () => window.close(), openCode: () => openCode(true), settings: SETTINGS }, what => {
  TitleView.render($('title'), title);
  Events.emit({ move: 'menuMove', locked: 'deny' }[what] ?? 'menuSelect');
});
const isPaused = () => PANELS.some(id => !$(id).hidden);
// F3: 프레임 간격과 그리는 데 드는 시간을 화면 구석에 보여 준다 (개발과 성능 확인용)
const frameStats = new FrameStats(), drawStats = new FrameStats();
let showStats = false, lastFrameAt = 0;
addEventListener('keydown', e => { if (e.code === 'F3') { showStats = !showStats; e.preventDefault(); } });
// 탭을 가리거나 창을 벗어나면 일시정지 메뉴를 연다. 자리를 비운 사이 죽는 일이 없게
function pauseIfAway() { if (!title.isOpen && !isPaused()) openPanel('menu'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseIfAway(); music.fade(0.3); });
addEventListener('blur', pauseIfAway);
let showHitbox = false;

// 처음 고를 캐릭터: 주소의 ?character=아이디 → 마지막에 한 캐릭터 → 기본 캐릭터
function firstCharacter() {
  SecretCodes.load(storage);
  let last = null;
  try { last = storage.getItem('last-character'); } catch { /* 저장소를 못 쓰면 기본 캐릭터 */ }
  const open = c => c && (!c.secret || SecretCodes.has(c.id)) ? c : null; // 숨은 캐릭터는 코드로 얻은 뒤에만
  return open(Characters.get(new URLSearchParams(location.search).get('character'))) ?? open(Characters.get(last)) ?? Characters.get(STARTER);
}
// 고른 캐릭터 데이터를 Player Engine에 넘기고 게임을 시작한다
function startGame(character) {
  player.become(character);
  learning = new AttackLearning(character.specialAbility.learning ? storage : null, `${character.id}.learning`, LEARNING_STAGES);
  learningSystem = new LearningSystem(learning, slow, ENEMY_TYPES, () => player.has('learning'));
  regression = new Regression(player, enemies, [stage]);
  title.ctx.character = character;
  try { storage.setItem('last-character', character.id); } catch { /* 이번 실행 동안만 */ }
  Hud.reset();
  restart();
  title.close();
  stage.fights.forEach(f => music.prepare(f.boss.type.music));
  Input.clear();
}
function toTitle() {
  openPanel(null);
  restart();
  title.open('title');
}
function restart() {
  slow.clear();
  hitStop.clear();
  regression.restart();
  record.reset();
  stage.told = []; stage.met.clear(); shots = []; ended = false;
  Hud.reset();
  Effects.clear(); Weather.clear(); camera.shake.clear();
  camera.snap(player, level);
}
// 전투 회귀: 저장한 순간의 값을 그대로 다시 넣는다. 화면만 짧게 어두워졌다가 푸르게 밝아진다
function recall() {
  if (!regression.moment) { Events.emit('deny'); Hud.say('저장한 순간이 없습니다. 먼저 Shift로 저장하세요'); return; }
  shots = regression.recall();
  showMoment();
}
function showMoment() {
  Effects.clear(); Weather.clear(); camera.shake.clear();
  slow.clear();
  hitStop.clear();
  hitStop.start(RECALL.hold); // 돌아온 장면을 알아볼 틈
  camera.snap(player, level);
  Hud.recall = RECALL.fade; Hud.comboTime = 0;
  Events.emit('recalled');
}
function regress() {
  if (!player.has('regression')) { stage.told = []; record.bossTries = 0; }
  const had = regression.moment;
  shots = regression.regress();
  if (had && !regression.moment) Hud.say('벗어날 수 없는 순간이라 시간의 틈으로 돌아왔습니다');
  if (had && regression.latest === regression.moment) { showMoment(); return; } // 저장한 순간으로
  Effects.clear(); Weather.clear(); camera.shake.clear();
  camera.snap(player, level);
  Hud.rewind = player.has('regression') ? 0.5 : 0;
  Hud.comboTime = 0;
  slow.clear();
  hitStop.clear();
  if (player.has('regression')) Events.emit('rewind');
}
function trySave() {
  const reason = regression.blocked;
  if (!reason) regression.keep(shots);
  Events.emit(reason ? 'deny' : 'save', player.origin);
  Hud.say(reason || '이 순간을 기억했습니다');
}
// 창을 하나만 연다. null이면 모두 닫고 게임으로 돌아간다
function openPanel(name) {
  if (name === 'inventory') Inventory.render($('memories'), ENEMY_TYPES, learning);
  PANELS.forEach(id => { $(id).hidden = id !== name; });
  music.dim(Boolean(name));
  Input.clear();
  if (name) $(name).querySelector('button').focus(); else document.activeElement.blur();
  Events.emit('open');
}
// 코드창: 타이틀의 Settings에서 연다. 맞는 코드를 넣으면 숨은 캐릭터를 얻는다
function openCode(show) {
  $('code').hidden = !show;
  if (!show) { $('code-input').blur(); return; }
  $('code-input').value = '';
  $('code-note').className = ''; $('code-note').textContent = '비밀 코드를 입력하면 숨은 캐릭터를 얻습니다';
  Input.clear(); $('code-input').focus();
}
function submitCode() {
  const found = SecretCodes.enter($('code-input').value, storage), note = $('code-note');
  note.className = found ? 'ok' : 'fail';
  note.textContent = !found ? '알 수 없는 코드입니다' : found.fresh ? `${Characters.get(found.id).name}을(를) 얻었습니다! 캐릭터 선택에서 고르세요` : '이미 얻은 캐릭터입니다';
  Events.emit(found ? 'menuSelect' : 'deny');
  if (found) $('code-input').value = '';
  TitleView.render($('title'), title); // 캐릭터 목록 갱신
}
$('code-input').addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Enter') submitCode(); if (e.code === 'Escape') openCode(false); }); // 입력하는 글자가 게임 키로 읽히지 않게
$('code-ok').onclick = submitCode;
$('code-close').onclick = () => openCode(false);
// 그림 스타일에 맞춰 도화지와 붓을 고른다
function applyStyle() {
  [canvas, ctx] = ArtStyle.pixel ? [pixelScreen, pixel2d] : [$('screen'), screen2d];
  document.body.classList.toggle('pixel', ArtStyle.pixel);
  Brush.blocky = ArtStyle.pixel;
  resize();
}
// 픽셀 도화지를 화면에 붙인다
function present() {
  if (!ArtStyle.pixel) return;
  screen2d.imageSmoothingEnabled = false;
  screen2d.drawImage(pixelScreen, 0, 0, $('screen').width, $('screen').height);
}

function update(dt) {
  if (title.isOpen) music.play(null); else Soundtrack.follow(music, stage); // 장면에 맞는 음악
  if (title.isOpen) { // 타이틀에서는 메뉴와 비만 움직인다
    Scenery.update(dt, titleCamera());
    if ($('code').hidden) TitleView.control(title); // 코드창이 열려 있으면 글자 입력이 메뉴를 건드리지 않게
    else if (Input.wasPressed('Escape')) openCode(false);
    Input.endStep();
    return;
  }
  const paused = isPaused(), stopped = hitStop.active && !paused;
  const realTime = paused ? 0 : stopped ? dt / slow.scale : slow.tick(dt); // 히트스톱 동안에는 슬로우모션의 시간이 줄지 않는다
  camera.shake.update(realTime);
  if (stopped) { hitStop.tick(realTime); Effects.update(realTime * Effects.frozen); Scenery.update(realTime * Effects.frozen, camera); return; } // 히트스톱 (누른 키는 지우지 않고 보관)
  if (Input.wasPressed('Escape') && $('result').hidden) openPanel(!$('settings').hidden ? 'menu' : isPaused() ? null : 'menu');
  else if (!isPaused()) {
    const worldDt = dt * player.worldScale; // 시간 감속 중에는 세상만 느리고 플레이어는 그대로다
    const { scene } = stage; // 보스가 나타나는 동안에는 조작을 멈추고 보스를 비춘다
    if (scene && Input.wasPressed(...KEYS.jump, ...KEYS.attack)) stage.skipScene();
    if (scene) Input.ignored(() => player.update(dt, world)); else player.update(dt, world);
    updateEnemies(worldDt, world, player, enemies);
    shots.forEach(s => s.update(worldDt, world));
    shots = shots.filter(s => !s.gone);
    record.update(dt, stage.locked);
    if (stage.update(worldDt, player) && player.has('regression')) regression.save();
    learningSystem.update([...enemies, ...shots], player);
    resolveBattle(player, enemies, shots);
    regression.update(dt);
    if (recalling) recall(); else if (anchoring) trySave();
    recalling = anchoring = false;
    if (stage.cleared && !ended && !player.dead) finish();
    Feedback.update(player, dt);
    Feedback.bleed([player, ...enemies], dt);
    if (stage.fighting) Feedback.spores(stage.boss, camera, dt);
    Effects.update(dt);
    Scenery.update(dt, camera, [player, ...enemies]);
    Hud.update(dt, player.dead ? null : player.anatomy);
    const fallen = player.y > world.bottom;
    if (fallen && !player.dead && !player.has('regression')) player.die(1);
    const hurry = player.dead && player.has('regression') && Input.wasPressed(...KEYS.regress); // 쓰러진 뒤 U: 기다리지 않는다
    if ((fallen && player.has('regression')) || hurry || player.deadTime > deathTime()) regress();
    else if (stage.scene) camera.update({ ...stage.scene.origin, w: 0, h: 0, facing: 0 }, level, dt);
    else camera.update(player, level, dt, rival());
  }
  Input.endStep();
}

// 지금 싸우는 상대까지의 가로 거리. 여럿이면 공격하는 적, 그다음은 가까운 적. 없으면 null (카메라가 둘의 가운데를 비춘다)
function rival() {
  const gap = e => e.origin.x - player.origin.x, rank = e => Math.abs(gap(e)) - (e.action ? 300 : 0) - (e.type.boss ? 1000 : 0);
  const foes = enemies.filter(e => e.state !== 'dead' && e.state !== 'idle' && !e.absent && Math.abs(gap(e)) < 620 && Math.abs(e.origin.y - player.origin.y) < 220);
  return foes.length ? gap(foes.reduce((a, b) => rank(b) < rank(a) ? b : a)) : null;
}

// 마지막 보스를 쓰러뜨렸다: 짧은 마무리와 플레이 기록
function finish() {
  ended = true;
  $('ending').textContent = ENDING.join('\n');
  $('record').replaceChildren(...record.rows.flatMap(([name, value]) => [['dt', name], ['dd', value]].map(([tag, text]) => Object.assign(document.createElement(tag), { textContent: text }))));
  openPanel('result');
}

// 타이틀 뒤의 배경: 비 오는 첫 거리를 천천히 훑는다
const titleCamera = () => ({ x: pixelSnap((calmMotion.matches ? 0 : performance.now() / 60) % (level.width - VIEW_W)), y: level.height - VIEW_H });
function renderTitle() {
  const { x, y } = titleCamera();
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  Scenery.drawBackground(ctx, x, y, level);
  ctx.translate(-x, -y);
  Scenery.drawTiles(ctx, level, x, y); Scenery.drawWet(ctx, canvas, x, y);
  ctx.translate(x, y);
  Scenery.drawForeground(ctx, x, y, level); Scenery.drawVignette(ctx);
  if (ArtStyle.pixel) Brush.band(ctx, 0, 0, VIEW_W, VIEW_H, '20,18,30', [[0.15, 1], [0.7, 0]], 0.94); // 메뉴 글 뒤의 그늘
}
function render(alpha) {
  const started = performance.now();
  if (lastFrameAt) frameStats.push(started - lastFrameAt);
  lastFrameAt = started;
  if (title.isOpen) { renderTitle(); present(); return; }
  if (isPaused() || hitStop.active) alpha = 1; // 멈춘 동안 화면이 떨리지 않게
  const shaking = isPaused() || calmMotion.matches ? 0 : 1;
  let camX = CameraShake.within(lerp(camera.prevX, camera.x, alpha), camera.shake.x * shaking, level.width - VIEW_W);
  let camY = CameraShake.within(lerp(camera.prevY, camera.y, alpha), camera.shake.y * shaking, level.height - VIEW_H);
  if (ArtStyle.pixel) { camX = pixelSnap(camX); camY = pixelSnap(camY); } // 점의 칸에 맞춰 움직여 번지지 않게
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  Scenery.drawBackground(ctx, camX, camY, level);
  ctx.translate(-camX, -camY);
  Scenery.drawTiles(ctx, level, camX, camY);
  stage.draw(ctx, performance.now() / 1000);
  Effects.drawStains(ctx);
  Scenery.drawShadows(ctx, [player, ...enemies.filter(e => e.state !== 'dead' && !e.absent && Math.abs(e.x - camX - VIEW_W / 2) < VIEW_W)], level);
  if (player.has('regression')) {
    Hud.drawSavePoint(ctx, regression.rest.point);
    if (regression.moment) Hud.drawMoment(ctx, regression.moment.point, player.h);
  }
  const near = enemies.filter(e => Math.abs(e.x - camX - VIEW_W / 2) < VIEW_W); // 화면 근처의 적만 그린다
  near.forEach(e => learningSystem.draw(ctx, e, world)); // 회귀자의 눈에 보이는 미래
  learningSystem.drawFlights(ctx, [...near.map(e => e.arms.loose), ...shots], world);
  const drawBody = b => { // 히트스톱 동안 맞은 쪽은 제자리에서 떤다
    ctx.save(); ctx.translate(Brush.snap(hitStop.jolt(b) * shaking), 0); Lights.dress(b, () => b.draw(ctx, alpha)); ctx.restore();
  };
  near.forEach(drawBody);
  near.forEach(e => Hud.drawDanger(ctx, e));
  shots.forEach(s => s.draw(ctx));
  learningSystem.drawAwakening(ctx, enemies, player);
  drawBody(player);
  Scenery.drawWet(ctx, canvas, camX, camY);
  near.filter(e => !e.action?.attack.shot).forEach(e => Effects.drawTrail(ctx, e.action, e.origin, e.facing, e.action?.attack.canParry === false ? TRAILS.red : e.type.trail ?? TRAILS.enemy));
  if (!player.character.look.ownSlash || !player.arms.held) Effects.drawTrail(ctx, player.action, player.origin, player.facing, TRAILS.player);
  [player, ...enemies].forEach(b => drawWeaponOnGround(ctx, b.arms.loose));
  Effects.draw(ctx);
  Hud.drawRewind(ctx, player.origin);
  near.filter(e => !e.type.boss).forEach(e => Hud.drawEnemyBody(ctx, e));
  if (showHitbox) {
    ctx.save();
    [player, ...enemies].forEach(b => {
      const { x, y, w, h } = b, r = x + w, d = y + h;
      Brush.lines(ctx, [[x, y, r, y], [r, y, r, d], [r, d, x, d], [x, d, x, y]], 2, b.invincible ? '#a9dcff' : '#ff5c5c'); // 푸른색은 위빙 무적
      const top = b === player ? null : AttackStep.surface(b.action, b.origin, b.facing);
      if (top) Brush.lines(ctx, [[top.a.x, top.a.y, top.b.x, top.b.y]], 5, '#6ff0ff'); // 밟을 수 있는 윗면
      if (b.action?.phase === 'active') Brush.line(ctx, Combat.segment(Combat.pathAt(b.action.attack, b.action.progress), b.origin, b.facing), b.action.attack.radius * 2, '#ff5c5c', 0.6);
    });
    ctx.restore();
  }
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  Scenery.drawForeground(ctx, camX, camY, level);
  Scenery.drawVignette(ctx);
  if (slow.active || player.timeSlip) Hud.drawSlow(ctx, VIEW_W, VIEW_H);
  if (!player.dead) Hud.drawPeril(ctx, VIEW_W, VIEW_H, calmMotion.matches);
  Hud.drawBlur(ctx, VIEW_W, VIEW_H, player.dead ? 0 : player.anatomy.blur, calmMotion.matches);
  Hud.drawDeathFade(ctx, VIEW_W, VIEW_H, Math.max((player.deadTime - 0.6) / 0.5, 0));
  if (!player.has('regression')) Hud.drawGameOver(ctx, VIEW_W, VIEW_H, (player.deadTime - 0.8) / 0.4);
  Hud.drawRecall(ctx, VIEW_W, VIEW_H);
  if (!stage.scene) { Hud.drawBody(ctx, player.anatomy); Hud.drawPosture(ctx, 88, 52, 120, player.posture); }
  Hud.drawSever(ctx, VIEW_W, VIEW_H, calmMotion.matches);
  if (stage.fighting && !stage.scene) Hud.drawBoss(ctx, VIEW_W, VIEW_H, stage.boss);
  if (!stage.scene) Hud.drawTold(ctx, VIEW_W, VIEW_H, stage.locked);
  if (!stage.scene) Hud.drawStatus(ctx, VIEW_W, player.has('regression') ? `회귀 ${regression.count}회` : player.character.name);
  if (stage.scene) Hud.drawScene(ctx, VIEW_W, VIEW_H, stage.scene);
  if (showStats) Hud.drawStats(ctx, frameStats, drawStats);
  present();
  drawStats.push(performance.now() - started);
}

// 고해상도 화면에서도 선명하게
function resize() {
  const view = $('screen'), ratio = Math.min(devicePixelRatio || 1, 2);
  if (ArtStyle.pixel) { // 화면보다 크거나 같은 정수배. 남는 만큼은 브라우저가 부드럽게 줄여서 점의 크기가 고르다
    const k = clamp(Math.ceil(view.clientWidth * ratio / pixelScreen.width), 1, 6);
    view.width = pixelScreen.width * k; view.height = pixelScreen.height * k;
    return;
  }
  view.width = Math.round(view.clientWidth * ratio);
  view.height = Math.round(view.clientHeight * ratio);
}

showSettings();
$('again').onclick = () => { restart(); openPanel(null); };
$('result-title').onclick = toTitle;
$('resume').onclick = $('close').onclick = () => openPanel(null);
$('bag').onclick = () => openPanel('inventory');
$('options').onclick = () => openPanel('settings');
$('settings-back').onclick = () => openPanel('menu');
for (const [id, { toggle }] of Object.entries(SETTINGS)) $(id).onclick = toggle;
$('restart').onclick = () => { restart(); openPanel(null); };
$('to-title').onclick = toTitle;
$('swap').onclick = () => { openPanel(null); if (!player.swapWeapon()) Hud.say(player.character.weapons.length < 2 ? '바꿀 무기가 없습니다' : '지금은 무기를 바꿀 수 없습니다'); };
$('hitbox').onclick = () => { showHitbox = !showHitbox; openPanel(null); };
$('forget').onclick = () => { learning.forget(); openPanel(null); Hud.say('공격의 경험을 지웠습니다'); };
new ResizeObserver(resize).observe($('screen')); // 창 크기뿐 아니라 레이아웃이 바뀌어도 캔버스 해상도를 맞춘다
['keydown', 'pointerdown'].forEach(type => addEventListener(type, () => { sound.unlock(); music.unlock(sound.audio); }));

Input.attach(window);
Scenery.calm = calmMotion.matches;
Scenery.init(VIEW_W, VIEW_H, level);
ArtStyle.load(location.search);
['12px Galmuri11', '10px Galmuri9'].forEach(font => document.fonts?.load(font, '가A')); // 캔버스 글씨는 미리 불러와야 보인다
applyStyle();
title.open('title');
new GameLoop(update, render, () => slow.scale).start();
