// @ts-check
// Strukturierte Daten (schema.org, JSON-LD) für alle Blogs.

/**
 * @typedef {object} ArtikelDaten
 * @property {import('./config.js').SiteConfig} site
 * @property {string} url              absolute URL des Artikels
 * @property {string} titel
 * @property {string} beschreibung
 * @property {Date} veroeffentlicht
 * @property {Date} aktualisiert
 * @property {string} kategorie
 * @property {string} kategorieUrl     absolute URL der Kategorie-Seite
 * @property {string[]} tags
 * @property {string} [bild]           absolute URL des Titelbilds
 * @property {{ frage: string, antwort: string }[]} [faq]
 */

/** @param {import('./config.js').SiteConfig} site */
const startUrl = (site) => `https://${site.domain}/`;

/** @param {import('./config.js').SiteConfig} site */
function organisation(site) {
	return { '@type': 'Organization', '@id': `${startUrl(site)}#organisation`, name: site.name, url: startUrl(site) };
}

/**
 * Website (Startseite).
 * @param {import('./config.js').SiteConfig} site
 */
export function webseiteSchema(site) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			organisation(site),
			{
				'@type': 'WebSite',
				'@id': `${startUrl(site)}#website`,
				name: site.name,
				url: startUrl(site),
				description: site.beschreibung,
				inLanguage: site.sprache,
				publisher: { '@id': `${startUrl(site)}#organisation` },
			},
		],
	};
}

/**
 * Artikel-Seite: BlogPosting, BreadcrumbList und (wenn vorhanden) FAQPage in einem @graph.
 * @param {ArtikelDaten} a
 */
export function artikelSchema(a) {
	const org = organisation(a.site);
	/** @type {Record<string, unknown>[]} */
	const graph = [
		org,
		{
			'@type': 'BlogPosting',
			'@id': `${a.url}#artikel`,
			headline: a.titel,
			description: a.beschreibung,
			datePublished: a.veroeffentlicht.toISOString(),
			dateModified: a.aktualisiert.toISOString(),
			inLanguage: a.site.sprache,
			url: a.url,
			mainEntityOfPage: a.url,
			author: { '@id': org['@id'] },
			publisher: { '@id': org['@id'] },
			articleSection: a.kategorie,
			keywords: a.tags.join(', '),
			...(a.bild ? { image: a.bild } : {}),
		},
		{
			'@type': 'BreadcrumbList',
			'@id': `${a.url}#brotkrumen`,
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Start', item: startUrl(a.site) },
				{ '@type': 'ListItem', position: 2, name: a.kategorie, item: a.kategorieUrl },
				{ '@type': 'ListItem', position: 3, name: a.titel, item: a.url },
			],
		},
	];
	if (a.faq?.length) {
		graph.push({
			'@type': 'FAQPage',
			'@id': `${a.url}#faq`,
			inLanguage: a.site.sprache,
			mainEntity: a.faq.map(({ frage, antwort }) => ({
				'@type': 'Question',
				name: frage,
				acceptedAnswer: { '@type': 'Answer', text: antwort },
			})),
		});
	}
	return { '@context': 'https://schema.org', '@graph': graph };
}

/**
 * JSON für <script type="application/ld+json">, sicher gegen „</script>“ im Text.
 * @param {unknown} daten
 */
export function alsJsonLd(daten) {
	return JSON.stringify(daten).replace(/</g, '\\u003c');
}
