// 게임의 그림 코드로 4연타 32프레임을 뽑는다. sheet.py가 부른다: node frames.js <결과 폴더>
const fs=require('fs'),vm=require('vm'),R=__dirname+'/../../';const w=vm.createContext({console,URLSearchParams});
const files=[...fs.readFileSync(R+'index.html','utf8').matchAll(/script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>/engine|attacks.js|movesets|weapons|humanoid|coat|pixel\/(style|sprite|people|hero)/.test(f)&&!/sound|input|loop/.test(f));
for(const f of ['engine/loop.js',...files.filter(f=>!/hero/.test(f)),'game/pixel/hero-art.js','game/pixel/hero-motions.js','game/pixel/hero.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),w,{filename:f});
const G=vm.runInContext('({heroSheet,HeroRig,HERO_MOTIONS,HERO_COMBO,WEAPONS,MOVESETS,AttackAction,drawPixelHero,BALL})',w);
G.grab=()=>{const S=G.heroSheet,o=Buffer.alloc(256*192*4);for(let y=0;y<192;y++)for(let x=0;x<256;x++){const X=x-128+S.ox,Y=y-184+S.oy;if(X<0||Y<0||X>=S.w||Y>=S.h)continue;o.writeUInt32LE(S.data[Y*S.w+X],(y*256+x)*4)}return o};
const {heroSheet:S,HeroRig,HERO_COMBO:C,MOVESETS,WEAPONS,AttackAction}=G,rest={x:-16,y:-50,angle:.977,length:78},fr=[],meta=[];
let from=rest;
for(const a of MOVESETS.sword.combo){const act=new AttackAction(a,from);let t0=0;
 for(const ph of ['windup','active','recovery']){const L=C[a.id][ph];L.forEach((f,i)=>{act.time=t0+a[ph]*(ph==='active'?(i?0.98:0.62):(i+.6)/L.length);const w=act.weapon(rest);S.begin();HeroRig.draw(S,f,{weapon:WEAPONS.longsword,live:{...w,length:w.length/rest.length}});fr.push(G.grab());meta.push([a.id,ph,a[ph]/L.length])});t0+=a[ph]}
 act.time=a.windup+a.active+a.recovery*.45;from=act.weapon(rest)}
fs.writeFileSync(process.argv[2]+'/combo.raw',Buffer.concat(fr));fs.writeFileSync(process.argv[2]+'/combo.json',JSON.stringify(meta));
