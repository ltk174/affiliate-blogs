// @ts-check
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { affiliate, ladeSiteConfig } from '@blogs/affiliate';
import { defineConfig } from 'astro/config';

// Name, Domain, Sprache, Farben und Tracking-ID stehen in site.config.json.
const site = ladeSiteConfig(path.dirname(fileURLToPath(import.meta.url)));

// https://astro.build/config
export default defineConfig({
	site: `https://${site.domain}`,
	// affiliate() vor mdx(), damit das produkt:-Plugin auch in MDX greift.
	// Seiten mit noindex (Tags, Impressum, Datenschutz) gehören nicht in die Sitemap.
	integrations: [affiliate(), mdx(), sitemap({ filter: (seite) => !/\/(tag|impressum|datenschutz)\//.test(seite) })],
});
