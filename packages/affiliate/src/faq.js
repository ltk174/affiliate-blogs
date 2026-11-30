// @ts-check
// FAQ-Abschnitt eines Artikels erkennen und für strukturierte Daten (FAQPage) bereitstellen.
//
// Format im Artikel:
//   ## Häufige Fragen          (auch „Häufig gestellte Fragen“ oder „FAQ“)
//   ### Wie lange hält eine Gaskartusche?
//   Antwort in einem oder mehreren Absätzen bzw. einer Liste.

import { toString } from 'mdast-util-to-string';

export const FAQ_UEBERSCHRIFT = /^(?:häufige fragen|häufig gestellte fragen|faq)\b/i;
export const FAQ_MIN = 3;
export const FAQ_MAX = 5;

/**
 * @typedef {{ frage: string, antwort: string, zeile?: number }} FaqEintrag
 */

/**
 * Text eines Antwort-Blocks (Absatz, Liste, Zitat). Tabellen, Code und HTML zählen nicht.
 * @param {import('mdast').RootContent} knoten
 * @returns {string}
 */
function blockText(knoten) {
	if (knoten.type === 'list') {
		return knoten.children.map((punkt) => toString(punkt).trim()).filter(Boolean).join('; ');
	}
	if (knoten.type === 'paragraph' || knoten.type === 'blockquote') return toString(knoten).trim();
	return '';
}

/**
 * Sucht den FAQ-Abschnitt (h2) und liefert seine Fragen (h3) mit Antworttext.
 * undefined, wenn es keinen FAQ-Abschnitt gibt.
 * @param {import('mdast').Root} baum
 * @returns {{ zeile?: number, eintraege: FaqEintrag[] } | undefined}
 */
export function findeFaq(baum) {
	const kinder = baum.children;
	const start = kinder.findIndex((k) => k.type === 'heading' && k.depth === 2 && FAQ_UEBERSCHRIFT.test(toString(k).trim()));
	if (start < 0) return undefined;

	/** @type {{ frage: string, teile: string[], zeile?: number }[]} */
	const roh = [];
	for (const knoten of kinder.slice(start + 1)) {
		if (knoten.type === 'heading' && knoten.depth <= 2) break;
		if (knoten.type === 'heading' && knoten.depth === 3) {
			roh.push({ frage: toString(knoten).trim(), teile: [], zeile: knoten.position?.start.line });
			continue;
		}
		const aktuell = roh.at(-1);
		if (aktuell) {
			const text = blockText(knoten);
			if (text) aktuell.teile.push(text);
		}
	}
	return {
		zeile: kinder[start].position?.start.line,
		eintraege: roh.map(({ frage, teile, zeile }) => ({ frage, antwort: teile.join('\n\n'), zeile })),
	};
}

/**
 * Remark-Plugin: legt die FAQ als `faq` in die Plugin-Frontmatter
 * (in Astro: `remarkPluginFrontmatter.faq` aus `render()`).
 */
export default function remarkFaq() {
	/**
	 * @param {import('mdast').Root} baum
	 * @param {import('vfile').VFile} datei
	 */
	return (baum, datei) => {
		const faq = findeFaq(baum);
		if (!faq) return;
		const daten = /** @type {any} */ (datei.data);
		daten.astro ??= {};
		daten.astro.frontmatter ??= {};
		daten.astro.frontmatter.faq = faq.eintraege
			.filter((e) => e.frage && e.antwort)
			.map(({ frage, antwort }) => ({ frage, antwort }));
	};
}
