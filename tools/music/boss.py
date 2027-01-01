"""첫 번째 마왕전. 1페이즈와 2페이즈는 길이와 박자가 같은 두 음원이라, 게임이 아무 때나 겹쳐 넘길 수 있다.
멜로디는 성주의 신스 스케치: 두 음씩 13번, 모두 한 박. theme.py의 악기와 원형 버퍼를 그대로 쓴다."""
import theme as th
th.BEAT=4/3; th.BARS=24; th.T=128.0; th.N=int(128*th.SR)
from theme import *
import scipy.fft as F_, sys
OUT=os.environ.get('BOUT','/tmp/ost/bout'); th.OUT=OUT; os.makedirs(OUT,exist_ok=True)
SK=[('C3','E3',1.6),('E4','G4',1),('C3','E3',1.6),('C4','E4',1),('C3','E3',1.5),('F3','A3',1.1),('C3','E3',1.1),('B3','D4',1.1),
    ('G3','A3',1.5),('E4','G4',1.1),('C3','E3',1.6),('C4','E4',1.3),('F3','A3',2.6)]
# 화성: (박, 길이, 베이스, 패드)
H=[(0,4,'A1','A2 E3 C4'),(4,3,'F1','A2 F3 C4'),(7,1,'E1','G2 E3 B3'),(8,1,'D2','A2 D3 G3'),(9,1,'E1','G2 E3 B3'),(10,2,'A1','A2 E3 C4'),(12,2,'D2','A2 D3 F3'),(14,2,'E1','B2 E3 A3')]
r0=np.random.default_rng(3807)
def score():
    P=[];PAD=[];ST=[];CE=[];BE=[];SY=[];LD=[]
    def mel(s,v,lo=1,up=0,down=0,part=range(13)):
        for i in part:
            a,b_,d=SK[i]; t=(s+i)*BEAT+r0.normal(0,.007); e=t+(d+.5)*BEAT; w=v*(1.06 if m(b_)>=60 else .94)*(1.22 if i in(5,12) else 1)*(1.05 if i%4==0 else 1)
            P.append((t,m(b_),w,e)); P.append((t+r0.uniform(.004,.02),m(a),w*.85*lo,e))
            if up and m(b_)<60: P.append((t+.02,m(b_)+12,w*up,e))
            if down: P.append((t+.02,m(a)-12,w*down,e))
    for k in range(6):
        s=k*16
        if k==0: mel(s,.50)
        if k==1: mel(s,.54)
        if k==2: # 앞 절반만 연주하고 비워 둔다. 벨이 대답처럼 같은 음을 되울린다
            mel(s,.46,part=range(8)); [BE.append(((s+i+.5)*BEAT,m(SK[i][1])+(12 if m(SK[i][1])>=60 else 24),.5)) for i in (8,9,11)]
            mel(s,.34,part=[10,12])
        if k==3: mel(s,.52,up=.5)
        if k==4: mel(s,.58,down=.45)
        if k==5: mel(s,.45)
        for bt,d,bs,ch in H:
            c=[m(x) for x in ch.split()]
            for x in c[:2]: PAD.append(((s+bt)*BEAT-.3,x,.5+.15*(k in(1,3,4)),(s+bt+d)*BEAT+.15))
            if k in(1,4): PAD.append(((s+bt)*BEAT-.3,c[2]+12,.16,(s+bt+d)*BEAT+.15)) # 차갑고 높은 결
            for j,x in enumerate(c): ST.append(((s+bt)*BEAT-.2,x+(12 if j else 0),.55-.06*j,(s+bt+d)*BEAT+.12))
            CE.append(((s+bt)*BEAT-.06,m(bs)+(12 if m(bs)>=33 else 24)-(12 if m(bs)+12>=48 else 0),.6,(s+bt+d)*BEAT+.05))
        for i,(a,b_,d) in enumerate(SK): # 2페이즈: 스트링과 신스가 같은 멜로디를 따라간다
            if k in(1,3,4,5): LD.append(((s+i)*BEAT-.08,m(b_)+(12 if m(b_)<60 else 0),.62,(s+i+1+(1.4 if i==12 else 0))*BEAT+.06))
            SY.append(((s+i)*BEAT,m(a),.8,(s+i+min(d,1.2))*BEAT)); SY.append(((s+i)*BEAT,m(b_),1,(s+i+min(d,1.2))*BEAT))
    return dict(piano=P,pad=PAD,strings=ST,cello=CE,bell=BE,shadow=SY,lead=LD)
def chord(beat):
    b_=beat%16
    return next(h for h in H if h[0]<=b_<h[0]+h[1])
def saw(f,L,bright,r): # 대역 제한 톱니파
    t=np.arange(L)/SR; y=np.zeros(L); p=r.uniform(0,6.28)
    for h in range(1,int(min(40,9000/f))+1): y+=np.sin(2*np.pi*f*h*t+p*h)/h/np.sqrt(1+(f*h/bright)**4)
    return y
def shadow(N_): # 스케치의 신스 소리를 멀리 깐다
    buf=np.zeros((N,2)); r=np.random.default_rng(4)
    for t,n,v,off in N_:
        d=off-t; L=int((d+.6)*SR); tt=np.arange(L)/SR; env=np.minimum(1,tt/.05)*np.where(tt<d,1,np.exp(-(tt-d)/.12)); env[-480:]*=np.linspace(1,0,480)
        for c,p in((-5,-.6),(5,.6)): add(buf,t,pan(saw(hz(n)*2**(c/1200),L,1400,r)*env*v*.03,p))
    return buf
def arp(_): # 16분음표. 화음의 음만 쓰고, 밝기가 24마디에 걸쳐 숨 쉰다
    buf=np.zeros((N,2)); r=np.random.default_rng(8); S=BEAT/8; pat=[0,1,2,3,2,1,3,2]; cache={}
    for i in range(int(round(T/S))):
        beat=i/8; c=[m(x) for x in chord(beat)[3].split()]; c=[c[0]+12,c[1]+12,c[2]+12,c[0]+24]; n=c[pat[i%8]]
        br=int(900+700*(.5-.5*np.cos(2*np.pi*beat/96*2))+300*(i%8==0))//100*100
        if (n,br) not in cache:
            L=int(.35*SR); tt=np.arange(L)/SR; cache[n,br]=saw(hz(n),L,br,r)*np.minimum(1,tt/.003)*np.exp(-tt/.085)
        add(buf,i*S,pan(cache[n,br]*(.05 if i%4==0 else .034),.55*np.sin(i*.9)))
    X=F_.rfft(buf,axis=0); f=np.fft.rfftfreq(N,1/SR); D=1 # 점8분음표 지연 메아리
    for k,g in((1,.42),(2,.2),(3,.1)): D=D+g*np.exp(-2j*np.pi*f*k*BEAT*3/8)
    return F_.irfft(X*D[:,None],N,axis=0)
def bass(_):
    buf=np.zeros((N,2)); r=np.random.default_rng(6); S=BEAT/4; cache={}
    for i in range(int(round(T/S))):
        n=m(chord(i/4)[2]); n+=12 if n<31 else 0
        if i%8==7 : n+=12
        if n not in cache:
            L=int(S*1.05*SR); tt=np.arange(L)/SR; cache[n]=(saw(hz(n),L,420,r)+.5*np.sin(2*np.pi*hz(n)*tt))*np.minimum(1,tt/.006)*np.minimum(1,(L/SR-tt)/.03)
        add(buf,i*S,pan(cache[n]*(.075 if i%2 else .05),0))
    t=np.arange(N)/SR; ph=(t/(BEAT))%1; return buf*(1-.55*np.exp(-ph*9))[:,None] # 킥이 칠 때 비켜 준다
def metal(r,L,base): tt=np.arange(L)/SR; return sum(np.sin(2*np.pi*base*k*tt+r.uniform(0,6))*np.exp(-tt/d)*a for k,d,a in((1,.5,.6),(1.47,.35,1),(2.09,.28,.7),(2.56,.2,.6),(3.91,.1,.5),(5.3,.05,.4)))*np.minimum(1,tt/.001)
def drums(_):
    buf=np.zeros((N,2)); r=np.random.default_rng(12); L=int(.45*SR); tt=np.arange(L)/SR
    kick=np.sin(2*np.pi*(48*tt+ .028*48*(1-np.exp(-tt/.022))*3.2))*np.exp(-tt/.16)+.12*r.normal(size=L)*np.exp(-tt/.004)
    kick*=np.minimum(1,tt/.001)*np.minimum(1,(L/SR-tt)/.05)
    sos=ss.butter(2,[900,5200],'band',fs=SR,output='sos')
    sn=lambda:ss.sosfilt(sos,r.normal(size=L))*np.exp(-tt/.075)+.35*np.sin(2*np.pi*178*tt)*np.exp(-tt/.06)
    hp=ss.butter(2,7000,'high',fs=SR,output='sos')
    def hat(d): x=ss.sosfilt(hp,r.normal(size=int(.12*SR))); return x*np.exp(-np.arange(len(x))/SR/d)
    hb=BEAT/2 # 90 BPM의 한 박
    for bar in range(48):
        s=bar*4*hb; last=bar%8==7; rest=16<=bar<22 # 셋째 바퀴는 숨을 고른다
        for q,v in((0,1),(1.75,.55),(2.5,.72)) if bar%2==0 else ((0,1),(1.5,.6),(2.75,.5)): add(buf,s+q*hb,pan(kick*v*.30,0))
        if not rest: add(buf,s+2*hb,pan(sn()*.15,.05))
        add(buf,s+2*hb,pan(metal(r,int(1.2*SR),311)*.022,-.3))
        for i in range(16):
            if (last and i>11) or (rest and i%2): continue
            add(buf,s+i*hb/4,pan(hat(.045 if i%8==6 else .016)*(.046 if i%4==2 else .025)*r.uniform(.8,1.15),.35 if i%2 else -.2))
        if bar%4==3: add(buf,s+3.5*hb,pan(metal(r,int(1.2*SR),233)*.02,.5))
    return buf
def real(two): # 현실의 타악기: 태고와 큰북 (음원)
    nt=[]
    if two:
        for bar in range(48):
            s=bar*2*BEAT; nt+= [(s,41,.85,s+1),(s+1.25*BEAT,45,.5,s+1.25*BEAT+1)]
            if bar%8==7: nt+=[(s+(1+j/4)*BEAT,(48,45,43,41)[j],.55+.1*j,s+2.5*BEAT) for j in range(4)]
    else:
        for bar in range(0,24,2): nt.append((bar*4*BEAT,38,.42,bar*4*BEAT+2)) # 두 마디에 한 번, 멀리서
        nt+=[((bar*4+3.5)*BEAT,36,.25,(bar*4+3.5)*BEAT+2) for bar in range(3,24,4)]
    return fluid(nt,116,'taiko2' if two else 'taiko1')
def tick(_): # 아주 희미한 쇳소리. 셀 수 없이 반복된 싸움의 초침
    buf=np.zeros((N,2)); r=np.random.default_rng(2)
    for i in range(96): add(buf,(i+.5)*BEAT,pan(metal(r,int(.5*SR),740)*.02*(1 if i%2 else .55),.4 if i%2 else -.4))
    return buf
def drone1(_):
    t=np.arange(N)/SR; r=np.random.default_rng(3); L=np.zeros((N,2))
    for f,a in((55,.55),(82.41,.2),(110,.16),(27.5,.3)):
        for c in(-4,3):
            fr=q(f*2**(c/1200)); y=sum(np.sin(2*np.pi*q(fr*h)*t+r.uniform(0,6))/h**1.6 for h in(1,2,3)); L+=pan(y*a*cyc(r,16,.5,1),.4*np.sign(c))
    return L*.05
def fire(_):
    r=np.random.default_rng(66); out=np.zeros((N,2))
    for k in(0,1): out[:,k]=noise(r,lambda f:bp(f,90,600)*(f/200)**-.6)*.03*cyc(r,5,.5,1)+noise(r,lambda f:bp(f,1200,6000))*.007*cyc(r,4,.3,1)
    for _ in range(int(T*9)):
        L=int(.03*SR); y=r.normal(size=L)*np.exp(-np.arange(L)/SR/r.uniform(.0006,.005)); y=np.convolve(y,np.ones(3)/3,'same'); add(out,r.uniform(0,T)+0,pan(y*.06*r.lognormal(-1.2,.9),r.uniform(-.9,.9)))
    return out
def ruin(_): # 멀리서 무너지는 성
    r=np.random.default_rng(13); out=np.zeros((N,2)); L=int(3.5*SR); tt=np.arange(L)/SR; sos=ss.butter(2,[35,260],'band',fs=SR,output='sos')
    for i in range(9):
        y=ss.sosfilt(sos,r.normal(size=L)*(1+3*(r.uniform(size=L)>.9993)*r.uniform(5,20)))*np.minimum(1,tt/.5)*np.exp(-tt/.9); y[-4800:]*=np.linspace(1,0,4800)
        add(out,(i+r.uniform(.1,.9))*T/9,pan(y*.1*r.uniform(.5,1),r.uniform(-.8,.8)))
    return out
MAKE=dict(piano=piano,pad=synthpad,strings=lambda n:fluid(n,49,'strings'),cello=lambda n:fluid(n,42,'cello'),lead=lambda n:fluid(n,48,'lead'),bell=bells,shadow=shadow,
  arp=arp,bass=bass,drums=drums,taiko1=lambda _:real(0),taiko2=lambda _:real(1),tick=tick,drone=drone1,fire=fire,ruin=ruin,wind=lambda _:wind())
#        1페이즈 LUFS, 2페이즈 LUFS, 홀 잔향, 도시(성) 메아리
MIX=dict(piano=(-20,-19.2,.95,.35),pad=(-27,-27,.5,.1),drone=(-29,-31,0,0),bell=(-33,-33,1,.5),tick=(-43,-45,.8,.5),taiko1=(-32,None,.9,.5),
  cello=(-31,-27,.4,.1),shadow=(-38,-31,.8,.3),strings=(None,-25,.5,.15),lead=(None,-26,.6,.2),arp=(None,-28.5,.35,.1),bass=(None,-25.5,0,0),
  drums=(None,-24,.14,.06),taiko2=(None,-25.5,.3,.15),fire=(-32.5,-36,.2,.2),ruin=(-37,-40,.6,.5),wind=(-35,-38,.3,.3))
def lufs(x,tag):
    p=f'{OUT}/_{tag}.wav'; sf.write(p,x,SR,subtype='FLOAT'); o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[1]
    os.remove(p); g=lambda s:float(o.split(s)[1].split()[0]); return g('I:'),g('LRA:'),g('Peak:')
def one(a):
    k,notes,fresh=a; raw=f'{OUT}/r_{k}.npy'
    if fresh or not os.path.exists(raw): np.save(raw,MAKE[k](notes).astype('f4'))
    x=np.load(raw); _,_,h,c=MIX[k]; f=np.maximum(np.fft.rfftfreq(N,1/SR),1).astype('f4'); X=F_.rfft(x,axis=0)
    lo,hi={'strings':(160,3200),'lead':(220,4200),'cello':(50,1800),'arp':(250,6000),'pad':(110,5000)}.get(k,(28,20000)); X*=bp(f,lo,hi,1)[:,None]
    if k=='piano': X*=(1+.8/(1+(1600/f)**2))[:,None] # 넓은 방에서 들리는 맑은 윗소리
    M=X.mean(1,keepdims=True); X=M+(X-M)*((f/180)**2/(1+(f/180)**2))[:,None]
    G=1
    if h: G=G+F_.rfft(ir(5,6.5,.06,.5,8).astype('f4'),N,axis=0)*h
    if c: G=G+F_.rfft(city().astype('f4'),N,axis=0)*c
    y=F_.irfft(X*G,N,axis=0); M=y.mean(1,keepdims=True); y=M+(y-M)*(.65 if k=='piano' else .8); I=lufs(y,k)[0]; np.save(f'{OUT}/w_{k}.npy',(y*db(-I)).astype('f4')); return k
def limit(x,thr): # 원형 리미터: 튀는 순간만 부드럽게
    pk=np.abs(x).max(1); w=int(.004*SR); e=np.maximum.reduceat(pk,np.arange(0,N,w)); e=np.maximum(np.maximum(e,np.roll(e,1)),np.maximum(np.roll(e,-1),np.roll(e,2)))
    g=np.minimum(1,thr/np.maximum(e,1e-9)); g=np.minimum(g,np.minimum(np.roll(g,1),np.roll(g,-1))); g=(g+np.roll(g,1)+np.roll(g,-1))/3
    c=(np.arange(len(g))+.5)*w; return x*np.interp(np.arange(N),np.concatenate([[c[-1]-N],c,[c[0]+N]]),np.concatenate([[g[-1]],g,[g[0]]]))[:,None]
def final(p):
    y=sum(np.load(f'{OUT}/w_{k}.npy').astype(float)*db(v[p]) for k,v in MIX.items() if v[p] is not None); I=lufs(y,f'p{p}')[0]
    y=limit(y*db((-19,-15.5)[p]-I),db(-2)); sf.write(f'{OUT}/phase{p+1}.wav',y,SR,subtype='PCM_24'); return p+1,I,lufs(y,f'q{p}')
if __name__=='__main__':
    S=score(); want=sys.argv[1:] if len(sys.argv)>1 else list(MIX)
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(one,[(k,S.get(k),True) for k in want if k!='-']))
        for o in ex.map(final,(0,1)): print('페이즈,원래LUFS,(LUFS,LRA,피크)',o)
