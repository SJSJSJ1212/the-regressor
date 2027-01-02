// 메뉴 시스템. 어떤 게임인지, 어떻게 그리는지는 모른다. 화면(screen)과 항목(item)은 모두 데이터다.
// screens = { 화면이름: { title, note, items: 목록 또는 (ctx) => 목록 } }
// item = {
//   id, label
//   hint     항목 옆의 짧은 글 (글자 또는 (ctx) => 글자)     body   자세한 설명 줄 목록 (선택)
//   show     (ctx) => 보일지. 생략하면 항상 보인다. 예: 저장이 있을 때만 Continue
//   locked   (ctx) => 잠긴 이유. 없으면 고를 수 있다. 예: 캐릭터 해금
//   go       옮겨 갈 화면 이름     run   (ctx, menu) => 할 일
//   slide    { get(ctx), set(ctx, value), step = 5 } 0~100 슬라이더. set은 바뀌었으면 true
//   flip     true면 좌우로도 바꾸는 항목
// }
class Menu {
  constructor(screens, ctx = {}, onChange = () => {}) {
    this.screens = screens; this.ctx = ctx; this.onChange = onChange;
    this.stack = []; // 지나온 화면들 [{ name, index }]
  }
  get isOpen() { return this.stack.length > 0; }
  get place() { return this.stack.at(-1); }
  get screen() { return this.screens[this.place.name]; }
  get items() {
    const { items } = this.screen;
    return (typeof items === 'function' ? items(this.ctx) : items).filter(i => !i.show || i.show(this.ctx));
  }
  get current() { return this.items[this.place.index]; }
  text(value) { return typeof value === 'function' ? value(this.ctx) : value ?? ''; }
  lock(item) { return item.locked?.(this.ctx) || null; }

  open(name) { this.stack = []; this.go(name); }
  go(name, index = 0) { this.stack.push({ name, index }); this.onChange('go'); }
  back() { // 첫 화면에서는 더 돌아가지 않는다
    if (this.stack.length < 2) return;
    this.stack.pop();
    this.onChange('back');
  }
  close() { this.stack = []; this.onChange('close'); }
  move(step) {
    const n = this.items.length;
    this.focus((this.place.index + step + n) % n);
  }
  focus(index) {
    if (index === this.place.index) return;
    this.place.index = index;
    this.onChange('move');
  }
  // 좌우 조절. 다룰 수 있는 항목이면 true
  adjust(direction) {
    const { slide, flip } = this.current;
    if (slide) this.slideTo(slide.get(this.ctx) + (slide.step ?? 5) * direction);
    else if (flip) this.choose();
    else return false;
    return true;
  }
  slideTo(value) { if (this.current.slide?.set(this.ctx, value)) this.onChange('slide'); }
  choose() {
    const item = this.current;
    if (this.lock(item)) { this.onChange('locked'); return; }
    if (item.slide) return;
    this.onChange('choose');
    if (item.run) item.run(this.ctx, this);
    else if (item.go === 'back') this.back();
    else if (item.go) this.go(item.go);
  }
}
