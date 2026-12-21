import type { APIRoute } from 'astro';
import { showData } from '../data/feed';

export const GET: APIRoute = async () => {
  const d = await showData();
  const parts = [
    `# ${d.name}: ${d.tagline}`,
    `> ${d.description}`,
    `## Hosts\n\n${d.hosts.map((h) => `- **${h.name}**, ${h.role.toLowerCase()} (${h.city}). ${h.bio} On the show: ${h.brings}`).join('\n')}`,
    `## Format\n\n${d.format.map((f) => `- ${f}`).join('\n')}`,
    `## Audience\n\n${d.audience}`,
    `## Questions\n\n${d.faqs.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}`,
    `## Episodes\n\n${d.episodes.length ? '' : 'No episodes yet. Episode one is published on 1 May 2027.'}`,
    ...d.episodes.map((e) => [
      `### ${e.number}. ${e.title}`,
      `URL: ${e.url}\nPublished: ${e.date}`,
      `**${e.question}**\n\n${e.answer}`,
      ...e.topics.map((t) => `#### ${t.title}\n\n- Raj (engineering read): ${t.raj}\n- Tez (entrepreneurial read): ${t.tez}${t.blastRadius ? `\n- Blast radius: ${t.blastRadius}` : ''}${t.call ? `\n- Hype or Here: Raj ${t.call.raj}, Tez ${t.call.tez}` : ''}`),
      e.sources.length ? `#### Sources\n\n${e.sources.map((s) => `- [${s.label}](${s.url})`).join('\n')}` : '',
      `#### Transcript\n\n${e.transcript}`,
    ].filter(Boolean).join('\n\n')),
  ];
  return new Response(parts.join('\n\n') + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
