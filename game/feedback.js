// 게임에서 일어난 일 → 소리와 이펙트. 느낌을 바꾸고 싶으면 이 파일을 수정한다.
const PARRY_SLOW = { scale: 0.25, seconds: 0.18 }; // 패링 성공 순간의 슬로우모션 (모든 적 공통)
const STEP_SLOW = { scale: 0.3, seconds: 0.12 };   // 공격을 밟은 순간
const WOUND_SOUNDS = ['hit', 'hitHeavy', 'hurt', 'death']; // 상처의 종류(베기, 찌르기, 때리기) 소리를 겹치는 일
const KILL_SLOW = { scale: 0.35, seconds: 0.2, ease: 0.12, quiet: true };     // 적을 쓰러뜨린 순간
const BOSS_KILL_SLOW = { scale: 0.18, seconds: 1, ease: 0.45, quiet: true };  // 보스를 쓰러뜨린 순간
// 타격 이펙트의 색 { core 심, edge 번지는 색 }. 적의 몸은 쇠와 태엽이라 금빛, 플레이어는 붉은빛
const STEEL = { core: '#ffffff', edge: '#ffd58a' }, WOUND = { core: '#ffe9e0', edge: '#ff4d3d' };
const TRAILS = { player: { core: '#ffffff', edge: '#a9e4f5' }, enemy: { core: '#ffe2c4', edge: '#ff7a4d' } };

const Feedback = {
  ghostWait: 0,
  init(sound, slow, hitStop, shake) {
    this.slow = slow; this.shake = shake;
    Events.on((name, data) => {
      sound.play(name, this.voice(data));
      if (WOUND_SOUNDS.includes(name) && data.feel) sound.play(data.feel.edge, this.voice(data)); // 베는 소리, 꿰뚫는 소리, 둔탁한 소리를 겹친다
      hitStop.start(data?.hitStop, data?.target); // 히트스톱은 공격 데이터가 정한다
      if (this[name]) this[name](data);
    });
  },
  // 공격의 무게와 휘두르는 시간에 소리를 맞춘다: 무거울수록 낮고 크게, 느린 휘두르기는 길게
  voice({ feel, seconds, boss } = {}) {
    if (!feel) return boss ? { pitch: 0.75, stretch: 1.5 } : {};
    return { pitch: (1.08 - 0.22 * feel.weight) * (boss ? 0.75 : 1), gain: 0.85 + 0.35 * feel.weight, stretch: seconds ? clamp(seconds / 0.11, 0.6, 2) : boss ? 1.5 : 1 };
  },
  // 몸에 맞은 타격. 반동은 무기가 지나간 방향으로 준다
  strike({ at, feel }, colors, strength = 1, scale = 1) {
    Effects.impact(at, feel, colors, scale);
    this.shake.add(feel.shake * strength, at.way.x * 0.8, at.way.y * 0.5);
  },
  spark(x, y, dir, color, power) { Effects.hit(x, y, dir, color, power); this.shake.add(power * 2.4, dir * 0.4); }, // 몸에 닿지 않은 불꽃

  step(p) { Effects.dust(p.x - p.facing * 8, p.y, -p.facing, 2); },
  jump(p) { Effects.dust(p.x, p.y, 0, 6); },
  land(p) { Effects.dust(p.x, p.y, 0, 5 + p.impact * 10); this.shake.add(p.impact * 4, 0, 0.6); },
  landHeavy(p) { // 높은 곳에서 떨어질수록 크게 울린다
    Effects.ground(p.x, p.y, 0.9 + p.impact * 0.5);
    this.shake.add(4 + p.impact * 7, 0, 0.8);
  },
  heavyStep(p) { Effects.dust(p.x, p.y, 0, 3); this.shake.add(1.2, 0, 0.6); },
  scrape(p) { // 돌진하기 전에 발로 땅을 긁는다
    Effects.dust(p.x - p.facing * 14, p.y, -p.facing, 7);
    this.shake.add(1, 0, 0.5);
  },
  // 모든 공격이 휘두르기 직전에 같은 간격으로 번뜩인다. 붉은색은 막을 수 없다
  enemyTell(p) {
    const color = p.red ? '#ff5a46' : '#ffe9b0', size = p.red ? 1.35 : 1;
    Effects.add(0.16, (ctx, t) => {
      const long = (12 + 26 * (1 - Math.abs(2 * t - 1))) * size;
      for (const [x, y] of [[1, 0], [0, 1]]) { Brush.blade(ctx, [p.x - x * long, p.y - y * long], [p.x + x * long, p.y + y * long], 8 * size, color, 0.9); Brush.blade(ctx, [p.x - x * long * 0.6, p.y - y * long * 0.6], [p.x + x * long * 0.6, p.y + y * long * 0.6], 4 * size, '#ffffff'); }
    });
  },
  bossPhase(p) { // 보스의 싸우는 방식이 바뀐다
    Effects.ring(p.x, p.y - p.height * 0.6, 260, '#ff7a4d'); Effects.ground(p.x, p.y, 1.3);
    this.shake.add(9);
    Hud.tell(p.say);
  },
  swing(p) { if (p.grounded) Effects.dust(p.x - p.facing * 12, p.y, -p.facing, 3); }, // 내딛는 발의 먼지
  swingHeavy(p) { if (p.grounded) Effects.dust(p.x - p.facing * 12, p.y, -p.facing, 8); },
  groundHit(p) { Effects.ground(p.x, p.y, 0.6 + 0.8 * p.feel.weight); this.shake.add(p.feel.shake * 0.6, 0, 0.9); }, // 헛쳐도 땅이 울린다
  clash(h) { this.spark(h.x, h.y, h.dir, '#ffd27a', 1.8); },
  disarm() { Hud.say('검을 놓쳤습니다! 다가가면 줍습니다'); },
  weaponStick(p) { this.spark(p.x, p.y, 0, '#c3d3c4', 0.5); },
  dash(p) { Effects.dust(p.x, p.y, -p.facing, 10); this.ghostWait = 0; },
  weave(p) { Effects.dust(p.x, p.y, 0, 2); this.ghostWait = 0; },
  postureBreak(p) {
    this.spark(p.x, p.y - p.height * 0.6, 0, '#ffd27a', 2.6);
    Effects.ring(p.x, p.y - p.height * 0.6, 170, '#ffd27a');
  },
  evade(p) { // 공격이 스쳐 간 순간
    Effects.ring(p.x, p.y - 45, 60, p.color);
    if (p.slow) this.slow.start(p.slow);
  },
  guard(p) {
    Effects.hit(p.x - p.dir * 26, p.y - 58, -p.dir, '#ffd27a', 0.8 + 0.8 * p.feel.weight);
    Effects.dust(p.x + p.dir * 6, p.y, p.dir, 4); // 버티며 밀린 발
    this.shake.add(p.feel.shake * 0.6, p.dir * 0.8);
  },
  grab(p) { Effects.dust(p.x + p.facing * 16, p.y - 84, 0, 3); },
  armor(h) { Effects.ring(h.x, h.y, 110, '#ffb27a'); },
  fracture(p) { Effects.ring(p.x, p.y - p.height * 0.55, 60, '#f0e6cd'); }, // 뼈가 부러졌다
  hurt(p) {
    this.strike(p, WOUND, 0.75);
    if (p.text) Hud.say(p.text);
  },
  sever(p) { // 팔다리가 잘렸다: 붉은 선이 스치고 화면이 크게 흔들린다
    const y = p.y - p.height * (p.part.endsWith('Arm') ? 0.6 : 0.3);
    Effects.hit(p.x, y, p.dir, '#d8483f', 3);
    this.shake.add(9, p.dir * 0.8);
    this.slow.start({ scale: 0.3, seconds: 0.25 });
  },
  save(p) { Effects.ring(p.x, p.y - 45, 90, '#9fdcff'); },
  recalled() { Effects.ring(player.origin.x, player.origin.y - 45, 220, '#9fdcff'); },
  swap(p) { Hud.say(p.weapon.name); },
  hit(h) { this.strike(h, STEEL); Hud.addCombo(); },
  deflect(h) { this.spark(h.at.x - h.dir * 10, h.at.y, -h.dir, '#aeb9c4', 0.6 + h.feel.weight); }, // 쇠에 튕긴 불꽃은 내 쪽으로 튄다
  hitHeavy(h) {
    this.strike(h, STEEL);
    Effects.ring(h.at.x, h.at.y, 45 + 35 * h.feel.weight, '#ffe2a8');
    Hud.addCombo();
  },
  death(h) {
    if (h.bled) { Effects.dust(h.x, h.y, 0, 6); return; } // 힘없이 쓰러진다
    this.strike(h, WOUND, 1, 1.3);
  },
  parry(h) {
    this.spark(h.x, h.y, h.dir, '#bff4ff', 2.6);
    Effects.ring(h.x, h.y, 130, '#ffffff');
    Effects.dust(player.origin.x, player.origin.y, -h.dir, 6); // 밀려나며 버틴 발
    this.slow.start(PARRY_SLOW);
  },
  attackStep(p) {
    Effects.ring(p.x, p.y, 70, '#bff4ff');
    Effects.dust(p.x, p.y, 0, 8);
    this.slow.start(STEP_SLOW);
  },
  bossStart(p) { Effects.ring(p.x, p.y - 90, 420, '#ff7a4d'); this.shake.add(10); },
  rest(p) { Effects.ring(p.x, p.y - 58, 130, '#ffe2a8'); Hud.say('시간의 틈: 상처가 사라졌습니다'); },
  enemyDown(h) { // 마지막 일격: 한 번 더 크게 베이고 시간이 잠깐 늘어진다
    const size = h.boss ? 1.8 : 1, feet = h.y + h.height / 2;
    if (h.feel) this.strike(h, STEEL, 1.3, 1.35 * size);
    Effects.ring(h.x, h.y, 150 * size, '#ffe2a8');
    Effects.spray(h.x, h.y, -Math.PI / 2, 2.6, Math.round(14 * size), 420, '#d2a75c', 0.6); // 튀어 나가는 태엽 조각
    Effects.dust(h.x, feet, 0, Math.round(10 * size));
    if (Math.abs(h.x - player.origin.x) < 700) this.slow.start(h.boss ? BOSS_KILL_SLOW : KILL_SLOW); // 화면 밖에서 쓰러진 적은 시간을 늦추지 않는다
  },

  // 한 가지 색의 잔상. 팔다리가 겹친 곳이 진해지지 않게 따로 그려 두고 통째로 옅게 한다
  // 캔버스를 매번 새로 만들면 그래픽 메모리가 쌓이므로 몇 장을 돌려 쓴다
  sheets: [], nextSheet: 0,
  silhouette(player, color) {
    const { x, y } = player.origin, draw = player.afterimage(color), i = this.nextSheet++ % 10;
    const image = this.sheets[i] ??= Object.assign(document.createElement('canvas'), { width: 440, height: 300 });
    const ctx = image.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, 440, 300);
    ctx.translate(220 - x, 240 - y);
    draw(ctx);
    return target => target.drawImage(image, x - 220, y - 240);
  },
  drip: 0,
  bleed(bodies, dt) { // 피가 흐르는 만큼 작은 방울이 떨어진다
    if ((this.drip -= dt) > 0) return;
    this.drip = 0.22;
    for (const { anatomy, origin, h } of bodies) {
      if (anatomy.bleeding < 0.3) continue;
      const x = origin.x + (Math.random() - 0.5) * 18, y = origin.y - h * 0.45, size = Math.min(3.5, 1.5 + anatomy.bleeding * 0.3);
      Effects.add(0.4, (ctx, t) => { Brush.dot(ctx, x, y + (1 - t) ** 2 * h * 0.45, size * 2, '#b8342f', t * 2); });
    }
  },
  update(player, dt) { // 대시와 위빙의 잔상
    // 시간 감속 중에는 움직일 때마다 분홍빛 잔상이 남는다
    const slipping = player.timeSlip && (Math.abs(player.vx) > 40 || !!player.action);
    if ((!player.dashing && !player.weaving && !slipping) || (this.ghostWait -= dt) > 0) return;
    const ghost = player.weaving ? player.character.weave.ghost : slipping && !player.dashing ? { color: '#ff9ccf', life: 0.28, every: 0.035 } : { color: null, life: 0.22, every: 0.03 };
    const draw = ghost.color ? this.silhouette(player, ghost.color) : player.afterimage(), alpha = ghost.color ? 0.5 : 0.3;
    this.ghostWait = ghost.every;
    Effects.add(ghost.life, (ctx, t) => { ctx.globalAlpha = alpha * t; draw(ctx); });
  }
};
