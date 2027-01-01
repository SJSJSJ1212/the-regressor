// 몸의 상태. 플레이어와 적이 똑같이 쓴다. 체력 숫자 하나 대신 여섯 부위의 내구도, 뼈, 출혈과 남은 피를 관리한다.
// 쓰러지는 경우: vital 부위(머리, 몸통)의 내구도가 0이 되거나, 피(health)를 모두 잃었을 때

// 부위. zone 몸에서 차지하는 높이(0 머리~1 발), weight 같은 높이에서 맞기 쉬운 정도, kind 내구도 데이터의 이름, spill 망가진 뒤 몸통으로 새는 피해
const BODY_PARTS = {
  head: { name: '머리', kind: 'head', zone: [0, 0.2], weight: 1, vital: true },
  torso: { name: '몸통', kind: 'torso', zone: [0.2, 0.6], weight: 3, vital: true },
  leftArm: { name: '왼팔', kind: 'arm', zone: [0.2, 0.6], weight: 1.5, spill: 0.6 },
  rightArm: { name: '오른팔', kind: 'arm', zone: [0.2, 0.6], weight: 1, spill: 0.6 },
  leftLeg: { name: '왼다리', kind: 'leg', zone: [0.6, 1], weight: 1, spill: 0.6 },
  rightLeg: { name: '오른다리', kind: 'leg', zone: [0.6, 1], weight: 1, spill: 0.6 }
};

// 신체 특성의 기본값. 저항과 강도는 1이 보통 사람이고 클수록 잘 버틴다
const PHYSIQUE_DEFAULTS = {
  health: 100,                                       // 피의 양. 출혈로 모두 잃으면 전투 불능
  durability: { head: 20, torso: 32, arm: 24, leg: 26 }, // 부위 내구도. leftArm처럼 한쪽만 따로 적어도 된다
  severResistance: 1,                                // 팔다리가 잘리지 않고 버티는 정도. 작을수록 강한 베기 한 번에 잘린다
  boneStrength: 1, cutResistance: 1, bleedingResistance: 1, impactResistance: 1,
  weight: 60,                                        // 몸무게. 무거울수록 늦게 움직이고 덜 밀린다
  agility: 1,                                        // 이동 속도의 배율
  clots: false,                                      // true면 아무리 크게 다쳐도 피가 저절로 멎는다 (적. 도망만 다녀도 이기는 일이 없게)
  recoverySpeed: 1,                                  // 경직에서 벗어나고, 자세를 되찾고, 피가 멎는 속도
  armor: {}                                          // 부위별 방어구 { torso: { name, cut, pierce, impact 저항 배율 } }
};

// 기능 저하. 다친 부위 → 능력. 적지 않은 능력은 그대로다.
//   배율: move 이동, jump 점프, dash 대시, attackSpeed 공격 속도, power 공격의 힘, parry 패링 시간, grip 쥐는 힘, posture 자세 회복
//   그 밖에: blocks 못 하는 행동 목록, clips { 원래 동작: 바꿀 동작 }, moveset 바꿀 콤보
// impaired 크게 다침(골절 포함), disabled 못 쓰게 됨, severed 잘림(생략하면 disabled와 같다). 캐릭터의 injuries로 덮어쓸 수 있다
const INJURIES = {
  head: { impaired: { parry: 0.85, posture: 0.7 } },
  torso: { impaired: { posture: 0.6, attackSpeed: 0.92 } },
  leftArm: { impaired: { attackSpeed: 0.88, parry: 0.75 }, disabled: { attackSpeed: 0.75, parry: 0.55, grip: 0.7 }, severed: { attackSpeed: 0.7, parry: 0.45, grip: 0.5, power: 0.8 } },
  rightArm: { impaired: { attackSpeed: 0.85, power: 0.85, grip: 0.7 }, disabled: { attackSpeed: 0.7, power: 0.65, grip: 0.45 }, severed: { attackSpeed: 0.65, power: 0.6, grip: 0.4, parry: 0.5 } },
  leftLeg: { impaired: { move: 0.8, jump: 0.9, dash: 0.85 }, disabled: { move: 0.62, jump: 0.75, dash: 0.6 }, severed: { move: 0.4, jump: 0.6, dash: 0.45 } },
  rightLeg: { impaired: { move: 0.8, jump: 0.9, dash: 0.85 }, disabled: { move: 0.62, jump: 0.75, dash: 0.6 }, severed: { move: 0.4, jump: 0.6, dash: 0.45 } }
};
// 피를 잃은 정도. 남은 비율이 under 아래면 적용된다 (가장 심한 것 하나)
const BLOOD_LOSS = [
  { under: 0.3, name: '과다 출혈', effects: { move: 0.75, attackSpeed: 0.75, power: 0.75, parry: 0.75, posture: 0.4 } },
  { under: 0.6, name: '출혈로 힘이 빠짐', effects: { move: 0.9, attackSpeed: 0.9, power: 0.9, posture: 0.7 } }
];
// 출혈의 단계. 부위마다 다친 정도로 정해진다: 제 기능을 하면 경상, 크게 다쳤거나 부러졌으면 중상, 잘렸으면 절단
//   stop   다른 곳도 크게 다치지 않았다면 마지막으로 베인 뒤 이 시간(초)이 지나 저절로 멎는다
//   least  흐르는 피가 이만큼(초당, 출혈 저항으로 나눔)까지는 줄지만 저절로 멎지 않는다. 시간의 틈이나 회귀로만 낫는다
const BLEEDING = {
  light: { name: '경상 출혈', stop: 10 },
  severe: { name: '중상 출혈', least: 0.6 },
  severed: { name: '절단 출혈', least: 1.4 }
};
// 잠깐 걸리는 상태 이상. 독, 화상 등은 여기에 추가하고 anatomy.afflict('이름')으로 건다
//   seconds 지속 시간, drain 초당 잃는 피, blur 시야가 흐려지는 정도 0~1, effects는 INJURIES와 같다
const STATUSES = {
  dizzy: { name: '어지러움', seconds: 1.6, blur: 1, effects: { move: 0.65, parry: 0.7, attackSpeed: 0.85 } }
};

class Anatomy {
  static impairedAt = 0.4; // 내구도가 이 비율 아래면 기능이 떨어진다
  // physique: PHYSIQUE_DEFAULTS를 채운 신체 특성, injuries: 캐릭터만의 기능 저하
  constructor(physique, injuries = {}) {
    this.physique = physique; this.injuries = injuries;
    this.blood = physique.health;
    this.hits = 0;       // 맞은 횟수. 같은 높이의 부위 중 어디에 맞을지 정한다 (무작위가 아니라 회귀해도 똑같다)
    this.cause = null;   // 마지막으로 다치게 한 타격. 출혈로 쓰러졌을 때 원인을 안다
    this.statuses = {};  // 상태 이상 { 이름: 남은 시간 }
    this.parts = {};
    for (const [id, part] of Object.entries(BODY_PARTS)) {
      const max = physique.durability[id] ?? physique.durability[part.kind];
      this.parts[id] = { max, left: max, bone: 1, bleeding: 0, sinceCut: 0, severed: false }; // sinceCut 마지막으로 베인 뒤 지난 시간
    }
  }
  clone() {
    const c = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
    c.statuses = { ...this.statuses };
    c.parts = Object.fromEntries(Object.entries(this.parts).map(([id, p]) => [id, { ...p }]));
    return c;
  }

  level(id) { // fine 멀쩡함, impaired 기능 저하, disabled 사용 불가
    const { left, max, bone } = this.parts[id];
    return left <= 0 ? 'disabled' : left / max <= Anatomy.impairedAt || bone <= 0 ? 'impaired' : 'fine';
  }
  get bleeding() { return Object.values(this.parts).reduce((sum, p) => sum + p.bleeding, 0); }
  bleedingStage(id) { const p = this.parts[id]; return p.bleeding <= 0 ? null : p.severed ? 'severed' : this.level(id) === 'fine' ? 'light' : 'severe'; }
  get worstBleeding() { // 가장 위험한 출혈 (BLEEDING의 이름). 피가 나지 않으면 null
    const found = Object.keys(this.parts).map(id => this.bleedingStage(id));
    return ['severed', 'severe', 'light'].find(stage => found.includes(stage)) ?? null;
  }
  get bloodRatio() { return this.blood / this.physique.health; }
  get bloodLoss() { return BLOOD_LOSS.find(b => this.bloodRatio < b.under) ?? null; }
  get fatal() { return this.blood <= 0 || Object.keys(BODY_PARTS).some(id => BODY_PARTS[id].vital && this.parts[id].left <= 0); }
  get vitality() { // 쓰러지기까지 남은 정도 0~1. 급소와 피 중 가장 위태로운 쪽
    return Math.min(this.bloodRatio, ...Object.keys(BODY_PARTS).filter(id => BODY_PARTS[id].vital).map(id => this.parts[id].left / this.parts[id].max));
  }
  get damaged() { return Object.keys(this.parts).some(id => this.level(id) !== 'fine'); } // 제 기능을 못 하는 부위가 있는지
  get missing() { return Object.fromEntries(Object.entries(this.parts).filter(([, p]) => p.severed).map(([id]) => [id, true])); } // 잘린 부위
  get unhurt() { return this.blood === this.physique.health && Object.values(this.parts).every(p => p.left === p.max && p.bone === 1); }
  get blur() { return Math.max(0, ...Object.entries(this.statuses).map(([id, left]) => (STATUSES[id].blur ?? 0) * Math.min(1, left * 2))); }

  // 지금 몸 상태가 주는 영향 목록
  get effects() {
    const found = Object.keys(this.parts).map(id => {
      const level = this.level(id), find = name => this.injuries[id]?.[name] ?? INJURIES[id][name];
      return level === 'fine' ? null : (this.parts[id].severed && find('severed')) || find(level);
    });
    return [...found, this.bloodLoss?.effects, ...Object.keys(this.statuses).map(id => STATUSES[id].effects)].filter(Boolean);
  }
  scale(ability) { return this.effects.reduce((product, e) => product * (e[ability] ?? 1), 1); }
  blocks(action) { return this.effects.some(e => e.blocks?.includes(action)); }
  clip(name) { return this.effects.reduce((now, e) => e.clips?.[name] ?? now, name); }
  get moveset() { return this.effects.reduce((now, e) => e.moveset ?? now, null); }
  // 화면에 보여줄 부상 목록
  get conditions() {
    const list = Object.keys(this.statuses).map(id => STATUSES[id].name);
    if (this.bloodLoss) list.push(this.bloodLoss.name);
    for (const [id, p] of Object.entries(this.parts)) {
      const what = p.severed ? '절단상' : p.left <= 0 ? '사용 불가' : p.bone <= 0 ? '골절' : this.level(id) === 'impaired' ? '중상' : null;
      if (what) list.push(`${BODY_PARTS[id].name} ${what}`);
    }
    return list;
  }

  // 맞은 높이에 있는 부위 중 하나. weight만큼 고르게 돌아가며 맞는다
  partAt(height) {
    const h = clamp(height, 0, 1);
    const here = Object.keys(BODY_PARTS).filter(id => h >= BODY_PARTS[id].zone[0] && h <= BODY_PARTS[id].zone[1]);
    let turn = this.hits * 0.618034 % 1 * here.reduce((sum, id) => sum + BODY_PARTS[id].weight, 0);
    return here.find(id => (turn -= BODY_PARTS[id].weight) < 0) ?? here.at(-1);
  }
  // 반드시 자르는 공격이 노리는 부위: 그 종류 중 아직 남은 것 하나. 모두 잘렸으면 null
  limbFor(kind) {
    const left = Object.keys(BODY_PARTS).filter(id => BODY_PARTS[id].kind === kind && !this.parts[id].severed);
    return left[this.hits % left.length] ?? null;
  }
  // 타격을 받는다. guard: 방어 상태(GUARDS). 결과 = 상처 + { part, fatal, fractured, text }
  receive(blow, guard = GUARDS.open) {
    const severs = attackValue(blow.attack, 'severs'), limb = severs && this.limbFor(severs);
    const id = blow.part ?? limb ?? this.partAt(blow.height ?? 0.4), part = this.parts[id], { name, spill } = BODY_PARTS[id];
    const wound = Damage.wound(blow, this.physique, { armor: this.physique.armor[id], guard });
    this.hits++;
    if (wound.total <= 0) return { ...wound, part: id, fatal: false, fractured: false, text: '' };
    this.cause = blow;
    const over = wound.total - part.left, fractured = part.bone > 0 && part.bone <= wound.stress;
    // 절단: 팔다리에 내구도의 sever만큼 깊은 베기를 한 번에 맞았다
    const severed = !part.severed && !!spill && (id === limb || wound.cut >= part.max * DAMAGE.sever * this.physique.severResistance);
    part.left = severed ? 0 : Math.max(0, -over);
    part.bone = Math.max(0, part.bone - wound.stress);
    if (severed) part.severed = true;
    part.bleeding += wound.bleed * (part.severed ? DAMAGE.severBleed : 1);
    if (wound.bleed > 0) part.sinceCut = 0;
    if (over > 0 && spill) this.parts.torso.left = Math.max(0, this.parts.torso.left - over * spill); // 못 쓰는 팔다리로는 막지 못한다
    if (id === 'head' && wound.blunt >= DAMAGE.dizzy) this.afflict('dizzy');
    return { ...wound, part: id, fatal: this.fatal, fractured, severed, text: `${name} ${this.describe(wound, part, fractured)}` };
  }
  // 높은 곳에서 떨어졌다. force: 0 겨우 아픈 높이 ~ 1 뼈가 부러지는 높이 ~ 1.5 두 다리 모두. 떨어진 것만으로 죽지는 않는다
  //   first: 먼저 디딘 다리
  tumble(force, first = 'rightLeg') {
    const other = first === 'rightLeg' ? 'leftLeg' : 'rightLeg', broken = [first, ...(force >= 1.5 ? [other] : [])].filter(id => force >= 1 && this.parts[id].bone > 0 && !this.parts[id].severed);
    for (const [id, share] of [[first, 1], [other, 0.6]]) { const p = this.parts[id]; p.left = Math.max(0, p.left - p.max * (0.1 + 0.4 * Math.min(force, 1.5)) * share); }
    for (const id of broken) this.parts[id].bone = 0;
    return { fractured: broken.length > 0, text: broken.length > 1 ? '두 다리 골절' : `${BODY_PARTS[broken[0] ?? first].name} ${broken.length ? '골절' : '타박상'}` };
  }
  describe(wound, part, fractured) {
    if (part.severed) return '절단상';
    if (fractured) return '골절';
    if (wound.blunt >= wound.cut && wound.blunt >= wound.pierce) return '타박상';
    if (wound.pierce > wound.cut) return '관통상';
    return wound.total >= part.max * DAMAGE.severe ? '깊은 상처' : '베인 상처';
  }
  afflict(id, seconds = STATUSES[id].seconds) { this.statuses[id] = Math.max(this.statuses[id] ?? 0, seconds); }

  // 피가 흐른다. 가벼운 상처는 곧 멎고, 중상과 절단은 줄어들 뿐 멎지 않는다 (BLEEDING). 이번에 피를 모두 잃었으면 true
  update(dt) {
    const before = this.blood, { bleedingResistance, recoverySpeed, clots } = this.physique, hurt = this.damaged;
    let drain = this.bleeding;
    for (const id of Object.keys(this.statuses)) {
      drain += STATUSES[id].drain ?? 0;
      if ((this.statuses[id] -= dt) <= 0) delete this.statuses[id];
    }
    this.blood = Math.max(0, this.blood - drain * dt);
    for (const [id, p] of Object.entries(this.parts)) {
      if (p.bleeding <= 0) continue;
      const { stop, least } = BLEEDING[this.bleedingStage(id)], eased = p.bleeding * Math.exp(-0.05 * bleedingResistance * recoverySpeed * dt);
      p.sinceCut += dt * recoverySpeed;
      p.bleeding = clots || stop ? eased : Math.max(eased, Math.min(p.bleeding, least / bleedingResistance));
      if (p.bleeding < 0.12 || (stop && !hurt && p.sinceCut >= stop)) p.bleeding = 0;
    }
    return before > 0 && this.blood <= 0;
  }
  // 신체 특성에 빠진 값을 채운다
  static physique(data = {}) {
    return { ...PHYSIQUE_DEFAULTS, ...data, durability: { ...PHYSIQUE_DEFAULTS.durability, ...data.durability } };
  }
  static problem(physique, injuries) { // 데이터가 잘못됐으면 이유
    for (const key of ['health', 'boneStrength', 'cutResistance', 'bleedingResistance', 'impactResistance', 'severResistance', 'weight', 'agility', 'recoverySpeed'])
      if (!(physique[key] > 0)) return `신체 특성 physique.${key}는 0보다 커야 합니다`;
    for (const [id, { kind }] of Object.entries(BODY_PARTS))
      if (!((physique.durability[id] ?? physique.durability[kind]) > 0)) return `부위 내구도 physique.durability.${kind}가 필요합니다`;
    const unknown = [...Object.keys(physique.armor), ...Object.keys(injuries)].find(id => !BODY_PARTS[id]);
    return unknown ? `없는 부위 '${unknown}'` : null;
  }
}
