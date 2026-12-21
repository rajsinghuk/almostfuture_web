import { site, hosts, socials, faqs } from './site';
import { getEpisodes, episodePath, plainTranscript, formatDate } from './episodes';

/** One JSON document with everything about the show. Served at /api/show.json and read by the MCP server. */
export async function showData() {
  const eps = (await getEpisodes()).filter((e) => !e.data.draft);
  return {
    name: site.name,
    tagline: site.tagline,
    url: site.url,
    description: site.description,
    oneLiner: site.oneLiner,
    cadence: site.cadence,
    lengthMinutes: site.lengthMinutes,
    launch: site.launch,
    hosts: hosts.map((h) => ({ name: h.name, role: h.role, city: h.city, bio: h.bio, brings: h.brings, links: h.links })),
    format: [
      'Cold open: one headline and a raw reaction.',
      'Three or four stories, never seven.',
      "Each story gets Raj's engineering read (how it works, real or hype) and Tez's entrepreneurial read (who wins, who loses, what to do).",
      'Every story comes back to the blast radius: business, partners, elderly parents, kids and society.',
      'Sometimes a one-word Hype or Here call from each host.',
    ],
    audience: 'Senior business leaders with influence who worry about their business and about what technology is doing to the people they love.',
    follow: socials.map((s) => ({ network: s.name, handle: s.handle, url: s.href })),
    subscribe: `${site.url}/#newsletter`,
    faqs,
    episodes: eps.map((e) => ({
      number: e.data.number,
      id: e.id,
      title: e.data.title,
      question: e.data.question,
      answer: e.data.answer,
      summary: e.data.summary,
      date: e.data.date.toISOString().slice(0, 10),
      url: new URL(episodePath(e), site.url).href,
      durationMinutes: e.data.durationMinutes ?? null,
      youtube: e.data.youtubeId ? `https://www.youtube.com/watch?v=${e.data.youtubeId}` : null,
      topics: e.data.topics,
      faqs: e.data.faqs,
      sources: e.data.sources,
      tags: e.data.tags,
      transcript: plainTranscript(e),
    })),
  };
}

export { formatDate };
