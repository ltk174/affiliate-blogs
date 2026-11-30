// @ts-check
// Praxis-Notiz: zwei, drei Sätze eigener Erfahrung des Betreibers als gekennzeichneter Kasten.
//
// Format im Artikel (Text wörtlich aus dem Content-Plan, Spalte „Notiz“, Absatz mit „Praxis:“):
//   > **Aus der Praxis:** Wir haben den Kocher drei Sommer lang am Campingplatz benutzt …
//
// Das Remark-Plugin macht daraus <aside class="praxis-notiz" data-praxis-notiz>.

import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';

export const PRAXIS_LABEL = 'Aus der Praxis:';

/**
 * Ist dieser Knoten eine Praxis-Notiz (Zitat, das mit fettem „Aus der Praxis:“ beginnt)?
 * @param {import('mdast').Nodes} knoten
 * @returns {knoten is import('mdast').Blockquote}
 */
export function istPraxisNotiz(knoten) {
	if (knoten.type !== 'blockquote') return false;
	const absatz = knoten.children[0];
	if (!absatz || absatz.type !== 'paragraph') return false;
	const label = absatz.children[0];
	return label?.type === 'strong' && /^Aus der Praxis:?$/.test(toString(label).trim());
}

/**
 * Text einer Praxis-Notiz ohne das Label.
 * @param {import('mdast').Blockquote} knoten
 */
export function praxisText(knoten) {
	return toString(knoten).replace(/^\s*Aus der Praxis:?/, '').trim();
}

/** Remark-Plugin: Praxis-Notizen als gekennzeichneten Kasten ausgeben. */
export default function remarkPraxisNotiz() {
	/** @param {import('mdast').Root} baum */
	return (baum) => {
		visit(baum, 'blockquote', (knoten) => {
			if (!istPraxisNotiz(knoten)) return;
			knoten.data = {
				...knoten.data,
				hName: 'aside',
				hProperties: {
					...(knoten.data?.hProperties ?? {}),
					className: ['praxis-notiz'],
					dataPraxisNotiz: '',
					ariaLabel: 'Aus der Praxis',
				},
			};
		});
	};
}
