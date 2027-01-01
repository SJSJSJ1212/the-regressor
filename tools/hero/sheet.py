# 스프라이트 시트 한 벌을 만든다: python3 sheet.py <결과 폴더>
import sys,os,json,subprocess,tempfile
sys.path.insert(0,'.')
from anim import *
OUT=sys.argv[1];os.makedirs(OUT+'/strips',exist_ok=True)
FPS=dict(idle=(8,True),walk=(10,True),run=(14,True),attack=(16,False),roll=(16,False),hurt=(12,False),death=(10,False))
A={n:make(n) for n in ORDER if n!='attack'}
# 4연타는 게임이 실제로 그리는 그림을 그대로 쓴다. 시간도 게임의 공격 시간이다
_d=tempfile.mkdtemp();subprocess.run(['node','frames.js',_d],check=True)
_raw=np.fromfile(_d+'/combo.raw','uint8').reshape(-1,CH,CW,4);_meta=json.load(open(_d+'/combo.json'))
ms={}
for k in range(4):
    A[f'attack{k+1}']=list(_raw[k*8:k*8+8]);ms[f'attack{k+1}']=[round(m[2]*1000) for m in _meta[k*8:k*8+8]]
    FPS[f'attack{k+1}']=(20,False)
ORDER=['idle','walk','run','attack1','attack2','attack3','attack4','roll','hurt','death']
dur=lambda n,i:ms[n][i] if n in ms else round(1000/FPS[n][0])
f0=H0;fm=(f0[...,3]>0)&(yy>=14)&(yy<=33)&(xx>=20)&(xx<=39)   # 눈썹, 눈, 코, 입, 피부
face=f0[14:34,20:40];fmb=face[...,3]>0
pal={tuple(p) for p in PAL};err=[];minface=1
SWN=(SW[...,3]>0).sum();swn=[]
for n,fs in A.items():
    for i,f in enumerate(fs):
        assert f.shape==(CH,CW,4)
        if set(np.unique(f[...,3]))-{0,255}:err.append((n,i,'alpha'))
        if {tuple(c) for c in np.unique(f[f[...,3]>0][:,:3],axis=0)}-pal:err.append((n,i,'palette'))
        if low(f)!=GY-1 and (n,i) not in(('run',3),('run',7)):   # 달리기의 공중 프레임만 예외
            err.append((n,i,'ground',low(f)))
        r,k=np.nonzero(f[...,3])
        if k.min()<2 or k.max()>CW-3 or r.min()<2:err.append((n,i,'clipped',k.min(),k.max(),r.min()))
        best=0
        for q in range(4):
            t=np.rot90(f,q);h,wd=t.shape[:2]
            # 얼굴 20x20을 통째로 찾는다
            key=lambda a:(a.astype(np.int64)*np.array([1<<24,1<<16,1<<8,1])).sum(-1)
            T,F=key(t),key(face);w_=np.lib.stride_tricks.sliding_window_view(T,(20,20))
            cand=np.argwhere((w_[:,:,10:12,4:16]==F[10:12,4:16]).sum((2,3))>=10)
            for y,x in cand:best=max(best,(w_[y,x]==F)[fmb].mean())
        minface=min(minface,best)
        if best<1:err.append((n,i,'face',round(float(best),3)))
print('errors',err,'min face',minface,'missed',MISS)
# 원본과 idle 0프레임 비교
c=A['idle'][0][GY-OY:GY-OY+H,PX-OX:PX-OX+W];m=(S[...,3]>0)&~((SW[...,3]==0)&reg&~(S[...,0]>140))
print('idle0==source outside sword halo:',(c[m]==S[m]).all(-1).mean(), 'body area:',(c[:60]==S[:60]).all(-1).mean())
sheet=np.zeros((CH*len(ORDER),CW*8,4),'uint8');fr={};tags=[];k=0
for r,n in enumerate(ORDER):
    s=np.zeros((CH,CW*len(A[n]),4),'uint8')
    for i,f in enumerate(A[n]):
        s[:,i*CW:(i+1)*CW]=f;sheet[r*CH:(r+1)*CH,i*CW:(i+1)*CW]=f
        fr[f'{n}_{i}']=dict(frame=dict(x=i*CW,y=r*CH,w=CW,h=CH),rotated=False,trimmed=False,spriteSourceSize=dict(x=0,y=0,w=CW,h=CH),sourceSize=dict(w=CW,h=CH),pivot=dict(x=.5,y=round(GY/CH,6)),duration=dur(n,i))
    tags.append(dict(name=n,**{'from':k},to=k+len(A[n])-1,direction='forward',fps=FPS[n][0],loop=FPS[n][1]));k+=len(A[n])
    Image.fromarray(s).save(f'{OUT}/strips/{n}.png',optimize=True)
Image.fromarray(sheet).save(OUT+'/regressor.png',optimize=True)
json.dump(dict(frames=fr,meta=dict(image='regressor.png',format='RGBA8888',size=dict(w=CW*8,h=CH*len(ORDER)),scale='1',frameTags=tags)),open(OUT+'/regressor.json','w'),indent=1)
t=['[gd_resource type="SpriteFrames" load_steps=%d format=3]'%(k+2),'','[ext_resource type="Texture2D" path="res://regressor/regressor.png" id="1"]','']
an=[]
for r,n in enumerate(ORDER):
    L=[]
    for i in range(len(A[n])):
        t+=[f'[sub_resource type="AtlasTexture" id="{n}_{i}"]','atlas = ExtResource("1")',f'region = Rect2({i*CW}, {r*CH}, {CW}, {CH})',''];L.append('{\n"duration": %.3f,\n"texture": SubResource("%s_%d")\n}'%(dur(n,i)*FPS[n][0]/1000 if n in ms else 1,n,i))
    an.append('{\n"frames": [%s],\n"loop": %s,\n"name": &"%s",\n"speed": %.1f\n}'%(', '.join(L),str(FPS[n][1]).lower(),n,FPS[n][0]))
t+=['[resource]','animations = ['+', '.join(an)+']','']
open(OUT+'/regressor_godot.tres','w').write('\n'.join(t))
open(OUT+'/README.md','w').write('''# 회귀자 스프라이트 시트

- `regressor.png`: 전체 시트 2048×1920, 한 칸 256×192, 배경 투명
- `strips/`: 동작별 가로 한 줄 PNG
- 캐릭터 중심은 칸 안의 x=128, 바닥선은 y=184 (모든 프레임 공통)
- 텍스처 필터는 반드시 Nearest(Point)로 둔다.

| 줄 | 동작 | 프레임 | 권장 속도 | 반복 |
|---|---|---|---|---|
'''+''.join(f'| {r} | {n} | {len(A[n])} | {"프레임별 시간(json)" if n in ms else str(FPS[n][0])+" fps"} | {"예" if FPS[n][1] else "아니오"} |\n' for r,n in enumerate(ORDER))+'''
attack1~4는 이어지는 4연타(내려베기, 올려베기, 돌려베기, 크게 내려찍기)다. 각각 준비 3, 휘두름 2, 회수 3프레임이고 프레임별 시간은 게임의 공격 속도와 같다.

hurt는 4칸만 쓰고 오른쪽 4칸은 비어 있다.

**Godot 4**: `regressor.png`와 `regressor_godot.tres`를 `res://regressor/`에 넣고 AnimatedSprite2D의 Sprite Frames에 지정한다. Centered를 끄고 Offset을 (-128, -184)로 두면 노드 위치가 발밑이 된다. Texture Filter는 Nearest.

**Unity**: Sprite Mode Multiple, Filter Mode Point, Compression None. Sprite Editor에서 Grid By Cell Size 256×192로 자르고, Pivot은 Custom (0.5, 0.0417).

**Phaser 3**: `this.load.atlas('regressor','regressor.png','regressor.json')`, 프레임 이름은 `walk_0`~`walk_7` 형식. 게임 설정에 `pixelArt: true`, 스프라이트에 `setOrigin(0.5, 184/192)`.
''')
# 미리보기 GIF
def gif(names,fn,Z=2,bg=(52,58,70)):
    import math
    durs=[];imgs=[]
    for n in names:
        reps=3 if FPS[n][1] else 1
        seq=(list(range(len(A[n])))*reps)
        for j,i in enumerate(seq):
            im=Image.new('RGBA',(CW,CH),bg+(255,));ImageDraw.Draw(im).rectangle([0,GY,CW,CH],fill=(38,42,52,255))
            im.alpha_composite(Image.fromarray(A[n][i].astype('uint8')));im=im.resize((CW*Z,CH*Z),0)
            ImageDraw.Draw(im).text((8,8),n.upper(),fill='white',font_size=18)
            imgs.append(im.convert('RGB').quantize(128,dither=0));durs.append(max(20,round(dur(n,i)/10)*10) if (FPS[n][1] or j<len(seq)-1 or n in('attack1','attack2','attack3')) else 600)
    imgs[0].save(fn,save_all=True,append_images=imgs[1:],duration=durs,loop=0,disposal=1)
gif(ORDER,OUT+'/preview.gif');gif(ORDER[3:7],OUT+'/combo.gif')
