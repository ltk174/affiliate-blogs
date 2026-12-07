import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { site, siteUrl } from '../site';

const fotos = import.meta.glob<{ default: ImageMetadata }>('../inhalte/*.{jpg,jpeg,png,webp}', { eager: true });

/**
 * Autor des Blogs aus site.config.json ("autor") mit Foto aus src/inhalte/.
 * undefined, solange kein Autor eingetragen ist (das Prüfskript verlangt ihn, sobald es Artikel gibt).
 */
export const autor = site.autor ? { ...site.autor, bild: fotos[`../inhalte/${site.autor.foto}`]?.default } : undefined;

/** Absolute URL des Autorenfotos (quadratisch, 400 px) für die strukturierten Daten. */
export async function autorBildUrl(): Promise<string | undefined> {
	if (!autor?.bild) return undefined;
	const bild = await getImage({ src: autor.bild, width: 400, height: 400, fit: 'cover' });
	return new URL(bild.src, siteUrl).href;
}
