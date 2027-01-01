// 픽셀 UI: 글씨, 창, 게이지, 몸 상태 그림과 소품(떨어진 무기, 화살, 시간의 시계).
// Hud와 같은 이름의 함수를 적으면 픽셀 스타일일 때만 그 함수를 대신 쓴다.
// 점 하나는 게임의 2픽셀이다(주인공만 1픽셀). 그래서 좌표와 크기를 모두 PIXEL(2)의 배수로 맞춘다
const PIXEL_FONT = { big: '24px Galmuri11', small: '20px Galmuri9', huge: '72px Galmuri11' }; // 글꼴의 점과 화면의 점이 맞는 크기
const UI = { ink: '#0b0a12', panel: 'rgba(20,18,30,.82)', frame: '#8a6534', light: '#e8c078', text: '#f6efe0', gold: '#ffe2a8', warn: '#ffb08a' };

const PixelUI = {
  text(ctx, str, x, y, { font = PIXEL_FONT.big, color = UI.text, align = 'left' } = {}) {
    ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const w = align === 'left' ? 0 : ctx.measureText(str).width, left = pixelSnap(x - (align === 'center' ? w / 2 : w));
    y = pixelSnap(y);
    ctx.fillStyle = UI.ink;
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2]]) ctx.fillText(str, left + dx, y + dy);
    ctx.fillStyle = color; ctx.fillText(str, left, y);
  },
  rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(pixelSnap(x), pixelSnap(y), pixelSnap(w), pixelSnap(h)); },
  // 모서리를 한 칸씩 깎은 놋쇠 테두리 창
  panel(ctx, x, y, w, h) {
    const r = (...a) => this.rect(ctx, ...a);
    r(x + 4, y + 4, w - 8, h - 8, UI.panel);
    r(x + 4, y, w - 8, 2, UI.ink); r(x + 4, y + h - 2, w - 8, 2, UI.ink); r(x, y + 4, 2, h - 8, UI.ink); r(x + w - 2, y + 4, 2, h - 8, UI.ink);
    r(x + 4, y + 2, w - 8, 2, UI.light); r(x + 2, y + 4, 2, h - 8, UI.light); r(x + 4, y + h - 4, w - 8, 2, UI.frame); r(x + w - 4, y + 4, 2, h - 8, UI.frame);
    for (const [cx, cy] of [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]]) r(cx, cy, 2, 2, UI.ink);
  },
  // 게이지: 검은 테두리, 밝은 윗줄. 가운데에서 차오르게 하려면 middle
  bar(ctx, x, y, w, h, ratio, [light, base, dark], { middle = false, back = 0 } = {}) {
    this.rect(ctx, x - 2, y - 2, w + 4, h + 4, UI.ink); this.rect(ctx, x, y, w, h, '#2b2433');
    if (back > ratio) this.rect(ctx, x, y, w * back, h, '#ffd9a0');
    const fill = pixelSnap(w * clamp(ratio, 0, 1)), left = middle ? x + (w - fill) / 2 : x;
    if (fill <= 0) return;
    this.rect(ctx, left, y, fill, h, base); this.rect(ctx, left, y, fill, 2, light); if (h > 4) this.rect(ctx, left, y + h - 2, fill, 2, dark);
  },
  glyph(ctx, rows, x, y, size, colorOf) {
    rows.forEach((row, r) => [...row].forEach((ch, c) => { const color = colorOf(ch, c, r); if (color) { ctx.fillStyle = color; ctx.fillRect(pixelSnap(x) + c * size, pixelSnap(y) + r * size, size, size); } }));
  }
};
const BAR = { blood: ['#ff8a78', '#d8483f', '#8a2530'], posture: ['#fff0c0', '#ffc95e', '#b07a30'], broken: ['#ffc0a8', '#ff6b57', '#a83330'] };

// 몸 상태 그림. h 머리, t 몸통, r 오른팔, l 왼팔, q 오른다리, p 왼다리, k 테두리
const BODY_GLYPH = [
  '...kkkk...',
  '..khhhhk..',
  '..khhhhk..',
  '..khhhhk..',
  '.kkkkkkkk.',
  'krkttttklk',
  'krkttttklk',
  'krkttttklk',
  'krkttttklk',
  'krkttttklk',
  '.kkkkkkkk.',
  '..kqkkpk..',
  '..kqkkpk..',
  '..kqkkpk..',
  '.kqqkkppk.',
  '.kkkkkkkk.'];
const GLYPH_PARTS = { h: 'head', t: 'torso', r: 'rightArm', l: 'leftArm', q: 'rightLeg', p: 'leftLeg' };

const PixelHud = {
  figure(ctx, anatomy, x = 0, y = 0, size = 4) {
    const colors = { fine: '#f0e6cd', impaired: '#ff9d4d', disabled: '#ff3f35' }, tone = {};
    for (const [ch, id] of Object.entries(GLYPH_PARTS)) {
      const { left, max, bone } = anatomy.parts[id], level = anatomy.level(id);
      tone[ch] = { color: level === 'fine' && left < max * 0.75 ? '#ffd76a' : colors[level], broken: bone <= 0 };
    }
    PixelUI.glyph(ctx, BODY_GLYPH, x, y, size, (ch, c, r) => ch === 'k' ? UI.ink : !tone[ch] ? null : tone[ch].broken && (c + r) % 2 ? '#3a2430' : tone[ch].color); // 부러진 뼈는 얼룩무늬
  },
  drawBlood(ctx, x, y, w, anatomy) {
    PixelUI.bar(ctx, x, y, w, 6, anatomy.bloodRatio, BAR.blood);
    if (anatomy.bleeding > 0 && performance.now() % 600 < 300) PixelUI.rect(ctx, x + Math.max(0, w * anatomy.bloodRatio - 4), y, 4, 6, '#ffe0d4');
  },
  drawPosture(ctx, x, y, w, posture) {
    if (posture.ratio >= 1) return;
    PixelUI.bar(ctx, x - w / 2, y, w, 4, posture.broken ? 1 : 1 - posture.ratio, posture.broken ? BAR.broken : BAR.posture, { middle: true });
  },
  drawBody(ctx, anatomy) {
    const list = [...anatomy.conditions];
    if (anatomy.worstBleeding) list.unshift(BLEEDING[anatomy.worstBleeding].name);
    const shown = list.slice(0, 3);
    ctx.font = PIXEL_FONT.small;
    PixelUI.panel(ctx, 16, 12, Math.max(196, 84 + pixelSnap(Math.max(0, ...shown.map(t => ctx.measureText(t).width)))), 156); // 부상이 길면 창도 넓어진다
    this.figure(ctx, anatomy, 30, 66, 4);
    this.drawBlood(ctx, 30, 146, 168, anatomy);
    shown.forEach((text, i) => PixelUI.text(ctx, text, 82, 86 + i * 22, { font: PIXEL_FONT.small, color: UI.warn }));
  },
  drawStatus(ctx, w, status) {
    ctx.save();
    PixelUI.text(ctx, status, 30, 42, { color: UI.gold });
    if (this.combo > 1 && this.comboTime) {
      const pop = this.comboTime > 1.05 ? 72 : 48;
      ctx.globalAlpha = Math.min(1, this.comboTime * 3);
      PixelUI.text(ctx, `${this.combo}`, w - 100, 72, { font: `${pop}px Galmuri11`, align: 'right', color: this.combo > 9 ? '#ff9d4d' : UI.gold });
      PixelUI.text(ctx, 'HIT', w - 92, 72);
      ctx.globalAlpha = 1;
    }
    if (this.messageTime) { ctx.globalAlpha = Math.min(1, this.messageTime * 3); ctx.font = PIXEL_FONT.big; const wide = pixelSnap(ctx.measureText(this.message).width / 2) * 2 + 40;
      PixelUI.rect(ctx, w / 2 - wide / 2, 102, wide, 40, UI.panel); PixelUI.rect(ctx, w / 2 - wide / 2, 140, wide, 2, UI.frame); // 달과 간판 위에서도 읽히게
      PixelUI.text(ctx, this.message, w / 2, 130, { align: 'center', color: UI.gold }); }
    ctx.restore();
  },
  label(ctx, text, x, y, size, color) { PixelUI.text(ctx, text, x, y, { font: size > 40 ? PIXEL_FONT.huge : PIXEL_FONT.small, align: 'center', color }); },
  drawStats(ctx, frames, draws) {
    PixelUI.rect(ctx, 8, VIEW_H - 78, 330, 72, UI.panel);
    [`${frames.fps.toFixed(0)} FPS`, `프레임 ${frames.average.toFixed(1)}ms (최악 ${frames.worst.toFixed(1)})`, `그리기 ${draws.average.toFixed(2)}ms (최악 ${draws.worst.toFixed(1)})`]
      .forEach((t, i) => PixelUI.text(ctx, t, 16, VIEW_H - 56 + i * 22, { font: PIXEL_FONT.small, color: frames.fps < 55 ? '#ff9a7a' : '#bdf5c8' }));
  },
  drawGameOver(ctx, w, h, amount) {
    if (amount <= 0) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, amount);
    PixelUI.text(ctx, 'GAME OVER', w / 2, h / 2, { font: PIXEL_FONT.huge, align: 'center', color: '#ff6b57' });
    PixelUI.text(ctx, '전투 불능 · 처음부터 다시 시작합니다', w / 2, h / 2 + 46, { align: 'center' });
    ctx.restore();
  },
  drawTold(ctx, w, h, high) { // 대화창
    if (!this.toldTime) return;
    const y = high ? 190 : h - 88, lines = [[this.told, UI.text, PIXEL_FONT.big], [this.key, UI.gold, PIXEL_FONT.small]].filter(l => l[0]);
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.toldTime * 1.5, (6.5 - this.toldTime) * 3);
    const wide = pixelSnap(Math.max(...lines.map(([t, , font]) => { ctx.font = font; return ctx.measureText(t).width; })) / 2) * 2 + 56, tall = 28 + lines.length * 30;
    PixelUI.panel(ctx, w / 2 - wide / 2, y - 36, wide, tall);
    lines.forEach(([t, color, font], i) => PixelUI.text(ctx, t, w / 2, y - 2 + i * 30, { font, color, align: 'center' }));
    ctx.restore();
  },
  drawBoss(ctx, w, h, boss) {
    if (boss.state === 'dead') return;
    const wide = 620, x = (w - wide) / 2, y = h - 58, left = boss.anatomy.vitality;
    this.bossShown = left > this.bossShown ? left : lerp(this.bossShown, left, 0.03);
    PixelUI.panel(ctx, x - 64, y - 46, wide + 84, 88);
    PixelUI.text(ctx, boss.type.name, x, y - 12, { color: UI.gold });
    PixelUI.bar(ctx, x, y, wide, 12, left, ['#ff7a62', '#c8402f', '#7d1f26'], { back: this.bossShown });
    for (let i = 1; i < 10; i++) PixelUI.rect(ctx, x + wide * i / 10, y, 2, 12, 'rgba(11,10,18,.55)');
    for (const { below } of boss.type.phases ?? []) if (below) PixelUI.rect(ctx, pixelSnap(x + wide * below) - 2, y - 4, 4, 20, UI.gold); // 싸우는 방식이 바뀌는 자리
    this.drawPosture(ctx, w / 2, y + 20, 434, boss.posture);
    this.figure(ctx, boss.anatomy, x - 54, y - 34, 4);
  },
  drawEnemyBody(ctx, enemy) {
    if (enemy.state === 'dead' || enemy.state === 'idle') return;
    const w = 104, x = pixelSnap(enemy.origin.x - w / 2 + 12), y = pixelSnap(enemy.y - 48);
    this.figure(ctx, enemy.anatomy, x - 26, y - 14, 2);
    this.drawBlood(ctx, x, y, w, enemy.anatomy);
    this.drawPosture(ctx, x + w / 2, y + 10, w, enemy.posture);
  },
  // 세이브 포인트: 바닥에 꽂힌 작은 시계
  drawSavePoint(ctx, { x, y }) {
    const S = pixelSheet.begin();
    S.limb({ x: 0, y: -1 }, { x: 0, y: -28 }, 4, 4, BRASS); S.limb({ x: -7, y: -2 }, { x: 7, y: -2 }, 4, 4, BRASS);
    pixelClock(S, { x: 0, y: -38 }, 6.4, { cream: '#cfe9f5', hands: '#1d3142' });
    S.outline(); S.blit(ctx, x, y);
  }
};
for (const [name, draw] of Object.entries(PixelHud)) Hud[name] = ArtStyle.pick(Hud[name], draw);

// 떨어지거나 날아가는 무기. 기존 그림과 같은 자리에 그린다
function drawPixelLooseWeapon(ctx, loose) {
  if (!loose) return;
  if (loose.weapon === WEAPONS.longsword) { drawHeroSwordOnGround(ctx, loose); return; } // 주인공의 하얀 한손검
  const { length, look } = loose.weapon, lift = loose.stuck ? 0 : Math.max(0, Math.abs(Math.cos(loose.angle)) * length / 2 - loose.h / 2);
  const S = pixelSheet.begin(), dir = { x: Math.sin(loose.angle), y: Math.cos(loose.angle) }, at = (k, off = 0) => ({ x: dir.x * length * k + dir.y * off, y: -80 + dir.y * length * k - dir.x * off });
  S.limb(at(-0.5), at(-0.25), 4.5, 4.5, [look.grip, look.grip, '#2c1b22']);
  S.limb(at(-0.25), at(0.42), look.wide + 1, look.wide + 1, [look.blade, look.blade, look.edge ?? '#a58a58']); S.limb(at(0.42), at(0.5), look.wide + 1, 2, [look.blade, look.blade, look.edge ?? '#a58a58'], null);
  S.limb(at(-0.25, 7), at(-0.25, -7), 3.5, 3.5, BRASS);
  S.outline(); S.blit(ctx, loose.x + loose.w / 2, loose.y + loose.h / 2 - lift + 80);
}
function drawPixelArrow(ctx, arrow) {
  const { length, look } = WEAPONS.arrow, { x, y } = arrow.tip, d = { x: Math.sin(arrow.angle), y: Math.cos(arrow.angle) }, at = k => ({ x: -d.x * k, y: -80 - d.y * k }), S = pixelSheet.begin();
  S.limb(at(4), at(length), 2.4, 2.4, ['#c9ad74', '#c9ad74', look.edge]); S.limb(at(8), at(0), 6, 2, ['#fff4d6', look.blade, look.edge]); S.limb(at(length - 8), at(length), 5, 6, ['#ff7a6a', look.grip, '#7f2430']);
  S.outline(); if (arrow.stuck) S.dissolve(clamp((2 - arrow.rest) * 2, 0, 1)); S.blit(ctx, x, y + 80);
}
const drawWeaponOnGround = ArtStyle.pick(drawLooseWeapon, drawPixelLooseWeapon);
Projectile.prototype.draw = ArtStyle.pick(Projectile.prototype.draw, function (ctx) { drawPixelArrow(ctx, this); });
