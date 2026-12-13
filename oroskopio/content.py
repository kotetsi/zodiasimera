"""Συνθέτει τα κείμενα του ωροσκοπίου από τον χάρτη και τη βιβλιοθήκη."""
import re
from lib import t_sun,t_moon,t_asc,t_personal as P,t_houses as H,t_aspects as AS,t_misc as M,t_year as Y
import analysis
def G(s,fem):
    s=re.sub(r'\[([^|\]]*)\|([^\]]*)\]',lambda m:m.group(2 if fem else 1),s)
    s=re.sub(r'\bσε (τον|την|τα|τους|το|τη|τις)\b',lambda m:'σ'+m.group(1),s)
    return s
def pick(pair,fem):  # "αρσ|θηλ"
    a,b=pair.split('|'); return b if fem else a
def el(s): return s%4
def build(c,person,fem,start):
    p=c['planets']; sun=p['sun']['sign']; moon=p['moon']['sign']; asc=c['asc_sign']; mc=c['mc_sign']; cs=c['cusp_signs']
    out={}
    ess=lambda x: pick(M.ESSENCE_SUN[x],fem).replace(' μέσα του','').replace(' μέσα της','')
    # λέξεις-κλειδιά
    els=c['elements']; dom=max(range(4),key=lambda i:els[i]); lack=[i for i in range(4) if els[i]<=1.5]
    kw=[M.KEYWORDS[sun][0],M.KEYWORDS[sun][1],M.KEYWORDS[moon][0],M.KEYWORDS[asc][0],M.KEYWORDS[sun][2]]
    seen=[];[seen.append(k) for k in kw if k not in seen]
    i=0
    while len(seen)<5: 
        for k in M.KEYWORDS[moon]+M.KEYWORDS[asc]:
            if k not in seen and len(seen)<5: seen.append(k)
    out['keywords']=seen[:5]
    # μεγάλη εικόνα
    big=(f"Ο χάρτης σου έχει τρεις βασικούς πυλώνες: τον Ήλιο {M.SIGN_GEN[sun]}, τη Σελήνη {M.SIGN_GEN[moon]} και τον Ωροσκόπο {M.SIGN_GEN[asc]}. "
         "Ο Ήλιος δείχνει ποιος είσαι στον πυρήνα σου, η Σελήνη τι χρειάζεσαι για να νιώθεις ασφάλεια, και ο Ωροσκόπος τον τρόπο που βγαίνεις στον κόσμο και την πρώτη εντύπωση που αφήνεις.\n\n"
         f"Με λίγα λόγια: στον πυρήνα σου είσαι {ess(sun)} ({M.SIGN[sun]}), για να νιώθεις καλά χρειάζεσαι {M.NEED_MOON[moon]} ({M.SIGN[moon]}), και προς τα έξω δείχνεις {pick(M.FACE_ASC[asc],fem)} ({M.SIGN[asc]}).")
    if el(sun)!=el(asc): big+=" Οι άλλοι δεν βλέπουν πάντα από την πρώτη ματιά όλα όσα κρύβονται μέσα σου· χρειάζονται λίγο χρόνο για να σε γνωρίσουν πραγματικά."
    else: big+=" Αυτό που δείχνεις και αυτό που είσαι μοιάζουν πολύ· οι άλλοι σε καταλαβαίνουν γρήγορα."
    cnt={}
    for n in analysis.PERSONAL: cnt.setdefault(p[n]['house'],[]).append(n)
    st=[(h,ns) for h,ns in cnt.items() if len(ns)>=3]
    if st:
        h,ns=max(st,key=lambda x:len(x[1]))
        big+=f"\n\nΈνα ακόμα χαρακτηριστικό ξεχωρίζει: {len(ns)} πλανήτες ({', '.join(M.PNAME_N[x] for x in ns)}) βρίσκονται στον {h}ο οίκο, τον οίκο που αφορά {H.HOUSE_AREA[h-1]}. Αυτός ο τομέας είναι κεντρικό θέμα της ζωής σου, πολύ περισσότερο απ' ό,τι για τον μέσο άνθρωπο."
    out['big']=G(big,fem)
    # στοιχεία
    order=sorted(range(4),key=lambda i:-els[i])
    t=f"Στον χάρτη σου κυριαρχεί {('ο ' if order[0]==2 else 'η ' if order[0] in (0,1) else 'το ')}{M.EL_NAMES[order[0]]}"
    t+=f", ακολουθεί {('ο ' if order[1]==2 else 'η ' if order[1] in (0,1) else 'το ')}{M.EL_NAMES[order[1]]}. "+M.EL_DOM[order[0]]+" "+M.EL_DOM[order[1]]
    if lack: t+="\n\n"+" ".join(M.EL_LACK[i] for i in lack)
    out['elements']=t
    mo=c['modes']; md=max(range(3),key=lambda i:mo[i])
    mo=c['modes']; tot=sum(mo); md=max(range(3),key=lambda i:mo[i]); mn=min(range(3),key=lambda i:mo[i])
    if mo[mn]/tot<0.15:
        o2=[i for i in range(3) if i!=mn]
        out['modes']=f"Κυριαρχούν ο {M.MODE_NAMES[o2[0]]} και ο {M.MODE_NAMES[o2[1]]} ρυθμός, ενώ ο {M.MODE_NAMES[mn]} σχεδόν λείπει. "+M.MODE_LACK[mn]
    elif mo[md]-sorted(mo)[1]>=2: out['modes']=M.MODE_DOM[md]
    else: out['modes']="Οι τρεις ρυθμοί (Παρορμητικός, Σταθερός, Μεταβλητός) είναι σχεδόν ισορροπημένοι στον χάρτη σου: μπορείς και να ξεκινάς πράγματα, και να τα κρατάς ζωντανά, και να προσαρμόζεσαι όταν αλλάζουν οι συνθήκες. Μικρό προβάδισμα έχει ο "+M.MODE_NAMES[md]+" ρυθμός."
    # χαρακτήρας
    ruler=M.RULER_OF[asc]; rp=p[ruler]
    asc_txt=t_asc.ASC_SIGN[asc]+f"\n\nΟ κυβερνήτης του Ωροσκόπου σου είναι {M.PNAME[ruler]}, που βρίσκεται {M.SIGN_GEN[rp['sign']]} στον {rp['house']}ο οίκο. Αυτό δείχνει ότι ο τομέας που αφορά {H.HOUSE_AREA[rp['house']-1]} παίζει μεγάλο ρόλο στο πώς εξελίσσεται η ζωή σου."
    asp_of=lambda x:[a for a in c['aspects'] if x in (a['a'],a['b'])]
    def merc_extra():
        for a in asp_of('mercury'):
            o=a['b'] if a['a']=='mercury' else a['a']
            if o in ('sun',): continue
            tx=AS.text('mercury',o,a['type'])
            if tx: return f"\n\nΟ Ερμής σου σχηματίζει {AS.ASPECT_NAME[a['type']]} με {M.PNAME_ACC[o]}. "+tx
        return ''
    out['character']=[
        (f"Ο Ήλιος σου {M.SIGN_GEN[sun]}, στον {p['sun']['house']}ο οίκο",'☉',t_sun.SUN_SIGN[sun]+"\n\n"+t_sun.SUN_HOUSE[p['sun']['house']-1]),
        (f"Η Σελήνη σου {M.SIGN_GEN[moon]}, στον {p['moon']['house']}ο οίκο",'☽',t_moon.MOON_SIGN[moon]+"\n\n"+t_moon.MOON_HOUSE[p['moon']['house']-1]),
        (f"Ο Ωροσκόπος σου {M.SIGN_GEN[asc]}",'ASC',"Ο Ωροσκόπος (ή ανερχόμενο ζώδιο) είναι το ζώδιο που ανέτειλε στον ορίζοντα τη στιγμή της γέννησής σου, και γι' αυτό χρειάζεται ακριβή ώρα. "+asc_txt),
        (f"Ο Ερμής σου {M.SIGN_GEN[p['mercury']['sign']]}, στον {p['mercury']['house']}ο οίκο",'☿',"Ο Ερμής δείχνει πώς σκέφτεσαι και επικοινωνείς. "+P.MERCURY_SIGN[p['mercury']['sign']]+merc_extra()),
    ]
    # αγάπη
    vs=p['venus']['sign']; ms=p['mars']['sign']
    def asp_line(x,skip=()):
        for a in asp_of(x):
            o=a['b'] if a['a']==x else a['a']
            if o in skip: continue
            tx=AS.text(x,o,a['type'])
            if tx: return f"\n\n{M.PNAME[x].capitalize()} σου σχηματίζει {AS.ASPECT_NAME[a['type']]} με {M.PNAME_ACC[o]}. "+tx
        return ''
    in7=[M.PNAME_N[n] for n in analysis.PERSONAL if p[n]['house']==7]
    desc=H.DESC_SIGN[cs[6]]+(f" Στον 7ο οίκο σου βρίσκεται{'ν' if len(in7)>1 else ''} {' και '.join(in7)}, που κάνει{'ν' if len(in7)>1 else ''} τις σχέσεις ακόμα πιο σημαντικό θέμα στη ζωή σου." if in7 else '')
    desc+=f"\n\nΜαζί με τη Σελήνη {M.SIGN_GEN[moon]}, ο χάρτης σου λέει ότι στην αγάπη χρειάζεσαι πάνω απ' όλα {M.NEED_MOON[moon]}."
    out['love']=[
        (f"Η Αφροδίτη σου {M.SIGN_GEN[vs]}",'♀',"Η Αφροδίτη δείχνει πώς αγαπάς και τι σε ελκύει. "+P.VENUS_SIGN[vs]+asp_line('venus',('sun','mercury'))),
        (f"Ο Άρης σου {M.SIGN_GEN[ms]}",'♂',"Ο Άρης δείχνει πώς διεκδικείς και πώς εκφράζεις το πάθος και τον θυμό. "+P.MARS_SIGN[ms]+(f"\n\nΑφροδίτη και Άρης στο ίδιο ζώδιο σημαίνει ότι αυτό που σε ελκύει και αυτό που σε κινητοποιεί είναι το ίδιο πράγμα. Είσαι [συνεπής|συνεπής] σε αυτό που ζητάς." if vs==ms else '')),
        (f"Ο 7ος οίκος των σχέσεων {M.SIGN_GEN[cs[6]]}",'⚭',desc),
    ]
    out['compat']=f"Με βάση τη Σελήνη, την Αφροδίτη και τον Ωροσκόπο σου, νιώθεις πιο εύκολα «στο σπίτι σου» με ανθρώπους που έχουν έντονο {['Φωτιά','Γη','Αέρα','Νερό'][el(vs)]} στον χάρτη τους. "+M.COMPAT_EL[el(sun)]+" "+M.COMPAT_END
    out['love_tips']=M.LOVE_TIPS; out['love_cards']=M.LOVE_CARDS[el(vs)]
    # καριέρα
    in10=[M.PNAME_N[n] for n in analysis.PERSONAL if p[n]['house']==10]
    mc_t="Το Μεσουράνημα (MC) δείχνει την πορεία σου στην κοινωνία και την καριέρα. "+H.MC_SIGN[mc]
    if in10: mc_t+=f"\n\nΣτον 10ο οίκο σου βρίσκεται{'ν' if len(in10)>1 else ''} {', '.join(in10)}: η δουλειά και η δημόσια εικόνα σου είναι πολύ σημαντικά θέματα στη ζωή σου."
    mc_t+=asp_line('mc') if asp_line('mc') else ''
    out['career']=[
        (f"Το Μεσουράνημα {M.SIGN_GEN[mc]}",'MC',mc_t),
        (f"Η καθημερινή δουλειά: 6ος οίκος {M.SIGN_GEN[cs[5]]}",'⚒',H.SIXTH_SIGN[cs[5]]+(" Η Σελήνη στον 6ο οίκο κάνει το κλίμα στη δουλειά πολύ σημαντικό για τη διάθεσή σου." if p['moon']['house']==6 else '')),
        (f"Χρήματα: 2ος οίκος {M.SIGN_GEN[cs[1]]}",'€',H.SECOND_SIGN[cs[1]]+" Οι οικονομικές σου αποφάσεις, πάντως, θέλουν λογική και συμβουλή από ειδικό, όχι αστρολογία."),
        (f"Τύχη και ανάπτυξη: ο Δίας {M.SIGN_GEN[p['jupiter']['sign']]}",'♃',P.JUPITER_SIGN[p['jupiter']['sign']]+f" Στον {p['jupiter']['house']}ο οίκο, η τύχη σου περνά συχνά από {H.HOUSE_AREA[p['jupiter']['house']-1]}."),
        (f"Τα μαθήματά σου: ο Κρόνος {M.SIGN_GEN[p['saturn']['sign']]}",'♄',P.SATURN_SIGN[p['saturn']['sign']]+f" Στον {p['saturn']['house']}ο οίκο, οι δοκιμασίες αλλά και τα πιο σταθερά σου επιτεύγματα αφορούν {H.HOUSE_AREA[p['saturn']['house']-1]}."),
    ]
    out['jobs']=H.JOBS[mc]; out['work_cards']=M.WORK_CARDS[el(mc)]
    # οικογένεια
    out['family']=[
        (f"Σπίτι και ρίζες: 4ος οίκος {M.SIGN_GEN[cs[3]]}",'⌂',H.FOURTH_SIGN[cs[3]]+(" Η Σελήνη σου, ο πλανήτης της οικογένειας, βρίσκεται "+M.SIGN_GEN[moon]+": στο σπίτι χρειάζεσαι "+M.NEED_MOON[moon]+".")),
        (f"Αδέλφια και κοντινός κύκλος: 3ος οίκος {M.SIGN_GEN[cs[2]]}",'✉',H.THIRD_SIGN[cs[2]]),
        (f"Φίλοι και παρέες: 11ος οίκος {M.SIGN_GEN[cs[10]]}",'✦',H.ELEVENTH_SIGN[cs[10]]+(f" Στον 11ο οίκο βρίσκεται {' και '.join(M.PNAME_N[n] for n in list(analysis.PERSONAL)+['node'] if p[n]['house']==11)}." if any(p[n]['house']==11 for n in list(analysis.PERSONAL)+['node']) else '')),
    ]
    # ευεξία
    w=M.WELL_INTRO+"\n\n"+f"Με τη Σελήνη {M.SIGN_GEN[moon]} στον {p['moon']['house']}ο οίκο, χρειάζεσαι {M.NEED_MOON[moon]} για να νιώθεις καλά. "+H.SIXTH_SIGN[cs[5]].replace('Στην καθημερινή δουλειά','Στην καθημερινότητά σου')+" "+M.EL_DOM[dom]
    if lack: w+=" "+M.EL_LACK[lack[0]].split('.')[0]+"."
    out['wellbeing']=w; out['well_tips']=M.WELL_DOM[dom]
    # οίκοι
    houses=[]
    for i in range(12):
        txt=f"{M.SIGN[cs[i]]} στην αρχή του οίκου: ζεις τον τομέα αυτόν {H.STYLE[cs[i]]}."
        ins=[n for n in analysis.PERSONAL+['node'] if p[n]['house']==i+1]
        for n in ins: txt+=f" Με {M.PNAME_ACC.get(n,'τον Βόρειο Δεσμό')} εδώ, {H.PLANET_IN_HOUSE[n]} {H.HOUSE_AREA[i]}."
        houses.append(txt)
    out['houses']=houses
    # όψεις
    al=[]
    for a in c['aspects']:
        tx=AS.text(a['a'],a['b'],a['type'])
        if not tx: continue
        k='n' if a['type']=='conj' else ('h' if a['type'] in ('sext','trine') else 't')
        nm=lambda x:{'asc':'Ωροσκόπος','mc':'Μεσουράνημα'}.get(x,M.PNAME_N.get(x,x))
        GL={'asc':'ASC','mc':'MC','sun':'☉','moon':'☽','mercury':'☿','venus':'♀','mars':'♂','jupiter':'♃','saturn':'♄','uranus':'♅','neptune':'♆','pluto':'♇'}; gl=lambda x:GL[x]
        title=f"{nm(a['a'])} {AS.ASPECT_NAME[a['type']]} {nm(a['b'])}"
        if a['orb']<1: tx=f"Από τις πιο ακριβείς όψεις του χάρτη σου ({str(round(a['orb'],1)).replace('.',',')}°). "+tx
        al.append((f"{gl(a['a'])} {AS.ASPECT_GLYPH[a['type']]} {gl(a['b'])}",title,tx,k))
        if len(al)>=10: break
    out['aspects']=al
    # γενιά
    gen=[]
    u=p['uranus']; n_=p['neptune']; pl=p['pluto']
    g=M.GEN_URANUS[u['sign']]+" "+(M.GEN_NEPTUNE[n_['sign']] or '')+" "+(M.GEN_PLUTO[pl['sign']] or '')
    g="Οι αργοί πλανήτες μένουν χρόνια σε ένα ζώδιο και χαρακτηρίζουν ολόκληρη τη γενιά σου. "+g.strip()+f" Στον δικό σου χάρτη, ο Ουρανός πέφτει στον {u['house']}ο οίκο, ο Ποσειδώνας στον {n_['house']}ο και ο Πλούτωνας στον {pl['house']}ο: εκεί η γενιά σου «αγγίζει» προσωπικά τη δική σου ζωή."
    gen.append(("Η γενιά σου: Ουρανός, Ποσειδώνας, Πλούτωνας",'♅',g))
    nd=p['node']; south=(nd['sign']+6)%12; sh=(nd['house']+5)%12+1
    gen.append((f"Βόρειος Δεσμός {M.SIGN_GEN[nd['sign']]}: η κατεύθυνσή σου",'☊',"Ο Βόρειος Δεσμός δείχνει προς τα πού «σπρώχνει» η ζωή για να εξελιχθείς. "+M.NODE_SIGN[nd['sign']]+f" Στον {nd['house']}ο οίκο, ο δρόμος αυτός περνά από {H.HOUSE_AREA[nd['house']-1]}. Ο Νότιος Δεσμός {M.SIGN_GEN[south]}, στον {sh}ο οίκο, δείχνει τι σου είναι ήδη εύκολο· το μυστικό είναι να το χρησιμοποιείς ως βάση και όχι ως καταφύγιο."))
    out['generation']=gen
    out['lucky']=[("Τυχερή μέρα",M.LUCKY_DAY[sun]),("Χρώματα",M.LUCKY_COLORS[sun]),("Πέτρες",M.LUCKY_STONES[sun]),("Αριθμοί",M.LUCKY_NUM[sun]),("Στοιχείο που σε ηρεμεί",M.LUCKY_EL[el(moon)]),("Κυβερνήτης του χάρτη",f"{M.PNAME_N[ruler]} {M.SIGN_GEN[rp['sign']]}, {rp['house']}ος οίκος")]
    # χρονιά
    ev=analysis.year_events(c,start)
    out['events']=ev
    big_tr=sorted([t for t in ev['transits'] if t['planet']!='jupiter' or t['days']>20],key=lambda t:-{'pluto':5,'neptune':3,'uranus':3,'saturn':3,'jupiter':2}[t['planet']]*t['days']*({'sun':1.3,'moon':1.2,'asc':1.3,'mc':1.2}.get(t['target'],1)))[:4]
    out['year_big']=[(per(t),f"{Y.TP_NAME[t['planet']]} {Y.ASPECT_NAME[t['type']]} {Y.TG_NAME[t['target']]}",Y.transit_text(t['planet'],t['target'],t['type'])) for t in sorted(big_tr,key=lambda t:t['start'])]
    out['months']=months(c,ev,start)
    # κλείσιμο
    out['outro']=(f"Σύμφωνα με τον χάρτη σου, είσαι {ess(sun)}, χρειάζεσαι {M.NEED_MOON[moon]} και βγαίνεις στον κόσμο {H.STYLE[asc]}. "
                  f"Το μεγαλύτερο δώρο σου είναι {M.KEYWORDS[sun][0].lower()} και {M.KEYWORDS[moon][0].lower()}. Η πρόκληση: να δίνεις στον εαυτό σου την ίδια φροντίδα και επιείκεια που δίνεις στους άλλους.\n\n"
                  "Σε ευχαριστούμε που εμπιστεύτηκες το Ζώδια Σήμερα. Αν έχεις οποιαδήποτε απορία ή δεν [έμεινες ικανοποιημένος|έμεινες ικανοποιημένη], γράψε μας στο info@zodiasimera.com και θα σου επιστρέψουμε τα χρήματα.")
    # εφαρμογή φύλου παντού
    def fix(o):
        if isinstance(o,str): return G(o,fem)
        if isinstance(o,list): return [fix(x) for x in o]
        if isinstance(o,tuple): return tuple(fix(x) for x in o)
        return o
    for k in list(out):
        if k!='events': out[k]=fix(out[k])
    return out
def per(t):
    s,e=t['start'],t['end']
    if s.month==e.month and s.year==e.year: return f"{Y.MONTHS[s.month-1]} {s.year}"
    return f"{Y.MONTHS[s.month-1]} {s.year} έως {Y.MONTHS[e.month-1]} {e.year}" if s.year!=e.year else f"{Y.MONTHS[s.month-1]} έως {Y.MONTHS[e.month-1]} {s.year}"
def months(c,ev,start):
    res=[]
    y,m=start.year,start.month
    for k in range(12):
        nm=[x for x in ev['newmoons'] if x[0].year==y and x[0].month==m]
        fm=[x for x in ev['fullmoons'] if x[0].year==y and x[0].month==m]
        lines=[]
        sr=ev['solar_return']
        if sr and sr.year==y and sr.month==m: lines.append(Y.BIRTHDAY.format(d=sr.strftime('%d/%m, %H:%M')))
        for e in ev['eclipses']:
            if e[1].year==y and e[1].month==m:
                h=analysis.house_of(c,e[2]); lines.append(Y.ECLIPSE[e[0]].format(d=e[1].strftime('%d/%m'),sg=M.SIGN_GEN[int(e[2]//30)],h=h,area=Y.HOUSE_SHORT[h-1]))
        for s in ev['stations']:
            if s[2].year==y and s[2].month==m: lines.append(Y.STATION[(s[0],s[1])].format(d=s[2].strftime('%d/%m')))
        for t in ev['transits']:
            if t['start'].year==y and t['start'].month==m and not (k==0 and t['start'].day<=2):
                lines.append(f"Από τις {t['start'].strftime('%d/%m')}: {Y.TP_NAME[t['planet']]} σε {Y.ASPECT_NAME[t['type']]} με {Y.TG_ACC[t['target']]}. "+Y.transit_text(t['planet'],t['target'],t['type']))
        if k==0:
            act=[t for t in ev['transits'] if t['start'].day<=2 and t['start'].month==m and t['start'].year==y]
            for t in act[:2]: lines.append(f"Σε ισχύ από την αρχή του μήνα: {Y.TP_NAME[t['planet']]} σε {Y.ASPECT_NAME[t['type']]} με {Y.TG_ACC[t['target']]}. "+Y.transit_text(t['planet'],t['target'],t['type']))
        if not lines: lines.append(Y.QUIET)
        nmi=None
        if nm:
            d,l=nm[0]; h=analysis.house_of(c,l); nmi=(d,l,h)
        res.append({'year':y,'month':m,'name':f"{Y.MONTHS[m-1]} {y}",'newmoon':nmi,'fullmoon':fm[0] if fm else None,'theme':Y.NEWMOON_HOUSE[nmi[2]-1] if nmi else '','lines':lines,'best':analysis.best_days(c,y,m)})
        m+=1
        if m==13: m=1;y+=1
    return res
