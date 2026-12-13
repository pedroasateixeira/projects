import numpy as np, json, subprocess, soundfile as sf, wave, os
SR=44100; DUR=30.0; N=int(SR*DUR)
TLJ=json.load(open('timeline.json')); rng=np.random.default_rng(11)
TTS='/tmp/claude-0/s/396794597719/scratchpad/tts/'
def hz(m): return 440*2**((m-69)/12)
def mono(): return np.zeros(N)
def put(buf,sig,t0,g=1.0):
    i=int(t0*SR); n=min(len(sig),N-i)
    if n>0: buf[i:i+n]+=sig[:n]*g
def lp(x,c):
    y=np.empty_like(x); a=0.0
    for i in range(len(x)): a+=c*(x[i]-a); y[i]=a
    return y
# ---------------- VOZ
V=mono()
for i,l in enumerate(TLJ['lines'],1):
    s,sr=sf.read(TTS+f'l{i}.wav'); 
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',TTS+f'l{i}.wav','-ar',str(SR),'-ac','1',f'/tmp/v{i}.wav'],check=True)
    s,_=sf.read(f'/tmp/v{i}.wav'); put(V,s,l['start'])
sf.write('voz_bruta.wav',V,SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','voz_bruta.wav','-af',
 'highpass=f=100,acompressor=threshold=-22dB:ratio=3.5:attack=4:release=90:makeup=5,equalizer=f=3200:t=q:w=1.1:g=2.5,equalizer=f=220:t=q:w=1:g=1.5,alimiter=limit=0.9',
 'voz.wav'],check=True)
V,_=sf.read('voz.wav')
# envelope da voz para o "ducking"
e=np.abs(V); k=int(SR*0.12); env=np.convolve(e,np.ones(k)/k,mode='same'); env=np.clip(env/0.08,0,1)
env=np.convolve(env,np.ones(int(SR*.15))/int(SR*.15),mode='same')
duck=1-0.62*env
# ---------------- MÚSICA (120 bpm, Dó maior, animada)
M=mono(); B=0.5
chords=[[48,55,60,64],[43,55,59,62],[45,52,57,60],[41,53,57,60]]; roots=[36,31,33,29]
for bar in range(15):
    t0=bar*2.0; ch=chords[bar%4]; full=t0>=4.5
    d=2.1; n=int(SR*d); t=np.arange(n)/SR; en=np.minimum(1,t/.25)*np.minimum(1,(d-t)/.4)
    for m in ch:
        for det in (-.07,.07):
            f=hz(m)*2**(det/12); put(M,(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*en,t0,.03)
    if full or bar>=1:
        for j in range(4):
            tb=t0+j*B; nn=int(SR*.42); tt=np.arange(nn)/SR; f=hz(roots[bar%4])
            if not full: continue
            s=(np.sin(2*np.pi*f*tt)+.4*np.sin(4*np.pi*f*tt))*np.exp(-tt*5)*np.minimum(1,tt/.01); put(M,s,tb+(0 if j%2==0 else .25),.16)
    if full:
        for j in range(8):
            tb=t0+j*.25
            if tb>29.3: continue
            m=ch[[0,1,2,3,2,1,3,2][j]]+12; nn=int(SR*.6); tt=np.arange(nn)/SR; f=hz(m)
            s=(np.sin(2*np.pi*f*tt)+.5*np.sin(2*np.pi*3*f*tt)*np.exp(-tt*14)+.25*np.sin(2*np.pi*4*f*tt)*np.exp(-tt*20))*np.exp(-tt*8)
            put(M,s,tb,.085 if j%2==0 else .06)
def kick(t0,g=.5):
    n=int(SR*.3); t=np.arange(n)/SR; f=48+110*np.exp(-t*30); ph=2*np.pi*np.cumsum(f)/SR; put(M,np.sin(ph)*np.exp(-t*10),t0,g)
def clap(t0,g=.18):
    n=int(SR*.14); x=rng.standard_normal(n); x=np.diff(x,prepend=0); t=np.arange(n)/SR; put(M,x*np.exp(-t*30),t0,g)
def hat(t0,g=.05):
    n=int(SR*.05); x=np.diff(rng.standard_normal(n),prepend=0); put(M,x*np.exp(-np.arange(n)/SR*90),t0,g)
for b in np.arange(2.0,29.5,B): kick(b,.4 if b<4.5 else .5)
for b in np.arange(5.0,29.5,1.0): clap(b)
for b in np.arange(4.5,29.5,.25): hat(b,.045 if (b*4)%2==0 else .03)
# ---------------- EFEITOS
S=mono()
def pop(t0,f0=520,g=.4):
    n=int(SR*.12); t=np.arange(n)/SR; f=f0+500*np.minimum(1,t/.05); ph=2*np.pi*np.cumsum(f)/SR; put(S,np.sin(ph)*np.exp(-t*30),t0,g)
def whoosh(t0,d=.4,g=.3):
    n=int(SR*d); x=rng.standard_normal(n); y=lp(x,.08); t=np.arange(n)/SR; put(S,y*np.sin(np.pi*t/d)**1.5*4,t0-d*.5,g)
def boom(t0,g=.5):
    n=int(SR*1.0); t=np.arange(n)/SR; f=36+70*np.exp(-t*12); ph=2*np.pi*np.cumsum(f)/SR; put(S,np.sin(ph)*np.exp(-t*3.5),t0,g)
def tap(t0): n=int(SR*.03); put(S,np.sin(2*np.pi*1400*np.arange(n)/SR)*np.exp(-np.arange(n)/SR*150),t0,.3)
def ding(t0,g=.3):
    n=int(SR*.9); t=np.arange(n)/SR
    put(S,(np.sin(2*np.pi*1568*t)+.6*np.sin(2*np.pi*2093*t)+.3*np.sin(2*np.pi*3136*t))*np.exp(-t*5),t0,g)
def bell(t0,m,g=.18):
    n=int(SR*1.2); t=np.arange(n)/SR; f=hz(m); put(S,(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*2.76*f*t)*np.exp(-t*4))*np.exp(-t*3.5),t0,g)
def tada(t0):
    for i,m in enumerate([72,76,79,84]): bell(t0+i*.07,m,.2)
    for i in range(10): bell(t0+.3+i*.05,88+(i%4)*2,.05)
def confetti(t0):
    n=int(SR*.35); x=np.diff(rng.standard_normal(n),prepend=0); put(S,x*np.exp(-np.arange(n)/SR*8),t0,.3)
    for i in range(18): m=int(SR*.012); put(S,np.diff(rng.standard_normal(m),prepend=0)*np.exp(-np.arange(m)/SR*300),t0+.1+rng.random()*.9,.15)
def trombone(t0):
    notes=[(0,.42,57),(.5,.42,56),(1.0,.42,55),(1.5,1.1,54)]
    for a,d,m in notes:
        n=int(SR*d); t=np.arange(n)/SR; f=hz(m)*(1-(0.035*(t/d)**2 if a==1.5 else 0))*(1+.012*np.sin(2*np.pi*6*t)); ph=2*np.pi*np.cumsum(f)/SR
        saw=2*((ph/(2*np.pi))%1)-1; saw=lp(saw,.16); put(S,saw*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.08),t0+a,.3)
fx={'pop':lambda t:pop(t,520+60*rng.integers(0,4)),'whoosh':whoosh,'boom':boom,'tap':tap,'ding':ding,'tada':tada,'confetti':confetti,'trombone':trombone,'chime':lambda t:[bell(t+i*.11,m,.14) for i,m in enumerate([84,88,91,96])]}
for name,t in TLJ['sfx']: fx[name](t)
# ---------------- MIX
fade=np.ones(N); fi=int(SR*.3); fade[:fi]=np.linspace(0,1,fi); fo=int(SR*1.2); fade[-fo:]=np.linspace(1,0,fo)**1.5
Vp=np.zeros(N); Vp[:min(N,len(V))]=V[:N]
mix=Vp*1.0+M*duck*1.0+S*0.55*(1-0.25*env)
mix*=fade; mix=np.tanh(mix*1.25)/np.tanh(1.25); mix/=np.max(np.abs(mix)); mix*=.9
sf.write('mix.wav',mix,SR); print('mix ok',len(mix)/SR)
