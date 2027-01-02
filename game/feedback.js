// 게임에서 일어난 일 → 소리와 이펙트. 느낌을 바꾸고 싶으면 이 파일을 수정한다.
const WOUND_SOUNDS = ['hit', 'hitHeavy', 'hurt', 'death']; // 상처의 종류(베기, 찌르기, 때리기) 소리를 겹치는 일
const HIT_STOP = 0.95; // 모든 히트스톱에 곱하는 배율. 작을수록 빠르고 날카롭다
const BOSS_DOWN_STOP = 0.2; // 보스를 쓰러뜨린 순간 멈추는 시간(초)
// 타격 이펙트의 색 { core 심, edge 번지는 색 }. 적의 몸은 쇠와 태엽이라 금빛, 플레이어는 붉은빛
const STEEL = { core: '#ffffff', edge: '#ffd58a' }, WOUND = { core: '#ffe9e0', edge: '#ff4d3d' };
const TRAILS = { player: { core: '#ffffff', edge: '#a9e4f5' }, enemy: { core: '#ffe2c4', edge: '#ff7a4d' }, red: { core: '#fff0e4', edge: '#ff4636' } };
const EMBER = '#ffb347'; // 쇠가 부딪친 불똥
const HERO_HIT = { ...STEEL, tones: ['#ffffff', '#fff0c4', '#ffd58a', '#ffd58a', EMBER] }; // 새 자국의 색. 지금 쓰던 흰색과 금빛만 쓴다
const PARRY_TONES = ['#ffffff', '#bff4ff', ...SLASH_TONES.slice(2)];
const HERO_BLOOD = '#a3262b', COGS = '#d2a75c'; // 회귀자의 피, 적의 몸에서 튀는 쇳조각
const SAP = '#b9e34f', SOIL = '#7a6250'; // 기생목의 수액과 흙

const Feedback = {
  ghostWait: 0,
  init(sound, hitStop, shake) {
    this.sound = sound; this.shake = shake; this.hitStop = hitStop;
    Events.on((name, data) => {
      const voice = this.placed(data, this.voice(data));
      if (name === 'parry') { this.streak = this.streakTime > 0 ? Math.min(this.streak + 1, 6) : 0; this.streakTime = 1.6; voice.pitch = (voice.pitch ?? 1) * (1 + 0.055 * this.streak); } // 이어서 튕겨 낼수록 맑게 올라간다
      sound.play(name === 'enemyTell' && data.red ? 'enemyTellRed' : name, voice);
      if (WOUND_SOUNDS.includes(name) && data.feel) sound.play(data.feel.edge, voice); // 베는 소리, 꿰뚫는 소리, 둔탁한 소리를 겹친다
      hitStop.start((data?.hitStop ?? 0) * HIT_STOP * (data?.feel?.punch ?? 1), data?.target); // 히트스톱은 공격 데이터가 정한다
      if (this[name]) this[name](data);
    });
  },
  streak: 0, streakTime: 0, // 이어서 패링한 횟수와, 이어졌다고 보는 남은 시간
  // 소리가 난 쪽을 귀로 알 수 있게 좌우로 나누고, 화면 밖의 소리는 줄인다
  placed(data, voice) {
    if (!Number.isFinite(data?.x)) return voice;
    const gap = data.x - player.origin.x, far = clamp((Math.abs(gap) - 560) / 600, 0, 1);
    return { ...voice, pan: Math.abs(gap) < 40 ? 0 : clamp(gap / 700, -0.7, 0.7), gain: (voice.gain ?? 1) * (1 - 0.75 * far) };
  },
  // 공격의 무게와 휘두르는 시간에 소리를 맞춘다: 무거울수록 낮고 크게, 느린 휘두르기는 길게
  voice({ feel, seconds, boss } = {}) {
    if (!feel) return boss ? { pitch: 0.75, stretch: 1.5 } : {};
    return { pitch: (1.08 - 0.22 * feel.weight) * (boss ? 0.75 : 1), gain: 0.85 + 0.35 * feel.weight, stretch: seconds ? clamp(seconds / 0.11, 0.6, 2) : boss ? 1.5 : 1 };
  },
  // 몸에 맞은 타격. 반동은 무기가 지나간 방향으로 준다
  strike({ at, feel }, colors, strength = 1, scale = 1, mark) {
    Effects.impact(at, feel, colors, scale, mark);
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
  fallHurt(p) { // 너무 높은 곳에서 떨어졌다
    Effects.ground(p.x, p.y, 1.2 + 0.4 * Math.min(1.5, p.force)); Effects.dust(p.x, p.y, 0, 14);
    this.shake.add(9 + 5 * Math.min(1.5, p.force), 0, 1);
    Hud.hurt(Math.min(1, 0.4 + 0.4 * p.force)); Hud.say(p.text);
  },
  liftStart(p) { this.shake.add(1.5, 0, 0.6); },
  liftStop(p) { this.shake.add(2, 0, 0.8); },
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
  doomHit(p) { // 피할 수 없는 첫 일격. 핏자국은 남기지 않고 붉은 점만 조금 튄다
    this.hitStop.start(0.12, p.target);
    this.shake.add(27, p.dir * 0.8, 0.3);
    Effects.spray(p.x, p.y, p.dir > 0 ? 0 : Math.PI, 1.4, 14, 360, HERO_BLOOD, 0.5);
    Effects.impact({ x: p.x, y: p.y, way: { x: p.dir, y: 0 } }, { edge: 'pierce', weight: 1 }, WOUND, 1.2);
  },
  demonRise(p) { Effects.ground(p.x, p.y, 1.1); this.shake.add(6, 0, 0.5); }, // 무릎 꿇고 있던 마왕이 일어선다
  demonFall(p) { Effects.ground(p.x, p.y, 1.2); this.shake.add(8, 0, 0.8); },
  demonFade(p) { Effects.ring(p.x, p.y - p.height * 0.4, 190, '#a3283a'); },
  castleFar() { this.shake.add(4, 0, 0.5); },
  lesson(p) { Effects.ring(p.x, p.y - 52, 90, '#a9dcff'); },
  riftOpen(p) { Effects.ring(p.x, p.y - 96, 320, '#a9cfff'); this.shake.add(10); },
  riftPulse(p) { Effects.ring(p.x, p.y - 96, 220, '#7db4ff'); this.shake.add(3); },
  portalOpen(p) { Effects.ring(p.x, p.y - 84, 240, '#cfe9ff'); this.shake.add(3); },
  bossPhase(p) { // 보스의 싸우는 방식이 바뀐다
    Effects.ring(p.x, p.y - p.height * 0.6, 260, '#ff7a4d'); Effects.ground(p.x, p.y, 1.3);
    this.shake.add(9);
    Hud.tell(p.say);
  },
  swing(p) { if (p.grounded) Effects.dust(p.x - p.facing * 12, p.y, -p.facing, 3); }, // 내딛는 발의 먼지
  swingHeavy(p) {
    if (p.grounded) Effects.dust(p.x - p.facing * 12, p.y, -p.facing, 8);
    if (!(p.feel.punch > 1)) return;
    this.sound.play('swingFinish', this.placed(p, { stretch: this.voice(p).stretch })); // 마무리: 더 낮고 큰 바람
    if (p.grounded) { Effects.dust(p.x + p.facing * 26, p.y, p.facing, 6); this.shake.add(2.5, 0, 1); } // 내리찍는 앞발
  },
  groundHit(p) { Effects.ground(p.x, p.y, 0.6 + 0.8 * p.feel.weight); this.shake.add(p.feel.shake * 0.6, 0, 0.9); }, // 헛쳐도 땅이 울린다
  clash(h) { this.spark(h.x, h.y, h.dir, '#ffd27a', 1.8); Effects.star(h.x, h.y, 1.1, '#ffd27a'); Effects.embers(h.x, h.y, 0, 12, EMBER); }, // 쇠와 쇠가 부딪쳤다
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
  },
  guard(p) {
    Effects.hit(p.x - p.dir * 26, p.y - 58, -p.dir, '#ffd27a', 0.8 + 0.8 * p.feel.weight);
    Effects.embers(p.x - p.dir * 26, p.y - 58, -p.dir, Math.round(4 + 6 * p.feel.weight), EMBER);
    Effects.dust(p.x + p.dir * 6, p.y, p.dir, 4); // 버티며 밀린 발
    this.shake.add(p.feel.shake * 0.6, p.dir * 0.8);
    if (p.text) Hud.say(p.text);
  },
  grab(p) { Effects.dust(p.x + p.facing * 16, p.y - 84, 0, 3); },
  armor(h) { Effects.ring(h.x, h.y, 110, '#ffb27a'); },
  fracture(p) { Effects.ring(p.x, p.y - p.height * 0.55, 60, '#f0e6cd'); }, // 뼈가 부러졌다
  hurt(p) {
    this.strike(p, WOUND, 0.75);
    if (p.feel.edge !== 'blunt') Effects.blood(p.at.x, p.at.y, p.dir, Math.round(7 + 9 * p.feel.weight), HERO_BLOOD);
    Hud.hurt(p.feel.weight);
    if (p.text) Hud.say(p.text + this.warn(p.target?.anatomy));
  },
  // 저절로 멎지 않는 피가 처음 흐르기 시작했을 때 덧붙이는 말
  warned: false,
  warn(anatomy) {
    const stage = anatomy?.worstBleeding, lasting = stage === 'severe' || stage === 'severed', first = lasting && !this.warned;
    this.warned = lasting;
    return first ? ' · 피가 저절로 멎지 않는다' : '';
  },
  sever(p) { // 팔다리가 잘렸다: 붉은 선이 스치고 화면이 크게 흔들린다
    const y = p.y - p.height * (p.part.endsWith('Arm') ? 0.6 : 0.3);
    Effects.hit(p.x, y, p.dir, '#d8483f', 3);
    this.shake.add(9, p.dir * 0.8);
    Effects.blood(p.x, y, p.dir, 22, HERO_BLOOD, 420);
    if (p.seized) this.seized(p, y);
  },
  // 덩굴이 팔을 잡아 뜯었다: 화면이 멈추고 갈라진다. 잘린 팔이 덩굴 쪽으로 끌려가며 돈다
  seized(p, y) {
    this.hitStop.start(0.24, player);
    Hud.cut = Hud.cutTime; this.shake.add(16, p.dir, 0.4);
    Effects.spray(p.x, y, p.dir > 0 ? Math.PI : 0, 1.7, 34, 620, '#d8483f', 0.7); Effects.spray(p.x, y, -Math.PI / 2, 1.2, 16, 480, '#8d1f2a', 0.8);
    Effects.ring(p.x, y, 190, '#ff4636');
    Effects.add(1.1, (ctx, t) => {
      const k = 1 - t, x = p.x - p.dir * 250 * k, h = y - 210 * k + 330 * k * k, a = k * 13 * -p.dir, at = d => [x + Math.cos(a) * d, h + Math.sin(a) * d];
      if (h > p.y) return;
      Brush.blade(ctx, at(-17), at(15), 13, '#1c2230', t * 3, 0.4); Brush.blade(ctx, at(8), at(20), 8, '#e8b894', t * 3); Brush.dot(ctx, ...at(-17), 8, '#c4303a', t * 3);
    });
  },

  // ── 기생목 ──
  vineRise(p) { // 촉수가 고개를 든다. 땅에서 나올 때는 흙이 튄다
    if (p.attack.sprout !== 'ground') return;
    for (const x of p.attack.field ? [0.06, 0.28, 0.72, 0.94].map(k => lerp(p.x1, p.x2, k)) : [p.x1]) { Effects.dust(x, p.ground, 0, 7); Effects.spray(x, p.ground - 4, -Math.PI / 2, 1.2, 7, 260, SOIL, 0.45); }
    this.shake.add(1.6, 0, 0.6);
  },
  vineStrike(p) {
    const { attack } = p, red = attack.canParry === false, color = red ? '#ff5a46' : SAP, weight = HitFeel.of(attack).weight;
    if (attack.field) { // 땅 전체가 터진다
      for (let i = 0; i <= 10; i++) { const x = lerp(p.x1, p.x2, i / 10); Effects.spray(x, p.ground - 6, -Math.PI / 2, 0.9, 7, 560, i % 2 ? SOIL : '#ff7a5a', 0.5); Effects.dust(x, p.ground, 0, 3); }
      this.shake.add(11, 0, 1); return;
    }
    if (attack.sprout === 'ground') { Effects.ground(p.x1, p.ground, 0.75); Effects.spray(p.x1, p.ground - 6, -Math.PI / 2, 0.8, 10, 480, SOIL, 0.5); }
    else Effects.add(0.16, (ctx, t) => Brush.ring(ctx, p.x2, p.y2, 46 * (1 - t), 2 + 6 * t, color, t)); // 떠난 자리의 충격
    this.shake.add(2.4 + 3 * weight, p.facing * (attack.fromBehind ? -0.5 : 0.5));
  },
  vineReturn(p) { // 뻗은 촉수가 끌려 돌아간다. 끝이 멈춘 자리에서 수액이 튄다
    if (p.attack.field) return;
    const color = p.attack.canParry === false ? '#8d2f34' : '#55743c', way = Math.atan2(p.y2 - p.y1, p.x2 - p.x1);
    Effects.add(0.2, (ctx, t) => { const end = [lerp(p.x1, p.x2, t * t), lerp(p.y1, p.y2, t * t) + Math.sin(t * 9) * 7 * (1 - t)]; Brush.blade(ctx, [p.x1, p.y1], end, 15 * t + 2, '#1c2420', t, 0.3); Brush.blade(ctx, [p.x1, p.y1], end, 10 * t + 1, color, t, 0.3); });
    Effects.spray(p.x2, p.y2, way, 0.9, 7, 340, p.attack.canParry === false ? '#ff8a6a' : SAP, 0.3);
  },
  // 등장: 땅이 갈라지고, 뿌리가 뚫고 올라오고, 포효한다
  rootCrack(p) { for (let i = -2; i <= 2; i++) { Effects.dust(p.x + i * 46, p.y, 0, 5); Effects.spray(p.x + i * 46, p.y - 3, -Math.PI / 2, 1, 4, 300, SOIL, 0.5); } this.shake.add(5, 0, 0.8); },
  rootBurst(p) {
    for (const side of [-1, 1]) for (const d of [70, 150, 235]) { // 둘레의 땅을 뚫고 솟았다가 가라앉는 촉수
      const x = p.x + side * d, tall = 190 - d * 0.35, bend = side * (20 + d * 0.12);
      Effects.ground(x, p.y, 0.7); Effects.spray(x, p.y - 6, -Math.PI / 2, 0.8, 9, 560, SOIL, 0.6);
      Effects.add(1.1, (ctx, t) => { const h = tall * Math.min(1, (1 - t) * 7) * Math.min(1, t * 2.4), sway = Math.sin(t * 16 + d) * 9;
        Brush.blade(ctx, [x, p.y + 6], [x + bend + sway, p.y - h], 27, '#1c2420', 1, 0.25); Brush.blade(ctx, [x, p.y + 6], [x + bend + sway, p.y - h], 18, '#55743c', 1, 0.25); });
    }
    this.shake.add(13, 0, 1);
  },
  rootRoar(p) {
    for (const [r, life] of [[260, 0.35], [460, 0.55], [680, 0.75]]) Effects.ring(p.x, p.y - p.height * 0.6, r, SAP, { life, width: 9 });
    Effects.spray(p.x, p.y - p.height, -Math.PI / 2, 6.2, 40, 620, '#7f9a4a', 1); this.shake.add(15, 0, 0.5);
  },
  // 최후: 껍질이 갈라지고 잎이 지고, 끝내 무너진다
  wither(p) {
    Effects.spray(p.x, p.y - p.height * (0.4 + Math.random() * 0.8), -Math.PI / 2, 3.6, 16, 230, '#8a7a62', 1.1);
    for (let i = 0; i < 9; i++) { const x = p.x + (Math.random() - 0.5) * 210, y = p.y - p.height * (0.9 + Math.random() * 0.5), sway = Math.random() * 6; Effects.add(1.6, (ctx, t) => { const k = 1 - t; Brush.dot(ctx, x + Math.sin(k * 7 + sway) * 22, Math.min(p.y - 2, y + k * 230), 6, '#8d7a4c', t * 2); }); } // 지는 잎
    this.shake.add(3, 0.4);
  },
  treeCollapse(p) {
    for (const d of [-120, -60, 0, 60, 120]) { Effects.ground(p.x + d, p.y, 1); Effects.dust(p.x + d, p.y, 0, 12); }
    Effects.spray(p.x, p.y - 60, -Math.PI / 2, 3, 46, 520, '#6f6259', 1); this.shake.add(14, 0, 1);
  },
  // 포자: 싸우는 동안 공기 중에 떠다닌다. 다칠수록 짙고 붉어지고, 쓰러지면 재가 되어 가라앉는다
  sporeWait: 0,
  spores(boss, camera, dt) {
    if (!boss.type.glow || boss.dormant || (boss.state === 'dead' && boss.timer > boss.fadeTime) || (this.sporeWait -= dt) > 0) return;
    const dead = boss.state === 'dead', color = dead ? '#8a8078' : boss.type.glow[Math.min(2, boss.phase)];
    this.sporeWait = 0.085 - boss.phase * 0.015;
    const near = Math.random() < 0.4, x = near ? boss.origin.x + (Math.random() - 0.5) * 260 : camera.x + Math.random() * camera.w, y = boss.origin.y - 20 - Math.random() * (near ? 250 : 330), drift = (Math.random() - 0.5) * 90, sway = Math.random() * 6, size = 2 + Math.random() * 4;
    Effects.add(2.4 + Math.random() * 1.4, (ctx, t) => { const k = 1 - t; Brush.dot(ctx, x + drift * k + Math.sin(k * 6 + sway) * 14, Math.min(boss.origin.y - 2, y + (dead ? 120 : -46) * k), size, color, Math.min(1, k * 5, t * 3) * 0.6); });
  },
  save(p) { Effects.ring(p.x, p.y - 45, 90, '#9fdcff'); },
  recalled() { Effects.ring(player.origin.x, player.origin.y - 45, 220, '#9fdcff'); },
  swap(p) { Hud.say(p.weapon.name); },
  hit(h) { this.strike(h, HERO_HIT, 1, 1, h.feel.edge === 'cut' ? 'spark' : undefined); this.wound(h); Hud.addCombo(); this.blocked = 0; },
  // 베인 적의 몸에서 튀는 것: 바닥에 자국을 남기는 피(기름, 수액)와 밀려난 발의 먼지. 무거운 공격은 쇳조각도 튄다
  wound({ at, dir, feel, target }) {
    Effects.blood(at.x, at.y, dir, Math.round(4 + 8 * feel.weight), target.type.blood);
    if (feel.weight > 0.5) { Effects.shards(at.x, at.y, dir, 5, COGS); Effects.dust(target.origin.x + dir * 10, target.origin.y, dir, 6); }
  },
  deflect(h) { this.spark(h.at.x - h.dir * 10, h.at.y, -h.dir, '#aeb9c4', 0.6 + h.feel.weight); Effects.embers(h.at.x - h.dir * 10, h.at.y, -h.dir, 5, EMBER); this.explain(); }, // 쇠에 튕긴 불꽃은 내 쪽으로 튄다
  // 막히는 공격을 계속 되풀이하면 이유를 알려준다. 한 판에 세 번까지만
  blocked: 0, explained: 0,
  explain() {
    if (++this.blocked < 4 || this.explained >= 3) return;
    this.blocked = 0; this.explained++;
    Hud.say('빈틈이 없다. 피하거나 튕겨 낸 다음에 베어라');
  },
  hitHeavy(h) {
    this.blocked = 0;
    const last = h.feel.punch > 1, crit = last && h.feel.edge === 'cut';
    this.strike(h, HERO_HIT, 1, last ? 1.45 : 1, crit ? 'crit' : undefined); this.wound(h);
    if (!crit) Effects.ring(h.at.x, h.at.y, 45 + 35 * h.feel.weight, '#ffe2a8');
    if (last) this.finish(h);
    Hud.addCombo();
  },
  // 연타의 마지막 한 방: 맞은 자리를 가로지르는 흰 베기 선, 크게 튀는 불똥과 쇳조각과 피, 발밑이 울린다
  finish(h) {
    const { at, dir, target } = h, { x, y, way } = at, feet = target.origin, from = [x - way.x * 160, y - way.y * 160], to = [x + way.x * 160, y + way.y * 160];
    Effects.add(0.16, (ctx, t) => { Brush.blade(ctx, from, to, 26 * t, STEEL.edge, 0.4); Brush.blade(ctx, from, to, 14 * t, STEEL.core); });
    Effects.embers(x, y, dir, 14, EMBER); Effects.shards(x, y, dir, 6, COGS); Effects.blood(x, y, dir, 10, target.type.blood);
    Effects.dust(feet.x, feet.y, 0, 10); Effects.ground(feet.x, feet.y, 0.9);
    this.sound.play('hitFinish', this.placed(h, {}));
  },
  death(h) {
    if (h.bled) { Effects.dust(h.x, h.y, 0, 6); return; } // 힘없이 쓰러진다
    this.strike(h, WOUND, 1, 1.3);
    Effects.blood(h.at.x, h.at.y, h.dir, 24, HERO_BLOOD, 380);
  },
  parry(h) {
    PixelFx.parry(h.x, h.y, PARRY_TONES);
    Effects.spray(h.x, h.y, h.dir > 0 ? 0 : Math.PI, 2.2, 22, 380 * Math.sqrt(2.6), '#bff4ff'); // 튀는 불꽃
    this.shake.add(2.6 * 2.4, h.dir * 0.4);
    Effects.embers(h.x, h.y, h.dir, 16, EMBER);
    Effects.dust(player.origin.x, player.origin.y, -h.dir, 6); // 밀려나며 버틴 발
  },
  attackStep(p) {
    Effects.ring(p.x, p.y, 70, '#bff4ff');
    Effects.dust(p.x, p.y, 0, 8);
  },
  bossStart(p) { if (p.rises) return; Effects.ring(p.x, p.y - 90, 420, '#ff7a4d'); this.shake.add(10); },
  rest(p) { Effects.ring(p.x, p.y - 58, 130, '#ffe2a8'); Hud.say('시간의 틈: 상처가 사라졌습니다'); },
  enemyDown(h) { // 마지막 일격: 한 번 더 크게 베이고 시간이 잠깐 늘어진다
    const size = h.boss ? 1.8 : 1, feet = h.y + h.height / 2;
    if (h.feel) this.strike(h, STEEL, 1.3, 1.35 * size);
    Effects.ring(h.x, h.y, 150 * size, '#ffe2a8');
    Effects.spray(h.x, h.y, -Math.PI / 2, 2.6, Math.round(14 * size), 420, '#d2a75c', 0.6); // 튀어 나가는 태엽 조각
    Effects.dust(h.x, feet, 0, Math.round(10 * size));
    Effects.shards(h.x, h.y, 0, Math.round(7 * size), COGS);
    if (h.boss) this.hitStop.start(BOSS_DOWN_STOP, h.target);
  },

  // 한 가지 색의 잔상. 팔다리가 겹친 곳이 진해지지 않게 따로 그려 두고 통째로 옅게 한다
  // 캔버스를 매번 새로 만들면 그래픽 메모리가 쌓이므로 몇 장을 돌려 쓴다
  sheets: [], nextSheet: 0,
  silhouette(player, color) {
    const x = Brush.snap(player.origin.x), y = Brush.snap(player.origin.y), draw = player.afterimage(color), i = this.nextSheet++ % 10;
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
  update(player, dt) { // 대시와 위빙, 강한 공격의 잔상
    this.streakTime -= dt;
    // 시간 감속 중에는 움직일 때마다 분홍빛 잔상이 남는다
    const slipping = player.timeSlip && (Math.abs(player.vx) > 40 || !!player.action);
    const heavy = player.action?.phase === 'active' && player.action.attack.heavy;
    if ((!player.dashing && !player.weaving && !slipping && !heavy) || (this.ghostWait -= dt) > 0) return;
    if (player.weaving && player.character.look.ownGhost) return;
    const ghost = player.weaving ? player.character.weave.ghost : slipping && !player.dashing ? { color: '#ff9ccf', life: 0.28, every: 0.035 } : { color: null, life: 0.22, every: 0.03 };
    const draw = ghost.color ? this.silhouette(player, ghost.color) : player.afterimage(), alpha = ghost.color ? 0.5 : 0.3;
    this.ghostWait = ghost.every;
    Effects.add(ghost.life, (ctx, t) => { ctx.globalAlpha = alpha * t; draw(ctx); });
  }
};
