// 짧은 연출. 시간표(초)대로 화면의 어둠, 카메라, 글, 주인공의 걸음을 움직인다. 조작은 멈추고, Space나 J로 건너뛸 수 있다
//   dark, white, veil, lids   [[때, 세기 0~1], ...] 암전, 흰빛, 따뜻한 빛, 감은 눈꺼풀
//   pan     [[때, 가로 위치(맵 좌표) 또는 'player'], ...]   tilt  [[때, 위로 올려다보는 정도(px)], ...]   zoom  [[때, 배율], ...]
//   lines   [[시작, 끝, 글], ...]   walk  [[시작, 끝, 1 오른쪽 또는 -1 왼쪽], ...]   cues  [[때, 알릴 일(Events)], ...]
//   smile   [시작, 끝]   gate  { kind 'portal' 또는 'rift', from 열리는 때, ahead 주인공 앞 몇 px }   hold  끝에서 키를 기다린다
const SCENES = {
  opening: { seconds: 17, bars: true,
    dark: [[0, 1], [1.6, 1], [6.6, 0]], pan: [[0, 420], [3.4, 420], [9.4, 'player'], [11, 'player'], [13.2, 2100], [15.2, 2100], [17, 'player']],
    lines: [[3.2, 7.4, '왕국의 마지막 밤.'], [8.2, 11.6, '모두 쓰러졌다. 검을 든 사람은, 이제 하나뿐이다.'], [12.6, 15.8, '그리고 저 끝에, 마왕이 있다.']],
    cues: [[1, 'castleFar'], [4.6, 'castleFar'], [12.2, 'demonRise']] },
  victory: { seconds: 6.4, bars: true, dark: [[0, 0], [3.6, 0], [5.6, 1]], lines: [[0.9, 4.6, '……끝났다.']] },
  rooftop: { seconds: 6.6, bars: true, dark: [[0, 1], [1, 1], [4, 0]], walk: [[1.4, 4.3, 1]], lines: [[2.6, 6.4, '불길이 꺼지고, 왕국에 고요가 돌아왔다.']] },
  portal: { seconds: 24.5, bars: true, walk: [[21.3, 24.5, 1]], white: [[22, 0], [24, 1]], tilt: [[1, 0], [4.6, 330], [11.4, 330], [14.6, 0]], zoom: [[15.4, 1], [18.6, 1.5]],
    lines: [[2.4, 6.4, '별이 이렇게 많았다는 걸, 잊고 있었다.'], [7.4, 11, '…조용하다.'], [18, 21.4, '돌아가자. 집으로.']],
    cues: [[15, 'portalOpen'], [22, 'portalEnter']], gate: { kind: 'portal', from: 15, ahead: 150 } },
  homecoming: { seconds: 25, bars: true, white: [[0, 1], [1.4, 0]], dark: [[0, 0], [0.1, 1], [2.6, 1], [2.7, 0]], lids: [[0, 1], [2.9, 1], [3.5, 0.5], [3.9, 1], [4.5, 1], [5.4, 0.3], [5.7, 0.6], [6.6, 0]],
    veil: [[0, 1], [11.6, 1], [14.6, 0]], zoom: [[0, 3], [11.8, 3], [15.6, 1]], smile: [6.4, 12.2],
    lines: [[7.4, 11.6, '드디어 돌아왔다...'], [15.6, 19, '……부산이, 무너져 있다.'], [20.2, 24.2, '가족을 찾아야 한다.']],
    cues: [[11.8, 'cityReveal']] },
  rift: { seconds: 15.5, bars: true, zoom: [[2, 1], [9, 1.5]], dark: [[9.6, 0], [14, 1]], walk: [[3.2, 3.42, 1]],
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
  constructor() { this.scene = null; this.name = ''; this.time = 0; }
  get active() { return !!this.scene; }
  play(name, done = () => {}) { this.name = name; this.scene = SCENES[name]; this.done = done; this.time = 0; this.gate = null; }
  stop() { this.scene = null; this.gate = null; this.name = ''; }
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
    Input.acted(way ? { [way > 0 ? KEYS.right[0] : KEYS.left[0]]: true } : {}, () => player.update(dt, world));
    if (this.gate && !way && player.grounded) player.facing = Math.sign(this.gate.x - player.origin.x) || player.facing;
    if (!scene.hold && this.time >= scene.seconds) this.finish();
  }
  // 문이 열릴 자리: 바라보는 쪽 앞. 벽에 막히면 반대쪽
  static place(player, world, { kind, ahead }) {
    const { x, y } = player.origin, free = side => { for (let d = 30; d <= ahead + 50; d += 24) if (world.colliders({ x: x + side * d - 4, y: y - 80, w: 8, h: 70 }).length || !world.colliders({ x: x + side * d - 4, y: y + 2, w: 8, h: 4 }).length) return false; return true; };
    const side = free(player.facing) ? player.facing : free(-player.facing) ? -player.facing : player.facing; return { kind, x: x + side * ahead, y };
  }
  // 카메라가 볼 가로 위치와 세로로 올려다보는 정도. 정해지지 않았으면 null (평소처럼 주인공을 따라간다)
  focus(player) { const real = v => v === 'player' ? player.origin.x : v; return this.scene.pan ? sceneValue(this.scene.pan, this.time, null, real) : null; }
  get smiling() { const s = this.scene?.smile; return !!s && this.time >= s[0] && this.time < s[1]; }
  get line() { const l = (this.scene?.lines ?? []).find(([a, b]) => this.time >= a && this.time < b); return l ? { text: l[2], alpha: clamp(Math.min(this.time - l[0], l[1] - this.time) * 2.2, 0, 1) } : null; }
}
