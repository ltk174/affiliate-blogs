import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { pruefeBlog, pruefeLogoSvg } from '../src/check.js';
import { artikelSchema, profilSchema } from '../src/schema.js';
import { pngBild } from './hilfen.js';
import { AMAZON_PFLICHTSATZ, amazonLink, kontrast, mitBetreiber, pruefeProdukte, pruefeSiteConfig, slugify } from '../src/config.js';

const temp = [];
after(() => temp.forEach((d) => rmSync(d, { recursive: true, force: true })));

const SITE = {
	blogId: 'camping',
	name: 'Camping-Test',
	domain: 'camping-test.at',
	sprache: 'de-AT',
	beschreibung: 'Testblog',
	anrede: 'du',
	amazonTag: 'campingtest-21',
	farben: { primaer: '#1d4ed8', akzent: '#d97706', hintergrund: '#ffffff', text: '#1f2937', flaeche: '#f3f4f6' },
	betreiber: {
		name: 'Max Muster',
		strasse: 'Hauptstraße 1',
		plz: '1010',
		ort: 'Wien',
		land: 'Österreich',
		sitzland: 'AT',
		email: 'mail@camping-test.at',
		unternehmensgegenstand: 'Ratgeber',
		blattlinie: 'Ratgeber rund ums Camping.',
	},
	hosting: { anbieter: 'Vercel Inc.', sitz: 'USA' },
	autor: { name: 'Erika Beispiel', foto: 'autor.png', beschreibung: 'Campt seit 20 Jahren mit Familie.' },
	logo: { datei: 'logo.svg', zeichen: 'logo-zeichen.svg' },
};

const ZEICHEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1d4ed8"/></svg>';
const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 300 68"><rect width="64" height="64" fill="#1d4ed8"/><path d="M80 10h40v40h-40z"/></svg>';

const PRODUKTE = {
	gaskocher: { name: 'Gaskocher', asin: 'B0ABCDEF12', geprueft: '2026-11-20' },
	ungeprueft: { name: 'Kocher ohne Datum', asin: 'B0ABCDEF13' },
};

const FUELLSATZ =
	'Ein Campingkocher sollte zur Gruppengröße passen, denn zwei Flammen sparen beim Kochen für vier Personen viel Zeit und Gas. ';
const fuelltext = (woerter = 1050) => FUELLSATZ.repeat(Math.ceil(woerter / FUELLSATZ.split(' ').length));

const FAQ = `## Häufige Fragen

### Wie viele Flammen braucht eine Familie?

Laut Hersteller reichen zwei Flammen für vier Personen.

### Welche Kartusche passt?

- Schraubkartuschen nach EN 417
- Stechkartuschen nur bei passenden Kochern

### Darf man im Zelt kochen?

Nein, wegen Kohlenmonoxid laut Bundesanstalt.
`;

const GRAFIK = '![Schaubild: Flammenzahl nach Gruppengröße](./bilder/schaubild.png)';

/** Frontmatter + Text für einen gültigen Artikel. */
function artikel({ daten = {}, text = '', faq = FAQ, grafik = GRAFIK } = {}) {
	const fm = {
		title: 'Campingkocher Test',
		description: 'Welcher Campingkocher passt? Kriterien, Vergleich und Empfehlung.',
		pubDate: '2026-11-01',
		updatedDate: '2026-11-20',
		category: 'Kochen',
		tags: ['Kocher', 'Gas'],
		affiliate: false,
		keyword: 'campingkocher test',
		heroImage: './bilder/titel.png',
		heroAlt: 'Zweiflammiger Gaskocher auf einem Campingtisch',
		...daten,
	};
	const yaml = Object.entries(fm)
		.filter(([, v]) => v !== undefined)
		.map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
		.join('\n');
	return `---\n${yaml}\n---\n\n${text}\n\n## Hintergrund\n\n${fuelltext()}\n\n${grafik}\n\n${faq}`;
}

/**
 * Baut einen Test-Blog. artikelDateien: { 'slug.md': inhalt }
 */
function blog(artikelDateien, { site = SITE, produkte = PRODUKTE, layout = '<HinweisBox anrede="du" />' } = {}) {
	const dir = mkdtempSync(path.join(tmpdir(), 'affiliate-check-'));
	temp.push(dir);
	const schreibe = (rel, inhalt) => {
		mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
		writeFileSync(path.join(dir, rel), inhalt);
	};
	schreibe('site.config.json', JSON.stringify(site));
	schreibe('affiliate/produkte.json', JSON.stringify(produkte));
	schreibe('STIL.md', '# Stil\n');
	for (const seite of ['impressum', 'datenschutz', 'ueber-uns', 'transparenz']) schreibe(`src/pages/${seite}.astro`, '<p>x</p>');
	schreibe('src/layouts/BlogPost.astro', layout);
	schreibe('src/content/blog/bilder/titel.png', pngBild());
	schreibe('src/content/blog/bilder/schaubild.png', pngBild(1200, 800));
	schreibe('src/inhalte/autor.png', pngBild(400, 400));
	schreibe('src/inhalte/logo.svg', LOGO);
	schreibe('src/inhalte/logo-zeichen.svg', ZEICHEN);
	for (const [name, inhalt] of Object.entries(artikelDateien)) schreibe(`src/content/blog/${name}`, inhalt);
	return dir;
}

const LINKS_AB = '[Ratgeber A](/blog/a/) und [Ratgeber B](/blog/b/).';
/** Drei Artikel, die sich gegenseitig verlinken; der erste mit eigenem Text/Frontmatter. */
function dreiArtikel(erster) {
	return {
		'haupt.md': artikel({ text: LINKS_AB, ...erster }),
		'a.md': artikel({ text: '[Haupt](/blog/haupt/) und [B](/blog/b/).' }),
		'b.md': artikel({ text: '[Haupt](/blog/haupt/) und [A](https://camping-test.at/blog/a/).' }),
	};
}

const meldungen = (ergebnis) => ergebnis.fehler.map((f) => `${f.datei}: ${f.meldung}`).join('\n');

describe('pruefeBlog', () => {
	test('gültiger Blog ohne Fehler', () => {
		const ergebnis = pruefeBlog(
			blog(dreiArtikel({ daten: { affiliate: true }, text: `${LINKS_AB}\n\nEmpfehlung: [Gaskocher](produkt:gaskocher).` })),
		);
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
		assert.equal(ergebnis.artikel, 3);
	});

	test('leerer Blog ist gültig', () => {
		const ergebnis = pruefeBlog(blog({}));
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
	});

	/** Erwartet genau einen Fehler im Hauptartikel, der zum Muster passt. */
	function erwarteFehler(erster, muster, optionen) {
		const ergebnis = pruefeBlog(blog(dreiArtikel(erster), optionen));
		assert.ok(
			ergebnis.fehler.some((f) => muster.test(f.meldung)),
			`erwartet ${muster}, bekommen:\n${meldungen(ergebnis) || '(keine Fehler)'}`,
		);
		return ergebnis;
	}

	test('unbekannter produkt:-Schlüssel', () =>
		erwarteFehler({ daten: { affiliate: true }, text: `${LINKS_AB} [X](produkt:fehlt)` }, /„fehlt“ fehlt in affiliate\/produkte\.json/));

	test('Produkt ohne Prüfdatum', () =>
		erwarteFehler({ daten: { affiliate: true }, text: `${LINKS_AB} [X](produkt:ungeprueft)` }, /kein Prüfdatum/));

	test('ungültige ASIN', () => {
		const ergebnis = pruefeBlog(blog({}, { produkte: { x: { name: 'X', asin: 'b0abc', geprueft: '2026-11-01' } } }));
		assert.match(meldungen(ergebnis), /ASIN "b0abc" ist ungültig/);
	});

	test('Tracking-ID ohne -21', () => {
		const ergebnis = pruefeBlog(blog({}, { site: { ...SITE, amazonTag: 'campingtest-22' } }));
		assert.match(meldungen(ergebnis), /Tracking-ID "campingtest-22" ist ungültig/);
	});

	test('handgeschriebener Amazon-Link', () =>
		erwarteFehler({ text: `${LINKS_AB} [Kocher](https://www.amazon.de/dp/B0ABCDEF12?tag=x-21)` }, /Handgeschriebener Amazon-Link/));

	test('Amazon-Kurzlink als nackte URL', () =>
		erwarteFehler({ text: `${LINKS_AB} Siehe https://amzn.to/abc123` }, /Handgeschriebener Amazon-Link/));

	test('Affiliate-Links ohne affiliate: true', () =>
		erwarteFehler({ text: `${LINKS_AB} [Gaskocher](produkt:gaskocher)` }, /nicht „affiliate: true“/));

	test('Layout ohne HinweisBox', () => erwarteFehler({}, /bindet die HinweisBox nicht ein/, { layout: '<slot />' }));

	test('Preise', () => {
		erwarteFehler({ text: `${LINKS_AB} Er kostet 19,99 €.` }, /Preisangabe „19,99 €“/);
		erwarteFehler({ text: `${LINKS_AB} Ab **€ 25** zu haben.` }, /Preisangabe „€ 25“/);
		erwarteFehler({ text: `${LINKS_AB}\n\n| Kocher | Preis |\n| --- | --- |\n| A | 1.299,- EUR |` }, /Preisangabe/);
	});

	test('Frontmatter unvollständig und description zu lang', () => {
		erwarteFehler({ daten: { keyword: undefined } }, /„keyword“ fehlt/);
		erwarteFehler({ daten: { description: 'x'.repeat(156) } }, /156 Zeichen/);
		erwarteFehler({ daten: { updatedDate: '2026-10-01' } }, /updatedDate liegt vor pubDate/);
	});

	test('Slug nicht eindeutig', () => {
		const dateien = dreiArtikel({});
		dateien['zweit.md'] = artikel({ daten: { slug: 'haupt' }, text: LINKS_AB });
		const ergebnis = pruefeBlog(blog(dateien));
		assert.match(meldungen(ergebnis), /Slug „haupt“ ist nicht eindeutig/);
	});

	test('Platzhalter', () => erwarteFehler({ text: `${LINKS_AB} TODO: Quelle ergänzen.` }, /Platzhalter „TODO“/));

	test('Platzhalter ERGÄNZEN nur in Versalien', () => {
		erwarteFehler({ text: `${LINKS_AB} Quelle: ERGÄNZEN.` }, /Platzhalter „ERGÄNZEN“/);
		const ok = pruefeBlog(blog(dreiArtikel({ text: `${LINKS_AB} Prüfe ergänzend die Programme deiner Stadt.` })));
		assert.doesNotMatch(meldungen(ok), /Platzhalter/);
	});

	test('interne Notizen und Schreibanweisungen sind Fehler', () => {
		for (const [satz, treffer] of [
			['Ein Hinweis zur Praxis-Notiz: Metabo listet ein anderes Blatt.', 'Praxis-Notiz'],
			['Das Haupt-Keyword „Kindersitzsack“ begleitet uns.', 'Haupt-Keyword'],
			['Kleiner SEO-Tipp für Bloggerinnen: Nutze Alt-Texte.', 'SEO-Tipp'],
			['Mehr dazu in unserem Artikel XXXX.', 'XXXX'],
			['Unser Favorit (ASIN: B0CTKP25GM) ist robust.', 'ASIN'],
			['Die Modelle stammen aus unserer Produktliste.', 'unserer Produktliste'],
		]) {
			erwarteFehler({ text: `${LINKS_AB} ${satz}` }, new RegExp(`Interne Notiz oder Schreibanweisung im Text \\(„${treffer}“\\)`));
		}
		erwarteFehler({ text: `${LINKS_AB}\n\n[Produktbild: Stokke Tripp Trapp]` }, /Interne Notiz.*\[Produktbild/);
		const ok = pruefeBlog(blog(dreiArtikel({ text: `${LINKS_AB} Der Praxistipp oben zeigt es: Größe XXL passt.` })));
		assert.doesNotMatch(meldungen(ok), /Interne Notiz/);
	});

	test('zu wenige Wörter', () => {
		const dateien = dreiArtikel({});
		dateien['haupt.md'] = `---\ntitle: "Kurz"\ndescription: "Kurz"\npubDate: 2026-11-01\nupdatedDate: 2026-11-01\ncategory: "K"\ntags: ["t"]\naffiliate: false\nkeyword: "k"\n---\n\n${LINKS_AB} Nur wenige Wörter.\n`;
		assert.match(meldungen(pruefeBlog(blog(dateien))), /Nur \d+ Wörter \(mindestens 1000\)/);
	});

	test('Praxis-Notiz: eigene Erfahrung erlaubt, Fehlen nur Warnung', () => {
		const mit = pruefeBlog(
			blog(dreiArtikel({ text: `${LINKS_AB}\n\n> **Aus der Praxis:** Wir haben den Kocher drei Sommer lang benutzt und selbst getestet.` })),
		);
		assert.equal(mit.fehler.length, 0, meldungen(mit));
		assert.ok(!mit.warnungen.some((w) => w.datei.endsWith('haupt.md') && /Praxis-Notiz fehlt/.test(w.meldung)));
		const ohne = pruefeBlog(blog(dreiArtikel({})));
		assert.equal(ohne.fehler.length, 0, meldungen(ohne));
		assert.ok(ohne.warnungen.some((w) => /Praxis-Notiz fehlt/.test(w.meldung)));
	});

	test('Produkt-Link früh: fehlt oder zu spät nur Warnung, direkt nach der Einleitung ohne Warnung', () => {
		const frueh = /Produkt-Link/;
		const gut = pruefeBlog(blog(dreiArtikel({ daten: { affiliate: true }, text: `${LINKS_AB}\n\nEmpfehlung: [Gaskocher](produkt:gaskocher).` })));
		assert.equal(gut.fehler.length, 0, meldungen(gut));
		assert.ok(!gut.warnungen.some((w) => w.datei.endsWith('haupt.md') && frueh.test(w.meldung)));
		const spaet = pruefeBlog(
			blog(dreiArtikel({ daten: { affiliate: true }, text: `${LINKS_AB}\n\n${fuelltext(200)}\n\nEmpfehlung: [Gaskocher](produkt:gaskocher).` })),
		);
		assert.equal(spaet.fehler.length, 0, meldungen(spaet));
		assert.ok(spaet.warnungen.some((w) => w.datei.endsWith('haupt.md') && /Erster Produkt-Link erst nach \d+ Wörtern/.test(w.meldung)));
		const ohne = pruefeBlog(blog(dreiArtikel({})));
		assert.equal(ohne.fehler.length, 0, meldungen(ohne));
		assert.ok(ohne.warnungen.some((w) => w.datei.endsWith('haupt.md') && /Kein Produkt-Link/.test(w.meldung)));
	});

	test('Praxis-Notiz: Test-Wortfilter gilt außerhalb des Kastens weiter, Preise auch im Kasten', () => {
		erwarteFehler({ text: `${LINKS_AB}\n\n> Wir haben den Kocher getestet.` }, /täuscht einen eigenen Test vor/);
		erwarteFehler({ text: `${LINKS_AB}\n\n> **Aus der Praxis:** Gekauft für 49,99 €.` }, /Preisangabe/);
	});

	test('Praxis-Notiz: leer oder doppelt', () => {
		erwarteFehler({ text: `${LINKS_AB}\n\n> **Aus der Praxis:**` }, /Praxis-Notiz ist leer/);
		erwarteFehler({ text: `${LINKS_AB}\n\n> **Aus der Praxis:** Eins.\n\nText.\n\n> **Aus der Praxis:** Zwei.` }, /2 Praxis-Notizen/);
	});

	test('Titelbild fehlt, falsches Format, ohne Alt-Text', () => {
		erwarteFehler({ daten: { heroImage: undefined } }, /Titelbild fehlt/);
		erwarteFehler({ daten: { heroImage: 'https://m.media-amazon.com/images/x.jpg' } }, /lokale Datei unter \.\/bilder\//);
		erwarteFehler({ daten: { heroImage: './bilder/gibts-nicht.jpg' } }, /nicht gefunden/);
		erwarteFehler({ daten: { heroAlt: undefined } }, /heroAlt .* fehlt/);
	});

	test('Titelbild mit falschen Maßen', () => {
		const dateien = dreiArtikel({ daten: { heroImage: './bilder/quadrat.png' } });
		const dir = blog(dateien);
		writeFileSync(path.join(dir, 'src/content/blog/bilder/quadrat.png'), pngBild(800, 800));
		const text = meldungen(pruefeBlog(dir));
		assert.match(text, /800×800 px, mindestens 1200×630/);
		assert.match(text, /Seitenverhältnis 1\.00:1/);
	});

	test('Bilder im Text: extern oder ohne Alt-Text', () => {
		erwarteFehler({ text: `${LINKS_AB}\n\n![Kocher](https://m.media-amazon.com/images/I/kocher.jpg)` }, /Externes Bild/);
		erwarteFehler({ text: `${LINKS_AB}\n\n![](./bilder/titel.png)` }, /ohne Alt-Text/);
		const ok = pruefeBlog(blog(dreiArtikel({ text: `${LINKS_AB}\n\n![Vergleich der Kocher](./bilder/titel.png)` })));
		assert.equal(ok.fehler.length, 0, meldungen(ok));
	});

	test('Grafik im Text fehlt (Titelbild zählt nicht)', () => {
		erwarteFehler({ grafik: '' }, /Keine Grafik im Text/);
		erwarteFehler({ grafik: '![Kocher auf dem Tisch](./bilder/titel.png)' }, /Keine Grafik im Text/);
	});

	test('FAQ-Abschnitt fehlt', () => {
		const ergebnis = pruefeBlog(blog({ 'erster.md': artikel({ faq: '' }) }));
		assert.match(meldungen(ergebnis), /FAQ-Abschnitt fehlt/);
	});

	test('FAQ mit zu wenigen Fragen, ohne Fragezeichen, ohne Antwort', () => {
		const faq = '## FAQ\n\n### Frage ohne Zeichen\n\nAntwort.\n\n### Ohne Antwort?\n';
		const text = meldungen(pruefeBlog(blog({ 'erster.md': artikel({ faq }) })));
		assert.match(text, /FAQ hat 2 Fragen/);
		assert.match(text, /„Frage ohne Zeichen“ endet nicht mit „\?“/);
		assert.match(text, /„Ohne Antwort\?“ hat keine Antwort/);
	});

	test('FAQ mit sechs Fragen ist zu viel', () => {
		const faq = `## Häufig gestellte Fragen\n\n${[1, 2, 3, 4, 5, 6].map((i) => `### Frage ${i}?\n\nAntwort ${i}.\n`).join('\n')}`;
		assert.match(meldungen(pruefeBlog(blog({ 'erster.md': artikel({ faq }) }))), /FAQ hat 6 Fragen/);
	});

	test('zu wenige interne Links', () => erwarteFehler({ text: '[Nur A](/blog/a/).' }, /Nur 1 interne\(r\) Link/));

	test('interner Link ins Leere', () => erwarteFehler({ text: `${LINKS_AB} [Weg](/blog/gibt-es-nicht/)` }, /führt ins Leere/));

	describe('Bestandsartikel (pfad)', () => {
		/** Kurzer übernommener Artikel ohne FAQ, Titelbild und Grafik, mit Test-Formulierung. */
		const alt = (daten = {}, text = 'Wir haben drei Matratzen getestet.') =>
			artikel({ daten: { pfad: '/babymatratze/', heroImage: undefined, heroAlt: undefined, ...daten }, text, faq: '', grafik: '' }).replace(
				fuelltext(),
				'Kurzer alter Text.',
			);

		test('Regeln für neue Artikel sind nur Warnungen', () => {
			const ergebnis = pruefeBlog(blog({ 'babymatratze.md': alt({ description: 'x'.repeat(170) }), ...dreiArtikel() }));
			assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
			const w = ergebnis.warnungen.map((x) => x.meldung).join('\n');
			for (const muster of [/Titelbild fehlt/, /FAQ-Abschnitt fehlt/, /Wörter/, /Keine Grafik/, /täuscht einen eigenen Test vor/, /description hat 170/]) {
				assert.match(w, muster);
			}
			assert.match(w, /^Bestandsartikel: /m);
		});

		test('Amazon-Links und Platzhalter bleiben Fehler, Preise sind Warnungen', () => {
			const text = 'Hier [kaufen](https://www.amazon.de/dp/B0ABCDEF12?tag=x-21) für 19,99 €. TODO. Das Haupt-Keyword ist klar.';
			const ergebnis = pruefeBlog(blog({ 'babymatratze.md': alt({}, text), ...dreiArtikel() }));
			const f = meldungen(ergebnis);
			assert.match(f, /Handgeschriebener Amazon-Link/);
			assert.match(f, /Platzhalter/);
			assert.match(f, /Interne Notiz oder Schreibanweisung/);
			assert.doesNotMatch(f, /Preisangabe/);
			assert.ok(ergebnis.warnungen.some((w) => /Bestandsartikel: Preisangabe/.test(w.meldung)));
		});

		test('Links auf alte URLs zählen als interne Links, tote alte URLs sind Fehler', () => {
			const neu = artikel({ text: '[Matratze](/babymatratze/) und [Matratze absolut](https://camping-test.at/babymatratze) und [A](/blog/a/).' });
			const ok = pruefeBlog(blog({ 'babymatratze.md': alt(), 'neu.md': neu, 'a.md': artikel({ text: '[Neu](/blog/neu/) und [M](/babymatratze/).' }) }));
			assert.equal(ok.fehler.length, 0, meldungen(ok));

			const tot = alt({}, '[Weg](/babymatratze/) [Kaputt](/blog/gibt-es-nicht/)');
			assert.match(meldungen(pruefeBlog(blog({ 'babymatratze.md': tot, ...dreiArtikel() }))), /führt ins Leere/);
		});

		test('pfad: Format, eindeutig, nicht reserviert', () => {
			const f = meldungen(
				pruefeBlog(
					blog({
						'x.md': alt({ pfad: '/Gross/' }),
						'y.md': alt({ pfad: '/impressum/' }),
						'z1.md': alt({ pfad: '/doppelt/' }),
						'z2.md': alt({ pfad: '/doppelt/' }),
						...dreiArtikel(),
					}),
				),
			);
			assert.match(f, /pfad „\/Gross\/“: alte URL/);
			assert.match(f, /pfad „\/impressum\/“ ist von der Seite selbst belegt/);
			assert.match(f, /pfad „\/doppelt\/“ ist nicht eindeutig/);
		});

		test('Unterstriche im alten Slug sind erlaubt', () => {
			const ergebnis = pruefeBlog(blog({ 'zahnbuerste-kinder.md': alt({ pfad: '/zahnbuerste_kinder/' }), ...dreiArtikel() }));
			assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
		});
	});

	test('erster Artikel eines Blogs: fehlende interne Links nur Warnung', () => {
		const ergebnis = pruefeBlog(blog({ 'erster.md': artikel() }));
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
		assert.ok(ergebnis.warnungen.some((w) => /zu wenige Artikel/.test(w.meldung)));
	});

	test('vorgetäuschte Tests', () => {
		erwarteFehler({ text: `${LINKS_AB} Wir haben den Kocher getestet.` }, /täuscht einen eigenen Test vor/);
		erwarteFehler({ text: `${LINKS_AB} In unserem Test überzeugte er.` }, /täuscht einen eigenen Test vor/);
		erwarteFehler({ text: `${LINKS_AB} Unser Praxistest zeigt es.` }, /täuscht einen eigenen Test vor/);
	});

	test('„laut Test von …“ ist erlaubt', () => {
		const ergebnis = pruefeBlog(blog(dreiArtikel({ text: `${LINKS_AB} Laut Test von [Quelle](https://example.org) ist er gut.` })));
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
	});

	test('Affiliate-Link in Überschrift und doppelt im Abschnitt', () => {
		erwarteFehler({ daten: { affiliate: true }, text: `${LINKS_AB}\n\n## Tipp: [Gaskocher](produkt:gaskocher)` }, /in einer Überschrift/);
		erwarteFehler(
			{ daten: { affiliate: true }, text: `${LINKS_AB}\n\n## Empfehlung\n\n[Gaskocher](produkt:gaskocher) oder [nochmal](produkt:gaskocher).` },
			/mehrfach verlinkt/,
		);
	});

	test('gleiches Produkt in zwei Abschnitten ist erlaubt', () => {
		const ergebnis = pruefeBlog(
			blog(dreiArtikel({ daten: { affiliate: true }, text: `${LINKS_AB}\n\n## Eins\n\n[Gaskocher](produkt:gaskocher)\n\n## Zwei\n\n[Gaskocher](produkt:gaskocher)` })),
		);
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
	});

	test('Entwürfe werden übersprungen', () => {
		const ergebnis = pruefeBlog(blog({ 'entwurf.md': '---\ntitle: x\ndraft: true\n---\nTODO' }));
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
		assert.equal(ergebnis.entwuerfe, 1);
	});

	test('Autor: Pflicht mit Artikeln, ohne Artikel nur Warnung', () => {
		const { autor, ...ohneAutor } = SITE;
		erwarteFehler({}, /Autor fehlt/, { site: ohneAutor });
		const leer = pruefeBlog(blog({}, { site: ohneAutor }));
		assert.equal(leer.fehler.length, 0, meldungen(leer));
		assert.ok(leer.warnungen.some((w) => /Autor fehlt/.test(w.meldung)));
	});

	test('Autorenfoto fehlt oder ist zu klein', () => {
		erwarteFehler({}, /Autorenfoto nicht gefunden/, { site: { ...SITE, autor: { ...SITE.autor, foto: 'gibts-nicht.jpg' } } });
		const dir = blog(dreiArtikel({}));
		writeFileSync(path.join(dir, 'src/inhalte/autor.png'), pngBild(100, 100));
		const ergebnis = pruefeBlog(dir);
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
		assert.ok(ergebnis.warnungen.some((w) => /Autorenfoto ist nur 100×100/.test(w.meldung)));
	});

	test('Logo: Pflicht mit Artikeln, ohne Artikel nur Warnung', () => {
		const { logo, ...ohneLogo } = SITE;
		erwarteFehler({}, /Logo fehlt/, { site: ohneLogo });
		const leer = pruefeBlog(blog({}, { site: ohneLogo }));
		assert.equal(leer.fehler.length, 0, meldungen(leer));
		assert.ok(leer.warnungen.some((w) => /Logo fehlt/.test(w.meldung)));
		erwarteFehler({}, /Logo-Zeichen nicht gefunden/, { site: { ...SITE, logo: { ...SITE.logo, zeichen: 'gibts-nicht.svg' } } });
	});

	test('Logo-SVG: eigenständig, ohne Schrift, Bildmarke quadratisch', () => {
		assert.deepEqual(pruefeLogoSvg(LOGO), []);
		assert.deepEqual(pruefeLogoSvg(ZEICHEN, true), []);
		assert.deepEqual(pruefeLogoSvg('<svg viewBox="0 0 64 64"><defs><clipPath id="k"/></defs><g clip-path="url(#k)"/></svg>', true), []);
		assert.match(pruefeLogoSvg(LOGO, true).join(), /nicht quadratisch/);
		assert.match(pruefeLogoSvg('<svg><path d="M0 0"/></svg>').join(), /viewBox/);
		assert.match(pruefeLogoSvg('<svg viewBox="0 0 9 9"><text>Blog</text></svg>').join(), /<text>/);
		assert.match(pruefeLogoSvg('<svg viewBox="0 0 9 9"><image href="https://x.org/a.png"/></svg>').join(), /<image>[\s\S]*externe/);
		assert.match(pruefeLogoSvg('<svg viewBox="0 0 9 9"><style>@import url(https://fonts.x/a.css)</style></svg>').join(), /externe/);
		assert.match(pruefeLogoSvg('<svg viewBox="0 0 9 9" onload="alert(1)"></svg>').join(), /Skripte/);
		assert.match(pruefeLogoSvg('kein svg').join(), /Keine SVG/);

		const dir = blog(dreiArtikel({}));
		writeFileSync(path.join(dir, 'src/inhalte/logo.svg'), '<svg viewBox="0 0 9 9"><text>Blog</text></svg>');
		assert.match(meldungen(pruefeBlog(dir)), /logo\.svg: Logo: Enthält <text>/);
	});

	test('Pflichtseite fehlt', () => {
		const dir = blog({});
		rmSync(path.join(dir, 'src/pages/transparenz.astro'));
		assert.match(meldungen(pruefeBlog(dir)), /Pflichtseite „transparenz“ fehlt/);
	});
});

describe('pruefeBlog --dist', () => {
	const seite = (rumpf) =>
		`<!doctype html><html><head></head><body><header><a href="/" data-logo>${ZEICHEN}</a></header>${rumpf}<footer>${AMAZON_PFLICHTSATZ}</footer></body></html>`;
	const ROBOTS = 'User-agent: *\nAllow: /\n\nSitemap: https://camping-test.at/sitemap-index.xml\n';
	function distBlog(dateien) {
		const dir = blog({ 'haupt.md': artikel({ daten: { affiliate: true }, text: '[Gaskocher](produkt:gaskocher)' }) });
		dateien = { 'logo.png': pngBild(512, 512), 'robots.txt': ROBOTS, ...dateien };
		for (const [rel, inhalt] of Object.entries(dateien)) {
			mkdirSync(path.dirname(path.join(dir, 'dist', rel)), { recursive: true });
			writeFileSync(path.join(dir, 'dist', rel), inhalt);
		}
		return dir;
	}
	const url = 'https://camping-test.at/blog/haupt/';
	const schema = (faqAnzahl = 3, site = SITE) =>
		artikelSchema({
			site,
			url,
			titel: 'Campingkocher Test',
			beschreibung: 'x',
			veroeffentlicht: new Date('2026-11-01'),
			aktualisiert: new Date('2026-11-20'),
			kategorie: 'Kochen',
			kategorieUrl: 'https://camping-test.at/kategorie/kochen/',
			tags: ['Kocher'],
			bild: 'https://camping-test.at/_astro/titel.jpg',
			faq: Array.from({ length: faqAnzahl }, (_, i) => ({ frage: `Frage ${i}?`, antwort: `Antwort ${i}` })),
		});
	const jsonLd = (daten) => `<script type="application/ld+json">${JSON.stringify(daten)}</script>`;
	const gut = `<meta property="og:image" content="https://camping-test.at/_astro/titel.jpg">${jsonLd(schema())}<aside data-affiliate-hinweis></aside><aside data-autor></aside><a href="${amazonLink('B0ABCDEF12', 'campingtest-21')}" rel="sponsored nofollow noopener">Gaskocher*</a>`;

	test('saubere Ausgabe', () => {
		const ergebnis = pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(gut), 'index.html': seite('') }), { dist: true });
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
	});

	test('strukturierte Daten fehlen oder passen nicht zur FAQ', () => {
		const ohne = meldungen(pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(gut.replace(/<script[\s\S]*?<\/script>/, '')), 'index.html': seite('') }), { dist: true }));
		assert.match(ohne, /BlogPosting fehlt/);
		assert.match(ohne, /BreadcrumbList fehlt/);
		assert.match(ohne, /FAQPage fehlt/);

		const falsch = meldungen(
			pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(gut.replace(JSON.stringify(schema()), JSON.stringify(schema(2)))), 'index.html': seite('') }), { dist: true }),
		);
		assert.match(falsch, /FAQPage hat 2 Fragen, der Artikel 3/);

		const kaputt = meldungen(
			pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(`<script type="application/ld+json">{kaputt</script>${gut}`), 'index.html': seite('') }), { dist: true }),
		);
		assert.match(kaputt, /kein gültiges JSON/);
	});

	test('Autor: Person in den strukturierten Daten, Autorenkasten, Profilseite', () => {
		const ohneKasten = meldungen(pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(gut.replace('<aside data-autor></aside>', '')), 'index.html': seite('') }), { dist: true }));
		assert.match(ohneKasten, /Autorenkasten fehlt/);

		const { autor, ...ohneAutor } = SITE;
		const orgAutor = gut.replace(JSON.stringify(schema()), JSON.stringify(schema(3, ohneAutor)));
		assert.match(meldungen(pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(orgAutor), 'index.html': seite('') }), { dist: true })), /author ist nicht die Person „Erika Beispiel“/);

		const ohneProfil = meldungen(pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(gut), 'index.html': seite(''), 'ueber-uns/index.html': seite('') }), { dist: true }));
		assert.match(ohneProfil, /ProfilePage des Autors fehlt/);
		const mitProfil = pruefeBlog(
			distBlog({ 'blog/haupt/index.html': seite(gut), 'index.html': seite(''), 'ueber-uns/index.html': seite(jsonLd(profilSchema(SITE))) }),
			{ dist: true },
		);
		assert.equal(mitProfil.fehler.length, 0, meldungen(mitProfil));
	});

	test('robots.txt fehlt, ohne Sitemap oder sperrt alles', () => {
		const pruefe = (robots) => {
			const dir = distBlog({ 'blog/haupt/index.html': seite(gut), 'index.html': seite('') });
			if (robots === undefined) rmSync(path.join(dir, 'dist', 'robots.txt'));
			else writeFileSync(path.join(dir, 'dist', 'robots.txt'), robots);
			return meldungen(pruefeBlog(dir, { dist: true }));
		};
		assert.match(pruefe(undefined), /robots\.txt fehlt/);
		assert.match(pruefe('User-agent: *\nAllow: /\n'), /verweist nicht auf die Sitemap/);
		assert.match(pruefe('User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap-index.xml\n'), /verweist nicht auf die Sitemap/);
		assert.match(pruefe(`User-agent: *\nDisallow: /\n\nSitemap: https://camping-test.at/sitemap-index.xml\n`), /sperrt die ganze Seite/);
		assert.equal(pruefe(ROBOTS), '');
	});

	test('Logo fehlt in der Kopfzeile oder als PNG', () => {
		const ohneKopf = '<!doctype html><html><body><footer>' + AMAZON_PFLICHTSATZ + '</footer></body></html>';
		const text = meldungen(pruefeBlog(distBlog({ 'blog/haupt/index.html': seite(gut), 'index.html': ohneKopf }), { dist: true }));
		assert.match(text, /index\.html: Logo fehlt in der Kopfzeile/);
		const dir = distBlog({ 'blog/haupt/index.html': seite(gut), 'index.html': seite('') });
		rmSync(path.join(dir, 'dist', 'logo.png'));
		assert.match(meldungen(pruefeBlog(dir, { dist: true })), /Gerastertes Logo fehlt/);
	});

	test('externe Skripte, Schriften und Bilder', () => {
		const ergebnis = pruefeBlog(
			distBlog({
				'blog/haupt/index.html': seite(gut),
				'index.html': seite(
					'<script src="https://www.googletagmanager.com/gtag.js"></script><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"><img src="//cdn.example.org/a.png">',
				),
				'_astro/a.css': '@font-face{src:url(https://fonts.gstatic.com/x.woff2)}',
			}),
			{ dist: true },
		);
		const text = meldungen(ergebnis);
		assert.match(text, /googletagmanager/);
		assert.match(text, /fonts\.googleapis/);
		assert.match(text, /cdn\.example\.org/);
		assert.match(text, /fonts\.gstatic/);
	});

	test('eigene Domain und Canonical sind erlaubt', () => {
		const ergebnis = pruefeBlog(
			distBlog({
				'blog/haupt/index.html': seite(gut),
				'index.html': seite('<link rel="canonical" href="https://camping-test.at/"><img src="https://camping-test.at/bild.png">'),
			}),
			{ dist: true },
		);
		assert.equal(ergebnis.fehler.length, 0, meldungen(ergebnis));
	});

	test('fehlender Werbehinweis, falscher Tag, fehlender Pflichtsatz', () => {
		const ergebnis = pruefeBlog(
			distBlog({
				'blog/haupt/index.html': seite('<a href="https://www.amazon.de/dp/B0ABCDEF12?tag=fremd-21" rel="nofollow">x</a>'),
				'index.html': '<html><body>ohne Footer</body></html>',
			}),
			{ dist: true },
		);
		const text = meldungen(ergebnis);
		assert.match(text, /Werbehinweis \(HinweisBox\) fehlt/);
		assert.match(text, /ohne richtige Tracking-ID/);
		assert.match(text, /ohne rel="sponsored nofollow"/);
		assert.match(text, /index\.html: Amazon-Pflichtsatz fehlt/);
	});
});

describe('config', () => {
	test('gültige Konfiguration', () => assert.deepEqual(pruefeSiteConfig(SITE), []));
	test('Autor: Name, Beschreibung und Foto-Dateiname', () => {
		assert.match(pruefeSiteConfig({ ...SITE, autor: { name: 'X', foto: '../geheim/autor.jpg', beschreibung: 'Y' } }).join('\n'), /autor\.foto/);
		assert.match(pruefeSiteConfig({ ...SITE, autor: { name: '', foto: 'autor.jpg', beschreibung: '' } }).join('\n'), /autor\.name[\s\S]*autor\.beschreibung/);
		assert.deepEqual(pruefeSiteConfig({ ...SITE, autor: undefined }), []);
	});
	test('Logo: SVG-Dateinamen in src/inhalte/', () => {
		assert.match(pruefeSiteConfig({ ...SITE, logo: { datei: 'logo.png', zeichen: '../x.svg' } }).join('\n'), /logo\.datei[\s\S]*logo\.zeichen/);
		assert.match(pruefeSiteConfig({ ...SITE, logo: 'logo.svg' }).join('\n'), /Feld "logo" muss ein Objekt/);
	});
	test('Schema: Organisation mit Logo nur, wenn der Blog eines hat', () => {
		const daten = { url: 'https://camping-test.at/blog/a/', titel: 'T', beschreibung: 'B', veroeffentlicht: new Date(), aktualisiert: new Date(), kategorie: 'K', kategorieUrl: 'https://camping-test.at/kategorie/k/', tags: [] };
		const org = (site) => artikelSchema({ ...daten, site })['@graph'].find((k) => k['@type'] === 'Organization');
		assert.deepEqual(org(SITE).logo, { '@type': 'ImageObject', url: 'https://camping-test.at/logo.png', width: 512, height: 512 });
		const { logo, ...ohneLogo } = SITE;
		assert.equal(org(ohneLogo).logo, undefined);
	});
	test('Schema: Autor als Person, ohne Autor die Organisation', () => {
		const daten = { url: 'https://camping-test.at/blog/a/', titel: 'T', beschreibung: 'B', veroeffentlicht: new Date(), aktualisiert: new Date(), kategorie: 'K', kategorieUrl: 'https://camping-test.at/kategorie/k/', tags: [] };
		const mit = artikelSchema({ ...daten, site: SITE, autorBild: 'https://camping-test.at/_astro/autor.jpg' })['@graph'];
		const person = mit.find((k) => k['@type'] === 'Person');
		assert.deepEqual(person, {
			'@type': 'Person',
			'@id': 'https://camping-test.at/ueber-uns/#autor',
			name: 'Erika Beispiel',
			description: 'Campt seit 20 Jahren mit Familie.',
			url: 'https://camping-test.at/ueber-uns/',
			image: 'https://camping-test.at/_astro/autor.jpg',
		});
		assert.deepEqual(mit.find((k) => k['@type'] === 'BlogPosting').author, { '@id': person['@id'] });
		const { autor, ...ohneAutor } = SITE;
		const ohne = artikelSchema({ ...daten, site: ohneAutor })['@graph'];
		assert.equal(ohne.find((k) => k['@type'] === 'Person'), undefined);
		assert.deepEqual(ohne.find((k) => k['@type'] === 'BlogPosting').author, { '@id': 'https://camping-test.at/#organisation' });
		assert.equal(profilSchema(ohneAutor), undefined);
		assert.equal(profilSchema(SITE)['@graph'].find((k) => k['@type'] === 'ProfilePage').mainEntity['@id'], person['@id']);
	});
	test('Sprache und Domain', () => {
		const fehler = pruefeSiteConfig({ ...SITE, sprache: 'de-CH', domain: 'https://www.x.at' }).join('\n');
		assert.match(fehler, /"sprache"/);
		assert.match(fehler, /"domain"/);
	});
	test('sitzland ist Pflicht', () => {
		assert.match(pruefeSiteConfig({ ...SITE, betreiber: { ...SITE.betreiber, sitzland: 'CH' } }).join(), /sitzland/);
	});
	test('zentrale betreiber.json, nicht leere Felder aus site.config.json haben Vorrang', () => {
		const wurzel = mkdtempSync(path.join(tmpdir(), 'betreiber-'));
		temp.push(wurzel);
		writeFileSync(path.join(wurzel, 'betreiber.json'), JSON.stringify({ name: 'Zentral', ort: 'Kobenz', email: 'a@b.at' }));
		const blogDir = path.join(wurzel, 'sites', 'x.at');
		mkdirSync(blogDir, { recursive: true });
		const { betreiber } = mitBetreiber({ betreiber: { name: '', email: 'blog@x.at' } }, blogDir);
		assert.deepEqual(betreiber, { name: 'Zentral', ort: 'Kobenz', email: 'blog@x.at' });
	});
	test('Platzhalter-ASIN', () => {
		assert.match(pruefeProdukte({ x: { name: 'X', asin: 'B0XXXXXXXX' } }).join(), /Platzhalter/);
	});
	test('slugify', () => {
		assert.equal(slugify('Schlafen & Zelte'), 'schlafen-zelte');
		assert.equal(slugify('Kühlboxen für Größere'), 'kuehlboxen-fuer-groessere');
	});
	test('kontrast', () => {
		assert.equal(Math.round(kontrast('#000000', '#ffffff')), 21);
	});
});
