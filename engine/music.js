// 배경 음악. 곡마다 처음과 끝이 이어지는 음원을 끊김 없이 되풀이하고, 장면에 따라 곡을 바꾼다.
//   tracks: { 이름: { layers 음원 파일들, length 한 바퀴(초), pad 파일 앞뒤에 덧붙인 여분(초, 앞은 곡의 끝부분, 뒤는 곡의 첫부분), volume 크기, enter 처음 들어올 때의 자리(초), blend 편곡이 넘어가는 시간(초) } }
//   layers가 둘 이상이면 길이와 박자가 같은 편곡이다. 함께 흐르고 있다가 intensity(번호)로 같은 자리에서 서서히 넘어간다
// 여분 덕분에 압축 파일의 앞뒤에 생기는 빈틈을 밟지 않는다
const SWITCH_TIME = 2.5; // 다른 곡으로 바뀔 때 앞의 곡이 사라지는 시간(초)

// 서서히 변하는 크기. 파이어폭스는 param.value에 변하는 중의 값을 알려 주지 않아서 직접 계산한다
class Ramp {
  constructor(context, param, value = 0) { this.context = context; this.param = param; this.from = this.goal = value; this.start = this.seconds = 0; param.value = value; }
  get value() { return this.seconds ? this.from + (this.goal - this.from) * Math.min(1, Math.max(0, (this.context.currentTime - this.start) / this.seconds)) : this.goal; }
  to(goal, seconds) {
    const t = this.context.currentTime, from = this.value;
    Object.assign(this, { from, goal, start: t, seconds });
    this.param.cancelScheduledValues(t); this.param.setValueAtTime(from, t); this.param.linearRampToValueAtTime(goal, t + seconds);
  }
}

// 지금 흐르는 곡 하나
class Tape {
  constructor(context, track, read, started) {
    this.context = context; this.track = track; this.closed = false;
    const out = context.createGain(); out.connect(context.destination);
    this.out = new Ramp(context, out.gain);
    this.layers = track.layers.map((src, i) => {
      const gain = context.createGain(); gain.connect(out);
      return { src, gain, mix: new Ramp(context, gain.gain, i ? 0 : 1) };
    });
    this.ready = this.load(read).then(() => { if (!this.closed) started(); });
  }
  async load(read) {
    const { pad, length, enter = 0 } = this.track;
    let buffers;
    try { buffers = await Promise.all(this.layers.map(async l => this.context.decodeAudioData((await read(l.src)).slice(0)))); }
    catch { if (!this.closed) this.openPairs(); return; } // index.html을 파일로 바로 열면 fetch가 막힌다
    if (this.closed) return;
    const at = this.context.currentTime + 0.05; // 모든 편곡이 한순간에 출발한다
    this.layers.forEach((l, i) => {
      const s = l.source = this.context.createBufferSource();
      s.buffer = buffers[i]; s.loop = true; s.loopStart = pad; s.loopEnd = pad + length; // 표본 단위로 정확한 반복
      s.connect(l.gain); s.start(at, pad + enter);
    });
  }
  intensity(index, seconds) { this.layers.forEach((l, i) => l.mix.to(i === index ? 1 : 0, seconds)); }
  close(seconds) {
    this.closed = true;
    this.out.to(0, seconds);
    setTimeout(() => {
      clearInterval(this.timer);
      for (const l of this.layers) { l.source?.stop(); l.gain.disconnect(); l.pair?.forEach(p => { p.el.pause(); p.el.removeAttribute('src'); }); }
    }, seconds * 1000 + 100);
  }
  // 예비 방법: 편곡마다 <audio> 두 개를 번갈아 쓰며, 같은 대목이 겹치는 동안 넘겨준다
  openPairs() {
    const { pad, enter = 0 } = this.track;
    for (const l of this.layers) {
      l.pair = [1, 0].map(mix => ({ el: Object.assign(new Audio(l.src), { preload: 'auto' }), mix })); l.now = 0;
      l.pair[0].el.currentTime = pad + enter; this.run(l.pair[0]);
    }
    this.timer = setInterval(() => this.layers.forEach(l => this.turn(l, 0.1)), 100);
  }
  run(p) { p.el.volume = 0; p.el.play()?.catch(() => {}); }
  turn(l, dt) {
    const { pad, length } = this.track, a = l.pair[l.now], b = l.pair[1 - l.now];
    if (a.el.currentTime >= pad + length || a.el.ended) { b.el.currentTime = a.el.currentTime - length; b.mix = 0; this.run(b); l.now = 1 - l.now; }
    l.pair.forEach((p, i) => {
      p.mix = Math.min(1, Math.max(0, p.mix + (i === l.now ? dt : -dt))); // 1초에 걸쳐 넘긴다
      p.el.volume = Math.min(1, p.mix * l.mix.value * this.out.value);
      if (!p.mix && !p.el.paused) p.el.pause();
    });
  }
}

class MusicPlayer {
  constructor(tracks, storage) {
    this.tracks = tracks; this.storage = storage;
    this.context = null; // 소리가 허용된 AudioContext. 처음 키를 누를 때 unlock이 넣는다
    this.name = null;    // 지금 흘러야 하는 곡. null이면 조용하다
    this.tape = null; this.stage = 0; this.dimmed = false;
    this.files = {};
    try { this.muted = storage.getItem('regressor.music-muted') === '1'; } catch { this.muted = false; }
  }
  get track() { return this.tracks[this.name] ?? null; }
  get level() { return this.muted || !this.track || globalThis.document?.hidden ? 0 : this.track.volume * (this.dimmed ? 0.5 : 1); }
  unlock(context) { if (this.context || !context) return; this.context = context; this.open(); }
  // 곡을 정한다. 매 프레임 불러도 된다. 같은 곡이면 그대로 이어지고, 다른 곡이면 앞의 곡이 사라지며 처음부터 시작한다
  play(name) {
    if (!this.tracks[name]) name = null;
    if (name === this.name) return;
    this.name = name; this.stage = 0;
    this.tape?.close(SWITCH_TIME); this.tape = null;
    this.open();
  }
  open() {
    if (!this.context || !this.track) return;
    this.tape = new Tape(this.context, this.track, src => this.read(src), () => this.fade(1));
  }
  // 편곡을 바꾼다 (0이 처음). 올라갈 때는 blend초에 걸쳐, 내려갈 때는 빨리
  intensity(index) {
    if (!this.track) return;
    index = Math.min(index, this.track.layers.length - 1);
    if (index === this.stage) return;
    this.tape?.intensity(index, index > this.stage ? this.track.blend ?? 4 : 2);
    this.stage = index;
  }
  // 곧 쓸 곡의 파일을 미리 받아 둔다
  prepare(name) { this.tracks[name]?.layers.forEach(src => this.read(src).catch(() => {})); }
  read(src) {
    return this.files[src] ??= fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .catch(e => { delete this.files[src]; throw e; });
  }
  toggleMute() {
    this.muted = !this.muted;
    try { this.storage.setItem('regressor.music-muted', this.muted ? '1' : '0'); } catch { /* 이번 실행 동안만 */ }
    this.fade(0.3);
  }
  dim(on) { if (on !== this.dimmed) { this.dimmed = on; this.fade(0.6); } }
  fade(seconds) { this.tape?.out.to(this.level, seconds); }
}
