"""Titoli freschi dai canali ufficiali, solo titolo, fonte, ora e collegamento. Solo libreria standard: gira anche su GitHub Actions.
Uso: python3 comunicati.py uscita.json [--da cartella]   (--da legge file locali <chiave>.xml, per le prove)"""
import json,re,sys,html,datetime as dt,urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlsplit
# chiave: nome, indirizzo, lingua, zone, quanti al massimo, filtro sul collegamento
F={
 'bce':('Banca centrale europea','https://www.ecb.europa.eu/rss/press.html','en',['europa','italia'],4,None),
 'fed':('Federal Reserve','https://www.federalreserve.gov/feeds/press_all.xml','en',['usa'],3,r'/pressreleases/(monetary|other)'),
 'istat':('Istat','https://www.istat.it/documenti/comunicato-stampa/feed','it',['italia'],3,None),
 'bns':('Banca nazionale svizzera','https://www.snb.ch/public/rss/it/pressrel','it',['svizzera'],3,None),
 'consiglio':('Consiglio dell’Unione europea','https://www.consilium.europa.eu/it/rss/pressreleases.ashx','it',['europa','italia'],2,None),
 'commissione':('Commissione europea','https://ec.europa.eu/commission/presscorner/api/rss?language=it','',['europa','italia'],2,r'/ip_'),
 'boe':('Banca d’Inghilterra','https://www.bankofengland.co.uk/rss/news','en',['europa'],2,r'/news/|/monetary-policy'),
 'boj':('Banca del Giappone','https://www.boj.or.jp/en/rss/whatsnew.xml','en',['asia'],2,r'/mopo/'),
}
loc=lambda e:e.tag.rsplit('}',1)[-1]
def ora(s):
    s=s.strip()
    try: d=dt.datetime.fromisoformat(s.replace('Z','+00:00'))
    except ValueError: d=parsedate_to_datetime(s)
    return (d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)).astimezone(dt.timezone.utc)
def leggi(k,xml,adesso):
    nome,u0,lin,zone,mx,filtro=F[k]; out=[]; host=urlsplit(u0).hostname.split('.',1)[-1]
    if b'<!DOCTYPE' in xml[:4000] or b'<!ENTITY' in xml: raise ValueError('formato non ammesso')
    for it in ET.fromstring(xml).iter():
        if loc(it) not in ('item','entry'): continue
        v={}
        for c in it: v.setdefault(loc(c),(c.text or c.get('href') or '').strip())
        t=re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',html.unescape(v.get('title','')))).strip(); t=re.sub(r'^\d{4}-\d\d-\d\d - ','',t)
        u=re.sub(r'(?<=[a-z])//+','/',v.get('link','').replace('http://','https://',1)); d=v.get('pubDate') or v.get('date') or v.get('updated')
        if not t or not d or not u.startswith('https://') or not (urlsplit(u).hostname or '').endswith(host) or (filtro and not re.search(filtro,u)): continue
        try: q=ora(d)
        except Exception: continue
        if q>adesso+dt.timedelta(minutes=10) or adesso-q>dt.timedelta(days=4): continue
        out.append(dict(n=t[:170],u=u,f=nome,t=q.strftime('%Y-%m-%dT%H:%M:%SZ'),l='it' if lin=='it' else 'en',zone=zone))
    return sorted(out,key=lambda x:x['t'],reverse=True)[:mx]
if __name__=='__main__':
    usc=Path(sys.argv[1]); da=Path(sys.argv[3]) if len(sys.argv)>3 else None; ad=dt.datetime.now(dt.timezone.utc); tutte=[]; no=[]
    for k,f in F.items():
        try:
            x=(da/f'{k}.xml').read_bytes() if da else urllib.request.urlopen(urllib.request.Request(f[1],headers={'User-Agent':'Mozilla/5.0 (compatible; Meridiana feed reader)'}),timeout=25).read(3_000_000)
            tutte+=leggi(k,x,ad)
        except Exception as e: no.append(f'{k}: {type(e).__name__} {str(e)[:60]}')
    print(len(tutte),'titoli; non letti:',no or 'nessuno')
    if len(no)==len(F): raise SystemExit('nessun canale raggiunto, file non toccato')
    visti=set(); tutte=[x for x in sorted(tutte,key=lambda x:x['t'],reverse=True) if not (x['u'] in visti or visti.add(x['u']))]
    usc.write_text(json.dumps(dict(fatto=ad.strftime('%Y-%m-%dT%H:%M:%SZ'),voci=tutte[:16]),ensure_ascii=False,separators=(',',':')))
