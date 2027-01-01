// 지형 충돌의 규칙. 새로운 지형은 SURFACES에 종류를 추가하고, 움직이는 지형은 CollisionWorld에 공급원을 추가한다.
//   blocks(hit)      이 방향으로 막는지. hit = { body, axis: 'x'|'y', dir: 1|-1, box, before: 움직이기 전 앞면 위치 }
//   onContact(body, hit)  (선택) 닿았을 때 할 일. 예: 점프 패드
const SURFACES = {
  solid: { blocks: () => true },
  // 아래에서 통과하고, 내려오면서 윗면을 지날 때만 막는 발판
  platform: { blocks: ({ axis, dir, box, before }) => axis === 'y' && dir > 0 && before <= box.y + 0.01 }
};

const Collision = {
  overlaps(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; },
  // 이번 프레임에 닿은 것. 벽·바닥·천장은 Physics가, 적·공격은 전투 규칙이 각각 따로 채운다
  noContacts() { return { floor: null, ceiling: null, wall: null, enemy: null, attack: null }; }
};

// 여러 충돌체 공급원을 하나처럼 다룬다. 공급원 = colliders(영역) → [{ x, y, w, h, surface }] 를 가진 객체
// (타일맵이 첫 공급원이다. 이동 발판 목록 같은 것도 이 형식이면 그대로 쓸 수 있다)
class CollisionWorld {
  // bottom: 이보다 아래로 떨어지면 돌아올 수 없는 높이
  constructor(sources, bottom = Infinity) { this.sources = sources; this.bottom = bottom; }
  add(source) { this.sources.push(source); }
  colliders(area) { return this.sources.flatMap(s => s.colliders(area)); }
  stairAt(x, top, bottom) { for (const s of this.sources) { const y = s.stairAt?.(x, top, bottom) ?? null; if (y !== null) return y; } return null; }
}
