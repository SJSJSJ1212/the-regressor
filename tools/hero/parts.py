"""원본에서 되찾은 픽셀(66x119)을 부위로 나눈다."""
import numpy as np
from PIL import Image,ImageDraw
N=np.load('native.npy').astype(int)
H,W=N.shape[:2]
AL=N[...,3]; RGB=N[...,:3]
# ---- palette: greedy merge, most frequent first, rare-but-distinct kept
def build_palette():
    op=RGB[AL>=200]; u,c=np.unique(op,axis=0,return_counts=True)
    left=np.ones(len(u),bool);pal=[]
    while left.any():
        d=((u[:,None]-u[None])**2*np.array([2,4,3])).sum(2) if len(pal)==0 else D
        D=d
        score=((D<500)&left[None])@c*left
        i=score.argmax();m=(D[i]<500)&left
        pal.append(np.round((u[m]*c[m,None]).sum(0)/c[m].sum()).astype(int));left&=~m
    return np.array(pal)
PAL=build_palette()
INK=PAL[((PAL)**2).sum(1).argmin()]
def snap(rgb):
    s=rgb.shape;f=rgb.reshape(-1,3)
    return PAL[(((f[:,None]-PAL[None])**2)*np.array([2,4,3])).sum(2).argmin(1)].reshape(s)
S=np.dstack([snap(RGB),np.where(AL>=128,255,0)]); S[S[...,3]==0]=0
_u,_c=np.unique(S[S[...,3]>0][:,:3],axis=0,return_counts=True);FAB=_u[_c.argmax()]
lum=RGB.sum(2); blue=RGB[...,2]-RGB[...,0]
def poly(pts):
    im=Image.new('1',(W,H));ImageDraw.Draw(im).polygon(pts,fill=1);return np.array(im)
def cut(mask):
    o=np.zeros((H,W,4),int);o[mask]=S[mask];return o
def dil(m,diag=False):
    r=m.copy();r[1:]|=m[:-1];r[:-1]|=m[1:];r[:,1:]|=m[:,:-1];r[:,:-1]|=m[:,1:]
    return r
yy,xx=np.mgrid[:H,:W]
# ---- sword
reg=poly([(0,58),(5,58),(5,68),(0,68)])|poly([(11,68),(16,63),(19,62),(22,70),(40,77),(65,100),(65,111),(45,107),(22,84),(10,82)])
bright=reg&(AL>=90)&(RGB[...,2]>110)&((blue>60)|(((xx>=17)|(yy>=72))&(blue>-8)))
ax=np.array([63.5,42.5]);ax/=np.hypot(*ax)
perp=abs((xx-16)*-ax[1]+(yy-72)*ax[0])
core=bright&((perp<5.6)|(xx<23))
spark=bright&~core
halo=dil(core)&~core&reg
SW=np.zeros((H,W,4),int)
NAVY=snap(np.array([[[8,20,44]]]))[0,0]
SW[halo]=[*NAVY,255];SW[core]=[*[0]*3,255];SW[core,:3]=snap(RGB)[core];SW[spark,:3]=snap(RGB)[spark];SW[spark,3]=255
# grip hidden under the hand
BL=snap(np.array([[[40,90,170]]]))[0,0]
for i in range(4,13):
    y=round(64.5+(i-3)*.62)
    for k in(-1,0,1):
        if SW[y+k,i,3]==0:SW[y+k,i]=[*(BL if k==0 else NAVY),255]
# ---- head
hm=(yy<=34)|((yy==35)&(xx>=21)&(xx<=33))
head=cut(hm&(S[...,3]>0))
face_ref=head.copy()
# ---- torso + pelvis
tm=poly([(18,35),(33,35),(40,40),(39,55),(39,70),(36,71),(36,74),(21,74),(20,70),(14,69),(14,56),(16,46),(15,38)])
torso=np.zeros((H,W,4),int);torso[tm]=[*FAB,255]
ok=tm&(S[...,3]>0)&~(SW[...,3]>0)&~((blue>45)&(yy>58)&(RGB[...,2]>60))
ok&=~((xx<17)&(yy<58))&~((yy>=64)&(xx<20)&(blue>20))
torso[ok]=S[ok]
skin=tm&(RGB[...,0]>200)&(RGB[...,2]<215)&(RGB[...,1]>140)&(RGB[...,1]<200)&(yy>60);torso[skin]=[*FAB,255]
edge=tm&~(~dil(~tm)) ; edge&=(yy>40)&((xx<=17)|(yy>=69)|(xx>=39)); torso[edge]=[*INK,255]
# ---- near arm (sleeve, cuff) and hand
am=poly([(10,37),(15,38),(17,42),(16,49),(14,54),(13,58),(13,62),(3,62),(4,57),(7,45)])
arm=cut(am&(S[...,3]>0))
hnm=poly([(4,60),(13,60),(13,71),(4,71)])&(((RGB[...,0]>150)&(RGB[...,2]-RGB[...,0]<30))|(yy<65))&(S[...,3]>0)
hand=cut(hnm)
SKD=snap(np.array([[[96,52,62]]]))[0,0]
def rim(part,col):
    m=part[...,3]>0;e=dil(m)&~m;part[e&(yy>=64)]=[*col,255];part[e&(yy<64)&(yy>=61)]=[*INK,255]
rim(hand,SKD)
# ---- far hand
fh=poly([(39,61),(44,61),(44,72),(38,72)])&(S[...,3]>0)&(xx>=39)
fh&=~((RGB[...,0]>RGB[...,2]+70)&(RGB[...,1]<160)&(yy<70)&(xx<40))
fhand=cut(fh)
rim(fhand,SKD)
# ---- shoe (the right-facing one)
sm=(yy>=106)&(xx>=25)&(xx<=45)&(S[...,3]>0)&(blue<60)
shoe=cut(sm)
# ---- 하얀 한손검. 성주가 푸른 검 대신 쓰기로 정했다(1.23.0). 원본의 푸른 검(SW)은 몸과 갈라내는 데만 쓴다
# 눕혀서 그린다: 손은 x=10, 칼끝은 x=81. 길이는 전의 검과 같다. 색은 원본에 있던 색만 쓴다
GRIP,BLADE=(10,10.5),0
def white_sword():
    c=lambda v:[*snap(np.array([[[int(v[i:i+2],16) for i in(0,2,4)]]]))[0,0],255]
    ink,lit,white,mid,dark=map(c,('040205','fcf6f9','e4d6de','b8a3b8','826d86'));gold,deep,brown=map(c,('ffcf70','cd8b42','2e2427'))
    a=np.zeros((21,84,4),int)
    for x in range(17,82):                                    # 칼날: 위는 밝고 아래는 그늘진 곧은 날, 가운데 얕은 홈
        t=max(0,x-73);r=3-(t+1)//3                            # 칼끝으로 갈수록 좁아진다
        for y in range(-r-1,r+2):
            a[10+y,x]=ink if abs(y)==r+1 or r<0 else lit if y<0 else (mid if x<62 else white) if y==0 else white if y<r or r<2 else dark
    for x in range(4,15):a[8,x]=a[12,x]=ink;a[9:12,x]=brown if x%3 else deep
    a[7:14,1:5]=ink;a[8:13,2:4]=gold;a[11:13,2:4]=deep          # 자루 끝
    a[3:18,14:18]=ink;a[4:17,15:17]=gold;a[11:17,15:17]=deep    # 금색 날밑
    return a
WS=white_sword()
P=dict(sword=WS,head=head,torso=torso,arm=arm,hand=hand,fhand=fhand,shoe=shoe)
if __name__=='__main__':
    print(len(PAL),'colors; ink',INK,'fab',FAB,'navy',NAVY)
    ims=[S]+list(P.values());Z=6
    sh=Image.new('RGBA',(W*Z*4,H*Z*2),(120,140,130,255))
    for i,p in enumerate(ims):
        im=Image.fromarray(p.astype('uint8')).resize((W*Z,H*Z),0);sh.alpha_composite(im,(i%4*W*Z,i//4*H*Z))
    sh.save('parts.png')
