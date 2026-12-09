# Umzug mama-und-mehr.de (WordPress → Astro)

Die 306 veröffentlichten WordPress-Artikel sind **Bestandsartikel**: Sie behalten ihre alte URL direkt unter der
Domain (`pfad: '/babymatratze/'` im Frontmatter, Route `src/pages/[alt].astro`). Neue Artikel kommen wie bei allen
Blogs unter `/blog/<slug>/`. Für Bestandsartikel sind die Regeln für neue Artikel (Wortzahl, FAQ, Titelbild, Grafik,
interne Links, Test-Formulierungen, Preise, Description-Länge) nur Warnungen; Amazon-Links, Platzhalter und tote
Links bleiben Fehler (`packages/affiliate/src/check.js`, `BESTAND_PFAD_MUSTER`).

## Erneut umwandeln

Der Konverter überschreibt alle Artikel in `src/content/blog/`, `affiliate/produkte.json` und `vercel.json`.
Den WordPress-Export (`mamaundmehr.WordPress.2026-12-09.xml`) nicht ins Repository legen: Er enthält E-Mail-Adressen,
und das Repository ist öffentlich.

```bash
pip install --break-system-packages markdownify beautifulsoup4 lxml
python3 -I umzug/umwandeln.py --export <export.xml> --site . --bericht umzug/bericht \
  [--uploads <wp-content/uploads>] [--produkte umzug/produkte-status.json] [--kurzlinks umzug/kurzlinks.json]
npx astro build && python3 -I umzug/abgleich.py umzug/bericht/urls.tsv . <export.xml>
```

- `--uploads`: Ordner `wp-content/uploads` der alten Seite. Titelbilder und Bilder im Text werden nach
  `src/content/blog/bilder/` kopiert.
- `--produkte`: Ergebnis der Creators API je ASIN (`umzug/bericht/asins.json` listet alle 1.130 ASINs mit den
  Artikeln, in denen sie vorkommen): `{ "B0…": { "name": "…", "status": "ok", "geprueft": "JJJJ-MM-TT" } }`.
  Nur `status: "ok"` wird verlinkt; Produktboxen (AAWP) werden zu Listen mit `produkt:`-Links, nicht lieferbare
  Produkte fallen weg.
- `--kurzlinks`: aufgelöste amzn.to-Links `{ "https://amzn.to/…": "B0…" }` (offen: `befunde.json`, `kurzlinks_offen`).

## Befunde (`bericht/befunde.json`)

- `bestseller`: AAWP-Bestsellerlisten (live aus Amazon), entfallen. Texte wie „Liste wird laufend aktualisiert“ prüfen.
- `aawp_tabelle_leer`: AAWP-Tabellen, die es im Export nicht mehr gibt.
- `tablepress`: TablePress-Tabellen, deren Inhalt nicht im Export ist.
- `preise`: Preisangaben im Text (Bestandsartikel: Warnung).
- `platzhalter`: Artikel mit Platzhaltern, als Entwurf übernommen und per `vercel.json` weitergeleitet.
- `amazon_ohne_asin`: Amazon-Suchlinks, Wunschlisten-Links u. Ä., als Text übernommen.
