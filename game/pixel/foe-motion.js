// 적의 공격 그림에 쓰는 계산: 그릴 무기의 위치, 조금 전의 자세, 스미어의 세기, 팔꿈치.
// 모두 순수한 계산이다. 적의 상태를 바꾸지도 저장하지도 않아서 회귀와 되감기에 영향이 없다. 판정은 engine/combat.js 그대로다.
const FoeMotion = {
  // 그림에 쓸 무기 (게임 좌표). ago: 몇 초 전의 모습 (휘두르는 중일 때만 과거를 구한다)
  weapon(e, ago = 0) {
    const a = e.action;
    if (!a || a.attack.sprout || a.attack.shot || e.pressed) return e.weapon;
    const { attack, phase } = a;
    if (phase === 'active') {
      const p = clamp(a.progress - ago / attack.active, 0, 1), { path } = attack, first = path[0], last = path[path.length - 1];
      const w = Combat.pathAt(attack, p);
      return first.length * last.length < 0 ? this.round(w, p, Math.max(Math.abs(first.length), Math.abs(last.length))) : w;
    }
    const { from } = a, { ready } = attack;
    if (phase !== 'windup' || from.length * ready.length >= 0) return e.weapon;
    // 앞뒤가 뒤집히는 준비 자세: 길이를 줄이는 대신 반 바퀴 돌려서 간다
    let angle = ready.angle + Math.PI;
    angle += Math.round((from.angle - angle) / (2 * Math.PI)) * 2 * Math.PI;
    const half = (from.angle + angle) / 2; // 가는 길에 날이 땅에 박히면 머리 위로 돌아간다
    if ((from.y + ready.y) / 2 + Math.cos(half) * (from.length - ready.length) / 2 > -2) angle -= 2 * Math.PI * Math.sign(angle - from.angle);
    const t = clamp(a.progress / 0.6, 0, 1), base = a.weapon(e.type.rest), w = Combat.mix(from, { ...ready, angle, length: -ready.length }, t * t * (3 - 2 * t));
    return { ...w, x: w.x + e.weapon.x - base.x, angle: w.angle + e.weapon.angle - base.angle }; // 놓기 직전에 한 번 더 당기는 것도 그대로
  },
  // 옆으로 돌려베기: 날이 보는 사람 쪽을 지나가므로 눌린 호로 내려갔다 올라온다. 손과 날 끝의 가로 위치는 판정과 같다
  round(w, p, long) {
    const turn = Math.sin(Math.PI * p), dip = turn * clamp(long * 0.16, 22, 34), dx = Math.sin(w.angle) * w.length, short = 22;
    const tipY = Math.min(-4, w.y + Math.cos(w.angle) * w.length + dip);
    let y = w.y + dip * 0.3;
    if (p > 0 && p < 1 && Math.abs(dx) < short) y = Math.min(y, tipY - Math.sqrt(short * short - dx * dx)); // 가운데에서도 날이 보이게 손을 든다
    return { x: w.x, y, angle: Math.atan2(dx, tipY - y), length: Math.hypot(dx, tipY - y) };
  },
  // ago초 전의 자세. 견본처럼 { pose, time }뿐이면 지금 자세를 쓴다
  pose(e, ago = 0) {
    const a = e.anim;
    let { pose } = a;
    if (ago > 0 && a.clips) {
      const past = a.clone(); past.time = Math.max(0, a.time - ago);
      const f = clamp(a.fade - ago / a.fadeTime, 0, 1), to = past.sample(), blend = a.snap ? 1 - (1 - f) ** 3 : f * f * (3 - 2 * f);
      pose = {};
      for (const k in to) pose[k] = lerp(a.from[k], to[k], blend);
    }
    return Body.leaned(pose, e);
  },
  // ago초 전에는 몸 전체가 얼마나 뒤(와 위아래)에 있었는지 (게임 좌표)
  drift(e, ago) {
    const a = e.action, lunge = a?.attack.lunge;
    if (!lunge || a.phase !== 'active') return { x: 0, y: 0 };
    const p = a.progress, q = Math.max(0, p - ago / a.attack.active), high = t => lunge.jump ? -Physics.gravity * a.attack.active ** 2 / 2 * t * (1 - t) : 0;
    return { x: -lunge.x * (p - q), y: high(q) - high(p) };
  },
  // 세 장면을 잡을 구간의 진행도. 몸을 던지는 찌르기는 튀어 나가는 앞 절반이고, 나머지 여러 토막의 경로에서는 날 끝이 가장 빨리 움직이는 토막 안의 진행도 (그 토막 밖이면 0~1을 벗어난다)
  fastest(attack, p) {
    const { path } = attack;
    if (path.length < 3) return p;
    if (attack.lunge && !attack.lunge.jump) return p / 0.5;
    const tip = w => ({ x: w.x + Math.sin(w.angle) * w.length, y: w.y + Math.cos(w.angle) * w.length });
    const speed = i => { const a = tip(path[i]), b = tip(path[i + 1]); return Math.hypot(b.x - a.x, b.y - a.y) / (path[i + 1].at - path[i].at); };
    let best = 0;
    for (let i = 1; i < path.length - 1; i++) if (speed(i) > speed(best)) best = i;
    return (p - path[best].at) / (path[best + 1].at - path[best].at);
  },
  // 지금 그릴 스미어 { lag 몇 초 전까지, body 몸 0~1, blade 무기 0~1 } 또는 null. 속도가 빠를수록 길다
  smear(e) {
    const a = e.action;
    if (!a || a.phase !== 'active' || a.attack.shot || e.pressed) return null;
    const { attack, progress: p } = a, q = this.fastest(attack, p), strength = q < 0.12 ? 0 : q < 0.36 ? 0.6 : q < 0.7 ? 1 : q < 0.92 ? 0.5 : 0; // 세 장면: 짧게, 길게, 흩어짐
    if (!strength) return null;
    const tip = ago => {
      const w = attack.sprout ? Combat.pathAt(attack, clamp(p - ago / attack.active, 0, 1)) : this.weapon(e, ago);
      return { x: w.x + Math.sin(w.angle) * w.length, y: w.y + Math.cos(w.angle) * w.length };
    };
    const now = tip(0), was = tip(1 / 60), thrown = (attack.lunge?.x ?? 0) / attack.active;
    const speed = Math.hypot(now.x - was.x + thrown / 60, now.y - was.y) * 60, power = clamp((speed - 500) / 1900, 0, 1);
    return power < 0.08 ? null : { lag: lerp(0.016, 0.05, power) * strength, body: strength * (0.5 + 0.5 * power), blade: strength, power };
  },
  // 손잡이의 from~to(무기 길이에 대한 비율) 가운데 어깨에서 reach 안에 들고 from에 가장 가까운 자리. 없으면 어깨에서 가장 가까운 자리
  reachGrip(shoulder, weapon, from, to, reach) {
    const { x, y, angle, length } = weapon, ux = Math.sin(angle), uy = Math.cos(angle), want = from * length;
    const lo = Math.min(from * length, to * length), hi = Math.max(from * length, to * length);
    const near = (shoulder.x - x) * ux + (shoulder.y - y) * uy, off = Math.hypot(x + ux * near - shoulder.x, y + uy * near - shoulder.y);
    const half = Math.sqrt(Math.max(0, reach * reach - off * off)), a = Math.max(lo, near - half), b = Math.min(hi, near + half);
    const d = off <= reach && a <= b ? clamp(want, a, b) : clamp(near, lo, hi);
    return { x: x + ux * d, y: y + uy * d };
  },
  // 두 마디 팔. 뼈는 STRETCH배까지만 늘어난다. 그래도 멀면 어깨를 내밀고, 긴 무기(slide)는 손이 자루를 따라 미끄러진다
  STRETCH: 1.12,
  MOST: 1.25, // 손잡이가 짧은 무기를 끝까지 잡아야 할 때
  arm(shoulder, target, bone, slide = null) {
    const far = 2 * bone * this.STRETCH, gap = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
    let root = shoulder, hand = target, d = gap(root, hand);
    if (d > far) { const roll = Math.min(6, d - far) / d; root = { x: root.x + (hand.x - root.x) * roll, y: root.y + (hand.y - root.y) * roll }; d = gap(root, hand); }
    if (d > far && slide) { hand = this.reachGrip(root, slide.weapon, slide.from, slide.to, far); d = gap(root, hand); }
    const most = 2 * bone * (slide ? this.STRETCH : this.MOST);
    if (d > most) { hand = { x: root.x + (hand.x - root.x) * most / d, y: root.y + (hand.y - root.y) * most / d }; d = most; }
    d = Math.max(1, d);
    const dx = hand.x - root.x, dy = hand.y - root.y, b = Math.max(bone, d / 2 + 0.1), h = Math.sqrt(b * b - d * d / 4);
    const elbow = { x: root.x + dx / 2 - dy / d * h, y: root.y + dy / 2 + dx / d * h };
    if (dx < 0 && elbow.y < Math.min(root.y, hand.y) - 6) { elbow.x = root.x + dx / 2 + dy / d * h; elbow.y = root.y + dy / 2 - dx / d * h; } // 뒤로 당길 때 팔꿈치가 위로 꺾이지 않게
    return { shoulder: root, elbow, hand, bone: b };
  }
};
