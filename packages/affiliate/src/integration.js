// @ts-check
// Astro-Integration: liest site.config.json und affiliate/produkte.json des Blogs
// und hängt das Remark-Plugin für produkt:-Links in Markdown und MDX ein.
//
// Seit Astro 7 ist Sätteri der Standard-Prozessor für Markdown; Remark-Plugins laufen nur im
// unified-Prozessor aus @astrojs/markdown-remark. Die Integration setzt ihn deshalb selbst
// (bzw. ergänzt einen bereits konfigurierten unified-Prozessor).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isUnifiedProcessor, unified } from '@astrojs/markdown-remark';
import { ladeProdukte, ladeSiteConfig } from './config.js';
import remarkProduktLinks from './remark-produkt-links.js';

/** Deutsche Anführungszeichen für SmartyPants: „doppelt“ und ‚einfach‘. */
export const DEUTSCHE_ANFUEHRUNGSZEICHEN = {
	openingQuotes: { double: '„', single: '‚' },
	closingQuotes: { double: '“', single: '‘' },
};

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

				/** @type {[typeof remarkProduktLinks, import('./remark-produkt-links.js').Optionen]} */
				const plugin = [remarkProduktLinks, { produkte, tag: site.amazonTag }];
				const vorhanden = config.markdown.processor;
				if (isUnifiedProcessor(vorhanden)) {
					vorhanden.options.remarkPlugins.push(plugin);
				} else {
					updateConfig({
						markdown: {
							processor: unified({ remarkPlugins: [plugin], smartypants: DEUTSCHE_ANFUEHRUNGSZEICHEN }),
						},
					});
				}
			},
		},
	};
}
