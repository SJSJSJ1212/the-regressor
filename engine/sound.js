// 효과음 합성기. 음원 파일 없이 Web Audio로 소리를 만든다.
// 소리 하나 = 층(layer) 목록. noise 소음 / 그 외 파형(sine, square, sawtooth, triangle)
//   from→to 음높이(Hz, noise는 필터 주파수), time 길이, gain 크기, delay 시작 지연
//   rise 가장 커지는 때(길이의 비율 0~1). 0이면 맞는 순간 바로 터지고, 휘두르는 소리는 0.5쯤에서 커진다. 생략하면 부드러운 시작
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
  // pitch 음높이 배율, gain 크기 배율, stretch 길이 배율 (휘두르는 시간에 맞출 때)
  // pan 왼쪽 -1 ~ 오른쪽 1
  play(name, { pitch = 1, gain = 1, stretch = 1, pan = 0 } = {}) {
    if (!this.audio || this.muted || !this.recipes[name]) return;
    const vary = pitch * (0.94 + Math.random() * 0.12); // 반복해도 기계적으로 들리지 않게
    for (const l of this.recipes[name]) this.playLayer({ ...l, gain: l.gain * gain, time: l.time * stretch, delay: (l.delay ?? 0) * stretch, pan }, vary);
  }
  playLayer({ wave, from, to, time, gain, delay = 0, rise, pan = 0 }, pitch) {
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
    amp.gain.exponentialRampToValueAtTime(gain, start + (rise === undefined ? Math.min(0.012, time / 4) : Math.max(0.001, time * rise)));
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    if (pan && a.createStereoPanner) {
      const side = a.createStereoPanner(); side.pan.value = pan;
      amp.connect(side).connect(this.out);
    } else amp.connect(this.out);
    source.start(start); source.stop(end + 0.02);
  }
}
