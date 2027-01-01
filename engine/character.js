// 캐릭터 정의(Character Data). PlayerEngine은 여기 적힌 값만 보고 움직인다.
// 새 캐릭터 = Characters.define({ ... }) 하나. 적지 않은 값은 아래 기본값을 쓴다.
const CHARACTER_DEFAULTS = {
  secret: false,   // true면 비밀 코드로 얻기 전에는 캐릭터 선택에 나오지 않는다 (game/secret-codes.js)
  timeSlip: null,  // { scale } 시간 감속 스킬이 세상을 느리게 하는 배율 (game/skills/time-slip.js). 없으면 null
  summary: '', features: [], // 캐릭터 선택 화면에 보여줄 한 줄 설명과 특징
  // 체형. w, h는 충돌 상자(px). strength는 근력(편하게 휘두르는 무기 질량), grip은 무기를 쥐는 힘
  body: { w: 30, h: 90, strength: 3, grip: 3000 },
  // 신체 특성: 부위 내구도, 골격, 저항, 몸무게, 민첩, 회복, 방어구 (engine/anatomy.js의 PHYSIQUE_DEFAULTS)
  physique: PHYSIQUE_DEFAULTS,
  injuries: {}, // 이 캐릭터만의 기능 저하 { 부위: { impaired, disabled } } (engine/anatomy.js의 INJURIES)
  // 이동. 가속도 = 힘 / 질량 (engine/body.js)
  move: { speed: 330, attack: 0.27, // attack: 땅에서 공격하는 동안의 이동 속도 비율
    force: { drive: 80000, brake: 68000, turn: 105000, air: 38000, glide: 12000 } },
  // 점프. 최고점 근처(apexSpeed 이하)는 apex배, 낙하는 fall배, 키를 일찍 떼면 release배의 중력
  jump: { speed: 960, coyote: 0.09, buffer: 0.11, corner: 8, // corner: 솟다가 천장 모서리에 걸렸을 때 옆으로 밀어 줄 수 있는 거리(px)
    gravity: { apexSpeed: 70, rise: 1.25, apex: 1.1, fall: 1.9, release: 2.8 } },
  landing: { soft: 700, hard: 1700, lag: 0.03, heavyLag: 0.3, // 착지 속도(px/s)와 웅크리는 시간(초)
    safe: 420, bone: 800 }, // 낙하 피해: safe보다 높은 데서(px) 떨어지면 다리가 상하고, bone × 골격(boneStrength)부터는 뼈가 부러진다. 한 층은 240px
  // 무기와 콤보는 weapons: [{ weapon, moveset }] 로 정한다. 첫 번째가 기본 무기다
  // damage 모든 공격의 피해 배율, tempo 공격의 준비와 빈틈이 짧아지는 배율 (휘두르는 시간과 판정은 그대로)
  combat: { damage: 1.15, tempo: 1.12, buffer: 0.2, chainAt: 0.35, comboTime: 0.3, recoilTime: 0.4,
    armorGrip: 1,    // 슈퍼아머로 버티는 동안 쥐는 힘의 배율. 클수록 무기 충돌에서 밀리지 않는다
    armorForce: 0.6 }, // 슈퍼아머로 맞고 버틴 공격에 남는 힘의 비율
  // 자세 게이지 (engine/impact.js의 Posture). 0이 되면 breakTime 동안 무방비
  posture: { max: 100, delay: 1.2, recover: 25, breakTime: 1.2 },
  // 회피 버튼 하나로 대시와 위빙을 쓴다. 공격이 곧 닿을 때(위빙의 window 안)면 위빙, 아니면 대시가 나간다
  // 대시: 이동 기술. 무적은 없다. 다 쓰면 recharge초를 쉬어야 다시 차서 끝없이 이어 갈 수 없다
  dash: { distance: 130, time: 0.17, curve: 'burst', // 거리(px), 걸리는 시간(초), 속도 변화(DASH_CURVES)
    charges: 2, cooldown: 0.35, recharge: 0.9,
    invincible: 0 }, // 대시하는 동안의 무적(초). 0이면 없다. 대시는 원래 무적이 아니다
  // 위빙: 회피 기술. 거의 제자리에서 몸을 비튼다. null이면 위빙하지 않는 캐릭터
  // 비트는 동안(window) 공격이 닿으면 성공이고, 성공하면 hold초 동안 바로 다음 위빙으로 이어진다 (횟수 제한 없음)
  weave: { window: 0.17, time: 0.3, linkTime: 0.26, distance: 14, hold: 0.15, // 판정 시간, 동작 전체 시간(새 위빙, 이어진 위빙), 움직이는 거리(px), 위빙 상태 시간
    invincible: 0.15,          // 성공한 순간부터의 무적 시간(초). 성공하지 못하면 무적은 없다
    rest: 0.3,                 // 이 안에 회피를 또 눌렀다면 위빙이 되지 않는다. 연타로 저절로 피하는 것을 막는다
    cooldown: 0.55, // cooldown은 이어지지 않은 새 위빙에만 적용된다
    clips: { front: ['weaveFront'], back: ['weaveBack'], still: ['weaveSide', 'weaveBack', 'weaveFront'] }, // 방향키에 따라. 여러 개면 번갈아
    flow: 0,                   // 지난 위빙에서 이 시간(초) 안에 다시 하면, 새 위빙도 clips의 다음 동작으로 이어진다
    step: null,                // distance를 움직이는 데 걸리는 시간(초). null이면 window 동안
    ghost: { color: '#a9dcff', life: 0.2, every: 0.04 } }, // 잔상
  dodgeBuffer: 0.08, // 회피를 미리 눌러 둘 수 있는 시간(초)
  // 방어. 누르고 있는 동안 앞에서 온 공격을 무기로 받아 낸다. 칼날은 몸에 닿지 않아(cut, pierce 0) 새로 피가 나거나 잘리지 않는다
  // 대신 충격은 전해진다: blunt 때리는 힘이 전해지는 비율, shock 막아 낸 날의 힘이 충격으로 바뀌는 비율, posture 자세 피해의 배율
  // stances 자세의 수. 새로 막거나 막아 낼 때마다 다음 자세로 바꾼다 (그림만 바뀌고 판정은 같다)
  guard: { stances: 1, cut: 0, pierce: 0, blunt: 0.22, shock: 0.25, posture: 1.2, moveScale: 0.35 },
  // 패링. 성공하면 내구도, 출혈, 자세 어느 것도 잃지 않는다. 방어 버튼을 누른 순간부터 window초. rest 방어를 푼 뒤 다시 패링할 수 있을 때까지, reward 성공하면 되찾는 자세
  // window 성공 시간, recovery 실패 후딜, brace 버티는 힘, stun 상대가 휘청이는 시간의 배율, posture 상대의 자세 피해,
  // hitStop 성공한 순간 멈추는 시간
  parry: { window: 0.14, recovery: 0.42, buffer: 0.05, brace: 14000, stun: 1, posture: 40, hitStop: 0.08, rest: 0.25, reward: 25 },
  // 자동 파쿠르: 공중에서 벽 쪽으로 가면 낮은 벽을 잡고 올라간다. null이면 하지 않는다
  // reach 머리 위로 손이 닿는 높이(px), low 이보다 낮은 턱(몸 높이의 비율)은 그냥 넘는다, rise 이보다 빠르게 솟구치는 중에는 잡지 않는다,
  // hang 매달리는 시간, pull 올라가는 시간
  climb: { reach: 26, low: 0.8, rise: 820, hang: 0.1, pull: 0.3 },
  pickRange: 40, // 떨어진 무기를 저절로 줍는 거리(px)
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
  //   regression 쓰러지면 세이브 포인트로 회귀, learning 겪은 공격을 기억해 미래를 본다
  specialAbility: { regression: false, learning: false },
  // 스킬 { 이름: { name, button 'skill'(고유 스킬) 또는 'regress', charges, cooldown, where, needs 필요한 고유 능력, clips 쓰는 동작 } }. 동작은 states에 같은 이름의 상태로 적거나, 움직임이 없으면 run(p)만 적는다
  skills: {},
  // 그림은 look: { clips 동작, draw 그리기 함수, scale 크기, reach(pose, hand, amount, scale) 손을 무기 위치에 맞추는 함수(없으면 동작 그대로) }
  // 이 캐릭터만의 상태. 공통 상태와 이름이 같으면 바꿔 쓴다 (형식은 engine/state-machine.js)
  states: {}
};

// 대시 속도의 변화. 진행도 p(0~1) → 평균 속도에 곱하는 값. 합쳐서 평균 1이면 거리가 그대로 맞는다
const DASH_CURVES = {
  burst: () => 1,                         // 처음부터 끝까지 같은 속도로 튀어 나간다
  shove: p => 1.6 - 1.2 * p              // 세게 밀고 나가며 무겁게 느려진다
};

const SKILL_BUTTONS = ['skill', 'regress']; // 스킬에 쓸 수 있는 버튼

const Characters = {
  all: {},
  // 엔진이 부르는 동작 이름. 캐릭터의 look.clips에 모두 있어야 한다
  clips: ['idle', 'run', 'walk', 'guardWalk', 'skid', 'jump', 'fall', 'land', 'landHeavy', 'parry', 'parryMiss', 'guard', 'hang', 'climb', 'dash', 'recoil', 'hurt', 'press', 'vault', 'die'],

  define(data) {
    const c = this.merge(CHARACTER_DEFAULTS, data);
    this.check(c);
    const { weight, agility, recoverySpeed } = c.physique; // 신체 특성을 움직임에 반영한다 (기본값을 고치지 않도록 새로 만든다)
    c.body = { ...c.body, mass: weight };
    c.move = { ...c.move, speed: c.move.speed * agility };
    c.posture = { ...c.posture, recover: c.posture.recover * recoverySpeed };
    c.abilities = {
      dash: { charges: c.dash.charges, cooldown: c.dash.cooldown, recharge: c.dash.recharge, where: 'ground', refillOn: ['ground'] }, // 공중 대시 금지
      weave: { charges: 1, cooldown: c.weave?.cooldown, where: 'ground', refillOn: ['ground'] },
      airJump: { charges: 1, start: 0, where: 'air', refillOn: ['step'], emptyOn: ['ground'] }, // 공격을 밟으면 한 번 더 점프
      ...c.skills
    };
    return this.all[c.id] = c;
  },
  list() { return Object.values(this.all); }, // 캐릭터 선택 화면이 쓰는 목록 (등록한 순서)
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
    need(DASH_CURVES[c.dash.curve], `없는 대시 방식 '${c.dash.curve}'`);
    need(c.posture.max > 0, '자세 게이지(posture.max)가 필요합니다');
    const problem = Anatomy.problem(c.physique, c.injuries);
    need(!problem, problem);
    const used = [...this.clips, ...Object.values(c.weave?.clips ?? {}).flat()];
    const effects = Object.values(c.injuries).flatMap(levels => Object.values(levels));
    for (const e of effects) used.push(...Object.values(e.clips ?? {}));
    Object.values(c.skills).forEach(s => used.push(...(s.clips ?? [])));
    const injured = effects.filter(e => e.moveset).map(e => ({ weapon: c.weapons[0].weapon, moveset: e.moveset }));
    for (const { weapon, moveset } of [...c.weapons, ...injured]) {
      need(weapon && moveset?.rest && moveset.combo?.length, 'weapons에는 weapon과 moveset이 필요합니다');
      for (const a of moveset.combo) {
        used.push(a.clips.ready, a.clips.strike);
        need(HIT_STUN[attackValue(a, 'stun')], `공격 '${a.id}'의 경직 강도가 잘못됐습니다`);
      }
    }
    used.forEach(name => need(c.look.clips[name], `동작 '${name}'이 없습니다`));
    for (const [id, skill] of Object.entries(c.skills)) {
      need(c.states[id] || skill.run, `스킬 '${id}'의 상태가 states에 없습니다`);
      need(SKILL_BUTTONS.includes(skill.button), `스킬 '${id}'의 button은 ${SKILL_BUTTONS.join(', ')} 중 하나여야 합니다`);
      need(!skill.needs || c.specialAbility[skill.needs], `스킬 '${id}'에는 고유 능력 '${skill.needs}'이 필요합니다`);
    }
  }
};
