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
			description: z.string().min(1).max(155),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date(),
			category: z.string().min(1),
			tags: z.array(z.string().min(1)).min(1),
			affiliate: z.boolean(),
			keyword: z.string().min(1),
			heroImage: image().optional(),
			heroAlt: z.string().optional(),
			/** Entwürfe erscheinen nur in `npm run dev`, nicht im Build. */
			draft: z.boolean().default(false),
		}),
});

export const collections = { blog };
