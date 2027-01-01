// 타이틀 화면의 메뉴 데이터와 그리기 (임시 UI). 동작은 engine/menu.js가 맡는다.
// Continue, New Game+, DLC는 title.items에 한 줄씩 추가하면 된다. 예:
//   { id: 'continue', label: 'Continue', show: ctx => ctx.hasSave(), run: ctx => ctx.continueGame() }
// ctx = { character 고른 캐릭터, start(캐릭터) 게임 시작, exit(), openCode() 코드창 열기, settings 설정 목록(main.js의 SETTINGS) }
const TITLE_SCREENS = {
  title: {
    title: '회귀자', note: 'The Regressor',
    items: [
      { id: 'start', label: 'Game Start', hint: ctx => ctx.character.name, run: ctx => ctx.start(ctx.character) },
      { id: 'characters', label: 'Character Select', run: (ctx, menu) => menu.go('characters', Math.max(0, SecretCodes.visible().indexOf(ctx.character))) },
      { id: 'settings', label: 'Settings', go: 'settings' },
      { id: 'exit', label: 'Exit', run: (ctx, menu) => { ctx.exit(); menu.go('exit'); } }
    ]
  },
  characters: { // 등록된 캐릭터가 저절로 나온다. 데이터에 locked를 적으면 잠긴 캐릭터가 된다
    title: 'Character Select', note: '고르면 바로 시작합니다', wide: true,
    items: () => [
      ...SecretCodes.visible().map(c => ({ id: c.id, label: c.name, portrait: c, hint: c.summary, body: c.features, locked: c.locked, run: ctx => ctx.start(c) })),
      { id: 'back', label: '돌아가기', go: 'back' }
    ]
  },
  settings: { title: 'Settings', note: '고르면 바로 바뀌고, 소리와 슬로우모션은 다음에도 기억합니다', items: ctx => [
    ...Object.entries(ctx.settings ?? {}).map(([id, { label, text, toggle }]) => ({ id, label, hint: text, run: toggle })),
    { id: 'code', label: '코드 입력', hint: '비밀 코드', run: ctx => ctx.openCode() },
    { id: 'back', label: '돌아가기', go: 'back' }] },
  exit: { title: 'Exit', note: '이 탭을 닫으면 게임이 끝납니다', items: [{ id: 'back', label: '타이틀로 돌아가기', go: 'back' }] }
};

const MENU_KEYS = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  choose: ['Enter', 'NumpadEnter', 'Space', 'KeyJ'], back: ['Escape', 'Backspace'] };

const TitleView = {
  // 키 입력 → 메뉴 조작
  control(menu) {
    const { up, down, left, right, choose, back } = MENU_KEYS;
    if (Input.wasPressed(...choose)) menu.choose();
    else if (Input.wasPressed(...back)) menu.back();
    else if (Input.wasPressed(...up, ...left)) menu.move(-1);
    else if (Input.wasPressed(...down, ...right)) menu.move(1);
  },
  // 캐릭터 카드의 픽셀 초상: 게임 속 그림을 그대로 그린다
  portraits: {},
  portrait(c) {
    if (this.portraits[c.id]) return this.portraits[c.id];
    const canvas = Object.assign(document.createElement('canvas'), { width: 144, height: 144, className: 'portrait' }), ctx = canvas.getContext('2d');
    c.look.draw(ctx, 64, 132, 1, c.look.clips.idle.keys[0], { look: c.look, weapon: c.weapons[0].weapon });
    return this.portraits[c.id] = canvas;
  },
  render(root, menu) {
    root.hidden = !menu.isOpen;
    if (!menu.isOpen) return;
    const el = (tag, name, text) => { const e = document.createElement(tag); e.className = name; e.textContent = text ?? ''; return e; };
    const { title, note, wide } = menu.screen, list = el('ul', wide ? 'menu cards' : 'menu');
    list.setAttribute('role', 'menu');
    menu.items.forEach((item, i) => {
      const locked = menu.lock(item), row = el('li', '');
      row.setAttribute('role', 'menuitem');
      row.classList.toggle('chosen', i === menu.place.index);
      if (i === menu.place.index) row.setAttribute('aria-current', 'true');
      row.classList.toggle('locked', !!locked);
      row.classList.toggle('card', !!item.body);
      if (ArtStyle.pixel && item.portrait && !locked) row.append(this.portrait(item.portrait));
      row.append(el('strong', '', locked ? '???' : item.label));
      const hint = locked || menu.text(item.hint);
      if (hint) row.append(el('span', 'hint', hint));
      if (item.body && !locked) row.append(el('span', 'features', item.body.join(' · ')));
      row.onpointermove = () => menu.focus(i);
      row.onclick = () => { menu.focus(i); menu.choose(); };
      list.append(row);
    });
    root.replaceChildren(el('h1', '', title), el('p', 'note', note), list, el('p', 'keys', '↑ ↓ 선택 · Enter 결정 · ESC 뒤로'));
  }
};
