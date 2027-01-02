// 마왕의 픽셀 그림: 뿔 달린 검은 투구, 겹겹의 검은 갑옷, 찢어진 붉은 망토, 검은 대검. 자세와 무기 위치는 시침의 기사와 같은 뼈대를 쓴다
const DEMON_CLIPS = { ...CLOCK_KNIGHT_CLIPS,
  dead: { duration: 1.1, loop: false, keys: [knight({ lean: -0.3, crouch: 10, tilt: -0.3 }), knight({ lean: 0.3, crouch: 34, foot: 24, tilt: 0.4 }), knight({ lean: 0.52, crouch: 38, foot: 26, tilt: 0.8 })] } };
const DEMON = {
  plate: ['#6d6880', '#37334a', '#1b1827'], deep: ['#4b465c', '#262234', '#131020'], trim: ['#d08a6a', '#8c3f42', '#4e1f2b'],
  cape: ['#a32a3e', '#661a2c', '#380f1e'], horn: ['#d9cdb8', '#8f8078', '#4a3f45'], steel: ['#8d88a2', '#45405a', '#1f1b2c']
};
function drawPixelDemon(ctx, x, y, e) {
  const C = DEMON, scale = e.type?.scale ?? 1, time = Math.floor((e.anim.time ?? 0) * 8) / 8, up01 = e.emerged ?? 1;
  const kneel = e.dormant ? 1 : up01 < 1 ? clamp(1 - (up01 - 0.25) * 2.4, 0, 1) : 0; // 나타나기 전에는 한쪽 무릎을 꿇고 검에 기대 있다
  const stand = { x: 46 * scale, y: -96 * scale, angle: 0.06, length: 92 * scale };
  const rig = ago => knightRig(e, ago, scale, { grips: { back: [-0.13, 0.25], front: [0.05, -0.18] }, widths: { knee: 6 },
    adjust: raw => kneel ? { ...raw, lean: raw.lean + kneel * 0.3, tilt: raw.tilt + kneel * 0.5, crouch: raw.crouch + kneel * 32, foot: lerp(raw.foot, 26, kneel) } : raw,
    weapon: held => kneel > 0 ? Combat.mix(held, stand, kneel) : held });
  const r = rig(0), { p, tw, hip, up, w, along, legs, neck, armB, armF } = r, fury = e.phase > 0, gone = e.type?.dying?.seconds ?? 1.4, drag = foeDrag(e, p);
  const flow = clamp((e.lagVx ?? 0) * e.facing * 0.07, -28, 46) - drag, clothHem = Math.min(-3, hip.y + 60);
  pixelFigure(ctx, x, y, e.facing, { scale, flash: e.flash > 0, left: e.state === 'dead' ? clamp((gone - e.timer) / (gone * 0.45), 0, 1) : 1 }, S => {
    const t = time * 2;
    S.poly([up(50, 10 + tw * 3), up(48, -20 + tw * 3), { x: hip.x - 40 - flow * 0.6, y: hip.y - 8 }, { x: hip.x - 54 - flow, y: clothHem + Math.sin(t) * 2 },
      ...[[-44, -14], [-36, 0], [-27, -18], [-16, -2], [-6, -13], [6, -2]].map(([dx, dy], i) => ({ x: hip.x + dx - flow * 0.6, y: Math.min(-3, clothHem + dy + Math.sin(t + i) * 2) })), { x: hip.x + 10, y: hip.y }], C.cape);
    for (const dx of [-30, -18, -7]) S.line(up(38, dx * 0.5), { x: hip.x + dx - flow * 0.7, y: clothHem - 16 }, C.cape[2]); // 망토 주름
    legs.forEach(({ fx, lift, knee }, i) => {
      const tones = i ? C.plate : C.deep, foot = { x: fx, y: -7 - lift };
      S.limb(hip, knee, 17, 14, tones); S.limb(knee, foot, 13, 13, tones); S.limb({ x: fx - 2, y: -5 - lift }, { x: fx + 13, y: -4 - lift }, 11, 6, tones);
      S.limb(knee, { x: knee.x + 6, y: knee.y - 6 }, 12, 4, tones); S.limb({ x: fx - 4, y: -14 - lift }, { x: fx + 5, y: -14 - lift }, 2.5, 2.5, C.trim, null);
    });
    drawArm(S, armB, 13, C.deep, C.trim);
    const top = (d, side) => up(d, side + tw * 3), mid = (d, side) => up(d, side + tw * 4), shift = -tw * 4 + drag;
    S.poly([top(46, -21), top(54, -10), top(54, 11), top(44, 21), up(16, 16), { x: hip.x + 17, y: hip.y + 2 }, { x: hip.x - 17, y: hip.y + 2 }, up(16, -16)], C.plate); // 가슴판과 겹친 배판
    S.poly([mid(50, 1), mid(42, 15), mid(26, 11), mid(19, 2)], C.deep); S.line(mid(50, 1), mid(20, 2), C.trim[1]); S.line(mid(42, 16), mid(26, 12), C.trim[1]);
    for (const d of [14, 7]) S.line(up(d, -15), up(d, 15), C.plate[2]);
    S.limb({ x: hip.x - 16, y: hip.y + 1 }, { x: hip.x + 16, y: hip.y + 1 }, 6, 6, C.trim, null);
    for (const [a, b, drop] of [[-19, -6, 25], [-5, 8, 30], [7, 20, 24]]) S.poly([{ x: hip.x + a, y: hip.y + 3 }, { x: hip.x + b, y: hip.y + 3 }, { x: hip.x + b + 1 + shift, y: Math.min(-3, hip.y + drop - 6) }, { x: hip.x + (a + b) / 2 + shift, y: Math.min(-2, hip.y + drop) }, { x: hip.x + a - 1 + shift, y: Math.min(-3, hip.y + drop - 6) }], C.deep); // 허리를 덮는 판
    const head = () => {
      const q = p.tilt * 0.9 + p.lean * 0.4, head = (hx, hy) => ({ x: neck.x + 3 + hx * Math.cos(q) - hy * Math.sin(q), y: neck.y - 2 + hx * Math.sin(q) + hy * Math.cos(q) });
      const horn = (pts, widths, tones) => { for (let i = 0; i + 1 < pts.length; i++) S.limb(head(...pts[i]), head(...pts[i + 1]), widths[i], widths[i + 1], tones, i ? null : PIXEL_INK); };
      horn([[-4, -21], [-18, -27], [-25, -38], [-22, -50]], [9, 7.5, 5, 1.5], ['#8f8078', '#5d5158', '#332b33']);
      S.poly([head(-13, 2), head(-15, -14), head(-9, -25), head(3, -29), head(13, -22), head(16, -12), head(12, -2), head(7, 6), head(-4, 5)], C.plate); // 얼굴을 모두 가린 투구
      S.poly([head(4, -27), head(15, -16), head(18, -9), head(11, 4), head(5, 7), head(2, -8)], C.deep);
      for (const y0 of [-3, 0, 3]) S.line(head(7, y0), head(13, y0 - 1), C.plate[2]);
      const glow = up01 < 0.28 ? '#3a1018' : fury ? '#ffb0a0' : '#ff4a42'; S.limb(head(6, -12), head(16, -10), 3.4, 2.2, [glow, glow, '#a3202c'], '#08060d'); // 눈구멍의 붉은빛
      horn([[3, -24], [15, -33], [20, -44], [15, -56]], [10, 8, 5.5, 1.5], C.horn);
    };
    const near = !!e.action && Math.abs(w.length) < e.type.rest.length / scale * 0.6; // 돌려베는 날이 보는 사람 쪽을 지나는 순간에는 팔 앞에 그린다
    const short = e.action ? clamp(Math.abs(w.length) * scale / e.type.rest.length, 0.25, 1) : 1; // 그때는 손잡이 뒤쪽과 날밑도 줄어 보인다
    const raised = near || armF.hand.y < neck.y + 12;
    if (!raised) head();
    const weapon = () => {
    const s = Math.sign(w.length) || 1, tip = w.length, long = s * Math.max(Math.abs(tip), e.type.rest.length / scale * 0.4), from = tip - long * 0.86; // 날이 짧아 보이는 순간에도 날머리는 그대로 // 대검: 날 끝은 실제 판정의 끝과 같다
    const butt = along(from - long * 0.34 * short); S.limb(butt, along(from), 5.5, 5.5, ['#8a3a48', '#5a2430', '#2e121b']); S.limb(butt, butt, 9 * short, 9 * short, C.trim);
    S.limb(along(from), along(tip - long * 0.14), 15, 17, C.steel); S.limb(along(tip - long * 0.14), along(tip), 17, 1.5, C.steel, null);
    S.line(along(from + 8 * s), along(tip - 16 * s), fury ? '#ff5a50' : '#a3283a'); S.limb(along(from, 17 * short), along(from, -17 * short), 6, 6, C.trim);
    for (const k of [0.36, 0.54, 0.72].map(k => tip - long * (1 - k))) S.limb(along(k, -7), along(k + 5 * s, -12), 5, 1.5, C.steel, null); // 톱니처럼 깨진 날
    };
    if (!near) weapon();
    drawArm(S, armF, 14, C.plate, C.trim);
    if (near) weapon();
    S.limb(mid(44, -14), mid(48, -2), 21, 17, C.plate); S.limb(mid(52, -15), mid(64, -21), 8, 1.5, C.horn); S.line(mid(37, -20), mid(40, 2), C.trim[1]); // 가시 돋은 어깨
    if (raised) head();
    const tail = (r, i) => { const f = clamp((e.lagVx ?? 0) * e.facing * 0.07, -28, 46); return i ? { x: r.hip.x - 54 - f, y: Math.min(-3, r.hip.y + 60) } : { x: r.hip.x - 40 - f * 0.6, y: r.hip.y - 8 }; };
    foeSmear(S, e, rig, [
      { blade: true, wide: 18, tones: C.steel, seg: r => [r.along(r.w.length * 0.35), r.along(r.w.length)] },
      { tones: C.plate, seg: r => [r.armF.elbow, r.armF.hand] },
      { tones: C.plate, seg: r => [r.hip, r.up(46, -18)] },
      { tones: C.plate, seg: r => [r.legs[1].knee, { x: r.legs[1].fx, y: -7 - r.legs[1].lift }] },
      { tones: C.cape, seg: r => [tail(r, 0), tail(r, 1)] }
    ], scale);
  });
}
