# Stil dieses Blogs

Claude liest diese Datei vor jedem Artikel zusätzlich zur CLAUDE.md im Repository.

## Zielgruppe
- Haushalte in Deutschland, die ihr E-Auto zu Hause laden oder eigenen Strom vom Balkon bzw. aus einer
  Powerstation nutzen wollen: Eigenheim- und Wohnungsbesitzer, Mieter mit Balkon oder Stellplatz, Pendler.
- Viele kaufen ihre erste Wallbox, ihr erstes Ladekabel oder Balkonkraftwerk und kennen die Begriffe
  (kW vs. kWh, 11 kW vs. 22 kW, Typ 2, Schuko, FI-Schalter Typ A/B, DC-Fehlerstromerkennung, Wechselrichter,
  Einspeiseleistung 800 W, Speicherkapazität, LiFePO4, Zyklenzahl) noch nicht.
- Typische Fragen: Welche Ladeleistung brauche ich wirklich? Was muss ich beim Netzbetreiber melden?
  Darf ich das als Mieter? Wie lange dauert eine Ladung? Rechnet sich der Speicher am Balkonkraftwerk?

## Ton und Anrede
- Anrede: „du“, durchgehend (wie `anrede` in site.config.json). Der Blog spricht als „wir“.
- Sachlich, nüchtern und rechnend, keine Werbesprache, kurze Sätze. Kein Technik-Jargon ohne Erklärung.
- Fachbegriffe beim ersten Vorkommen in einem Halbsatz erklären.
- Entscheidungshilfe mit Zahlen laut Hersteller bzw. Quelle: Ladeleistung in kW, Kapazität in kWh, Leistung in W,
  Wirkungsgrad, Kabellänge in m, Schutzart (IP), Zyklenzahl, Gewicht, Garantie in Jahren.
- Rechenbeispiele mit offen genannten Annahmen (z. B. „bei 15 kWh/100 km und 11 kW Ladeleistung“);
  Strompreise und Ersparnisse nie als Eurobetrag eines Produkts, sondern als Rechenweg mit Quelle für den Strompreis.
- Grenzen ehrlich benennen (z. B. „laut Hersteller nur für einphasiges Laden“).
- Sicherheit und Recht: Aussagen zu Anmeldung, Genehmigung, Förderung, Normen (VDE) und Brandschutz nur mit Quelle
  (Bundesnetzagentur, Netzbetreiber, VDE, Verbraucherzentrale, Gesetzestext) und mit Stand-Hinweis im Text,
  ohne Rechtsberatung. Elektroarbeiten am Hausnetz immer an den Elektrofachbetrieb verweisen.

## Themengrenzen
- Worüber dieser Blog schreibt: E-Auto zu Hause laden (Wallbox, mobile Wallbox / mobiles Ladegerät, Ladekabel
  Typ 2, Zubehör wie Kabelhalter), Balkonkraftwerk mit und ohne Speicher, Powerstation und Solargenerator,
  dazu Auswahl, Planung, Anmeldung, Kosten-Rechenwege, Betrieb und Fehlerbehebung aus Nutzersicht.
- Worüber nicht (Ausschlüsse aus dem Tab „Blogs“): Anleitungen für Elektroinstallation (nur Elektrofachbetrieb).
  Also keine Schritt-für-Schritt-Anleitungen zum Anschließen einer Wallbox, Verlegen von Leitungen,
  Arbeiten im Zählerschrank oder Umbauen von Steckdosen. Ebenfalls nicht: große PV-Dachanlagen und
  Heimspeicher über 10 kWh als Hauptthema, Wärmepumpen, Stromanbieter-Vergleiche, Tuning oder Umgehen
  von Leistungsbegrenzungen.

## Wörter und Wendungen, die wir nicht verwenden
- „ultimativ“, „Must-have“, „in der heutigen Zeit“, „Testsieger“ ohne Quelle
- „kostenloser Strom“, „Strom zum Nulltarif“, „rechnet sich immer“, „autark“ ohne Einschränkung
- „100 % sicher“, „TÜV-geprüft“ oder „VDE-konform“ ohne Quelle
- „Gamechanger“, „Plug & Play“ für Geräte, die angemeldet oder installiert werden müssen

## Bildstil (Titelbilder und Grafiken aus Canva)

Gilt für jedes Titelbild (1200 × 630 px) und jede Grafik im Text (Vergleichsgrafik, Schaubild, Steckbrief)
dieses Blogs. Die Canva-Vorlage steht in site.config.json unter `canva.vorlageId`; neue Bilder entstehen
„im Stil“ dieser Vorlage (Skill /titelbild).

- Farben: wie `farben` in site.config.json (Fläche `primaer` #252a3a Graphit, Hervorhebung `akzent` #4d7c0f Volt-Grün,
  Text `hintergrund` #fafbf8 auf Graphit bzw. `text` #1c2128 auf hellen Flächen)
- Bildsprache: helle, ruhige Fotos aus der Canva-Bibliothek: E-Auto am Ladekabel in Garage, Carport oder Einfahrt,
  Solarmodule am Balkongeländer, Powerstation beim Camping oder im Garten; Tageslicht, klare Linien.
  Fahrzeuge und Geräte ohne erkennbare Marke oder Kennzeichen. Alternativ flache Illustrationen in den Blogfarben
  (Stecker, Blitz, Sonne, Batteriesymbol), vor allem für Ratgeber und Schaubilder.
- Aufbau: Titel links auf einer graphitfarbenen Fläche (etwa 45 % der Breite), darüber klein die Kategorie in Volt-Grün,
  Motiv rechts; schmaler grüner Balken als Akzent. Blogname „Heimenergie-Ratgeber“ klein unten links.
- Grafiken im Text (Schaubild, Vergleich, Steckbrief): helle Fläche `#eef2e6` oder Weiß, Überschriften und
  Linien in Graphit, Hervorhebungen in Volt-Grün, flache Symbole statt Fotos, große Schrift (am Handy lesbar).
  Schaubilder zeigen Abläufe und Rechenwege (z. B. Ladedauer, Eigenverbrauch), nie Verdrahtungs- oder Schaltpläne.
- Titeltext im Bild: kurz (höchstens 6 Wörter), sinngleich mit dem Artikeltitel, ohne Jahreszahl
- Nie: Amazon- oder Herstellerfotos, fremde Logos und Marken, Fahrzeugmarken, Preise, Siegel oder
  „Testsieger“-Plaketten, offene Sicherungskästen oder Hände an Leitungen

## Fachbegriffe und Schreibweisen
- „Wallbox“, „mobile Wallbox“ (Variante „mobiles Ladegerät“, „Notladekabel“ nur für das Schuko-Ladekabel),
  „Ladekabel Typ 2“, „Typ-2-Stecker“, „Schuko-Steckdose“, „CEE-Steckdose“ (rot, 16 A / 32 A),
  „Balkonkraftwerk“ (Variante „Steckersolargerät“), „Wechselrichter“, „Speicher“ bzw. „Batteriespeicher“,
  „Powerstation“ (Variante „Solargenerator“ nur mit Solarmodul).
- „Ladeleistung“ in kW, „Akkukapazität“ / „Speicherkapazität“ in kWh bzw. Wh, Leistung in W,
  Strom in A, Spannung in V; „einphasig“ / „dreiphasig“; „FI-Schutzschalter“ (Fehlerstrom-Schutzschalter),
  „DC-Fehlerstromerkennung“, „Netzbetreiber“, „Marktstammdatenregister“.
- Deutsch für Deutschland (de-DE): „Januar“, „dieses Jahr“.
