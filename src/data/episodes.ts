import { getCollection, type CollectionEntry } from 'astro:content';

export type Episode = CollectionEntry<'episodes'>;

const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

/** Published episodes, newest first. Drafts only appear in dev. */
export async function getEpisodes(): Promise<Episode[]> {
  const all = await getCollection('episodes', ({ data }) => showDrafts || !data.draft);
  return all.sort((a, b) => b.data.number - a.data.number);
}

export const episodePath = (e: Episode) => `/episodes/${e.id}/`;
export const episodeLabel = (e: Episode) => (e.data.number === 0 ? 'Template' : `Episode ${String(e.data.number).padStart(3, '0')}`);

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Plain-text transcript from the Markdown body, for search, MCP and llms-full.txt. */
export const plainTranscript = (e: Episode) =>
  (e.body || '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\r/g, '').trim();
