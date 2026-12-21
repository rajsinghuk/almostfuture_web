// Everything the site says about the show, in one place.
// Source of truth: the Almost Future brain (brain_almostfuture). Keep the two in step.

export const site = {
  name: 'Almost Future',
  tagline: 'Always almost there.',
  url: 'https://almostfuturepodcast.com',
  // Pre-launch: the show is private until launch day (guardrails). Keep false until then,
  // and remove the X-Robots-Tag line in public/_headers on the same day.
  indexable: false,
  launch: '2027-05-01',
  launchLabel: '1 May 2027',
  title: 'Almost Future: the weekly podcast on tech, AI and the future',
  description:
    'Almost Future is a weekly podcast where an engineer and an entrepreneur talk through the week in tech and AI, and what it means for your business and the people you care about. Always almost there.',
  oneLiner:
    'Two friends who build tech for a living talk through the week in AI and tech, and always come back to what it means for your business and your family.',
  language: 'en-GB',
  cadence: 'Weekly',
  lengthMinutes: 45,
  keywords: ['AI podcast', 'tech news podcast', 'AI for business leaders', 'future of work', 'AI and family', 'cybersecurity', 'business podcast UK Canada'],
};

export const socials = [
  { name: 'YouTube', handle: '@almostfuturepodcast', href: 'https://www.youtube.com/@almostfuturepodcast', icon: 'youtube' },
  { name: 'Instagram', handle: '@almostfuturepodcast', href: 'https://www.instagram.com/almostfuturepodcast', icon: 'instagram' },
  { name: 'TikTok', handle: '@almostfuturepodcast', href: 'https://www.tiktok.com/@almostfuturepodcast', icon: 'tiktok' },
  { name: 'X', handle: '@almostfuturepod', href: 'https://x.com/almostfuturepod', icon: 'x' },
] as const;

// Podcast apps: fill in once the show has an RSS host and is listed (open question in the brain).
export const listen: { name: string; href: string }[] = [
  // { name: 'Apple Podcasts', href: 'https://podcasts.apple.com/...' },
  // { name: 'Spotify', href: 'https://open.spotify.com/show/...' },
];

// Host bios. DRAFT WORDING: guardrails say host bios use only wording each host has approved.
// Raj and Tez must sign these off before launch. Never name either host's employer here.
export const hosts = [
  {
    id: 'raj',
    name: 'Raj Singh',
    short: 'Raj',
    role: 'The engineering voice',
    city: 'Toronto',
    bio: 'Engineer turned CEO who has run businesses in the UK, Ireland and Canada. Writing code since sixteen and still hands-on with data, product and AI agents.',
    brings: 'How it actually works, what is real and what is hype, and what it takes to build or break.',
    links: [
      { label: 'rajsingh.co.uk', href: 'https://www.rajsingh.co.uk' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajsinghuk' },
    ],
  },
  {
    id: 'tez',
    name: 'Tez Chiu',
    short: 'Tez',
    role: 'The entrepreneurial voice',
    city: 'Manchester',
    bio: 'Manchester technology entrepreneur with twenty years of building, and founder of Venture Motion, which builds AI automation and decision engines. Brings the dry British humour.',
    brings: 'Who wins, who loses, where the opportunity is and what a leader should do on Monday.',
    links: [{ label: 'Venture Motion', href: 'https://www.venturemotion.co.uk' }],
  },
] as const;

// Frequently asked questions: shown on the home page and marked up as FAQPage for search and AI answers.
export const faqs = [
  {
    q: 'What is Almost Future?',
    a: 'Almost Future is a weekly podcast on tech, AI and the future. Raj Singh, an engineer, and Tez Chiu, an entrepreneur, talk through the week\'s biggest stories and what they mean for business and for the people listeners care about.',
  },
  {
    q: 'Who is the podcast for?',
    a: 'Senior business leaders with influence, not only the C-suite: people who want to grow, who worry about the future of their business, and who worry about what technology is doing to their partners, parents, kids and society.',
  },
  {
    q: 'What does "Always almost there" mean?',
    a: 'We reach the future and immediately start talking about the next one. The progress bar in our logo is stuck at 97% for the same reason: the future is always almost here.',
  },
  {
    q: 'How long is an episode and when does it come out?',
    a: 'Episodes run about 45 minutes and come out weekly, within a day or two of recording, so the news is still news.',
  },
  {
    q: 'When does the show launch?',
    a: 'The first episode is out on 1 May 2027. Join the list and we will tell you the moment it lands.',
  },
  {
    q: 'Can AI assistants read the show?',
    a: 'Yes. Every episode has a full transcript, and the site has an llms.txt file and an MCP server at almostfuturepodcast.com/mcp so assistants such as Claude and ChatGPT can look up episodes and quote them accurately.',
  },
];
