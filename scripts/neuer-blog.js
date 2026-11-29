#!/usr/bin/env node
// Legt einen neuen Blog als Kopie von sites/vorlage an.
//
//   npm run neuer-blog -- --domain blog-a.at --blog-id camping --name "Camping mit Kindern" \
//     --sprache de-AT --tag campingblog-21 [--anrede du] [--beschreibung "…"] \
//     [--farben "#2f6b3a,#c2410c,#fbfaf7,#1c2420,#eef2ea"] [--betreiber-von andere-domain.de]
//
// Farben in der Reihenfolge: primaer, akzent, hintergrund, text, flaeche.
// Danach: npm install (verlinkt den neuen Workspace), STIL.md und Über-uns ausfüllen.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { FARB_FELDER, kontrast, pruefeSiteConfig } from '../packages/affiliate/src/config.js';

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sites = path.join(wurzel, 'sites');

const { values: a } = parseArgs({
	options: {
		domain: { type: 'string' },
		'blog-id': { type: 'string' },
		name: { type: 'string' },
		sprache: { type: 'string' },
		tag: { type: 'string' },
		anrede: { type: 'string', default: 'du' },
		beschreibung: { type: 'string' },
		farben: { type: 'string' },
		'betreiber-von': { type: 'string' },
	},
});

function abbruch(meldung) {
	console.error(`✗ ${meldung}`);
	process.exit(1);
}

for (const pflicht of ['domain', 'blog-id', 'name', 'sprache', 'tag']) {
	if (!a[pflicht]) abbruch(`--${pflicht} fehlt. Aufruf siehe Kopf von scripts/neuer-blog.js.`);
}
const domain = a.domain.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
const ziel = path.join(sites, domain);
if (existsSync(ziel)) abbruch(`sites/${domain} existiert schon.`);

const vorlage = path.join(sites, 'vorlage');
const vorlageConfig = JSON.parse(readFileSync(path.join(vorlage, 'site.config.json'), 'utf8'));

let farben = vorlageConfig.farben;
if (a.farben) {
	const werte = a.farben.split(',').map((f) => f.trim());
	if (werte.length !== FARB_FELDER.length) abbruch(`--farben braucht ${FARB_FELDER.length} Werte: ${FARB_FELDER.join(', ')}.`);
	farben = Object.fromEntries(FARB_FELDER.map((f, i) => [f, werte[i]]));
}

let betreiber = vorlageConfig.betreiber;
if (a['betreiber-von']) {
	const quelle = path.join(sites, a['betreiber-von'], 'site.config.json');
	if (!existsSync(quelle)) abbruch(`${quelle} nicht gefunden.`);
	betreiber = JSON.parse(readFileSync(quelle, 'utf8')).betreiber;
}

const config = {
	...vorlageConfig,
	blogId: a['blog-id'],
	name: a.name,
	domain,
	sprache: a.sprache,
	beschreibung: a.beschreibung ?? `${a.name}: Ratgeber und Kaufberatung.`,
	anrede: a.anrede,
	amazonTag: a.tag,
	farben,
	betreiber,
};
const fehler = pruefeSiteConfig(config);
if (fehler.length) abbruch(`Ungültige Angaben:\n- ${fehler.join('\n- ')}`);

// Kopieren ohne Build-Ausgaben, Abhängigkeiten und Artikel der Vorlage.
const auslassen = /[/\\](node_modules|dist|\.astro)([/\\]|$)/;
const artikelOrdner = path.join(vorlage, 'src', 'content', 'blog');
cpSync(vorlage, ziel, {
	recursive: true,
	filter: (quelle) => !auslassen.test(quelle) && !quelle.startsWith(artikelOrdner + path.sep),
});
mkdirSync(path.join(ziel, 'src', 'content', 'blog'), { recursive: true });
writeFileSync(path.join(ziel, 'src', 'content', 'blog', '.gitkeep'), '');
writeFileSync(path.join(ziel, 'affiliate', 'produkte.json'), '{}\n');
writeFileSync(path.join(ziel, 'site.config.json'), `${JSON.stringify(config, null, 2)}\n`);

const paket = JSON.parse(readFileSync(path.join(ziel, 'package.json'), 'utf8'));
paket.name = domain;
writeFileSync(path.join(ziel, 'package.json'), `${JSON.stringify(paket, null, 2)}\n`);

console.log(`✓ sites/${domain} angelegt (Kopie von sites/vorlage).`);
for (const [x, y] of [
	['text', 'hintergrund'],
	['primaer', 'hintergrund'],
]) {
	const k = kontrast(farben[x], farben[y]);
	if (k < 4.5) console.log(`  Achtung: Kontrast ${x}/${y} nur ${k.toFixed(1)}:1 (mindestens 4,5:1).`);
}
console.log(`Nächste Schritte:
  1. npm install                      (verlinkt den neuen Workspace)
  2. sites/${domain}/STIL.md und src/inhalte/ueber-uns.md ausfüllen (ERGÄNZEN-Stellen)
  3. betreiber in site.config.json prüfen (Impressum)
  4. npm run build -w sites/${domain}
  5. Vercel: neues Projekt, Root Directory sites/${domain}; DNS, Search Console, PartnerNet (Leitfaden Abschnitt 3)`);
