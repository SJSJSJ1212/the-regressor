// 인벤토리: 기억한 공격을 확인한다. 피하는 방법은 알려주지 않고 겪은 것만 기록한다.
const Inventory = {
  kinds: { line: '직선 공격', overhead: '내려치는 공격', wide: '앞뒤를 휩쓰는 공격', rise: '땅에서 솟는 공격' },

  render(list, types, learning) {
    list.replaceChildren();
    for (const type of Object.values(types)) for (const attack of type.attacks) {
      list.append(this.card(type, attack, learning));
    }
  },
  card(type, attack, learning) {
    const key = AttackLearning.keyOf(type, attack), known = learning.level(key) > 0;
    const card = document.createElement('li');
    const canvas = document.createElement('canvas');
    canvas.width = 480; canvas.height = ArtStyle.pixel ? 360 : 320;
    if (known) this.drawAttack(canvas.getContext('2d'), type, attack);
    const line = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
    card.append(canvas, line('h2', known ? attack.name : '???'),
      line('p', known ? `${type.name} · ${this.kinds[attack.kind] || attack.kind}` : '아직 경험하지 못한 공격'));
    if (known) {
      const names = learning.unlocked(key).map(s => s.name);
      card.append(line('p', `경험 ${learning.level(key)}회${names.length ? ` · ${names.join(', ')}` : ''}`));
    }
    card.classList.toggle('unknown', !known);
    return card;
  },
  drawAttack(ctx, type, attack) {
    const o = { x: 0, y: 0 }, pose = type.clips[attack.clips.ready].keys[0];
    ctx.translate(240, ctx.canvas.height - 30);
    ctx.fillStyle = '#7f9a94'; ctx.fillRect(-240, 0, 480, 4);
    if (!ArtStyle.pixel) ctx.scale(0.92, 0.92); // 점은 줄이면 뭉개진다
    type.draw(ctx, 0, 0, { type, arms: { held: type.weapon }, anim: { pose, time: 0 }, weapon: attack.ready, facing: 1, flash: 0, state: 'attack' });
    for (const d of Prediction.dots(attack, o, 1)) {
      Brush.dot(ctx, d.x, d.y, d.tip ? 6.8 : 4, '#d9fff2', d.tip ? 0.95 : 0.45);
    }
  }
};
