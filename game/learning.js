// 회귀자의 능력: 겪은 공격을 기억하고 미래를 본다. 모든 적과 공격에 똑같이 적용되므로 새로 추가해도 고칠 필요가 없다.
// 경험 = 그 공격을 몸으로 겪은 횟수 (맞기, 막기, 패링, 위빙, 밟기). 그 공격에 쓰러지면 LEARNING.death번 겪은 것으로 센다
const LEARNING_STAGES = [
  { at: 1, id: 'omen', name: '희미한 예감', text: '의 기척이 희미하게 느껴진다' },
  { at: 3, id: 'range', name: '강한 공격의 범위', text: '이 덮칠 자리가 어렴풋이 보인다' },
  { at: 5, id: 'timing', name: '타이밍', text: '이 닿는 순간을 알 것 같다' },
  { at: 10, id: 'path', name: '미래의 궤적', text: '의 미래가 보인다' }
];
const LEARNING = {
  color: '127,208,255',
  omen: 0.4,       // 공격 시작 몇 초 전부터 무기가 빛나는지
  range: 0.5,      // 몇 초 전부터 범위(화살은 궤적)가 보이는지
  death: 3,        // 그 공격에 쓰러지면 이만큼 겪은 것으로 센다. 회귀자는 죽음에서 가장 많이 배운다
  timing: 0.45,    // 몇 초 전부터 고리가 모여드는지
  ease: 1.3,       // 타이밍을 익힌 공격에 대한 패링과 위빙 판정 시간의 배율
  // 닿기 lead초(게임 시간) 전부터 scale배로 느려진다. 실제로는 lead / scale = 0.3초
  focus: { lead: 0.12, scale: 0.4 }
};

class LearningSystem {
  // enabled: 지금 캐릭터에게 이 능력이 있는지 알려주는 함수
  constructor(learning, slow, enemyTypes, enabled = () => true) {
    this.learning = learning; this.slow = slow; this.enabled = enabled;
    for (const type of Object.values(enemyTypes))
      for (const attack of type.attacks) learning.register(AttackLearning.keyOf(type, attack));
  }
  level(enemy) { return this.learning.level(AttackLearning.keyOf(enemy.type, enemy.action.attack)); }
  knows(enemy, stageId) {
    return this.enabled() && !!enemy.action && this.learning.has(AttackLearning.keyOf(enemy.type, enemy.action.attack), stageId);
  }
  // 공격을 한 번 겪었다. 새로 열린 단계가 있으면 알릴 말을 돌려준다
  experience(enemyType, attack, times = 1) {
    if (!this.enabled()) return '';
    let stage = null;
    for (let i = 0; i < times; i++) stage = this.learning.learn(AttackLearning.keyOf(enemyType, attack)) ?? stage;
    return stage ? `'${attack.name}'${stage.text}` : '';
  }

  // 외운 공격이 오는 동안 패링과 위빙이 쉬워지고, 완전히 외운 공격은 닿기 직전에 시간이 느려진다 (공격 한 번에 한 번만)
  update(enemies, player) {
    const coming = enemies.filter(e => e.action && (e.action.phase === 'windup' || e.action.phase === 'active'));
    player.insight = coming.some(e => this.knows(e, 'timing')) ? LEARNING.ease : 1;
    if (player.dead) return;
    const { lead, scale } = LEARNING.focus;
    for (const e of coming) {
      const a = e.action;
      if (a.focused || !this.knows(e, 'path')) continue;
      const time = Combat.timeToHit(e, player, lead);
      if (time === null) continue;
      a.focused = true;
      this.slow.start({ scale, seconds: Math.max(time, 0.08) / scale });
      Events.emit('focus');
    }
  }

  // 0~1: 공격이 시작되기 span초 전부터 차오른다
  static rising(action, span) {
    return action.phase === 'windup' ? clamp(1 - (action.attack.windup - action.time) / span, 0, 1) : 0;
  }
  // 적 뒤에 그리는 미래의 모습. 화면 표시가 아니라 회귀자의 눈에 보이는 푸른 환영이다
  // world를 주면 활을 겨눈 적의 화살이 날아갈 길도 그린다
  draw(ctx, enemy, world = null) {
    if (!this.knows(enemy, 'omen')) return;
    const { action: a, origin, facing } = enemy, { rising } = LearningSystem, blue = alpha => `rgba(${LEARNING.color},${alpha})`;
    if (a.phase !== 'windup') return;
    const all = this.knows(enemy, 'path');
    const { shot } = a.attack;
    if (shot) { // 3회부터 놓기 직전에 희미하게, 10회부터 겨누는 내내 또렷하게
      const seen = all ? Math.min(1, a.time / 0.2) : this.knows(enemy, 'range') ? 0.65 * rising(a, LEARNING.range) : 0;
      if (seen > 0 && a.aim && world) Prediction.drawFlight(ctx, { ...enemy.muzzle, w: 4, h: 4, ...a.aim, gravityScale: shot.gravityScale }, world, LEARNING.color, seen * 1.5);
    } else if (all || (this.knows(enemy, 'range') && attackValue(a.attack, 'stun') === 'heavy'))
      Prediction.drawRange(ctx, enemy, blue(0.16 * rising(a, LEARNING.range)));
    if (all && !shot) Prediction.drawEcho(ctx, enemy, LEARNING.color);
    // 무기가 푸르게 떨린다. 겪을수록 또렷하다
    const glow = rising(a, LEARNING.omen) * Math.min(0.6, 0.2 + this.level(enemy) * 0.05), s = Combat.segment(enemy.weapon, origin, facing);
    ctx.save();
    ctx.strokeStyle = blue(glow); ctx.lineCap = 'round'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    if (this.knows(enemy, 'timing')) { // 고리가 무기 끝으로 모여들다 닫히는 순간 공격이 시작된다
      const t = rising(a, LEARNING.timing);
      ctx.strokeStyle = blue(0.8 * t); ctx.lineWidth = 1.5 + 2.5 * t;
      ctx.beginPath(); ctx.arc(s.x2, s.y2, 8 + 52 * (1 - t), 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  // 아는 공격이 다가오면 회귀자에게서 푸른 빛이 번진다
  drawAwakening(ctx, enemies, player) {
    const strength = Math.max(0, ...enemies.map(e => this.knows(e, 'omen') ? LearningSystem.rising(e.action, LEARNING.omen) * Math.min(1, this.level(e) / 10 + 0.2) : 0));
    if (player.dead || strength <= 0) return;
    const { x, y } = player.origin, g = ctx.createRadialGradient(x, y - player.h * 0.8, 2, x, y - player.h * 0.6, 62);
    g.addColorStop(0, `rgba(${LEARNING.color},${0.55 * strength})`); g.addColorStop(1, `rgba(${LEARNING.color},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - 64, y - player.h - 40, 128, player.h + 50);
  }
  // 날아오는 것(던진 무기, 화살)의 예상 경로. 화살은 3회 이상 겪어야 보인다
  drawFlights(ctx, bodies, world) {
    if (!this.enabled()) return;
    for (const b of bodies) if (b && !b.stuck && !b.grounded && (!b.action || (b.flying && this.knows(b, 'range')))) Prediction.drawFlight(ctx, b, world, LEARNING.color);
  }
}
