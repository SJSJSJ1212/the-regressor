from theme import *
import scipy.fft as sf_
def job(a):
    k,P,CE,ST,PAD,BE=a
    return {'piano':lambda:piano(P),'cello':lambda:fluid(CE,42,'cello'),'strings':lambda:fluid(ST,49,'strings'),'pad':lambda:synthpad(PAD),
            'drone':drone,'bell':lambda:bells(BE),'rain':rain,'wind':wind}[k]()
KEYS=['rain','piano','pad','strings','cello','drone','bell','wind']
def lufs(x,tag='m'):
    sf.write(OUT+f'/_{tag}.wav',x,SR,subtype='FLOAT'); o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',OUT+f'/_{tag}.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[1]
    g=lambda s:float(o.split(s)[1].split()[0]); return g('I:'),g('LRA:'),g('Peak:')
# 악기별 크기 목표(LUFS, 피아노 기준 상대값)와 잔향 보내기
REL=dict(piano=0,strings=-8,cello=-8,pad=-11,drone=-12.5,bell=-17,rain=-12.5,wind=-19.5)
SEND=dict(piano=(.42,.2),strings=(.5,.2),cello=(.35,.1),pad=(.4,.1),drone=(0,0),bell=(.9,.5),rain=(0,.12),wind=(.2,.2))
def post(k):
    hall,cty=ir(5,4.2,.035,.55,6).astype('f4'),city().astype('f4'); x=np.load(f'{OUT}/{k}.npy')
    lo,hi={'strings':(140,2400),'cello':(55,1800)}.get(k,(0,0)); a,bb=SEND[k]
    f=np.maximum(np.fft.rfftfreq(N,1/SR),1).astype('f4'); X=sf_.rfft(x,axis=0)
    if hi: X*=bp(f,lo,hi,1)[:,None]
    if k!='drone': X*=(1/np.sqrt(1+(35/f)**4))[:,None]
    M=X.mean(1,keepdims=True); X=M+(X-M)*((f/180)**2/(1+(f/180)**2))[:,None] # 낮은 소리는 가운데로
    G=1
    for h,w in((hall,a),(cty,bb)):
        if w: G=G+sf_.rfft(h,N,axis=0)*w
    y=sf_.irfft(X*G,N,axis=0); M=y.mean(1,keepdims=True); y=M+(y-M)*(.6 if k=='piano' else .78); y=y*db(-20+REL[k]-lufs(y,k)[0]); np.save(f'{OUT}/w_{k}.npy',y.astype('f4')); return y
if __name__=='__main__':
    S=score(); json.dump(dict(piano=S[0]),open(OUT+'/score.json','w'))
    want=sys.argv[1:] or KEYS
    with ProcessPoolExecutor(3) as ex:
        for k,x in zip(want,ex.map(job,[(k,*S) for k in want])): np.save(f'{OUT}/{k}.npy',x.astype('f4'))
    dry={}
    with ProcessPoolExecutor(4) as ex:
        for k,y in zip(KEYS,ex.map(post,KEYS)): dry[k]=y
    mus=sum(dry[k] for k in KEYS if k not in('rain','wind')); amb=dry['rain']+dry['wind']; mix=mus+amb
    I,L,P=lufs(mix); g=db(-18-I)
    if P+20*np.log10(g)>-1.5: g=db(-1.5-P)
    for n,x in(('mix',mix),('music',mus),('ambience',amb)): sf.write(f'{OUT}/{n}.wav',x*g,SR,subtype='PCM_24')
    print('mix LUFS/LRA/TP before gain',I,L,P,'gain dB',20*np.log10(g))
