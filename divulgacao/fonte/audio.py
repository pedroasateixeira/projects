import numpy as np, wave
SR=44100; DUR=15.0; N=int(SR*DUR)
rng=np.random.default_rng(7)
L=np.zeros(N); R=np.zeros(N)
def tt(d): return np.arange(int(SR*d))/SR
def add(sig,t0,pan=0.0,g=1.0):
    i=int(t0*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n]+=sig[:n]*g*(1-max(0,pan)); R[i:i+n]+=sig[:n]*g*(1+min(0,pan))
def hz(m): return 440*2**((m-69)/12)
def env(n,a,d,s=0.0,curve=3):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*np.exp(-t*curve/max(d,1e-3)); return e
# --- pad (acordes de 2 s: Am F C G ...)
chords=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]]
for k in range(8):
    t0=k*2.0; ch=chords[k%4]; d=2.6
    n=int(SR*d); t=np.arange(n)/SR
    e=np.minimum(1,t/0.5)*np.minimum(1,(d-t)/0.9)
    for m in ch:
        for det in (-0.12,0.12):
            f=hz(m)*2**(det/12*0.5)
            s=np.sin(2*np.pi*f*t)+0.35*np.sin(2*np.pi*2*f*t)+0.15*np.sin(2*np.pi*3*f*t)
            add(s*e*0.035,t0,pan=0.3*det*8)
# --- baixo
for k in range(8):
    m=chords[k%4][0]-12; d=2.0
    n=int(SR*d); t=np.arange(n)/SR
    s=np.sin(2*np.pi*hz(m)*t)*np.minimum(1,t/0.05)*np.minimum(1,(d-t)/0.3)
    g=0.0 if k<1 else 0.16
    add(s,k*2.0,g=g if k>=1 else 0.08)
# --- kick suave a cada tempo (0.5 s) de 2.5 a 12.5 e de 12.5 a 14.5 mais leve
def kick(t0,g=0.5):
    n=int(SR*0.35); t=np.arange(n)/SR
    f=45+95*np.exp(-t*28); ph=2*np.pi*np.cumsum(f)/SR
    add(np.sin(ph)*np.exp(-t*9),t0,g=g)
for b in np.arange(2.5,14.6,0.5):
    kick(b,0.42 if b<6 else 0.5)
# --- hi-hat em colcheias a partir de 6.0
def hat(t0,g=0.05):
    n=int(SR*0.06); x=rng.standard_normal(n); x=np.diff(x,prepend=0)
    add(x*np.exp(-np.arange(n)/SR*70),t0,pan=0.2,g=g)
for b in np.arange(6.25,14.6,0.5): hat(b,0.06)
for b in np.arange(6.0,14.6,0.5): hat(b,0.025)
# --- arpejo (pluck) a partir de 6.0
def pluck(m,t0,g=0.12,pan=0.0):
    n=int(SR*0.9); t=np.arange(n)/SR; f=hz(m)
    s=np.sin(2*np.pi*f*t)+0.5*np.sin(2*np.pi*2*f*t)*np.exp(-t*6)+0.2*np.sin(2*np.pi*3*f*t)*np.exp(-t*10)
    add(s*np.exp(-t*4.5)*np.minimum(1,t/0.004),t0,pan=pan,g=g)
for k in range(8):
    ch=chords[k%4]
    for j in range(8):
        t0=k*2.0+j*0.25
        if t0<6.0 or t0>14.0: continue
        m=ch[[0,1,2,3,2,1,3,2][j]]+12
        pluck(m,t0,g=0.10 if j%2==0 else 0.07,pan=-0.3 if j%2 else 0.3)
# --- tiques nas pinturas piscando (2.5 - 4.5)
for i in range(8):
    t0=2.5+i*0.25; m=72+[0,2,4,7,9,12,14,16][i]
    pluck(m,t0,g=0.16,pan=0.0)
# --- riser 0.4-2.5 (ruído filtrado crescendo) e queda em 4.5
def riser(t0,d,g=0.25):
    n=int(SR*d); x=rng.standard_normal(n); t=np.arange(n)/SR
    # filtro passa-baixa móvel simples com corte subindo
    y=np.zeros(n); a=0.0
    for i in range(n):
        c=0.01+0.6*(i/n)**2; a+=c*(x[i]-a); y[i]=x[i]-a if False else a
    e=(t/d)**2
    add(y*e*3.0,t0,g=g)
riser(0.5,2.0,0.22)
# tom ascendente de tensão
n=int(SR*2.0); t=np.arange(n)/SR; f=220*2**(t/2.0*1.5); ph=2*np.pi*np.cumsum(f)/SR
add(np.sin(ph)*(t/2.0)**2*0.05,0.5)
# impacto em 2.5, 6.0, 12.5
def boom(t0,g=0.6,d=1.4):
    n=int(SR*d); t=np.arange(n)/SR
    f=38+80*np.exp(-t*14); ph=2*np.pi*np.cumsum(f)/SR
    add(np.sin(ph)*np.exp(-t*3.0),t0,g=g)
    x=rng.standard_normal(int(SR*0.8)); x=np.diff(x,prepend=0)
    add(x*np.exp(-np.arange(len(x))/SR*7),t0,g=g*0.35)
boom(2.5,0.7); boom(6.0,0.8,1.8); boom(12.5,0.7,1.6)
# whoosh em 5.7-6.0 e 9.3-9.5
def whoosh(t0,d,g=0.25):
    n=int(SR*d); x=rng.standard_normal(n); t=np.arange(n)/SR
    y=np.zeros(n); a=0.0
    for i in range(n):
        c=0.02+0.5*np.sin(np.pi*i/n)**2; a+=c*(x[i]-a); y[i]=a
    add(y*np.sin(np.pi*t/d)*3.0,t0,g=g)
whoosh(5.65,0.5,0.35); whoosh(9.2,0.45,0.25); whoosh(12.2,0.5,0.3)
# sino final
for m,dt in ((81,0.0),(88,0.12),(93,0.26)):
    pluck(m,12.55+dt,g=0.12,pan=0.1)
# queda no silêncio da virada 4.5-6.0 (reduz pad)
# --- master
mix=np.stack([L,R],1)
# sidechain simples nos kicks: nada; faixas de pad ficam baixas
fade=np.ones(N); fi=int(SR*0.4); fade[:fi]=np.linspace(0,1,fi); fo=int(SR*1.0); fade[-fo:]=np.linspace(1,0,fo)**1.5
mix*=fade[:,None]
mix=np.tanh(mix*1.4)/np.tanh(1.4)
mix/=np.max(np.abs(mix)); mix*=0.89
pcm=(mix*32767).astype('<i2')
with wave.open('trilha.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok')
