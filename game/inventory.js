// 인벤토리: 기억한 공격을 확인한다. 피하는 방법은 알려주지 않고 본 것만 기록한다.
const Inventory = {
  kinds: { line: '직선 공격', overhead: '내려치는 공격', wide: '앞뒤를 휩쓰는 공격' },

  render(list, types, memory, learning) {
    list.replaceChildren();
    for (const type of Object.values(types)) for (const attack of type.attacks) {
      list.append(this.card(type, attack, memory, learning));
    }
  },
  card(type, attack, memory, learning) {
    const known = memory.learned.has(attack.id);
    const card = document.createElement('li');
    const canvas = document.createElement('canvas');
    canvas.width = 480; canvas.height = 320;
    if (known) this.drawAttack(canvas.getContext('2d'), type, attack);
    const line = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
    card.append(canvas, line('h2', known ? attack.name : '???'),
      line('p', known ? `${type.name} · ${this.kinds[attack.kind] || attack.kind}` : '아직 경험하지 못한 공격'));
    if (known) card.append(line('p', memory.canForesee(attack.id) ? '예측 가능' : '다음 회귀부터 예측 가능'));
    if (known) {
      const key = AttackLearning.keyOf(type, attack), names = learning.unlocked(key).map(s => s.name);
      card.append(line('p', `학습도 ${learning.level(key)}${names.length ? ` · ${names.join(', ')}` : ''}`));
    }
    card.classList.toggle('unknown', !known);
    return card;
  },
  drawAttack(ctx, type, attack) {
    const o = { x: 0, y: 0 }, pose = type.clips[attack.clips.ready].keys[0];
    ctx.translate(240, 290);
    ctx.fillStyle = '#7f9a94'; ctx.fillRect(-240, 0, 480, 3);
    ctx.scale(0.92, 0.92);
    type.draw(ctx, 0, 0, { anim: { pose }, weapon: attack.ready, facing: 1, flash: 0, state: 'attack' });
    ctx.fillStyle = '#d9fff2';
    for (const d of Prediction.dots(attack, o, 1)) {
      ctx.globalAlpha = d.tip ? 0.95 : 0.45;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.tip ? 3.4 : 2, 0, 7); ctx.fill();
    }
  }
};
