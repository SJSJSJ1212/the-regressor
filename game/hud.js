// 화면 표시(UI)
const Hud = {
  message: '', messageTime: 0, // 잠깐 떴다 사라지는 안내
  rewind: 0,                   // 회귀 연출이 남은 시간
  recall: 0,                   // 전투 회귀의 암전이 걷히는 남은 시간
  pain: 0, painTime: 0.35,     // 맞은 순간 화면 가장자리가 붉어지는 남은 시간과 전체 시간
  cut: 0, cutTime: 0.75,       // 팔이 뜯긴 순간의 연출이 남은 시간과 전체 시간
  combo: 0, comboTime: 0,      // 연속으로 맞힌 횟수
  addCombo() { this.combo = this.comboTime > 0 ? this.combo + 1 : 1; this.comboTime = 1.2; },
  say(text) { this.message = text; this.messageTime = 2.2; },
  told: '', key: '', toldTime: 0, // 화면 아래의 이야기와 조작 안내
  tell(text = '', key = '') { this.told = text; this.key = key; this.toldTime = 6.5; },
  bossShown: 1,                // 보스 생명 표시가 천천히 줄어드는 자국
  reset() { this.bossShown = 1; this.toldTime = this.messageTime = this.recall = this.rewind = this.comboTime = this.cut = this.pain = 0; },
  update(dt) {
    this.messageTime = Math.max(0, this.messageTime - dt);
    this.toldTime = Math.max(0, this.toldTime - dt);
    this.recall = Math.max(0, this.recall - dt);
    this.cut = Math.max(0, this.cut - dt);
    this.pain = Math.max(0, this.pain - dt);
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
  // 전투 스냅샷을 남긴 자리: 푸른 사람 그림자와 멈춘 초침
  drawMoment(ctx, { x, y }, h) {
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, 'rgba(127,208,255,0)'); g.addColorStop(1, 'rgba(127,208,255,.3)');
    ctx.fillStyle = g; ctx.fillRect(-15, -h, 30, h);
    ctx.strokeStyle = 'rgba(175,228,255,.85)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 6, 0, 0, 7); ctx.moveTo(0, 0); ctx.lineTo(12, -4); ctx.stroke();
    ctx.restore();
  },
  // 전투 회귀: 완전히 어두워졌다가 푸른 빛으로 걷힌다
  drawRecall(ctx, w, h) {
    if (!this.recall) return;
    const t = Math.min(1, this.recall / 0.32);
    ctx.fillStyle = `rgba(6,14,24,${t ** 1.5})`; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.62), blue = Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05));
    g.addColorStop(0, `rgba(127,208,255,${0.1 * blue})`); g.addColorStop(1, `rgba(127,208,255,${0.6 * blue})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  },
  // 팔이 뜯긴 순간: 화면이 검붉게 굳고 흰 금이 비스듬히 지나간다. 히트스톱 동안은 멈춰 있다가 붉은 테두리만 남기고 걷힌다
  drawSever(ctx, w, h, calm) {
    if (!this.cut) return;
    const t = this.cut / this.cutTime, strong = clamp((t - 0.72) / 0.28, 0, 1), g = ctx.createRadialGradient(w / 2, h / 2, h * 0.22, w / 2, h / 2, w * 0.6);
    g.addColorStop(0, 'rgba(120,8,16,0)'); g.addColorStop(1, `rgba(150,10,20,${0.85 * t})`);
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (strong > 0 && !calm) {
      ctx.fillStyle = `rgba(36,2,8,${0.62 * strong})`; ctx.fillRect(0, 0, w, h);
      Brush.blade(ctx, [-60, h * 0.78], [w + 60, h * 0.2], 34 * strong, '#ff3a30', 0.9); Brush.blade(ctx, [-60, h * 0.78], [w + 60, h * 0.2], 13 * strong, '#ffffff');
    }
    ctx.restore();
  },
  // 보스의 등장 장면: 위아래 검은 띠와 이름
  label(ctx, text, x, y, size, color) { ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.font = `700 ${size}px "Malgun Gothic", sans-serif`; ctx.fillText(text, x, y); },
  drawScene(ctx, w, h, boss) {
    const t = boss.emerged, bar = Math.round(78 * Math.min(1, t * 9, (1 - t) * 9) / 2) * 2, show = clamp((t - 0.66) * 9, 0, 1) * clamp((1 - t) * 14, 0, 1);
    ctx.save(); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
    if (bar > 70) { ctx.globalAlpha = 0.7; this.label(ctx, 'Space  건너뛰기', w - 130, h - 28, 20, '#c9c2b4'); }
    ctx.globalAlpha = show;
    if (show > 0) { this.label(ctx, boss.type.title ?? '', w * 0.2, h - 262, 20, '#c9f26b'); this.label(ctx, boss.type.name, w * 0.2, h - 180, 60, '#f6efe0'); }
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
  // F3 성능 표시: FPS, 프레임 간격의 평균/최악, 그리는 데 드는 시간(ms)
  drawStats(ctx, frames, draws) {
    const lines = [`${frames.fps.toFixed(0)} FPS`, `프레임 ${frames.average.toFixed(1)}ms (최악 ${frames.worst.toFixed(1)})`, `그리기 ${draws.average.toFixed(2)}ms (최악 ${draws.worst.toFixed(1)})`];
    ctx.save();
    ctx.font = '14px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, VIEW_H - 68, 250, 60);
    ctx.fillStyle = frames.fps < 55 ? '#ff9a7a' : '#bdf5c8';
    lines.forEach((t, i) => ctx.fillText(t, 16, VIEW_H - 62 + i * 18));
    ctx.restore();
  },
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
  // 작은 몸 그림. 부위가 다칠수록 노랑, 주황, 빨강이 되고 부러진 뼈는 점선이 된다
  figure(ctx, anatomy) {
    const colors = { fine: '#f0e6cd', impaired: '#ff9d4d', disabled: '#ff5747' };
    const color = id => { const { left, max } = anatomy.parts[id], level = anatomy.level(id); return level === 'fine' && left < max * 0.75 ? '#ffd76a' : colors[level]; };
    const line = (id, ...points) => {
      ctx.strokeStyle = color(id); ctx.setLineDash(anatomy.parts[id].bone <= 0 ? [2, 8] : []);
      ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    };
    ctx.lineCap = 'round'; ctx.lineWidth = 6;
    line('torso', [24, 22], [24, 42]);
    line('rightArm', [15, 24], [8, 42]); line('leftArm', [33, 24], [40, 42]);
    line('rightLeg', [20, 50], [17, 72]); line('leftLeg', [28, 50], [31, 72]);
    ctx.setLineDash([]); ctx.fillStyle = color('head');
    ctx.beginPath(); ctx.arc(24, 9, 7, 0, 7); ctx.fill();
  },
  // 남은 피. 피가 흐르는 동안 끝이 밝게 깜빡인다
  drawBlood(ctx, x, y, w, anatomy) {
    const left = w * anatomy.bloodRatio;
    ctx.fillStyle = 'rgba(18,32,44,.65)'; ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = '#d8483f'; ctx.fillRect(x, y, left, 5);
    if (anatomy.bleeding > 0 && performance.now() % 600 < 300) { ctx.fillStyle = '#ffd0c4'; ctx.fillRect(x + Math.max(0, left - 4), y, 4, 5); }
  },
  drawBody(ctx, anatomy) {
    ctx.save(); ctx.translate(28, 66); ctx.shadowColor = '#12202c'; ctx.shadowBlur = 6;
    this.figure(ctx, anatomy);
    this.drawBlood(ctx, 0, 84, 120, anatomy);
    ctx.font = '600 15px "Malgun Gothic", sans-serif'; ctx.fillStyle = '#ffc9a3';
    const list = anatomy.conditions;
    if (anatomy.bleeding > 0) list.unshift('출혈 중');
    list.slice(0, 4).forEach((text, i) => ctx.fillText(text, 58, 14 + i * 19));
    ctx.restore();
  },
  // 맞은 순간과, 피가 얼마 남지 않았을 때(30% 아래) 화면 가장자리가 붉어진다. 눈을 몸 상태 창으로 돌리지 않아도 안다
  drawPain(ctx, w, h, blood, calm) {
    const low = blood < 0.3 ? (0.3 - blood) / 0.3 * (calm ? 0.24 : 0.2 + 0.08 * Math.sin(performance.now() / 190)) + 0.08 : 0, amount = Math.max(0.36 * (this.pain / this.painTime) ** 1.5, low);
    if (amount <= 0) return;
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.6);
    g.addColorStop(0, 'rgba(170,20,24,0)'); g.addColorStop(1, `rgba(170,20,24,${amount})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  },
  // 머리를 세게 맞으면 눈앞이 어두워진다
  drawBlur(ctx, w, h, amount, calm) {
    if (amount <= 0) return;
    const pulse = calm ? 0.8 : 0.8 + 0.2 * Math.sin(performance.now() / 130);
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.18, w / 2, h / 2, w * 0.6);
    g.addColorStop(0, 'rgba(20,16,28,0)'); g.addColorStop(1, `rgba(20,16,28,${0.85 * amount * pulse})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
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
  // 이야기와 조작 안내. 보스전에서는 생명 표시와 겹치지 않게 올린다
  drawTold(ctx, w, h, high) {
    if (!this.toldTime) return;
    const y = high ? 190 : h - 88;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.toldTime * 1.5, (6.5 - this.toldTime) * 3); ctx.textAlign = 'center';
    const g = ctx.createLinearGradient(0, y - 40, 0, y + 48);
    g.addColorStop(0, 'rgba(12,20,30,0)'); g.addColorStop(0.35, 'rgba(12,20,30,.72)'); g.addColorStop(0.75, 'rgba(12,20,30,.72)'); g.addColorStop(1, 'rgba(12,20,30,0)');
    ctx.fillStyle = g; ctx.fillRect(0, y - 40, w, 88);
    if (this.told) { ctx.fillStyle = '#f3f7f2'; ctx.font = '600 23px "Malgun Gothic", sans-serif'; ctx.fillText(this.told, w / 2, this.key ? y : y + 12); }
    if (this.key) { ctx.fillStyle = '#ffe2a8'; ctx.font = '600 19px "Malgun Gothic", sans-serif'; ctx.fillText(this.key, w / 2, this.told ? y + 29 : y + 12); }
    ctx.restore();
  },
  // 막을 수 없는 공격: 무기가 붉게 달아오른다. 모든 캐릭터에게 보인다
  drawDanger(ctx, enemy) {
    const a = enemy.action;
    if (!a || a.attack.canParry !== false || a.phase !== 'windup') return;
    const s = Combat.segment(enemy.weapon, enemy.origin, enemy.facing), t = Math.min(1, a.progress * 2.5);
    ctx.save(); ctx.lineCap = 'round';
    for (const [width, alpha] of [[24, 0.22], [12, 0.45], [4, 0.9]]) {
      ctx.strokeStyle = `rgba(255,70,50,${alpha * t})`; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    }
    ctx.restore();
  },
  // 보스: 이름, 남은 생명(가장 위태로운 급소나 피), 자세, 부위
  drawBoss(ctx, w, h, boss) {
    if (boss.state === 'dead') return;
    const wide = 620, x = (w - wide) / 2, y = h - 58, left = boss.anatomy.vitality;
    this.bossShown = left > this.bossShown ? left : lerp(this.bossShown, left, 0.03);
    ctx.save(); ctx.shadowColor = '#12202c'; ctx.shadowBlur = 6;
    ctx.fillStyle = '#f3f7f2'; ctx.font = '600 20px "Malgun Gothic", sans-serif'; ctx.fillText(boss.type.name, x, y - 12);
    ctx.fillStyle = 'rgba(12,20,30,.8)'; ctx.fillRect(x - 2, y - 2, wide + 4, 14);
    ctx.fillStyle = '#ffd9a0'; ctx.fillRect(x, y, wide * this.bossShown, 10);
    ctx.fillStyle = '#c8402f'; ctx.fillRect(x, y, wide * left, 10);
    ctx.fillStyle = '#ffe2a8'; for (const { below } of boss.type.phases ?? []) if (below) ctx.fillRect(x + wide * below - 1, y - 3, 3, 16); // 싸우는 방식이 바뀌는 자리
    this.drawPosture(ctx, w / 2, y + 17, wide * 0.7, boss.posture);
    ctx.translate(x - 42, y - 34); ctx.scale(0.62, 0.62); this.figure(ctx, boss.anatomy);
    ctx.restore();
  },
  drawEnemyBody(ctx, enemy) { // 플레이어와 같은 몸 그림, 피, 자세
    if (enemy.state === 'dead' || enemy.state === 'idle') return;
    const w = 130, x = enemy.origin.x - w / 2, y = enemy.y - 48;
    ctx.save(); ctx.translate(x - 32, y - 26); ctx.scale(0.55, 0.55); this.figure(ctx, enemy.anatomy); ctx.restore();
    this.drawBlood(ctx, x, y, w, enemy.anatomy);
    this.drawPosture(ctx, enemy.origin.x, y + 9, w, enemy.posture);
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
