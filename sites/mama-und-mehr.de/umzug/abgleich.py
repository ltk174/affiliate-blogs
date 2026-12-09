"""Abgleich alte URLs (WordPress-Export) gegen den Build und vercel.json.

Prüft je alter Artikel-URL: Seite im Build vorhanden (oder Weiterleitung), gleiche H1 wie der WordPress-Titel,
Canonical = alte URL. Prüft außerdem, dass jedes Weiterleitungsziel im Build existiert und keine Quelle eine
Artikel-URL überdeckt.  Aufruf: python3 -I abgleich.py <urls.tsv> <site-ordner> <export.xml>
"""
import html
import json
import os
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET

urls_tsv, site, export = sys.argv[1:4]
dist = os.path.join(site, 'dist')
vercel = json.load(open(os.path.join(site, 'vercel.json')))
quellen = {r['source'].rstrip('/'): r['destination'] for r in vercel['redirects']}

ns = {'wp': 'http://wordpress.org/export/1.2/'}
roh = open(export, 'rb').read().decode('utf-8', 'replace')
roh = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', roh)
titel = {}
for item in ET.fromstring(roh.encode()).find('channel').findall('item'):
    if item.findtext('wp:post_type', namespaces=ns) == 'post':
        titel[item.findtext('link')] = html.unescape(item.findtext('title') or '').strip()


def seite(pfad):
    datei = os.path.join(dist, *[t for t in pfad.split('/') if t], 'index.html')
    return open(datei, encoding='utf-8').read() if os.path.exists(datei) else None


def norm(t):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', t))).strip()


ok, probleme = 0, []
for zeile in open(urls_tsv):
    alt, _ = zeile.rstrip('\n').split('\t')
    pfad = urllib.parse.unquote(urllib.parse.urlparse(alt).path)
    h = seite(pfad)
    if h is None:
        ziel = quellen.get(pfad.rstrip('/'))
        if ziel and seite(ziel) is not None:
            probleme.append(f'WEITERLEITUNG {pfad} -> {ziel}')
        else:
            probleme.append(f'FEHLT {pfad}')
        continue
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
    canonical = re.search(r'<link rel="canonical" href="([^"]+)"', h)
    if not h1 or norm(h1.group(1)) != titel.get(alt, ''):
        probleme.append(f'H1 {pfad}: {norm(h1.group(1)) if h1 else "-"} != {titel.get(alt)}')
    elif not canonical or urllib.parse.unquote(canonical.group(1)) != f'https://mama-und-mehr.de{pfad}':
        probleme.append(f'CANONICAL {pfad}: {canonical.group(1) if canonical else "-"}')
    else:
        ok += 1

for quelle, ziel in quellen.items():
    if ':' in ziel:
        continue
    if seite(ziel) is None and not os.path.exists(os.path.join(dist, ziel.lstrip('/'))):
        probleme.append(f'ZIEL FEHLT {quelle} -> {ziel}')
    if ':' not in quelle and seite(quelle) is not None:
        probleme.append(f'QUELLE ÜBERDECKT SEITE {quelle}')

print(f'{ok} alte Artikel-URLs unverändert erreichbar (gleiche H1, Canonical = alte URL)')
for p in probleme:
    print(' ', p)
