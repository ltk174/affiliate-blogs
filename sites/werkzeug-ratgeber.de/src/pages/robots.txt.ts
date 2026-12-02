import type { APIRoute } from 'astro';
import { siteUrl } from '../site';

// robots.txt: alles crawlen lassen und auf die Sitemap verweisen (das Prüfskript kontrolliert beides).
export const GET: APIRoute = () =>
	new Response(`User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap-index.xml\n`, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
