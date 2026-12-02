// @ts-check
// Laden und Prüfen von site.config.json und affiliate/produkte.json eines Blogs.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * @typedef {object} Farben
 * @property {string} primaer      Links, Buttons, Akzentlinien
 * @property {string} akzent       Hervorhebungen (z. B. Rand der HinweisBox)
 * @property {string} hintergrund  Seitenhintergrund
 * @property {string} text         Fließtext
 * @property {string} flaeche      Hintergrund von Kästen (HinweisBox, Inhaltsverzeichnis)
 */

/**
 * Betreiberangaben für Impressum und Datenschutz. Stehen zentral in betreiber.json im
 * Repository-Wurzelverzeichnis; ein Blog kann einzelne Felder in site.config.json ("betreiber")
 * überschreiben.
 * @typedef {object} Betreiber
 * @property {string} name
 * @property {string} [strasse]
 * @property {string} plz
 * @property {string} ort
 * @property {string} land
 * @property {'AT' | 'DE'} sitzland     bestimmt das Impressumsrecht (AT: ECG/MedienG, DE: DDG/MStV)
 * @property {string} email             wie angezeigt; mit „@“ wird ein mailto-Link daraus
 * @property {string} [telefon]
 * @property {string} [emailAnbieter]   Anbieter des Postfachs (Datenschutzerklärung)
 * @property {string} [unternehmensgegenstand]
 * @property {string} [uid]
 * @property {string} [firmenbuch]      z. B. "FN 123456a, Landesgericht Leoben"
 * @property {string} [gewerbe]         Wortlaut der Gewerbeberechtigung
 * @property {string} [gewerbebehoerde]
 * @property {string} [kammer]
 * @property {string} [blattlinie]      Grundlegende Richtung (Offenlegung § 25 MedienG, nur AT)
 * @property {string[]} [zusatzangaben]
 */

/**
 * Autor des Blogs: die Person, die die Artikel fachlich verantwortet. Erscheint als Byline, als
 * Autorenkasten unter jedem Artikel und auf der Über-uns-Seite, in den strukturierten Daten als Person.
 * Wird beim Anlegen eines Blogs beim Nutzer erfragt (Name, Foto, Kurzbeschreibung).
 * @typedef {object} Autor
 * @property {string} name           wie er angezeigt werden soll
 * @property {string} foto           Dateiname in src/inhalte/ (jpg, png oder webp), z. B. "autor.jpg"
 * @property {string} beschreibung   2–4 Sätze: Bezug zum Thema, Erfahrung, Rolle beim Blog
 */

/**
 * @typedef {object} SiteConfig
 * @property {string} blogId        Blog-ID aus dem Content-Plan (Tab „Blogs“)
 * @property {string} name          Name des Blogs
 * @property {string} domain        z. B. "camping-blog.at" (ohne https://, ohne www)
 * @property {'de-AT' | 'de-DE'} sprache
 * @property {string} beschreibung  Kurzbeschreibung für Startseite, Meta-Description und RSS
 * @property {'du' | 'Sie'} anrede
 * @property {string} amazonTag     Amazon-Tracking-ID, endet auf -21
 * @property {Farben} farben
 * @property {Betreiber} betreiber
 * @property {{ anbieter: string, sitz: string }} hosting
 * @property {{ ordnerId?: string, vorlageId?: string }} [canva]  Canva-Ordner und Titelbild-Vorlage des Blogs
 * @property {Autor} [autor]        Pflicht, sobald der Blog Artikel hat (Prüfskript)
 * @property {Logo} [logo]          Pflicht, sobald der Blog Artikel hat (Prüfskript)
 */

/**
 * Logo des Blogs: zwei SVG-Dateien in src/inhalte/, erzeugt mit scripts/logo.js (Skill /logo).
 * Der Nutzer wählt aus zwei Vorschlägen.
 * @typedef {object} Logo
 * @property {string} datei    Bildmarke + Schriftzug für die Kopfzeile, z. B. "logo.svg"
 * @property {string} zeichen  nur die quadratische Bildmarke (Favicon, Organization-Logo), z. B. "logo-zeichen.svg"
 */

/**
 * @typedef {object} Produkt
 * @property {string} name
 * @property {string} asin
 * @property {string} [geprueft]   Prüfdatum JJJJ-MM-TT (Spalte „Geprüft am“ bzw. Übernahme aus dem Content-Plan)
 * @property {string} [keywordId]  z. B. "K-0001"
 */

/** @typedef {Record<string, Produkt>} Produkte */

export const SPRACHEN = /** @type {const} */ (['de-AT', 'de-DE']);
export const ASIN_MUSTER = /^[A-Z0-9]{10}$/;
export const TAG_MUSTER = /^[a-z0-9][a-z0-9-]*-21$/;
export const SCHLUESSEL_MUSTER = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const FARBE_MUSTER = /^#[0-9a-fA-F]{6}$/;
export const DATUM_MUSTER = /^\d{4}-\d{2}-\d{2}$/;
/** Dateiname des Autorenfotos in src/inhalte/. */
export const AUTOR_FOTO_MUSTER = /^[a-z0-9][a-z0-9._-]*\.(?:jpe?g|png|webp)$/i;
/** Dateiname einer Logo-Datei in src/inhalte/. */
export const LOGO_MUSTER = /^[a-z0-9][a-z0-9._-]*\.svg$/i;
/** Kantenlänge des gerasterten Logos (/logo.png, Organization-Logo in den strukturierten Daten). */
export const LOGO_PNG_GROESSE = 512;
export const FARB_FELDER = /** @type {const} */ (['primaer', 'akzent', 'hintergrund', 'text', 'flaeche']);

/** Pflichtsatz aus den Amazon-Programmrichtlinien (Footer und Transparenz-Seite). */
export const AMAZON_PFLICHTSATZ = 'Als Amazon-Partner verdienen wir an qualifizierten Verkäufen.';

/** Kennzeichnung für unvollständige Pflichtangaben. Das Prüfskript warnt, solange sie vorkommt. */
export const ERGAENZEN = 'ERGÄNZEN';

/** @param {unknown} v */
const istText = (v) => typeof v === 'string' && v.trim().length > 0;
/** @param {unknown} v @returns {v is Record<string, unknown>} */
const istObjekt = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Prüft ein site.config.json-Objekt. Liefert eine Liste von Fehlermeldungen (leer = gültig).
 * @param {unknown} c
 * @returns {string[]}
 */
export function pruefeSiteConfig(c) {
	/** @type {string[]} */
	const fehler = [];
	if (!istObjekt(c)) return ['site.config.json muss ein JSON-Objekt sein.'];

	for (const feld of ['blogId', 'name', 'domain', 'beschreibung']) {
		if (!istText(c[feld])) fehler.push(`Feld "${feld}" fehlt oder ist leer.`);
	}
	if (istText(c.domain) && !/^(?!www\.)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(/** @type {string} */ (c.domain))) {
		fehler.push(`Feld "domain" ("${c.domain}") muss eine Domain ohne https:// und ohne www sein, z. B. "blog-a.at".`);
	}
	if (!SPRACHEN.includes(/** @type {any} */ (c.sprache))) {
		fehler.push(`Feld "sprache" muss "de-AT" oder "de-DE" sein (ist: ${JSON.stringify(c.sprache)}).`);
	}
	if (c.anrede !== 'du' && c.anrede !== 'Sie') {
		fehler.push(`Feld "anrede" muss "du" oder "Sie" sein (ist: ${JSON.stringify(c.anrede)}).`);
	}
	if (!istText(c.amazonTag)) {
		fehler.push('Feld "amazonTag" (Amazon-Tracking-ID) fehlt.');
	} else if (!TAG_MUSTER.test(/** @type {string} */ (c.amazonTag))) {
		fehler.push(`Tracking-ID "${c.amazonTag}" ist ungültig: nur Kleinbuchstaben, Ziffern und Bindestriche, Ende auf "-21".`);
	}

	if (!istObjekt(c.farben)) {
		fehler.push('Feld "farben" fehlt.');
	} else {
		for (const f of FARB_FELDER) {
			const wert = c.farben[f];
			if (typeof wert !== 'string' || !FARBE_MUSTER.test(wert)) {
				fehler.push(`Farbe "farben.${f}" fehlt oder ist kein Hex-Wert wie "#1a2b3c".`);
			}
		}
	}

	if (!istObjekt(c.betreiber)) {
		fehler.push('Betreiberangaben fehlen (betreiber.json im Repository oder "betreiber" in site.config.json).');
	} else {
		if (c.betreiber.sitzland !== 'AT' && c.betreiber.sitzland !== 'DE') {
			fehler.push(`"betreiber.sitzland" muss "AT" oder "DE" sein (ist: ${JSON.stringify(c.betreiber.sitzland)}).`);
		}
		if (c.betreiber.zusatzangaben !== undefined && !Array.isArray(c.betreiber.zusatzangaben)) {
			fehler.push('Feld "betreiber.zusatzangaben" muss eine Liste von Texten sein.');
		}
	}
	if (c.autor !== undefined) {
		if (!istObjekt(c.autor)) {
			fehler.push('Feld "autor" muss ein Objekt { "name": …, "foto": …, "beschreibung": … } sein.');
		} else {
			if (!istText(c.autor.name)) fehler.push('Feld "autor.name" fehlt oder ist leer.');
			if (!istText(c.autor.beschreibung)) fehler.push('Feld "autor.beschreibung" fehlt oder ist leer.');
			if (typeof c.autor.foto !== 'string' || !AUTOR_FOTO_MUSTER.test(c.autor.foto)) {
				fehler.push('Feld "autor.foto" muss ein Dateiname in src/inhalte/ sein (jpg, png oder webp), z. B. "autor.jpg".');
			}
		}
	}
	if (c.logo !== undefined) {
		if (!istObjekt(c.logo)) {
			fehler.push('Feld "logo" muss ein Objekt { "datei": "logo.svg", "zeichen": "logo-zeichen.svg" } sein.');
		} else {
			for (const feld of ['datei', 'zeichen']) {
				const wert = c.logo[feld];
				if (typeof wert !== 'string' || !LOGO_MUSTER.test(wert)) {
					fehler.push(`Feld "logo.${feld}" muss ein SVG-Dateiname in src/inhalte/ sein, z. B. "logo.svg".`);
				}
			}
		}
	}
	if (c.canva !== undefined && !istObjekt(c.canva)) {
		fehler.push('Feld "canva" muss ein Objekt { "ordnerId": …, "vorlageId": … } sein.');
	}
	if (!istObjekt(c.hosting) || !istText(c.hosting.anbieter)) {
		fehler.push('Feld "hosting.anbieter" (für die Datenschutzerklärung) fehlt.');
	}
	return fehler;
}

/**
 * Prüft den Inhalt von produkte.json. Liefert Fehler je Schlüssel.
 * @param {unknown} p
 * @returns {string[]}
 */
export function pruefeProdukte(p) {
	/** @type {string[]} */
	const fehler = [];
	if (!istObjekt(p)) return ['produkte.json muss ein JSON-Objekt { "schluessel": { ... } } sein.'];
	for (const [schluessel, produkt] of Object.entries(p)) {
		if (!SCHLUESSEL_MUSTER.test(schluessel)) {
			fehler.push(`Produkt-Schlüssel "${schluessel}": nur Kleinbuchstaben, Ziffern und Bindestriche.`);
		}
		if (!istObjekt(produkt)) {
			fehler.push(`Produkt "${schluessel}" muss ein Objekt mit name, asin und geprueft sein.`);
			continue;
		}
		if (!istText(produkt.name)) fehler.push(`Produkt "${schluessel}": "name" fehlt.`);
		if (typeof produkt.asin !== 'string' || !ASIN_MUSTER.test(produkt.asin)) {
			fehler.push(
				`Produkt "${schluessel}": ASIN ${JSON.stringify(produkt.asin)} ist ungültig (10 Zeichen, nur Großbuchstaben und Ziffern).`,
			);
		} else if (/^B0X+$/.test(produkt.asin)) {
			fehler.push(`Produkt "${schluessel}": ASIN "${produkt.asin}" ist ein Platzhalter.`);
		}
		if (produkt.geprueft !== undefined && !istGueltigesDatum(produkt.geprueft)) {
			fehler.push(`Produkt "${schluessel}": Prüfdatum ${JSON.stringify(produkt.geprueft)} ist kein Datum JJJJ-MM-TT.`);
		}
	}
	return fehler;
}

/** @param {unknown} wert */
export function istGueltigesDatum(wert) {
	if (typeof wert !== 'string' || !DATUM_MUSTER.test(wert)) return false;
	const d = new Date(`${wert}T00:00:00Z`);
	return !Number.isNaN(d.valueOf()) && d.toISOString().startsWith(wert);
}

/** @param {string} datei */
function leseJson(datei) {
	try {
		return JSON.parse(readFileSync(datei, 'utf8'));
	} catch (e) {
		throw new Error(`${datei} ist kein gültiges JSON: ${/** @type {Error} */ (e).message}`);
	}
}

/**
 * Sucht betreiber.json im Blog-Verzeichnis und darüber (Repository-Wurzel).
 * @param {string} blogVerzeichnis
 * @returns {string | undefined}
 */
export function findeBetreiberDatei(blogVerzeichnis) {
	let dir = path.resolve(blogVerzeichnis);
	for (;;) {
		const datei = path.join(dir, 'betreiber.json');
		if (existsSync(datei)) return datei;
		const hoeher = path.dirname(dir);
		if (hoeher === dir) return undefined;
		dir = hoeher;
	}
}

/**
 * Ergänzt eine rohe site.config.json um die zentralen Betreiberangaben.
 * Nicht leere Felder aus site.config.json ("betreiber") haben Vorrang.
 * @param {Record<string, any>} roh
 * @param {string} blogVerzeichnis
 */
export function mitBetreiber(roh, blogVerzeichnis) {
	const datei = findeBetreiberDatei(blogVerzeichnis);
	const zentral = datei ? leseJson(datei) : undefined;
	const eigen = istObjekt(roh?.betreiber) ? roh.betreiber : {};
	if (!zentral && !istObjekt(roh?.betreiber)) return roh;
	/** @type {Record<string, unknown>} */
	const betreiber = { ...(zentral ?? {}) };
	for (const [k, v] of Object.entries(eigen)) {
		const leer = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
		if (!leer) betreiber[k] = v;
	}
	return { ...roh, betreiber };
}

/**
 * Lädt site.config.json (mit zentralen Betreiberangaben) und bricht bei Fehlern ab.
 * @param {string} blogVerzeichnis
 * @returns {SiteConfig}
 */
export function ladeSiteConfig(blogVerzeichnis) {
	const datei = path.join(blogVerzeichnis, 'site.config.json');
	if (!existsSync(datei)) throw new Error(`site.config.json fehlt in ${blogVerzeichnis}`);
	const config = mitBetreiber(leseJson(datei), blogVerzeichnis);
	const fehler = pruefeSiteConfig(config);
	if (fehler.length) throw new Error(`Fehler in ${datei}:\n- ${fehler.join('\n- ')}`);
	return config;
}

/**
 * Lädt affiliate/produkte.json (fehlt die Datei, gibt es keine Produkte).
 * @param {string} blogVerzeichnis
 * @returns {Produkte}
 */
export function ladeProdukte(blogVerzeichnis) {
	const datei = path.join(blogVerzeichnis, 'affiliate', 'produkte.json');
	if (!existsSync(datei)) return {};
	const produkte = leseJson(datei);
	const fehler = pruefeProdukte(produkte);
	if (fehler.length) throw new Error(`Fehler in ${datei}:\n- ${fehler.join('\n- ')}`);
	return produkte;
}

/**
 * Amazon-Partnerlink.
 * @param {string} asin
 * @param {string} tag
 */
export function amazonLink(asin, tag) {
	return `https://www.amazon.de/dp/${asin}?tag=${encodeURIComponent(tag)}`;
}

/**
 * URL-Slug aus deutschem Text (Kategorien, Tags).
 * @param {string} text
 */
export function slugify(text) {
	return text
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

/**
 * Kontrastverhältnis zweier Hex-Farben nach WCAG 2.x.
 * @param {string} a
 * @param {string} b
 */
export function kontrast(a, b) {
	/** @param {string} hex */
	const luminanz = (hex) => {
		const kanaele = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
		const [r, g, bl] = kanaele.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
		return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
	};
	const [hell, dunkel] = [luminanz(a), luminanz(b)].sort((x, y) => y - x);
	return (hell + 0.05) / (dunkel + 0.05);
}
