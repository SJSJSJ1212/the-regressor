// 화면 표시(UI)
const Hud = {
  message: '', messageTime: 0, // 잠깐 떴다 사라지는 안내
  rewind: 0,                   // 회귀 연출이 남은 시간
  combo: 0, comboTime: 0,      // 연속으로 맞힌 횟수
  addCombo() { this.combo = this.comboTime > 0 ? this.combo + 1 : 1; this.comboTime = 1.2; },
  say(text) { this.message = text; this.messageTime = 2.2; },
  update(dt) {
    this.messageTime = Math.max(0, this.messageTime - dt);
    this.rewind = Math.max(0, this.rewind - dt);
    this.comboTime = Math.max(0, this.comboTime - dt);
  },

  // 세이브 포인트: 바닥에 꽂힌 작은 시계
  drawSavePoint(ctx, { x, y }) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#ffe2a8'; ctx.lineCap = 'round';
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = '#1d3142'; ctx.beginPath(); ctx.arc(0, -36, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -43); ctx.lineTo(0, -36); ctx.lineTo(-5, -33); ctx.stroke();
    ctx.restore();
  },
  // 회귀 순간: 시계 고리가 플레이어에게 모여든다
  drawRewind(ctx, { x, y }) {
    if (!this.rewind) return;
    const t = this.rewind / 0.5;
    ctx.save(); ctx.translate(x, y - 45); ctx.rotate(t * 3);
    ctx.globalAlpha = t; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 30 + t * 190, 0, 7); ctx.stroke();
    ctx.restore();
  },
  // 화면 고정 정보: 캐릭터 상태, 연속 타격, 안내
  drawStatus(ctx, w, status) {
    ctx.save();
    ctx.font = '600 20px "Malgun Gothic", sans-serif'; ctx.fillStyle = '#f3f7f2';
    ctx.shadowColor = '#12202c'; ctx.shadowBlur = 6;
    ctx.fillText(status, 28, 42);
    if (this.combo > 1 && this.comboTime) {
      ctx.globalAlpha = Math.min(1, this.comboTime * 3); ctx.textAlign = 'right';
      ctx.font = `800 ${34 + Math.max(0, this.comboTime - 1.05) * 90}px "Malgun Gothic", sans-serif`; // 맞힌 순간 커진다
      ctx.fillText(`${this.combo} HIT`, w - 32, 60);
      ctx.globalAlpha = 1;
    }
    if (this.messageTime) {
      ctx.globalAlpha = Math.min(1, this.messageTime * 3); ctx.textAlign = 'center';
      ctx.font = '600 24px "Malgun Gothic", sans-serif'; ctx.fillStyle = '#ffe2a8';
      ctx.fillText(this.message, w / 2, 130);
    }
    ctx.restore();
  },
  drawEnemyHealth(ctx, enemy) {
    if (enemy.state === 'dead' || enemy.state === 'idle') return;
    const n = enemy.type.hp, w = 9, gap = 3, total = n * (w + gap) - gap;
    const x = enemy.origin.x - total / 2, y = enemy.y - 48;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < enemy.hp ? '#f0e6cd' : 'rgba(18,32,44,.55)';
      ctx.fillRect(x + i * (w + gap), y, w, 5);
    }
  },
  // 슬로우모션: 화면 가장자리가 푸르게 물든다
  drawSlow(ctx, w, h) {
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(150,235,255,0)'); g.addColorStop(1, 'rgba(150,235,255,.38)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  },
  // 사망하면 화면이 서서히 어두워진다
  drawDeathFade(ctx, w, h, amount) {
    if (amount <= 0) return;
    ctx.fillStyle = `rgba(10,18,26,${Math.min(1, amount)})`;
    ctx.fillRect(0, 0, w, h);
  }
};
