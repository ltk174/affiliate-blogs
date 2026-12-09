import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
	// Markdown- und MDX-Artikel in src/content/blog/; Dateiname = Slug.
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	// Pflichtfelder laut CLAUDE.md; das Prüfskript kontrolliert sie zusätzlich.
	schema: ({ image }) =>
		z.object({
			title: z.string().min(1),
			// Neue Artikel: höchstens 155 Zeichen (Prüfskript). Bestandsartikel behalten ihre alte Description.
			description: z.string().min(1),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date(),
			category: z.string().min(1),
			tags: z.array(z.string().min(1)).min(1),
			affiliate: z.boolean(),
			keyword: z.string().min(1),
			heroImage: image().optional(),
			heroAlt: z.string().optional(),
			/** Bestandsartikel von der alten WordPress-Seite: alte URL direkt unter der Domain, z. B. '/babymatratze/'. */
			pfad: z
				.string()
				.regex(/^\/[a-z0-9][a-z0-9_-]*\/$/)
				.optional(),
			/** Eigener <title> (aus dem alten SEO-Plugin), sonst „Titel | Blogname“. */
			seoTitel: z.string().min(1).optional(),
			/** Entwürfe erscheinen nur in `npm run dev`, nicht im Build. */
			draft: z.boolean().default(false),
		}),
});

export const collections = { blog };
