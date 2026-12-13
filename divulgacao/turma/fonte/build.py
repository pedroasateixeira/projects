import json,re
lines=json.load(open('/tmp/claude-0/s/396794597719/scratchpad/tts/lines.json'))
STARTS=[0.35,4.78,8.35,14.60,17.95,22.85,26.30]
out=[]
for L,s in zip(lines,STARTS):
    ws=L['text'].split(); wt=[len(w)+1+(3 if re.search(r'[.!?:,]$',w) else 0) for w in ws]
    tot=sum(wt); t=s; words=[]
    for w,x in zip(ws,wt):
        d=L['dur']*x/tot; words.append({'w':w,'a':round(t,3),'b':round(t+d,3)}); t+=d
    out.append({'start':s,'dur':L['dur'],'end':round(s+L['dur'],3),'text':L['text'],'words':words})
def tw(li,sub):
    for w in out[li-1]['words']:
        if sub.lower() in w['w'].lower(): return w['a']
    raise KeyError(sub)
E=dict(
 phone_in=4.55, swap_pin=8.2, c1=9.3,c2=10.4,c3=11.5,c4=12.6, type=13.0, c5=13.9, swap_quiz=14.45,
 tap=15.7, correct=16.1, swap_rank=round(tw(4,'ranking')-0.25,2), jump=round(tw(5,'primeiro')-0.1,2),
 beto=round(tw(5,'Beto'),2), revolt=round(tw(5,'revoltado'),2), swap_inv=22.55, j1=23.4,j2=24.2,j3=25.0, swap_cta=26.05)
sfx=[('whoosh',4.3),('boom',4.55)]+[('pop',E[k]) for k in ('c1','c2','c3','c4','c5')]+[('whoosh',8.0),('whoosh',14.25),
 ('tap',E['tap']),('ding',E['correct']),('whoosh',E['swap_rank']-.05),('tada',E['jump']),('confetti',E['jump']+.15),('trombone',E['revolt']),
 ('whoosh',22.35),('pop',E['j1']),('pop',E['j2']),('pop',E['j3']),('whoosh',25.85),('boom',26.05),('chime',26.5)]
sfx+= [('pop',0.9+i*0.28) for i in range(6)]
json.dump({'lines':out,'E':E,'sfx':sfx},open('timeline.json','w'),ensure_ascii=False,indent=1)
print(E)
