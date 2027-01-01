// 엘리베이터. 버튼 없이 움직인다: 안에 가만히 서 있으면 다른 층으로 가고, 문 앞에 서면 그 층으로 온다.
// 맵의 글자 E가 서는 자리(폭 3칸의 가운데)다. 같은 세로줄의 E끼리 한 대로 이어지고, 옆 벽이 뚫린 쪽에 문이 생긴다.
const LIFT = {
  ride: 0.6,      // 안에 이만큼(초) 있으면 출발한다. 그냥 지나가는 사람은 태우지 않는다
  call: 0.25,     // 문 앞에 이만큼 있으면 부른 것으로 본다
  reach: 130,     // 문 앞으로 치는 거리(px)
  speed: 420,     // 가장 빠를 때의 속도(px/s)
  door: 144,      // 문의 높이(px)
  room: 168       // 칸 안의 높이(px). 통로는 가장 위층에서도 이보다 12px 넘게 높아야 한다
};

class Elevator {
  // level: 타일맵, marks: 서는 자리의 칸들 [{ col, row }]
  constructor(level, marks) {
    const s = level.size, { col } = marks[0];
    this.x = (col - 1) * s; this.w = 3 * s;
    this.stops = marks.map(m => (m.row + 1) * s).sort((a, b) => a - b); // 위층부터
    this.doors = marks.flatMap(({ row }) => [-1, 1].filter(side => !level.isSolid(col + side * 2, row)).map(side => ({ y: (row + 1) * s, side, x: side < 0 ? this.x - 12 : this.x + this.w })));
    this.reset();
  }
  reset() {
    this.y = this.stops.at(-1);  // 바닥의 높이. 처음에는 아래층에 있다
    this.to = this.from = this.y;
    this.wait = 0;
    this.spent = false;          // 한 번 타고 온 뒤. 내렸다가 다시 타야 또 움직인다
  }
  clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); }
  static of(level) {
    const columns = new Map();
    for (const m of level.findAll('E')) columns.set(m.col, [...(columns.get(m.col) ?? []), m]);
    return [...columns.values()].map(marks => new Elevator(level, marks));
  }
  get moving() { return this.y !== this.to; }
  isOpen(door) { return !this.moving && door.y === this.y; }
  holds(body) { const feet = body.y + body.h; return body.x >= this.x && body.x + body.w <= this.x + this.w && feet > this.y - 170 && feet < this.y + 20; }
  calledTo(body) { // 몸이 어느 층의 문 앞에 서 있는지
    const { x, y } = body.origin;
    return this.doors.find(d => d.y !== this.y && Math.abs(y - d.y) < 60 && (x - d.x - 6) * d.side > 0 && Math.abs(x - d.x) < LIFT.reach)?.y ?? null;
  }
  // rider를 태우고 움직인다. 이번에 일어난 일('liftStart', 'liftStop')을 돌려준다
  update(dt, rider) {
    const inside = this.holds(rider);
    if (this.moving) {
      const gone = Math.abs(this.y - this.from), left = Math.abs(this.to - this.y);
      const step = Math.min(left, Math.min(LIFT.speed, 50 + 5 * Math.min(gone, left)) * dt); // 천천히 출발하고 천천히 선다
      const y = left - step < 0.2 ? this.to : Math.round((this.y + Math.sign(this.to - this.y) * step) * 16) / 16;
      if (inside) this.carry(rider, y);
      if (rider.arms?.loose && this.holds(rider.arms.loose)) this.carry(rider.arms.loose, y); // 떨어뜨린 무기도 함께
      this.y = y;
      if (this.moving) return null;
      this.spent = inside; this.wait = 0;
      return 'liftStop';
    }
    if (!inside) this.spent = false;
    const goal = rider.dead ? null : inside ? (this.spent ? null : this.stops[(this.stops.indexOf(this.y) + 1) % this.stops.length]) : this.calledTo(rider);
    this.wait = goal === null ? 0 : this.wait + dt;
    if (goal === null || goal === this.y || this.wait < (inside ? LIFT.ride : LIFT.call)) return null;
    this.from = this.y; this.to = goal; this.wait = 0;
    return 'liftStart';
  }
  carry(body, y) { // 바닥에 선 몸은 바닥에 딱 붙고, 뛰어오른 몸도 칸과 함께 움직인다 (칸 안에서는 멈춘 곳에서 뛰는 것과 같다)
    const moved = (body.grounded ? y - body.h : body.y + y - this.y) - body.y;
    body.y += moved;
    if (body.prevY !== undefined) { body.prevY += moved; body.peak += moved; }
  }
  // 바닥과 천장과 닫힌 문 (CollisionWorld의 공급원 형식)
  colliders() {
    return [{ x: this.x, y: this.y, w: this.w, h: 24, surface: 'solid' }, { x: this.x, y: this.y - LIFT.room - 12, w: this.w, h: 12, surface: 'solid' },
      ...this.doors.filter(d => !this.isOpen(d)).map(d => ({ x: d.x, y: d.y - LIFT.door, w: 12, h: LIFT.door, surface: 'solid' }))];
  }
}
// 여러 대를 한꺼번에. 스냅샷이 통째로 복사할 수 있다
class Elevators {
  constructor(list) { this.list = list; }
  clone() { return new Elevators(this.list.map(l => l.clone())); }
  reset() { this.list.forEach(l => l.reset()); }
  colliders() { return this.list.flatMap(l => l.colliders()); }
  update(dt, rider) { for (const l of this.list) { const what = l.update(dt, rider); if (what) Events.emit(what, { x: l.x + l.w / 2, y: l.y }); } }
}
