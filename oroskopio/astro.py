"""Αστρονομικοί υπολογισμοί για τον γενέθλιο χάρτη (Astronomy Engine, MIT) και οίκοι Placidus."""
import math, datetime, zoneinfo
import astronomy as A
D2R=math.pi/180; R2D=180/math.pi
BODIES=[('sun',A.Body.Sun),('moon',A.Body.Moon),('mercury',A.Body.Mercury),('venus',A.Body.Venus),('mars',A.Body.Mars),('jupiter',A.Body.Jupiter),('saturn',A.Body.Saturn),('uranus',A.Body.Uranus),('neptune',A.Body.Neptune),('pluto',A.Body.Pluto)]
def tmake(dt_utc): return A.Time.Make(dt_utc.year,dt_utc.month,dt_utc.day,dt_utc.hour,dt_utc.minute,dt_utc.second+dt_utc.microsecond/1e6)
def elon(body,t):
    return A.Ecliptic(A.GeoVector(body,t,True)).elon
def speed(body,t):
    a=elon(body,t.AddDays(-0.25)); b=elon(body,t.AddDays(0.25)); return ((b-a+180)%360-180)*2
def obliquity(t):
    T=t.tt/36525.0
    eps0=23.439291111-0.0130041667*T-1.6389e-7*T*T+5.0361e-7*T**3
    om=(125.04452-1934.136261*T)*D2R; L=(280.4665+36000.7698*T)*D2R; Lm=(218.3165+481267.8813*T)*D2R
    deps=(9.20*math.cos(om)+0.57*math.cos(2*L)+0.10*math.cos(2*Lm)-0.09*math.cos(2*om))/3600
    return eps0+deps
def true_node(t):
    # οσκουλάρων («αληθής») δεσμός από θέση και ταχύτητα της Σελήνης στην εκλειπτική της ημερομηνίας
    def ecl(tt):
        e=A.Ecliptic(A.GeoVector(A.Body.Moon,tt,False)); 
        r=e.vec; return (r.x,r.y,r.z)
    dt=1/24
    p0=ecl(t.AddDays(-dt)); p1=ecl(t); p2=ecl(t.AddDays(dt))
    v=[(p2[i]-p0[i])/(2*dt) for i in range(3)]; r=p1
    h=(r[1]*v[2]-r[2]*v[1], r[2]*v[0]-r[0]*v[2], r[0]*v[1]-r[1]*v[0])
    # γραμμή δεσμών = z × h
    n=(-h[1],h[0],0.0)
    return math.atan2(n[1],n[0])*R2D%360
def asc_mc(ramc,eps,lat):
    r=ramc*D2R;e=eps*D2R;f=lat*D2R
    mc=math.atan2(math.sin(r),math.cos(r)*math.cos(e))*R2D%360
    asc=math.atan2(math.cos(r),-(math.sin(r)*math.cos(e)+math.tan(f)*math.sin(e)))*R2D%360
    return asc,mc
def placidus(ramc,eps,lat):
    e=eps*D2R; f=lat*D2R
    asc,mc=asc_mc(ramc,eps,lat)
    def cusp(offset,frac,above):
        # επαναληπτική λύση: σημείο της εκλειπτικής με RA = RAMC + offset ± frac·ημιτόξο
        ra=(ramc+offset)*D2R
        for _ in range(60):
            lam=math.atan2(math.sin(ra),math.cos(ra)*math.cos(e))  # σημείο με αυτή την RA
            dec=math.asin(math.sin(e)*math.sin(lam))
            x=math.tan(f)*math.tan(dec); x=max(-1,min(1,x))
            ad=math.asin(x)
            if above: new=ramc*D2R+offset*D2R+ (frac*ad if offset>0 else -frac*ad)
            else: new=ramc*D2R+offset*D2R+ (frac*ad if offset<0 else -frac*ad)
            if abs(new-ra)<1e-10: break
            ra=new
        lam=math.atan2(math.sin(ra),math.cos(ra)*math.cos(e))*R2D%360
        return lam
    c11=cusp(30,1/3,True); c12=cusp(60,2/3,True)
    c8=cusp(-60,2/3,True); c9=cusp(-30,1/3,True); c2=(c8+180)%360; c3=(c9+180)%360
    cus=[asc,c2,c3,(mc+180)%360,(c11+180)%360,(c12+180)%360,(asc+180)%360,(c2+180)%360,(c3+180)%360,mc,c11,c12]
    return cus,asc,mc
def compute(y,m,d,h,mi,lat,lon,tz):
    lt=datetime.datetime(y,m,d,h,mi,tzinfo=zoneinfo.ZoneInfo(tz)); ut=lt.astimezone(datetime.timezone.utc)
    t=tmake(ut)
    planets={}
    for n,b in BODIES: planets[n]={'lon':elon(b,t),'retro':speed(b,t)<0}
    planets['node']={'lon':true_node(t),'retro':True}
    eps=obliquity(t); gast=A.SiderealTime(t); ramc=(gast*15+lon)%360
    cusps,asc,mc=placidus(ramc,eps,lat)
    return {'utc':ut.isoformat(),'planets':planets,'cusps':cusps,'asc':asc,'mc':mc}
