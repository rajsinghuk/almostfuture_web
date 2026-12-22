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
    "Almost Future is a weekly podcast where two mates who work in tech, Raj Singh and Tez Chiu, talk about what's happening in technology, AI and cybersecurity, and whether the headlines are getting a bit carried away. Always almost there.",
  oneLiner:
    "Two mates who work in tech talk about what's happening in technology, AI and cybersecurity: what's exciting, what's slightly terrifying and who's actually thought it through.",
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
    role: 'The one who wants to know how it actually works',
    city: 'Toronto',
    bio: "Raj has been writing code since he was sixteen and somehow ended up running businesses in the UK, Ireland and Canada. He's still hands-on with data, product and AI agents, mostly because he can't help himself. When someone says a new product will change everything, he wants to know what's actually been built, how it works and whether the claims stand up.",
    brings: 'He\'s also the one most likely to say "hang on, that can\'t be right", and then go and check.',
    links: [
      { label: 'rajsingh.co.uk', href: 'https://www.rajsingh.co.uk' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajsinghuk' },
    ],
  },
  {
    id: 'tez',
    name: 'Tez Chiu',
    short: 'Tez',
    role: 'The one asking whether anyone actually needs it',
    city: 'Manchester',
    bio: "Tez runs Venture Motion, building software, automation and decision-making systems for businesses. He's spent more than two decades solving problems with technology, and occasionally discovering that technology creates entirely new problems of its own. He's interested in what new developments mean for business, everyday life and the world his kids are growing up in.",
    brings: 'He also has a habit of coming up with more ideas than there are hours in the day.',
    links: [{ label: 'Venture Motion', href: 'https://www.venturemotion.co.uk' }],
  },
] as const;

// Frequently asked questions: shown on the home page and marked up as FAQPage for search and AI answers.
export const faqs = [
  {
    q: 'What is Almost Future?',
    a: 'A weekly conversation about technology, AI, cybersecurity and whatever might change the way we live or work, with Raj Singh and Tez Chiu.',
  },
  {
    q: 'Do I need to know technology?',
    a: "Not at all. Curiosity is enough. We'll explain the technical bits without turning it into a university lecture.",
  },
  {
    q: 'Is it just about AI?',
    a: 'No. AI is part of it, but so are cybersecurity, new gadgets, digital life and anything else worth discussing.',
  },
  {
    q: 'Why the name?',
    a: "Because the future's always just around the corner. Has been for years.",
  },
  {
    q: 'When does it launch?',
    a: 'Our first episode is planned for 1 May 2027, with new episodes weekly.',
  },
  {
    q: 'Can AI assistants read the show?',
    a: 'Yes. The site has an llms.txt file and an MCP server at almostfuturepodcast.com/mcp, so assistants such as Claude and ChatGPT can look up episodes and quote them accurately.',
  },
];
