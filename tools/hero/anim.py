from rig import *
def walk():
    fr=[];import math
    # 접지 발: 뒤로 미끄러짐 / 뜬 발: 앞으로
    def foot(t):
        t%=1
        if t<.5:
            u=t/.5;x=13-26*u;return (x,0,-12 if t==0 else (0 if u<.8 else 10))
        u=(t-.5)/.5;return (-13+26*(u-.08*math.sin(2*math.pi*u)),7*math.sin(math.pi*u)*(1.1-.4*u),28*(1-u)-12*u)
    for i in range(8):
        t=i/8;a=math.cos(2*math.pi*t)
        bob=[2,3,2,2][i%4]
        n,f=foot(t+.5),foot(t)
        fr.append(dict(hip=(1,-47+bob+0),lean=1,near=(-14+12*a,-6+14*a),far=(4-22*a,12-18*a),sword=34,flap=[1,1,0,1][i%4],nf=n,ff=f))
    return fr
def run():
    import math
    N=[(17,0,-14),(4,0,0),(-12,0,18),(-24,10,50),(-20,20,70),(-2,20,45),(16,13,10),(25,5,-14)]
    bob=[1,3,0,-3,1,3,0,-3]
    fr=[]
    for i in range(8):
        a=math.cos(2*math.pi*i/8)
        fr.append(dict(hip=(-3,-46+bob[i]),lean=8,near=(-38-10*a,-20-12*a) ,far=(-5-42*a,55-32*a),sword=158,flap=[3,2,3,4][i%4],z='back',nf=N[(i+4)%8],ff=N[i]))
    return fr

# ---------- idle: 원본 그림을 층으로 나눠 그대로 쓴다
def idle():
    O=new
    body=S.copy();nav=reg&(S[...,3]>0)&(SW[...,3]==0)&((xx>=37)|(yy>76))&((S[...,2]-S[...,0]>12)|(AL<235))&(yy>70)
    legs=np.zeros_like(S);lm=(yy>=72);legs[lm]=S[lm]
    un=(dil(dil(SW[...,3]>0))|nav)&lm
    legs[un]=0
    th=poly([(21,70),(36,70),(36,80),(35,92),(27,92),(26,84),(24,86),(16,84),(17,78)])
    legs[th&un]=[*FAB,255]
    gap=poly([(25,80),(28,80),(28,90),(24,90)])&un;legs[gap]=[*INK,255]
    rb=(xx>=35)&(legs[...,3]>0)&th;legs[rb]=[*INK,255]
    near=(poly([(10,37),(15,38),(17,42),(16,49),(14,54),(14,72),(2,72),(2,60),(4,57),(7,45)])|(hand[...,3]>0))&(SW[...,3]==0)
    near&=~((yy>62)&(xx>13))
    nl=np.zeros_like(S);nl[near]=S[near]
    h=(hand[...,3]>0)&(AL>=128)&(xx<13)&(SKINM|(yy<65));nl[h]=S[h]
    far=(xx>=39)&(yy>=38)&(yy<=72)&(S[...,3]>0)&(~reg|SKINM|(yy<68));fl=np.zeros_like(S);fl[far]=S[far]
    to=torso.copy();k=(yy<=70)&(yy>=35)&(S[...,3]>0)&~near&~far&(SW[...,3]==0)&(xx>=14)&~((yy>60)&(xx<21)&(S[...,2]-S[...,0]>12));to[k]=S[k]
    to[far]=0
    hd=head.copy();k=(yy<=34)&(S[...,3]>0);hd[k]=S[k]
    def put(c,a,dx,dy):
        r,q=np.nonzero(a[...,3]);c[r-OY+GY+dy,q-OX+PX+dx]=a[r,q]
    def sway(a,rows,x1,d):
        o=a.copy()
        for y in rows:
            r=np.nonzero(a[y,:x1,3])[0]
            if len(r) and d: o[y,r.min()-1:x1-1]=a[y,r.min():x1];o[y,x1-1]=a[y,x1-1]
        return o
    T=[0,0,1,2,2,2,1,0];Hd=[0,0,1,1,2,2,1,1];A=[0,0,0,1,2,2,2,1]
    hs=[0,0,0,1,1,1,1,0];cs=[0,0,0,0,1,1,1,1];fr=[]
    for i in range(8):
        c=new();put(c,legs,0,0);put(c,fl,0,A[i])
        put(c,sway(to,range(61,71),20,cs[i]),0,T[i])
        put(c,sway(hd,range(18,28),12,hs[i]),0,Hd[i])
        over(c,rot('sword',GRIP,(8.5-OX,67.5-OY+A[i]),34-BLADE));put(c,nl,0,A[i]);fr.append(c)
    return fr
SKINM=(RGB[...,0]>140)&(RGB[...,0]>RGB[...,2]+10)
def attack():
    return [
    dict(hip=(0,-45),lean=-1,near=(-35,-10),far=(20,50),sword=44,nf=(-12,0,0),ff=(9,0,0)),
    dict(hip=(-4,-44),lean=-5,near=(-120,-160),far=(50,85),sword=-125,z='back',armback=1,nf=(-15,0,0),ff=(8,0,0),flap=0),
    dict(hip=(-6,-43),lean=-8,near=(-155,-175),far=(65,95),sword=-165,z='back',armback=1,nf=(-17,0,0),ff=(10,5,-12)),
    dict(hip=(2,-42),lean=3,near=(-190,150),far=(20,60),sword=-58,z='back',armback=1,nf=(-18,0,0),ff=(24,2,-10),flap=2),
    dict(hip=(7,-38),lean=13,near=(85,88),far=(-35,-15),sword=12,nf=(-21,0,14),ff=(29,0,0),flap=4),
    dict(hip=(8,-37),lean=15,near=(45,40),far=(-50,-35),sword=40,nf=(-21,0,14),ff=(29,0,0),flap=3),
    dict(hip=(5,-41),lean=8,near=(10,20),far=(-25,-5),sword=40,nf=(-17,0,6),ff=(22,0,0),flap=1),
    dict(hip=(2,-45),lean=2,near=(-10,5),far=(0,8),sword=34,nf=(-11,0,0),ff=(9,0,0),flap=0)]
def hurt():
    return [
    dict(hip=(-2,-46),lean=-6,near=(-35,10),far=(40,80),sword=45,nf=(-12,0,0),ff=(8,0,0),ho=(-2,0)),
    dict(hip=(-7,-43),lean=-14,near=(-60,-5),far=(60,110),sword=52,nf=(-20,0,0),ff=(10,4,-20),ho=(-3,1)),
    dict(hip=(-5,-42),lean=-7,near=(-35,5),far=(35,70),sword=42,nf=(-18,0,0),ff=(8,0,0),ho=(-1,1)),
    dict(hip=(0,-45),lean=-1,near=(-18,-2),far=(8,20),sword=34,nf=(-11,0,0),ff=(7,0,0))]
def ball(q,sword):
    """몸을 만 자세를 한 번만 그리고 90도씩 돌린다(무손실)."""
    inf={};b=render(dict(hip=(-10,-40),trot=58,near=(0,55),far=(-10,50),sword=0,armback=1,nosword=1,nf=(-1,15,0),ff=(5,16,0),ho=(-10,3)),inf)
    r,k=np.nonzero(b[...,3]);cy,cx=(r.min()+r.max())//2,(k.min()+k.max())//2
    R=56;big_=np.zeros((2*R,2*R,4),int);big_[:]=b[cy-R:cy+R,cx-R:cx+R]
    hx,hy=inf['hand'][0]+PX-cx,inf['hand'][1]+GY-cy
    for _ in range(q):hx,hy=-hy,hx
    a=np.rot90(big_,-q);bot=np.nonzero(a[...,3].any(1))[0].max();c=new();top=GY-1-bot
    l=new();l[max(0,top):top+2*R,PX-R:PX+R]=a[max(0,-top):max(0,-top)+min(2*R,CH-top)][:CH-max(0,top)]
    hw=np.array([hx,top+R-GY+hy]);over(c,held(hw,sword));over(c,l);return c
def roll():
    return [
    dict(hip=(-2,-36),lean=8,near=(-45,-20),far=(25,70),sword=165,z='back',nf=(-12,0,0),ff=(8,0,0)),
    dict(hip=(-4,-31),trot=35,near=(-30,-60),far=(60,60),sword=-170,z='back',nf=(-24,0,35),ff=(6,0,0),flap=2),
    ('ball',1,-130),('ball',2,-80),('ball',3,-35),('ball',0,-8),
    dict(hip=(-3,-33),lean=10,near=(-5,30),far=(20,50),sword=10,nf=(-10,0,4),ff=(10,0,0),flap=1),
    dict(hip=(0,-43),lean=3,near=(-12,0),far=(0,12),sword=34,nf=(-10,0,0),ff=(7,0,0))]
def death():
    return [
    dict(hip=(-3,-45),lean=-9,near=(-45,0),far=(50,95),sword=42,nf=(-14,0,0),ff=(8,0,0),ho=(-2,1)),
    dict(hip=(-3,-40),lean=-2,near=(-10,10),far=(10,25),sword=38,nf=(-16,0,0),ff=(9,0,0),ho=(1,1)),
    dict(hip=(-5,-31),lean=5,near=(0,15),far=(10,20),drop=(44,-20,20),nf=(-16,0,0),ff=(8,0,0),ho=(2,2)),
    dict(hip=(-8,-19),lean=-5,near=(-25,-5),far=(20,40),drop=(62,-7,-8),nf=(10,0,0),ff=(19,0,0),ho=(0,2)),
    dict(hip=(-3,-13),trot=-40,near=(-60,-40),far=(40,85),drop=(64,0,0),nf=(22,0,-8),ff=(30,0,-8),ho=(-1,2),settle=1),
    dict(hip=(5,-14),trot=-90,hq=3,near=(120,150),far=(150,165),drop=(64,0,0),nf=(30,9,-50),ff=(37,12,-50),settle=1),
    dict(hip=(5,-14),trot=-90,hq=3,near=(95,100),far=(110,95),drop=(64,0,0),nf=(36,1,-65),ff=(41,3,-65),settle=1),
    dict(hip=(5,-14),trot=-90,hq=3,near=(84,90),far=(95,90),drop=(64,0,0),nf=(39,-3,-80),ff=(43,-1,-80),settle=1)]
def make(n):
    if n=='idle':return idle()
    return [ball(p[1],p[2]) if isinstance(p,tuple) else render(p) for p in globals()[n]()]
ORDER=['idle','walk','run','attack','roll','hurt','death']
if __name__=='__main__':
    for n in sys.argv[1:] or ORDER:show(make(n),n+'.png',Z=3,crop=(20,30,256,192) if n in('death','attack','roll') else (60,40,210,192))
    print('unreachable',MISS)
