#!/usr/bin/env python3
"""Gera as telas da jornada do usuário (SVG, 390 x 844) e o quadro completo.
Os SVGs podem ser arrastados para o Figma (o texto continua editável).
Uso:  python3 build.py   (precisa de assets/ com data.json, logos e estudos)"""
import base64, json, os, html
from itertools import count

HERE=os.path.dirname(os.path.abspath(__file__)); A=HERE+'/assets/'
D=json.load(open(A+'data.json',encoding='utf-8'))
VERDE,PRETO,BEGE,VINHO,SALVIA,ROSA,OURO="#14251F","#171B18","#E9E0CF","#6E2438","#879487","#D38B9B","#B89A5A"
SERIF="Cormorant Garamond, Georgia, serif"; UI="Manrope, Helvetica, Arial, sans-serif"
W_,H_=390,844
_b64={}
def b64(name,mime):
    k=name
    if k not in _b64: _b64[k]="data:%s;base64,%s"%(mime,base64.b64encode(open(A+name,'rb').read()).decode())
    return _b64[k]
def art(id): return b64(id+'.jpg','image/jpeg')
def logo(c): return b64('logo-%s.png'%c,'image/png')
uid=count(1)

ICONS={
 'home':'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
 'clock':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
 'people':'<circle cx="9" cy="8" r="3"/><path d="M3 19c.4-3.2 2.8-5 6-5s5.6 1.8 6 5"/><path d="M16 5.4a3 3 0 0 1 0 5.6M18 14.4c1.8.6 2.8 2 3 4.6"/>',
 'grid':'<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
 'bookmark':'<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/>',
 'search':'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
 'gear':'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 'share':'<circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="m8 11 8-4M8 13l8 4"/>',
 'story':'<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><circle cx="12" cy="12" r="3.2"/><path d="M10 5.5h4"/>',
 'back':'<path d="m15 5-7 7 7 7"/>',
 'chev':'<path d="m9 5 7 7-7 7"/>',
 'check':'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 'user':'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.6-3.6 3.5-5.5 7-5.5s6.4 1.9 7 5.5"/>',
 'bell':'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
 'link':'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 'copy':'<rect x="8" y="8" width="12" height="12" rx="1.8"/><path d="M16 8V5.8A1.8 1.8 0 0 0 14.2 4H5.8A1.8 1.8 0 0 0 4 5.8v8.4A1.8 1.8 0 0 0 5.8 16H8"/>',
 'out':'<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9"/>',
 'download':'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>',
 'star':'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/>',
}

class F:
    def __init__(s,name,title,bg=VERDE,w=W_,h=H_):
        s.name,s.title,s.bg,s.w,s.h=name,title,bg,w,h; s.el=[]; s.defs=[]
    def add(s,x): s.el.append(x); return s
    def rect(s,x,y,w,h,fill=None,rx=0,stroke=None,sw=1,op=None,so=None):
        a=f'<rect x="{x}" y="{y}" width="{w}" height="{h}"'+(f' rx="{rx}"' if rx else '')
        a+=f' fill="{fill}"' if fill else ' fill="none"'
        if op is not None: a+=f' fill-opacity="{op}"'
        if stroke: a+=f' stroke="{stroke}" stroke-width="{sw}"'+(f' stroke-opacity="{so}"' if so is not None else '')
        return s.add(a+'/>')
    def line(s,x1,y1,x2,y2,c=BEGE,sw=1,op=1): return s.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{sw}" stroke-opacity="{op}"/>')
    def circle(s,cx,cy,r,fill=None,stroke=None,sw=1,op=None):
        a=f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill or "none"}"'+(f' fill-opacity="{op}"' if op is not None else '')
        if stroke: a+=f' stroke="{stroke}" stroke-width="{sw}"'
        return s.add(a+'/>')
    def text(s,x,y,t,size=14,fill=BEGE,font='ui',weight=400,italic=False,anchor='start',ls=0,op=None):
        fam=SERIF if font=='serif' else UI
        a=f'<text x="{x}" y="{y}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}"'
        if italic: a+=' font-style="italic"'
        if anchor!='start': a+=f' text-anchor="{anchor}"'
        if ls: a+=f' letter-spacing="{ls}"'
        if op is not None: a+=f' fill-opacity="{op}"'
        return s.add(a+'>'+html.escape(t)+'</text>')
    def lines(s,x,y,ls,lh,**k):
        for i,t in enumerate(ls): s.text(x,y+i*lh,t,**k)
        return s
    def icon(s,name,x,y,size=24,c=BEGE,sw=1.6,fill=None):
        k=size/24
        return s.add(f'<g transform="translate({x} {y}) scale({k})" fill="{fill or "none"}" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{ICONS[name]}</g>')
    def img(s,x,y,w,h,href,rx=0):
        i=next(uid); cid=f'{s.name}-c{i}'
        s.defs.append(f'<clipPath id="{cid}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"/></clipPath>')
        return s.add(f'<image x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#{cid})" href="{href}"/>')
    def logo(s,x,y,w,c='bege'):
        h=round(w*608/687,1); return s.add(f'<image x="{x}" y="{y}" width="{w}" height="{h}" href="{logo(c)}"/>')
    def corners(s,x,y,w,h,c=VINHO,sw=2,L=44,o=10):   # grafismo: duas arestas em L (manual, p. 11)
        return s.add(f'<path d="M{x+w-L} {y-o}H{x+w+o}V{y+L}" fill="none" stroke="{c}" stroke-width="{sw}"/><path d="M{x-o} {y+h-L}V{y+h+o}H{x+L}" fill="none" stroke="{c}" stroke-width="{sw}"/>')
    def status(s,t="9:41",c=BEGE):
        s.text(28,32,t,15,c,weight=600)
        s.add(f'<g fill="{c}"><rect x="318" y="22" width="3" height="8" rx="1"/><rect x="323" y="19" width="3" height="11" rx="1"/><rect x="328" y="16" width="3" height="14" rx="1"/></g>')
        s.add(f'<rect x="340" y="18" width="24" height="12" rx="3.5" fill="none" stroke="{c}" stroke-opacity=".6"/><rect x="342" y="20" width="16" height="8" rx="2" fill="{c}"/>')
        return s
    def glass(s,x,y,w,h,rx):  # "vidro" estático: translúcido + borda suave
        return s.rect(x,y,w,h,BEGE,rx,BEGE,1,op=.10,so=.20)
    def card(s,x,y,w,h,rx=16): return s.rect(x,y,w,h,BEGE,rx,BEGE,1,op=.055,so=.12)
    def pill(s,x,y,w,h,label,sel=False,size=12):
        if sel: s.rect(x,y,w,h,VINHO,h/2)
        else: s.rect(x,y,w,h,None,h/2,BEGE,1,so=.28)
        return s.text(x+w/2,y+h/2+size*.36,label,size,BEGE,weight=600 if sel else 500,anchor='middle')
    def btn(s,x,y,w,h,label,kind='pri',size=15,icon=None):
        if kind=='pri': s.rect(x,y,w,h,VINHO,h/2)
        elif kind=='out': s.rect(x,y,w,h,None,h/2,BEGE,1,so=.35)
        else: s.rect(x,y,w,h,'#FFFFFF',h/2)
        col='#1F1F1F' if kind=='white' else BEGE
        tx=x+w/2+(12 if icon else 0)
        s.text(tx,y+h/2+size*.36,label,size,col,weight=600,anchor='middle')
        if icon: s.icon(icon,x+w/2-len(label)*3.9-18,y+h/2-10,20,col)
        return s
    def nav(s,sel):
        items=[('home','Hoje'),('clock','Épocas'),('people','Artistas'),('grid','Acervo'),('bookmark','Favoritas')]
        s.glass(16,722,358,68,34)
        w=358/5
        for i,(ic,lb) in enumerate(items):
            cx=16+w*i+w/2
            if lb==sel: s.rect(cx-31,729,62,54,VINHO,27)
            s.icon(ic,cx-10,735,20,BEGE,1.6)
            s.text(cx,775,lb,10.5,BEGE,weight=600 if lb==sel else 500,anchor='middle',op=1 if lb==sel else .78)
        s.rect(130,820,130,5,BEGE,2.5,op=.55)   # indicador de gesto
        return s
    def header(s,title,sub=None,avatar=True):
        s.text(24,96,title,36,BEGE,'serif',500)
        if sub: s.text(24,122,sub,14,SALVIA)
        if avatar: s.avatar(342,70,18)
        return s
    def avatar(s,cx,cy,r,ch='P'):
        s.circle(cx,cy,r,VINHO); s.text(cx,cy+r*.36,ch,r*.95,BEGE,weight=600,anchor='middle'); return s
    def svg(s,x=0,y=0,standalone=True):
        body=''.join(s.el); d='<defs>'+''.join(s.defs)+'</defs>' if s.defs else ''
        inner=f'{d}<rect width="{s.w}" height="{s.h}" fill="{s.bg}"/>{body}'
        if standalone: return f'<svg xmlns="http://www.w3.org/2000/svg" width="{s.w}" height="{s.h}" viewBox="0 0 {s.w} {s.h}">{inner}</svg>'
        return f'<g id="{s.name}" transform="translate({x} {y})"><clipPath id="{s.name}-frame"><rect width="{s.w}" height="{s.h}" rx="28"/></clipPath><g clip-path="url(#{s.name}-frame)">{inner}</g></g>'

def work(id): return D['works'][id]
def per(id): return next(p for p in D['periods'] if p['id']==id)
def cardwork(f,x,y,w,id,saved=False,h=None):
    wk=work(id); h=h or round(w*0.9)
    f.img(x,y,w,h,art(id),12)
    if saved:
        f.circle(x+w-20,y+20,14,PRETO,op=.55); f.icon('bookmark',x+w-28,y+12,16,BEGE,1.5,fill=BEGE)
    t=wk['t'] if len(wk['t'])<=19 else wk['t'][:18].rstrip()+'…'
    f.text(x,y+h+22,t,16.5,BEGE,'serif',600)
    f.text(x,y+h+41,f"{wk['a'].split(' ')[-1] if len(wk['a'])>22 else wk['a']} · {wk['y'].replace('c. ','')[:9]}",11.5,SALVIA)
    return f

frames=[]
def new(name,title,**k):
    f=F(name,title,**k); frames.append(f); return f

# 1 ───── Boas-vindas
f=new('01-boas-vindas','Boas-vindas'); f.status()
f.logo(28,78,170)
f.text(28,282,'Uma obra',44,BEGE,'serif',500,True); f.text(28,326,'por dia.',44,BEGE,'serif',500,True)
f.text(28,358,'Arte, história e cultura no seu bolso.',15,SALVIA)
f.img(85,392,220,224,art('moca-perola'),6); f.corners(85,392,220,224)
f.rect(195-5,648,10,6,None); 
for i,c in enumerate([BEGE,BEGE,BEGE]): f.circle(173+i*22,646,4 if i else 5,c if i==0 else None,BEGE if i else None,1.2,op=1 if i==0 else None)
f.btn(28,690,334,56,'Começar'); f.text(195,778,'Já tenho conta',14,BEGE,weight=600,anchor='middle',op=.85); f.line(160,784,230,784,BEGE,1,.6)
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 2 ───── Login
f=new('02-login','Login'); f.status()
f.logo(28,70,120)
f.text(28,236,'Entre na sua',40,BEGE,'serif',500); f.text(28,280,'galeria',40,BEGE,'serif',500,True)
f.lines(28,318,['Guarde suas obras favoritas e veja','todas em qualquer aparelho.'],22,size=15,fill=SALVIA)
f.img(28,390,334,170,art('noite-estrelada'),14); f.corners(28,390,334,170)
f.btn(28,600,334,56,'Entrar com Google','white')
f.add('<g transform="translate(96 616) scale(.5)"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></g>' )
f.text(195,700,'Continuar sem entrar',14,BEGE,weight=600,anchor='middle',op=.9); f.line(120,706,270,706,BEGE,1,.6)
f.lines(195,750,['Guardamos apenas as suas obras favoritas.'],18,size=12,fill=SALVIA,anchor='middle')
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 3 ───── Hoje
def hoje(f):
    f.status(); f.logo(24,50,116); f.avatar(342,104,22)
    f.text(24,196,'OBRA DO DIA  ·  QUINTA-FEIRA, 10 DE DEZEMBRO',10.5,SALVIA,weight=600,ls=1.4)
    f.img(24,212,342,310,art('moca-perola'),6); f.corners(24,212,342,310)
    f.text(24,566,'Moça com Brinco de Pérola',31,BEGE,'serif',500)
    f.text(24,592,'Johannes Vermeer · c. 1665 · Barroco',13.5,SALVIA)
    f.rect(24,610,150,30,None,15,OURO,1,so=.7); f.circle(42,625,4,OURO); f.text(54,629.5,'3º dia da sequência',11.5,BEGE,weight=600)
    f.btn(24,654,194,48,'Guardar obra','pri',14,'bookmark')
    f.rect(228,654,48,48,None,24,BEGE,1,so=.35); f.icon('share',240,666,24)
    f.rect(284,654,48,48,None,24,BEGE,1,so=.35); f.icon('story',296,666,24)
    return f
f=new('03-hoje','Hoje'); hoje(f); f.nav('Hoje')

# 4 ───── Obra
f=new('04-obra','Obra (ficha)'); f.status()
f.rect(20,54,44,44,None,22,BEGE,1,so=.25); f.icon('back',30,64,24)
f.rect(276,54,44,44,None,22,BEGE,1,so=.25); f.icon('bookmark',286,64,24)
f.rect(326,54,44,44,None,22,BEGE,1,so=.25); f.icon('share',336,64,24)
f.img(24,116,342,262,art('noite-estrelada'),6); f.corners(24,116,342,262)
f.text(24,424,'A Noite Estrelada',32,BEGE,'serif',500); f.text(24,448,'Vincent van Gogh · 1889',13.5,SALVIA)
f.pill(24,462,128,28,'Pós-impressionismo',True,11.5); f.pill(160,462,76,28,'Paisagem',False,11.5)
f.line(24,508,366,508,BEGE,1,.14)
for i,(k,v) in enumerate([('DATA','1889'),('TÉCNICA','Óleo sobre tela'),('ONDE ESTÁ','MoMA, Nova York')]):
    f.text(24,534+i*28,k,10,SALVIA,weight=600,ls=1.2); f.text(110,534+i*28,v,13.5,BEGE)
f.text(24,636,'SOBRE A OBRA',10,SALVIA,weight=600,ls=1.4)
f.lines(24,660,[ 'Vista do quarto do hospital de Saint-Rémy:','um céu em movimento sobre uma pequena vila,','com o cipreste escuro subindo como uma chama.'],21,size=17,fill=BEGE,font='serif',italic=True)
# barra de ações
f.glass(16,722,358,68,34)
f.rect(26,732,164,48,VINHO,24); f.icon('bookmark',44,744,24); f.text(76,761,'Guardar obra',13.5,BEGE,weight=600)
f.rect(198,732,82,48,None,24,BEGE,1,so=.3); f.icon('share',218,744,24); f.text(258,761,'Enviar',0.1,BEGE)
f.rect(288,732,76,48,None,24,BEGE,1,so=.3); f.icon('story',314,744,24)
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 5 ───── Quiz
f=new('05-quiz','Quiz'); f.status(); f.avatar(342,70,18)
f.text(24,96,'Teste seu olhar',34,BEGE,'serif',500); f.text(24,120,'Pergunta 2 de 3',13,SALVIA)
for i in range(3): f.rect(24+i*116,136,108,4,BEGE if i<2 else None,2,BEGE,0,op=.9 if i<2 else .2)
f.rect(24+2*116,136,108,4,BEGE,2,op=.2)
f.img(24,158,342,170,art('grande-jatte'),12); f.corners(24,158,342,170)
f.text(24,372,'De qual época é esta obra?',24,BEGE,'serif',500)
opts=[('Barroco',0),('Pós-impressionismo',1),('Modernismo',0),('Rococó',0)]
for i,(o,ok) in enumerate(opts):
    y=392+i*58
    if ok:
        f.rect(24,y,342,50,SALVIA,14,SALVIA,1.5,op=.18); f.text(44,y+30,o,15,BEGE,weight=600); f.icon('check',334,y+13,24,BEGE,2); 
    else: f.card(24,y,342,50,14); f.text(44,y+30,o,15,BEGE,weight=500)
f.text(24,634,'Correto.',13,BEGE,weight=700)
f.lines(24,654,['Seurat pintou com pontinhos de cor pura que se','misturam no olho de quem vê.'],19,size=13.5,fill=SALVIA)
f.btn(24,676,342,0.1,'', 'pri')  # (reservado)
frames[-1].el.pop(); frames[-1].el.pop()
f.btn(24,728,342,54,'Próxima pergunta')
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 6 ───── Épocas
f=new('06-epocas','Épocas'); f.status(); f.header('Épocas','Onze salas, de 1150 até hoje.')
f.rect(24,138,342,36,BEGE,18,op=.07); f.rect(26,140,168,32,VINHO,16); f.text(110,161,'Linha do tempo',12.5,BEGE,weight=600,anchor='middle'); f.text(280,161,'Lista',12.5,BEGE,weight=500,anchor='middle',op=.8)
f.line(42,198,42,716,BEGE,1,.2)
for i,p in enumerate(D['periods'][:5]):
    y=196+i*104
    f.circle(42,y+34,8,p['wall'],BEGE,1.5)
    f.card(66,y,300,92,16)
    f.rect(66,y,6,92,p['wall'],3)
    f.text(86,y+34,p['name'],25,BEGE,'serif',500); f.text(86,y+56,p['label'],11.5,SALVIA)
    f.text(86,y+78,f"{p['n']} obras",11.5,BEGE,weight=600,op=.9); f.icon('chev',336,y+34,22,BEGE,1.6)
f.nav('Épocas')

# 7 ───── Artistas
f=new('07-artistas','Artistas'); f.status(); f.header('Artistas','Em ordem cronológica.')
f.rect(24,138,342,48,BEGE,24,BEGE,1,op=.06,so=.18); f.icon('search',40,150,24,SALVIA); f.text(76,167,'Buscar artista',14.5,SALVIA)
for i,a in enumerate(D['artists'][:6]):
    y=206+i*84
    f.card(24,y,342,74,16)
    init=''.join(w[0] for w in a['name'].split()[:2]).upper()
    f.circle(62,y+37,22,BEGE,op=.1); f.text(62,y+43,init,15,BEGE,'serif',600,anchor='middle')
    f.text(96,y+32,a['name'][:26],18.5,BEGE,'serif',600); f.text(96,y+52,f"{a['nat'].capitalize()} · {a['life']}"[:36],11.5,SALVIA)
    f.text(346,y+37,str(a['n']),12,BEGE,weight=600,anchor='end',op=.85); f.text(346,y+52,'obras',10,SALVIA,anchor='end')
f.nav('Artistas')

# 8 ───── Acervo
f=new('08-acervo','Acervo'); f.status(); f.header('Acervo',f"{D['total']} obras para explorar.")
f.rect(24,138,342,48,BEGE,24,BEGE,1,op=.06,so=.18); f.icon('search',40,150,24,SALVIA); f.text(76,167,'Obra, artista ou museu',14.5,SALVIA)
for x,w,l,s in [(24,64,'Todas',1),(96,76,'Retrato',0),(180,80,'Paisagem',0),(268,88,'Mitologia',0)]: f.pill(x,200,w,32,l,bool(s),12.5)
f.text(24,262,'187 obras',12,SALVIA,weight=600)
ids=['nascimento-venus','ronda-noturna','leiteira','o-grito']
for i,id in enumerate(ids):
    cardwork(f,24+(i%2)*177,276+(i//2)*218,165,id,h=140 if i%2==0 else 140)
f.nav('Acervo')

# 9 ───── Favoritas (com obras) e vazio
f=new('09-favoritas','Favoritas'); f.status(); f.header('Favoritas','4 obras guardadas.')
ids=['moca-perola','noite-estrelada','mona-lisa','criacao-adao']
for i,id in enumerate(ids): cardwork(f,24+(i%2)*177,152+(i//2)*226,165,id,True,148)
f.card(24,612,342,64,16); f.icon('user',40,628,22,SALVIA); f.lines(74,641,['Suas favoritas ficam na sua conta e','neste aparelho.'],17,size=12,fill=SALVIA)
f.nav('Favoritas')
f=new('09b-favoritas-vazio','Favoritas (vazio)'); f.status(); f.header('Favoritas','Nenhuma obra guardada ainda.')
f.rect(135,250,120,120,None,60,BEGE,1.2,so=.25); f.icon('bookmark',171,286,48,BEGE,1.4)
f.text(195,430,'Nenhuma obra guardada ainda',24,BEGE,'serif',500,anchor='middle')
f.lines(195,462,['Toque em “Guardar obra” na ficha de uma','obra e ela aparece aqui.'],21,size=14,fill=SALVIA,anchor='middle')
f.btn(95,520,200,50,'Explorar o acervo','out',14); f.nav('Favoritas')

# 10 ───── Perfil
f=new('10-perfil','Perfil (tela do usuário)'); f.status()
f.rect(20,54,44,44,None,22,BEGE,1,so=.25); f.icon('back',30,64,24)
f.circle(195,168,48,VINHO); f.text(195,184,'P',46,BEGE,'serif',600,anchor='middle')
f.text(195,252,'Pedro',30,BEGE,'serif',500,anchor='middle'); f.text(195,276,'nome@email.com',13.5,SALVIA,anchor='middle')
for i,(n,l) in enumerate([('12','obras guardadas'),('7','dias seguidos'),('4','salas visitadas')]):
    x=24+i*116; f.card(x,308,108,78,16); f.text(x+54,342,n,28,BEGE,'serif',600,anchor='middle'); f.text(x+54,366,l,10.5,SALVIA,anchor='middle')
rows=[('star','Obras favoritas','12'),('gear','Configurações',''),('bell','Lembrete diário','08:00'),('share','Compartilhar o app',''),('out','Sair','')]
for i,(ic,l,r) in enumerate(rows):
    y=412+i*62; f.card(24,y,342,54,14); f.icon(ic,42,y+15,24,SALVIA if ic!='out' else ROSA); f.text(80,y+33,l,15,BEGE if ic!='out' else ROSA,weight=500)
    if r: f.text(332,y+33,r,12.5,SALVIA,weight=600,anchor='end')
    f.icon('chev',338,y+16,22,SALVIA,1.5)
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 11 ───── Menu do perfil (sobre Hoje)
f=new('11-menu-perfil','Menu do perfil'); hoje(f); f.rect(0,0,W_,H_,PRETO,op=.55)
f.rect(74,132,292,262,'#1B2F28',20,BEGE,1,so=.2)
f.circle(110,172,22,VINHO); f.text(110,179,'P',20,BEGE,weight=600,anchor='middle'); f.text(144,168,'Pedro',15.5,BEGE,weight=700); f.text(144,187,'nome@email.com',12,SALVIA)
f.line(90,214,350,214,BEGE,1,.14)
for i,(ic,l,r) in enumerate([('star','Obras favoritas','12'),('gear','Configurações',''),('out','Sair','')]):
    y=228+i*52; f.icon(ic,92,y+10,22,SALVIA if ic!='out' else ROSA); f.text(128,y+27,l,14.5,BEGE if ic!='out' else ROSA,weight=500)
    if r: f.rect(318,y+12,32,24,BEGE,12,op=.1); f.text(334,y+29,r,12,BEGE,weight=600,anchor='middle')
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 12 ───── Ajustes
f=new('12-ajustes','Ajustes'); f.status()
f.rect(20,54,44,44,None,22,BEGE,1,so=.25); f.icon('back',30,64,24)
f.text(24,152,'Ajustes',36,BEGE,'serif',500)
f.card(24,176,342,168,18); f.text(44,210,'Lembrete diário',15,BEGE,weight=700)
f.rect(298,192,52,30,VINHO,15); f.circle(335,207,12,BEGE)
f.lines(44,236,['Ativo. O Chrome decide o minuto exato,','então o aviso pode chegar um pouco depois.'],19,size=12.5,fill=SALVIA)
f.line(44,282,346,282,BEGE,1,.12); f.text(44,316,'Horário do aviso',13,BEGE,weight=500); f.rect(262,296,84,36,None,10,BEGE,1,so=.3); f.text(290,319,'08:00',13.5,BEGE,weight=600,anchor='middle'); f.icon('chev',324,303,22,SALVIA,1.4)
f.card(24,360,342,132,18); f.text(44,394,'Backup das favoritas',15,BEGE,weight=700)
f.lines(44,418,['Salve suas favoritas em um arquivo para','levar a outro aparelho.'],19,size=12.5,fill=SALVIA)
f.btn(44,442,140,38,'Salvar arquivo','out',12.5); f.btn(194,442,152,38,'Importar arquivo','out',12.5)
f.card(24,508,342,138,18); f.text(44,542,'Conta',15,BEGE,weight=700)
f.avatar(64,586,20); f.text(98,582,'Pedro',15,BEGE,weight=600); f.text(98,601,'nome@email.com',12,SALVIA)
f.text(44,632,'Favoritas sincronizadas entre seus aparelhos.',12,SALVIA); 
f.btn(254,568,92,36,'Sair','out',12.5)
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 13 ───── Compartilhar (folha sobre a ficha)
f=new('13-compartilhar','Compartilhar'); f.status()
f.img(24,116,342,262,art('noite-estrelada'),6); f.text(24,424,'A Noite Estrelada',32,BEGE,'serif',500); f.text(24,448,'Vincent van Gogh · 1889',13.5,SALVIA)
f.rect(0,0,W_,H_,PRETO,op=.6)
f.rect(0,408,W_,436,'#1B2F28',28,BEGE,1,so=.14); f.rect(165,420,60,5,BEGE,2.5,op=.35)
f.text(24,466,'Compartilhar obra',22,BEGE,'serif',500)
f.img(24,486,56,56,art('noite-estrelada'),10); f.text(94,508,'A Noite Estrelada',17,BEGE,'serif',600); f.text(94,528,'Vincent van Gogh · 1889',12,SALVIA)
opts=[('story','Publicar no story','Imagem pronta com a obra, uma explicação e a marca',True),('share','Enviar para alguém','WhatsApp, mensagens e outros apps',False),('link','Copiar link','Abre direto nesta obra',False),('copy','Copiar ficha','Título, técnica e texto da obra',False)]
for i,(ic,t,s_,hl) in enumerate(opts):
    y=562+i*66
    if hl: f.rect(24,y,342,58,VINHO,16)
    else: f.card(24,y,342,58,16)
    f.icon(ic,42,y+17,24); f.text(80,y+26,t,14.5,BEGE,weight=700); f.text(80,y+44,s_,11,BEGE if hl else SALVIA,op=.85 if hl else None); f.icon('chev',338,y+18,22,BEGE,1.5)
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# 14 ───── Story: prévia
f=new('14-story-previa','Publicar no story'); f.status()
f.rect(0,0,W_,H_,PRETO,op=.45)
f.rect(0,96,W_,748,'#1B2F28',28,BEGE,1,so=.14); f.text(24,140,'Publicar no story',20,BEGE,weight=700); f.rect(322,116,44,44,None,22,BEGE,1,so=.3); f.icon('back',332,126,24)
f.add('<g transform="translate(332 126)"></g>')
STORY=A+'story-moca-perola.jpg'
sw_,sh_=297,528
if os.path.exists(STORY): f.img(46.5,172,sw_,sh_,b64('story-moca-perola.jpg','image/jpeg'),14)
f.text(195,732,'Toque em Compartilhar e escolha Stories no Instagram.',12.5,SALVIA,anchor='middle')
f.btn(24,746,200,52,'Compartilhar','pri',14,'share'); f.btn(234,746,132,52,'Salvar','out',14)
f.rect(130,826,130,5,BEGE,2.5,op=.55)

# 15 ───── Notificação (tela de bloqueio)
f=new('15-notificacao','Lembrete diário', bg=PRETO); 
f.text(195,150,'quinta-feira, 10 de dezembro',15,BEGE,anchor='middle',op=.8); f.text(195,236,'8:00',84,BEGE,weight=300,anchor='middle')
f.rect(16,300,358,120,BEGE,22,op=.12)
f.rect(32,316,34,34,VERDE,8); f.add(f'<image x="37" y="321" width="24" height="21" href="{logo("bege")}"/>')
f.text(76,330,'GALERIA DE BOLSO',10.5,BEGE,weight=700,ls=1,op=.75); f.text(350,330,'agora',11,BEGE,anchor='end',op=.6)
f.text(76,350,'Obra do dia: Moça com Brinco de Pérola',14,BEGE,weight=700)
f.lines(76,372,['Johannes Vermeer, c. 1665. Toque para conhecer','a história desta obra.'],18,size=12.5,fill=BEGE,op=.8)
f.text(195,430,'Sua obra de hoje está esperando por você.',12,SALVIA,anchor='middle',op=0.001)
f.rect(130,820,130,5,BEGE,2.5,op=.55)

# ── Quadro com todas as telas, na ordem da jornada
LAYOUT=[("1  ·  COMEÇAR",['01-boas-vindas','02-login','03-hoje']),
        ("2  ·  EXPLORAR",['04-obra','05-quiz','06-epocas','07-artistas','08-acervo']),
        ("3  ·  GUARDAR E COMPARTILHAR",['09-favoritas','09b-favoritas-vazio','13-compartilhar','14-story-previa']),
        ("4  ·  VOCÊ",['10-perfil','11-menu-perfil','12-ajustes','15-notificacao'])]
byname={f.name:f for f in frames}
os.makedirs(HERE+'/telas',exist_ok=True)
for f in frames: open(f'{HERE}/telas/{f.name}.svg','w',encoding='utf-8').write(f.svg())
GX,GY=80,150; CW,RH=W_+GX,H_+260
cols=max(len(r[1]) for r in LAYOUT); BW=cols*CW+GX; BH=len(LAYOUT)*RH+GY
parts=[f'<rect width="{BW}" height="{BH}" fill="#0E1A16"/>']
parts.append(f'<text x="{GX}" y="84" font-family="{SERIF}" font-size="52" font-style="italic" font-weight="500" fill="{BEGE}">Galeria de Bolso — jornada do usuário</text>')
parts.append(f'<text x="{GX}" y="116" font-family="{UI}" font-size="16" fill="{SALVIA}">Telas de 390 × 844 · cores, tipografia e logotipo do Manual da marca v1.0 · obras ilustradas por estudos de cor (substituir pelas reproduções)</text>')
for r,(stage,names) in enumerate(LAYOUT):
    y0=GY+r*RH
    parts.append(f'<text x="{GX}" y="{y0+22}" font-family="{UI}" font-size="15" font-weight="700" letter-spacing="3" fill="{OURO}">{html.escape(stage)}</text>')
    for c,n in enumerate(names):
        f=byname[n]; x=GX+c*CW; y=y0+44
        parts.append(f.svg(x,y,False))
        parts.append(f'<text x="{x}" y="{y+H_+34}" font-family="{UI}" font-size="15" font-weight="600" fill="{BEGE}">{html.escape(f.title)}</text>')
        if c<len(names)-1:
            ax=x+W_+8; ay=y+H_/2
            parts.append(f'<path d="M{ax} {ay}H{ax+GX-24}" stroke="{SALVIA}" stroke-width="2"/><path d="M{ax+GX-34} {ay-7}l10 7-10 7" fill="none" stroke="{SALVIA}" stroke-width="2"/>')
board=f'<svg xmlns="http://www.w3.org/2000/svg" width="{BW}" height="{BH}" viewBox="0 0 {BW} {BH}">'+''.join(parts)+'</svg>'
open(HERE+'/jornada-quadro.svg','w',encoding='utf-8').write(board)
print(len(frames),'telas;','quadro',BW,'x',BH)
