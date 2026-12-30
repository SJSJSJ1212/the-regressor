// 화면 표시(UI)
const Hud = {
  message: '', messageTime: 0, // 잠깐 떴다 사라지는 안내
  rewind: 0,                   // 회귀 연출이 남은 시간
  fadeIn: 0,                   // 암전에서 돌아오는 남은 시간
  combo: 0, comboTime: 0,      // 연속으로 맞힌 횟수
  addCombo() { this.combo = this.comboTime > 0 ? this.combo + 1 : 1; this.comboTime = 1.2; },
  say(text) { this.message = text; this.messageTime = 2.2; },
  reset() { this.messageTime = this.fadeIn = this.rewind = this.comboTime = 0; },
  update(dt) {
    this.messageTime = Math.max(0, this.messageTime - dt);
    this.fadeIn = Math.max(0, this.fadeIn - dt);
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
  // 자세 게이지: 가득 찼을 때는 숨긴다. 무너지면 붉게 깜빡인다
  drawPosture(ctx, x, y, w, posture) {
    if (posture.ratio >= 1) return;
    ctx.fillStyle = 'rgba(18,32,44,.65)'; ctx.fillRect(x - w / 2, y, w, 5);
    const lost = posture.broken ? 1 : 1 - posture.ratio; // 깎인 만큼 가운데에서 차오른다
    ctx.fillStyle = posture.broken ? '#ff6b57' : '#ffd27a'; ctx.fillRect(x - w * lost / 2, y, w * lost, 5);
  },
  // 생존 방식마다 다른 표시. 새 방식을 만들면 그 이름으로 그리는 함수를 추가한다 (없으면 표시하지 않음)
  survival: {
    health(ctx, s) {
      for (let i = 0; i < s.options.max; i++) {
        ctx.fillStyle = i < s.left ? '#f0e6cd' : 'rgba(18,32,44,.55)';
        ctx.fillRect(i * 24, 0, 20, 8);
      }
    },
    bodyParts(ctx, s) { // 작은 몸 그림. 못 쓰는 부위는 붉은 점선
      const line = (part, ...points) => {
        const off = s.isDisabled(part) || s.state === 'Defeated';
        ctx.strokeStyle = off ? '#ff6b57' : '#f0e6cd'; ctx.setLineDash(off ? [2, 7] : []);
        ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
      };
      ctx.lineCap = 'round'; ctx.lineWidth = 6;
      line('body', [24, 22], [24, 42]);
      line('rightArm', [15, 24], [8, 42]); line('leftArm', [33, 24], [40, 42]);
      line('rightLeg', [20, 50], [17, 72]); line('leftLeg', [28, 50], [31, 72]);
      ctx.setLineDash([]); ctx.fillStyle = s.state === 'Defeated' ? '#ff6b57' : '#f0e6cd';
      ctx.beginPath(); ctx.arc(24, 9, 7, 0, 7); ctx.fill();
    }
  },
  drawSurvival(ctx, player) {
    const draw = this.survival[player.character.survival.system];
    if (!draw) return;
    ctx.save(); ctx.translate(28, 60); ctx.shadowColor = '#12202c'; ctx.shadowBlur = 6;
    draw(ctx, player.survival);
    ctx.restore();
  },
  // 회귀할 수 없는 캐릭터가 쓰러졌을 때
  drawGameOver(ctx, w, h, amount) {
    if (amount <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, amount); ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b57'; ctx.font = '800 64px "Malgun Gothic", sans-serif'; ctx.fillText('GAME OVER', w / 2, h / 2);
    ctx.fillStyle = '#f3f7f2'; ctx.font = '600 22px "Malgun Gothic", sans-serif'; ctx.fillText('전투 불능 · 처음부터 다시 시작합니다', w / 2, h / 2 + 46);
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
    this.drawPosture(ctx, enemy.origin.x, y + 9, total, enemy.posture);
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
