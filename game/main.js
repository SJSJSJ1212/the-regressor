// 게임 조립: 엔진 부품과 회귀자 콘텐츠를 연결한다
const VIEW_W = 1280, VIEW_H = 720; // 게임 안의 화면 크기. 실제 창 크기에 맞춰 확대/축소된다
const $ = id => document.getElementById(id);
const canvas = $('screen'), ctx = canvas.getContext('2d');

const level = buildLevel();
const markPoint = mark => { const t = level.find(mark); return { x: (t.col + 0.5) * TILE, y: (t.row + 1) * TILE }; };
const deathTime = () => player.has('regression') ? 1.1 : 2.6; // 쓰러진 뒤 다시 시작할 때까지(초)
let resetting = false; // 회귀 리셋이 끝나 이번 계산이 끝나면 회귀한다
const world = new CollisionWorld([level], level.height + 120); // 이동 발판 같은 지형은 world.add()로 추가한다
// 플레이할 캐릭터. 선택 화면이 생기기 전까지는 주소 뒤에 ?character=juggernaut 를 붙여 바꾼다
const STARTER = 'regressor';
const character = Characters.get(new URLSearchParams(location.search).get('character')) ?? Characters.get(STARTER);
const player = new PlayerEngine(markPoint('P'), character, KEYS);
const enemies = [new Enemy(ENEMY_TYPES.clockKnight, markPoint('E'))];
let storage = null;
try { storage = window.localStorage; } catch { /* 저장소가 막힌 브라우저: 이번 실행 동안만 기억 */ }
const memory = new AttackMemory(storage, `${character.id}.attacks`);
const regression = new Regression(player, enemies, memory);
const camera = new Camera(VIEW_W, VIEW_H);
const sound = new SoundPlayer(SOUNDS, storage);
const slow = new SlowMotion();
Feedback.init(sound, slow);
const learning = new AttackLearning(character.traits.learning ? storage : null, `${character.id}.learning`, LEARNING_STAGES);
const learningSystem = new LearningSystem(learning, slow, ENEMY_TYPES, () => player.has('learning'));
Events.on((name, data) => { if (name === 'death') Hud.say(learningSystem.onDeath(data.enemyType, data.attack)); });
Events.on(name => { if (name === 'regressionReset') resetting = true; });
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)'); // 화면 흔들림을 원하지 않는 사용자
const PANELS = ['menu', 'inventory'];
const isPaused = () => PANELS.some(id => !$(id).hidden);
let showHitbox = false;

function restart() {
  slow.clear();
  regression.restart();
  Effects.clear();
  camera.snap(player, level);
}
function regress() {
  Hud.fadeIn = resetting ? 0.3 : 0;
  resetting = false;
  regression.regress();
  Effects.clear();
  camera.snap(player, level);
  Hud.rewind = player.has('regression') ? 0.5 : 0;
  Hud.comboTime = 0;
  slow.clear();
  if (player.has('regression')) Events.emit('rewind');
}
function trySave() {
  const reason = regression.blocked;
  if (!reason) regression.save();
  Events.emit(reason ? 'deny' : 'save');
  Hud.say(reason || '세이브 포인트를 지정했습니다');
}
// 창을 하나만 연다. null이면 모두 닫고 게임으로 돌아간다
function openPanel(name) {
  if (name === 'inventory') Inventory.render($('memories'), ENEMY_TYPES, memory, learning);
  PANELS.forEach(id => { $(id).hidden = id !== name; });
  Input.clear();
  if (name) $(name).querySelector('button').focus(); else document.activeElement.blur();
  Events.emit('open');
}
function toggleMute() {
  sound.toggleMute();
  $('mute').textContent = `효과음: ${sound.muted ? '꺼짐' : '켜짐'}`;
}

function update(dt) {
  const realTime = isPaused() ? 0 : slow.tick(dt);
  if (Effects.freeze > 0 && !isPaused()) { Effects.freeze -= realTime; return; } // 타격 순간 정지 (누른 키는 지우지 않고 보관)
  if (Input.wasPressed('KeyM')) toggleMute();
  if (Input.wasPressed('Escape')) openPanel(isPaused() ? null : 'menu');
  else if (Input.wasPressed('KeyI') && $('menu').hidden) openPanel(isPaused() ? null : 'inventory');
  else if (!isPaused()) {
    if (Input.wasPressed('KeyH')) showHitbox = !showHitbox;
    player.update(dt, world);
    enemies.forEach(e => e.update(dt, world, player));
    if (Input.wasPressed(...KEYS.save)) trySave();
    regression.observe().forEach(a => { Hud.say(`'${a.name}' 공격을 기억했습니다 (I: 인벤토리)`); Events.emit('learn'); });
    learningSystem.update(enemies, player);
    resolveBattle(player, enemies);
    Feedback.update(player, dt);
    Effects.update(dt);
    Hud.update(dt);
    const fallen = player.y > world.bottom;
    if (fallen && !player.dead && !player.has('regression')) player.die(1);
    if (resetting || (fallen && player.has('regression')) || player.deadTime > deathTime()) regress();
    else camera.update(player, level, dt);
  }
  Input.endStep();
}

function render(alpha) {
  if (isPaused() || Effects.freeze > 0) alpha = 1; // 멈춘 동안 화면이 떨리지 않게
  const shake = isPaused() || calmMotion.matches ? 0 : Effects.shake;
  const camX = clamp(lerp(camera.prevX, camera.x, alpha) + (Math.random() - 0.5) * shake, 0, level.width - VIEW_W);
  const camY = clamp(lerp(camera.prevY, camera.y, alpha) + (Math.random() - 0.5) * shake, 0, level.height - VIEW_H);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  Scenery.drawBackground(ctx, camX, camY, level);
  ctx.translate(-camX, -camY);
  Scenery.drawTiles(ctx, level, camX, camY);
  if (player.has('regression')) Hud.drawSavePoint(ctx, regression.point);
  enemies.forEach(e => { // 기억한 공격만 예측 궤적을 보여준다
    if (player.has('foresight') && e.action && memory.canForesee(e.action.attack.id)) Prediction.draw(ctx, e.action, e.origin, e.facing, '#d9fff2');
  });
  enemies.forEach(e => learningSystem.drawRange(ctx, e));
  enemies.forEach(e => e.draw(ctx, alpha));
  player.draw(ctx, alpha);
  enemies.forEach(e => Effects.drawTrail(ctx, e.action, e.origin, e.facing, '#ff7a4d'));
  Effects.drawTrail(ctx, player.action, player.origin, player.facing, '#e8fbff');
  [player, ...enemies].forEach(b => drawLooseWeapon(ctx, b.arms.loose));
  Effects.draw(ctx);
  Hud.drawRewind(ctx, player.origin);
  enemies.forEach(e => { Hud.drawEnemyHealth(ctx, e); learningSystem.drawCountdown(ctx, e); });
  if (showHitbox) {
    ctx.strokeStyle = '#ff5c5c'; ctx.lineWidth = 2;
    [player, ...enemies].forEach(b => {
      const hurt = b.hurtbox ?? b;
      ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);
      const top = b === player ? null : AttackStep.surface(b.action, b.origin, b.facing);
      if (top) { // 밟을 수 있는 윗면
        ctx.save(); ctx.strokeStyle = '#6ff0ff'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(top.a.x, top.a.y); ctx.lineTo(top.b.x, top.b.y); ctx.stroke(); ctx.restore();
      }
      if (!b.action || b.action.phase !== 'active') return;
      const s = Combat.segment(Combat.pathAt(b.action.attack, b.action.progress), b.origin, b.facing);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = b.action.attack.radius * 2; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); ctx.restore();
    });
  }
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  if (slow.active) Hud.drawSlow(ctx, VIEW_W, VIEW_H);
  Hud.drawDeathFade(ctx, VIEW_W, VIEW_H, Math.max((player.deadTime - 0.6) / 0.5, player.state.current.darkness?.(player) ?? 0, Hud.fadeIn / 0.3));
  if (!player.has('regression')) Hud.drawGameOver(ctx, VIEW_W, VIEW_H, (player.deadTime - 0.8) / 0.4);
  Hud.drawSurvival(ctx, player);
  Hud.drawStatus(ctx, VIEW_W, player.has('regression') ? `회귀 ${regression.count}회` : player.character.name);
}

// 고해상도 화면에서도 선명하게
function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
}

toggleMute(); toggleMute(); // 저장된 설정을 버튼 글자에 반영
$('resume').onclick = $('close').onclick = () => openPanel(null);
$('bag').onclick = () => openPanel('inventory');
$('mute').onclick = toggleMute;
$('restart').onclick = () => { restart(); openPanel(null); };
$('forget').onclick = () => { memory.forget(); learning.forget(); openPanel(null); Hud.say('공격의 기억과 학습도를 지웠습니다'); };
addEventListener('resize', resize);
['keydown', 'pointerdown'].forEach(type => addEventListener(type, () => sound.unlock()));

Input.attach(window);
Scenery.init(VIEW_W, VIEW_H);
resize();
restart();
new GameLoop(update, render, () => slow.scale).start();
