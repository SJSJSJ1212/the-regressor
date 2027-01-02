// 설정 화면의 데이터와 그리기. 타이틀의 Settings와 ESC 메뉴의 설정이 함께 쓴다
// ctx = { volume 음량(engine/volume.js), settings 바꾸는 항목(main.js의 SETTINGS), openCode() 코드창 열기(타이틀만), leave() 돌아갈 곳(ESC 메뉴만) }
const SETTINGS_SCREEN = {
  title: '설정', settings: true,
  items: ctx => [
    ...[['master', '전체 음량', '모든 소리의 크기를 함께 조절합니다'],
      ['bgm', '배경음', '배경 음악의 크기를 조절합니다'],
      ['sfx', '효과음', '타격, 발걸음 같은 효과음의 크기를 조절합니다']]
      .map(([id, label, about]) => ({ id, label, about, section: '소리', slide: { get: c => c.volume.get(id), set: (c, v) => c.volume.set(id, v) } })),
    ...[['slow', '적의 공격이 닿기 직전에 시간이 잠깐 느려집니다'], ['screen-mode', '전체화면과 창 모드를 바꿉니다']]
      .filter(([id]) => ctx.settings?.[id])
      .map(([id, about]) => { const { label, text, toggle } = ctx.settings[id]; return { id, label, about, section: '게임', hint: text, run: toggle, flip: true }; }),
    { id: 'code', label: '코드 입력', about: '비밀 코드를 입력하면 숨은 캐릭터를 얻습니다', show: c => c.openCode, run: c => c.openCode() },
    { id: 'back', label: '돌아가기', about: '이전 화면으로 돌아갑니다', run: (c, menu) => c.leave ? c.leave() : menu.back() }
  ]
};

const SettingsView = {
  // 끄는 동안 요소가 바뀌면 끌기가 끊기므로, 한 번 만든 뒤에는 값만 고친다
  render(root, menu) {
    const box = root.querySelector(':scope > .settings') ?? this.build(root, menu);
    menu.items.forEach((item, i) => {
      const { row, value, fill } = box.rows[i], chosen = i === menu.place.index;
      row.classList.toggle('chosen', chosen);
      if (item.slide) {
        const level = item.slide.get(menu.ctx);
        value.textContent = `${level}%`;
        fill.style.setProperty('--p', level / 100);
        row.setAttribute('aria-valuenow', level); row.setAttribute('aria-valuetext', `${level}%`);
      } else if (value) value.textContent = menu.text(item.hint);
    });
    box.about.textContent = menu.current.about ?? '';
    const at = document.activeElement; // 코드창의 입력칸에서는 초점을 뺏지 않는다
    if (!at || at === document.body || root.contains(at)) box.rows[menu.place.index].row.focus();
  },
  build(root, menu) {
    const el = (tag, name, text) => { const e = document.createElement(tag); e.className = name; e.textContent = text ?? ''; return e; };
    const box = el('div', 'settings'), list = el('ul', '');
    list.setAttribute('role', 'presentation');
    let section;
    box.rows = menu.items.map((item, i) => {
      if (item.section !== section && item.section) {
        const head = el('li', 'section', item.section);
        head.setAttribute('role', 'presentation');
        list.append(head);
      }
      const row = el('li', item.section !== section && !item.section ? 'row apart' : 'row');
      section = item.section;
      row.tabIndex = 0;
      row.onfocus = row.onpointermove = () => menu.focus(i);
      row.onclick = () => { menu.focus(i); menu.choose(); };
      row.append(el('strong', '', item.label));
      let value, fill;
      if (item.slide) {
        row.setAttribute('role', 'slider'); row.setAttribute('aria-label', item.label);
        row.setAttribute('aria-valuemin', 0); row.setAttribute('aria-valuemax', 100);
        const track = el('span', 'slider');
        fill = el('span', 'bar');
        fill.append(el('i', 'groove'), el('i', 'fill'), el('i', 'knob'));
        track.append(fill);
        this.drag(track, menu, i);
        value = el('span', 'percent');
        row.append(track, value);
      } else {
        row.setAttribute('role', 'button');
        if (item.flip) {
          const side = el('span', 'choice');
          value = el('span', 'value');
          const left = el('span', 'arrow', '◀'), right = el('span', 'arrow', '▶');
          left.setAttribute('aria-hidden', 'true'); right.setAttribute('aria-hidden', 'true');
          side.append(left, value, right);
          row.append(side);
        }
      }
      list.append(row);
      return { row, value, fill };
    });
    box.about = el('p', 'about');
    box.append(el('h2', '', menu.screen.title), list, box.about, el('p', 'keys', '↑ ↓ 선택 · ← → 조절 · ESC 뒤로'));
    root.replaceChildren(box);
    return box;
  },
  // 마우스나 손가락으로 끌기. 손잡이(12px)의 가운데가 누른 자리를 따라간다
  drag(track, menu, i) {
    const slide = e => {
      const { left, width } = track.getBoundingClientRect();
      menu.focus(i);
      menu.slideTo((e.clientX - left - 6) / Math.max(1, width - 12) * 100);
    };
    track.onpointerdown = e => { if (e.button !== 0) return; e.preventDefault(); track.setPointerCapture(e.pointerId); slide(e); };
    track.onpointermove = e => { if (track.hasPointerCapture(e.pointerId) && e.buttons & 1) slide(e); };
  }
};
