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
