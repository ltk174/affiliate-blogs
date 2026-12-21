// @ts-check
// Produktkasten: die frühe Produktliste eines Artikels als auffälliger Kasten mit Buttons
// (wie der Angebotskasten auf luxus-familienurlaub.de), damit die Links auch geklickt werden.
//
// Erkannt wird die erste Liste im Artikel, in der jeder Punkt einen produkt:-Link enthält, z. B.
//   **Unsere Empfehlungen auf einen Blick:**
//
//   - **Für kleine Gärten:** [Name](produkt:schluessel). Eckdaten laut Hersteller.
//
// Daraus wird <aside class="produktkasten" data-produktkasten> mit Titel. In jedem Punkt bleibt
// der Produktname fett im Text, der Link wandert in einen Button „Bei Amazon ansehen“ darunter
// (weiterhin ein Link je Produkt). Steht direkt vor der Liste ein Absatz, der nur aus fettem Text
// besteht (wie „**Unsere Empfehlungen auf einen Blick:**“), wird er zum Titel des Kastens.
// Das Plugin läuft vor remarkProduktLinks, das die produkt:-Links in Amazon-Links umschreibt.

import { toString } from 'mdast-util-to-string';
import { visitParents } from 'unist-util-visit-parents';
import { PRODUKT_PRAEFIX } from './remark-produkt-links.js';

export const PRODUKTKASTEN_TITEL = 'Unsere Empfehlungen';
export const PRODUKTKASTEN_BUTTON = 'Bei Amazon ansehen';

/**
 * Erster produkt:-Link in einem Knoten (mit seinen Vorfahren).
 * @param {import('mdast').Nodes} knoten
 * @returns {{ link: import('mdast').Link, vorfahren: import('mdast').Parents[] } | undefined}
 */
function ersterProduktLink(knoten) {
	/** @type {{ link: import('mdast').Link, vorfahren: import('mdast').Parents[] } | undefined} */
	let treffer;
	visitParents(knoten, 'link', (link, vorfahren) => {
		if (!link.url.startsWith(PRODUKT_PRAEFIX)) return;
		treffer = { link, vorfahren: /** @type {import('mdast').Parents[]} */ (vorfahren) };
		return false;
	});
	return treffer;
}

/**
 * Ist das eine Produktliste (jeder Punkt mit produkt:-Link)?
 * @param {import('mdast').Nodes} knoten
 * @returns {knoten is import('mdast').List}
 */
export function istProduktListe(knoten) {
	return (
		knoten.type === 'list' &&
		knoten.children.length > 0 &&
		knoten.children.every((punkt) => ersterProduktLink(punkt) !== undefined)
	);
}

/**
 * Absatz, der nur aus fettem Text besteht, z. B. „**Unsere Empfehlungen auf einen Blick:**“.
 * @param {import('mdast').Nodes | undefined} knoten
 * @returns {knoten is import('mdast').Paragraph}
 */
function istTitelAbsatz(knoten) {
	if (knoten?.type !== 'paragraph') return false;
	const kinder = knoten.children.filter((k) => !(k.type === 'text' && k.value.trim() === ''));
	return kinder.length === 1 && kinder[0].type === 'strong' && toString(kinder[0]).trim().length > 0;
}

/**
 * Einen Listenpunkt umbauen: Link im Text durch den fetten Namen ersetzen, Button darunter.
 * @param {import('mdast').ListItem} punkt
 */
function baueButton(punkt) {
	const treffer = ersterProduktLink(punkt);
	if (!treffer) return;
	const { link, vorfahren } = treffer;
	const eltern = vorfahren[vorfahren.length - 1];
	const index = eltern.children.indexOf(/** @type {any} */ (link));
	const schonFett = vorfahren.some((v) => v.type === 'strong');
	/** @type {any[]} */
	const ersatz = schonFett ? link.children : [{ type: 'strong', children: link.children }];
	eltern.children.splice(index, 1, ...ersatz);

	const name = toString(link).trim();
	/** @type {import('mdast').Link} */
	const button = {
		type: 'link',
		url: link.url,
		title: null,
		children: [{ type: 'text', value: PRODUKTKASTEN_BUTTON }],
		data: {
			hProperties: {
				className: ['produkt-button'],
				ariaLabel: `${name} bei Amazon ansehen`,
			},
		},
	};
	punkt.children.push(
		/** @type {any} */ ({
			type: 'produktAktion',
			data: { hName: 'div', hProperties: { className: ['produkt-aktion'] } },
			children: [button],
		}),
	);
}

/** Remark-Plugin: erste Produktliste eines Artikels als Produktkasten mit Buttons ausgeben. */
export default function remarkProduktkasten() {
	/** @param {import('mdast').Root} baum */
	return (baum) => {
		/** @type {{ liste: import('mdast').List, eltern: import('mdast').Parents, index: number } | undefined} */
		let fund;
		visitParents(baum, 'list', (liste, vorfahren) => {
			if (!istProduktListe(liste)) return;
			const eltern = /** @type {import('mdast').Parents} */ (vorfahren[vorfahren.length - 1]);
			// Nur Listen direkt im Artikel oder in einem Abschnitt, nicht in Zitaten oder Tabellen.
			if (eltern.type !== 'root') return;
			fund = { liste, eltern, index: eltern.children.indexOf(liste) };
			return false;
		});
		if (!fund) return;

		const { liste, eltern } = fund;
		let { index } = fund;
		let titel = PRODUKTKASTEN_TITEL;
		const davor = eltern.children[index - 1];
		if (istTitelAbsatz(davor)) {
			titel = toString(davor).trim().replace(/:$/, '');
			eltern.children.splice(index - 1, 1);
			index -= 1;
		}

		liste.children.forEach(baueButton);
		// Enge Liste: Text und Button stehen ohne zusätzliche Absätze untereinander.
		liste.spread = false;

		const kasten = {
			type: 'produktkasten',
			data: {
				hName: 'aside',
				hProperties: { className: ['produktkasten'], dataProduktkasten: '', ariaLabel: titel },
			},
			children: [
				{
					type: 'produktkastenTitel',
					data: { hName: 'p', hProperties: { className: ['produktkasten-titel'] } },
					children: [{ type: 'text', value: titel }],
				},
				liste,
			],
		};
		eltern.children.splice(index, 1, /** @type {any} */ (kasten));
	};
}
