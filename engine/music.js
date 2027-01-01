// 배경 음악. 처음과 끝이 이어지는 음원 하나를 끊김 없이 되풀이한다.
//   track: src 파일, length 한 바퀴(초), pad 파일 앞뒤에 덧붙인 여분(초, 앞은 곡의 끝부분, 뒤는 곡의 첫부분), volume 크기, enter 처음 들어올 때의 자리(초, 곡의 앞부분을 건너뛴다)
// 여분 덕분에 압축 파일의 앞뒤에 생기는 빈틈을 밟지 않는다
class MusicPlayer {
  constructor(track, storage) {
    this.track = track;
    this.storage = storage;
    this.wanted = false; // 지금 흘러야 하는 장면인지
    this.dimmed = false;
    try { this.muted = storage.getItem('regressor.music-muted') === '1'; } catch { this.muted = false; }
  }
  get level() { return this.muted || !this.wanted || globalThis.document?.hidden ? 0 : this.track.volume * (this.dimmed ? 0.5 : 1); }
  // context: 이미 소리가 허용된 AudioContext. 없으면(아직 키를 누르지 않음) 다음에 다시 부른다
  play(context) {
    this.wanted = true;
    if (context && !this.ready) this.ready = this.load(context);
    if (!this.source && !this.pair) return;
    this.rewind();
    this.fade(1);
  }
  stop() { this.wanted = false; this.fade(1.5); }
  toggleMute() {
    this.muted = !this.muted;
    try { this.storage.setItem('regressor.music-muted', this.muted ? '1' : '0'); } catch { /* 이번 실행 동안만 */ }
    this.fade(0.3);
  }
  dim(on) { if (on !== this.dimmed) { this.dimmed = on; this.fade(0.6); } }
  async load(context) {
    this.audio = context;
    this.gain = context.createGain(); this.gain.gain.value = 0;
    this.gain.connect(context.destination);
    try {
      const file = await fetch(this.track.src);
      if (!file.ok) throw new Error(file.status);
      this.buffer = await context.decodeAudioData(await file.arrayBuffer());
      this.rewind();
    } catch { this.openPair(); } // index.html을 파일로 바로 열면 fetch가 막힌다
    this.fade(1);
  }
  // 곡의 처음부터 다시 튼다
  rewind() {
    const { pad, length, enter = 0 } = this.track;
    if (this.pair) { this.pair.forEach(p => { p.mix = 0; p.el.pause(); }); this.now = 0; this.pair[0].mix = 1; this.pair[0].el.currentTime = pad + enter; this.start(this.pair[0]); return; }
    this.source?.stop();
    const s = this.source = this.audio.createBufferSource();
    s.buffer = this.buffer; s.loop = true; s.loopStart = pad; s.loopEnd = pad + length; // 표본 단위로 정확한 반복
    s.connect(this.gain); s.start(0, pad + enter);
  }
  fade(seconds) {
    if (!this.gain) return;
    const g = this.gain.gain, t = this.audio.currentTime, from = this.loudness;
    this.ramp = { from, to: this.level, start: t, seconds };
    g.cancelScheduledValues(t); g.setValueAtTime(from, t); g.linearRampToValueAtTime(this.level, t + seconds);
  }
  // 지금의 크기. 파이어폭스는 gain.value에 변하는 중의 값을 알려 주지 않아서 직접 계산한다
  get loudness() {
    if (!this.ramp) return 0;
    const { from, to, start, seconds } = this.ramp, k = Math.min(1, Math.max(0, (this.audio.currentTime - start) / seconds));
    return from + (to - from) * k;
  }
  // 예비 방법: <audio> 두 개를 번갈아 쓰며, 같은 대목이 겹치는 동안 넘겨준다
  openPair() {
    this.pair = [0, 1].map(() => ({ el: Object.assign(new Audio(this.track.src), { preload: 'auto' }), mix: 0 }));
    this.rewind();
    setInterval(() => this.turn(0.1), 100);
  }
  start(p) { p.el.volume = 0; p.el.play()?.catch(() => {}); }
  turn(dt) {
    const { pad, length } = this.track, a = this.pair[this.now], b = this.pair[1 - this.now];
    if (a.el.currentTime >= pad + length || a.el.ended) { b.el.currentTime = a.el.currentTime - length; b.mix = 0; this.start(b); this.now = 1 - this.now; }
    this.pair.forEach((p, i) => {
      p.mix = Math.min(1, Math.max(0, p.mix + (i === this.now ? dt : -dt))); // 1초에 걸쳐 넘긴다
      p.el.volume = Math.min(1, p.mix * this.loudness);
      if (!p.mix && !p.el.paused) p.el.pause();
    });
  }
}
