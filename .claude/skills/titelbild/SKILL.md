---
name: titelbild
description: Erstellt mit Canva ein Titelbild (1200x630) im Stil des Blogs für einen
  oder mehrere Artikel und bindet es ein; legt bei Bedarf die Canva-Vorlage des Blogs
  an; optional Vergleichsgrafiken. Nutzen bei "Titelbild", "Beitragsbild",
  "Erstelle zu jedem neuen Artikel ein Titelbild im Stil von <blog>", "Vergleichsgrafik".
  Wird von naechste-artikel für jeden neuen Artikel ausgeführt.
argument-hint: [blog-id oder domain] [slug ... | --alle-ohne-bild] [--vorlage] [--vergleichsgrafik]
---
Argumente: $ARGUMENTS (Blog; Slugs oder --alle-ohne-bild; --vorlage = nur die
Canva-Vorlage des Blogs anlegen/erneuern; --vergleichsgrafik = zusätzlich Grafik
für Kaufberatung/Vergleich).

Grundregeln
- Nur eigene Bilder aus Canva (Canva-Bibliothek, eigene Uploads des Nutzers). NIE
  Amazon- oder Herstellerfotos, fremde Logos, Preise, Siegel, "Testsieger"-Plaketten.
- Format immer 1200 x 630 px, Export JPG. Ablage: sites/<domain>/src/content/blog/bilder/<slug>.jpg
- Stil: Abschnitt "Bildstil" in sites/<domain>/STIL.md und Farben aus site.config.json.
- Canva-Designs gehören in den Canva-Ordner des Blogs (site.config.json canva.ordnerId).
- Vorhandene Canva-Designs nicht überschreiben; für jedes Bild ein neues Design.

A. Vorlage des Blogs (einmalig; wenn canva.vorlageId leer ist oder --vorlage)
1. Ordner: ist canva.ordnerId leer, mit create-folder einen Ordner "<domain>" auf
   oberster Ebene anlegen und die ID in site.config.json canva.ordnerId eintragen.
2. Mit create-design ein Titelbild-Design anlegen. Brief, sinngemäß:
   "Titelbild für Blogartikel, 1200 x 630 px Querformat, für den Blog <Name>
   (<Nische aus Tab Blogs>). Platzhaltertitel 'Titel des Artikels', darüber kleine
   Zeile 'KATEGORIE'. Farben <primaer>, <akzent>, <hintergrund>, <text>. <Bildsprache
   und Aufbau aus STIL.md>. Keine Produktfotos, keine Logos, keine Preise."
   Format "Facebook Post (Landscape)" (1200 x 630) oder ein anderes Querformat mit
   diesem Seitenverhältnis. Job mit get-create-design-async-job abwarten (nur
   wenn kein Widget gezeigt wird). Design in den Blog-Ordner verschieben
   (move-item-to-folder), Titel "<Name> – Titelbild-Vorlage".
3. Dem Nutzer den Link zeigen. Erst nach seiner Zustimmung (oder wenn er den Stil
   vorab freigegeben hat) die Design-ID in site.config.json canva.vorlageId
   eintragen. In einer geplanten Aufgabe ohne Nutzer: eintragen und im Bericht
   "Canva-Vorlage bitte prüfen: <Link>" melden.

B. Titelbild je Artikel
1. Artikel lesen: title, category, keyword, Inhalt. Bildtitel festlegen: höchstens
   6 Wörter, sinngleich mit dem Artikeltitel, ohne Jahreszahl, korrekt geschrieben.
2. create-design mit references = [canva.vorlageId] (Stil übernehmen), gleichem
   Format und Brief: "Neues Titelbild im Stil der Vorlage. Titel: '<Bildtitel>'.
   Kategorie: '<category>'. Motiv: <passendes Motiv zum Thema, aus der
   Canva-Bibliothek>. <Stilvorgaben aus STIL.md>. Keine Produktfotos, Logos, Preise."
   Job abwarten, Design in den Blog-Ordner verschieben, Titel "<slug> – Titelbild".
3. get-export-formats prüfen, dann export-design: type jpg, width 1200,
   height 630, quality 85. Datei herunterladen:
   curl -sSfL "<download-url>" -o sites/<domain>/src/content/blog/bilder/<slug>.jpg
4. Bild mit dem Read-Werkzeug ansehen: Titel richtig geschrieben und lesbar,
   keine fremden Logos/Marken, keine Preise, passt zum Stil. Sonst Schritt 2 mit
   präziserem Brief wiederholen (höchstens 3 Versuche, dann Status "Fehler"
   mit Grund und dem Nutzer den Canva-Link nennen).
5. Frontmatter setzen:
   heroImage: './bilder/<slug>.jpg'
   heroAlt: '<was auf dem Bild zu sehen ist, mit Bezug zum Thema, max. 125 Zeichen>'
   (Alt-Text beschreibt das Bild, keine Keyword-Liste, nicht nur der Titel.)
6. npm run check -w sites/<domain> (prüft Datei, Format 1200 x 630 und Alt-Text).

C. Vergleichsgrafik (optional, --vergleichsgrafik, nur Kaufberatung/Vergleich)
1. create-design (z. B. Format "Infographic" quer oder 1200 x 630) mit references
   = [canva.vorlageId]: Vergleich der Produkte nach den Kriterien aus der
   Vergleichstabelle des Artikels. Nur Angaben, die mit Quelle im Artikel stehen;
   keine Preise, keine Produktfotos, Produktnamen als Text.
2. Export JPG (Breite 1200), ablegen als bilder/<slug>-vergleich.jpg, mit Read prüfen.
3. Im Artikel direkt unter der Vergleichstabelle einbinden (die Tabelle bleibt als Text):
   ![Vergleich von <Produkte> nach <Kriterien>](./bilder/<slug>-vergleich.jpg)

D. Bericht: je Artikel Bildtitel, Canva-Link, Datei, offene Punkte.
