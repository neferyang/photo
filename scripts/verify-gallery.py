#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
import json,re,subprocess,xml.etree.ElementTree as ET
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1]
BASE='https://neferyang.github.io/photo/'
series=json.loads((ROOT/'assets/series.json').read_text()); data=(ROOT/'assets/data.js').read_text()
widths=json.loads(data.split('const IMAGE_WIDTHS = ',1)[1].rstrip().rstrip(';'))
assert len(series)==4 and sum(len(x['shape']) for x in series)==77
for p,w in widths.items():
    with Image.open(ROOT/p) as im: assert im.width==w,(p,im.width,w);im.verify()
assert len(widths)==162
class Scan(HTMLParser):
    def __init__(self): super().__init__();self.images=[];self.canonical=[];self.links=[];self.og={};self.title=[];self.t=False
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t=='img': self.images.append(a)
        if t=='link' and a.get('rel')=='canonical': self.canonical.append(a['href'])
        if t=='a':self.links.append(a.get('href',''))
        if t=='meta' and a.get('property','').startswith('og:'):self.og[a['property']]=a.get('content')
        if t=='title':self.t=True
    def handle_endtag(self,t):
        if t=='title':self.t=False
    def handle_data(self,d):
        if self.t:self.title.append(d)
for s in [None,*series]:
    id=s['id'] if s else '';path=ROOT/id/'index.html';parsed=Scan();parsed.feed(path.read_text());expected=BASE+(id+'/' if id else '')
    assert parsed.canonical==[expected],(id,parsed.canonical)
    assert parsed.og['og:url']==expected and parsed.og['og:title']==''.join(parsed.title)
    assert parsed.og['og:image'].startswith(BASE) and (ROOT/parsed.og['og:image'][len(BASE):]).exists()
    for p in parsed.images:
        if p.get('src'): assert (ROOT/p['src']).exists(),p
        if p.get('src'): assert p.get('alt',''),(id,p)
        for pair in p.get('srcset','').split(','):
            if not pair.strip():continue
            f,w=pair.split();assert int(w[:-1])==widths[f],(id,pair)
    if s:
        actual=[p for p in parsed.images if p.get('alt','').startswith(s['t']+'｜第 ')]
        assert len(actual)==len(s['shape']),(id,len(actual))
        assert f'{id}/' in parsed.links
        assert all(a in path.read_text() for a in s['alt'])
    else:
        assert all(x['id']+'/' in parsed.links for x in series)
    print('PASS static route',id or 'home',len(parsed.images),'images')
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','i':'http://www.google.com/schemas/sitemap-image/1.1'}
urls=ET.parse(ROOT/'sitemap.xml').getroot();assert len(urls)==5
image_urls=set(x.text for x in urls.findall('.//i:loc',ns)); assert len(image_urls)==78
assert all((ROOT/x[len(BASE):]).exists() for x in image_urls)
assert len(list((ROOT/'img/t').glob('*.webp')))==77
assert 'img/t/' in (ROOT/'assets/gallery.js').read_text()
for p in (ROOT/'img/t').glob('*.webp'):
    with Image.open(p) as im: assert max(im.size)==480; im.verify()
for f in ['assets/data.js','assets/gallery.js']:subprocess.run(['node','--check',str(ROOT/f)],check=True)
print('PASS 162 real image widths, 77 artwork alt texts, 5 sitemap entries, 78 unique indexed images, 77 original 480px thumbnails preserved, JavaScript syntax')
