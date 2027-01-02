// 음량. 전체(master), 배경음(bgm), 효과음(sfx)을 0~100으로 따로 정하고 저장한다
class Volume {
  constructor(storage, onChange = () => {}) {
    this.storage = storage; this.onChange = onChange;
    this.levels = { master: 100, bgm: 100, sfx: 100 };
    const read = key => { try { return storage.getItem(key); } catch { return null; } };
    const saved = read('regressor.volume');
    if (saved === null) { // 예전에 꺼 둔 소리는 0으로 시작한다
      if (read('regressor.muted') === '1') this.levels.sfx = 0;
      if (read('regressor.music-muted') === '1') this.levels.bgm = 0;
      return;
    }
    try {
      const data = JSON.parse(saved);
      for (const name in this.levels) if (Number.isFinite(data?.[name])) this.levels[name] = this.clean(data[name]);
    } catch { /* 깨진 저장은 모두 100 */ }
  }
  clean(value) { return Math.min(100, Math.max(0, Math.round(value))); }
  get(name) { return this.levels[name]; }
  set(name, value) { // 바뀌었으면 true
    if (!(name in this.levels) || typeof value !== 'number' || Number.isNaN(value)) return false;
    const next = this.clean(value);
    if (next === this.levels[name]) return false;
    this.levels[name] = next;
    try { this.storage.setItem('regressor.volume', JSON.stringify(this.levels)); } catch { /* 이번 실행 동안만 */ }
    this.onChange(name);
    return true;
  }
  // 실제 크기(0~1). name은 bgm이나 sfx. 제곱해야 귀에는 고르게 커진다
  gain(name) { return (this.levels.master / 100) ** 2 * (this.levels[name] / 100) ** 2; }
}
