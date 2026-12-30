// 효과음 합성기. 음원 파일 없이 Web Audio로 소리를 만든다.
// 소리 하나 = 층(layer) 목록. noise 소음 / 그 외 파형(sine, square, sawtooth, triangle)
//   from→to 음높이(Hz, noise는 필터 주파수), time 길이, gain 크기, delay 시작 지연
class SoundPlayer {
  constructor(recipes, storage) {
    this.recipes = recipes;
    this.storage = storage;
    this.audio = null;
    try { this.muted = storage.getItem('regressor.muted') === '1'; } catch { this.muted = false; }
  }
  // 브라우저는 사용자가 키나 마우스를 누른 뒤에만 소리를 허용한다
  unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!this.audio) {
      this.audio = new Audio();
      this.out = this.audio.createDynamicsCompressor(); // 소리가 겹쳐도 찢어지지 않게
      const volume = this.audio.createGain();
      volume.gain.value = 0.5;
      this.out.connect(volume).connect(this.audio.destination);
      this.noise = this.audio.createBuffer(1, this.audio.sampleRate, this.audio.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.audio.state === 'suspended') this.audio.resume();
  }
  toggleMute() {
    this.muted = !this.muted;
    try { this.storage.setItem('regressor.muted', this.muted ? '1' : '0'); } catch { /* 이번 실행 동안만 */ }
  }
  play(name) {
    if (!this.audio || this.muted || !this.recipes[name]) return;
    const pitch = 0.94 + Math.random() * 0.12; // 반복해도 기계적으로 들리지 않게
    for (const layer of this.recipes[name]) this.playLayer(layer, pitch);
  }
  playLayer({ wave, from, to, time, gain, delay = 0 }, pitch) {
    const a = this.audio, start = a.currentTime + delay, end = start + time, amp = a.createGain();
    let source, target;
    if (wave === 'noise') {
      source = a.createBufferSource(); source.buffer = this.noise; source.loop = true;
      const filter = a.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.9;
      target = filter.frequency;
      source.connect(filter).connect(amp);
    } else {
      source = a.createOscillator(); source.type = wave;
      target = source.frequency;
      source.connect(amp);
    }
    target.setValueAtTime(from * pitch, start);
    target.exponentialRampToValueAtTime(to * pitch, end);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.012, time / 4));
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    amp.connect(this.out);
    source.start(start); source.stop(end + 0.02);
  }
}
