# Stil dieses Blogs

Claude liest diese Datei vor jedem Artikel zusätzlich zur CLAUDE.md im Repository.

## Zielgruppe
- Eltern in Deutschland mit Babys und Kindern bis etwa zehn Jahre, dazu werdende Eltern in der Schwangerschaft
  und Großeltern, Patinnen und Paten, die ein passendes Geschenk suchen.
- Sie wollen schnell wissen, was ihr Kind in welchem Alter wirklich braucht, worauf sie bei Sicherheit und
  Handhabung achten müssen und was sie sich sparen können. Wenig Zeit, oft am Handy gelesen.
- Typische Fragen: Ab welchem Alter ist das geeignet? Was muss ich bei der Sicherheit beachten? Welches Modell
  passt zu unserem Alltag und Platz? Was ist ein sinnvolles Geschenk?

## Ton und Anrede
- Anrede: „du“, durchgehend (wie `anrede` in site.config.json). Der Blog spricht als „wir“.
- Warm und zugewandt, aber sachlich; keine Werbesprache, kurze Sätze und Absätze. Eltern nicht belehren und
  kein schlechtes Gewissen machen; Alternativen nennen statt Verbote.
- Entscheidungshilfe mit Angaben laut Hersteller bzw. Quelle: Altersangabe, Maße, Gewicht, maximale
  Belastung, Material, Waschbarkeit, Normen und Prüfzeichen (z. B. EN 71, GS, EN 13138), Aufbauzeit.
- Zuordnung nach Alter und Alltag (Wohnung oder Garten, ein oder mehrere Kinder, Budget-Bereich ohne Preise)
  statt pauschaler „bestes Produkt“.
- Sicherheit: Altersgrenzen, Aufsichtspflicht, Normen und Warnhinweise nur mit Quelle (Hersteller, Stiftung
  Warentest, Öko-Test, BfR, DLRG, Kindergesundheit-info.de der BIÖG, Fachgesellschaften). Nichts verharmlosen,
  nichts dramatisieren.
- Gesundheit: keine Diagnosen, keine Behandlungs- oder Heilversprechen (Ausschluss laut Tab „Blogs“). Bei
  Beschwerden in Schwangerschaft oder beim Kind auf Hebamme, Ärztin oder Arzt verweisen.

## Aufbau für SEO (Vorrang vor den Bestandsartikeln)
Die migrierten Artikel aus WordPress sind kein Vorbild für Aufbau, Länge oder Ton. Neue und überarbeitete
Artikel folgen den Regeln in CLAUDE.md und dieser Liste, ausgerichtet auf Suchintention und Snippets:
- Titel: Haupt-Keyword vorne, höchstens etwa 60 Zeichen, mit konkretem Nutzen oder der Frage
  (z. B. „Bobby-Car ab wann? Alter, Sitzhöhe und Sicherheit“). Keine Jahreszahl im Titel, solange der Inhalt nicht
  jährlich neu ist.
- Slug = Haupt-Keyword (kurz, ohne Füllwörter). `description` mit Haupt-Keyword und klarem Versprechen, 140–155 Zeichen.
- Einleitung: die Suchfrage in den ersten 2–3 Sätzen direkt beantworten (40–60 Wörter, als Snippet zitierbar),
  Haupt-Keyword in den ersten 100 Wörtern.
- `##`-Überschriften als Suchanfragen bzw. Fragen formulieren und Neben-Keywords aus dem Content-Plan darin
  verwenden; unter jeder Überschrift zuerst die Antwort in einem Satz, dann Details.
- Listen, Schritt-für-Schritt-Abfolgen und Tabellen dort, wo Leser vergleichen oder abhaken (Snippet-Chancen).
- Ratgeber zu „ab wann“-Fragen: Altersangabe laut Hersteller früh und eindeutig, dann Anzeichen/Voraussetzungen
  als Liste.
- E-E-A-T: jede Sach- und Sicherheitsangabe mit Quelle im Text oder in der Quellenliste, aktuelle Quellen
  bevorzugen (Testdatum nennen), Autorin erscheint automatisch.
- Interne Links mit beschreibendem Ankertext (kein „hier“), passend zum Thema, Kaufberatung ↔ Ratgeber.
- Kein Keyword-Stuffing: Haupt-Keyword natürlich 3–6-mal, sonst Varianten und Synonyme.

## Themengrenzen
- Worüber dieser Blog schreibt: Baby- und Kinderprodukte: Erstausstattung, Kinderwagen und Buggys, Babyschlaf,
  Füttern und Stillen, Wickeln und Pflege, Spielzeug und Geschenke, Kinderzimmer, unterwegs mit Kindern,
  Schulstart; Familienalltag: Haushalt, Smart Home, Haustiere.
- Worüber nicht (Ausschlüsse aus dem Tab „Blogs“): medizinische Beratung (Krankheiten, Medikamente,
  Schwangerschaftsdiagnostik) und Gesundheitsversprechen. Außerdem nicht: Erziehungsratschläge mit
  Wertung, Ernährungspläne, Rechts- und Steuerberatung (Elterngeld, Kindergeld), Vergleiche von Kitas oder Schulen.

## Wörter und Wendungen, die wir nicht verwenden
- „ultimativ“, „Must-have“, „in der heutigen Zeit“, „Testsieger“ ohne Quelle
- „kinderleicht“, „100 % sicher“, „garantiert unbedenklich“, „schadstofffrei“ ohne Quelle
- „Rabenmutter“, „Helikoptereltern“ und andere wertende Begriffe über Eltern
- „perfekt“ für Produkte; „fördert die Entwicklung“ oder „macht schlau“ ohne Quelle

## Bildstil (Titelbilder und Grafiken aus Canva)

Gilt für jedes Titelbild (1200 × 630 px) und jede Grafik im Text (Vergleichsgrafik, Schaubild, Steckbrief)
dieses Blogs. Die Canva-Vorlage steht in site.config.json unter `canva.vorlageId`; neue Bilder entstehen
„im Stil“ dieser Vorlage (Skill /titelbild).

- Farben: wie `farben` in site.config.json (Fläche `primaer` #9d2463 Beere, Hervorhebung `akzent` #b45309
  Honig bzw. helles Honiggelb #f6c177 auf Beere, Text `hintergrund` #fffaf7 auf Beere bzw. `text` #2a2326 auf
  hellen Flächen, helle Fläche `flaeche` #f8ede9)
- Bildsprache: warme, helle Fotos aus der Canva-Bibliothek: Kinderzimmer, Garten, Spielsituationen, Hände
  von Eltern und Kind, Babysachen auf hellem Holz oder Stoff; Kinder von hinten, im Profil oder mit
  unscharfem Gesicht, keine erkennbaren Gesichter in Nahaufnahme. Produkte ohne erkennbare Marke.
  Alternativ flache Illustrationen in den Blogfarben.
- Aufbau: Titel links auf einer beerenfarbenen Fläche mit abgerundeter Ecke (etwa 45 % der Breite), darüber klein
  die Kategorie in Honiggelb, Motiv rechts; ein kleines Herz in Honiggelb als Akzent. Blogname „Mama und mehr“
  klein unten links.
- Grafiken im Text (Schaubild, Vergleich, Steckbrief): helle Fläche #f8ede9 oder Weiß, Überschriften und
  Linien in Beere, Hervorhebungen in Honig, flache Symbole statt Fotos, abgerundete Kästen, große Schrift
  (am Handy lesbar). Schaubilder zeigen z. B. Altersstufen auf einem Zeitstrahl, Checklisten oder
  Entscheidungswege („Welches Modell passt zu euch?“).
- Titeltext im Bild: kurz (höchstens 6 Wörter), sinngleich mit dem Artikeltitel, ohne Jahreszahl
- Nie: Amazon- oder Herstellerfotos, fremde Logos und Marken (auch nicht auf Spielzeug im Foto), Preise,
  Siegel oder „Testsieger“-Plaketten, erkennbare Kindergesichter in Nahaufnahme

## Fachbegriffe und Schreibweisen
- „Kinderwagen“, „Buggy“, „Babyschale“, „Laufstall“, „Hochstuhl“, „Wickelkommode“, „Schultüte“ (nicht
  „Zuckertüte“, nur als Variante erwähnen), „Einschulung“, „Gartentrampolin“, „Schwangerschaftskissen“ bzw.
  „Seitenschläferkissen“, „Schwimmflügel“.
- Markennamen so, wie der Hersteller sie schreibt (z. B. „BIG-Bobby-Car“, „tiptoi“).
- Altersangaben als „ab 1 Jahr“, „1–3 Jahre“, „ab 18 Monaten“; Gewichte in kg, Maße in cm.
- Deutsch für Deutschland (de-DE): „Januar“, „dieses Jahr“.
