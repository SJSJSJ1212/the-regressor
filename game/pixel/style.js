// 그림 스타일: 픽셀(시범)과 기존 그림을 오간다. 기존 그림은 지우지 않았으므로 언제든 되돌릴 수 있다.
// 고르는 순서: 주소의 ?style=pixel 또는 ?style=classic → 마지막에 고른 것 → 픽셀
const ArtStyle = {
  key: 'art-style',
  pixel: true,
  get name() { return this.pixel ? '픽셀 (시범)' : '기존 그림'; },
  load(storage, search = '') {
    let saved = null;
    try { saved = storage?.getItem(this.key); } catch { /* 저장소를 못 쓰면 픽셀 */ }
    this.pixel = (new URLSearchParams(search).get('style') ?? saved) !== 'classic';
  },
  toggle(storage) {
    this.pixel = !this.pixel;
    try { storage?.setItem(this.key, this.pixel ? 'pixel' : 'classic'); } catch { /* 이번 실행 동안만 */ }
  },
  // 두 그리기 함수를 하나로 묶는다. 부를 때마다 지금 스타일에 맞는 쪽을 쓴다
  pick(classic, pixel) { return function (...args) { return (ArtStyle.pixel ? pixel : classic).apply(this, args); }; }
};
