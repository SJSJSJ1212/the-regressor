// 학습 단계의 효과. 모든 적과 공격에 똑같이 적용되므로 새 적이나 공격을 추가해도 고칠 필요가 없다.
const LEARNING_STAGES = [
  { at: 1, id: 'countdown', name: '카운트다운' },
  { at: 2, id: 'range', name: '공격 범위 표시' },
  { at: 10, id: 'focus', name: '슬로우모션' }
];
const LEARNING = {
  countdown: 0.3,  // 공격 시작 몇 초 전부터 셀지
  range: 0.5,      // 공격 시작 몇 초 전부터 범위를 보여줄지
  // 닿기 lead초(게임 시간) 전부터 scale배로 느려진다. 실제로는 lead / scale = 0.3초
  focus: { lead: 0.12, scale: 0.4 }
};

class LearningSystem {
  // enabled: 지금 캐릭터가 공격을 학습하는지 알려주는 함수
  constructor(learning, slow, enemyTypes, enabled = () => true) {
    this.learning = learning; this.slow = slow; this.enabled = enabled;
    for (const type of Object.values(enemyTypes))
      for (const attack of type.attacks) learning.register(AttackLearning.keyOf(type, attack));
  }
  knows(enemy, stageId) {
    return this.enabled() && this.learning.has(AttackLearning.keyOf(enemy.type, enemy.action.attack), stageId);
  }
  // 이 공격에 죽었다: 학습도를 올리고 안내 문구를 돌려준다
  onDeath(enemyType, attack) {
    if (!this.enabled()) return '';
    const key = AttackLearning.keyOf(enemyType, attack), stage = this.learning.learn(key);
    return `'${attack.name}' 학습도 ${this.learning.level(key)}` + (stage ? ` · ${stage.name} 해금` : '');
  }

  // 지금 움직임대로라면 몇 초 뒤에 맞는지. limit 안에 맞지 않으면 null
  timeToHit(enemy, player, limit) {
    const { action } = enemy, hurt = player.hurtbox, { windup, active, radius } = action.attack, step = 1 / 120;
    for (let t = 0; t <= limit; t += step) {
      const p = (action.time + t - windup) / active;
      if (p < 0) continue;
      if (p >= 1) return null;
      const fall = player.grounded ? 0 : player.vy * t + Physics.gravity * player.gravityScale * t * t / 2;
      const box = { x: player.x + player.vx * t, w: player.w, h: hurt.h,
        y: hurt.y - player.y + Math.min(player.y + fall, Math.max(player.y, enemy.origin.y - player.h)) }; // 바닥 아래로는 떨어지지 않는다
      if (Combat.hits(Combat.segment(Combat.pathAt(action.attack, p), enemy.origin, enemy.facing), radius, box)) return t;
    }
    return null;
  }
  // 충분히 학습한 공격이 닿기 직전이면 시간을 늦춘다. 공격 한 번에 한 번만
  update(enemies, player) {
    if (player.dead) return;
    const { lead, scale } = LEARNING.focus;
    for (const e of enemies) {
      const a = e.action;
      if (!a || a.focused || (a.phase !== 'windup' && a.phase !== 'active') || !this.knows(e, 'focus')) continue;
      const time = this.timeToHit(e, player, lead);
      if (time === null) continue;
      a.focused = true;
      this.slow.start({ scale, seconds: Math.max(time, 0.08) / scale });
      Events.emit('focus');
    }
  }

  static countdownText(action) {
    const left = action.attack.windup - action.time;
    if (left <= 0 || left > LEARNING.countdown + 1e-9) return '';
    return (Math.ceil(left * 10 - 1e-6) / 10).toFixed(1);
  }
  drawRange(ctx, enemy) {
    const a = enemy.action;
    if (!a || a.phase !== 'windup' || a.attack.windup - a.time > LEARNING.range || !this.knows(enemy, 'range')) return;
    Prediction.drawRange(ctx, a.attack, enemy.origin, enemy.facing, 'rgba(255,60,60,.32)');
  }
  drawCountdown(ctx, enemy) {
    if (!enemy.action || !this.knows(enemy, 'countdown')) return;
    const text = LearningSystem.countdownText(enemy.action);
    if (!text) return;
    ctx.save();
    ctx.font = '800 38px "Malgun Gothic", sans-serif'; ctx.textAlign = 'center';
    ctx.lineJoin = 'round'; ctx.lineWidth = 7;
    ctx.strokeStyle = '#12202c'; ctx.fillStyle = '#ffd27a';
    ctx.strokeText(text, enemy.origin.x, enemy.y - 64);
    ctx.fillText(text, enemy.origin.x, enemy.y - 64);
    ctx.restore();
  }
}
