#!/usr/bin/env node
// @ts-check
// Aufruf im Blog-Verzeichnis:  npm run check            (Quellen prüfen)
//                              affiliate-check --dist   (zusätzlich die gebaute Seite in dist/)
// Exit-Code 1 bei Fehlern.

import path from 'node:path';
import { pruefeBlog } from './check.js';

const argumente = process.argv.slice(2);
const dist = argumente.includes('--dist');
const verzeichnis = path.resolve(argumente.find((a) => !a.startsWith('--')) ?? process.cwd());
const name = path.basename(verzeichnis);

let ergebnis;
try {
	ergebnis = pruefeBlog(verzeichnis, { dist });
} catch (e) {
	console.error(`Prüfskript abgebrochen: ${/** @type {Error} */ (e).stack}`);
	process.exit(1);
}

/** @param {{ datei: string, zeile?: number, meldung: string }} b */
const ort = (b) => (b.zeile ? `${b.datei}:${b.zeile}` : b.datei);

console.log(
	`Prüfe ${name}${dist ? ' (gebaute Seite)' : ''}: ${ergebnis.artikel} Artikel` +
		(ergebnis.entwuerfe ? `, ${ergebnis.entwuerfe} Entwürfe` : ''),
);
for (const b of ergebnis.fehler) console.log(`  FEHLER   ${ort(b)}  ${b.meldung}`);
for (const b of ergebnis.warnungen) console.log(`  WARNUNG  ${ort(b)}  ${b.meldung}`);

if (ergebnis.fehler.length) {
	console.log(`✗ ${ergebnis.fehler.length} Fehler, ${ergebnis.warnungen.length} Warnungen. Nichts veröffentlichen.`);
	process.exit(1);
}
console.log(`✓ Keine Fehler${ergebnis.warnungen.length ? ` (${ergebnis.warnungen.length} Warnungen)` : ''}.`);
