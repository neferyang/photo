#!/usr/bin/env python3
"""Generate SEO-friendly gallery pages, image width data and sitemap from index.html.
Run with Python 3 + Pillow from repo root after adding/replacing published images.
"""
from pathlib import Path
from PIL import Image
from html import escape
import json, re, xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://neferyang.github.io/photo/'
series = json.loads((ROOT/'assets/series.json').read_text())
widths = {}
for p in sorted((ROOT/'img/w').glob('*.webp')):
    with Image.open(p) as im:
        widths[p.relative_to(ROOT).as_posix()] = im.width
(ROOT/'assets/data.js').write_text('const SERIES = '+json.dumps(series,ensure_ascii=False,indent=2)+';\nconst IMAGE_WIDTHS = '+json.dumps(widths,ensure_ascii=False,indent=2)+';\n')
cover = {'sakura':19,'memory':8,'people':5,'flower':1}
source = (ROOT/'index.html').read_text()
for n,s in enumerate(series):
    id=s['id']; count=len(s['shape']); url=BASE+id+'/'
    assert len(s['alt'])==count, f'{id}: alt count mismatch'
    title=f'{s["t"]}｜楊敏寬 攝影'; desc=f'{s["t"]}（{s["en"]}），{s["meta"]}，共 {count} 件作品。'
    img=BASE+f'img/w/{id}-{cover[id]:02}-1600.webp'
    page=source.replace('class="view on" id="v-home"','class="view" id="v-home"')
    page=re.sub(r'<title>.*?</title>',f'<title>{escape(title)}</title>',page,count=1)
    for attr,key,value in [('property','og:title',title),('property','og:image',img),('property','og:url',url),('property','og:description',desc),('name','description',desc)]:
        page=re.sub(fr'(<meta {attr}="{re.escape(key)}" content=")[^"]*(")',lambda m:m[1]+escape(value,quote=True)+m[2],page,count=1)
    page=page.replace(f'<link rel="canonical" href="{BASE}">',f'<link rel="canonical" href="{url}">')
    page=re.sub(r'<link rel="preload" as="image"[^>]*>\n','',page,count=1)
    # Keep the same gallery displays and descriptions without JS; after JS loads the original three modes replace this markup.
    pictures=[]
    for i,meaning in enumerate(s['alt'],1):
        lo=f'img/w/{id}-{i:02}-800.webp'; hi=f'img/w/{id}-{i:02}-1600.webp'; alt=escape(f'{s["t"]}｜第 {i} 件：{meaning}',quote=True)
        pictures.append(f'<figure><img src="{lo}" srcset="{lo} {widths[lo]}w, {hi} {widths[hi]}w" sizes="(max-width:820px) 100vw, 45vw" alt="{alt}" loading="lazy" decoding="async"><figcaption>{alt}</figcaption></figure>')
    stmt=''.join(f'<p>{escape(p)}</p>' for p in s['stmt']); nx=series[(n+1)%len(series)]
    room=f'<section class="view on room room-{id}" id="v-room" aria-live="polite"><div class="room-in"><aside class="wall-text"><h1>{escape(s["t"])}</h1><p class="en">{escape(s["en"])}</p><div class="stmt open">{stmt}</div><p class="meta">{count} 件．{escape(s["meta"])}</p></aside><div class="fallback-grid">{"".join(pictures)}</div><nav class="next-room" aria-label="下一間展廳"><a href="./">展廳索引</a><a href="{nx["id"]}/">下一間：{escape(nx["t"])}</a></nav></div></section>'
    page=page.replace('<section class="view" id="v-room" aria-live="polite"></section>',room)
    # JS rebuilds the home images; avoid loading the high-priority hero on a direct gallery URL.
    page=re.sub(r'(<div class="slides" id="slides">).*?(</div>)',r'\1\2',page,count=1,flags=re.S)
    # Mark the static current gallery link.
    page=page.replace(f'<a href="{id}/">{s["t"]}</a>',f'<a href="{id}/" aria-current="page">{s["t"]}</a>',1)
    (ROOT/id).mkdir(exist_ok=True); (ROOT/id/'index.html').write_text(page)
# Keep the previously indexed image locations and associate works with each independent gallery page.
NS='http://www.sitemaps.org/schemas/sitemap/0.9'; IMG='http://www.google.com/schemas/sitemap-image/1.1'
ET.register_namespace('',NS); ET.register_namespace('image',IMG)
urlset=ET.Element(f'{{{NS}}}urlset')
def add(url,paths):
    u=ET.SubElement(urlset,f'{{{NS}}}url');ET.SubElement(u,f'{{{NS}}}loc').text=url
    for p in paths:
        x=ET.SubElement(u,f'{{{IMG}}}image');ET.SubElement(x,f'{{{IMG}}}loc').text=BASE+p
add(BASE,['img/h/home-01.jpg']+[f'img/w/{s["id"]}-{cover[s["id"]]:02}-1600.webp' for s in series])
for s in series: add(BASE+s['id']+'/',[f'img/w/{s["id"]}-{i:02}-1600.webp' for i in range(1,len(s['shape'])+1)])
ET.indent(urlset,space='  '); ET.ElementTree(urlset).write(ROOT/'sitemap.xml',encoding='UTF-8',xml_declaration=True)
