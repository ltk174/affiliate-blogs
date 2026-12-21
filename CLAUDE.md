# Affiliate-Blogs: Arbeitsregeln

Ein Repository für alle Blogs (npm workspaces). Jeder Blog ist ein Astro-Projekt unter `sites/<domain>/`
mit eigenem Vercel-Projekt (Root Directory `sites/<domain>`). Affiliate-System und Prüfskript gibt es nur
einmal in `packages/affiliate/`. Grundlage: „Leitfaden v2: Affiliate-Blogs mit Claude in der Cloud“.

```
CLAUDE.md                         diese Regeln
betreiber.json                    Betreiberangaben für Impressum/Datenschutz aller Blogs (zentral)
.claude/skills/                   /keywords, /naechste-artikel, /freigeben, /artikel-aktualisieren, /titelbild,
                                  /produkte-pruefen, /logo
packages/affiliate/               Remark-Plugin produkt:-Links, HinweisBox, Prüfskript (affiliate-check)
sites/vorlage/                    Ausgangspunkt für neue Blogs (nicht veröffentlichen)
sites/<domain>/
  site.config.json                blogId, Name, Domain, Sprache, Anrede, Farben, amazonTag, Hosting,
                                  canva (ordnerId, vorlageId der Titelbild-Vorlage),
                                  autor (name, foto, beschreibung), logo (datei, zeichen)
                                  (optional "betreiber": einzelne Felder aus betreiber.json überschreiben)
  STIL.md                         Ton, Zielgruppe, Themengrenzen, Bildstil dieses Blogs
  affiliate/produkte.json         geprüfte Produkte (aus dem Content-Plan übernommen)
  src/content/blog/<slug>.md      die Artikel (Dateiname = Slug, URL https://<domain>/blog/<slug>/)
  src/content/blog/bilder/        Titelbilder <slug>.jpg und Grafiken im Text (aus Canva):
                                  <slug>-vergleich.jpg, <slug>-schaubild.jpg, <slug>-steckbrief.jpg
  src/inhalte/ueber-uns.md        Text der Über-uns-Seite
  src/inhalte/<autor.foto>        Foto des Autors (vom Nutzer hochgeladen)
  src/inhalte/logo.svg            Logo (Bildmarke + Schriftzug) für die Kopfzeile, vom Nutzer gewählt (/logo)
  src/inhalte/logo-zeichen.svg    nur die quadratische Bildmarke: Favicon, /logo.png (Organization-Logo)
  src/inhalte/logo-entwurf.json   Entwurf, aus dem scripts/logo.js das Logo erzeugt (für spätere Änderungen)
```

Befehle (im Repository-Wurzelverzeichnis):

- `npm install`: einmal pro Sitzung bzw. nach neuem Blog
- `npm run check -w sites/<domain>`: Prüfskript (Exit-Code 1 bei Fehlern)
- `npm run build -w sites/<domain>`: Prüfung + Astro-Build + Prüfung der gebauten Seite
- `npm run dev -w sites/<domain>`: Dev-Server (zeigt auch Entwürfe mit `draft: true`)
- `npm test`: Tests des Affiliate-Pakets (inkl. Ende-zu-Ende-Build der Vorlage)
- `npm run neuer-blog -- --domain … --blog-id … --name … --sprache de-AT --tag …-21 [--farben …]`
- `npm run farben-pruefen -- "<Vorschlag 1>" "<Vorschlag 2>" "<Vorschlag 3>"`: Farbschemata prüfen (Kontrast, Abstand)
- `LOGO_WERKZEUG=/tmp/logo-werkzeug npm run logo -- --site sites/<domain> <a.json> <b.json> --aus <ordner>`:
  Logo-Vorschläge als SVG erzeugen und Vorschau rendern (Skill `/logo`; opentype.js liegt bewusst außerhalb des Repos)

## Content-Plan

- Google Sheet „Content-Plan Affiliate-Blogs“:
  https://docs.google.com/spreadsheets/d/1ab-B7oRgRgc6Wcnx6ra-u3tNqgBVT5o5KocX48_7jRM/edit
  (Spreadsheet-ID `1ab-B7oRgRgc6Wcnx6ra-u3tNqgBVT5o5KocX48_7jRM`, Zugriff über den Google-Drive-/Sheets-Connector).
- Arbeits-Tabs: **Blogs**, **Keywords**, **Produkte**. Dazu „Listen“ (erlaubte Werte) und „Anleitung“.
- Tab **Status**: Übersicht je Blog (veröffentlicht, letzter Artikel, Tage seit dem letzten Artikel, Artikel der
  letzten 7 Tage, noch nicht geschriebene Keywords nach Status). Besteht nur aus Formeln über Blogs und Keywords und
  aktualisiert sich selbst: **nie beschreiben**. Neue Blogs (Tab Blogs) erscheinen automatisch. Formeln im Sheet mit
  `;` als Trennzeichen schreiben (Gebietsschema de_DE).
- Farbe der Spaltenköpfe: blau = Nutzer, grün = Claude, braun = beide, grau = Formel.
- **Formelspalten nie beschreiben, auch nicht mit leeren Werten** (ARRAYFORMULA in Zeile 1, sonst #REF!):
  Keywords **I „Score“** und **N „Geprüfte Produkte“**, Produkte **E „Amazon-Link (ohne Tracking)“**.
  Neue Zeilen deshalb abschnittsweise schreiben (Keywords A:H, J:M, O:T; Produkte A:D, F:M).
- Zeilen nie löschen (Schutz vor doppelten Themen); Verworfenes bekommt Status „Verworfen“ + Grund in „Notiz“.
- In Zeilen, die der Nutzer bearbeitet hat, nur Status, Slug, URL, Veröffentlicht am, PR / Vorschau und Notiz ändern.
- Datumswerte als `TT.MM.JJJJ` mit `USER_ENTERED` schreiben.
- Zeilen mit „BEISPIEL“ in der Notiz ignorieren.

Spalten:

- **Blogs:** Blog-ID | Domain | Nische / Themen | Land (Sistrix-Index `de`/`at`) | Amazon-Tracking-ID | Wettbewerber (Domains) | Ausschlüsse | Max. Artikel/Woche | Auto-Freigabe ab Score | Aktiv | Produkte automatisch freigeben
- **Keywords:** ID (K-0001 fortlaufend) | Blog-ID | Haupt-Keyword | Neben-Keywords | Suchvolumen | Konkurrenz (0–100) | Suchintention | SERP-Chance | *Score* | Saison (Gipfel) | Artikeltyp | Priorität (1–3) | Status | *Geprüfte Produkte* | Slug | URL | Veröffentlicht am | PR / Vorschau | Notiz | Recherchiert am
- **Produkte:** Keyword-ID | Blog-ID | Produktname | ASIN | *Amazon-Link* | Quelle | Geprüft (ja/nein/ersetzt) | Produkt-Schlüssel | Notiz | Geprüft am | API-Check | Titel laut Amazon | API-Check am

Erlaubte Werte (Tab „Listen“):

- Status: Idee, Freigegeben, Wartet auf ASINs, In Arbeit, Review, Veröffentlicht, Verworfen, Fehler
- SERP-Chance: hoch, mittel, niedrig
- Artikeltyp: Kaufberatung, Vergleich, Ratgeber, Produktvorstellung
- Suchintention: kaufen, informieren, Marke/Website, Ort
- Quelle: Claude-Vorschlag, manuell
- API-Check: ok, nicht lieferbar, nicht gefunden, API nicht verfügbar

Status-Ablauf:

- Idee (Claude) → Freigegeben (Nutzer oder Auto-Freigabe)
- → Wartet auf ASINs, wenn Kaufberatung/Vergleich weniger als 3 freigegebene Produkte hat (Claude)
- → In Arbeit → Review (`--review`) → Veröffentlicht
- Verworfen oder Fehler immer mit Grund in „Notiz“.

Regeln aus dem Sheet und dem Leitfaden:

- **Tracking-ID:** Jeder Blog hat eine eigene Amazon-Tracking-ID (Entscheidung des Nutzers, kein gemeinsames Tag).
  Tab Blogs ist maßgeblich. Weicht `amazonTag` in `sites/<domain>/site.config.json` ab, stoppen und nachfragen.
  - Die ID legt immer der Nutzer fest: bei jedem neuen Blog fragen (siehe „Neuen Blog anlegen“), nie selbst erfinden
    und nie die ID eines anderen Blogs übernehmen.
  - Neue oder geänderte IDs vor dem Eintragen mit der Creators API prüfen (`getItems` mit der ID als `partnerTag`):
    Antwort „Partner tag … is invalid or is not mapped“ = ID existiert im PartnerNet nicht, dann nachfragen.
  - Ändern: `amazonTag` in `site.config.json` und Spalte „Amazon-Tracking-ID“ im Tab Blogs. Die Links entstehen beim Build
    aus `amazonTag`, damit gilt die neue ID für alle bestehenden und künftigen Artikel; Artikeltexte bleiben unverändert.
- **Freigegebenes Produkt:** Geprüft = „ja“, oder API-Check = „ok“, wenn im Tab Blogs „Produkte automatisch freigeben“ = ja.
  Nur freigegebene Produkte kommen in Artikel.
- **Mindestzahl Produkte:** Kaufberatung und Vergleich starten erst ab 3 freigegebenen Produkten. Ratgeber starten auch ohne
  eigene Produkte, verlinken aber passende freigegebene Produkte des Blogs früh (siehe „Affiliate-Links früh“).
- **ASINs:** nur eintragen, wenn sie in einer gefundenen Quelle als `amazon.de/dp/…`-Link stehen, sonst leer lassen und den Suchbegriff in die Notiz.
- **Score** = Suchvolumen × (100 − Konkurrenz) / 100 × Faktor (hoch 1,0 · mittel 0,5 · niedrig 0,1). Das Sheet rechnet selbst.
- **Übernahme in `affiliate/produkte.json`:**
  - Schlüssel = Produkt-Schlüssel, `name` = Produktname, `asin` = ASIN, `keywordId` = Keyword-ID.
  - `geprueft` = „Geprüft am“ (bzw. „API-Check am“ bei Auto-Freigabe) als `JJJJ-MM-TT`; ist beides leer, das heutige Datum.
  - Produkte mit Geprüft = „nein“ oder „ersetzt“ nie übernehmen.

## Keyword-Kriterien

- Suchvolumen >= 100 (Index `at`: >= 50), Konkurrenz <= 50, SERP-Chance nicht „niedrig“.
- SERP-Chance:
  - hoch: mindestens 3 kleinere Blogs oder Ratgeber in den Top 10
  - mittel: vor allem große Medien und Händler-Ratgeber, einzelne kleine Seiten ranken
  - niedrig: fast nur Shops und Marktplätze
- Thema passt zur Nische und steht nicht in den Ausschlüssen.
- Ein Artikel je Suchintention; Varianten als Neben-Keywords. Keine Überschneidung mit bestehenden Zeilen oder Artikeln.
- Saisonale Themen so priorisieren, dass der Artikel 6–8 Wochen vor dem Nachfrage-Gipfel online ist.

## Schreiben

- Sprache laut `site.config.json` (`de-AT`: österreichische Begriffe wie „Jänner“, „heuer“), Anrede laut `anrede`, Ton laut `STIL.md`. Keine Floskeln.
- 1.200 bis 2.000 Wörter. Die Einleitung beantwortet die Suchfrage in 3 Sätzen.
- Aufbau: Empfehlung früh, Auswahlkriterien, Vergleichstabelle, Pro/Contra, für wen geeignet,
  FAQ (3–5 Fragen, aus Sistrix-Fragen), Quellenliste mit Links.
- **Affiliate-Links früh (Entscheidung des Nutzers, wichtigste Regel: die Blogs sollen Geld verdienen):**
  - Jeder Artikel, auch Ratgeber, verlinkt direkt nach der Einleitung (spätestens in den ersten 150 Wörtern)
    2–4 passende, lieferbare Produkte als Liste: `- **Situation:** [Name](produkt:schluessel). Eckdaten laut Hersteller/Quelle.`
  - Aus dieser ersten Produktliste baut das Remark-Plugin `remarkProduktkasten` automatisch einen auffälligen Kasten
    mit Button „Bei Amazon ansehen“ je Produkt (wie der Angebotskasten auf luxus-familienurlaub.de). Ein fetter Absatz
    direkt davor (z. B. `**Unsere Empfehlungen auf einen Blick:**`) wird zum Titel; sonst heißt er „Unsere Empfehlungen“.
    Jeder Listenpunkt braucht dafür einen `produkt:`-Link, sonst bleibt es eine normale Liste.
  - Nur freigegebene Produkte mit API-Check „ok“ bzw. heute lieferbar (Creators API); Eckdaten nur aus Quellen,
    die dann auch unter „Quellen“ stehen.
  - Für Ratgeber passende Produkte aus den Kaufberatungen desselben Blogs nehmen; fehlen sie, mit ASIN-Quelle neu
    vorschlagen (Tab Produkte, `/produkte-pruefen`). Das Prüfskript warnt bei fehlendem oder spätem Produkt-Link.
- FAQ immer in diesem Format (daraus entsteht automatisch das FAQ-Markup):

  ```markdown
  ## Häufige Fragen

  ### Wie lange hält eine Gaskartusche?

  Antwort als Absatz oder Liste, vollständig ohne den übrigen Artikel verständlich.
  ```

  - Gilt für jeden Artikeltyp, auch Ratgeber.
  - 3–5 Fragen, jede als `###` mit Fragezeichen, darunter die Antwort.
  - Keine Tabellen in Antworten (sie fehlen im Markup).
  - Danach folgt `## Quellen`.
- Eigener Mehrwert: konkrete Kriterien, Rechenbeispiele, Entscheidungshilfe.
- VERBOTEN: erfundene Tests oder Erfahrungen („wir haben getestet“, „unser Test“, „ich habe ausprobiert“).
  Stattdessen „laut Hersteller“ oder „laut Test von <Quelle>“ mit Link.
- Produkteigenschaften nur aus Quellen, nie aus dem Gedächtnis.
- VERBOTEN: Preise (auch „ab 20 €“), Amazon-Bilder, kopierte Bewertungen, Gesundheits-, Sicherheits- oder
  Rechtsversprechen ohne Quelle.
- Affiliate:
  - nur `[Name](produkt:schluessel)`, nur Produkte mit Geprüft = ja
  - höchstens ein Link je Produkt und Abschnitt (Abschnitt = Text bis zur nächsten Überschrift), nie in Überschriften
  - nie handgeschriebene amazon.de- oder amzn.to-Links
- Mindestens 2 interne Links auf passende Artikel desselben Blogs, Format `/blog/<slug>/`.
  Ratgeber verlinken auf die passende Kaufberatung und umgekehrt.
- **Praxis-Notiz** (eigene Erfahrung, je Artikel eine; Leitfaden Abschnitt 13):
  - Quelle: In der Spalte „Notiz“ (Tab Keywords) ein Absatz, der mit „Praxis:“ beginnt. Nur dieser Text ist eigene Erfahrung.
  - Einbauen wörtlich (ohne das Wort „Praxis:“) nach der Empfehlung bzw. dort, wo sie inhaltlich passt:

    ```markdown
    > **Aus der Praxis:** Wir haben den Kocher drei Sommer lang am Campingplatz benutzt …
    ```

    Daraus wird automatisch ein gekennzeichneter Kasten.
  - Nichts dazuerfinden, nicht umformulieren außer Tippfehlern. Nie eine Praxis-Notiz ohne Vorlage im Content-Plan schreiben.
  - Fehlt sie, den Artikel trotzdem schreiben. Im Bericht und in der „Notiz“ vermerken: „Praxis-Notiz fehlt“.
    Liefert der Nutzer sie nach, beim nächsten Lauf (`/naechste-artikel` oder `/artikel-aktualisieren`) einbauen.
  - Nur innerhalb dieses Kastens sind Ich- oder Wir-Erfahrungen erlaubt; das Prüfskript nimmt ihn vom Test-Wortfilter aus.
  - Der Artikeltext erwähnt die Praxis-Notiz nie als solche („Praxis-Notiz“ ist ein interner Begriff; im Text höchstens
    „der Praxistipp oben“). Widerspricht die Notiz einer Quelle, nichts dazu in den Artikel schreiben: den Nutzer im
    Bericht fragen und den Punkt in der „Notiz“ vermerken.
- **Nie interne Notizen oder Schreibanweisungen veröffentlichen:** keine Hinweise an die Redaktion, keine Keyword- oder
  SEO-Anweisungen („Das Haupt-Keyword …“, „Nutze Alt-Texte …“), keine Platzhalter („XXXX“, „[Produktbild: …]“),
  keine ASINs und keine Begriffe aus dem Arbeitsablauf (Content-Plan, Produktliste, Faktencheck, Prüfskript).
- Frontmatter:

  ```yaml
  ---
  title: 'Campingkocher Test: Welcher passt zu Familien?'
  description: 'Höchstens 155 Zeichen, mit Haupt-Keyword.'
  pubDate: 2026-11-29
  updatedDate: 2026-11-29
  category: 'Kochen'            # eine Kategorie, bestehende wiederverwenden
  tags: ['Campingkocher', 'Gas']
  affiliate: true               # true, sobald ein produkt:-Link vorkommt
  keyword: 'campingkocher test' # Haupt-Keyword aus dem Content-Plan
  # optional: heroImage: './bilder/titel.jpg' mit heroAlt: '…' (eigene Bilder, z. B. aus Canva)
  ---
  ```

- Keine Überschrift erster Ebene im Text (der Titel ist die h1); Gliederung mit `##` und `###`.
- **Bilder** (Leitfaden Abschnitt 13, „Beitragsbilder mit Canva“):
  - Jeder Artikel bekommt ein Titelbild aus Canva im Stil des Blogs (Skill `/titelbild`):
    1200 × 630 px, `heroImage: './bilder/<slug>.jpg'`, dazu ein beschreibender `heroAlt`.
  - Jeder Artikel bekommt zusätzlich mindestens eine Grafik im Text (Skill `/titelbild --grafik`), je nach Artikeltyp:
    - Kaufberatung und Vergleich: Vergleichsgrafik unter der Vergleichstabelle
      (`![Alt-Text](./bilder/<slug>-vergleich.jpg)`); die Tabelle bleibt als Text stehen.
    - Ratgeber: Schaubild, das den Kern des Artikels erklärt (z. B. Ablauf in Schritten, Maße, Abstände,
      Entscheidungsbaum), im passenden Abschnitt (`![Alt-Text](./bilder/<slug>-schaubild.jpg)`).
    - Produktvorstellung: Steckbrief mit den wichtigsten Eckdaten laut Hersteller
      (`![Alt-Text](./bilder/<slug>-steckbrief.jpg)`).
    - Inhalte der Grafik nur aus Angaben, die mit Quelle im Artikel stehen; der Text muss auch ohne die Grafik
      vollständig sein (alles Wichtige steht zusätzlich als Text oder Liste).
    - Alt-Text beschreibt, was die Grafik zeigt (z. B. „Schaubild: Begrenzungskabel mit 30 cm Abstand zur
      Rasenkante“), keine Keyword-Liste.
  - Nur eigene Bilder aus Canva (Bibliothek oder Uploads des Nutzers). Nie Amazon- oder Herstellerbilder,
    fremde Logos, Preise oder „Testsieger“-Siegel.
  - Bilder im Text immer lokal unter `./bilder/` und mit Alt-Text.

## Veröffentlichen

- Vor jedem Commit für jeden betroffenen Blog `npm run check -w sites/<domain>` und `npm run build -w sites/<domain>`.
  Fehler beheben, nichts mit Fehlern committen.
- Taktgrenze aus Tab Blogs einhalten (veröffentlichte Artikel der letzten 7 Tage).
- Arbeiten auf einem Branch `claude/…`; ein Pull Request je Runde, darin je Artikel eine FAKTENCHECK-LISTE
  (Behauptung + Quelle-Link).
- **Automatisch veröffentlichen (Entscheidung des Nutzers, gilt für alle Blogs):** Neue Artikel nach bestandener
  Prüfung (`check` und `build` ohne Fehler) gleich veröffentlichen: Pull Request erstellen, sofort mergen (squash)
  und im Content-Plan als „Veröffentlicht“ eintragen. Keinen Zwischenschritt „Review“, außer der Nutzer verlangt
  ausdrücklich `--review` bzw. „nur zur Prüfung“.
- URL eines Artikels: `https://<domain>/blog/<slug>/`.
- Nur Dateien des betroffenen Blogs ändern. Änderungen in `packages/` lösen Builds aller Blogs aus.

## Prüfskript (`npm run check`, Leitfaden Abschnitt 9)

Fehler (Abbruch, Exit-Code 1):

- **Produkte und Tracking**
  - Jeder `produkt:`-Schlüssel existiert in `produkte.json` und hat ein Prüfdatum.
  - ASIN-Format: 10 Zeichen, nur Großbuchstaben und Ziffern.
  - Tracking-ID endet auf `-21`.
  - Keine handgeschriebenen Amazon-Links.
- **Werbehinweis:** `affiliate: true`, sobald Produkt-Links vorkommen, und das Layout bindet die HinweisBox ein.
- **Inhalt**
  - Keine Preise.
  - Keine vorgetäuschten Tests.
  - Keine Platzhalter (TODO, Lorem, ERGÄNZEN).
  - Keine internen Notizen oder Schreibanweisungen (`INTERN_MUSTER`: Praxis-Notiz, Content-Plan, Keyword, SEO-Tipp,
    Alt-Text, XXX, [Produktbild, ASIN, „unserer Produktliste“ …), auch in Bestandsartikeln.
  - Mindestens 1.000 Wörter.
- **FAQ:** Abschnitt „Häufige Fragen“ mit 3–5 Fragen (`###`, mit „?“), jede mit Antwort.
- **Praxis-Notiz:** höchstens eine je Artikel, nicht leer.
- **Bilder**
  - Titelbild vorhanden (`heroImage` unter `./bilder/`, jpg/png/webp), mindestens 1200 × 630 px im Verhältnis 1,91:1,
    `heroAlt` gesetzt.
  - Bilder im Text lokal, vorhanden und mit Alt-Text.
  - Mindestens eine Grafik im Text außer dem Titelbild.
- **Frontmatter und Links**
  - Frontmatter vollständig, `description` höchstens 155 Zeichen, Slug eindeutig.
  - Mindestens 2 interne Links (nur Warnung, solange der Blog weniger als 3 Artikel hat), keine toten internen Links.
  - Kein Affiliate-Link in Überschriften und kein Produkt doppelt im selben Abschnitt.
- **Seiten:** Pflichtseiten vorhanden (Impressum, Datenschutz, Über uns, Transparenz).
- **Autor:** `autor` in `site.config.json` mit Name, Foto und Beschreibung, sobald der Blog Artikel hat; Foto vorhanden.
- **Logo:** `logo` in `site.config.json`, sobald der Blog Artikel hat; beide SVGs vorhanden, mit viewBox, Bildmarke
  quadratisch, kein `<text>` (Schrift als Pfade), keine Skripte, keine externen oder eingebetteten Ressourcen.
- **Nach dem Build** (`--dist`):
  - keine externen Skripte, Schriften, Bilder oder iframes
  - Amazon-Links mit richtigem Tag und `rel="sponsored nofollow"`
  - Amazon-Pflichtsatz auf jeder Seite
  - HinweisBox in jedem Affiliate-Artikel
  - Praxis-Notiz als Kasten gekennzeichnet
  - `og:image` in jedem Artikel
  - `robots.txt` vorhanden, mit `Sitemap: https://<domain>/sitemap-index.xml`, ohne `Disallow: /`
  - Logo in der Kopfzeile jeder Seite (`data-logo`) und `logo.png` vorhanden
  - Autorenkasten in jedem Artikel, `author` im BlogPosting ist die Person aus `site.config.json`,
    ProfilePage auf der Über-uns-Seite
  - Strukturierte Daten in jedem Artikel: gültiges JSON-LD mit BlogPosting (mit `image`), BreadcrumbList und FAQPage
    (gleiche Anzahl Fragen wie im Text)

Warnungen (kein Abbruch):

- Impressum-Angaben fehlen.
- Autor fehlt (solange der Blog keine Artikel hat); Autorenfoto kleiner als 400 × 400 px.
- Logo fehlt (solange der Blog keine Artikel hat).
- ERGÄNZEN in `STIL.md` oder `src/inhalte/`.
- Praxis-Notiz fehlt.
- Kein Produkt-Link oder erster Produkt-Link nach mehr als 150 Wörtern.
- Canva-Vorlage (`canva.vorlageId`) fehlt.
- `heroAlt` länger als 125 Zeichen.
- Farbkontrast unter 4,5:1.
- Entwürfe.

Neue Regeln gehören ins Prüfskript (`packages/affiliate/src/check.js`) und als Test nach `packages/affiliate/test/`.

## Neuen Blog anlegen („Lege den Blog aus Zeile <Blog-ID> an“)

1. Zeile im Tab Blogs lesen. Domain und Land müssen ausgefüllt sein, sonst nachfragen.
   - **Tracking-ID immer beim Nutzer erfragen** (AskUserQuestion, Eingabe über „Other“), auch wenn im Tab Blogs schon eine
     steht: jeder Blog bekommt eine eigene ID aus dem PartnerNet, Endung `-21`. Die ID mit der Creators API prüfen
     (siehe „Tracking-ID“ oben), dann in die Spalte „Amazon-Tracking-ID“ im Tab Blogs schreiben und für `--tag` verwenden.
2. **Farbschema immer den Nutzer wählen lassen**, nie selbst festlegen:
   - Drei unterschiedliche Vorschläge passend zur Nische entwerfen (je primaer, akzent, hintergrund, text, flaeche)
     und mit `npm run farben-pruefen -- "<v1>" "<v2>" "<v3>"` prüfen. Das prüft die Kontraste (mindestens 4,5:1)
     und den Abstand zur Primärfarbe bestehender Blogs. Durchgefallene Vorschläge anpassen, bis alle drei bestehen.
   - Mit AskUserQuestion als Auswahl vorlegen: je Option ein kurzer Name (z. B. „Waldgrün & Kupfer“), in der
     Beschreibung die Wirkung in einem Satz, in der Vorschau die fünf Hex-Werte mit Rolle. Der Nutzer kann über
     „Other“ eigene Farben nennen; dann diese ebenfalls mit `farben-pruefen` prüfen und bei Problemen nachfragen.
3. `npm run neuer-blog -- --domain <Domain> --blog-id <Blog-ID> --name "<Name>" --sprache <de-AT|de-DE> --tag <Tracking-ID> --farben "<primaer>,<akzent>,<hintergrund>,<text>,<flaeche>"`
   - Land `at` → `de-AT`, sonst `de-DE`.
4. **Autor beim Nutzer erfragen**, nie selbst festlegen oder erfinden: Der Nutzer hat je Blog eine Beraterin bzw. einen
   Berater, der die Artikel fachlich Korrektur liest. Er nennt den Namen (so wie er erscheinen soll), lädt ein Foto hoch
   und gibt eine kurze Beschreibung. Daraus:
   - Foto nach `src/inhalte/autor.jpg` (bzw. `.png`/`.webp`), quadratisch oder mit Gesicht in der Mitte, mindestens 400 px.
   - `site.config.json`: `"autor": { "name": "…", "foto": "autor.jpg", "beschreibung": "…" }`. Die Beschreibung
     nur sprachlich glätten (2–4 Sätze), nichts dazuerfinden.
   - Erscheint als Byline („Von …“), als Autorenkasten unter jedem Artikel und auf der Über-uns-Seite (`/ueber-uns/#autor`),
     in den strukturierten Daten als Person (BlogPosting `author`) und ProfilePage.
5. **Logo immer den Nutzer wählen lassen** (Skill `/logo`): immer genau zwei deutlich verschiedene Vorschläge
   (Bildmarke + Schriftzug in den Blogfarben, Schrift anders als bei den übrigen Blogs), Vorschau als Bild schicken,
   Auswahl mit AskUserQuestion. Das gewählte Logo kommt nach `src/inhalte/` und als `"logo"` in `site.config.json`.
   `neuer-blog` übernimmt das Platzhalter-Logo der Vorlage bewusst nicht.
6. `STIL.md` aus Nische und Ausschlüssen ausfüllen (auch den Bildstil), `src/inhalte/ueber-uns.md` mit dem Nutzer klären.
   Dann die Canva-Vorlage für Titelbilder anlegen (`/titelbild --vorlage`), selbst prüfen und ohne Rückfrage eintragen.
   Canva-Designs (Vorlage, Titelbilder, Grafiken) nie zur Freigabe vorlegen (Entscheidung des Nutzers);
   im Bericht Vorschau und Link nennen.
7. `npm install`, dann `npm run build -w sites/<domain>`.
8. Dem Nutzer die Go-live-Schritte nennen (Leitfaden Abschnitt 3 und 15): Vercel-Projekt (Root Directory), DNS bei IONOS,
   Search Console (Sitemap `/sitemap-index.xml`), Domain in PartnerNet. Das Impressum füllt sich aus `betreiber.json`.

## Technik

- **Markdown-Prozessor:** Astro 7. Seit Astro 7 ist Sätteri der Standard-Prozessor; die Integration `affiliate()` setzt den
  unified-Prozessor aus `@astrojs/markdown-remark`, damit das Remark-Plugin läuft.
  Nicht entfernen und `affiliate()` vor `mdx()` lassen.
- **Keine Fremdinhalte:** keine externen Skripte, Schriften, Tracker, Embeds (Prüfskript `--dist` bricht ab).
  Systemschriften; Schrift im Logo nur als Pfade.
- **Logo** (`src/lib/logo.ts`): `logo.svg` wird in die Kopfzeile eingebettet, `logo-zeichen.svg` ist das Favicon,
  `/logo.png` (512 × 512, aus der Bildmarke mit sharp gerastert) ist Organization-Logo im JSON-LD und Apple-Touch-Icon.
  Ohne Logo: Name als Text und Favicon aus Farbe und Anfangsbuchstabe.
- **Rechtstexte:** Impressum, Datenschutz und Transparenz lesen ihre Angaben aus `betreiber.json` (Repository-Wurzel)
  und `site.config.json`. Die Texte gelten für alle Blogs; einzelne Felder überschreibt ein Blog in `site.config.json`
  unter `"betreiber"`. Fehlende Angaben erscheinen als „ERGÄNZEN“. Rechtliche Texte und `betreiber.json` ändert
  nur der Nutzer bzw. nach seiner Freigabe.
  - Das Impressumsrecht richtet sich nach `betreiber.sitzland` (AT: § 5 ECG, § 25 MedienG; DE: § 5 DDG, § 18 MStV),
    nicht nach der Sprache des Blogs.
  - Entscheidungen des Nutzers, nicht ändern: Name abgekürzt, Anschrift ohne Straße, E-Mail in `[at]`-Schreibweise
    ohne Link, keine Telefonnummer, kein KI-Hinweis, kein Stand-Datum.
- **Wir-Form:** Die Blogs sprechen als „wir“ (HinweisBox, Transparenz, Datenschutz). Der Autor erscheint zusätzlich
  namentlich (Byline, Autorenkasten); Artikeltexte bleiben in der Wir-Form, Ich-Erfahrungen nur in der Praxis-Notiz. Amazon-Pflichtsatz:
  „Als Amazon-Partner verdienen wir an qualifizierten Verkäufen.“ (Konstante `AMAZON_PFLICHTSATZ`).
- **Produktkasten** (`packages/affiliate/src/produktkasten.js`): erste Liste im Artikel, in der jeder Punkt einen
  `produkt:`-Link hat, wird zu `<aside class="produktkasten" data-produktkasten>`; der Name bleibt fett im Text, der Link
  wandert in den Button (weiter ein Link je Produkt). Aussehen in `src/styles/global.css` jedes Blogs (Blogfarben).
  - Produktabschnitte (`remarkProduktAbschnitte`): Ein `##`/`###`-Abschnitt, dessen Überschrift genau ein Produkt des
    Artikels nennt, endet mit dem Button „Bei Amazon ansehen“ (`div.produkt-aktion-abschnitt`). Verlinkt der Abschnitt
    nur dieses Produkt, ersetzt der Button die Links im Text (weiter ein Link je Produkt und Abschnitt). Abschnitte mit
    mehreren Produkten, „Häufige Fragen“ und „Quellen“ bleiben unverändert. Beim Schreiben deshalb Produktabschnitte
    mit dem Produktnamen in der Überschrift anlegen (z. B. `### Worx Landroid Vision WR206E.1`).
  - Astro speichert gerenderte Artikel zwischen; `codeStand()` in `integration.js` leert den Speicher bei jeder
    Änderung am Paketcode (auch im Vercel-Build-Cache).
- **Strukturierte Daten (JSON-LD):** kommen aus `packages/affiliate/src/schema.js`, nicht von Hand in Artikel schreiben.
  - Artikelseiten: Organization, Person (Autor), BlogPosting (`author` = Person), BreadcrumbList
    (Start › Kategorie › Artikel), FAQPage.
  - Über-uns-Seite: ProfilePage mit der Person (Profilseite des Autors).
  - Startseite: WebSite.
  - Die FAQ liest das Remark-Plugin `remarkFaq` aus dem Abschnitt „Häufige Fragen“ (`remarkPluginFrontmatter.faq`).
  - Google zeigt FAQ-Rich-Results seit 2023 nur noch für Behörden- und Gesundheitsseiten; das Markup bleibt trotzdem für
    andere Suchmaschinen und KI-Antworten nützlich.
- **Amazon Creators API** (Skill `/produkte-pruefen`): Die Umgebung „Default“ hat eine Proxy-Verbindung für
  `creatorsapi.amazon`, die das OAuth-Token selbst holt (EU v3.2, Scope `creatorsapi::default`). Aufruf ohne
  Zugangsdaten: `POST https://creatorsapi.amazon/catalog/v1/getItems` mit `x-marketplace: www.amazon.de`,
  `marketplace`, `partnerTag` (Tracking-ID des Blogs), `itemIdType: ASIN`. Ergebnis nur für die Spalten API-Check,
  Titel laut Amazon, API-Check am; Preise, Bewertungen und Bilder aus der API nie verwenden.
  Greift die Verbindung nicht (502 „injection failed“), API-Check „API nicht verfügbar“ und den Nutzer informieren.
- **Canva:** Connector im Konto verbunden. Exporte lädt Claude per `curl` von der Download-URL herunter (in der
  Cloud-Umgebung erreichbar). Für geplante Aufgaben den Canva-Connector in der Aufgabe aktiviert lassen.
  - Entscheidung des Nutzers: In Canva darf Claude alles ohne Rückfrage tun und verwenden (Designs anlegen,
    bearbeiten und speichern, Bibliothek und Uploads nutzen, exportieren, in Ordner verschieben). Nie zur Freigabe
    vorlegen; im Bericht Vorschau und Link nennen.
  - Grafiken im Text (Schaubild, Vergleich, Steckbrief) ohne `references` auf die Titelbild-Vorlage anlegen und die
    Farben im Brief nennen: Mit der Vorlage als Referenz übernimmt Canva deren Titelbild-Aufbau (Texte überlappen).
- **Sitemap und robots.txt:** `@astrojs/sitemap` erzeugt `/sitemap-index.xml` bei jedem Build (ohne Tag-Seiten,
  Impressum, Datenschutz), `src/pages/robots.txt.ts` verweist darauf. In der Search Console reicht der Nutzer die
  Sitemap einmal je Blog ein (Domain-Property per DNS-TXT bei IONOS); das kann Claude nicht übernehmen.
- **Entwürfe:** `draft: true` erscheinen nur in `npm run dev`; das Prüfskript überspringt sie.
- **Vorlage:** Änderungen an der Vorlage gelten nicht automatisch für bestehende Blogs (Kopien). Gewünschte Änderungen in
  alle `sites/*` übertragen.
