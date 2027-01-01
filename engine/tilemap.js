// 글자로 그리는 타일맵.  # 단단한 지형   = 아래에서 통과할 수 있는 발판   / 오른쪽으로 오르는 계단   % 왼쪽으로 오르는 계단   . 빈 공간
class TileMap {
  constructor(rows, size) {
    this.rows = rows;
    this.size = size;
    this.cols = rows[0].length;
    this.width = this.cols * size;
    this.height = rows.length * size;
    this.surfaces = { '#': 'solid', '=': 'platform' }; // 글자 → 지형 종류(SURFACES). 없는 글자는 빈 공간
  }
  at(col, row) {
    if (col < 0 || col >= this.cols) return '#'; // 맵 양 끝은 벽
    if (row < 0 || row >= this.rows.length) return '.'; // 위는 하늘, 아래는 낭떠러지
    return this.rows[row][col];
  }
  isSolid(col, row) { return this.at(col, row) === '#'; }
  isStair(col, row) { const c = this.at(col, row); return c === '/' || c === '%'; }
  isPlatform(col, row) { return this.at(col, row) === '='; }
  // 영역과 겹치는 칸의 충돌 상자 (CollisionWorld의 공급원 형식)
  colliders(area) {
    const s = this.size, out = [];
    for (let row = Math.floor(area.y / s); row * s < area.y + area.h; row++) {
      for (let col = Math.floor(area.x / s); col * s < area.x + area.w; col++) {
        const surface = this.surfaces[this.at(col, row)];
        if (surface) out.push({ x: col * s, y: row * s, w: s, h: s, surface });
      }
    }
    return out;
  }
  // 가로 x에서 높이 top~bottom 사이에 있는 계단 면의 높이. 없으면 null
  stairAt(x, top, bottom) {
    const s = this.size, col = Math.floor(x / s), along = x / s - col;
    for (let row = Math.floor(top / s); row * s <= bottom; row++) {
      const c = this.at(col, row), y = (row + (c === '/' ? 1 - along : along)) * s;
      if ((c === '/' || c === '%') && y >= top && y <= bottom) return y;
    }
    return null;
  }
  // 표시 글자가 있는 모든 타일 좌표 (왼쪽부터)
  findAll(mark) {
    const out = [];
    for (let col = 0; col < this.cols; col++) for (let row = 0; row < this.rows.length; row++) if (this.rows[row][col] === mark) out.push({ col, row });
    return out;
  }
  // 표시 글자(예: 시작 위치 P)의 타일 좌표
  find(mark) {
    for (let row = 0; row < this.rows.length; row++) {
      const col = this.rows[row].indexOf(mark);
      if (col >= 0) return { col, row };
    }
    return null;
  }
}
