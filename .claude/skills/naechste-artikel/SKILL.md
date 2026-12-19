---
name: naechste-artikel
description: Schreibt die nächsten N freigegebenen Artikel aus dem Content-Plan,
  prüft und veröffentlicht sie und trägt das Ergebnis ein. Nutzen bei "schreibe
  die nächsten Artikel", "arbeite die Liste ab".
argument-hint: [anzahl] [blog-id optional] [--review]
---
Argumente: $ARGUMENTS (Anzahl, Standard 5; optional Blog-ID; --review = nicht
veröffentlichen, nur vorbereiten. Standard ist Veröffentlichen ohne Review, für alle
Blogs (Entscheidung des Nutzers, siehe CLAUDE.md „Veröffentlichen“): --review nur,
wenn der Nutzer es ausdrücklich verlangt; "schreibe die Artikel" heißt veröffentlichen.)

1. Auswahl im Tab Keywords: Status "Freigegeben", Blog aktiv, sortiert nach
   Priorität, dann Score. Überspringen: Kaufberatung/Vergleich mit weniger als
   3 freigegebenen Produkten (Status "Wartet auf ASINs"; freigegeben heißt
   Geprüft = ja, oder API-Check = ok bei "Produkte automatisch freigeben" = ja);
   Blogs, deren Taktgrenze (veröffentlichte Artikel der letzten 7 Tage,
   "Max. Artikel/Woche") erreicht ist.
2. Ausgewählte Zeilen sofort auf "In Arbeit" setzen.
3. Je Artikel:
   a. site.config.json und STIL.md des Blogs lesen; Tracking-ID mit Tab Blogs
      abgleichen, bei Abweichung diesen Artikel stoppen.
   b. Duplikat-Check gegen die vorhandenen Artikel des Blogs.
   c. Recherche: WebSearch/WebFetch, mind. 5 verlässliche Quellen.
   d. Freigegebene Produkte vorher mit .claude/skills/produkte-pruefen/SKILL.md
      erneut prüfen; "nicht lieferbar"/"nicht gefunden" nicht verlinken und im
      Bericht nennen (fallen dadurch weniger als 3 übrig: Status "Wartet auf ASINs").
      Geprüfte Produkte (Geprüft = ja) in affiliate/produkte.json übernehmen
      (Schlüssel, Name, ASIN, geprüft-Datum; Regeln in CLAUDE.md).
   e. Artikel schreiben nach CLAUDE.md und STIL.md, Datei
      sites/<domain>/src/content/blog/<slug>.md. Slug aus dem Haupt-Keyword
      (Kleinbuchstaben, Bindestriche, Umlaute ausgeschrieben).
      Affiliate-Links früh (wichtigste Regel, CLAUDE.md): direkt nach der
      Einleitung 2-4 passende, lieferbare Produkte als Liste verlinken, auch in
      Ratgebern (Produkte aus den Kaufberatungen des Blogs, Eckdaten mit Quelle).
      Praxis-Notiz: Absatz mit "Praxis:" aus der Spalte Notiz wörtlich als
      "> **Aus der Praxis:** …" einbauen (Regeln in CLAUDE.md). Fehlt er: Artikel
      trotzdem schreiben, in der Notiz "Praxis-Notiz fehlt" ergänzen.
      FAQ-Abschnitt "## Häufige Fragen" mit 3-5 "###"-Fragen (aus den Sistrix-Fragen
      in der Notiz) immer einbauen; daraus entstehen die strukturierten Daten.
      Mindestens 2 interne Links auf bestehende Artikel; passende ältere Artikel
      bei Bedarf um einen Link auf den neuen ergänzen (updatedDate nicht ändern).
   f. Titelbild nach .claude/skills/titelbild/SKILL.md (Teil B) erstellen und
      einbinden, dazu die Grafik im Text nach Artikeltyp (Teil C: Vergleichsgrafik,
      Schaubild oder Steckbrief). Fehlt die Canva-Vorlage des Blogs, zuerst Teil A.
   g. npm run check -w sites/<domain> und npm run build -w sites/<domain>;
      Fehler beheben, max. 3 Versuche, sonst Status "Fehler" mit Grund.
4. Alle Artikel samt Bildern auf einem Branch committen, Pull Request erstellen.
   Im PR je Artikel eine FAKTENCHECK-LISTE (Behauptung + Quelle-Link) und die
   Canva-Links von Titelbild und Grafik.
5. Ohne --review: Pull Request mergen (squash). Mit --review: nicht mergen,
   Status "Review", PR-Link in Spalte PR / Vorschau (bei Vercel-Vorschau deren Link).
6. Nach dem Merge je Artikel eintragen: Status "Veröffentlicht", Slug,
   URL (https://<domain>/blog/<slug>/), Veröffentlicht am = heute, PR-Link.
7. Bericht als Tabelle: Titel, Blog, Wortzahl, URL, Praxis-Notiz (ja/fehlt),
   offene Punkte. Fehlende Praxis-Notizen am Ende gesammelt nennen.
8. Bei jedem Lauf zusätzlich: veröffentlichte Artikel ohne Praxis-Kasten, für
   die inzwischen ein "Praxis:"-Absatz in der Notiz steht, nachrüsten
   (updatedDate = heute) und "Praxis-Notiz fehlt" aus der Notiz entfernen.
