---
name: produkte-pruefen
description: Prüft Produkte (ASINs) über die Amazon Creators API auf amazon.de und trägt
  das Ergebnis im Content-Plan ein (API-Check, Titel laut Amazon, API-Check am). Nutzen bei
  "prüfe die ASIN …", "Produkte prüfen", "API-Check", "ist das Produkt lieferbar".
  Wird von keywords (neue Produktvorschläge) und naechste-artikel (vor dem Schreiben) genutzt.
argument-hint: [ASIN ... | keyword-id | blog-id | --alle-offenen]
---
Argumente: $ARGUMENTS (einzelne ASINs; eine Keyword-ID; eine Blog-ID; oder
--alle-offenen = alle Zeilen im Tab Produkte mit ASIN und leerem API-Check).

Zugang (getestet am 30.11.2026)
- Die Umgebung hat eine Proxy-Verbindung für creatorsapi.amazon, die sich das
  OAuth-Token selbst holt (EU-Zugangsdaten v3.2, Token-URL
  https://api.amazon.co.uk/auth/o2/token, Scope creatorsapi::default).
  Deshalb KEIN Authorization-Header und keine Zugangsdaten im Befehl.
- Partner-Tag: die Amazon-Tracking-ID des Blogs aus Tab Blogs (jeder Blog hat eine eigene;
  ist kein Blog bekannt, die ID eines bestehenden Blogs aus Tab Blogs).
- Aufruf (bis zu 10 ASINs je Anfrage, höchstens 1 Anfrage pro Sekunde):

  curl -sS -X POST https://creatorsapi.amazon/catalog/v1/getItems \
    -H 'Content-Type: application/json' -H 'x-marketplace: www.amazon.de' \
    -d '{"itemIds":["<ASIN>"],"itemIdType":"ASIN","marketplace":"www.amazon.de",
         "partnerTag":"<tracking-id>","resources":["itemInfo.title","itemInfo.byLineInfo",
         "itemInfo.features","offersV2.listings.availability","offersV2.listings.merchantInfo",
         "browseNodeInfo.browseNodes"]}'

- Antwort 502 mit "injection failed" oder 401/403: Verbindung in dieser Sitzung
  nicht aktiv (z. B. Sitzung älter als die Verbindung, oder Zugangsdaten abgelaufen).
  Dann API-Check = "API nicht verfügbar", Grund in die Notiz, dem Nutzer sagen:
  neue Sitzung starten bzw. Zugangsdaten der Verbindung in den Umgebungs-
  einstellungen prüfen (Scope creatorsapi::default).

Ablauf
1. Zeilen bestimmen (Tab Produkte; BEISPIEL-Zeilen ignorieren). ASIN-Format prüfen
   (10 Zeichen, Großbuchstaben/Ziffern); ungültige: API-Check leer lassen, Notiz.
2. Je bis zu 10 ASINs eine Anfrage. Auswerten je ASIN:
   - nicht in der Antwort bzw. Fehler "ItemNotAccessible"/"InvalidParameterValue"
     → API-Check "nicht gefunden"
   - keine Angebote (offersV2.listings leer) oder Verfügbarkeit nicht "auf Lager"
     → "nicht lieferbar" (Verfügbarkeitstext in die Notiz)
   - sonst → "ok"
3. Im Tab Produkte schreiben (nur diese Spalten, Formelspalte E nie):
   K "API-Check", L "Titel laut Amazon" (itemInfo.title.displayValue),
   M "API-Check am" (heute, TT.MM.JJJJ, USER_ENTERED).
   Weicht der Titel deutlich vom Produktnamen ab: in die Notiz
   "Titel weicht ab – bitte prüfen". "Geprüft" (Spalte G) nie setzen, das macht der
   Nutzer – außer bei "Produkte automatisch freigeben" = ja gilt API-Check "ok" als frei.
4. Bericht: Tabelle ASIN, Titel laut Amazon, Ergebnis, Hinweis.

Grenzen
- Preise, Rabatte, Bewertungen und Amazon-Bilder aus der API NIE in Artikel,
  Content-Plan oder Repository übernehmen (Amazon-Regeln, CLAUDE.md). Sie dienen nur
  der Verfügbarkeitsprüfung.
- Affiliate-Links baut weiterhin nur das Remark-Plugin aus produkt:-Schlüsseln.
