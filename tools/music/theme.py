"""The Regressor 메인 테마 렌더러. 모든 소리를 길이 168초의 '원형' 버퍼에 쓰므로 끝과 처음이 수학적으로 이어진다."""
import numpy as np, soundfile as sf, scipy.signal as ss, mido, subprocess, os, sys, json
from concurrent.futures import ProcessPoolExecutor
SR=48000; BEAT=1.5; BARS=28; T=BARS*4*BEAT; N=int(T*SR)
SMP=os.environ.get('SMP','/tmp/ost/smp'); OUT=os.environ.get('OUT','/tmp/ost/out'); os.makedirs(OUT,exist_ok=True)
SF='/usr/share/sounds/sf3/MuseScore_General_Lite.sf3'
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s):
    a=1 if '#' in s else -1 if s[1]=='b' else 0
    return NN[s[0]]+a+12*(int(s[-1])+1)
hz=lambda k:440*2**((k-69)/12)
db=lambda d:10**(d/20)

# ── 스케치에서 읽어 낸 멜로디: (박, 길이, 아래음, 위음, 원본 연주의 시각) ──
SK=[(0,1,None,'D4',-.35),(1,1,None,'C#4',1.16),(2,1,'D4','F4',2.67),(3,1,'E4','G4',4.12),
    (4,1,'C4','E4',5.52),(5,1,None,'B3',7.11),(6,1,'G3','B3',8.70),(7,1,'C4','E4',10.23),
    (8,1,'D4','F4',11.74),(9,1.5,'C4','E4',13.20),(10.5,1,None,'G3',15.31),(11.5,.5,None,'A3',16.84),
    (12,.5,None,'B3',17.65),(12.5,.5,None,'D4',18.44),(13,.5,None,'B3',19.18),(13.5,2.5,'G3','C4',20.02)]
# 화성: (박, 길이, 베이스, 패드 음)
H1=[(0,1,'D2','D3 A3 F4'),(1,1,'A2','C#3 A3 E4'),(2,1,'D2','D3 A3 F4'),(3,1,'C3','E3 G3 E4'),
    (4,1,'F2','C3 A3 E4'),(5,1,'E2','E3 G3 B3'),(6,1,'G2','D3 G3 B3'),(7,1,'A2','E3 A3 C4'),
    (8,1,'Bb2','D3 Bb3 F4'),(9,1.5,'A2','E3 A3 C4'),(10.5,1,'E2','E3 G3 G3'),(11.5,1,'F2','C3 A3 C4'),
    (12.5,1,'G2','D3 G3 B3'),(13.5,2.5,'A2','E3 G3 C4')]
HT=[(0,1,'D2','D3 A3 D4'),(1,1,'D2','C#3 A3 C#4'),(2,1,'D2','D3 A3 D4'),(3,1,'D2','E3 G3 D4'),
    (4,2,'D2','E3 A3 C4'),(6,1,'D2','D3 G3 B3'),(7,1,'D2','E3 A3 C4'),
    (8,1,'Bb2','D3 F3 Bb3'),(9,1.5,'A2','E3 A3 C4'),(10.5,1,'E2','E3 G3 G3'),(11.5,2,'F2','F3 A3 C4'),(13.5,2.5,'A2','D3 G3 C4')]
HH=[(0,1,'Bb2','D3 F3 D4'),(1,1,'A2','C#3 A3 E4'),(2,1,'D3','D3 A3 F4'),(3,1,'C3','E3 G3 E4'),
    (4,1,'F2','C3 A3 E4'),(5,2,'G2','D3 G3 B3'),(7,1,'C3','E3 G3 C4'),
    (8,1,'D3','F3 A3 C4'),(9,1.5,'F2','C3 A3 E4'),(10.5,1,'C3','E3 G3 C4'),(11.5,1,'F2','C3 A3 C4'),
    (12.5,1,'G2','D3 G3 B3'),(13.5,2.5,'C3','E3 G3 D4')]
b=lambda bar:(bar-1)*4
SEC=dict(A=b(2),B=b(7),C=b(12),F=b(16),D=b(18),E=b(23),O=b(27))
rng=np.random.default_rng(1213)

# ── 악보 만들기: (시각, 음, 세기 0~1, 떼는 시각, 팬) ──
def score():
    P=[];CE=[];ST=[];PAD=[];BE=[]
    def pn(t,n,v,off): P.append((t+rng.normal(0,.008),m(n) if isinstance(n,str) else n,float(np.clip(v*rng.normal(1,.05),.05,1)),off))
    def melody(s,vel,low=1,dyad=1,up=0,down=0,orig=False,ring=.9):
        for i,(bt,d,lo,hi,raw) in enumerate(SK):
            t=(s+bt)*BEAT if not orig else s*BEAT+(raw-1.16)+BEAT
            e=(s+bt+d)*BEAT+(ring if i!=1 else .35)
            shape=[.86,.9,.95,1.05,.97,.84,.8,.95,1.02,.94,1.0,.9,.88,1,.86,.92][i]
            v=vel*shape
            pn(t,hi,v,e)
            if lo: pn(t-.012+rng.uniform(0,.022),lo,v*.72*dyad,e)
            if up: pn(t+.02,m(hi)+12,v*up,e)
            if down: pn(t+.03,m(hi)-12,v*down,e)
    def left(s,H,v,pat):
        for bt,d,bs,ch in H:
            t=(s+bt)*BEAT; e=(s+bt+d)*BEAT+.5; r=m(bs)
            pn(t+.015,r,v,e)
            if pat=='roots': continue
            c=[m(x) for x in ch.split()]
            if pat=='sparse' and d>=1: pn(t+.5*BEAT,r+7 if (r+7-c[0])%12==0 or (r+7)%12 in [x%12 for x in c] else c[0],v*.6,e)
            if pat=='arp':
                for k in range(1,int(d*2)): pn(t+k*.5*BEAT,c[(k-1)%2],v*.58,e)
    def strings(s,H,v,top=True):
        vo=[[],[],[]]
        for bt,d,_,ch in H:
            for k,x in enumerate(dict.fromkeys(ch.split())):
                if vo[k] and vo[k][-1][1]==m(x): vo[k][-1][2]=bt+d
                else: vo[k].append([bt,m(x),bt+d])
        for k,q in enumerate(vo):
            if k==2 and not top: continue
            for a,n,e in q: ST.append(((s+a)*BEAT-.18,n,v*(1,.92,.8)[k],(s+e)*BEAT+.12))
    def synth(s,H,v):
        for bt,d,_,ch in H:
            for x in ch.split()[:2]: PAD.append(((s+bt)*BEAT-.25,m(x),v,(s+bt+d)*BEAT+.1))
    def cello(s,H,v):
        o=None
        for bt,d,bs,_ in H:
            n=m(bs)
            if o and o[1]==n: o[2]=bt+d
            else:
                o=[bt,n,bt+d]; q=(s,o,v); CE.append(q)
    def bell(t,n,v): BE.append((t*BEAT,m(n),v))
    A,B,C,F,D,E,O=(SEC[k] for k in 'ABCFDEO')
    # 1 혼자: 스케치 그대로, 원본 연주의 박자까지
    melody(A,.50,orig=True,ring=1.1); synth(A+8,[h for h in [(x[0]-8,*x[1:]) for x in H1] if h[0]>=0],.35)
    # 숨
    strings(A+16,[(0,4,'A2','E3 A3 C4')],.30); bell(A+16.5,'G5',.5); bell(A+17.5,'C6',.42)
    # 2 걷기 시작: 첼로와 낮은 왼손
    melody(B,.56); left(B,H1,.34,'sparse'); cello(B,H1,.50); strings(B,H1,.34,False); synth(B,H1,.5)
    strings(B+16,[(0,4,'A2','E3 A3 C4')],.34); bell(B+17,'C6',.42)
    # 3 긴장: 레(D)에 묶인 베이스, 한 옥타브 아래 그림자
    melody(C,.58,dyad=.9,down=.5); left(C,HT,.34,'roots'); cello(C,HT,.58); strings(C,HT,.42,False); synth(C,HT,.85)
    # 반복의 잔상: 주제의 끝 네 음만 되풀이
    for k,(bt,n,d) in enumerate([(1,'B4',.5),(1.5,'D5',.5),(2,'B4',.5),(2.5,'C5',2)]): pn((F+bt)*BEAT,n,.30,(F+bt+d)*BEAT+1)
    for bt,n,d in [(5,'B4',.5),(5.5,'D5',.5),(6,'B4',.5),(6.5,'C5',1.3)]: pn((F+bt)*BEAT,n,.22,(F+bt+d)*BEAT+.6)
    HF=[(0,4,'A2','E3 A3 C4'),(4,2.5,'F2','F3 A3 C4'),(6.5,1.5,'F2','F3 A3 E4')]
    strings(F,HF,.34); cello(F,HF,.44); synth(F,HF,.6)
    # 4 희미한 희망: 한 옥타브 위가 겹치고 C장조로 닫힌다
    melody(D,.64,up=.42); left(D,HH,.36,'arp'); cello(D,HH,.54); strings(D,HH,.50); synth(D,HH,.5)
    for i,v in [(3,.45),(8,.45),(13,.4)]: bell(D+SK[i][0]+.02,SK[i][3][0]+'6',v)
    strings(D+16,[(0,4,'C3','E3 G3 C4')],.40); cello(D+16,[(0,3,'C3','')],.40); left(D+16,[(0,3,'C2','')],.24,'roots')
    bell(D+16.5,'G5',.45); bell(D+17.5,'E6',.36)
    # 5 다시 걸어간다: 덜어 낸 주제
    melody(E,.50,dyad=.85,ring=1.1); left(E,H1,.26,'roots'); cello(E,[h for h in H1 if h[0]>=8] if 0 else H1,.36); strings(E,H1,.26,False); synth(E,H1,.35)
    # 나가는 두 마디: 가라앉아 첫 마디의 빗속으로
    strings(O,[(0,5,'A2','E3 A3 C4')],.24); synth(O,[(0,6,'A2','E3 A3')],.35); left(O,[(0,6,'A1','')],.22,'roots'); bell(O+1.5,'C6',.3)
    CE2=[((s+o[0])*BEAT-.10,o[1],v,(s+o[2])*BEAT+.06) for s,o,v in CE]
    return P,CE2,ST,PAD,BE

def add(buf,t,x):
    i=int(round(t*SR))%N; x=np.asarray(x)
    while len(x):
        k=min(len(x),N-i); buf[i:i+k]+=x[:k]; x=x[k:]; i=0
def pan(x,p): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414

def piano(P):
    buf=np.zeros((N,2)); cache={}
    av=[24+12*o+k for o in range(0,8) for k in (0,3,6,9) if 24+12*o+k<=108]+[21]
    nm=lambda k:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][k%12]+str(k//12-1)
    def load(n,v):
        if (n,v) in cache: return cache[n,v]
        s=min(av,key=lambda a:abs(a-n)); x,sr=sf.read(f'{SMP}/p{v}/package/audio/{nm(s)}v{v}.ogg',always_2d=True)
        if x.shape[1]==1: x=np.repeat(x,2,1)
        e=np.abs(x).max(1); x=x[max(0,np.argmax(e>e.max()*.06)-int(.004*sr)):][:int(9*sr)]
        r=2**((n-s)/12)*sr/SR
        x=ss.resample(x,int(len(x)/r)) if abs(r-1)>1e-6 else x
        x=x/np.sqrt((x[:SR]**2).mean()) # 건반마다 고른 크기
        cache[n,v]=x; return x
    for t,n,v,off in P:
        w=np.clip((v-.25)/.45,0,1); x3,x5=load(n,3),load(n,5); L=min(len(x3),len(x5)); x=(x3[:L]*(1-w)+x5[:L]*w)
        d=max(.2,off-t); k=min(L,int((d+.9)*SR)); x=x[:k].copy(); tt=np.arange(k)/SR
        x*=np.minimum(1,np.exp(-(tt-d)/.22))[:,None]; f=min(480,k); x[-f:]*=np.linspace(1,0,f)[:,None]; x[:300]*=(np.sin(np.linspace(0,np.pi/2,300))**2)[:,None]
        mid=x.mean(1,keepdims=True); x=mid+(x-mid)*.5
        add(buf,t,x*(v**1.5)*.1)
    F=np.fft.rfft(buf,axis=0); f=np.fft.rfftfreq(N,1/SR) # 펠트를 덧댄 듯 부드럽게
    g=1/np.sqrt(1+(f/4600)**2.2)*(1-.25*np.exp(-((f-330)/170)**2))*(1/np.sqrt(1+(38/np.maximum(f,1))**4))
    x=np.fft.irfft(F*g[:,None],N,axis=0)
    e=np.sqrt(np.maximum(np.fft.irfft(np.fft.rfft((x**2).mean(1))*np.exp(-2*(np.pi*f*.06)**2),N),1e-9)); ref=np.sqrt((x**2).mean())
    return x*(np.maximum(e/ref,.5)**-.28)[:,None] # 센 타건만 살짝 눌러 앞으로 튀어나오지 않게

def fluid(notes,prog,name,cents=0):
    """노래 두 배로 늘리지 않고, 꼬리까지 그린 뒤 처음에 겹쳐 더한다"""
    lead=2.0; mid=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); mid.tracks.append(tr); tk=lambda s:int(round((s+lead)*960)) # 120BPM
    ev=[(0,0,mido.Message('program_change',program=prog)),(0,0,mido.Message('control_change',control=7,value=110))]
    for t,n,v,off in notes:
        ev+= [(tk(t),2,mido.Message('note_on',note=n,velocity=int(25+75*v))),(tk(off),1,mido.Message('note_off',note=n,velocity=40))]
    ev.sort(key=lambda e:(e[0],e[1])); c=0
    for a,_,msg in ev: msg.time=a-c; c=a; tr.append(msg)
    tr.append(mido.MetaMessage('end_of_track',time=960*8))
    mid.save(f'{OUT}/{name}.mid')
    subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','0.7','-r',str(SR),'-O','float','-T','wav','-F',f'{OUT}/{name}.raw.wav',SF,f'{OUT}/{name}.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x,_=sf.read(f'{OUT}/{name}.raw.wav'); os.remove(f'{OUT}/{name}.raw.wav'); buf=np.zeros((N,2)); add(buf,-lead,x); return buf

def synthpad(PAD):
    buf=np.zeros((N,2)); r=np.random.default_rng(7)
    for t,n,v,off in PAD:
        d=off-t; L=int((d+2.6)*SR); tt=np.arange(L)/SR; env=np.minimum(1,tt/1.1)**1.6*np.where(tt<d,1,np.exp(-(tt-d)/.7)); env[-4800:]*=np.linspace(1,0,4800)
        for c,p in((-7,-.7),(6,.7),(-2,.25),(3,-.25)):
            f=hz(n)*2**(c/1200); ph=r.uniform(0,2*np.pi); y=np.zeros(L)
            for h in range(1,9): y+=np.sin(2*np.pi*f*h*tt+ph*h)/h**1.25/np.sqrt(1+(f*h/620)**3)
            buf_add=pan(y*env*v*.02,p); add(buf,t,buf_add)
    return buf

q=lambda f:round(f*T)/T   # 주기가 루프 길이에 딱 맞는 주파수
def cyc(r,period,lo,hi): # 반복 길이에 맞는 느린 곡선
    t=np.arange(0,N,480)/SR; y=sum(np.sin(2*np.pi*k*t/T+r.uniform(0,6.28))/1 for k in r.integers(1,max(2,int(T/period))+1,5)); y=(y-y.min())/(y.max()-y.min())
    return np.interp(np.arange(N),np.append(np.arange(0,N,480),N),np.append(y,y[0]))*(hi-lo)+lo
def bump(a,z,ramp): # a~z초에서만 1
    t=np.arange(N)/SR; return np.clip((t-a)/ramp,0,1)*np.clip((z-t)/ramp,0,1)
def drone():
    t=np.arange(N)/SR; r=np.random.default_rng(3); L=np.zeros((N,2))
    for f,a in((hz(m('D2'))/2,.5),(hz(m('D2')),.5),(hz(m('A2')),.16),(hz(m('D3')),.07)):
        for c in(-3,2.5):
            fr=q(f*2**(c/1200)); y=np.sin(2*np.pi*fr*t+r.uniform(0,6.28))+.18*np.sin(2*np.pi*2*fr*t)
            L+=pan(y*a*cyc(r,18,.55,1),.35*np.sign(c))
    ten=bump(SEC['C']*BEAT-3,SEC['D']*BEAT,6)  # 긴장 구간에서만 심장처럼 천천히 뛴다 (8분음표)
    ph=(t/(BEAT/2))%1; pulse=np.minimum(1,ph/.06)*np.exp(-ph*2.2)
    L*=(.8+.25*ten)[:,None]*(1-.45*ten*(1-pulse))[:,None]
    return L*.05

def bells(BE):
    buf=np.zeros((N,2))
    for k,(t,n,v) in enumerate(BE):
        L=int(5*SR); tt=np.arange(L)/SR; f=hz(n); y=sum(a*np.sin(2*np.pi*f*h*tt)*np.exp(-tt/d) for h,a,d in((1,1,1.5),(2.0,.25,.9),(2.76,.16,.5),(5.4,.05,.18)))
        y*=np.minimum(1,tt/.006); y[-4800:]*=np.linspace(1,0,4800); add(buf,t,pan(y*v*.03,(-.45,.4,.15)[k%3]))
    return buf

def noise(r,shape): # 원형 소음: 주파수 영역에서 만들어 이음새가 없다
    f=np.fft.rfftfreq(N,1/SR); X=(r.normal(size=len(f))+1j*r.normal(size=len(f)))*shape(np.maximum(f,1)); x=np.fft.irfft(X,N); return x/x.std()
bp=lambda f,lo,hi,o=2:1/np.sqrt(1+(lo/f)**(2*o))/np.sqrt(1+(f/hi)**(2*o))
def rain():
    r=np.random.default_rng(51); out=np.zeros((N,2)); dens=cyc(r,14,.8,1.12)
    near=lambda f:bp(f,900,7500)*(f/1000)**-.55; far=lambda f:bp(f,180,1100)*(f/300)**-.5
    c,d=noise(r,near),noise(r,far)
    for k in(0,1): out[:,k]=(.55*c+.83*noise(r,near))*.020*dens+(.6*d+.8*noise(r,far))*.016
    for kind,rate in(('tick',26),('drop',3.2)): # 아스팔트에 튀는 비, 물웅덩이와 처마의 물방울
        for _ in range(int(T*rate)):
            t=r.uniform(0,T); p=r.uniform(-.95,.95); a=r.lognormal(-1,.6)
            if kind=='tick': L=int(.012*SR); y=r.normal(size=L)*np.exp(-np.arange(L)/SR/r.uniform(.0008,.003)); y=np.convolve(y,np.ones(4)/4,'same')*.035*a
            else:
                L=int(.09*SR); tt=np.arange(L)/SR; f0=r.uniform(650,2400); y=np.sin(2*np.pi*(f0*tt+f0*2.2*tt**2))*np.exp(-tt/r.uniform(.008,.022))*np.minimum(1,tt/.001)*.016*a
            add(out,t,pan(y,p))
    return out
def wind():
    r=np.random.default_rng(77); out=np.zeros((N,2))
    for lo,hi,a in((90,220,.6),(220,420,.45),(430,760,.18)):
        for k in(0,1): out[:,k]+=noise(r,lambda f:bp(f,lo,hi,3))*a*cyc(r,11,.1,1)**1.6
    return out*.012

def ir(seed,rt,pre,dark,size):
    r=np.random.default_rng(seed); L=int(size*SR); t=np.arange(L)/SR; out=np.zeros((L,2))
    for lo,hi,mul in((60,250,1.15),(250,1000,1.0),(1000,3000,.72),(3000,8000,.4)):
        sos=ss.butter(2,[lo,hi],'band',fs=SR,output='sos'); g=1 if hi<=1000 else dark if hi<=3000 else dark**2
        out+=ss.sosfilt(sos,r.normal(size=(L,2)),axis=0)*(np.exp(-6.91*t/(rt*mul))*np.minimum(1,t/.03))[:,None]*g
    out=np.vstack([np.zeros((int(pre*SR),2)),out]); return out/np.sqrt((out**2).sum()/2)
def city(): # 빈 건물 사이를 돌아오는 늦은 메아리
    x=np.zeros((int(7.5*SR),2)); h=ir(9,3.2,0,.5,4)
    for d,g,p in((.31,.6,-.8),(.53,.5,.75),(.87,.4,-.4),(1.31,.28,.6),(1.9,.18,-.7)): i=int(d*SR); x[i:i+len(h)]+=h[:len(x)-i]*g*np.array([1-p,1+p])/2
    return x/np.sqrt((x**2).sum()/2)
def conv(x,h): H=np.zeros((N,2)); H[:len(h)]=h; return np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(H,axis=0),N,axis=0)
def eq(x,fn): f=np.maximum(np.fft.rfftfreq(N,1/SR),1); return np.fft.irfft(np.fft.rfft(x,axis=0)*fn(f)[:,None],N,axis=0)
