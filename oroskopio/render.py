# Σχεδίαση του PDF (reportlab)
import json, re, math, sys
from reportlab.platypus import CondPageBreak
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak, Table, TableStyle, Flowable, KeepTogether, NextPageTemplate
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import mm
import os
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'fonts')+'/'
pdfmetrics.registerFont(TTFont('Serif',F+'DejaVuSerif.ttf')); pdfmetrics.registerFont(TTFont('SerifB',F+'DejaVuSerif-Bold.ttf'))
pdfmetrics.registerFont(TTFont('Sans',F+'DejaVuSans.ttf')); pdfmetrics.registerFont(TTFont('SansB',F+'DejaVuSans-Bold.ttf'))
from reportlab.lib.fonts import addMapping
addMapping('Serif',0,0,'Serif'); addMapping('Serif',1,0,'SerifB')
NAVY=colors.HexColor('#1d1640'); GOLD=colors.HexColor('#c9a24a'); SOFT=colors.HexColor('#f6f1e6'); INK=colors.HexColor('#2a2438')
SIGNS=['Κριός','Ταύρος','Δίδυμοι','Καρκίνος','Λέων','Παρθένος','Ζυγός','Σκορπιός','Τοξότης','Αιγόκερως','Υδροχόος','Ιχθύες']
GLY='♈♉♊♋♌♍♎♏♐♑♒♓'
PN={'sun':('Ήλιος','☉'),'moon':('Σελήνη','☽'),'mercury':('Ερμής','☿'),'venus':('Αφροδίτη','♀'),'mars':('Άρης','♂'),'jupiter':('Δίας','♃'),'saturn':('Κρόνος','♄'),'uranus':('Ουρανός','♅'),'neptune':('Ποσειδώνας','♆'),'pluto':('Πλούτωνας','♇'),'node':('Βόρειος Δεσμός','☊')}
EL=[colors.HexColor('#e07a5f'),colors.HexColor('#81b29a'),colors.HexColor('#9db4d8'),colors.HexColor('#5e7fbf')]
def G(s,fem): return re.sub(r'\[([^|\]]*)\|([^\]]*)\]',lambda m:m.group(2 if fem else 1),s)
st=dict(
 body=ParagraphStyle('b',fontName='Serif',fontSize=11,leading=17,textColor=INK,spaceAfter=8,alignment=4),
 h1=ParagraphStyle('h1',fontName='SerifB',fontSize=22,leading=28,textColor=NAVY,spaceAfter=6),
 kick=ParagraphStyle('k',fontName='Sans',fontSize=9,leading=12,textColor=GOLD,spaceAfter=2),
 h2=ParagraphStyle('h2',fontName='SerifB',fontSize=14,leading=19,textColor=NAVY,spaceBefore=10,spaceAfter=6),
 small=ParagraphStyle('s',fontName='Sans',fontSize=8.5,leading=12,textColor=colors.HexColor('#6b6478'),alignment=4),
 cell=ParagraphStyle('c',fontName='Sans',fontSize=9.5,leading=12,textColor=INK))
class Wheel(Flowable):
    def __init__(s,c,size=150*mm): s.c=c; s.size=size; s.width=s.height=size
    def draw(s):
        cv=s.canv; R=s.size/2; cx=cy=R; asc=s.c['asc']
        ang=lambda lon: math.radians(180+(lon-asc))   # ASC on the left
        pt=lambda lon,r:(cx+r*math.cos(ang(lon)),cy+r*math.sin(ang(lon)))
        cv.setFillColor(NAVY); cv.circle(cx,cy,R,fill=1,stroke=0)
        for i in range(12):  # zodiac band
            p=cv.beginPath(); a0=i*30
            cv.setFillColor(EL[i%4]); cv.setStrokeColor(NAVY)
            pts=[pt(a0+k,R*0.97) for k in range(31)]+[pt(a0+30-k,R*0.82) for k in range(31)]
            p.moveTo(*pts[0]); [p.lineTo(*q) for q in pts[1:]]; p.close(); cv.drawPath(p,fill=1,stroke=1)
            x,y=pt(a0+15,R*0.895); cv.setFillColor(NAVY); cv.setFont('Sans',13); cv.drawCentredString(x,y-4.5,GLY[i])
        cv.setFillColor(colors.white); cv.circle(cx,cy,R*0.82,fill=1,stroke=0)
        cv.setStrokeColor(colors.HexColor('#d8d0c0')); cv.setLineWidth(0.6)
        for i,cu in enumerate(s.c['cusps']):
            cv.setStrokeColor(NAVY if i in (0,3,6,9) else colors.HexColor('#cfc6b4')); cv.setLineWidth(1.4 if i in(0,3,6,9) else .6)
            cv.line(*pt(cu,R*0.30),*pt(cu,R*0.82))
            nx=s.c['cusps'][(i+1)%12]; mid=cu+((nx-cu)%360)/2; x,y=pt(mid,R*0.35); cv.setFillColor(colors.HexColor('#a89f8c')); cv.setFont('Sans',7); cv.drawCentredString(x,y-2.5,str(i+1))
        cv.setFillColor(SOFT); cv.circle(cx,cy,R*0.30,fill=1,stroke=0)
        pos={n:s.c['planets'][n]['lon'] for n in ['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto']}
        pos['asc']=s.c['asc']; pos['mc']=s.c['mc']
        col={'trine':colors.HexColor('#3b7ddd'),'sext':colors.HexColor('#3b7ddd'),'square':colors.HexColor('#d1495b'),'opp':colors.HexColor('#d1495b')}
        for a in s.c['aspects']:
            if a['type']=='conj': continue
            cv.setStrokeColor(col[a['type']]); cv.setLineWidth(0.7); cv.line(*pt(pos[a['a']],R*0.30),*pt(pos[a['b']],R*0.30))
        items=sorted([(v['lon'],n) for n,v in s.c['planets'].items() if n!='node']); placed=[]
        for lon,n in items:
            d=lon
            for p in placed:
                if abs(((d-p)+180)%360-180)<6: d=p+6
            placed.append(d)
            x,y=pt(d,R*0.70); cv.setFillColor(NAVY); cv.setFont('Sans',14); cv.drawCentredString(x,y-5,PN[n][1])
            cv.setStrokeColor(NAVY); cv.setLineWidth(.5); cv.line(*pt(lon,R*0.80),*pt(lon,R*0.77))
            x,y=pt(d,R*0.59); cv.setFont('Sans',6.5); cv.setFillColor(colors.HexColor('#6b6478')); cv.drawCentredString(x,y-2,f"{int(lon%30)}°")
        for lbl,l in (('ASC',s.c['asc']),('MC',s.c['mc'])):
            x,y=pt(l,R*1.0+1); cv.setFont('SansB',8); cv.setFillColor(GOLD)
            cv.drawCentredString(*pt(l,R*0.86),'' ); 
        x,y=pt(s.c['asc'],R*0.76); cv.setFont('SansB',8); cv.setFillColor(GOLD); cv.drawCentredString(x,y-3,'ASC')
        x,y=pt(s.c['mc'],R*0.76); cv.drawCentredString(x,y-3,'MC')
class Bars(Flowable):
    def __init__(s,vals,labels,cols): s.v=vals; s.l=labels; s.cl=cols; s.width=160*mm; s.height=len(vals)*9*mm
    def draw(s):
        cv=s.canv; mx=max(s.v) or 1
        for i,(v,l,c) in enumerate(zip(s.v,s.l,s.cl)):
            y=s.height-(i+1)*9*mm+2*mm; cv.setFont('Sans',10); cv.setFillColor(INK); cv.drawString(0,y+1.5*mm,l)
            cv.setFillColor(colors.HexColor('#eee8dc')); cv.roundRect(32*mm,y,110*mm,5*mm,2,fill=1,stroke=0)
            cv.setFillColor(c); cv.roundRect(32*mm,y,max(110*mm*v/mx,2),5*mm,2,fill=1,stroke=0)
            cv.setFillColor(INK); cv.drawString(146*mm,y+1.5*mm,f"{round(100*v/sum(s.v))}%")

import analysis
W,H=A4
LAV=colors.HexColor('#ece7f7'); PINK=colors.HexColor('#d9668f')
st['lead']=ParagraphStyle('lead',parent=st['body'],fontSize=12.5,leading=19,textColor=NAVY)
st['cellb']=ParagraphStyle('cb',parent=st['cell'],fontName='SansB')
st['toc']=ParagraphStyle('toc',fontName='Serif',fontSize=12,leading=22,textColor=INK)
class Badge(Flowable):
    """τίτλος ενότητας με κύκλο-σύμβολο"""
    def __init__(s,sym,title,w): s.sym=sym; s.t=title; s.width=w; s.height=13*mm
    def draw(s):
        c=s.canv; c.setFillColor(NAVY); c.circle(5.5*mm,6*mm,5.5*mm,fill=1,stroke=0)
        c.setFillColor(GOLD); f=13 if len(s.sym)<2 else 7.5; c.setFont('SansB' if len(s.sym)>1 else 'Sans',f); c.drawCentredString(5.5*mm,6*mm-f*0.36,s.sym)
        from reportlab.pdfbase.pdfmetrics import stringWidth
        fs=14.5
        while stringWidth(s.t,'SerifB',fs)>s.width-15*mm: fs-=0.5
        c.setFillColor(NAVY); c.setFont('SerifB',fs); c.drawString(14*mm,4.4*mm,s.t)
        c.setStrokeColor(GOLD); c.setLineWidth(.6); c.line(14*mm,2*mm,s.width,2*mm)
class Donut(Flowable):
    def __init__(s,vals,labels,cols,title): s.v=vals;s.l=labels;s.c=cols;s.t=title;s.width=78*mm;s.height=62*mm
    def draw(s):
        c=s.canv; cx,cy,R=24*mm,30*mm,22*mm; tot=sum(s.v); a=90
        for v,col in zip(s.v,s.c):
            if v<=0: continue
            ext=360*v/tot; c.setFillColor(col); c.setStrokeColor(colors.white); c.wedge(cx-R,cy-R,cx+R,cy+R,a,-ext,fill=1,stroke=1); a-=ext
        c.setFillColor(colors.white); c.circle(cx,cy,R*0.55,fill=1,stroke=0)
        c.setFillColor(NAVY); c.setFont('SansB',8.5); c.drawCentredString(cx,cy-3,s.t)
        for i,(v,l,col) in enumerate(zip(s.v,s.l,s.c)):
            y=46*mm-i*8*mm; c.setFillColor(col); c.roundRect(52*mm,y,4*mm,4*mm,1,fill=1,stroke=0)
            c.setFillColor(INK); c.setFont('Sans',9); c.drawString(58*mm,y+1,f"{l} {round(100*v/tot)}%")
class AspectGrid(Flowable):
    def __init__(s,c): s.c=c; s.n=['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto','asc','mc']; s.cell=11*mm; s.width=s.height=s.cell*13
    def draw(s):
        c=s.canv; k=s.cell; n=s.n; sym={**{x:PN[x][1] for x in n[:10]},'asc':'AC','mc':'MC'}
        A={'conj':('☌',NAVY),'sext':('✶',colors.HexColor('#3b7ddd')),'trine':('△',colors.HexColor('#3b7ddd')),'square':('□',colors.HexColor('#d1495b')),'opp':('☍',colors.HexColor('#d1495b'))}
        asp={(a['a'],a['b']):a['type'] for a in s.c['aspects']}; asp.update({(b,a):t for (a,b),t in list(asp.items())})
        for i,x in enumerate(n):
            y=s.height-(i+1)*k
            c.setFillColor(NAVY); c.rect(0,y,k,k,fill=1,stroke=0); c.setFillColor(GOLD); c.setFont('Sans' if len(sym[x])==1 else 'SansB',12 if len(sym[x])==1 else 7.5); c.drawCentredString(k/2,y+k/2-4,sym[x])
            for j in range(i):
                yy=y; xx=(j+1)*k; c.setStrokeColor(colors.HexColor('#ddd5c6')); c.setFillColor(SOFT if (i+j)%2 else colors.white); c.rect(xx,yy,k,k,fill=1,stroke=1)
                t=asp.get((x,n[j]))
                if t: g,col=A[t]; c.setFillColor(col); c.setFont('Sans',13); c.drawCentredString(xx+k/2,yy+k/2-4.5,g)
            if i==len(n)-1:
                for j,z in enumerate(n[:-1]):
                    c.setFillColor(NAVY); c.rect((j+1)*k,y-k,k,k,fill=1,stroke=0); c.setFillColor(GOLD); c.setFont('Sans' if len(sym[z])==1 else 'SansB',12 if len(sym[z])==1 else 7.5); c.drawCentredString((j+1)*k+k/2,y-k+k/2-4,sym[z])
def card_table(rows,w,cols=2,bg=SOFT):
    cells=[]; 
    for t,b in rows: cells.append(Paragraph(f"<font name='SansB' color='#c9a24a' size='8.5'>{t.upper()}</font><br/><font name='Serif' size='11' color='#1d1640'>{b}</font>",st['cell']))
    data=[cells[i:i+cols]+['']*(cols-len(cells[i:i+cols])) for i in range(0,len(cells),cols)]
    tb=Table(data,colWidths=[w/cols]*cols)
    tb.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),bg),('BOX',(0,0),(-1,-1),4,colors.white),('INNERGRID',(0,0),(-1,-1),4,colors.white),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),9),('LEFTPADDING',(0,0),(-1,-1),9)]))
    return tb
def chips(items,w):
    ps=[Paragraph(f"<font color='#1d1640'>✦ {x}</font>",st['cell']) for x in items]
    data=[ps[i:i+2] for i in range(0,len(ps),2)]
    tb=Table(data,colWidths=[w/2]*2); tb.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),LAV),('BOX',(0,0),(-1,-1),3,colors.white),('INNERGRID',(0,0),(-1,-1),3,colors.white),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)]))
    return tb

INTRO = """Αυτό το ωροσκόπιο φτιάχτηκε αποκλειστικά για σένα, από την ημερομηνία, την ώρα και τον τόπο της γέννησής σου. Οι θέσεις του Ήλιου, της Σελήνης και των πλανητών υπολογίστηκαν με αστρονομική ακρίβεια, με τις ίδιες μεθόδους που χρησιμοποιούν τα επαγγελματικά αστρολογικά προγράμματα. Τα κείμενα που ακολουθούν είναι η καθιερωμένη αστρολογική ερμηνεία αυτών των θέσεων, για τον δικό σου συνδυασμό.

Να είμαστε ειλικρινείς από την αρχή: πρόκειται για αυτοματοποιημένη ανάλυση του χάρτη σου και όχι για προσωπική συνεδρία με αστρολόγο. Η αστρολογία δεν είναι επιστήμη και δεν προβλέπει το μέλλον. Δες τη σαν έναν καθρέφτη για να σκεφτείς τον εαυτό σου, τις σχέσεις σου και τους στόχους σου. Οι αποφάσεις σου για υγεία, χρήματα και νομικά θέματα θέλουν πάντα τη γνώμη ειδικού."""
HOW_TO = """Πώς να το διαβάσεις: ξεκίνα από τη «μεγάλη εικόνα» και μετά διάβασε τα κεφάλαια που σε ενδιαφέρουν περισσότερο. Κάθε κεφάλαιο εξηγεί ποια θέση του χάρτη σου περιγράφει, ώστε να ξέρεις από πού προέρχεται κάθε ερμηνεία. Στο τέλος θα βρεις τους επόμενους 12 μήνες, μήνα προς μήνα, με συγκεκριμένες ημερομηνίες που αξίζει να σημειώσεις.

Λίγες λέξεις που θα συναντήσεις: «ζώδιο» είναι το κομμάτι του ουρανού όπου βρισκόταν ένας πλανήτης, «οίκος» είναι ο τομέας της ζωής (σπίτι, δουλειά, σχέσεις κ.λπ.) και «όψη» είναι η γωνία ανάμεσα σε δύο πλανήτες, που δείχνει αν συνεργάζονται αρμονικά ή με ένταση."""
YEAR_INTRO = """Για τους επόμενους 12 μήνες υπολογίσαμε πού θα βρίσκονται οι πλανήτες και πότε σχηματίζουν όψεις με τα σημαντικά σημεία του δικού σου χάρτη. Αυτές λέγονται «διελεύσεις». Δεν είναι προβλέψεις για το τι θα συμβεί· δείχνουν θέματα που μπορεί να έρθουν στο προσκήνιο, ώστε να τα σκεφτείς εγκαίρως. Οι ώρες είναι ώρα Ελλάδας."""
DISCLAIMER = """Σημαντική σημείωση: Το παρόν ωροσκόπιο είναι αυτοματοποιημένη ανάλυση βασισμένη σε αστρονομικούς υπολογισμούς των θέσεων των πλανητών τη στιγμή της γέννησης και σε καθιερωμένες αστρολογικές ερμηνείες. Δεν είναι προσωπική συνεδρία με αστρολόγο. Προορίζεται για ψυχαγωγία και αυτογνωσία. Η αστρολογία δεν είναι επιστημονικά αποδεδειγμένη και δεν αντικαθιστά ιατρική, ψυχολογική, οικονομική ή νομική συμβουλή. Δεν δίνουμε υποσχέσεις για το μέλλον. Αν δεν μείνεις ικανοποιημένος/η, γράψε στο info@zodiasimera.com μέσα σε 14 ημέρες για πλήρη επιστροφή χρημάτων. Εκδότης: SPORT FANATICS ΜΟΝΟΠΡΟΣΩΠΗ Ι.Κ.Ε., zodiasimera.com."""
HOUSE_NAMES=['Ο εαυτός','Χρήματα και αξίες','Επικοινωνία και αδέλφια','Σπίτι και οικογένεια','Έρωτας, χαρά, δημιουργία','Καθημερινότητα και ευεξία','Σχέσεις και συνεργασίες','Κοινά χρήματα και βάθος','Ταξίδια, σπουδές, φιλοσοφία','Καριέρα και δημόσια εικόνα','Φίλοι, ομάδες, όνειρα','Εσωτερικός κόσμος']
SIGN_GEN=['στον Κριό','στον Ταύρο','στους Διδύμους','στον Καρκίνο','στον Λέοντα','στην Παρθένο','στον Ζυγό','στον Σκορπιό','στον Τοξότη','στον Αιγόκερω','στον Υδροχόο','στους Ιχθύες']
def esc(t): return t.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def build(c,o,person,out):
    first=o['months'][0]; last=o['months'][-1]
    period=f"{first['name']} – {last['name']}"
    def cover(cv,doc):
        cv.saveState(); cv.setFillColor(NAVY); cv.rect(0,0,W,H,fill=1,stroke=0)
        import random; random.seed(7); cv.setFillColor(colors.white)
        for _ in range(220): cv.circle(random.random()*W,random.random()*H,random.random()*0.9,fill=1,stroke=0)
        cv.setStrokeColor(GOLD); cv.setLineWidth(1); cv.circle(W/2,H*0.6,62*mm,fill=0); cv.circle(W/2,H*0.6,58*mm,fill=0)
        cv.setFont('Sans',20); cv.setFillColor(GOLD)
        for i,g in enumerate(GLY):
            a=math.radians(90-i*30); cv.drawCentredString(W/2+50*mm*math.cos(a),H*0.6+50*mm*math.sin(a)-7,g)
        cv.setFont('Sans',64); cv.drawCentredString(W/2,H*0.6-22,GLY[c['planets']['sun']['sign']])
        cv.setFillColor(colors.white); cv.setFont('SerifB',30); cv.drawCentredString(W/2,H*0.30,'Το προσωπικό σου ωροσκόπιο')
        fs=18
        from reportlab.pdfbase.pdfmetrics import stringWidth
        while stringWidth(person['name'],'Serif',fs)>W-40*mm: fs-=1
        cv.setFont('Serif',fs); cv.setFillColor(GOLD); cv.drawCentredString(W/2,H*0.30-30,person['name'])
        cv.setFont('Sans',11); cv.setFillColor(colors.HexColor('#cfc8e6'))
        cv.drawCentredString(W/2,H*0.30-55,f"{person['date']} · {person['time']} · {person['place']}")
        cv.drawCentredString(W/2,H*0.30-75,"Χάρτης γενεθλίων · Χαρακτήρας · Αγάπη · Καριέρα · Οι επόμενοι 12 μήνες")
        cv.setFont('Sans',9); cv.drawCentredString(W/2,22*mm,'zodiasimera.com')
        cv.restoreState()
    def page(cv,doc):
        cv.saveState(); cv.setFillColor(GOLD); cv.rect(0,H-6*mm,W,6*mm,fill=1,stroke=0)
        cv.setFont('Sans',8); cv.setFillColor(colors.HexColor('#8a8296'))
        cv.drawString(20*mm,12*mm,f"{person['name']} · Το προσωπικό σου ωροσκόπιο"); cv.drawRightString(W-20*mm,12*mm,f"zodiasimera.com · σελ. {doc.page}")
        cv.restoreState()
    doc=BaseDocTemplate(out,pagesize=A4,leftMargin=22*mm,rightMargin=22*mm,topMargin=20*mm,bottomMargin=22*mm,title='Το προσωπικό σου ωροσκόπιο',author='Ζώδια Σήμερα')
    fr=Frame(doc.leftMargin,doc.bottomMargin,doc.width,doc.height); DW=doc.width
    doc.addPageTemplates([PageTemplate('cover',[fr],onPage=cover),PageTemplate('page',[fr],onPage=page)])
    P=lambda t,s='body':[Paragraph(esc(x).replace('\n',' '),st[s]) for x in t.split('\n\n')]
    def section(kick,title): return [Paragraph(kick.upper(),st['kick']),Paragraph(title,st['h1']),Spacer(1,4)]
    def blocks(lst):
        r=[]
        for t,sym,b in lst: r+=[CondPageBreak(45*mm),Badge(sym,t,DW)]+P(b)
        return r
    s=[NextPageTemplate('page'),PageBreak()]
    toc=['Πριν ξεκινήσεις','Ο χάρτης σου και οι θέσεις των πλανητών','Η μεγάλη εικόνα: στοιχεία και ρυθμοί','1. Ο χαρακτήρας σου','2. Αγάπη και σχέσεις','3. Καριέρα και χρήματα','4. Οικογένεια, σπίτι και φίλοι','5. Ευεξία και ενέργεια','6. Οι 12 οίκοι του χάρτη σου','7. Οι όψεις: δυνάμεις και προκλήσεις','8. Γενιά και κατεύθυνση ζωής','9. Τα τυχερά σου','10. Οι επόμενοι 12 μήνες, μήνα προς μήνα','Κλείνοντας']
    s+=section('Περιεχόμενα','Τι θα βρεις μέσα')+[Paragraph(f"<font color='#c9a24a'>✦</font>  {x}",st['toc']) for x in toc]
    s+=[PageBreak()]+section('Πριν ξεκινήσεις','Τι κρατάς στα χέρια σου')+P(INTRO)+[Spacer(1,4)]+P(HOW_TO)
    s+=[PageBreak()]+section('Ο χάρτης σου','Ο ουρανός τη στιγμή που γεννήθηκες')+[Wheel(c,150*mm),Spacer(1,6),Paragraph('Μπλε γραμμές: αρμονικές όψεις. Κόκκινες: όψεις έντασης. Οι αριθμοί κοντά στο κέντρο είναι οι 12 οίκοι. ASC: Ωροσκόπος, MC: Μεσουράνημα.',st['small'])]
    rows=[['Πλανήτης','Ζώδιο','Μοίρες','Οίκος']]
    for n,v in c['planets'].items():
        rows.append([f"{PN[n][1]}  {PN[n][0]}",f"{GLY[v['sign']]}  {SIGNS[v['sign']]}",f"{int(v['deg'])}°{int((v['deg']%1)*60):02d}'"+(' ℞' if v['retro'] and n!='node' else ''),str(v['house'])])
    for lb,l,h in (('ASC  Ωροσκόπος',c['asc'],'1'),('MC  Μεσουράνημα',c['mc'],'10')): rows.append([lb,f"{GLY[int(l//30)]}  {SIGNS[int(l//30)]}",f"{int(l%30)}°{int((l%1)*60):02d}'",h])
    tb=Table(rows,colWidths=[52*mm,45*mm,30*mm,20*mm])
    TS=[('FONT',(0,0),(-1,-1),'Sans',9.5),('FONT',(0,0),(-1,0),'SansB',9.5),('TEXTCOLOR',(0,0),(-1,0),colors.white),('BACKGROUND',(0,0),(-1,0),NAVY),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,SOFT]),('ALIGN',(2,0),(-1,-1),'CENTER'),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4)]
    tb.setStyle(TableStyle(TS))
    hr=[['Οίκος','Θέμα','Ζώδιο στην αρχή']]+[[str(i+1),HOUSE_NAMES[i],f"{GLY[int(x//30)]} {SIGNS[int(x//30)]} {int(x%30)}°"] for i,x in enumerate(c['cusps'])]
    hb=Table(hr,colWidths=[18*mm,75*mm,54*mm]); hb.setStyle(TableStyle(TS))
    s+=[PageBreak(),Paragraph('Οι θέσεις των πλανητών',st['h2']),tb,Spacer(1,6),Paragraph('Οι 12 οίκοι',st['h2']),hb,Spacer(1,6),Paragraph(esc(f"Υπολογισμός: Astronomy Engine (ακρίβεια καλύτερη από 1′), σύστημα οίκων Placidus, ώρα γέννησης {person['time']} ({person['tz']}), συντεταγμένες {person['coords']}. ℞ = ανάδρομος."),st['small'])]
    kw=Table([[Paragraph(f"<font name='SerifB' size='10' color='#ffffff'>{k}</font>",ParagraphStyle('x',alignment=1)) for k in o['keywords']]],colWidths=[DW/5]*5)
    kw.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),NAVY),('BOX',(0,0),(-1,-1),3,colors.white),('INNERGRID',(0,0),(-1,-1),3,colors.white),('TOPPADDING',(0,0),(-1,-1),9),('BOTTOMPADDING',(0,0),(-1,-1),9)]))
    s+=[PageBreak()]+section('Η μεγάλη εικόνα','Ήλιος, Σελήνη, Ωροσκόπος')+[Paragraph('Ο χάρτης σου σε πέντε λέξεις',st['kick']),kw,Spacer(1,8)]+P(o['big'])
    s+=[PageBreak(),Paragraph('Στοιχεία και ρυθμοί',st['h1']),Table([[Donut(c['elements'],['Φωτιά','Γη','Αέρας','Νερό'],EL,'ΣΤΟΙΧΕΙΑ'),Donut(c['modes'],['Παρορμητικός','Σταθερός','Μεταβλητός'],[PINK,NAVY,GOLD],'ΡΥΘΜΟΙ')]],colWidths=[DW/2]*2),Spacer(1,4)]+P(o['elements'])+P(o['modes'])
    s+=[PageBreak()]+section('Κεφάλαιο 1','Ο χαρακτήρας σου')+blocks(o['character'])
    s+=[PageBreak()]+section('Κεφάλαιο 2','Αγάπη και σχέσεις')+blocks(o['love'])
    s+=[CondPageBreak(35*mm),Badge('♥','Με ποιους ταιριάζεις',DW)]+P(o['compat'])+[Paragraph('Συμβουλές για την αγάπη',st['kick']),chips(o['love_tips'],DW),Spacer(1,10),card_table(o['love_cards'],DW,2,LAV)]
    s+=[PageBreak()]+section('Κεφάλαιο 3','Καριέρα και χρήματα')+blocks(o['career'])+[CondPageBreak(30*mm),Paragraph('Τομείς που ταιριάζουν στον χάρτη σου',st['h2']),chips(o['jobs'],DW),Spacer(1,10),card_table(o['work_cards'],DW,2)]
    s+=[PageBreak()]+section('Κεφάλαιο 4','Οικογένεια, σπίτι και φίλοι')+blocks(o['family'])
    s+=[CondPageBreak(90*mm)]+section('Κεφάλαιο 5','Ευεξία και ενέργεια')+P(o['wellbeing'])+[Spacer(1,4),card_table(o['well_tips'],DW,1,LAV)]
    s+=[PageBreak()]+section('Κεφάλαιο 6','Οι 12 οίκοι του χάρτη σου')+P('Οι οίκοι χωρίζουν τον χάρτη σε 12 τομείς της ζωής. Το ζώδιο στην αρχή κάθε οίκου δείχνει το «ύφος» με το οποίο ζεις αυτόν τον τομέα, και οι πλανήτες μέσα του δείχνουν πού πέφτει η περισσότερη ενέργεια.')
    hrows=[[Paragraph(f"<font name='SerifB' size='16' color='#c9a24a'>{i+1}</font>",st['cell']),Paragraph(f"<font name='SansB' color='#1d1640'>{HOUSE_NAMES[i]}</font><br/>{esc(t)}",st['cell'])] for i,t in enumerate(o['houses'])]
    ht=Table(hrows,colWidths=[15*mm,DW-15*mm]); ht.setStyle(TableStyle([('ROWBACKGROUNDS',(0,0),(-1,-1),[colors.white,SOFT]),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
    s+=[ht]
    s+=[PageBreak()]+section('Κεφάλαιο 7','Οι όψεις: δυνάμεις και προκλήσεις')+P('Οι όψεις είναι οι γωνίες ανάμεσα στους πλανήτες. Ο πίνακας δείχνει όλες τις σημαντικές όψεις του χάρτη σου: ☌ σύνοδος, ✶ εξάγωνο και △ τρίγωνο (αρμονία), □ τετράγωνο και ☍ αντίθεση (ένταση που σε κινητοποιεί).')+[AspectGrid(c)]
    s+=[Spacer(1,6),Paragraph('Οι πιο σημαντικές όψεις σου',st['h2'])]
    tag={'h':('#3b7ddd','ΑΡΜΟΝΙΑ'),'t':('#d1495b','ΠΡΟΚΛΗΣΗ'),'n':('#1d1640','ΕΝΩΣΗ')}
    for sy,t,b,k in o['aspects']:
        col,lab=tag[k]
        box=Table([[Paragraph(f"<font name='Sans' size='15' color='{col}'>{sy}</font>",st['cell']),Paragraph(f"<font name='SansB' size='7.5' color='{col}'>{lab}</font><br/><font name='SerifB' size='11.5' color='#1d1640'>{t}</font><br/>{esc(b)}",ParagraphStyle('ab',parent=st['cell'],leading=13.5))]],colWidths=[26*mm,DW-26*mm])
        box.setStyle(TableStyle([('LINEBEFORE',(0,0),(0,-1),3,colors.HexColor(col)),('BACKGROUND',(0,0),(-1,-1),SOFT),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
        s+=[KeepTogether([box,Spacer(1,5)])]
    s+=[PageBreak()]+section('Κεφάλαιο 8','Γενιά και κατεύθυνση ζωής')+blocks(o['generation'])
    s+=[CondPageBreak(110*mm)]+section('Κεφάλαιο 9','Τα τυχερά σου')+P('Οι αντιστοιχίες αυτές είναι παραδοσιακές στην αστρολογία και βγαίνουν από τον Ήλιο, τη Σελήνη και τον κυβερνήτη του χάρτη σου. Είναι για διασκέδαση και έμπνευση.')+[card_table(o['lucky'],DW,2)]
    ev=o['events']
    key=[['Πότε','Τι']]
    if ev['solar_return']: key.append([ev['solar_return'].strftime('%d/%m/%Y, %H:%M'),'Η ηλιακή σου επιστροφή (τα «αστρολογικά» γενέθλιά σου)'])
    st_=[x for x in ev['stations'] if x[0]=='mercury']
    for x in st_:
        key.append([x[2].strftime('%d/%m/%Y'),'Ο Ερμής γίνεται '+('ανάδρομος' if x[1]=='R' else 'ξανά ορθός')])
    for e in ev['eclipses']:
        h=analysis.house_of(c,e[2]); key.append([e[1].strftime('%d/%m/%Y'),f"Έκλειψη {'Ηλίου' if e[0]=='solar' else 'Σελήνης'} {SIGN_GEN[int(e[2]//30)]} (στον {h}ο οίκο σου)"])
    key=[key[0]]+sorted(key[1:],key=lambda r:(r[0][6:10],r[0][3:5],r[0][:2]))
    kt=Table(key,colWidths=[38*mm,DW-38*mm]); kt.setStyle(TableStyle(TS+[('ALIGN',(0,0),(-1,-1),'LEFT')]))
    s+=[PageBreak()]+section('Κεφάλαιο 10','Οι επόμενοι 12 μήνες')+[Paragraph(period,st['kick'])]+P(YEAR_INTRO)+[Paragraph('Σημαντικές ημερομηνίες',st['h2']),kt,Spacer(1,6),Paragraph('Οι μεγάλες επιρροές της χρονιάς',st['h2'])]
    for when,what,b in o['year_big']:
        box=Table([[Paragraph(f"<font name='SansB' color='#c9a24a'>{when.upper()}</font><br/><font name='SerifB' size='12' color='#1d1640'>{what}</font><br/>{esc(b)}",ParagraphStyle('yb',parent=st['cell'],leading=14))]],colWidths=[DW])
        box.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),SOFT),('LINEBEFORE',(0,0),(0,-1),3,GOLD),('LEFTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
        s+=[KeepTogether([box,Spacer(1,6)])]
    s+=[PageBreak()]
    for mo in o['months']:
        head=Paragraph(f"<font name='SerifB' size='17' color='#ffffff'>{mo['name']}</font>",st['cell'])
        info=''
        if mo['newmoon']:
            d,l,h=mo['newmoon']; info=f"<font name='SansB' color='#c9a24a'>● ΝΕΑ ΣΕΛΗΝΗ</font> {d.strftime('%d/%m, %H:%M')} {SIGN_GEN[int(l//30)]}"
        if mo['fullmoon']: info+=f"   <font name='SansB' color='#c9a24a'>○ ΠΑΝΣΕΛΗΝΟΣ</font> {mo['fullmoon'][0].strftime('%d/%m, %H:%M')} {SIGN_GEN[int(mo['fullmoon'][1]//30)]}"
        body=[Paragraph(info,st['cell']),Spacer(1,4)]
        if mo['theme']: body.append(Paragraph(esc(mo['theme']),st['body']))
        for ln in mo['lines']: body.append(Paragraph(esc(ln),st['body']))
        body.append(Paragraph(f"<font name='SansB' color='#d9668f'>★ Οι πιο ευνοϊκές μέρες σου:</font> {', '.join(mo['best']) or '—'}",st['cell']))
        box=Table([[head],[body]],colWidths=[DW]); box.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),NAVY),('BACKGROUND',(0,1),(-1,1),SOFT),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
        s+=[KeepTogether([box,Spacer(1,9)])]
    s+=[PageBreak()]+section('Κλείνοντας','Το μήνυμα του χάρτη σου')+P(o['outro'])+[Spacer(1,20)]+P(DISCLAIMER,'small')
    doc.build(s)
