---
name: artikel-aktualisieren
description: Findet Artikel, die auf Seite 2 ranken (Position 4-20) oder älter als
  6 Monate sind, prüft Fakten und Produkte neu, überarbeitet sie und veröffentlicht
  sie. Nutzen bei "aktualisiere Artikel, die auf Seite 2 ranken", "Artikel
  auffrischen", "Seite-2-Updates".
argument-hint: [blog-id optional] [anzahl, Standard 5] [--review]
---
Argumente: $ARGUMENTS (optional Blog-ID; Anzahl, Standard 5; --review = nicht
mergen, Status "Review" wie bei naechste-artikel).

1. Content-Plan öffnen (Link in CLAUDE.md). Tab Blogs: aktive Blogs (oder nur
   die Blog-ID) mit Domain und Land. Tab Keywords: Zeilen mit Status
   "Veröffentlicht" und ihre URL.
2. Rankings je Domain über Sistrix (Land aus Tab Blogs): Keywords und
   Positionen der Domain abfragen, den Artikel-URLs zuordnen.
3. Kandidaten: Artikel mit einem Keyword auf Position 4-20, oder updatedDate
   älter als 6 Monate. Sortieren nach Suchvolumen der Keywords auf Position 4-20,
   dann nach Alter. Die ersten N nehmen.
4. Je Artikel:
   a. site.config.json und STIL.md des Blogs lesen; Tracking-ID mit Tab Blogs
      abgleichen, bei Abweichung diesen Artikel stoppen.
   b. Sistrix: zu welchen Keywords rankt die URL, welche Fragen stellen Nutzer,
      wer steht davor (Top 3) und was bieten diese Seiten zusätzlich.
   c. Fakten neu prüfen (WebSearch/WebFetch, mind. 5 verlässliche Quellen);
      veraltete Angaben korrigieren, Quellenliste aktualisieren.
   d. Produkte neu prüfen: Tab Produkte für diese Keyword-ID. Produkte mit
      Geprüft = "nein" oder "ersetzt" aus Artikel und affiliate/produkte.json
      entfernen (nur wenn kein anderer Artikel sie nutzt). Fallen dadurch weniger
      als 3 freigegebene Produkte übrig: Artikel nicht veröffentlichen, Notiz
      "Wartet auf ASINs: <Grund>" und den Nutzer im Bericht darauf hinweisen.
   e. Überarbeiten nach CLAUDE.md: fehlende Unterthemen und Nutzerfragen
      ergänzen, Einleitung schärfen, interne Links auf neuere Artikel ergänzen.
      FAQ-Abschnitt prüfen (3-5 Fragen, aktuelle Sistrix-Fragen ergänzen).
      Praxis-Notiz: steht in der Notiz ein "Praxis:"-Absatz, der im Artikel
      fehlt oder sich geändert hat, wörtlich als Kasten einbauen (CLAUDE.md).
      Hat der Artikel noch kein Titelbild oder passt es nicht mehr zum Inhalt:
      neues Titelbild nach .claude/skills/titelbild/SKILL.md (Dateiname bleibt <slug>.jpg).
      Fehlt die Grafik im Text oder stimmen ihre Angaben nicht mehr: neu nach
      Teil C derselben Datei (Vergleichsgrafik, Schaubild oder Steckbrief).
      Affiliate-Links früh (CLAUDE.md): direkt nach der Einleitung 2-4 passende,
      lieferbare Produkte verlinken, auch in Ratgebern; nicht mehr lieferbare
      Produkte durch lieferbare ersetzen.
      Slug und URL nie ändern. updatedDate = heute.
   f. npm run check -w sites/<domain> und npm run build -w sites/<domain>;
      Fehler beheben, max. 3 Versuche, sonst Notiz mit Grund und Artikel auslassen.
5. Alle Änderungen auf einem Branch committen, Pull Request erstellen, je Artikel
   eine FAKTENCHECK-LISTE (geänderte Behauptung + Quelle-Link) und kurz, was
   geändert wurde und warum (Positionen vorher).
6. Ohne --review: PR mergen (squash). Mit --review: nicht mergen, Status
   "Review", PR-Link in PR / Vorschau.
7. Im Content-Plan je Artikel in die Notiz ergänzen:
   "Aktualisiert am <heute>: Position vorher <x> für <keyword>; <Änderung>".
   Status bleibt "Veröffentlicht" (bzw. "Review").
8. Bericht als Tabelle: Titel, Blog, Position vorher, Änderungen, URL.
