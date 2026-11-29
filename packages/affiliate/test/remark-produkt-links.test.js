import assert from 'node:assert/strict';
import { test } from 'node:test';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import remarkProduktLinks from '../src/remark-produkt-links.js';

const produkte = {
	'gaskocher-2-flammig': { name: 'Gaskocher', asin: 'B0ABCDEF12', geprueft: '2026-11-29' },
};

/** @param {string} markdown */
async function rendere(markdown, tag = 'campingblog-21') {
	const datei = await unified()
		.use(remarkParse)
		.use(remarkProduktLinks, { produkte, tag })
		.use(remarkRehype)
		.use(rehypeStringify)
		.process(markdown);
	return String(datei);
}

test('wandelt produkt:-Links in Amazon-Partnerlinks um', async () => {
	const html = await rendere('Empfehlung: [Gaskocher](produkt:gaskocher-2-flammig).');
	assert.match(html, /href="https:\/\/www\.amazon\.de\/dp\/B0ABCDEF12\?tag=campingblog-21"/);
	assert.match(html, /rel="sponsored nofollow noopener"/);
	assert.match(html, /target="_blank"/);
	assert.match(html, /data-affiliate="amazon"/);
	assert.match(html, />Gaskocher\*<\/a>/);
});

test('lässt normale Links unverändert', async () => {
	const html = await rendere('[Ratgeber](/blog/gaskartusche/) und [Quelle](https://example.org/).');
	assert.match(html, /<a href="\/blog\/gaskartusche\/">Ratgeber<\/a>/);
	assert.doesNotMatch(html, /sponsored|\*/);
});

test('Sternchen auch bei formatiertem Linktext', async () => {
	const html = await rendere('[**Gaskocher**](produkt:gaskocher-2-flammig)');
	assert.match(html, /<strong>Gaskocher<\/strong>\*<\/a>/);
});

test('unbekannter Schlüssel bricht den Build ab', async () => {
	await assert.rejects(() => rendere('[X](produkt:gibt-es-nicht)'), /Unbekannter Produkt-Schlüssel "gibt-es-nicht"/);
});

test('Referenz-Links mit produkt: brechen ab', async () => {
	await assert.rejects(() => rendere('[X][a]\n\n[a]: produkt:gaskocher-2-flammig'), /Referenz-Links/);
});

test('ohne Optionen gibt es einen klaren Fehler', () => {
	assert.throws(() => remarkProduktLinks(/** @type {any} */ (undefined)), /produkte, tag/);
});
