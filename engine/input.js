// 키보드 입력 관리 (school-game의 input.js를 확장)
// e.code를 써서 한글 입력 상태에서도 동작한다.
const Input = {
  down: {},     // 누르고 있는 키
  pressed: {},  // 새로 누른 키 (게임 업데이트가 한 번 읽으면 지워짐)
  isDown(...codes) { return codes.some(c => !!this.down[c]); },
  wasPressed(...codes) { return codes.some(c => !!this.pressed[c]); },
  endStep() { this.pressed = {}; },
  // 키를 누르지 않은 것으로 하고 run을 부른다. 누르고 있던 키는 잊지 않는다 (컷신)
  ignored(run) { const { down, pressed } = this; this.down = {}; this.pressed = {}; run(); this.down = down; this.pressed = pressed; },
  // 정해 둔 키만 누른 것으로 하고 run을 부른다 (컷신에서 스스로 걷는 주인공)
  acted(down, run) { const real = [this.down, this.pressed]; this.down = down; this.pressed = {}; run(); [this.down, this.pressed] = real; },
  clear() { this.down = {}; this.pressed = {}; },

  attach(target) {
    const scrollKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    target.addEventListener('keydown', e => {
      // 메뉴 버튼에 포커스가 있을 때는 Space/Enter로 버튼을 누를 수 있게 둔다
      const onButton = e.target.tagName === 'BUTTON';
      if (scrollKeys.includes(e.code) && !onButton) e.preventDefault();
      if (!e.repeat) this.pressed[e.code] = true;
      this.down[e.code] = true;
    });
    target.addEventListener('keyup', e => { this.down[e.code] = false; });
    target.addEventListener('blur', () => this.clear()); // 창을 벗어나면 키 해제
  }
};
