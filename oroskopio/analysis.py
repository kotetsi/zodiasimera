"""Ανάλυση χάρτη (οίκοι, όψεις, στοιχεία) και γεγονότα της χρονιάς (φάσεις, εκλείψεις, ανάδρομοι, διελεύσεις)."""
import datetime, zoneinfo, math
import astronomy as A
import astro
ATH=zoneinfo.ZoneInfo('Europe/Athens')
PERSONAL=['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto']
ASPECTS=[('conj',0,8),('sext',60,4),('square',90,7),('trine',120,7),('opp',180,8)]
def house_of(c,l):
    cu=c['cusps']
    for i in range(12):
        if (l-cu[i])%360 < (cu[(i+1)%12]-cu[i])%360: return i+1
    return 1
def enrich(c):
    for n,v in c['planets'].items():
        v['sign']=int(v['lon']//30); v['deg']=v['lon']%30; v['house']=house_of(c,v['lon'])
    pos={n:c['planets'][n]['lon'] for n in PERSONAL}; pos['asc']=c['asc']; pos['mc']=c['mc']
    names=PERSONAL+['asc','mc']; asp=[]
    for i,a in enumerate(names):
        for b in names[i+1:]:
            if {a,b}=={'asc','mc'}: continue
            if a in ('uranus','neptune','pluto') and b in ('uranus','neptune','pluto'): continue
            dd=abs(pos[a]-pos[b])%360; dd=min(dd,360-dd)
            for k,ang,orb in ASPECTS:
                o=orb if ('sun' in (a,b) or 'moon' in (a,b)) else orb-2
                if k=='sext': o=orb if ('sun' in (a,b) or 'moon' in (a,b)) else orb-1
                if abs(dd-ang)<=o: asp.append({'a':a,'b':b,'type':k,'orb':round(abs(dd-ang),2)})
    c['aspects']=sorted(asp,key=lambda x:x['orb'])
    el=[0]*4; mo=[0]*3; w={'sun':3,'moon':3,'mercury':2,'venus':2,'mars':2,'jupiter':1,'saturn':1,'uranus':.5,'neptune':.5,'pluto':.5}
    for n,wt in w.items():
        s=c['planets'][n]['sign']; el[s%4]+=wt; mo[s%3]+=wt
    s=int(c['asc']//30); el[s%4]+=2; mo[s%3]+=2
    c['elements']=el; c['modes']=mo
    c['asc_sign']=int(c['asc']//30); c['mc_sign']=int(c['mc']//30)
    c['cusp_signs']=[int(x//30) for x in c['cusps']]
    return c
def todt(t): return t.Utc().replace(tzinfo=datetime.timezone.utc).astimezone(ATH)
def t_of(dt): return astro.tmake(dt.astimezone(datetime.timezone.utc))
def year_events(c,start):
    """start: aware datetime (αρχή μήνα). 12 μήνες."""
    t0=t_of(start); end=start.replace(year=start.year+1); t1=t_of(end)
    ev={'newmoons':[],'fullmoons':[],'eclipses':[],'stations':[],'transits':[],'solar_return':None}
    t=t0
    while True:
        r=A.SearchMoonPhase(0,t,40)
        if r is None or r.ut>t1.ut: break
        ev['newmoons'].append((todt(r),astro.elon(A.Body.Sun,r))); t=r.AddDays(1)
    t=t0
    while True:
        r=A.SearchMoonPhase(180,t,40)
        if r is None or r.ut>t1.ut: break
        ev['fullmoons'].append((todt(r),astro.elon(A.Body.Moon,r))); t=r.AddDays(1)
    e=A.SearchGlobalSolarEclipse(t0)
    while e.peak.ut<t1.ut:
        ev['eclipses'].append(('solar',todt(e.peak),astro.elon(A.Body.Sun,e.peak),e.kind.name)); e=A.NextGlobalSolarEclipse(e.peak)
    e=A.SearchLunarEclipse(t0)
    while e.peak.ut<t1.ut:
        if e.kind.name!='Penumbral': ev['eclipses'].append(('lunar',todt(e.peak),astro.elon(A.Body.Moon,e.peak),e.kind.name))
        e=A.NextLunarEclipse(e.peak)
    ev['eclipses'].sort(key=lambda x:x[1])
    for name,b in (('mercury',A.Body.Mercury),('venus',A.Body.Venus),('mars',A.Body.Mars)):
        prev=astro.speed(b,t0.AddDays(-1)); d=0
        while d<370:
            tt=t0.AddDays(d); s=astro.speed(b,tt)
            if (prev>0)!=(s>0):
                lo,hi=d-1,d
                for _ in range(25):
                    mid=(lo+hi)/2
                    if (astro.speed(b,t0.AddDays(mid))>0)==(prev>0): lo=mid
                    else: hi=mid
                st=t0.AddDays(hi)
                if st.ut<t1.ut: ev['stations'].append((name,'R' if s<0 else 'D',todt(st),astro.elon(b,st)))
            prev=s; d+=1
    # ηλιακή επιστροφή
    ns=c['planets']['sun']['lon']
    for d in range(0,370):
        a=(astro.elon(A.Body.Sun,t0.AddDays(d))-ns+180)%360-180; b=(astro.elon(A.Body.Sun,t0.AddDays(d+1))-ns+180)%360-180
        if a<=0<b:
            lo,hi=d,d+1
            for _ in range(30):
                m=(lo+hi)/2
                if (astro.elon(A.Body.Sun,t0.AddDays(m))-ns+180)%360-180<=0: lo=m
                else: hi=m
            ev['solar_return']=todt(t0.AddDays(hi)); break
    # διελεύσεις αργών πλανητών σε προσωπικά σημεία
    nat={k:c['planets'][k]['lon'] for k in ('sun','moon','mercury','venus','mars')}; nat['asc']=c['asc']; nat['mc']=c['mc']
    TB=[('jupiter',A.Body.Jupiter),('saturn',A.Body.Saturn),('uranus',A.Body.Uranus),('neptune',A.Body.Neptune),('pluto',A.Body.Pluto)]
    hits={}
    for d in range(0,366,2):
        tt=t0.AddDays(d)
        for tn,tb in TB:
            l=astro.elon(tb,tt)
            for nn,nl in nat.items():
                dd=abs(l-nl)%360; dd=min(dd,360-dd)
                for an,ang,_ in ASPECTS:
                    orb=1.5 if tn=='jupiter' else 1.2
                    if abs(dd-ang)<=orb:
                        hits.setdefault((tn,nn,an),[]).append(todt(tt))
    for (tn,nn,an),ds in hits.items():
        ev['transits'].append({'planet':tn,'target':nn,'type':an,'start':ds[0],'end':ds[-1],'days':len(ds)*2})
    ev['transits'].sort(key=lambda x:x['start'])
    return ev
def best_days(c,y,m):
    import calendar
    tg=[c['planets'][k]['lon'] for k in ('sun','venus','jupiter')]; out=[]
    for d in range(1,calendar.monthrange(y,m)[1]+1):
        t=t_of(datetime.datetime(y,m,d,12,tzinfo=ATH)); l=astro.elon(A.Body.Moon,t)
        ok=any(min(abs(((l-x)-a+180)%360-180) for a in (0,120,240))<6 for x in tg[:2]) or abs(((l-tg[2])+180)%360-180)<5
        if ok: out.append(d)
    res=[];i=0
    while i<len(out):
        j=i
        while j+1<len(out) and out[j+1]==out[j]+1: j+=1
        res.append(f"{out[i]}" if i==j else f"{out[i]}-{out[j]}"); i=j+1
    return res
