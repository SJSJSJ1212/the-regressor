// 4연타를 검기까지 포함해 뽑는다. attack_sheet.py가 부른다: node attack.js <결과 폴더>
const fs = require('fs'), vm = require('vm'), R = __dirname + '/../../', w = vm.createContext({ console, URLSearchParams });
const files = [...fs.readFileSync(R + 'index.html', 'utf8').matchAll(/script src="([^"]+)"/g)].map(m => m[1]).filter(f => /engine|attacks.js|movesets|weapons|armor|humanoid|coat|abilities|time-anchor|characters\/regressor|pixel\/(style|sprite|people|hero)/.test(f) && !/sound|input|engine\/loop/.test(f));
for (const f of ['engine/loop.js', ...files]) vm.runInContext(fs.readFileSync(R + f, 'utf8'), w, { filename: f });
const G = vm.runInContext('({ heroSheet, heroSlashSheet, HeroRig, HeroSlash, HERO_COMBO, WEAPONS, Characters })', w), { heroSheet: S, heroSlashSheet: F } = G;
const W = 384, H = 256, OX = 192, OY = 232, frames = [], meta = [];
const paste = (sheet, to) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - OX + sheet.ox, Y = y - OY + sheet.oy; if (X < 0 || Y < 0 || X >= sheet.w || Y >= sheet.h) continue; const c = sheet.data[Y * sheet.w + X]; if (c) to.writeUInt32LE(c, (y * W + x) * 4); } };
for (const a of G.Characters.get('regressor').weapons[0].moveset.combo) for (const phase of ['windup', 'active', 'recovery']) for (const f of G.HERO_COMBO[a.id][phase]) {
  const body = Buffer.alloc(W * H * 4), full = Buffer.alloc(W * H * 4), fx = f.fx && G.HeroSlash.dots(f.fx);
  S.begin(); G.HeroRig.draw(S, f, { weapon: G.WEAPONS.longsword }); paste(S, body);
  if (fx) { F.begin(); G.HeroSlash.put(F, fx.back); paste(F, full); }
  paste(S, full);
  if (fx) { F.begin(); G.HeroSlash.put(F, fx.front); paste(F, full); }
  frames.push(full, body); meta.push([a.id, phase, a[phase] / G.HERO_COMBO[a.id][phase].length]);
}
fs.writeFileSync(process.argv[2] + '/attack.raw', Buffer.concat(frames)); fs.writeFileSync(process.argv[2] + '/attack.json', JSON.stringify(meta));
