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

## Stand Produktprüfung (09.12.2026)

- `produkte-status.json`: 1.182 ASINs (1.128 aus `asins.json`, 54 nur aus Kurzlinks) über die Creators API
  (`partnerTag` ltkholdings-21) geprüft. Regel wie im Skill `/produkte-pruefen`: `ok` nur mit einem Angebot
  „IN_STOCK“ oder „IN_STOCK_SCARCE“; „Gewöhnlich versandfertig in …“ (LEADTIME), Vorbestellung und ohne Angebot =
  `nicht lieferbar`; nicht in der Antwort = `nicht gefunden`. `name` ist automatisch aus dem Amazon-Titel gekürzt.
- `kurzlinks.json`: 125 von 128 amzn.to-Links aufgelöst. Offen: `amzn.to/3XaksAy` (Kategorieseite, keine ASIN),
  `amzn.to/475u727vor` und `amzn.to/4f9tMxuvor` (im Text mit „vor“ verklebt, führen auf die Startseite).
- Konverter mit `--produkte` und `--kurzlinks` gelaufen (zunächst ohne `--uploads`, siehe „Stand Bilder“): 257 von 310 Artikeln
  mit Affiliate-Links (1.460 `produkt:`-Links, 623 Produkte in `affiliate/produkte.json`).
- Korrekturen im Konverter: Fettdruck mit Leerzeichen am Rand („** Text**“, auf der Seite als Sternchen sichtbar;
  vorher 1.298 Stellen), fehlendes Leerzeichen nach Links, leere Amazon-Links wurden zum Produkttitel,
  Produktboxen verschluckten den Fettdruck des folgenden Absatzes.
- Bleibt wie im Original: Fettdruck über eine ganze Liste (`/baby-erstausstattung/`), „ausgestattet**. Und er**“
  (`/bollerwagen/`), „robust**,“ (`/sitzsack/`), Link mitten im Wort (`/magnetbausteine_test/`).

## Stand Bilder (09.12.2026)

- `wp-content/uploads` liegt als freigegebener Google-Drive-Ordner vor (Unterordner `uploads/uploads/<Jahr>/<Monat>`).
  Geladen wurden nur die 484 Dateien, die die Artikel brauchen (Liste `bilder_offen` aus dem Lauf ohne `--uploads`):
  422 Originale, bei 62 Bildern (vor allem `2025/07`) gibt es kein Original mehr, dann die größte Variante
  (z. B. `-1024x768.jpg`), die auch im Artikel verlinkt war. Dateiliste über
  `https://drive.google.com/embeddedfolderview?id=<Ordner-ID>`, Download über
  `https://drive.usercontent.google.com/download?id=<Datei-ID>&export=download`.
- Konverter mit `--uploads` gelaufen: keine Bilder offen oder fehlend. 308 Artikel mit Titelbild, 184 Bilder im Text
  in 58 Artikeln, 475 Dateien (55 MB) in `src/content/blog/bilder/`. Abgleich unverändert (307 URLs erreichbar).
- Die alten Titelbilder sind meist 1024 × 1024 px (quadratisch); das Layout zeigt sie im Bannerformat, das
  Prüfskript warnt nur (Bestandsartikel). Sehr klein: `/rutschautos-kleinkinder-leise-kippsicher-und-langlebig-im-vergleich/`
  (150 × 150 px) und `/luftreiniger-fuer-allergiker-test-2026-die-besten-geraete-fuer-familien/` (266 × 443 px);
  beim Überarbeiten (`/artikel-aktualisieren`) durch ein Titelbild aus Canva ersetzen.

## Befunde (`bericht/befunde.json`)

- `bestseller`: AAWP-Bestsellerlisten (live aus Amazon), entfallen. Texte wie „Liste wird laufend aktualisiert“ prüfen.
- `aawp_tabelle_leer`: AAWP-Tabellen, die es im Export nicht mehr gibt.
- `tablepress`: TablePress-Tabellen, deren Inhalt nicht im Export ist.
- `preise`: Preisangaben im Text (Bestandsartikel: Warnung).
- `platzhalter`: Artikel mit Platzhaltern, als Entwurf übernommen und per `vercel.json` weitergeleitet.
- `amazon_ohne_asin`: Amazon-Suchlinks, Wunschlisten-Links u. Ä., als Text übernommen.

## Nach dem Umzug von Hand geändert

Ein erneuter Lauf des Konverters überschreibt diese Änderungen; danach von Hand wiederherstellen.

- 15.12.2026: `kinderkameras-im-vergleich-robust-altersgerecht-kreativ` in `/kinderkamera/` zusammengelegt
  (Artikel gelöscht, 301 in `vercel.json`); `/zahnbuerste_kinder/`, `/kinderkamera/` und
  `/stilleinlagen-wegwerf-oder-waschbar-passform-hygiene-einfach-erklaert/` überarbeitet (Sistrix-Seite-2-Keywords).
- 16.12.2026: Zahnbürsten-Artikel `elektrische-zahnbuerste-kinder-ab-3`, `elektrische-zahnbuerste-kinder-ab-6`,
  `elektrische-kinderzahnbuersten-ab-wann-sinnvoll-und-worauf-du-wirklich-achten-solltest`,
  `elektrische-kinderzahnbuersten-im-vergleich-sanft-putzen-mit-timer-kurz-klar` und
  `elektrische-kinderzahnbuerste-ab-6-jahren-die-3-besten-modelle-im-ehrlichen-mama-test` in `/zahnbuerste_kinder/`
  zusammengelegt (Artikel und ungenutzte Bilder gelöscht, 301 in `vercel.json`). Jahreszahlen aus 49 Titeln und
  `heroAlt`-Texten entfernt.
- 16.12.2026: Babyphone-Artikel `babyphone-mit-kamera-im-vergleich`, `babyphone-mit-kamera` (`/babyphone_mit_kamera/`),
  `babyphone-test` und `die-besten-babyphones-mit-kamera-app` in `/babyphone/` zusammengelegt (neu geschrieben,
  neue Bilder; alte Artikel und ungenutzte Bilder gelöscht, 301 in `vercel.json`). Links darauf in
  `stillkissen-im-test`, `baby-erstausstattung-checkliste`, `die-besten-nachtlichter-bewegungsmelder`,
  `babybett-schlafumgebung` (unpassende Linktexte, Link entfernt) und `philips-avent-scd713-test` angepasst.
- 16.12.2026: Weitere Duplikate zusammengelegt (neu geschrieben, neue Bilder; alte Artikel, ungenutzte Bilder und
  Amazon-Produktbilder gelöscht, 301 in `vercel.json`): `wickelrucksack-vergleich` und `wickelrucksaecke-fuer-unterwegs`
  in `/wickelrucksack-und-wickeltaschen/`, `tiptoi-buecher-2` (`/tiptoi_buecher/`) in `/tiptoi-buecher/`,
  `babymatratze-auswaehlen-haertegrad-materialien-sicherheit-worauf-es-ankommt` in `/babymatratze/`,
  `smoothie-maker-to-go` in `/smoothie-maker/`.
- 02.01.2027: Duplikate zusammengelegt (neu geschrieben mit Quellen, neue Canva-Bilder; alte Artikel, ungenutzte
  Bilder und Amazon-Produktbilder gelöscht, 301 in `vercel.json`): `reisebett-baby-test-2026` und
  `reisebett-baby-im-vergleich` in `/reisebett/`; `wickeltisch-heizstrahler-im-vergleich-sicher-waehlen-richtig-montieren-starke-leistung`
  und `wickeltisch-heizstrahler-im-vergleich-sicher-wohlig-warm` in den neuen Artikel `/blog/wickeltisch-heizstrahler/`;
  `stillkissen-vergleich-die-besten-ergonomischen-stuetzenden-waschbaren-stillkissen-im-test` in `/stillkissen-im-test/`.
  Tag-Weiterleitungen auf nicht mehr vorhandene Tag-Seiten (`baby-reisebett`, Babyphone-Tags) zeigen jetzt auf
  `/reisebett/` bzw. `/babyphone/`.
- 02.01.2027: weitere Duplikate zusammengelegt (gleiches Vorgehen): `spielkuechen-vergleich-die-besten-robusten-und-fantasieanregenden-kinderkuechen-im-test`
  in `/spielkueche/`; `matschkueche-wassertisch-altersempfehlung-sicherheit-pflege` in `/matschkueche/`;
  `trinklernbecher-im-vergleich-die-besten-auslaufsicheren-bpa-freien-modelle-fuer-babys-und-kleinkinder` in
  `/trinklernbecher-fuer-kleinkinder-zahnschonend-auslaufsicher/`.
- 02.01.2027: letzte Duplikate zusammengelegt (gleiches Vorgehen): `sensorik-spielzeug-f0fcr-babys-sichere-auswahl-und-nachhaltige-materialien`
  und `sensorik-spielzeug-fuer-babys-sichere-auswahl-materialien` in den neuen Artikel `/blog/sensorik-spielzeug-baby/`;
  die vier Wischroboter-Artikel (`leise-wischroboter-im-vergleich-…`, `wischroboter-im-vergleich-leise-smart-…`,
  `wischroboter-vergleich-die-leisesten-…`, `wischroboter-vergleich-leise-helfer-…`) in den neuen Artikel `/blog/wischroboter/`;
  `bester-saugroboter` in `/saugroboter/`.
