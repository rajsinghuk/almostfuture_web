import type { APIRoute } from 'astro';
import { site, hosts, socials } from '../data/site';
import { getEpisodes, episodePath, formatDate } from '../data/episodes';

export const GET: APIRoute = async () => {
  const eps = (await getEpisodes()).filter((e) => !e.data.draft);
  const u = (p: string) => new URL(p, site.url).href;
  const body = `# ${site.name}

> ${site.description}

${site.name} ("${site.tagline}") is a weekly podcast, about ${site.lengthMinutes} minutes an episode, hosted by ${hosts.map((h) => `${h.name} (${h.role.toLowerCase().replace('the ', '')}, ${h.city})`).join(' and ')}. Each episode talks through three or four of the week's stories in tech, AI and cybersecurity and what they mean for business leaders and the people around them. First episode: ${site.launchLabel}.

Every episode page leads with the question it answers and a short answer, then each topic with both hosts' reads, the full transcript and linked sources.

## Pages

- [Home](${u('/')}): the show in one scroll
- [About](${u('/about/')}): hosts, format, audience
- [Episodes](${u('/episodes/')}): all episodes
- [For AI assistants](${u('/ai/')}): MCP server and machine-readable files

## Episodes

${eps.length ? eps.map((e) => `- [${e.data.number}. ${e.data.title}](${u(episodePath(e))}): ${e.data.question} (${formatDate(e.data.date)})`).join('\n') : `- None yet. Episode one is published on ${site.launchLabel}.`}

## Machine access

- MCP server (Streamable HTTP, read-only, no auth): ${u('/mcp')}
- All episodes with transcripts as Markdown: ${u('/llms-full.txt')}
- All episodes as JSON: ${u('/api/show.json')}
- RSS: ${u('/rss.xml')}

## Optional

${socials.map((s) => `- [${s.name} ${s.handle}](${s.href})`).join('\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
