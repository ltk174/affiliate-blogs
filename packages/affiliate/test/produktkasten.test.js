import assert from 'node:assert/strict';
import { test } from 'node:test';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import remarkProduktkasten from '../src/produktkasten.js';
import remarkProduktLinks from '../src/remark-produkt-links.js';

const produkte = {
	gaskocher: { name: 'Gaskocher', asin: 'B0ABCDEF12', geprueft: '2026-11-29' },
	kartusche: { name: 'Kartusche', asin: 'B0ABCDEF34', geprueft: '2026-11-29' },
};

/** @param {string} markdown */
async function rendere(markdown) {
	const datei = await unified()
		.use(remarkParse)
		.use(remarkProduktkasten)
		.use(remarkProduktLinks, { produkte, tag: 'campingblog-21' })
		.use(remarkRehype)
		.use(rehypeStringify)
		.process(markdown);
	return String(datei);
}

const anzahl = (html, muster) => (html.match(muster) ?? []).length;

test('macht aus der ersten Produktliste einen Kasten mit Buttons', async () => {
	const html = await rendere(
		[
			'Einleitung.',
			'',
			'- **Für Familien:** [Gaskocher](produkt:gaskocher). Laut Hersteller zwei Flammen.',
			'- **Nachschub:** [Kartusche](produkt:kartusche), mehr dazu unten.',
		].join('\n'),
	);
	assert.match(html, /<aside class="produktkasten" data-produktkasten="" aria-label="Unsere Empfehlungen">/);
	assert.match(html, /<p class="produktkasten-titel">Unsere Empfehlungen<\/p>/);
	// Name bleibt fett im Text, der Link steckt im Button (ein Link je Produkt).
	assert.match(html, /<strong>Gaskocher<\/strong>\. Laut Hersteller/);
	assert.equal(anzahl(html, /dp\/B0ABCDEF12/g), 1);
	assert.equal(anzahl(html, /dp\/B0ABCDEF34/g), 1);
	assert.equal(anzahl(html, /class="produkt-button"/g), 2);
	assert.match(html, /aria-label="Gaskocher bei Amazon ansehen"[^>]*>Bei Amazon ansehen\*<\/a>/);
	assert.match(html, /rel="sponsored nofollow noopener"/);
	assert.match(html, /<div class="produkt-aktion">/);
});

test('übernimmt einen fetten Absatz direkt davor als Titel', async () => {
	const html = await rendere(
		['**Unsere Empfehlungen auf einen Blick:**', '', '- [Gaskocher](produkt:gaskocher), mehr dazu unter „Test“'].join('\n'),
	);
	assert.match(html, /aria-label="Unsere Empfehlungen auf einen Blick"/);
	assert.match(html, /<p class="produktkasten-titel">Unsere Empfehlungen auf einen Blick<\/p>/);
	assert.equal(anzahl(html, /Unsere Empfehlungen auf einen Blick/g), 2); // aria-label + Titel, Absatz entfernt
	assert.match(html, /<strong>Gaskocher<\/strong>, mehr dazu/);
});

test('fetter Link bleibt einfach fett, kein doppeltes strong', async () => {
	const html = await rendere('- **[Gaskocher](produkt:gaskocher)**');
	assert.match(html, /<strong>Gaskocher<\/strong>/);
	assert.doesNotMatch(html, /<strong><strong>/);
});

test('nur die erste Produktliste, gemischte Listen und Zitate bleiben unverändert', async () => {
	const html = await rendere(
		[
			'- [Gaskocher](produkt:gaskocher)',
			'- Punkt ohne Produkt',
			'',
			'## Abschnitt',
			'',
			'- [Kartusche](produkt:kartusche)',
			'',
			'## Später',
			'',
			'- [Gaskocher](produkt:gaskocher)',
		].join('\n'),
	);
	assert.equal(anzahl(html, /data-produktkasten/g), 1);
	assert.equal(anzahl(html, /produkt-button/g), 1);
	assert.match(html, /aria-label="Kartusche bei Amazon ansehen"/);
	// gemischte Liste davor: normaler Link
	assert.match(html, /<li><a href="https:\/\/www\.amazon\.de\/dp\/B0ABCDEF12[^"]*"[^>]*>Gaskocher\*<\/a><\/li>/);
});

test('ohne Produktliste kein Kasten', async () => {
	const html = await rendere('Text mit [Gaskocher](produkt:gaskocher).\n\n> - [Kartusche](produkt:kartusche)');
	assert.doesNotMatch(html, /produktkasten/);
});
