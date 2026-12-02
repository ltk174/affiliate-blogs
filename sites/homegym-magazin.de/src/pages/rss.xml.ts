import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { alleArtikel, artikelUrl } from '../lib/artikel';
import { site } from '../site';

export async function GET(context: APIContext) {
	const artikel = await alleArtikel();
	return rss({
		title: site.name,
		description: site.beschreibung,
		site: context.site ?? `https://${site.domain}`,
		customData: `<language>${site.sprache}</language>`,
		items: artikel.map((a) => ({
			title: a.data.title,
			description: a.data.description,
			pubDate: a.data.pubDate,
			categories: [a.data.category, ...a.data.tags],
			link: artikelUrl(a),
		})),
	});
}
