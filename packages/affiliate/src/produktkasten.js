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

// ---------------------------------------------------------------------------
// Buttons am Ende der Produktabschnitte.
//
// Abschnitt = Text unter einer ##- oder ###-Überschrift bis zur nächsten ##/###-Überschrift.
// - Verlinkt der Abschnitt genau ein Produkt: Links im Text werden zu normalem Text
//   (Bildlinks zu Bildern, Links wie „Jetzt ansehen“ entfallen), am Ende steht ein Button.
//   So bleibt es bei einem Link je Produkt und Abschnitt.
// - Verlinkt der Abschnitt kein Produkt, nennt die Überschrift aber ein Produkt, das der Artikel
//   an anderer Stelle verlinkt: Button am Ende.
// Ausgenommen sind „Häufige Fragen“, „Quellen“ und der Abschnitt mit dem Produktkasten.

const AUSGENOMMEN = /häufige fragen|faq|quellen/i;
const ALLGEMEIN =
	/^\s*(jetzt|hier|zum|zur|direkt|mehr|preis|produktseite|angebot|bei amazon|auf amazon|link)\b|ansehen|anschauen|kaufen|bestellen|ansicht|zum angebot|zum produkt/i;

/** @param {string} s */
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

/**
 * Produktname eines Links: Linktext, bei Buttons aus dem Produktkasten das aria-label.
 * @param {import('mdast').Link} link
 */
function linkName(link) {
	const aria = /** @type {any} */ (link.data?.hProperties)?.ariaLabel;
	if (typeof aria === 'string' && aria.endsWith(' bei Amazon ansehen')) {
		return aria.slice(0, -' bei Amazon ansehen'.length);
	}
	if (link.children.some((k) => k.type === 'image')) return '';
	const text = toString(link).trim();
	return ALLGEMEIN.test(text) ? '' : text;
}

/**
 * Passt die Überschrift zu einem Produktnamen?
 * @param {string} ueberschrift
 * @param {string} name
 * @param {boolean} [locker]  Abschnitt verlinkt das Produkt schon: ein einzelnes Wort vor dem Doppelpunkt reicht
 */
function passt(ueberschrift, name, locker = false) {
	const h = norm(ueberschrift);
	const n = norm(name);
	if (n.length < 5 || h.length < 5) return false;
	if (h.includes(n)) return true;
	// Unterschiedliche Zahlen (z. B. „32 Liter“ gegen „24 Liter“) sind verschiedene Modelle.
	const zahlenH = ueberschrift.match(/\d+/g) ?? [];
	const zahlenN = name.match(/\d+/g) ?? [];
	if (zahlenH.length && zahlenN.length && !zahlenH.some((z) => zahlenN.includes(z))) return false;
	// Teil vor dem Doppelpunkt bzw. Gedankenstrich steckt im Namen („Titan S i-Size: …“).
	// Ein einzelnes Wort („Sonnensegel: …“) ist meist eine Gattung und zählt nur, wenn der
	// Abschnitt das Produkt ohnehin verlinkt (locker).
	const teil = ueberschrift.split(/: | – | - |, /)[0].trim();
	const kurz = norm(teil);
	if (kurz.length >= 6 && n.includes(kurz) && (locker || /\s/.test(teil))) return true;
	// Marke (erstes Wort) und eine Modellbezeichnung mit Ziffern gemeinsam
	const woerter = name.split(/\s+/);
	const marke = norm(woerter[0]);
	if (marke.length < 3 || !h.startsWith(marke)) return false;
	const modelle = woerter.filter((w) => /\d/.test(w) && norm(w).length >= 2).map(norm);
	if (modelle.some((m) => h.includes(m))) return true;
	// Marke und ein weiteres markantes Wort gemeinsam (z. B. „Maxi-Cosi Cassia …“)
	const hWoerter = new Set(ueberschrift.split(/[\s,:–-]+/).map(norm));
	return woerter.slice(1).some((w) => norm(w).length >= 4 && !/\d/.test(w) && hWoerter.has(norm(w)));
}

/**
 * @param {string} url
 * @param {string} name
 * @returns {any}
 */
function abschnittButton(url, name) {
	return {
		type: 'produktAktion',
		data: { hName: 'div', hProperties: { className: ['produkt-aktion', 'produkt-aktion-abschnitt'] } },
		children: [
			{
				type: 'link',
				url,
				title: null,
				children: [{ type: 'text', value: PRODUKTKASTEN_BUTTON }],
				data: {
					hProperties: {
						className: ['produkt-button'],
						ariaLabel: name ? `${name} bei Amazon ansehen` : PRODUKTKASTEN_BUTTON,
					},
				},
			},
		],
	};
}

/** Ist ein Knoten nach dem Entfernen von Links leer? @param {any} k */
function leer(k) {
	if (k.type === 'text') return k.value.trim() === '';
	if (k.type === 'image') return false;
	if ('children' in k) return k.children.every(leer);
	return false;
}

/**
 * Produkt-Links eines Abschnitts entschärfen (Text statt Link), leere Reste entfernen.
 * @param {any[]} knoten
 */
function entlinke(knoten) {
	for (const k of knoten) {
		visitParents(k, 'link', (link, vorfahren) => {
			if (!link.url.startsWith(PRODUKT_PRAEFIX)) return;
			const eltern = /** @type {any} */ (vorfahren[vorfahren.length - 1]);
			const i = eltern.children.indexOf(link);
			const istBild = link.children.some((c) => c.type === 'image');
			const ersatz = istBild ? link.children : ALLGEMEIN.test(toString(link)) ? [] : link.children;
			eltern.children.splice(i, 1, ...ersatz);
			return [/** @type {any} */ ('skip'), i + ersatz.length];
		});
	}
	// leere Absätze und Listenpunkte entfernen (z. B. „**[Jetzt ansehen](produkt:…)**“)
	/** @param {any} eltern */
	const aufraeumen = (eltern) => {
		if (!('children' in eltern)) return;
		eltern.children = eltern.children.filter((c) => {
			aufraeumen(c);
			if (['paragraph', 'listItem', 'list', 'strong', 'emphasis'].includes(c.type) && leer(c)) return false;
			return true;
		});
	};
	knoten.forEach((k) => aufraeumen(k));
	return knoten.filter((k) => !(['paragraph', 'list'].includes(k.type) && leer(k)));
}

/**
 * Remark-Plugin: Button „Bei Amazon ansehen“ am Ende jedes Produktabschnitts.
 * @param {{ produkte?: import('./config.js').Produkte, codeStand?: string }} [optionen]  Produktnamen aus produkte.json (optional); codeStand nur für Astros Cache (siehe integration.js)
 */
export function remarkProduktAbschnitte(optionen) {
	const produkte = optionen?.produkte ?? {};
	/** @param {import('mdast').Root} baum */
	return (baum) => {
		// Produkte des Artikels mit Namen (für Überschriften ohne Link)
		/** @type {Map<string, string[]>} */
		const namen = new Map();
		visitParents(baum, 'link', (link) => {
			if (!link.url.startsWith(PRODUKT_PRAEFIX)) return;
			const n = linkName(link);
			const liste = namen.get(link.url) ?? [];
			if (n && !liste.includes(n)) liste.push(n);
			const schluessel = link.url.slice(PRODUKT_PRAEFIX.length).trim();
			const pn = Object.hasOwn(produkte, schluessel) ? produkte[schluessel].name : '';
			if (pn && !liste.includes(pn)) liste.push(pn);
			namen.set(link.url, liste);
		});
		if (namen.size === 0) return;

		/** @type {any[]} */
		const neu = [];
		/** @type {any[]} */
		let abschnitt = [];
		/** @type {any} */
		let ueberschrift;
		let ausgenommenH2 = false;

		const abschliessen = () => {
			if (!ueberschrift || ausgenommenH2 || abschnitt.some((k) => k.type === 'produktkasten')) {
				neu.push(...abschnitt);
				return;
			}
			/** @type {Map<string, string>} */
			const urls = new Map();
			for (const k of abschnitt) {
				visitParents(k, 'link', (link) => {
					if (link.url.startsWith(PRODUKT_PRAEFIX) && !urls.has(link.url)) urls.set(link.url, linkName(link));
				});
			}
			const titel = toString(ueberschrift).trim();
			// Produkte, die die Überschrift nennt
			/** @param {boolean} locker */
			const genannt = (locker) =>
				[...namen].filter(([, ns]) => ns.some((n) => passt(titel, n, locker))).map(([u]) => u);
			if (urls.size === 1) {
				const [[url, name]] = [...urls];
				// Nur echte Produktabschnitte: Die Überschrift nennt genau dieses Produkt.
				const g = genannt(true);
				if (g.length !== 1 || g[0] !== url) {
					neu.push(...abschnitt);
					return;
				}
				const anzeige = name || (namen.get(url) ?? [])[0] || titel.split(/: | – | - /)[0];
				neu.push(...entlinke(abschnitt), abschnittButton(url, anzeige));
				return;
			}
			if (urls.size === 0) {
				const g = genannt(false);
				if (g.length === 1) {
					const url = g[0];
					neu.push(...abschnitt, abschnittButton(url, (namen.get(url) ?? [])[0] ?? ''));
					return;
				}
			}
			neu.push(...abschnitt);
		};

		for (const k of baum.children) {
			if (k.type === 'heading' && k.depth <= 3) {
				abschliessen();
				if (k.depth === 1) {
					neu.push(k);
					ueberschrift = undefined;
				} else {
					neu.push(k);
					ueberschrift = k;
					// Unterabschnitte von „Häufige Fragen“ und „Quellen“ gehören mit dazu.
					if (k.depth === 2) ausgenommenH2 = AUSGENOMMEN.test(toString(k));
					else if (AUSGENOMMEN.test(toString(k))) ausgenommenH2 = true;
				}
				abschnitt = [];
				continue;
			}
			if (ueberschrift) abschnitt.push(k);
			else neu.push(k);
		}
		abschliessen();
		baum.children = neu;
	};
}
