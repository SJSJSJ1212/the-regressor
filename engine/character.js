// 캐릭터 정의(Character Data). PlayerEngine은 여기 적힌 값만 보고 움직인다.
// 새 캐릭터 = Characters.define({ ... }) 하나. 적지 않은 값은 아래 기본값을 쓴다.
const CHARACTER_DEFAULTS = {
  // 체형. w, h는 충돌 상자(px). strength는 편하게 휘두르는 무기 질량, grip은 무기를 쥐는 힘
  body: { w: 30, h: 90, mass: 60, strength: 3, grip: 3000 },
  // 이동. 가속도 = 힘 / 질량 (engine/body.js)
  move: { speed: 300, sprint: 440, attack: 0.3, // attack: 땅에서 공격하는 동안의 이동 속도 비율
    force: { drive: 80000, brake: 68000, turn: 105000, air: 38000, glide: 12000 } },
  // 점프. 최고점 근처(apexSpeed 이하)는 apex배, 낙하는 fall배, 키를 일찍 떼면 release배의 중력
  jump: { speed: 960, coyote: 0.09, buffer: 0.11,
    gravity: { apexSpeed: 70, rise: 1.25, apex: 1.1, fall: 1.9, release: 2.8 } },
  landing: { soft: 700, hard: 1700, lag: 0.03, heavyLag: 0.3 }, // 착지 속도(px/s)와 웅크리는 시간(초)
  // 무기와 콤보는 weapons: [{ weapon, moveset }] 로 정한다. 첫 번째가 기본 무기다
  combat: { buffer: 0.2, chainAt: 0.35, comboTime: 0.3, recoilTime: 0.4, hurtTime: 0.45 }, // hurtTime: 맞고도 버텼을 때 휘청이는 시간,
  // 슈퍼아머(없으면 null) { phases: 버티는 공격 단계, grip: 쥐는 힘 배율, keepOnHit: 맞아도 공격이 끊기지 않는지 }
  // 무기끼리 부딪쳐도 공격이 끊기지 않는다. 피해를 막아 주지는 않는다
  armor: null,
  // 회피. 무적은 없다. 몸이 실제로 비켜나거나 낮아져서 피한다
  evade: {
    distance: 130, time: 0.17, curve: 'burst', // 거리(px), 걸리는 시간(초), 속도 변화(EVADE_CURVES)
    buffer: 0.1, charges: 1, cooldown: 0.5,
    bodyHeight: null,          // 회피 중 피격 판정의 높이(px). null이면 선 키 그대로
    clip: 'dash',
    // 위빙: 회피에 성공하면 window초 동안 바로 다음 회피로 이어진다. null이면 위빙하지 않는 캐릭터
    weave: { window: 0.15, clips: ['weaveUnder', 'weaveBack'], spin: true,
      ghost: { color: '#a9dcff', life: 0.2, every: 0.04 }, // 잔상
      slow: { scale: 0.35, seconds: 0.12 } }                // 성공한 순간의 슬로우모션. null이면 없음
  },
  // 패링. window 성공 시간, recovery 실패 후딜, brace 버티는 힘, stun 상대가 휘청이는 시간의 배율
  parry: { window: 0.14, recovery: 0.42, buffer: 0.05, brace: 14000, stun: 1 },
  // 공격 밟고 넘어가기. null이면 밟지 못하는 캐릭터
  vault: {
    press: 0.1,      // 무기를 누르는 시간(초)
    sink: 90,        // 눌려 내려가는 속도(px/s)
    clearance: -8,   // 발이 상대 머리보다 얼마나 위로 가는지(px). 낮을수록 바짝 짚고 넘는다
    behind: 85,      // 상대 뒤로 얼마나 넘어가는지(px)
    release: 0.75,   // behind의 이만큼 지나면 다시 조작할 수 있다
    shove: 330       // 짚으면서 상대를 미는 속도
  },
  // 고유 능력. 게임 쪽 시스템이 player.has('이름')으로 확인한다
  // regression은 survival.system이 'regression'이면 저절로 켜진다
  traits: { learning: false, foresight: false },
  // 생존 방식 (engine/survival.js): regression, health, bodyParts, oneHit 중 하나
  survival: { system: 'oneHit' },
  // 스킬 { 상태이름: { name, keys, charges, cooldown, where, needs 필요한 고유 능력, clips 쓰는 동작 } }. 동작은 states에 같은 이름의 상태로 적는다
  skills: {},
  // 이 캐릭터만의 상태. 공통 상태와 이름이 같으면 바꿔 쓴다 (형식은 engine/state-machine.js)
  states: {}
};

// 회피 속도의 변화. 진행도 p(0~1) → 평균 속도에 곱하는 값. 합쳐서 평균 1이면 거리가 그대로 맞는다
const EVADE_CURVES = {
  burst: () => 1,                         // 처음부터 끝까지 같은 속도로 튀어 나간다
  shove: p => 1.6 - 1.2 * p              // 세게 밀고 나가며 무겁게 느려진다
};

const Characters = {
  all: {},
  // 엔진이 부르는 동작 이름. 캐릭터의 look.clips에 모두 있어야 한다
  clips: ['idle', 'run', 'sprint', 'skid', 'jump', 'fall', 'land', 'landHeavy', 'parry', 'parryMiss', 'recoil', 'hurt', 'press', 'vault', 'die'],

  define(data) {
    const c = this.merge(CHARACTER_DEFAULTS, data);
    c.traits = { ...SURVIVAL_SYSTEMS[c.survival.system]?.grants, ...c.traits };
    this.check(c);
    c.abilities = {
      dodge: { charges: c.evade.charges, cooldown: c.evade.cooldown, where: 'ground', refillOn: ['ground'] }, // 공중 회피 금지
      airJump: { charges: 1, start: 0, where: 'air', refillOn: ['step'], emptyOn: ['ground'] }, // 공격을 밟으면 한 번 더 점프
      ...c.skills
    };
    return this.all[c.id] = c;
  },
  get(id) { return Object.hasOwn(this.all, id) ? this.all[id] : null; },

  // 묶음({ })은 안쪽까지 합치고, 숫자·목록·함수·null은 새 값으로 바꾼다
  merge(base, extra) {
    const plain = v => v && Object.prototype.toString.call(v) === '[object Object]';
    const out = { ...base };
    for (const [k, v] of Object.entries(extra)) out[k] = plain(v) && plain(base[k]) ? this.merge(base[k], v) : v;
    return out;
  },
  // 빠뜨린 데이터를 게임 도중이 아니라 시작할 때 알려준다
  check(c) {
    const need = (ok, what) => { if (!ok) throw new Error(`캐릭터 '${c.id}': ${what}`); };
    need(c.id && c.name, 'id와 name이 필요합니다');
    need(!this.all[c.id], '같은 id가 이미 있습니다');
    need(c.look?.clips && c.look.draw, 'look.clips와 look.draw가 필요합니다');
    need(c.weapons?.length, 'weapons가 하나 이상 필요합니다');
    need(EVADE_CURVES[c.evade.curve], `없는 회피 방식 '${c.evade.curve}'`);
    const system = SURVIVAL_SYSTEMS[c.survival.system];
    need(system, `없는 생존 방식 '${c.survival.system}'`);
    const problem = system.type.problem(c.survival);
    need(!problem, problem);
    const used = [...this.clips, c.evade.clip, ...(c.evade.weave?.clips ?? [])];
    for (const e of Object.values(c.survival.effects ?? {})) used.push(...Object.values(e.clips ?? {}));
    Object.values(c.skills).forEach(s => used.push(...(s.clips ?? [])));
    const injured = Object.values(c.survival.effects ?? {}).filter(e => e.moveset).map(e => ({ weapon: c.weapons[0].weapon, moveset: e.moveset }));
    for (const { weapon, moveset } of [...c.weapons, ...injured]) {
      need(weapon && moveset?.rest && moveset.combo?.length, 'weapons에는 weapon과 moveset이 필요합니다');
      moveset.combo.forEach(a => used.push(a.clips.ready, a.clips.strike));
    }
    used.forEach(name => need(c.look.clips[name], `동작 '${name}'이 없습니다`));
    for (const [id, skill] of Object.entries(c.skills)) {
      need(c.states[id], `스킬 '${id}'의 상태가 states에 없습니다`);
      need(!skill.needs || c.traits[skill.needs], `스킬 '${id}'에는 고유 능력 '${skill.needs}'이 필요합니다`);
    }
  }
};
