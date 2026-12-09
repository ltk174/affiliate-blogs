import { slugify } from '@blogs/affiliate/config';
import { type CollectionEntry, getCollection } from 'astro:content';

export type Artikel = CollectionEntry<'blog'>;

/** Alle veröffentlichten Artikel, neueste zuerst. Entwürfe nur im Dev-Server. */
export async function alleArtikel(): Promise<Artikel[]> {
	const liste = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
	return liste.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Bestandsartikel behalten ihre alte URL direkt unter der Domain, neue Artikel liegen unter /blog/. */
export const artikelUrl = (a: Artikel) => a.data.pfad ?? `/blog/${a.id}/`;
export const istBestand = (a: Artikel) => a.data.pfad !== undefined;

/** Verwandte Artikel: gleiche Kategorie zuerst, dann gemeinsame Tags. */
export function verwandteArtikel(a: Artikel, alle: Artikel[], anzahl = 4): Artikel[] {
	const punkte = (b: Artikel) =>
		(b.data.category === a.data.category ? 10 : 0) + b.data.tags.filter((t) => a.data.tags.includes(t)).length;
	return alle
		.filter((b) => b.id !== a.id && punkte(b) > 0)
		.sort((x, y) => punkte(y) - punkte(x))
		.slice(0, anzahl);
}
export const kategorieUrl = (name: string) => `/kategorie/${slugify(name)}/`;
export const tagUrl = (name: string) => `/tag/${slugify(name)}/`;

export interface Gruppe {
	slug: string;
	name: string;
	artikel: Artikel[];
}

function gruppiere(artikel: Artikel[], namen: (a: Artikel) => string[]): Gruppe[] {
	const gruppen = new Map<string, Gruppe>();
	for (const a of artikel) {
		for (const name of namen(a)) {
			const slug = slugify(name);
			const gruppe = gruppen.get(slug) ?? { slug, name, artikel: [] };
			gruppe.artikel.push(a);
			gruppen.set(slug, gruppe);
		}
	}
	return [...gruppen.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

export const kategorien = (artikel: Artikel[]) => gruppiere(artikel, (a) => [a.data.category]);
export const tags = (artikel: Artikel[]) => gruppiere(artikel, (a) => [...new Set(a.data.tags)]);
