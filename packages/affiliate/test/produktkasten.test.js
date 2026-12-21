import assert from 'node:assert/strict';
import { test } from 'node:test';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import remarkProduktkasten, { remarkProduktAbschnitte } from '../src/produktkasten.js';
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
		.use(remarkProduktAbschnitte)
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
	assert.equal(anzahl(html, /<div class="produkt-aktion">/g), 1);
	assert.match(html, /aria-label="Kartusche bei Amazon ansehen"/);
	// gemischte Liste davor: normaler Link
	assert.match(html, /<li><a href="https:\/\/www\.amazon\.de\/dp\/B0ABCDEF12[^"]*"[^>]*>Gaskocher\*<\/a><\/li>/);
});

test('ohne Produktliste kein Kasten', async () => {
	const html = await rendere('Text mit [Gaskocher](produkt:gaskocher).\n\n> - [Kartusche](produkt:kartusche)');
	assert.doesNotMatch(html, /produktkasten/);
});

test('Abschnitt mit einem Produkt: Link wird Text, Button am Ende', async () => {
	const html = await rendere(
		[
			'## Gaskocher im Detail',
			'',
			'[![Bild](./bilder/x.jpg)](produkt:gaskocher)',
			'',
			'Der [Gaskocher](produkt:gaskocher) hat laut Hersteller zwei Flammen.',
			'',
			'**[Jetzt ansehen](produkt:gaskocher)**',
			'',
			'## Nächster Abschnitt',
			'',
			'Ohne Produkt.',
		].join('\n'),
	);
	assert.equal(anzahl(html, /dp\/B0ABCDEF12/g), 1);
	assert.match(html, /Der Gaskocher hat laut Hersteller/);
	assert.match(html, /<img src="\.\/bilder\/x\.jpg" alt="Bild">/);
	assert.doesNotMatch(html, /Jetzt ansehen/);
	assert.match(html, /<div class="produkt-aktion produkt-aktion-abschnitt"><a [^>]*aria-label="Gaskocher bei Amazon ansehen"/);
	// Button steht vor der nächsten Überschrift
	assert.ok(html.indexOf('produkt-aktion-abschnitt') < html.indexOf('Nächster Abschnitt'));
});

test('Überschrift nennt ein Produkt aus dem Kasten: Button ergänzt', async () => {
	const html = await rendere(
		[
			'- **Für Familien:** [Campingaz Gaskocher 2000](produkt:gaskocher).',
			'- **Nachschub:** [Kartusche](produkt:kartusche).',
			'',
			'## Campingaz Gaskocher 2000: der Allrounder',
			'',
			'Text ohne Link.',
			'',
			'## Worauf es ankommt',
			'',
			'Text ohne Link.',
			'',
			'## Häufige Fragen',
			'',
			'### Brauche ich einen [Gaskocher](produkt:gaskocher)?',
			'',
			'Ja.',
		].join('\n'),
	);
	assert.equal(anzahl(html, /produkt-aktion-abschnitt/g), 1);
	assert.match(html, /aria-label="Campingaz Gaskocher 2000 bei Amazon ansehen"/);
	assert.ok(html.indexOf('produkt-aktion-abschnitt') < html.indexOf('Worauf es ankommt'));
});

test('Abschnitt mit mehreren Produkten bleibt unverändert', async () => {
	const html = await rendere(
		['## Vergleich', '', 'Der [Gaskocher](produkt:gaskocher) und die [Kartusche](produkt:kartusche).'].join('\n'),
	);
	assert.doesNotMatch(html, /produkt-aktion-abschnitt/);
	assert.match(html, />Gaskocher\*<\/a>/);
});

test('Abschnitt über ein anderes Produkt bekommt keinen fremden Button', async () => {
	const html = await rendere(
		[
			'- [Campingaz Gaskocher 2000](produkt:gaskocher)',
			'- [Kartusche Typ 300](produkt:kartusche)',
			'',
			'## Kartusche Typ 300',
			'',
			'Passt auch zum [Campingaz Gaskocher 2000](produkt:gaskocher).',
			'',
			'## Brenndauer',
			'',
			'Beispiel: [Campingaz Gaskocher 2000](produkt:gaskocher).',
		].join('\n'),
	);
	assert.doesNotMatch(html, /produkt-aktion-abschnitt/);
});

test('Überschrift mit anderer Größe bekommt nicht den Button des ähnlichen Produkts', async () => {
	const html = await rendere(
		[
			'- [KESSER 24 Liter Kühlbox](produkt:gaskocher)',
			'- [Kartusche Typ 300](produkt:kartusche)',
			'',
			'## KESSER Kühlbox Thermobox 32 Liter',
			'',
			'Viel Platz für die Familie.',
			'',
			'## KESSER 24 Liter Kühlbox im Detail',
			'',
			'Kompakt.',
		].join('\n'),
	);
	assert.equal((html.match(/produkt-aktion-abschnitt/g) ?? []).length, 1);
	assert.match(html, /24 Liter Kühlbox im Detail<\/h2>\s*<p>Kompakt\.<\/p>\s*<div class="produkt-aktion produkt-aktion-abschnitt">/);
});

test('codeStand ist ein stabiler Hash über den Paketcode (leert Astros Artikel-Cache bei Codeänderungen)', async () => {
	const { codeStand } = await import('../src/integration.js');
	assert.match(codeStand(), /^[0-9a-f]{16}$/);
	assert.equal(codeStand(), codeStand());
});

test('Gattungswort vor dem Doppelpunkt reicht ohne Link im Abschnitt nicht', async () => {
	const html = await rendere(
		[
			'- [Kartusche Typ 300](produkt:kartusche)',
			'- [Campingaz Gaskocher 2000](produkt:gaskocher)',
			'',
			'## Kartusche: worauf es ankommt',
			'',
			'Ventil, Gewinde und Füllmenge.',
		].join('\n'),
	);
	assert.doesNotMatch(html, /produkt-aktion-abschnitt/);
});
