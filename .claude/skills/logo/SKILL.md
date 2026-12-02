---
name: logo
description: Entwirft zwei Logo-Vorschläge (Bildmarke + Schriftzug, SVG) für einen Blog,
  lässt den Nutzer wählen und baut das gewählte Logo ein (Kopfzeile, Favicon,
  Organization-Logo). Nutzen bei "Logo", "Logo-Vorschläge", "neues Logo für <blog>".
  Pflichtschritt beim Anlegen eines neuen Blogs.
argument-hint: [blog-id oder domain] [--neu]
---
Argumente: $ARGUMENTS (Blog; --neu = bestehendes Logo ersetzen).

Grundregeln
- Immer genau ZWEI Vorschläge, deutlich verschieden (Bildidee, Schrift, Anordnung):
  in der Regel A = Bildmarke als App-Symbol (abgerundetes Quadrat in `primaer`) + Schriftzug
  einzeilig zweifarbig; B = freistehende Bildmarke / Monogramm + Schriftzug gestapelt
  (große erste Zeile, zweite Zeile in Versalien „bündig“ gesperrt).
- Der Nutzer wählt (AskUserQuestion). Nie selbst entscheiden.
- Nur eigene Formen. Keine fremden Logos, Marken, Produktsilhouetten bestimmter Hersteller,
  Siegel oder „Testsieger“-Plaketten.
- Farben nur aus site.config.json (Tokens {primaer}, {akzent}, {text} …) plus Weiß und
  helle/dunkle Abstufungen davon. Schriftzug-Teile in `text`, `primaer` oder `akzent`
  (Kontrast zum Hintergrund mindestens 4,5:1).
- Bildmarke muss als Favicon in 16 px erkennbar sein: wenige, kräftige Formen, keine
  Haarlinien, kein Text in der Bildmarke außer einem Monogramm-Buchstaben aus Formen.
- Schriften: frei lizenziert (OFL) über Fontsource (outfit, manrope, nunito, archivo,
  barlow-semi-condensed, oswald, plus-jakarta-sans, space-grotesk, …). Je Blog eine andere
  Schrift als bei den übrigen Blogs, damit die Blogs nicht gleich aussehen.
- Der Schriftzug wird in Pfade umgewandelt; die SVGs laden nichts nach (Prüfskript).

Ablauf
1. Blog bestimmen, site.config.json (name, farben) und STIL.md (Nische, Ton) lesen.
   Bestehende Logos anderer Blogs ansehen (sites/*/src/inhalte/logo.svg), um Doppelungen
   bei Bildidee und Schrift zu vermeiden.
2. Werkzeug einmalig außerhalb des Repositorys installieren (keine Abhängigkeit im Repo):
     npm install --prefix /tmp/logo-werkzeug opentype.js@1.3.4
3. Zwei Entwürfe als JSON im Scratchpad schreiben (Format im Kopf von scripts/logo.js):
   "zeichen" = SVG-Inhalt im Raster 0 0 64 64; "zeilen" = 1 Zeile (nebeneinander) oder
   2 Zeilen (gestapelt, zweite Zeile "sperrung": "bündig", groesse ca. 15).
   Bei Kreisen/Zahnformen Koordinaten per kleinem node-Skript berechnen statt schätzen.
4. Rendern:
     LOGO_WERKZEUG=/tmp/logo-werkzeug npm run logo -- --site sites/<domain> <a.json> <b.json> --aus <scratchpad>/logo
   Ergebnis: je Entwurf logo.svg, logo-zeichen.svg, logo.json und vorschau.png (Kopfzeile
   Desktop/Handy, Favicon 16/32 px, Zeichen auf hell und dunkel).
5. vorschau.png selbst ansehen (Read). Prüfen: Favicon in 16 px erkennbar, nichts
   abgeschnitten, zweite Zeile lesbar, beide Vorschläge klar verschieden. Nachbessern.
6. vorschau.png mit SendUserFile (display: render) schicken, dann AskUserQuestion:
   je Blog eine Frage, Optionen „A: <Name>“ / „B: <Name>“, Beschreibung in einem Satz
   (Bildidee, Schrift, Anordnung). Mehrere Blogs in einer Runde: eine Frage je Blog.
   Wünscht der Nutzer Änderungen („Other“), Entwurf anpassen und erneut zeigen.
7. Gewählten Entwurf einbauen:
   - logo.svg und logo-zeichen.svg nach sites/<domain>/src/inhalte/
   - logo.json als sites/<domain>/src/inhalte/logo-entwurf.json (für spätere Änderungen)
   - site.config.json: "logo": { "datei": "logo.svg", "zeichen": "logo-zeichen.svg" }
8. npm run check -w sites/<domain> und npm run build -w sites/<domain>; die gebaute
   Startseite auf Desktop- und Handybreite ansehen (Screenshot).
9. Commit auf dem claude/…-Branch („<domain>: Logo“), Pull Request, mergen (squash) wie bei
   Artikeln (CLAUDE.md „Veröffentlichen“), außer der Nutzer will erst prüfen.

Was das Logo im Blog macht (sites/<domain>/src/lib/logo.ts)
- Kopfzeile: logo.svg eingebettet (Link zur Startseite, data-logo), Höhe 2,25 rem / 2,75 rem.
- Favicon (/favicon.svg): logo-zeichen.svg.
- /logo.png (512 × 512, Seitenhintergrund): Organization-Logo im JSON-LD und Apple-Touch-Icon.
- Ohne Logo: Name als Text und Buchstaben-Favicon; das Prüfskript meldet einen Fehler,
  sobald der Blog Artikel hat.
