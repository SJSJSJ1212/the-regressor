// 짧은 연출. 시간표(초)대로 화면의 어둠, 카메라, 글, 주인공의 걸음을 움직인다. 조작은 멈추고, Space나 J로 건너뛸 수 있다
//   dark, white, veil, lids   [[때, 세기 0~1], ...] 암전, 흰빛, 따뜻한 빛, 감은 눈꺼풀
//   pan     [[때, 가로 위치(맵 좌표) 또는 'player'], ...]   tilt  [[때, 위로 올려다보는 정도(px)], ...]   zoom  [[때, 배율], ...]
//   lines   [[시작, 끝, 글], ...]   walk  [[시작, 끝, 1 오른쪽 또는 -1 왼쪽], ...]   cues  [[때, 알릴 일(Events)], ...]
//   duel    보스와 마주 선 장면. pan의 'duel'은 둘의 가운데고, 보스는 스스로 움직이거나 공격하지 않는다
//   strike  { at 때, attack 공격 이름 } 보스가 그때 실제 공격을 시작하고, 칼이 닿으면 주인공이 쓰러진다
//   leave   쓰러뜨리고 leave초 뒤에 보스가 등을 돌려 천천히 멀어진다. pan의 'fallen'은 쓰러진 주인공(조금 앞)
//   rise    확대할수록 화면이 잡는 자리를 위로 올리는 정도(px, 2배 기준)
//   hush    [때, 초] 이때부터, 주인공이 쓰러지고 초가 지날 때까지 배경 소리가 없다
//   pace    [[때, 세상의 빠르기], ...] 주인공과 보스만 느려진다. 시간표는 그대로 흐른다
//   red     [[때, 세기], ...] 가장자리에서 조여 오는 어두운 붉은빛.   flash  white의 색.   titleAlpha  title의 진하기
//   then    끝나면 같은 맵에서 이어지는 장면.   reload  끝나면 맵을 새로 만들고 나오는 장면.   quiet 배경 소리를 끈다
//   smile   [시작, 끝]   gate  { kind 'portal' 또는 'rift', from 열리는 때, ahead 주인공 앞 몇 px }   hold  끝에서 키를 기다린다
const SCENES = {
  // 프롤로그: 마주 선 채 쓰러지고(doom), 암전 뒤의 글(count), 같은 자리에서 다시(again). 저마다 따로 건너뛴다
  doom: { seconds: 10.9, bars: true, duel: true, then: 'count', strike: { at: 4.6, attack: 'demonThrust' },
    dark: [[0, 1], [0.6, 1], [2.2, 0], [9.5, 0], [10.7, 1]], pan: [[0, 'duel'], [6.75, 'duel'], [8.6, 'fallen']], zoom: [[2, 1], [5.6, 1.15], [6.75, 1.15], [8.8, 2]], rise: 36, leave: 1, hush: [3.6, 0.8], pace: [[5.75, 1], [5.85, 0.5]],
    red: [[5.75, 0], [9.4, 1]], lids: [[8.8, 0], [9.6, 0.6], [10, 0.4], [10.7, 1]],
    cues: [[6.7, 'heartbeat'], [7.5, 'heartbeat'], [8.7, 'heartbeat'], [10.2, 'heartbeat']] },
  count: { seconds: 4.5, bars: true, quiet: true, reload: 'again', dark: [[0, 1]], title: '...3807번째 회귀',
    titleAlpha: [[1.2, 0], [2.4, 1], [3.6, 1], [4.2, 0]], flash: '#cfe4ff', white: [[4.2, 0], [4.45, 0.85]] },
  again: { seconds: 3, bars: true, duel: true, dark: [[0, 1], [0.2, 1], [1.4, 0]], pan: [[0, 'duel']], flash: '#cfe4ff', white: [[0, 0.85], [0.5, 0]],
    lines: [[0.4, 3, '……다시, 여기다.']] },
  victory: { seconds: 6.4, bars: true, dark: [[0, 0], [3.6, 0], [5.6, 1]], lines: [[0.9, 4.6, '……끝났다.']] },
  rooftop: { seconds: 6.6, bars: true, dark: [[0, 1], [1, 1], [4, 0]], walk: [[1.4, 5.6, 1]], lines: [[2.6, 6.4, '불길이 꺼지고, 왕국에 고요가 돌아왔다.']] },
  portal: { seconds: 24.5, bars: true, walk: [[21.3, 24.5, 1]], white: [[22, 0], [24, 1]], tilt: [[1, 0], [4.6, 330], [11.4, 330], [14.6, 0]], zoom: [[15.4, 1], [18.6, 1.5]],
    lines: [[2.4, 6.4, '별이 이렇게 많았다는 걸, 잊고 있었다.'], [7.4, 11, '…조용하다.'], [18, 21.4, '돌아가자. 집으로.']],
    cues: [[15, 'portalOpen'], [22, 'portalEnter']], gate: { kind: 'portal', from: 15, ahead: 150 } },
  homecoming: { seconds: 25, bars: true, white: [[0, 1], [1.4, 0]], dark: [[0, 0], [0.1, 1], [2.6, 1], [2.7, 0]], lids: [[0, 1], [2.9, 1], [3.5, 0.5], [3.9, 1], [4.5, 1], [5.4, 0.3], [5.7, 0.6], [6.6, 0]],
    veil: [[0, 1], [11.6, 1], [14.6, 0]], zoom: [[0, 3], [11.8, 3], [15.6, 1]], smile: [6.4, 12.2],
    lines: [[7.4, 11.6, '드디어 돌아왔다...'], [15.6, 19, '……부산이, 무너져 있다.'], [20.2, 24.2, '가족을 찾아야 한다.']],
    cues: [[11.8, 'cityReveal']] },
  rift: { seconds: 15.5, bars: true, zoom: [[2, 1], [9, 1.5]], dark: [[9.6, 0], [14, 1]], walk: [[3.2, 3.6, 1]],
    lines: [[5, 9.4, '멈췄던 시계가, 저 안에서 돌고 있다.']], cues: [[0.7, 'riftOpen'], [6, 'riftPulse'], [9, 'riftPulse']], gate: { kind: 'rift', from: 0.7, ahead: 210 } },
  end: { seconds: 3, hold: true, dark: [[0, 1]], title: '계속...' }
};

// 표에서 지금의 값. 사이는 부드럽게 잇는다
function sceneValue(keys, t, none = 0, real = v => v) {
  if (!keys) return none;
  if (t <= keys[0][0]) return real(keys[0][1]);
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, from] = keys[i - 1], [b, to] = keys[i], k = (t - a) / (b - a); return lerp(real(from), real(to), k * k * (3 - 2 * k)); }
  return real(keys.at(-1)[1]);
}

class Cinema {
  constructor() { this.scene = null; this.name = ''; this.time = 0; this.foe = null; }
  get active() { return !!this.scene; }
  // foe: 마주 선 보스 (duel 장면에서만)
  play(name, done = () => {}, foe = null) {
    this.name = name; this.scene = SCENES[name]; this.done = done; this.time = 0; this.gate = null;
    this.foe = this.scene.duel ? foe : null; this.struck = this.mid = null;
    if (this.foe) this.foe.lesson = { ...this.foe.type, attacks: [], speed: 0 };
  }
  stop() { this.scene = null; this.gate = null; this.foe = null; this.name = ''; }
  value(track, none = 0) { return sceneValue(this.scene?.[track], this.time, none); }
  // keys가 눌리면 넘긴다. 마지막 화면(hold)은 키를 눌러야 끝난다
  get waiting() { return !!this.scene?.hold && this.time >= this.scene.seconds; }
  skip() { if (this.active && (!this.scene.hold || this.waiting)) this.finish(); }
  finish() { const { done } = this; this.stop(); done(); }

  // 장면을 dt초 움직인다. 끝났으면 done을 부른다. player: 걷게 할 주인공, world: 부딪힐 땅
  update(dt, player, world) {
    const { scene } = this, before = this.time; this.time += dt;
    for (const [at, name] of scene.cues ?? []) if (before <= at && this.time > at) Events.emit(name, { ...(this.gate ?? player.origin) });
    const { gate } = scene, mark = gate && !this.gate && this.time >= gate.from - 0.05;
    if (mark) this.gate = Cinema.place(player, world, gate);
    const step = (scene.walk ?? []).find(([a, b]) => before >= a && before < b), way = step ? step[2] * (this.gate ? Math.sign(this.gate.x - player.origin.x) || 1 : 1) : 0;
    const gap = this.gate ? this.gate.x - player.origin.x : Infinity, go = Math.abs(gap) > 12 ? way : 0, slowed = dt * this.value('pace', 1); // 문에 닿으면 선다
    Input.acted(go ? { [go > 0 ? KEYS.right[0] : KEYS.left[0]]: true } : {}, () => player.update(slowed, world));
    if (this.gate && !go && player.grounded && Math.abs(gap) > 16) player.facing = Math.sign(gap);
    if (this.foe) this.duel(slowed, before, player, world);
    if (!scene.hold && this.time >= scene.seconds) this.finish();
  }
  // 마주 선 보스를 움직인다. 정해진 때에 진짜 공격을 하고, 칼끝이 주인공의 몸 가운데에 닿으면 쓰러뜨린다
  duel(dt, before, player, world) {
    const { foe, scene: { strike } } = this, { x } = player.origin;
    this.mid ??= (x + foe.origin.x) / 2;
    if (strike && before <= strike.at && this.time > strike.at) foe.startAttack(ATTACKS[strike.attack], player);
    if (this.struck !== null && this.time - this.struck > this.scene.leave) this.walkAway(dt, world);
    else foe.update(dt, world, player);
    if (!strike || this.struck !== null || this.time <= strike.at) return;
    const a = foe.action, blade = a?.phase === 'active' && Combat.segment(Combat.pathAt(a.attack, a.progress), foe.origin, foe.facing);
    if (blade && Combat.contact(blade, a.attack.radius, { x: x - 4, y: player.y, w: 8, h: player.h }) || this.time > strike.at + 2) this.fell(player);
  }
  // 쓰러진 주인공을 두고 돌아선다. 스스로 판단하지 않고 몸만 움직인다
  walkAway(dt, world) {
    const { foe } = this;
    const away = Math.sign(foe.origin.x - this.fallen) || 1;
    Object.assign(foe, { prevX: foe.x, prevY: foe.y, action: null, state: 'chase', facing: away, want: away * 110 });
    foe.settle(dt, world);
  }
  get hushed() { const h = this.scene?.hush; return !!h && this.time >= h[0] && (this.struck === null || this.time - this.struck < h[1]); }
  // 전투 규칙(battle.js)을 거치지 않는다. 그래서 죽음 횟수와 학습에 남지 않는다
  fell(player) {
    const dir = this.foe.facing; this.struck = this.time; this.fallen = player.origin.x;
    player.die(dir, 14000);
    Events.emit('doomHit', { x: player.origin.x, y: player.origin.y - 56, dir, target: player });
  }
  // 문이 열릴 자리: 바라보는 쪽 앞. 벽에 막히면 반대쪽
  static place(player, world, { kind, ahead }) {
    const { x, y } = player.origin, free = side => { for (let d = 30; d <= ahead + 50; d += 24) if (world.colliders({ x: x + side * d - 4, y: y - 80, w: 8, h: 70 }).length || !world.colliders({ x: x + side * d - 4, y: y + 2, w: 8, h: 4 }).length) return false; return true; };
    const side = free(player.facing) ? player.facing : free(-player.facing) ? -player.facing : player.facing; return { kind, x: x + side * ahead, y };
  }
  // 카메라가 볼 가로 위치와 세로로 올려다보는 정도. 정해지지 않았으면 null (평소처럼 주인공을 따라간다)
  focus(player) { const real = v => v === 'player' ? player.origin.x : v === 'duel' ? this.mid ?? player.origin.x : v === 'fallen' ? player.origin.x + 50 : v; return this.scene.pan ? sceneValue(this.scene.pan, this.time, null, real) : null; }
  get smiling() { const s = this.scene?.smile; return !!s && this.time >= s[0] && this.time < s[1]; }
  get line() { const l = (this.scene?.lines ?? []).find(([a, b]) => this.time >= a && this.time < b); return l ? { text: l[2], alpha: clamp(Math.min(this.time - l[0], l[1] - this.time) * 2.2, 0, 1) } : null; }
}
