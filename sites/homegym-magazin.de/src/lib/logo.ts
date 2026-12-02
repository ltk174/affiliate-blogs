import { site } from '../site';

/**
 * Logo des Blogs aus src/inhalte/ (site.config.json "logo"): logo.svg mit Bildmarke und Schriftzug für die
 * Kopfzeile, logo-zeichen.svg (quadratisch) für Favicon und /logo.png. Ohne Logo: Name als Text und ein
 * Favicon aus Blog-Farbe und Anfangsbuchstabe.
 */
const dateien = import.meta.glob<string>('../inhalte/*.svg', { query: '?raw', import: 'default', eager: true });
const lies = (name?: string) => (name ? dateien[`../inhalte/${name}`] : undefined);

/** Logo zum Einbetten in die Seite (ohne eigenen Titel, für Screenreader ausgeblendet; der Link trägt den Namen). */
export function logoInline(): string | undefined {
	const svg = lies(site.logo?.datei);
	if (!svg) return undefined;
	return svg
		.replace(/<title>[\s\S]*?<\/title>/, '')
		.replace(/\s(?:role|aria-label)="[^"]*"/g, '')
		.replace(/<svg\b/, '<svg aria-hidden="true" focusable="false" class="logo"');
}

/** Quadratische Bildmarke als eigenständige SVG-Datei (Favicon, Vorlage für /logo.png). */
export function zeichenSvg(): string {
	const svg = lies(site.logo?.zeichen);
	if (svg) return svg;
	const buchstabe = site.name.trim().charAt(0).toUpperCase().replace(/[&<>"]/g, '');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${site.farben.primaer}"/><text x="32" y="44" font-family="system-ui,sans-serif" font-size="36" font-weight="700" text-anchor="middle" fill="#ffffff">${buchstabe}</text></svg>`;
}
