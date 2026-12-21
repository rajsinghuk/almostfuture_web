import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per episode in src/content/episodes/. The body is the cleaned,
// speaker-labelled transcript. Page recipe: 05-marketing/ai-search-and-transcripts.md in the brain.
const episodes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/episodes' }),
  schema: z.object({
    number: z.number().int(),
    title: z.string(),
    // One buyer question per episode: the page's H1 and the question AI search should match.
    question: z.string(),
    // The direct answer, 2 to 4 sentences, in the hosts' voice.
    answer: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    durationMinutes: z.number().optional(),
    youtubeId: z.string().optional(),
    audioUrl: z.string().url().optional(),
    // Draft episodes build only in `npm run dev` (or with SHOW_DRAFTS=1), never in production.
    draft: z.boolean().default(false),
    topics: z
      .array(
        z.object({
          title: z.string(),
          raj: z.string().describe("Raj's engineering read"),
          tez: z.string().describe("Tez's entrepreneurial read"),
          blastRadius: z.string().optional().describe('What it means for partners, parents, kids, society'),
          call: z.object({ raj: z.enum(['Hype', 'Here']), tez: z.enum(['Hype', 'Here']) }).optional(),
        }),
      )
      .default([]),
    faqs: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    sources: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { episodes };
