"""WordPress-Export (WXR) von mama-und-mehr.de -> Astro-Bestandsartikel.

Erneut ausführbar: sobald Bilder (uploads-Ordner), Produktdaten (produkte-status.json) oder aufgelöste
Kurzlinks (kurzlinks.json) vorliegen, einfach noch einmal laufen lassen.

Aufruf:
  python3 -I umwandeln.py --export export.xml --site sites/mama-und-mehr.de --bericht bericht/
                          [--uploads wp-content/uploads] [--produkte produkte-status.json] [--kurzlinks kurzlinks.json]

produkte-status.json: { "B0...": { "name": "Produktname", "status": "ok", "geprueft": "2026-12-10" }, ... }
  Nur Produkte mit status "ok" werden verlinkt (wie im Content-Plan: freigegeben = API-Check ok).
kurzlinks.json: { "https://amzn.to/xyz": "B0..." }
"""

import argparse
import collections
import datetime
import html
import json
import os
import re
import shutil
import sys
import unicodedata
import urllib.parse
import xml.etree.ElementTree as ET

from bs4 import BeautifulSoup, NavigableString
from markdownify import MarkdownConverter

NS = {
    'wp': 'http://wordpress.org/export/1.2/',
    'content': 'http://purl.org/rss/1.0/modules/content/',
    'excerpt': 'http://wordpress.org/export/1.2/excerpt/',
}
SITENAME = 'Mama und mehr'
DOMAIN = 'mama-und-mehr.de'
# Alte Domains, deren Links auf gleichnamige Artikel zeigen (Inhalte wurden von dort übernommen)
ALTE_DOMAINS = {'mama-und-mehr.de', 'www.mama-und-mehr.de', 'paulundlotte.com', 'www.paulundlotte.com'}
ASIN_IN_URL = re.compile(r'(?:/dp/|/gp/product/|/gp/aw/d/|/exec/obidos/ASIN/|/o/ASIN/)([A-Z0-9]{10})')
AMAZON_HOST = re.compile(r'(?:^|\.)(?:amazon\.(?:de|at|com|co\.uk|fr|it|es|nl)|amzn\.(?:to|eu|com)|a\.co)$', re.I)
KNOPF_TEXT = 'Bei Amazon ansehen'
# Linktexte ohne eigene Aussage: ohne Link werden sie weggelassen
GENERISCH = re.compile(r'^\(?\s*(?:gibt es hier|nämlich diese hier|hier(?: entdecken| ansehen| anschauen| kaufen| bestellen| erhältlich)?|jetzt (?:ansehen|entdecken|kaufen)|(?:bei|auf) amazon (?:ansehen|kaufen|entdecken)|zum (?:angebot|produkt)|preis prüfen|zu amazon)\s*[*!.]*\)?$', re.I)
HEUTE = datetime.date.today().isoformat()

# Preise wie im Prüfskript (PREIS_MUSTER in packages/affiliate/src/check.js)
PREIS = re.compile(
    r'(?:\d{1,3}(?:[.   ]\d{3})+|\d+)(?:,\d{1,2}|,[-–])?\s?(?:€|EUR\b|Euro\b)|(?:€|EUR)\s?\d+(?:[.,]\d+)*(?:,[-–])?',
    re.I,
)


# ---------------------------------------------------------------------------------------------
# Einlesen

def lies_export(pfad):
    """Liest den Export und repariert kaputt gespeicherte Unicode-Escapes (\\u00e4 -> \\x00 e4)."""
    roh = open(pfad, 'rb').read().decode('utf-8', errors='replace')
    roh = re.sub(r'(?:\x00(?:1a|14))*\x14\x013', ' –', roh)  # – (Gedankenstrich), kaputt gespeichert
    roh = re.sub(r'\x00([0-9a-f]{2})', lambda m: chr(int(m.group(1), 16)) if int(m.group(1), 16) >= 0x20 else '', roh)
    roh = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', roh)
    roh = roh.replace('TTruEdge', 'TruEdge')
    return ET.fromstring(roh.encode('utf-8')).find('channel')


def meta_von(item):
    return {pm.findtext('wp:meta_key', namespaces=NS): pm.findtext('wp:meta_value', namespaces=NS) or '' for pm in item.findall('wp:postmeta', NS)}


def slug_aus(name):
    """Dateiname/ID: Kleinbuchstaben, Ziffern, Bindestriche (SCHLUESSEL_MUSTER)."""
    s = urllib.parse.unquote(name).lower()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')):
        s = s.replace(a, b)
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s


def text_kurz(text, laenge=155):
    text = re.sub(r'\s+', ' ', text).strip()
    if len(text) <= laenge:
        return text
    schnitt = text[:laenge].rsplit(' ', 1)[0].rstrip(',;:–-')
    return schnitt


def yaml_text(wert):
    return json.dumps(wert, ensure_ascii=False)


# ---------------------------------------------------------------------------------------------
# Kontext: alle Beiträge, Kategorien, Anhänge

class Kontext:
    def __init__(self, kanal, args):
        self.args = args
        self.anhaenge = {}  # id -> url
        self.kategorien = {}  # nicename -> name
        self.kategorie_ids = {}  # term_id -> nicename
        self.tags = {}  # slug -> name
        self.beitraege = []
        self.seiten = []
        self.aawp_tabellen = {}  # id -> [asin]
        for c in kanal.findall('wp:category', NS):
            nice = c.findtext('wp:category_nicename', namespaces=NS)
            self.kategorien[nice] = html.unescape(c.findtext('wp:cat_name', namespaces=NS) or nice)
            self.kategorie_ids[c.findtext('wp:term_id', namespaces=NS)] = nice
        for t in kanal.findall('wp:tag', NS):
            self.tags[t.findtext('wp:tag_slug', namespaces=NS)] = html.unescape(t.findtext('wp:tag_name', namespaces=NS) or '')
        for item in kanal.findall('item'):
            typ = item.findtext('wp:post_type', namespaces=NS)
            if typ == 'attachment':
                self.anhaenge[item.findtext('wp:post_id', namespaces=NS)] = item.findtext('wp:attachment_url', namespaces=NS)
            elif typ == 'aawp_table':
                produkte = meta_von(item).get('_aawp_table_products', '')
                self.aawp_tabellen[item.findtext('wp:post_id', namespaces=NS)] = re.findall(r's:4:"asin";s:10:"([A-Z0-9]{10})"', produkte)
            elif typ == 'post' and item.findtext('wp:status', namespaces=NS) == 'publish':
                self.beitraege.append(item)
            elif typ == 'page' and item.findtext('wp:status', namespaces=NS) == 'publish':
                self.seiten.append(item)
        # alte Slugs -> neue ID / pfad
        self.pfade = {}  # alter Slug (dekodiert) -> pfad
        self.ids = {}  # post_id -> pfad
        for b in self.beitraege:
            alt = urllib.parse.unquote(b.findtext('wp:post_name', namespaces=NS))
            self.pfade[alt] = f'/{alt}/'
            self.ids[b.findtext('wp:post_id', namespaces=NS)] = f'/{alt}/'
        self.seiten_ziel = {'impressum': '/impressum/', 'privacy-policy': '/datenschutz/', 'datenschutz': '/datenschutz/'}
        # Produkte
        self.produkte = json.load(open(args.produkte)) if args.produkte and os.path.exists(args.produkte) else {}
        self.kurzlinks = json.load(open(args.kurzlinks)) if args.kurzlinks and os.path.exists(args.kurzlinks) else {}
        self.verwendet = {}  # schluessel -> produkt (für produkte.json)
        # Bilder
        self.uploads = args.uploads
        # Bericht
        self.b = collections.defaultdict(list)
        self.asin_namen = {}  # asin -> Name aus Linktext (für die API-Runde)
        self.asin_artikel = collections.defaultdict(set)

    # -- Produkte ---------------------------------------------------------------
    def produkt(self, asin, artikel_id, name_hinweis=None):
        """Schlüssel, wenn das Produkt freigegeben ist, sonst None. Merkt sich jede ASIN für den Bericht."""
        self.asin_artikel[asin].add(artikel_id)
        if name_hinweis and asin not in self.asin_namen:
            self.asin_namen[asin] = name_hinweis
        p = self.produkte.get(asin)
        if not p or p.get('status') != 'ok' or not p.get('name'):
            return None
        schluessel = f'a-{asin.lower()}'
        self.verwendet[schluessel] = {'name': p['name'], 'asin': asin, 'geprueft': p.get('geprueft') or HEUTE}
        return schluessel

    def produkt_name(self, asin):
        p = self.produkte.get(asin)
        return (p or {}).get('name') or self.asin_namen.get(asin)

    # -- interne Links ----------------------------------------------------------
    def internes_ziel(self, url):
        """Neue URL für einen Link auf die alte Seite; '' = Link entfernen; None = kein interner Link."""
        try:
            u = urllib.parse.urlparse(html.unescape(url))
        except ValueError:
            return None
        host = (u.netloc or '').lower()
        if host and host not in ALTE_DOMAINS:
            return None
        if not host and not u.path.startswith('/'):
            return None
        pfad = urllib.parse.unquote(u.path)
        anker = f'#{u.fragment}' if u.fragment else ''
        if u.query:
            q = urllib.parse.parse_qs(u.query)
            if 'p' in q and q['p'][0] in self.ids:
                return self.ids[q['p'][0]]
        teile = [t for t in pfad.split('/') if t]
        if not teile:
            return '/'
        if teile[0] == 'wp-content':
            return ''  # Bild-/Dateilink
        if teile[0] == 'category' and len(teile) > 1:
            return f'/kategorie/{slug_aus(self.kategorien.get(teile[-1], teile[-1]))}/'
        if teile[0] == 'tag' and len(teile) > 1:
            return ''
        if teile[0] in self.pfade:
            return self.pfade[teile[0]] + anker
        if teile[0] in self.seiten_ziel:
            return self.seiten_ziel[teile[0]]
        if host in ('paulundlotte.com', 'www.paulundlotte.com'):
            return ''  # Artikel gibt es auf mama-und-mehr.de nicht
        return ''

    # -- Bilder -----------------------------------------------------------------
    def bild(self, url, artikel_id):
        """Kopiert ein Bild aus uploads nach bilder/ und liefert './bilder/<datei>' oder None."""
        m = re.search(r'/wp-content/uploads/(.+)$', urllib.parse.unquote(url or ''))
        if not m:
            return None
        rel = m.group(1)
        original = re.sub(r'-\d+x\d+(\.\w+)$', r'\1', rel)
        kandidaten = [original, rel, re.sub(r'-scaled(\.\w+)$', r'\1', original)]
        if not self.uploads:
            self.b['bilder_offen'].append((artikel_id, original))
            return None
        for k in kandidaten:
            quelle = os.path.join(self.uploads, k)
            if os.path.isfile(quelle):
                name = os.path.basename(k)
                stamm, endung = os.path.splitext(name)
                endung = endung.lower().replace('jpeg', 'jpg')
                if endung not in ('.jpg', '.png', '.webp'):
                    self.b['bild_format'].append((artikel_id, k))
                    return None
                datei = f'{slug_aus(stamm)}{endung}'
                ziel = os.path.join(self.args.site, 'src', 'content', 'blog', 'bilder', datei)
                os.makedirs(os.path.dirname(ziel), exist_ok=True)
                if not os.path.exists(ziel):
                    shutil.copyfile(quelle, ziel)
                return f'./bilder/{datei}'
        self.b['bilder_fehlen'].append((artikel_id, original))
        return None


# ---------------------------------------------------------------------------------------------
# HTML vorbereiten: Shortcodes, FAQ-Blöcke, Tabellen

def shortcodes_ersetzen(text, ktx, artikel_id):
    def box(m):
        asins = [a.strip() for a in m.group(1).split(',') if re.fullmatch(r'[A-Z0-9]{10}', a.strip())]
        return f'<produktbox data-asins="{",".join(asins)}"></produktbox>'

    def feld(m):
        asin, rest = m.group(1).strip(), m.group(2)
        wert = re.search(r'value="([^"]+)"', rest)
        wert = wert.group(1) if wert else 'title'
        if wert in ('title', 'button'):
            return f'<aawpfeld data-asin="{asin}" data-wert="{wert}"></aawpfeld>'
        return ''  # thumb, price: Amazon-Bild bzw. Preis entfällt

    def tabelle(m):
        asins = ktx.aawp_tabellen.get(m.group(1), [])
        if not asins:
            ktx.b['aawp_tabelle_leer'].append((artikel_id, m.group(1)))
        return f'<produktbox data-asins="{",".join(asins)}"></produktbox>'

    def bestseller(m):
        ktx.b['bestseller'].append((artikel_id, m.group(1)))
        return ''

    text = re.sub(r'\[amazon box="([^"]*)"[^\]]*\]', box, text)
    text = re.sub(r'\[amazon (?:fields|link)="([^"]*)"([^\]]*)\]', feld, text)
    text = re.sub(r'\[amazon table="(\d+)"[^\]]*\]', tabelle, text)
    text = re.sub(r'\[amazon bestseller="([^"]*)"[^\]]*\]', bestseller, text)
    if re.search(r'\[table id=\d+[^\]]*\]', text):
        ktx.b['tablepress'].append(artikel_id)
        text = re.sub(r'\[table id=\d+[^\]]*\]', '', text)
    text = re.sub(r'\[related_posts_by_tax[^\]]*\]', '', text)
    text = re.sub(r'<!--.*?-->', '', text, flags=re.S)
    return text


def faq_bloecke(soup):
    """Yoast- und Rank-Math-FAQ-Blöcke -> h2 'Häufige Fragen' (falls nötig) + h3-Fragen."""
    for block in soup.select('div.schema-faq, div.wp-block-rank-math-faq-block'):
        eintraege = []
        if 'schema-faq' in block.get('class', []):
            for abschnitt in block.select('div.schema-faq-section'):
                frage = abschnitt.select_one('.schema-faq-question')
                antwort = abschnitt.select_one('.schema-faq-answer')
                if frage:
                    eintraege.append((frage, antwort))
        else:
            for item in block.select('div.rank-math-faq-item'):
                eintraege.append((item.select_one('.rank-math-question'), item.select_one('.rank-math-answer')))
        neu = []
        vorher = block.find_previous(['h2', 'h3'])
        if not (vorher and vorher.name == 'h2' and re.match(r'(?:häufige fragen|häufig gestellte fragen|faq)\b', vorher.get_text(strip=True), re.I)
                and vorher.find_next(['div', 'h2', 'h3']) is block):
            h2 = soup.new_tag('h2')
            h2.string = 'Häufige Fragen'
            neu.append(h2)
        for frage, antwort in eintraege:
            h3 = soup.new_tag('h3')
            h3.string = frage.get_text(' ', strip=True) if frage else ''
            neu.append(h3)
            if antwort:
                p = soup.new_tag('div')
                for kind in list(antwort.contents):
                    p.append(kind.extract())
                neu.append(p)
        for n in reversed(neu):
            block.insert_after(n)
        block.decompose()


def tabellen_vorbereiten(soup):
    """Listen und Absätze in Tabellenzellen werden zu Zeilenumbrüchen (GFM-Tabellen kennen keine Blöcke)."""
    for zelle in soup.select('td, th'):
        for liste in zelle.find_all(['ul', 'ol']):
            punkte = [li.decode_contents().strip() for li in liste.find_all('li')]
            liste.replace_with(BeautifulSoup('<br/>'.join(punkte), 'html.parser'))
        for p in zelle.find_all(['p', 'div']):
            p.insert_after(soup.new_tag('br'))
            p.unwrap()
        for produktbox in zelle.find_all('produktbox'):
            # Box in der Zelle: nur Produktnamen als Link
            for asin in produktbox.get('data-asins', '').split(','):
                if asin:
                    f = soup.new_tag('aawpfeld')
                    f['data-asin'] = asin
                    f['data-wert'] = 'title'
                    produktbox.insert_before(f)
            produktbox.decompose()


# ---------------------------------------------------------------------------------------------
# Markdown

class Umwandler(MarkdownConverter):
    def __init__(self, ktx, artikel_id, **opt):
        super().__init__(heading_style='ATX', bullets='-', strong_em_symbol='*', escape_underscores=False,
                         escape_asterisks=False, table_infer_header=True, **opt)
        self.ktx = ktx
        self.artikel_id = artikel_id

    def convert_produktbox(self, el, text, *args, **kw):
        asins = [a for a in el.get('data-asins', '').split(',') if a]
        return f'\n\n⟦BOX:{",".join(asins)}⟧\n\n' if asins else ''

    def convert_aawpfeld(self, el, text, *args, **kw):
        return f'⟦{"KNOPF" if el.get("data-wert") == "button" else "TITEL"}:{el.get("data-asin")}⟧'

    def convert_a(self, el, text, *args, **kw):
        # Leerzeichen am Rand des Linktexts (<a><strong>X</strong> </a>Wort) vor bzw. hinter den Link stellen
        vorne = ' ' if text[:1].isspace() else ''
        hinten = ' ' if text[-1:].isspace() else ''
        ergebnis = self.convert_a_innen(el, text)
        return f'{vorne}{ergebnis}{hinten}' if ergebnis.strip() else (vorne or hinten)

    def convert_a_innen(self, el, text):
        href = (el.get('href') or '').strip()
        anker = text.strip()
        if not href or href.startswith('['):
            return text
        if re.search(r'XXX', href, re.I):
            # Platzhalter-Link aus dem alten Ablauf: generischen Linktext entfernen, sonst Text behalten
            return '' if GENERISCH.match(anker) else anker
        try:
            host = urllib.parse.urlparse(href).netloc.lower().split(':')[0]
        except ValueError:
            return text
        if AMAZON_HOST.search(host or ''):
            asin = None
            m = ASIN_IN_URL.search(href)
            if m:
                asin = m.group(1)
            elif 'amzn.' in host or host == 'a.co':
                asin = self.ktx.kurzlinks.get(href.split('?')[0]) or self.ktx.kurzlinks.get(href)
                if not asin:
                    self.ktx.b['kurzlinks_offen'].append((self.artikel_id, href))
            if not asin:
                if not m and 'amzn.' not in host:
                    self.ktx.b['amazon_ohne_asin'].append((self.artikel_id, href))
                return '' if GENERISCH.match(re.sub(r'[*_]', '', anker).strip()) else anker
            sauber = re.sub(r'[*_]', '', anker)
            name = sauber if 3 < len(sauber) < 120 and not re.search(r'amazon|ansehen|kaufen|preis|hier|klick', sauber, re.I) else None
            if not anker and not el.find('img'):
                return ''  # leerer Link (nur Leerzeichen): nicht durch den Produkttitel ersetzen
            return f'⟦LINK:{asin}:{anker}⟧' if anker else f'⟦TITEL:{asin}⟧'
        ziel = self.ktx.internes_ziel(href)
        if ziel is not None:
            if not ziel:
                return anker
            return f'[{anker}]({ziel})' if anker else ''
        if href.startswith(('http://', 'https://')):
            return f'[{anker}]({href})' if anker else ''
        return anker

    def convert_img(self, el, text, *args, **kw):
        quelle = el.get('src') or ''
        lokal = self.ktx.bild(quelle, self.artikel_id)
        if not lokal:
            return ''
        alt = (el.get('alt') or '').strip()
        if not alt:
            fig = el.find_parent('figure')
            cap = fig.find('figcaption') if fig else None
            alt = cap.get_text(' ', strip=True) if cap else ''
        if not alt:
            alt = self.ktx.titel_aktuell
        alt = alt.replace('[', '(').replace(']', ')')
        return f'![{alt}]({lokal})'

    def convert_figcaption(self, el, text, *args, **kw):
        t = text.strip()
        return f'\n\n*{t}*\n\n' if t else ''

    def convert_h1(self, el, text, *args, **kw):
        return f'\n\n## {text.strip()}\n\n'


def marker_aufloesen(md, ktx, artikel_id):
    """⟦…⟧-Marker -> produkt:-Links; höchstens ein Link je Produkt und Abschnitt, keine Links in Überschriften."""
    zeilen_aus = []
    benutzt = set()
    md = re.sub(r'[ \t]*(⟦BOX:[^⟧]*⟧)[ \t]*', r'\n\n\1\n\n', md)  # Produktbox nie mit Text in einer Zeile
    for zeile in md.split('\n'):
        ist_ueberschrift = bool(re.match(r'#{1,6} ', zeile))
        if ist_ueberschrift:
            benutzt = set()

        def link(asin, text):
            schluessel = ktx.produkt(asin, artikel_id, re.sub(r'[*_]', '', text) if text else None)
            if not schluessel or ist_ueberschrift or schluessel in benutzt:
                return text
            benutzt.add(schluessel)
            return f'[{text}](produkt:{schluessel})'

        def ersetze(m):
            art, rest = m.group(1), m.group(2)
            if art == 'LINK':
                asin, text = rest.split(':', 1)
                ergebnis = link(asin, text)
                if ergebnis == text and GENERISCH.match(re.sub(r'[*_]', '', text).strip()):
                    return ''
                return ergebnis
            if art == 'TITEL':
                name = ktx.produkt_name(rest)
                ktx.produkt(rest, artikel_id)
                return link(rest, name) if name else ''
            if art == 'KNOPF':
                schluessel = ktx.produkt(rest, artikel_id)
                if not schluessel or ist_ueberschrift or schluessel in benutzt:
                    return ''
                benutzt.add(schluessel)
                return f'[{KNOPF_TEXT}](produkt:{schluessel})'
            if art == 'BOX':
                punkte = []
                for asin in rest.split(','):
                    name = ktx.produkt_name(asin)
                    ktx.produkt(asin, artikel_id)
                    if ktx.produkt(asin, artikel_id) and name:
                        punkte.append(f'- **{link(asin, name)}**')
                return '\n'.join(punkte)
            return ''

        zeilen_aus.append(re.sub(r'⟦(LINK|TITEL|KNOPF|BOX):([^⟧]*)⟧', ersetze, zeile))
    return '\n'.join(zeilen_aus)


def aufraeumen(md):
    md = md.replace(' ', ' ')
    md = re.sub(r'[ \t]+\n', '\n', md)
    md = re.sub(r'\n{3,}', '\n\n', md)
    # leere Listenpunkte und Tabellenzeilen ohne Inhalt
    md = re.sub(r'^\s*-\s*\*\*\s*\*\*\s*$', '', md, flags=re.M)
    md = re.sub(r'^\s*[-*]\s*$', '', md, flags=re.M)
    md = re.sub(r'\*\*[ \t]*\*\*', '', md)  # leerer Fettdruck, nur innerhalb einer Zeile
    md = re.sub(r'\s*\(\s*\)', '', md)  # leere Klammern nach entfernten Links
    md = re.sub(r'(?<=[\w*)]) +([.,;:!?])(?=\s|$)', r'\1', md)  # Leerzeichen vor Satzzeichen
    # fehlendes Leerzeichen nach Fettdruck; Paare von links nach rechts, damit nie das schließende ** eines
    # Fettdrucks mit dem öffnenden des nächsten gepaart wird (das ergab „** text**“)
    md = re.sub(r'\*\*[^*\n]+?\*\*', lambda m: m.group(0) + (' ' if re.match(r'[A-Za-zÄÖÜäöüß]', m.string[m.end():m.end() + 1]) else ''), md)
    # Leerzeichen innen am Rand eines Fettdrucks („**Text **“ wird nicht fett) nach außen stellen
    md = re.sub(r'\*\*([ \t]*)([^*\n]*?[^*\s])([ \t]*)\*\*', lambda m: (' ' if m.group(1) and m.start() and m.string[m.start() - 1] != '\n' else '') + f'**{m.group(2)}**' + (' ' if m.group(3) else ''), md)
    md = re.sub(r'(?<=\S)  +(?=\S)', ' ', md)
    md = re.sub(r'\n{3,}', '\n\n', md)
    return md.strip() + '\n'


def preise_entfernen(md, ktx, artikel_id):
    """Preise sind verboten (veralten, Amazon-Regeln). Klammern mit Preis und Preisspalten fallen weg,
    übrige Fundstellen kommen in den Bericht."""
    zeilen = md.split('\n')
    # Tabellen: Spalte mit Kopf 'Preis' entfernen
    i = 0
    while i < len(zeilen):
        if zeilen[i].startswith('|') and i + 1 < len(zeilen) and re.match(r'^\|\s*:?-{3,}', zeilen[i + 1]):
            kopf = [c.strip() for c in zeilen[i].strip('|').split('|')]
            weg = [j for j, c in enumerate(kopf) if re.search(r'\bpreis', c, re.I)]
            j = i
            while j < len(zeilen) and zeilen[j].startswith('|'):
                if weg:
                    zellen = zeilen[j].strip().strip('|').split('|')
                    zellen = [z for k, z in enumerate(zellen) if k not in weg]
                    zeilen[j] = '| ' + ' | '.join(z.strip() for z in zellen) + ' |'
                j += 1
            i = j
            continue
        i += 1
    md = '\n'.join(zeilen)
    md = re.sub(r'\s*\((?:[^()]*?)' + PREIS.pattern + r'(?:[^()]*?)\)', '', md, flags=re.I)
    md = re.sub(r'(?:Preis|UVP|Kosten)(?:\s*\(ca\.\))?:\s*(?:ab\s+|ca\.\s+|rund\s+|um die\s+)?' + PREIS.pattern + r'[^\n|]*?(?=\s*(?:\n|\||<br|$))', '', md, flags=re.I)
    for m in PREIS.finditer(md):
        start = md.rfind('\n', 0, m.start()) + 1
        ende = md.find('\n', m.end())
        ktx.b['preise'].append((artikel_id, md[start:ende if ende > 0 else None].strip()[:200]))
    return md


# ---------------------------------------------------------------------------------------------

def yoast_text(vorlage, titel):
    if not vorlage:
        return ''
    t = vorlage
    t = t.replace('%%title%%', titel).replace('%%sitename%%', SITENAME).replace('%%sep%%', '-')
    t = t.replace('%title%', titel).replace('%sitename%', SITENAME).replace('%sep%', '-')
    t = t.replace('%%currentyear%%', str(datetime.date.today().year)).replace('%currentyear%', str(datetime.date.today().year))
    t = re.sub(r'%%?[a-z_]+%%?', '', t)
    t = t.replace('| Paul & Lotte', '').replace('Paul & Lotte', SITENAME)
    return re.sub(r'\s+', ' ', html.unescape(t)).strip(' -|')


def wandle(item, ktx):
    meta = meta_von(item)
    alt_slug = urllib.parse.unquote(item.findtext('wp:post_name', namespaces=NS))
    artikel_id = slug_aus(alt_slug)
    titel = html.unescape(item.findtext('title') or '').strip()
    ktx.titel_aktuell = titel
    roh = item.findtext('content:encoded', namespaces=NS) or ''
    # In manchen Antworten stehen JSON-Escapes ohne Backslash (u003c = <), so auch live sichtbar
    for code, zeichen in (('u003c', '<'), ('u003e', '>'), ('u0022', '"'), ('u0026amp;', '&amp;'), ('u0026', '&amp;'), ('u0027', "'")):
        roh = roh.replace(code, zeichen)

    roh = shortcodes_ersetzen(roh, ktx, artikel_id)
    soup = BeautifulSoup(roh, 'lxml')
    faq_bloecke(soup)
    tabellen_vorbereiten(soup)
    for weg in soup.select('script, style, noscript, .wp-block-luckywp-tableofcontents, .lwptoc'):
        weg.decompose()
    koerper = soup.body or soup
    md = Umwandler(ktx, artikel_id).convert_soup(koerper)
    md = marker_aufloesen(md, ktx, artikel_id)
    md = preise_entfernen(md, ktx, artikel_id)
    md = aufraeumen(md)

    if re.search(r'\[PRODUKT \d|\[AFFILIATE-LINK|ASIN-PRODUKT', md):
        ktx.b['platzhalter'].append(artikel_id)

    # Frontmatter
    seo = yoast_text(meta.get('_yoast_wpseo_title'), titel)
    seo_titel = None
    if seo and seo not in (titel, f'{titel} - {SITENAME}', f'{titel} | {SITENAME}'):
        seo_titel = seo
    beschreibung = yoast_text(meta.get('_yoast_wpseo_metadesc') or meta.get('rank_math_description'), titel)
    if not beschreibung:
        erster = re.search(r'^(?![#|>!\-\d*])(.{60,})$', md, re.M)
        beschreibung = text_kurz(re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', erster.group(1)) if erster else titel)
        beschreibung = re.sub(r'[*_`]', '', beschreibung)
    if PREIS.search(beschreibung):
        beschreibung = PREIS.sub('', beschreibung).replace('  ', ' ')

    kats = [c.get('nicename') for c in item.findall('category') if c.get('domain') == 'category']
    tags = [ktx.tags.get(c.get('nicename'), html.unescape(c.text or '')) for c in item.findall('category') if c.get('domain') == 'post_tag']
    primaer = ktx.kategorie_ids.get(meta.get('_yoast_wpseo_primary_category') or meta.get('rank_math_primary_category') or '')
    kat = primaer or next((k for k in kats if k != 'uncategorized'), None)
    kategorie = ktx.kategorien.get(kat, 'Ratgeber') if kat and kat != 'uncategorized' else 'Ratgeber'
    tags = [t for t in dict.fromkeys(t.strip() for t in tags) if t] or [kategorie]

    pub = (item.findtext('wp:post_date', namespaces=NS) or HEUTE)[:10]
    upd = max(pub, (item.findtext('wp:post_modified', namespaces=NS) or pub)[:10])
    keyword = (meta.get('_yoast_wpseo_focuskw') or meta.get('rank_math_focus_keyword') or '').split(',')[0].strip()
    keyword = keyword or alt_slug.replace('-', ' ').replace('_', ' ')
    affiliate = 'produkt:' in md or bool(re.search(r'tidd\.ly|sca_ref=|awin1\.com|partner|ref=', md))

    titelbild = ktx.bild(ktx.anhaenge.get(meta.get('_thumbnail_id', ''), ''), artikel_id)

    fm = {
        'title': titel,
        'description': beschreibung,
        'pubDate': pub,
        'updatedDate': upd,
        'category': kategorie,
        'tags': tags,
        'affiliate': affiliate,
        'keyword': keyword,
        'pfad': f'/{alt_slug}/',
    }
    if seo_titel:
        fm['seoTitel'] = seo_titel
    if titelbild:
        fm['heroImage'] = titelbild
        fm['heroAlt'] = titel[:125]
    if artikel_id in ktx.b['platzhalter']:
        fm['draft'] = True
    kopf = '\n'.join(f'{k}: {yaml_text(v) if not isinstance(v, bool) else str(v).lower()}' for k, v in fm.items())
    return artikel_id, f'---\n{kopf}\n---\n\n{md}'


def weiterleitungen(ktx, artikel_daten):
    """vercel.json: alte WordPress-URLs, die keine Artikel sind, per 301/308 auf die neuen Seiten."""
    kategorien_neu = {slug_aus(d['category']) for d in artikel_daten if not d.get('draft')}
    tags_neu = {slug_aus(t) for d in artikel_daten if not d.get('draft') for t in d['tags']}
    r = []

    def weiter(quelle, ziel):
        r.append({'source': quelle, 'destination': ziel, 'permanent': True})

    for nice, name in sorted(ktx.kategorien.items()):
        neu = slug_aus(name)
        ziel = f'/kategorie/{neu}/' if neu in kategorien_neu else '/blog/'
        weiter(f'/category/{nice}', ziel)
        weiter(f'/category/{nice}/:rest*', ziel)
    weiter('/category/:rest*', '/blog/')
    for wp_slug, name in sorted(ktx.tags.items()):
        neu = slug_aus(name)
        weiter(f'/tag/{wp_slug}/:rest*', f'/tag/{neu}/' if neu in tags_neu else '/blog/')
    for seite in ktx.seiten:
        alt = seite.findtext('wp:post_name', namespaces=NS)
        if alt in ('impressum',):
            continue
        weiter(f'/{alt}', ktx.seiten_ziel.get(alt, '/'))
    for d in artikel_daten:
        if d.get('draft'):
            weiter(d['pfad'].rstrip('/'), f"/kategorie/{slug_aus(d['category'])}/" if slug_aus(d['category']) in kategorien_neu else '/blog/')
    weiter('/page/:n', '/blog/')
    weiter('/author/:rest*', '/ueber-uns/')
    weiter('/feed', '/rss.xml')
    weiter('/comments/feed', '/rss.xml')
    weiter('/:artikel/feed', '/:artikel/')
    for alt in ('sitemap.xml', 'sitemap_index.xml', 'post-sitemap.xml', 'page-sitemap.xml', 'category-sitemap.xml', 'post_tag-sitemap.xml', 'author-sitemap.xml', 'wp-sitemap.xml'):
        weiter(f'/{alt}', '/sitemap-index.xml')
    return {'$schema': 'https://openapi.vercel.sh/vercel.json', 'trailingSlash': True, 'redirects': r}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--export', required=True)
    ap.add_argument('--site', required=True)
    ap.add_argument('--bericht', required=True)
    ap.add_argument('--uploads')
    ap.add_argument('--produkte')
    ap.add_argument('--kurzlinks')
    args = ap.parse_args()

    kanal = lies_export(args.export)
    ktx = Kontext(kanal, args)
    ordner = os.path.join(args.site, 'src', 'content', 'blog')
    os.makedirs(ordner, exist_ok=True)
    for alt in os.listdir(ordner):
        if alt.endswith('.md') and alt != '.gitkeep':
            os.remove(os.path.join(ordner, alt))

    ids = collections.Counter()
    urls = []
    artikel_daten = []
    for item in ktx.beitraege:
        artikel_id, inhalt = wandle(item, ktx)
        kopf = dict(re.findall(r'^(\w+): (.*)$', inhalt.split('\n---', 1)[0], re.M))
        artikel_daten.append({k: (json.loads(v) if v not in ('true', 'false') else v == 'true') for k, v in kopf.items()})
        ids[artikel_id] += 1
        if ids[artikel_id] > 1:
            artikel_id = f'{artikel_id}-{ids[artikel_id]}'
        open(os.path.join(ordner, f'{artikel_id}.md'), 'w', encoding='utf-8').write(inhalt)
        urls.append((item.findtext('link'), artikel_id))

    json.dump(weiterleitungen(ktx, artikel_daten), open(os.path.join(args.site, 'vercel.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    produkte = dict(sorted(ktx.verwendet.items()))
    json.dump(produkte, open(os.path.join(args.site, 'affiliate', 'produkte.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    os.makedirs(args.bericht, exist_ok=True)
    asins = {a: {'name_aus_linktext': ktx.asin_namen.get(a), 'artikel': sorted(ktx.asin_artikel[a])} for a in sorted(ktx.asin_artikel)}
    json.dump(asins, open(os.path.join(args.bericht, 'asins.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({k: v for k, v in ktx.b.items()}, open(os.path.join(args.bericht, 'befunde.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(args.bericht, 'urls.tsv'), 'w') as f:
        for alt, neu in urls:
            f.write(f'{alt}\t{neu}\n')
    print(f'{len(urls)} Artikel, {len(produkte)} Produkte verlinkt, {len(asins)} ASINs gesamt')
    for k, v in ktx.b.items():
        print(f'  {k}: {len(v)}')


if __name__ == '__main__':
    main()
