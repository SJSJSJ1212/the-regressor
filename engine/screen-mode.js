// 전체화면과 창모드. 브라우저는 사용자가 키나 마우스를 누른 직후에만 전체화면을 허락한다
class ScreenMode {
  // onChange(전체화면인지): 메뉴로 바꿨을 때도, 브라우저가 스스로 창으로 돌아갔을 때도 부른다
  constructor(doc, keyboard, onChange = () => {}) {
    this.doc = doc; this.keyboard = keyboard;
    doc.addEventListener('fullscreenchange', () => {
      if (!this.full) this.keyboard?.unlock?.();
      onChange(this.full);
    });
  }
  get supported() { return !!this.doc.fullscreenEnabled; }
  get full() { return !!this.doc.fullscreenElement; }
  get label() { return this.full ? '전체화면' : this.supported ? '창모드' : '창모드 (전체화면을 쓸 수 없는 브라우저)'; }
  // 바꿨으면 true
  async toggle() {
    try {
      if (this.full) { await this.doc.exitFullscreen(); return true; }
      if (!this.supported) return false;
      await this.doc.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch { return false; }
    try { await this.keyboard?.lock?.(['Escape']); } catch { /* ESC로 메뉴를 열면 창모드로 돌아가는 브라우저 */ }
    return true;
  }
}
