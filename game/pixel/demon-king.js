// 마왕의 픽셀 그림: 뿔 달린 검은 투구, 겹겹의 검은 갑옷, 찢어진 붉은 망토, 검은 대검. 자세와 무기 위치는 시침의 기사와 같은 뼈대를 쓴다
const DEMON_CLIPS = { ...CLOCK_KNIGHT_CLIPS,
  dead: { duration: 1.1, loop: false, keys: [knight({ lean: -0.3, crouch: 10, tilt: -0.3 }), knight({ lean: 0.3, crouch: 34, foot: 24, tilt: 0.4 }), knight({ lean: 0.52, crouch: 38, foot: 26, tilt: 0.8 })] } };
const DEMON = {
  plate: ['#6d6880', '#37334a', '#1b1827'], deep: ['#4b465c', '#262234', '#131020'], trim: ['#d08a6a', '#8c3f42', '#4e1f2b'],
  cape: ['#a32a3e', '#661a2c', '#380f1e'], horn: ['#d9cdb8', '#8f8078', '#4a3f45'], steel: ['#8d88a2', '#45405a', '#1f1b2c']
};
function drawPixelDemon(ctx, x, y, e) {
  const C = DEMON, scale = e.type?.scale ?? 1, raw = Body.leaned(e.anim.pose, e), turn = raw.turn ?? 1, time = Math.floor((e.anim.time ?? 0) * 8) / 8, up01 = e.emerged ?? 1;
  const kneel = e.dormant ? 1 : up01 < 1 ? clamp(1 - (up01 - 0.25) * 2.4, 0, 1) : 0; // 나타나기 전에는 한쪽 무릎을 꿇고 검에 기대 있다
  const p = { ...raw, lean: snapAngle(raw.lean + kneel * 0.3), tilt: snapAngle(raw.tilt + kneel * 0.5), crouch: pixelSnap(raw.crouch + kneel * 32), foot: pixelSnap(lerp(raw.foot, 26, kneel)), step: pixelSnap(raw.step) };
  const hip = { x: 0, y: -62 + p.crouch }, up = (d, side = 0) => ({ x: hip.x + Math.sin(p.lean) * d + Math.cos(p.lean) * side, y: hip.y - Math.cos(p.lean) * d + Math.sin(p.lean) * side });
  const stand = { x: 46, y: -96, angle: 0.06, length: 92 * scale }, held = kneel > 0 ? Combat.mix(e.weapon, { ...stand, x: stand.x * scale, y: stand.y * scale }, kneel) : e.weapon;
  const shoulder = up(44), neck = up(52), w = { ...held, x: held.x / scale, y: held.y / scale, length: held.length / scale }, dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) };
  const along = (d, off = 0) => ({ x: w.x + dir.x * d + dir.y * off, y: w.y + dir.y * d - dir.x * off }), fury = e.phase > 0, gone = e.type?.dying?.seconds ?? 1.4;
  pixelFigure(ctx, x, y, e.facing, { scale, flash: e.flash > 0, left: e.state === 'dead' ? clamp((gone - e.timer) / (gone * 0.45), 0, 1) : 1 }, S => {
    S.turn = turn;
    const flow = clamp((e.lagVx ?? 0) * e.facing * 0.07, -28, 46), hem = Math.min(-3, hip.y + 60), t = time * 2;
    S.poly([up(50, 10), up(48, -20), { x: hip.x - 40 - flow * 0.6, y: hip.y - 8 }, { x: hip.x - 54 - flow, y: hem + Math.sin(t) * 2 },
      ...[[-44, -14], [-36, 0], [-27, -18], [-16, -2], [-6, -13], [6, -2]].map(([dx, dy], i) => ({ x: hip.x + dx - flow * 0.6, y: Math.min(-3, hem + dy + Math.sin(t + i) * 2) })), { x: hip.x + 10, y: hip.y }], C.cape);
    for (const dx of [-30, -18, -7]) S.line(up(38, dx * 0.5), { x: hip.x + dx - flow * 0.7, y: hem - 16 }, C.cape[2]); // 망토 주름
    for (const [fx, lift, tones] of [[-p.foot, Math.max(0, -p.step), C.deep], [p.foot, Math.max(0, p.step), C.plate]]) {
      const knee = { x: fx * 0.7 + 6, y: (hip.y - lift) / 2 }, foot = { x: fx, y: -7 - lift };
      S.limb(hip, knee, 17, 14, tones); S.limb(knee, foot, 13, 13, tones); S.limb({ x: fx - 2, y: -5 - lift }, { x: fx + 13, y: -4 - lift }, 11, 6, tones);
      S.limb(knee, { x: knee.x + 6, y: knee.y - 6 }, 12, 4, tones); S.limb({ x: fx - 4, y: -14 - lift }, { x: fx + 5, y: -14 - lift }, 2.5, 2.5, C.trim, null);
    }
    S.turn = 1; reachArm(S, shoulder, along(-w.length * 0.13), 30, 13, C.deep, C.trim); S.turn = turn;
    S.poly([up(46, -21), up(54, -10), up(54, 11), up(44, 21), up(16, 16), { x: hip.x + 17, y: hip.y + 2 }, { x: hip.x - 17, y: hip.y + 2 }, up(16, -16)], C.plate); // 가슴판과 겹친 배판
    S.poly([up(50, 1), up(42, 15), up(26, 11), up(19, 2)], C.deep); S.line(up(50, 1), up(20, 2), C.trim[1]); S.line(up(42, 16), up(26, 12), C.trim[1]);
    for (const d of [14, 7]) S.line(up(d, -15), up(d, 15), C.plate[2]);
    S.limb({ x: hip.x - 16, y: hip.y + 1 }, { x: hip.x + 16, y: hip.y + 1 }, 6, 6, C.trim, null);
    for (const [a, b, drop] of [[-19, -6, 25], [-5, 8, 30], [7, 20, 24]]) S.poly([{ x: hip.x + a, y: hip.y + 3 }, { x: hip.x + b, y: hip.y + 3 }, { x: hip.x + b + 1, y: Math.min(-3, hip.y + drop - 6) }, { x: hip.x + (a + b) / 2, y: Math.min(-2, hip.y + drop) }, { x: hip.x + a - 1, y: Math.min(-3, hip.y + drop - 6) }], C.deep); // 허리를 덮는 판
    const q = p.tilt * 0.9 + p.lean * 0.4, head = (hx, hy) => ({ x: neck.x + 3 + hx * Math.cos(q) - hy * Math.sin(q), y: neck.y - 2 + hx * Math.sin(q) + hy * Math.cos(q) });
    const horn = (pts, widths, tones) => { for (let i = 0; i + 1 < pts.length; i++) S.limb(head(...pts[i]), head(...pts[i + 1]), widths[i], widths[i + 1], tones, i ? null : PIXEL_INK); };
    horn([[-4, -21], [-18, -27], [-25, -38], [-22, -50]], [9, 7.5, 5, 1.5], ['#8f8078', '#5d5158', '#332b33']);
    S.poly([head(-13, 2), head(-15, -14), head(-9, -25), head(3, -29), head(13, -22), head(16, -12), head(12, -2), head(7, 6), head(-4, 5)], C.plate); // 얼굴을 모두 가린 투구
    S.poly([head(4, -27), head(15, -16), head(18, -9), head(11, 4), head(5, 7), head(2, -8)], C.deep);
    for (const y0 of [-3, 0, 3]) S.line(head(7, y0), head(13, y0 - 1), C.plate[2]);
    const glow = up01 < 0.28 ? '#3a1018' : fury ? '#ffb0a0' : '#ff4a42'; S.limb(head(6, -12), head(16, -10), 3.4, 2.2, [glow, glow, '#a3202c'], '#08060d'); // 눈구멍의 붉은빛
    horn([[3, -24], [15, -33], [20, -44], [15, -56]], [10, 8, 5.5, 1.5], C.horn);
    S.turn = 1;
    const s = Math.sign(w.length) || 1, tip = w.length, from = tip * 0.14; // 대검: 날 끝은 실제 판정의 끝과 같다
    S.limb(along(-w.length * 0.2), along(from), 5.5, 5.5, ['#8a3a48', '#5a2430', '#2e121b']); S.limb(along(-w.length * 0.2), along(-w.length * 0.2), 9, 9, C.trim);
    S.limb(along(from), along(tip * 0.86), 15, 17, C.steel); S.limb(along(tip * 0.86), along(tip), 17, 1.5, C.steel, null);
    S.line(along(from + 8 * s), along(tip - 16 * s), fury ? '#ff5a50' : '#a3283a'); S.limb(along(from, 17), along(from, -17), 6, 6, C.trim);
    for (const k of [0.36, 0.54, 0.72]) S.limb(along(tip * k, -7), along(tip * k + 5 * s, -12), 5, 1.5, C.steel, null); // 톱니처럼 깨진 날
    reachArm(S, shoulder, along(w.length * 0.05), 30, 14, C.plate, C.trim);
    S.limb(up(44, -14), up(48, -2), 21, 17, C.plate); S.limb(up(52, -15), up(64, -21), 8, 1.5, C.horn); S.line(up(37, -20), up(40, 2), C.trim[1]); // 가시 돋은 어깨
  });
}
