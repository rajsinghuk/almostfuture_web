import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../data/site';
import { getEpisodes, episodePath } from '../data/episodes';

// Site feed of episode pages. The podcast-app audio feed comes from the podcast host once chosen.
export async function GET(context: APIContext) {
  const eps = (await getEpisodes()).filter((e) => !e.data.draft);
  return rss({
    title: `${site.name} podcast`,
    description: site.description,
    site: context.site!,
    customData: `<language>en-gb</language>`,
    items: eps.map((e) => ({
      title: `${e.data.number}. ${e.data.title}`,
      description: `${e.data.question} ${e.data.answer}`,
      pubDate: e.data.date,
      link: episodePath(e),
      categories: e.data.tags,
    })),
  });
}
