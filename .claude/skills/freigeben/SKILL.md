---
name: freigeben
description: Review-Modus abschließen. Mergt die Artikel mit Status "Review", bei denen
  der Nutzer "OK" in die Notiz geschrieben hat, und trägt sie als veröffentlicht ein;
  setzt Korrekturwünsche aus der Notiz um. Nutzen bei "gib die geprüften frei",
  "freigeben", "veröffentliche die Reviews".
argument-hint: [blog-id optional]
---
Argumente: $ARGUMENTS (optional Blog-ID; ohne Angabe alle Blogs).

1. Content-Plan öffnen (Link in CLAUDE.md). Tab Keywords: alle Zeilen mit
   Status "Review" (optional nur die Blog-ID) laden, mit Notiz und PR / Vorschau.
2. Je Zeile die Notiz lesen:
   a. Steht dort "OK" (ohne weitere Wünsche): Artikel gilt als freigegeben.
   b. Steht dort etwas anderes: als Korrekturwunsch behandeln. Artikel im
      Branch des PR entsprechend überarbeiten, npm run check und npm run build
      für den Blog, committen und pushen. Status bleibt "Review"; in der Notiz
      ergänzen "Überarbeitet am <heute>: <was geändert wurde>". Nicht mergen.
   c. Keine Notiz: nichts tun.
3. Freigegebene Artikel veröffentlichen:
   - Liegen alle Artikel eines PR auf "OK": PR mergen (squash).
   - Liegen in einem PR freigegebene und nicht freigegebene Artikel: die
     freigegebenen Dateien auf einen neuen Branch übernehmen, eigenen PR
     erstellen (mit den FAKTENCHECK-LISTEN dieser Artikel) und mergen; der alte PR
     bleibt für die übrigen offen.
   - Vorher erneut npm run check und npm run build für jeden betroffenen Blog.
   - Ist der Merge durch Branch-Schutz blockiert: dem Nutzer den PR-Link nennen
     und erst nach seinem Merge weitermachen.
4. Nach dem Merge je Artikel eintragen: Status "Veröffentlicht", Slug,
   URL (https://<domain>/blog/<slug>/), Veröffentlicht am = heute, PR-Link.
   Die Notiz "OK" stehen lassen.
5. Bericht als Tabelle: Titel, Blog, Ergebnis (veröffentlicht / überarbeitet /
   unverändert), URL oder PR-Link.
