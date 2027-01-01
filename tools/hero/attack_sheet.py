# 검기까지 그린 4연타 시트를 만든다: python3 attack_sheet.py <결과 폴더>
import sys,os,json,subprocess,tempfile
import numpy as np
from PIL import Image
W,H,OX,OY,COLS=384,256,192,232,10
out=sys.argv[1];os.makedirs(out,exist_ok=True);tmp=tempfile.mkdtemp();subprocess.run(['node','attack.js',tmp],check=True)
a=np.fromfile(tmp+'/attack.raw','uint8').reshape(-1,2,H,W,4);meta=json.load(open(tmp+'/attack.json'))
names=['slash1','slash2','slash3','slash4'];rows=[[i for i,m in enumerate(meta) if m[0]==n] for n in names]
# 한 줄은 10칸. 4타는 길어서 여러 줄을 쓴다
lines=[ids[k:k+COLS] for ids in rows for k in range(0,len(ids),COLS)];where={i:(r,c) for r,l in enumerate(lines) for c,i in enumerate(l)}
# 검사: 반투명 없음, 원본과 검의 색만, 칸 밖으로 나간 점 없음, 발은 모두 같은 바닥선
pal={tuple(int(c[i:i+2],16) for i in(0,2,4)) for c in open('../../game/pixel/hero-art.js').read().split("palette: '")[1].split("'")[0].split()}
for i,(full,body) in enumerate(a):
    assert set(np.unique(full[...,3]))<={0,255} and {tuple(int(v) for v in c) for c in np.unique(full[full[...,3]>0][:,:3],axis=0)}<=pal,('색',i)
    y,x=np.nonzero(full[...,3]);assert x.min()>0 and x.max()<W-1 and y.min()>0,('칸을 벗어남',i,x.min(),x.max(),y.min())
    assert np.nonzero(body[...,3].any(1))[0].max()==OY-1==y.max(),('발',i)
frames={};tags=[];n=0
for kind,name in((0,'attack_combo_sheet'),(1,'attack_combo_sheet_no_effect')):
    sheet=np.zeros((H*len(lines),W*COLS,4),'uint8')
    for i,(r,c) in where.items():sheet[r*H:(r+1)*H,c*W:(c+1)*W]=a[i,kind]
    Image.fromarray(sheet).save(f'{out}/{name}.png',optimize=True)
for r,ids in enumerate(rows):
    for c,i in enumerate(ids):frames[f'attack{r+1}_{c}']=dict(frame=dict(x=where[i][1]*W,y=where[i][0]*H,w=W,h=H),rotated=False,trimmed=False,spriteSourceSize=dict(x=0,y=0,w=W,h=H),sourceSize=dict(w=W,h=H),pivot=dict(x=.5,y=OY/H),duration=round(meta[i][2]*1000))
    tags.append(dict(name=f'attack{r+1}',**{'from':n},to=n+len(ids)-1,direction='forward'));n+=len(ids)
json.dump(dict(frames=frames,meta=dict(image='attack_combo_sheet.png',format='RGBA8888',size=dict(w=W*COLS,h=H*len(lines)),scale='1',frameTags=tags)),open(out+'/attack_combo_sheet.json','w'),indent=1)
# 미리보기: 게임처럼 다음 타로 바로 이어진다. 느린 것도 함께
def gif(fn,slow,chain):
    ims=[];ds=[]
    for r,ids in enumerate(rows):
        for c,i in enumerate(ids):
            if chain and r<3 and c==7:continue
            im=Image.new('RGBA',(W,H),(36,42,58,255));im.paste((24,28,40,255),(0,OY,W,H));im.alpha_composite(Image.fromarray(a[i,0]))
            ims.append(im.resize((W*2,H*2),0).convert('RGB').quantize(128,dither=0));ds.append(max(20,round(meta[i][2]*slow*100)*10))
    ds[-1]=700;ims[0].save(f'{out}/{fn}',save_all=True,append_images=ims[1:],duration=ds,loop=0,disposal=1)
gif('attack_combo.gif',1,True);gif('attack_combo_slow.gif',3,False)
print('검사 통과',len(a),'장')
