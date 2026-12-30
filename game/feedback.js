// 게임에서 일어난 일 → 소리와 이펙트. 느낌을 바꾸고 싶으면 이 파일을 수정한다.
const PARRY_SLOW = { scale: 0.25, seconds: 0.18 }; // 패링 성공 순간의 슬로우모션 (모든 적 공통)
const STEP_SLOW = { scale: 0.3, seconds: 0.12 };   // 공격을 밟은 순간

const Feedback = {
  ghostWait: 0,
  init(sound, slow, hitStop) {
    this.slow = slow;
    Events.on((name, data) => {
      sound.play(name);
      hitStop.start(data?.hitStop); // 히트스톱은 공격 데이터가 정한다
      if (this[name]) this[name](data);
    });
  },
  jump(p) { Effects.dust(p.x, p.y, 0, 5); },
  land(p) { Effects.dust(p.x, p.y, 0, 5 + p.impact * 10); Effects.shake = Math.max(Effects.shake, p.impact * 6); },
  landHeavy(p) { // 높은 곳에서 떨어질수록 크게 울린다
    Effects.dust(p.x, p.y, 0, 18);
    Effects.ring(p.x, p.y, 60 + p.impact * 50, '#c3d3c4');
    Effects.shake = Math.max(Effects.shake, 6 + p.impact * 12);
  },
  heavyStep(p) { Effects.dust(p.x, p.y, 0, 3); Effects.shake = Math.max(Effects.shake, 1.5); },
  clash(h) { Effects.hit(h.x, h.y, h.dir, '#ffd27a', 1.8); },
  disarm() { Hud.say('검을 놓쳤습니다! 다가가면 줍습니다'); },
  weaponStick(p) { Effects.hit(p.x, p.y, 0, '#c3d3c4', 0.5); },
  dash(p) { Effects.dust(p.x, p.y, -p.facing, 9); this.ghostWait = 0; },
  weave(p) { Effects.dust(p.x, p.y, 0, 2); this.ghostWait = 0; },
  postureBreak(p) {
    Effects.hit(p.x, p.y - p.height * 0.6, 0, '#ffd27a', 2.4);
    Effects.ring(p.x, p.y - p.height * 0.6, 170, '#ffd27a');
  },
  evade(p) { // 공격이 스쳐 간 순간
    Effects.ring(p.x, p.y - 45, 60, p.color);
    if (p.slow) this.slow.start(p.slow);
  },
  guard(p) { Effects.hit(p.x - p.dir * 26, p.y - 58, -p.dir, '#ffd27a', 0.8); },
  grab(p) { Effects.dust(p.x + p.facing * 16, p.y - 84, 0, 3); },
  armor(h) { Effects.ring(h.x, h.y, 110, '#ffb27a'); },
  fracture(p) { Effects.ring(p.x, p.y - p.height * 0.55, 60, '#f0e6cd'); }, // 뼈가 부러졌다
  hurt(p) {
    Effects.hit(p.x, p.y - 60, p.dir, '#ff6b57', 2);
    if (p.text) Hud.say(p.text);
  },
  sever(p) { // 팔다리가 잘렸다: 붉은 선이 스치고 화면이 크게 흔들린다
    const y = p.y - p.height * (p.part.endsWith('Arm') ? 0.6 : 0.3);
    Effects.hit(p.x, y, p.dir, '#d8483f', 3);
    Effects.shake = Math.max(Effects.shake, 12);
    this.slow.start({ scale: 0.3, seconds: 0.25 });
  },
  save(p) { Effects.ring(p.x, p.y - 45, 90, '#9fdcff'); },
  recalled() { Effects.ring(player.origin.x, player.origin.y - 45, 220, '#9fdcff'); },
  momentLost(p) { Effects.hit(p.x, p.y - 45, 0, '#9fdcff', 1.6); },
  resetStart(p) { Effects.ring(p.x, p.y - 58, 80, '#ffe2a8'); },
  resetStrike(p) { Effects.ring(p.x, p.y - 58, 240, '#ffe2a8'); }, // 시계의 빛이 퍼지며 암전된다
  swap(p) { Hud.say(p.weapon.name); },
  hit(h) { Effects.hit(h.x, h.y, h.dir, '#fff1c9', 1); Hud.addCombo(); },
  deflect(h) { Effects.hit(h.x - h.dir * 14, h.y, -h.dir, '#aeb9c4', 0.5); },
  hitHeavy(h) { Effects.hit(h.x, h.y, h.dir, '#ffe2a8', 2.2); Hud.addCombo(); },
  death(h) {
    if (h.bled) Effects.dust(h.x, h.y, 0, 6); // 힘없이 쓰러진다
    else Effects.hit(h.x, h.y, h.dir, '#ff6b57', 2.5);
  },
  parry(h) {
    Effects.hit(h.x, h.y, h.dir, '#bff4ff', 2.6);
    Effects.ring(h.x, h.y, 130, '#ffffff');
    this.slow.start(PARRY_SLOW);
  },
  attackStep(p) {
    Effects.ring(p.x, p.y, 70, '#bff4ff');
    Effects.dust(p.x, p.y, 0, 8);
    this.slow.start(STEP_SLOW);
  },
  bossStart(p) { Effects.ring(p.x, p.y - 90, 420, '#ff7a4d'); Effects.shake = 14; },
  rest(p) { Effects.ring(p.x, p.y - 58, 130, '#ffe2a8'); Hud.say('시간의 틈: 상처가 사라졌습니다'); },
  enemyDown(h) { Effects.ring(h.x, h.y, 150, '#ffe2a8'); },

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
      Effects.add(0.4, (ctx, t) => { ctx.globalAlpha = Math.min(1, t * 2); ctx.fillStyle = '#b8342f'; ctx.beginPath(); ctx.arc(x, y + (1 - t) ** 2 * h * 0.45, size, 0, 7); ctx.fill(); });
    }
  },
  update(player, dt) { // 대시와 위빙의 잔상
    if ((!player.dashing && !player.weaving) || (this.ghostWait -= dt) > 0) return;
    const ghost = player.weaving ? player.character.weave.ghost : { color: null, life: 0.22, every: 0.03 };
    const draw = ghost.color ? this.silhouette(player, ghost.color) : player.afterimage(), alpha = ghost.color ? 0.5 : 0.3;
    this.ghostWait = ghost.every;
    Effects.add(ghost.life, (ctx, t) => { ctx.globalAlpha = alpha * t; draw(ctx); });
  }
};
