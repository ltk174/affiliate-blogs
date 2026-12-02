#!/usr/bin/env node
// Erzeugt Logo-Vorschläge für einen Blog aus Entwurfsdateien (JSON) und rendert eine Vorschau.
//
//   LOGO_WERKZEUG=/tmp/logo-werkzeug npm run logo -- --site sites/<domain> <entwurf-a.json> <entwurf-b.json> [--aus <ordner>]
//
// Ergebnis je Entwurf in <ordner>/<entwurfsname>/: logo.svg (Bildmarke + Schriftzug) und
// logo-zeichen.svg (nur Bildmarke, quadratisch: Favicon, Organization-Logo). Dazu <ordner>/vorschau.png
// mit allen Entwürfen in der Kopfzeile (Desktop und Handy), als Favicon und als Zeichen.
// Der Schriftzug wird in Pfade umgewandelt: Die SVGs brauchen keine Schriftdatei und laden nichts nach.
//
// Entwurf (JSON):
//   {
//     "name": "Rasenstreifen",                       Name des Vorschlags (für die Auswahl)
//     "zeichen": "<rect … fill=\"{primaer}\"/>…",      Inhalt der Bildmarke im Raster 0 0 64 64
//     "abstand": 14,                                  Abstand Bildmarke – Schriftzug (optional)
//     "zeilen": [                                     1 Zeile (nebeneinander) oder 2 (gestapelt)
//       { "groesse": 30, "sperrung": 0, "gross": false,     sperrung in em; "bündig" = so breit wie Zeile 1
//         "teile": [ { "text": "Mähroboter", "schrift": "outfit", "schnitt": 700, "farbe": "text" },
//                    { "text": "Magazin",    "schrift": "outfit", "schnitt": 400, "farbe": "primaer" } ] }
//     ]
//   }
// Farben: {primaer}, {akzent}, {hintergrund}, {text}, {flaeche} aus site.config.json, {weiss} oder Hex.
// Schriften: Fontsource-Namen (z. B. outfit, manrope, archivo, barlow-semi-condensed) mit freier Lizenz
// (OFL), werden einmalig von cdn.jsdelivr.net geladen und zwischengespeichert.
//
// Braucht opentype.js, das bewusst keine Abhängigkeit des Repositorys ist (nur zum Entwerfen nötig):
//   npm install --prefix /tmp/logo-werkzeug opentype.js@1.3.4
// (Pfad in LOGO_WERKZEUG angeben, siehe Aufruf oben). Ablauf und Gestaltungsregeln: Skill /logo.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { FARB_FELDER } from '../packages/affiliate/src/config.js';

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RASTER = 64;

function abbruch(meldung) {
	console.error(`✗ ${meldung}`);
	process.exit(1);
}

function ladeOpentype() {
	const orte = [process.env.LOGO_WERKZEUG, wurzel].filter(Boolean);
	for (const ort of orte) {
		try {
			return createRequire(path.join(ort, 'package.json'))('opentype.js');
		} catch {}
	}
	abbruch(
		'opentype.js nicht gefunden. Einmalig außerhalb des Repositorys installieren:\n' +
			'  npm install --prefix /tmp/logo-werkzeug opentype.js@1.3.4\n' +
			'und mit LOGO_WERKZEUG=/tmp/logo-werkzeug aufrufen.',
	);
}

const schriftCache = path.join(os.tmpdir(), 'logo-schriften');
const geladen = new Map();

async function schrift(opentype, name, schnitt) {
	const id = `${name}-latin-${schnitt}-normal`;
	if (geladen.has(id)) return geladen.get(id);
	if (!/^[a-z0-9-]+$/.test(name) || !/^[1-9]00$/.test(String(schnitt))) abbruch(`Ungültige Schrift ${name} ${schnitt}.`);
	mkdirSync(schriftCache, { recursive: true });
	const datei = path.join(schriftCache, `${id}.woff`);
	if (!existsSync(datei)) {
		const url = `https://cdn.jsdelivr.net/npm/@fontsource/${name}/files/${id}.woff`;
		const antwort = await fetch(url);
		if (!antwort.ok) abbruch(`Schrift nicht gefunden: ${url} (${antwort.status}). Name/Schnitt auf fontsource.org prüfen.`);
		writeFileSync(datei, Buffer.from(await antwort.arrayBuffer()));
	}
	const buf = readFileSync(datei);
	const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
	geladen.set(id, font);
	return font;
}

function farbeAus(wert, farben) {
	if (wert === 'weiss') return '#ffffff';
	if (FARB_FELDER.includes(wert)) return farben[wert];
	if (/^#[0-9a-fA-F]{6}$/.test(wert)) return wert;
	abbruch(`Unbekannte Farbe "${wert}".`);
}

const ersetzeFarben = (svg, farben) => svg.replace(/\{([a-z]+)\}/g, (_, f) => farbeAus(f, farben));
const zahl = (n) => String(Math.round(n * 100) / 100);

/** Setzt eine Zeile in Pfade. Liefert Pfade, Breite und Versalhöhe. */
async function setzeZeile(opentype, zeile, farben, zielbreite) {
	const groesse = zeile.groesse ?? 30;
	let sperrung = typeof zeile.sperrung === 'number' ? zeile.sperrung : 0;
	if (zeile.sperrung === 'bündig' && zielbreite) {
		// Sperrung so wählen, dass die Zeile so breit ist wie die erste
		const ohne = await setzeZeile(opentype, { ...zeile, sperrung: 0 }, farben);
		const zeichen = zeile.teile.reduce((n, t) => n + [...t.text].length, 0);
		sperrung = Math.max(0, (zielbreite - ohne.breite) / ((zeichen - 1) * groesse));
	}
	let x = 0;
	let versal = 0;
	const pfade = [];
	for (const teil of zeile.teile) {
		const font = await schrift(opentype, teil.schrift, teil.schnitt ?? 700);
		const text = zeile.gross ? teil.text.toLocaleUpperCase('de-DE') : teil.text;
		const opts = { kerning: true, letterSpacing: sperrung };
		const pfad = font.getPath(text, x, 0, groesse, opts);
		pfade.push({ pfad, farbe: farbeAus(teil.farbe ?? 'text', farben) });
		x += font.getAdvanceWidth(text, groesse, opts) + (teil.luecke ?? 0) * groesse;
		const kappe = font.tables.os2?.sCapHeight || font.unitsPerEm * 0.7;
		versal = Math.max(versal, (kappe / font.unitsPerEm) * groesse);
	}
	// Sperrung hinter dem letzten Zeichen nicht mitzählen
	return { pfade, breite: x - sperrung * groesse, versal };
}

async function baueLogo(opentype, entwurf, farben, name) {
	if (!entwurf.zeichen || !Array.isArray(entwurf.zeilen) || !entwurf.zeilen.length || entwurf.zeilen.length > 2) {
		abbruch(`Entwurf "${entwurf.name}": "zeichen" und 1–2 "zeilen" angeben.`);
	}
	const zeichen = ersetzeFarben(entwurf.zeichen, farben);
	const zeilen = [];
	for (const z of entwurf.zeilen) zeilen.push(await setzeZeile(opentype, z, farben, zeilen[0]?.breite));

	// Grundlinien so, dass der Block der Versalhöhen mittig zur Bildmarke steht
	const luecke = entwurf.zeilenabstand ?? 9;
	const gesamt = zeilen.reduce((s, z) => s + z.versal, 0) + luecke * (zeilen.length - 1);
	let y = RASTER / 2 - gesamt / 2;
	const x0 = RASTER + (entwurf.abstand ?? 14);
	let teile = '';
	let breite = RASTER;
	let oben = 0;
	let unten = RASTER;
	for (const z of zeilen) {
		y += z.versal;
		for (const { pfad, farbe } of z.pfade) {
			const verschoben = pfad.commands.map((c) => {
				const n = { ...c };
				for (const k of ['x', 'x1', 'x2']) if (k in n) n[k] += x0;
				for (const k of ['y', 'y1', 'y2']) if (k in n) n[k] += y;
				return n;
			});
			const p = new opentype.Path();
			p.commands = verschoben;
			const bb = p.getBoundingBox();
			if (Number.isFinite(bb.y1)) oben = Math.min(oben, bb.y1);
			if (Number.isFinite(bb.y2)) unten = Math.max(unten, bb.y2);
			if (Number.isFinite(bb.x2)) breite = Math.max(breite, bb.x2);
			teile += `<path fill="${farbe}" d="${p.toPathData(2)}"/>`;
		}
		y += luecke;
	}
	const titel = name.replace(/[&<>"]/g, '');
	const vb = `0 ${zahl(oben)} ${zahl(Math.ceil(breite + 1))} ${zahl(unten - oben)}`;
	const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${titel}"><title>${titel}</title><g>${zeichen}</g>${teile}</svg>\n`;
	const zeichenSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${RASTER} ${RASTER}" role="img" aria-label="${titel}"><title>${titel}</title>${zeichen}</svg>\n`;
	return { logo, zeichenSvg };
}

function vorschauHtml(site, vorschlaege) {
	const f = site.farben;
	const kopf = (svg, breite) => `
		<div class="kopf" style="width:${breite}px">
			<div class="marke">${svg}</div>
			<ul><li>Artikel</li><li>Kategorien</li><li>Über uns</li></ul>
		</div>`;
	const bloecke = vorschlaege
		.map(
			(v, i) => `
		<section>
			<h2>Vorschlag ${String.fromCharCode(65 + i)}: ${v.name}</h2>
			<div class="zeile">${kopf(v.logo, 760)}</div>
			<div class="zeile unten">
				<div class="handy">${kopf(v.logo, 343)}</div>
				<div class="tab"><span class="fav">${v.zeichenSvg}</span><span class="fav gross">${v.zeichenSvg}</span>${site.name}</div>
				<div class="zeichen">${v.zeichenSvg}</div>
				<div class="zeichen dunkel">${v.zeichenSvg}</div>
			</div>
		</section>`,
		)
		.join('');
	return `<!doctype html><html lang="de"><meta charset="utf-8"><style>
		body{margin:0;padding:24px;font-family:system-ui,sans-serif;background:#e9e9ec;color:#222;width:900px}
		h1{font-size:20px;margin:0 0 16px} h2{font-size:16px;margin:0 0 10px}
		section{background:#fff;border-radius:10px;padding:16px;margin-bottom:18px}
		.kopf{background:${f.hintergrund};border-bottom:3px solid ${f.primaer};padding:12px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;box-shadow:0 1px 4px #0002}
		.kopf ul{display:flex;gap:18px;margin:0;padding:0;list-style:none;color:${f.text};font-size:15px}
		.marke svg{height:44px;width:auto;display:block}
		.handy .kopf{display:block}.handy .marke svg{height:36px}.handy ul{margin-top:8px}
		.zeile.unten{display:flex;gap:18px;align-items:center;margin-top:14px}
		.tab{display:flex;align-items:center;gap:8px;background:#dee1e6;border-radius:8px 8px 0 0;padding:8px 12px;font-size:13px;color:#333}
		.fav svg{width:16px;height:16px;display:block}.fav.gross svg{width:32px;height:32px}
		.zeichen svg{width:72px;height:72px;display:block}.zeichen.dunkel{background:#1d1d1f;padding:8px;border-radius:12px}
	</style><h1>Logo-Vorschläge: ${site.name}</h1>${bloecke}</html>`;
}

async function main() {
	const { values: a, positionals } = parseArgs({
		allowPositionals: true,
		options: { site: { type: 'string' }, aus: { type: 'string' } },
	});
	if (!a.site || !positionals.length) abbruch('Aufruf: npm run logo -- --site sites/<domain> <entwurf.json> … [--aus <ordner>]');
	const siteDir = path.resolve(a.site);
	const site = JSON.parse(readFileSync(path.join(siteDir, 'site.config.json'), 'utf8'));
	const aus = path.resolve(a.aus ?? path.join(os.tmpdir(), 'logo-vorschlaege', site.domain));
	const opentype = ladeOpentype();

	const vorschlaege = [];
	for (const datei of positionals) {
		const entwurf = JSON.parse(readFileSync(datei, 'utf8'));
		const { logo, zeichenSvg } = await baueLogo(opentype, entwurf, site.farben, site.name);
		const kurz = path.basename(datei, '.json');
		const ziel = path.join(aus, kurz);
		mkdirSync(ziel, { recursive: true });
		writeFileSync(path.join(ziel, 'logo.svg'), logo);
		writeFileSync(path.join(ziel, 'logo-zeichen.svg'), zeichenSvg);
		writeFileSync(path.join(ziel, 'logo.json'), `${JSON.stringify(entwurf, null, 2)}\n`);
		vorschlaege.push({ name: entwurf.name ?? kurz, logo, zeichenSvg });
		console.log(`✓ ${path.relative(process.cwd(), ziel)}/logo.svg, logo-zeichen.svg`);
	}

	const html = path.join(aus, 'vorschau.html');
	writeFileSync(html, vorschauHtml(site, vorschlaege));
	const { chromium } = createRequire(import.meta.url)('playwright');
	const browser = await chromium.launch();
	const seite = await browser.newPage({ viewport: { width: 948, height: 400 }, deviceScaleFactor: 2 });
	await seite.goto(`file://${html}`);
	await seite.screenshot({ path: path.join(aus, 'vorschau.png'), fullPage: true });
	await browser.close();
	console.log(`✓ Vorschau: ${path.join(aus, 'vorschau.png')}`);
}

main();
