// 회귀자의 능력: 겪은 공격을 기억하고 미래를 본다. 모든 적과 공격에 똑같이 적용되므로 새로 추가해도 고칠 필요가 없다.
// 경험 = 그 공격을 몸으로 겪은 횟수 (맞기, 막기, 패링, 위빙, 밟기). 그 공격에 쓰러지면 LEARNING.death번 겪은 것으로 센다
const LEARNING_STAGES = [
  { at: 1, id: 'omen', name: '희미한 예감', text: '의 기척이 희미하게 느껴진다' },
  { at: 3, id: 'range', name: '강한 공격의 범위', text: '$이 덮칠 자리가 어렴풋이 보인다' },
  { at: 5, id: 'timing', name: '타이밍', text: '$이 닿는 순간을 알 것 같다' },
  { at: 10, id: 'path', name: '미래의 궤적', text: '의 미래가 보인다' }
];
const LEARNING = {
  color: '127,208,255',
  omen: 0.4,       // 공격 시작 몇 초 전부터 무기가 빛나는지
  death: 3,        // 그 공격에 쓰러지면 이만큼 겪은 것으로 센다. 회귀자는 죽음에서 가장 많이 배운다
  timing: 0.45,    // 몇 초 전부터 고리가 모여드는지
  // 미래 예측: 공격이 닿기 before초(게임 시간) 전마다 시간이 짧게 느려지고 미래가 푸른 잔상으로 스친다.
  // at번 겪어야 그 순간이 열린다. 많이 겪을수록 더 일찍, 더 여러 번 본다
  visions: [{ before: 0.5, at: 10 }, { before: 0.3, at: 5 }, { before: 0.1, at: 3 }],
  linked: 0.1,     // 연속 공격의 둘째 타부터는 닿기 이만큼 전의 순간만 느려진다. 미래는 똑같이 보인다. 타마다 세 번씩 느려지면 박자가 무너진다
  slow: { weak: 0.6, strong: 0.3, seconds: 0.12 }, // 처음 볼 때와 완전히 외웠을 때의 시간 배율, 느려지는 실제 시간(초)
  fade: 0.17,      // 잔상이 사라지는 데 걸리는 게임 시간(초)
  master: 10,      // 이만큼 겪으면 완전히 외운 것이다
  // 겪은 횟수에 따라 넓어지는 패링과 위빙 판정의 배율. 몸이 강해진 것이 아니라 언제 올지 아는 것이다
  ease: [{ at: 10, scale: 1.4 }, { at: 5, scale: 1.25 }, { at: 3, scale: 1.1 }]
};

// 받침이 있으면 '이', 없으면 '가'
const subjectOf = word => (word.charCodeAt(word.length - 1) - 0xAC00) % 28 ? '이' : '가';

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
    return stage ? `'${attack.name}'${stage.text.replace('$이', subjectOf(attack.name))}` : '';
  }

  // 얼마나 또렷하게 기억하는지 0~1
  clarity(enemy) { return Math.min(1, this.level(enemy) / LEARNING.master); }

  // 외운 공격이 오는 동안 패링과 위빙이 쉬워지고, 닿기 0.5초, 0.3초, 0.1초 전에 미래가 스친다
  update(enemies, player) {
    player.insight = 1;
    if (!this.enabled() || player.dead) return;
    for (const e of enemies) {
      const a = e.action;
      if (!a || (a.phase !== 'windup' && a.phase !== 'active')) continue;
      const level = this.level(e), open = LEARNING.visions.filter(v => level >= v.at);
      if (!open.length) continue;
      player.insight = Math.max(player.insight, LEARNING.ease.find(s => level >= s.at)?.scale ?? 1);
      const next = open.filter(v => v.before < (a.seen ?? Infinity)); // 아직 보지 않은 순간들
      if (!next.length) continue;
      const time = LearningSystem.timeLeft(e, player, next[0].before);
      const now = time === null ? null : next.filter(v => time <= v.before).at(-1);
      if (!now) continue;
      a.seen = now.before; a.seenAt = a.time; // 스냅샷과 함께 저장되고 되돌아간다
      const { weak, strong, seconds } = LEARNING.slow, scale = lerp(weak, strong, this.clarity(e));
      if (a.linked && now.before > LEARNING.linked) continue; // 연속 공격의 박자를 지킨다
      this.slow.start({ scale, seconds });
      Events.emit('focus', { x: player.origin.x, y: player.origin.y, clarity: this.clarity(e) });
    }
  }
  // 몇 초 뒤에 닿는지. 활은 아직 쏘지 않았어도 화살이 날아올 시간까지 더한다
  static timeLeft(e, player, limit) {
    const { attack, phase, time } = e.action;
    if (!attack.shot || e.timeToHit) return Combat.timeToHit(e, player, limit);
    if (phase !== 'windup') return null;
    const left = attack.windup - time + Math.abs(player.origin.x - e.origin.x) / attack.shot.speed;
    return left <= limit ? left : null;
  }
  // 미래가 보이는 동안의 진하기 0~1. 스친 뒤 곧 사라진다
  static vision(action) { return action.seenAt === undefined ? 0 : clamp(1 - (action.time - action.seenAt) / LEARNING.fade, 0, 1); }

  // 0~1: 공격이 시작되기 span초 전부터 차오른다
  static rising(action, span) {
    return action.phase === 'windup' ? clamp(1 - (action.attack.windup - action.time) / span, 0, 1) : 0;
  }
  // 적 뒤에 그리는 미래의 모습. 화면 표시가 아니라 회귀자의 눈에 보이는 푸른 환영이다
  // world를 주면 활을 겨눈 적의 화살이 날아갈 길도 그린다
  draw(ctx, enemy, world = null) {
    if (!this.knows(enemy, 'omen')) return;
    const { action: a, origin, facing } = enemy, { rising } = LearningSystem, blue = alpha => `rgba(${LEARNING.color},${alpha})`;
    if (a.phase !== 'windup') { if (a.phase === 'active') this.drawVision(ctx, enemy, world); return; }
    this.drawVision(ctx, enemy, world);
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
  // 미래가 스치는 순간: 공격이 지나갈 궤적과 베는 방향, 강한 공격의 범위, 화살의 길. 실제 판정과 같은 계산이다
  drawVision(ctx, enemy, world) {
    const { action: a } = enemy, { shot } = a.attack, seen = LearningSystem.vision(a), strength = seen * lerp(0.45, 1, this.clarity(enemy));
    if (strength <= 0) return;
    if (shot) {
      if (a.aim && world) Prediction.drawFlight(ctx, { ...enemy.muzzle, w: 4, h: 4, ...a.aim, gravityScale: shot.gravityScale }, world, LEARNING.color, strength * 1.8);
      return;
    }
    if (attackValue(a.attack, 'stun') === 'heavy') Prediction.drawRange(ctx, enemy, `rgba(${LEARNING.color},${0.26 * strength})`);
    Prediction.drawSlash(ctx, enemy, LEARNING.color, strength);
  }
  // 아는 공격이 다가오면 회귀자에게서 푸른 빛이 번진다
  drawAwakening(ctx, enemies, player) {
    const strength = Math.max(0, ...enemies.map(e => this.knows(e, 'omen') ? LearningSystem.rising(e.action, LEARNING.omen) * Math.min(1, this.level(e) / 10 + 0.2) : 0));
    if (player.dead || strength <= 0) return;
    const { x, y } = player.origin, g = ctx.createRadialGradient(x, y - player.h * 0.8, 2, x, y - player.h * 0.6, 62);
    g.addColorStop(0, `rgba(${LEARNING.color},${0.55 * strength})`); g.addColorStop(1, `rgba(${LEARNING.color},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - 64, y - player.h - 40, 128, player.h + 50);
  }
  // 날아오는 것(던진 무기, 화살)의 예상 경로. 화살의 길은 미래가 스치는 순간에만 보인다
  drawFlights(ctx, bodies, world) {
    if (!this.enabled()) return;
    for (const b of bodies) if (b && !b.stuck && !b.grounded && !b.action) Prediction.drawFlight(ctx, b, world, LEARNING.color);
      else if (b?.flying && this.knows(b, 'omen')) {
        const strength = LearningSystem.vision(b.action) * lerp(0.45, 1, this.clarity(b));
        if (strength > 0) Prediction.drawFlight(ctx, b, world, LEARNING.color, strength * 1.8);
      }
  }
}
