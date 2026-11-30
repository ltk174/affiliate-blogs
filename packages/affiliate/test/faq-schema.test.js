import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import remarkFaq, { findeFaq } from '../src/faq.js';
import { alsJsonLd, artikelSchema, webseiteSchema } from '../src/schema.js';

const SITE = { name: 'Camping Test', domain: 'camping-test.at', sprache: 'de-AT', beschreibung: 'Ratgeber' };

const MARKDOWN = `Einleitung.

## Kriterien

### Keine FAQ-Frage?

Text.

## Häufige Fragen

Vorspann ohne Frage.

### Wie viele Flammen braucht eine Familie?

Laut [Hersteller](https://example.org) reichen **zwei** Flammen.

Zweiter Absatz.

### Welche Kartusche passt?

- Schraubkartusche
- Stechkartusche

| Tabelle | zählt nicht |
| --- | --- |

## Quellen

### Nicht mehr FAQ?
`;

test('findeFaq liest nur den Abschnitt „Häufige Fragen“', () => {
	const faq = findeFaq(fromMarkdown(MARKDOWN, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }));
	assert.deepEqual(
		faq?.eintraege.map(({ frage, antwort }) => ({ frage, antwort })),
		[
			{ frage: 'Wie viele Flammen braucht eine Familie?', antwort: 'Laut Hersteller reichen zwei Flammen.\n\nZweiter Absatz.' },
			{ frage: 'Welche Kartusche passt?', antwort: 'Schraubkartusche; Stechkartusche' },
		],
	);
});

test('findeFaq ohne FAQ-Abschnitt', () => {
	assert.equal(findeFaq(fromMarkdown('## Kriterien\n\nText')), undefined);
});

test('remarkFaq legt die FAQ in die Plugin-Frontmatter', async () => {
	const prozessor = unified().use(remarkParse).use(remarkFaq);
	const datei = { value: MARKDOWN, data: { astro: { frontmatter: { title: 'x' } } } };
	const baum = prozessor.parse(datei.value);
	const { VFile } = await import('vfile');
	const vfile = new VFile(datei);
	await prozessor.run(baum, vfile);
	assert.equal(vfile.data.astro.frontmatter.title, 'x');
	assert.equal(vfile.data.astro.frontmatter.faq.length, 2);
});

test('artikelSchema: BlogPosting, BreadcrumbList, FAQPage', () => {
	const schema = artikelSchema({
		site: SITE,
		url: 'https://camping-test.at/blog/kocher/',
		titel: 'Kocher',
		beschreibung: 'Beschreibung',
		veroeffentlicht: new Date('2026-11-01'),
		aktualisiert: new Date('2026-11-20'),
		kategorie: 'Kochen',
		kategorieUrl: 'https://camping-test.at/kategorie/kochen/',
		tags: ['Kocher', 'Gas'],
		faq: [{ frage: 'Wie?', antwort: 'So.' }],
	});
	const typen = schema['@graph'].map((k) => k['@type']);
	assert.deepEqual(typen, ['Organization', 'BlogPosting', 'BreadcrumbList', 'FAQPage']);
	const artikel = schema['@graph'][1];
	assert.equal(artikel.dateModified, '2026-11-20T00:00:00.000Z');
	assert.deepEqual(artikel.author, { '@id': 'https://camping-test.at/#organisation' });
	assert.equal(schema['@graph'][2].itemListElement[1].item, 'https://camping-test.at/kategorie/kochen/');
	assert.deepEqual(schema['@graph'][3].mainEntity[0], {
		'@type': 'Question',
		name: 'Wie?',
		acceptedAnswer: { '@type': 'Answer', text: 'So.' },
	});
});

test('artikelSchema ohne FAQ hat keine FAQPage', () => {
	const schema = artikelSchema({
		site: SITE,
		url: 'https://camping-test.at/blog/x/',
		titel: 'X',
		beschreibung: '',
		veroeffentlicht: new Date(),
		aktualisiert: new Date(),
		kategorie: 'K',
		kategorieUrl: 'https://camping-test.at/kategorie/k/',
		tags: [],
	});
	assert.ok(!schema['@graph'].some((k) => k['@type'] === 'FAQPage'));
});

test('webseiteSchema und sicheres JSON-LD', () => {
	assert.equal(webseiteSchema(SITE)['@graph'][1]['@type'], 'WebSite');
	assert.equal(alsJsonLd({ t: '</script><b>' }), '{"t":"\\u003c/script>\\u003cb>"}');
});

test('bildGroesse: PNG, JPEG, WebP und Titelbild-Maße', async () => {
	const { bildGroesse, pruefeTitelbildMasse } = await import('../src/bild.js');
	const { pngBild } = await import('./hilfen.js');
	assert.deepEqual(bildGroesse(pngBild(1200, 630)), { typ: 'png', breite: 1200, hoehe: 630 });
	// Minimales JPEG: SOI, APP0 (Länge 16), SOF0 mit Höhe 630 und Breite 1200
	const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, ...Buffer.alloc(14), 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x76, 0x04, 0xb0, 0x03]);
	assert.deepEqual(bildGroesse(jpeg), { typ: 'jpeg', breite: 1200, hoehe: 630 });
	const webp = Buffer.alloc(30);
	webp.write('RIFF', 0, 'ascii');
	webp.write('WEBP', 8, 'ascii');
	webp.write('VP8X', 12, 'ascii');
	webp.writeUIntLE(2399, 24, 3);
	webp.writeUIntLE(1259, 27, 3);
	assert.deepEqual(bildGroesse(webp), { typ: 'webp', breite: 2400, hoehe: 1260 });
	assert.equal(bildGroesse(Buffer.from('kein bild')), undefined);
	assert.deepEqual(pruefeTitelbildMasse({ breite: 2400, hoehe: 1260 }), []);
	assert.equal(pruefeTitelbildMasse({ breite: 1200, hoehe: 900 }).length, 1);
});
