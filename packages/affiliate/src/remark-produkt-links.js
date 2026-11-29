// @ts-check
// Remark-Plugin: [Text](produkt:schluessel) -> https://www.amazon.de/dp/ASIN?tag=TAG
// mit rel="sponsored nofollow noopener", target="_blank" und Sternchen am Linktext.

import { visit } from 'unist-util-visit';
import { amazonLink } from './config.js';

export const PRODUKT_PRAEFIX = 'produkt:';
export const AFFILIATE_REL = 'sponsored nofollow noopener';

/**
 * @typedef {object} Optionen
 * @property {import('./config.js').Produkte} produkte  Inhalt von affiliate/produkte.json
 * @property {string} tag                               Amazon-Tracking-ID aus site.config.json
 */

/**
 * @param {Optionen} optionen
 */
export default function remarkProduktLinks(optionen) {
	const { produkte, tag } = optionen ?? {};
	if (!produkte || !tag) {
		throw new Error('remarkProduktLinks braucht die Optionen { produkte, tag }.');
	}

	/**
	 * @param {import('mdast').Root} baum
	 * @param {import('vfile').VFile} datei
	 */
	return (baum, datei) => {
		visit(baum, (knoten) => {
			if (knoten.type === 'definition' && knoten.url.startsWith(PRODUKT_PRAEFIX)) {
				datei.fail(
					`Referenz-Links mit produkt: werden nicht unterstützt. Bitte [Text](${knoten.url}) direkt schreiben.`,
					knoten,
				);
			}
			if (knoten.type !== 'link' || !knoten.url.startsWith(PRODUKT_PRAEFIX)) return;

			const schluessel = knoten.url.slice(PRODUKT_PRAEFIX.length).trim();
			const produkt = Object.hasOwn(produkte, schluessel) ? produkte[schluessel] : undefined;
			if (!produkt) {
				datei.fail(
					`Unbekannter Produkt-Schlüssel "${schluessel}". Produkt im Content-Plan auf Geprüft = ja setzen und in affiliate/produkte.json übernehmen.`,
					knoten,
				);
			}

			knoten.url = amazonLink(produkt.asin, tag);
			knoten.title = null;
			knoten.data = {
				...knoten.data,
				hProperties: {
					...(knoten.data?.hProperties ?? {}),
					rel: AFFILIATE_REL,
					target: '_blank',
					dataAffiliate: 'amazon',
				},
			};
			knoten.children.push({ type: 'text', value: '*' });
		});
	};
}
