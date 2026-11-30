#!/usr/bin/env node
// Prüft Farbschema-Vorschläge für einen neuen Blog.
//
//   npm run farben-pruefen -- "#2f6b3a,#c2410c,#fbfaf7,#1c2420,#eef2ea" "#…" "#…"
//
// Je Vorschlag: primaer, akzent, hintergrund, text, flaeche (wie --farben bei neuer-blog).
// Geprüft werden Kontraste (mind. 4,5:1) und der Abstand der Primärfarbe zu bestehenden Blogs.
// Exit-Code 1, wenn ein Vorschlag durchfällt.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FARB_FELDER, FARBE_MUSTER, kontrast } from '../packages/affiliate/src/config.js';

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIN_KONTRAST = 4.5;
/** Mindestabstand der Primärfarbe zu anderen Blogs (euklidisch im RGB-Raum, 0–441). */
const MIN_ABSTAND = 60;

/** @param {string} hex */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** @param {string} a @param {string} b */
const abstand = (a, b) => Math.hypot(...rgb(a).map((w, i) => w - rgb(b)[i]));

const bestehende = readdirSync(path.join(wurzel, 'sites'))
	.filter((d) => d !== 'vorlage' && existsSync(path.join(wurzel, 'sites', d, 'site.config.json')))
	.map((d) => ({ domain: d, primaer: JSON.parse(readFileSync(path.join(wurzel, 'sites', d, 'site.config.json'), 'utf8')).farben?.primaer }))
	.filter((b) => typeof b.primaer === 'string');

const vorschlaege = process.argv.slice(2);
if (!vorschlaege.length) {
	console.error('Aufruf: npm run farben-pruefen -- "#primaer,#akzent,#hintergrund,#text,#flaeche" [weitere Vorschläge]');
	process.exit(1);
}

let durchgefallen = false;
vorschlaege.forEach((vorschlag, i) => {
	const werte = vorschlag.split(',').map((f) => f.trim());
	console.log(`Vorschlag ${i + 1}: ${vorschlag}`);
	if (werte.length !== FARB_FELDER.length || !werte.every((w) => FARBE_MUSTER.test(w))) {
		console.log(`  ✗ braucht ${FARB_FELDER.length} Hex-Farben: ${FARB_FELDER.join(', ')}`);
		durchgefallen = true;
		return;
	}
	const f = Object.fromEntries(FARB_FELDER.map((name, j) => [name, werte[j]]));
	const pruefungen = [
		['Text auf Hintergrund', kontrast(f.text, f.hintergrund)],
		['Links (Primär) auf Hintergrund', kontrast(f.primaer, f.hintergrund)],
		['Text auf Fläche', kontrast(f.text, f.flaeche)],
		['Hintergrundfarbe auf Primär (Kategorie-Buttons)', kontrast(f.hintergrund, f.primaer)],
	];
	for (const [name, wert] of pruefungen) {
		const ok = wert >= MIN_KONTRAST;
		if (!ok) durchgefallen = true;
		console.log(`  ${ok ? '✓' : '✗'} ${name}: ${wert.toFixed(1)}:1`);
	}
	for (const b of bestehende) {
		const d = abstand(f.primaer, b.primaer);
		const ok = d >= MIN_ABSTAND;
		if (!ok) durchgefallen = true;
		console.log(`  ${ok ? '✓' : '✗'} Primärfarbe unterscheidet sich von ${b.domain} (${b.primaer}): Abstand ${Math.round(d)}`);
	}
});
process.exit(durchgefallen ? 1 : 0);
