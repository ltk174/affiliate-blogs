---
name: keywords
description: Recherchiert lohnende Keywords mit Sistrix für einen Blog und trägt sie
  in den Content-Plan ein. Nutzen bei "Keywords recherchieren", "Themen finden",
  "fülle die Liste auf".
argument-hint: [blog-id] [anzahl] [optionale Seed-Themen]
---
Argumente: $ARGUMENTS (Blog-ID; Anzahl, Standard 20; optionale Seed-Themen).

1. Content-Plan öffnen (Link in CLAUDE.md). Tab Blogs: Zeile der Blog-ID lesen
   (Nische, Land, Wettbewerber, Ausschlüsse). Tab Keywords: alle Keywords
   dieses Blogs laden. Bestehende Artikel in sites/<domain>/src/content/blog lesen.
2. Kandidaten sammeln: Seed-Themen und Nische; Sistrix Keyword-Ideen und
   Rankings (Position 1-20) der Wettbewerber, Filter auf Kaufbegriffe
   (test, vergleich, beste, für, erfahrung).
3. Je Kandidat in Sistrix (Land aus Tab Blogs): metrics (Suchvolumen,
   Konkurrenz), searchintent, seo (Top 10). Bei saisonalen Themen den Verlauf.
4. Filtern nach den Keyword-Kriterien in CLAUDE.md. SERP-Chance bewerten:
   hoch = mind. 3 kleinere Blogs/Ratgeber in den Top 10, mittel = vor allem
   große Medien, niedrig = fast nur Shops und Marktplätze.
5. Clustern: gleiche Suchintention = ein Artikel. Gegen bestehende Zeilen und
   Artikel abgleichen; keine Duplikate.
6. Artikeltyp festlegen: Kaufberatung, Vergleich, Ratgeber, Produktvorstellung.
   Je Kaufberatung 2-3 Ratgeber-Fragen als eigene Zeilen anlegen (Themen-Cluster).
7. Neue Zeilen im Tab Keywords anhängen: nächste freie ID (K-0001 fortlaufend),
   Status "Idee", Recherchiert am = heute,
   Notiz = Begründung in einem Satz + 3 Nutzerfragen aus Sistrix.
   Liegt der Score über "Auto-Freigabe ab Score" (Tab Blogs), Status "Freigegeben".
   Den Score dafür selbst ausrechnen (Formel in CLAUDE.md); die Spalte Score
   (I) und Geprüfte Produkte (N) NICHT beschreiben: abschnittsweise schreiben
   (A:H, J:M, O:T).
8. Für Kaufberatung/Vergleich 3-6 Produkte im Tab Produkte vorschlagen, für Ratgeber
   2-3 (sofern nicht schon passende Produkte des Blogs freigegeben sind; jeder Artikel
   verlinkt früh Produkte, siehe CLAUDE.md „Affiliate-Links früh“)
   (Keyword-ID, Blog-ID, Produktname, ASIN, Quelle "Claude-Vorschlag",
   Produkt-Schlüssel in Kleinbuchstaben mit Bindestrichen, z. B. gaskocher-2-flammig).
   ASIN nur eintragen, wenn sie in einer gefundenen Quelle als amazon.de/dp/-Link
   steht; sonst leer lassen und den Suchbegriff in die Notiz. Geprüft bleibt leer.
   Spalte E (Amazon-Link) nicht beschreiben: A:D und F:M getrennt schreiben.
   Danach alle neuen ASINs mit .claude/skills/produkte-pruefen/SKILL.md prüfen
   (API-Check, Titel laut Amazon, API-Check am).
9. Bericht in max. 8 Zeilen: Anzahl neu, Top 5 nach Score, verworfene
   Kandidaten mit Grund, Anzahl Produkte zur Prüfung.
