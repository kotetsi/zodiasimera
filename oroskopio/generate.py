"""Δημιουργία PDF από τα στοιχεία μιας παραγγελίας.
python generate.py '{"name":"Μαρία","g":"f","d":"1990-03-14","t":"08:30","p":"Θεσσαλονίκη","lat":40.64,"lon":22.94,"tz":"Europe/Athens"}' out.pdf"""
import sys, json, datetime
import astro, analysis, content, render
MONTHS_GEN=['Ιανουαρίου','Φεβρουαρίου','Μαρτίου','Απριλίου','Μαΐου','Ιουνίου','Ιουλίου','Αυγούστου','Σεπτεμβρίου','Οκτωβρίου','Νοεμβρίου','Δεκεμβρίου']
def dms(x,pos,neg):
    d=abs(x); return f"{int(d)}°{int((d%1)*60):02d}′{pos if x>=0 else neg}"
def make(order,out,today=None):
    y,m,d=map(int,order['d'].split('-')); hh,mi=map(int,order['t'].split(':'))
    c=analysis.enrich(astro.compute(y,m,d,hh,mi,float(order['lat']),float(order['lon']),order['tz']))
    today=today or datetime.datetime.now(analysis.ATH)
    start=datetime.datetime(today.year,today.month,1,tzinfo=analysis.ATH)
    if today.day>20:  # κοντά στο τέλος του μήνα ξεκινάμε από τον επόμενο
        start=datetime.datetime(today.year+(today.month==12),today.month%12+1,1,tzinfo=analysis.ATH)
    fem=order.get('g','f')=='f'
    o=content.build(c,order,fem,start)
    person={'name':order['name'],'date':f"{d} {MONTHS_GEN[m-1]} {y}",'time':order['t'],'place':order['p'],
            'tz':'ώρα Ελλάδας' if order['tz']=='Europe/Athens' else order['tz'],'coords':f"{dms(float(order['lat']),'Β','Ν')}, {dms(float(order['lon']),'Α','Δ')}"}
    render.build(c,o,person,out)
    return c
if __name__=='__main__':
    make(json.loads(sys.argv[1]),sys.argv[2])
