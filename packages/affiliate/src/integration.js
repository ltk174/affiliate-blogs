// @ts-check
// Astro-Integration: liest site.config.json und affiliate/produkte.json des Blogs
// und hängt das Remark-Plugin für produkt:-Links in Markdown und MDX ein.
//
// Seit Astro 7 ist Sätteri der Standard-Prozessor für Markdown; Remark-Plugins laufen nur im
// unified-Prozessor aus @astrojs/markdown-remark. Die Integration setzt ihn deshalb selbst
// (bzw. ergänzt einen bereits konfigurierten unified-Prozessor).

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isUnifiedProcessor, unified } from '@astrojs/markdown-remark';
import { findeBetreiberDatei, ladeProdukte, ladeSiteConfig } from './config.js';
import remarkFaq from './faq.js';
import remarkPraxisNotiz from './praxis.js';
import remarkProduktkasten, { remarkProduktAbschnitte } from './produktkasten.js';
import remarkProduktLinks from './remark-produkt-links.js';

/** Deutsche Anführungszeichen für SmartyPants: „doppelt“ und ‚einfach‘. */
export const DEUTSCHE_ANFUEHRUNGSZEICHEN = {
	openingQuotes: { double: '„', single: '‚' },
	closingQuotes: { double: '“', single: '‘' },
};

/** Virtuelles Modul mit der geprüften Konfiguration (site.config.json + betreiber.json). */
export const CONFIG_MODUL = 'virtual:blog-config';

/**
 * Hash über den Quellcode dieses Pakets. Astro speichert gerenderte Artikel zwischen
 * (node_modules/.astro, bei Vercel im Build-Cache) und leert den Speicher nur, wenn sich die
 * serialisierbare Config ändert; Änderungen am Code der Remark-Plugins zählen nicht dazu.
 * Der Hash steht deshalb in den Plugin-Optionen: neuer Code, neue Config, frisch gerenderte Artikel.
 */
export function codeStand() {
	const ordner = path.dirname(fileURLToPath(import.meta.url));
	const hash = createHash('sha256');
	for (const datei of fs.readdirSync(ordner).filter((d) => d.endsWith('.js')).sort()) {
		hash.update(datei).update(fs.readFileSync(path.join(ordner, datei)));
	}
	return hash.digest('hex').slice(0, 16);
}

/** @returns {import('astro').AstroIntegration} */
export default function affiliate() {
	return {
		name: '@blogs/affiliate',
		hooks: {
			'astro:config:setup': ({ config, updateConfig, addWatchFile }) => {
				const wurzel = fileURLToPath(config.root);
				const site = ladeSiteConfig(wurzel);
				const produkte = ladeProdukte(wurzel);
				addWatchFile(path.join(wurzel, 'site.config.json'));
				addWatchFile(path.join(wurzel, 'affiliate', 'produkte.json'));
				const betreiberDatei = findeBetreiberDatei(wurzel);
				if (betreiberDatei) addWatchFile(betreiberDatei);

				const aufgeloest = `\0${CONFIG_MODUL}`;
				updateConfig({
					vite: {
						plugins: [
							{
								name: 'blogs-affiliate-config',
								resolveId: (id) => (id === CONFIG_MODUL ? aufgeloest : undefined),
								load: (id) => (id === aufgeloest ? `export default ${JSON.stringify(site)};` : undefined),
							},
						],
					},
				});

				// FAQ zuerst auslesen (strukturierte Daten), dann Produktkasten bauen, dann produkt:-Links umschreiben.
				/** @type {any[]} */
				const plugins = [
					remarkFaq,
					remarkPraxisNotiz,
					remarkProduktkasten,
					[remarkProduktAbschnitte, { produkte, codeStand: codeStand() }],
					[remarkProduktLinks, { produkte, tag: site.amazonTag }],
				];
				const vorhanden = config.markdown.processor;
				if (isUnifiedProcessor(vorhanden)) {
					vorhanden.options.remarkPlugins.push(...plugins);
				} else {
					updateConfig({
						markdown: {
							processor: unified({ remarkPlugins: plugins, smartypants: DEUTSCHE_ANFUEHRUNGSZEICHEN }),
						},
					});
				}
			},
		},
	};
}
