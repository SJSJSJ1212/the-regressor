import numpy as np,sys
sys.path.insert(0,'.')
from parts import *
CW,CH,PX,GY=256,192,128,184
OX,OY=25,int(np.nonzero(S[...,3].any(1))[0].max())+1            # source -> world
def w(sx,sy):return np.array([sx-OX,sy-OY],float)
def epx(a):
    """Scale2x: 새 색을 만들지 않는 확대"""
    h,wd=a.shape[:2];p=np.pad(a,((1,1),(1,1),(0,0)),'edge')
    k=lambda u:(u*np.array([1<<24,1<<16,1<<8,1])).sum(2)
    q=k(p.astype(np.int64));C=q[1:-1,1:-1];A=q[:-2,1:-1];B=q[1:-1,2:];L=q[1:-1,:-2];D=q[2:,1:-1]
    o=np.repeat(np.repeat(a,2,0),2,1)
    def s(i,j,c,src):o[i::2,j::2][c]=src[c]
    s(0,0,(L==A)&(L!=D)&(A!=B),a*0+p[:-2,1:-1]);s(0,1,(A==B)&(A!=L)&(B!=D),p[1:-1,2:])
    s(1,0,(D==L)&(D!=B)&(L!=A),p[1:-1,:-2]);s(1,1,(B==D)&(B!=A)&(D!=L),p[2:,1:-1])
    return o
BIG={}
def big(n):
    if n not in BIG:
        a=np.pad(P[n],((2,2),(2,2),(0,0)))
        for _ in range(3):a=epx(a)
        BIG[n]=a
    return BIG[n]
def new():return np.zeros((CH,CW,4),int)
def over(c,l):
    m=l[...,3]>0;c[m]=l[m]
gx,gy=np.meshgrid(np.arange(CW)+.5-PX,np.arange(CH)+.5-GY)
def rot(name,anchor,at,deg,flip=False):
    """anchor(원본 좌표)를 at(월드)에 놓고 시계방향 deg 회전. 90도 배수는 무손실."""
    l=new();a=P[name]
    at=np.round(np.asarray(at,float))
    dx,dy=gx-at[0],gy-at[1]
    if flip:dx=-dx;deg=-deg
    t=np.radians(deg);c,s=np.cos(t),np.sin(t)
    if deg%90==0:c,s=round(c),round(s)
    u=c*dx+s*dy+anchor[0];v=-s*dx+c*dy+anchor[1]
    if deg%90==0:
        i,j=np.floor(u+1e-6).astype(int),np.floor(v+1e-6).astype(int);src=a
    else:
        i,j=np.floor((u+2)*8).astype(int),np.floor((v+2)*8).astype(int);src=big(name)
    ok=(i>=0)&(j>=0)&(i<src.shape[1])&(j<src.shape[0])
    l[ok]=src[j[ok],i[ok]];return l
def sheared(name,at,k,anchor=(27,71)):
    """행 단위 정수 이동만으로 몸을 기울인다(픽셀 변형 없음)."""
    l=new();a=P[name];at=np.round(at).astype(int)
    for y in range(H):
        d=int(round(k*(anchor[1]-y)/35))
        for x in np.nonzero(a[y,:,3])[0]:
            X,Y=x-anchor[0]+at[0]+d+PX,y-anchor[1]+at[1]+GY
            if 0<=X<CW and 0<=Y<CH:l[Y,X]=a[y,x]
    return l
T0=P['torso'];H0=P['head']
HL=snap(np.array([[[48,38,62]]]))[0,0]
def limb(pts,rad,shade=True):
    """마디를 이은 팔다리. 굵기는 고정, 안쪽은 원본 옷 색, 가장자리는 원본 외곽선 색."""
    m=np.zeros((CH,CW),bool);ts=np.full((CH,CW),9.);
    for (A,B),(r0,r1) in zip(zip(pts,pts[1:]),rad):
        A,B=np.asarray(A,float),np.asarray(B,float);d=B-A;L=max(np.hypot(*d),1e-6)
        t=(((gx-A[0])*d[0]+(gy-A[1])*d[1])/L/L);tc=t.clip(0,1)
        dist=np.hypot(gx-A[0]-tc*d[0],gy-A[1]-tc*d[1])
        r=r0+(r1-r0)*tc;k=dist<r;m|=k
        side=((gx-A[0])*d[1]-(gy-A[1])*d[0])/L/r     # +: 오른쪽(앞)
        ts=np.where(k,np.minimum(ts,np.where(k,side,9)),ts)
    l=new();l[m]=[*FAB,255]
    hl=m&(ts<-.45)&(ts>-.8)&((np.arange(CH)[:,None]//3)%3!=0);l[hl,:3]=HL
    e=m&dil(~m);l[e,:3]=INK
    return l
def bone(a,L):
    a=np.radians(a);return np.array([np.sin(a)*L,np.cos(a)*L])
TH,SH=19,19.
def ik(hip,ank):
    d=ank-hip;D=min(np.hypot(*d),TH+SH-.05);D=max(D,8);base=np.arctan2(d[0],d[1])
    k=np.arccos(np.clip((TH**2+D*D-SH**2)/(2*TH*D),-1,1))
    knee=hip+TH*np.array([np.sin(base+k),np.cos(base+k)])
    u=ank-knee;return knee,knee+u/np.hypot(*u)*SH
UA,FA=11.,10.
MISS=[]
def leg(c,hip,foot):
    """foot=(x, 바닥에서의 높이, 발끝 각도[+ 아래])"""
    x,h,p=foot;ank=np.array([x,-10.-h])
    if np.hypot(*(ank-hip))>TH+SH+.6 and h==0:MISS.append((tuple(hip),foot))
    knee,ank=ik(hip,ank)
    sh=rot('shoe',(31,109),ank+[0,2],p)
    if h==0:                       # 딛는 발은 항상 같은 바닥선에 닿는다
        b=np.nonzero(sh[...,3].any(1))[0].max();d=GY-1-b;sh=np.roll(sh,d,0);ank=ank+[0,d]
    over(c,sh)
    over(c,limb([hip,knee,ank+(ank-knee)/SH*-1],[(7,6),(6,4.9)]))
def flapped(a,f):
    """코트 자락과 뒤쪽 옷단만 정수 픽셀로 민다."""
    o=a.copy()
    for y in range(57,71):
        d=int(round(f*(y-56)/14))
        if d<=0:continue
        r=np.nonzero(a[y,:20,3])[0]
        if len(r)==0:continue
        x0=r.min();o[y,x0-d:20-d]=a[y,x0:20];o[y,20-d:20]=a[y,19]
    return o
def low(l):return np.nonzero(l[...,3].any(1))[0].max()
def held(at,ang):
    """손에 쥔 검. 바닥을 뚫으면 각도만 수평 쪽으로 2도씩 든다(길이는 그대로)."""
    while True:
        l=rot('sword',(8.5,67.5),at,ang-34)
        if low(l)<GY:return l
        ang+= -2 if ang<90 else 2
def render(p,info=None):
    c=new();hip=np.array(p.get('hip',(2,-48)),float);k=p.get('lean',0);tr=p.get('trot')
    def body(sx,sy):
        v=np.array([sx-27.,sy-71.])
        if tr is None:v[0]+=k*(71-sy)/35
        else:
            t=np.radians(tr);v=np.array([np.cos(t)*v[0]-np.sin(t)*v[1],np.sin(t)*v[0]+np.cos(t)*v[1]])
        return hip+v
    shN,shF=body(13.5,43),body(36.5,43)
    hn,hf=body(24,70),body(31,70)
    uN,fN=p['near'];uF,fF=p['far']
    eN=shN+bone(uN,UA);wN=eN+bone(fN,FA);gN=wN+bone(fN,5)
    eF=shF+bone(uF,UA);wF=eF+bone(fF,FA)
    if info is not None:info['hand']=gN
    P['torso']=flapped(T0,p.get('flap',0));BIG.pop('torso',None)
    def sword():
        if p.get('nosword'):return new()
        if p.get('drop'):return new()
        return held(gN,p['sword'])
    def farm():
        over(c,rot('fhand',(41.5,63),wF,-fF));over(c,limb([shF,eF,wF],[(5,4.4),(4.4,4)]))
    def narm():
        over(c,limb([shN,eN,wN],[(5.4,4.8),(4.8,4.4)]));over(c,rot('hand',(8.5,62.5),wN,-fN+p.get('hr',0)))
    def headf():
        q=p.get('hq',0);n=body(27,35)+np.array(p.get('ho',(0,0)))
        over(c,rot('head',(27,35),n,90*q))
    z=p.get('z','front')
    if z=='back':over(c,sword())
    if not p.get('farfront'):farm()
    leg(c,hf,p['ff']);leg(c,hn,p['nf'])
    if z=='mid':over(c,sword())
    t=sheared('torso',hip,k) if tr is None else rot('torso',(27,71),hip,tr)
    over(c,t)
    if p.get('farfront'):farm()
    if p.get('armback'):narm()
    headf()
    if z=='front':over(c,sword())
    if not p.get('armback'):narm()
    if p.get('settle'):c=np.roll(c,GY-1-low(c),0)
    if p.get('drop'):
        x,y,a=p['drop'];l=rot('sword',(40,85.5),(x,y),a-34)
        if y==0 or low(l)>=GY:l=np.roll(l,GY-1-low(l),0)
        over(c,l)
    return c
def show(frames,fn,Z=3,cols=4,crop=(0,0,CW,CH),bg=(120,140,130,255)):
    cw,ch=crop[2]-crop[0],crop[3]-crop[1];rows=-(-len(frames)//cols)
    o=Image.new('RGBA',(cw*Z*cols,ch*Z*rows),bg)
    for i,f in enumerate(frames):
        im=Image.fromarray(f.astype('uint8')).crop(crop).resize((cw*Z,ch*Z),0);o.alpha_composite(im,(i%cols*cw*Z,i//cols*ch*Z))
    d=ImageDraw.Draw(o)
    for r in range(rows):d.line([(0,(GY-crop[1])*Z+r*ch*Z),(o.width,(GY-crop[1])*Z+r*ch*Z)],fill=(200,60,60,255))
    o.save(fn)
