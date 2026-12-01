import { site } from '../site';

// Favicon aus Blog-Farbe und Anfangsbuchstabe, ohne externe Datei.
export function GET() {
	const buchstabe = site.name.trim().charAt(0).toUpperCase().replace(/[&<>"]/g, '');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${site.farben.primaer}"/><text x="32" y="44" font-family="system-ui,sans-serif" font-size="36" font-weight="700" text-anchor="middle" fill="#ffffff">${buchstabe}</text></svg>`;
	return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
}
