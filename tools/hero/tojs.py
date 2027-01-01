# 게임이 읽는 game/pixel/hero-art.js를 만든다: python3 tojs.py
import sys;sys.path.insert(0,'.')
from anim import *
import anim,json,inspect
# idle 층: idle() 안의 지역 변수를 그대로 쓴다
src=inspect.getsource(anim.idle).replace('def idle():','def layers():');i=src.index('    def put(');src=src[:i]+"    return dict(idleLegs=legs,idleFar=fl,idleTorso=to,idleHead=hd,idleArm=nl)\n"
ns=anim.__dict__;exec(src,ns)
L=ns['layers']()
ALL={k:v for k,v in P.items() if k!='arm'};ALL['torso']=T0;ALL.update(L)
pal=[tuple(int(x) for x in p) for p in PAL]
A=[c for c in map(chr,range(33,127)) if c not in "'\\`.<&"]+list('ÀÁÂÃÄÅÆÇÈÉÊËÌÍ')
ix={c:A[i] for i,c in enumerate(pal)}
o=["// 자동으로 만든 파일. 고치지 말고 tools/hero/의 생성기로 다시 만든다 (설명은 docs/hero-sprite.md).",
"// 성주가 준 주인공 그림에서 되찾은 점이다. 글자 하나가 점 하나, '.'은 빈 칸. x, y: 원본(66×119)에서의 위치","const HERO_ART = {",
"  letters: '%s',"%''.join(A[:len(pal)]),"  palette: '%s',"%' '.join('%02x%02x%02x'%p for p in pal),
"  ink: '%s', cloth: '%s', shine: '%s',"%tuple('#%02x%02x%02x'%tuple(int(v) for v in c) for c in (INK,FAB,HL)),"  parts: {"]
for n,a in ALL.items():
    r,k=np.nonzero(a[...,3]);y0,y1,x0,x1=r.min(),r.max(),k.min(),k.max()
    rows=[''.join(ix[tuple(int(v) for v in a[y,x,:3])] if a[y,x,3] else '.' for x in range(x0,x1+1)).rstrip('.') for y in range(y0,y1+1)]
    o.append("    %s: { x: %d, y: %d, rows: [\n%s] },"%(n,x0,y0,',\n'.join("      '%s'"%q for q in rows)))
o[-1]=o[-1][:-1];o+=["  }","};",""]
open('../../game/pixel/hero-art.js','w').write('\n'.join(o))
