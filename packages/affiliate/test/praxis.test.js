import assert from 'node:assert/strict';
import { test } from 'node:test';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import remarkPraxisNotiz from '../src/praxis.js';

/** @param {string} markdown */
async function rendere(markdown) {
	return String(await unified().use(remarkParse).use(remarkPraxisNotiz).use(remarkRehype).use(rehypeStringify).process(markdown));
}

test('Praxis-Notiz wird zum gekennzeichneten Kasten', async () => {
	const html = await rendere('> **Aus der Praxis:** Wir nutzen den Kocher seit drei Sommern.');
	assert.match(html, /^<aside class="praxis-notiz" data-praxis-notiz="" aria-label="Aus der Praxis">/);
	assert.match(html, /<strong>Aus der Praxis:<\/strong> Wir nutzen den Kocher seit drei Sommern\./);
});

test('normale Zitate bleiben Zitate', async () => {
	const html = await rendere('> Ein Zitat aus einer Quelle.\n\n> Aus der Praxis: ohne Fettdruck');
	assert.doesNotMatch(html, /praxis-notiz/);
	assert.match(html, /<blockquote>/);
});
