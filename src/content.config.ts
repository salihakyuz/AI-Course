import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

// Zenginleştirilmiş dersler. Dosya yolu dersin adresidir: transformer/2.mdx -> /dersler/transformer/2/
const lessons = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lessons' }),
  schema: z.object({
    title: z.string(),
    minutes: z.number().optional(),
    summary: z.string().optional(),
    cards: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  }),
});

export const collections = { lessons };
