# almostfuturepodcast.com

The Almost Future podcast website. Astro (static) on Cloudflare Workers with static assets, plus a
small Worker for the two dynamic routes: the MCP server (`/mcp`) and newsletter sign-up (`/api/subscribe`).

Built from the rajsingh.co.uk redevelopment (Astro + GSAP ScrollTrigger + Lenis, lazy canvas, `llms.txt`,
real 404, noindex-until-launch). Brand, copy and rules come from the Almost Future brain
(`brain_almostfuture`): colours and type from `_brand/letterhead/SKILL.md`, the mark from
`_assets/almost-future-heads-mic.svg`, voice from `01-show/tone-and-style.md`, and the episode page
recipe from `05-marketing/ai-search-and-transcripts.md`.

## Run it

    npm install
    npm run dev          # http://localhost:4321 (pages only; draft episodes show here)
    npm run preview      # production build + the Worker, at http://localhost:8787 (MCP and sign-up work)

`npm run brand` rebuilds the favicon, app icons and share card (`public/og.jpg`) from the SVG mark.
It needs Google Chrome and macOS `sips`.

## Deploy (not done yet: nothing has been created on Cloudflare)

1. `npx wrangler logout && npx wrangler login`, signing in to the **Almost Future** Cloudflare account
   (the one that holds almostfuturepodcast.com, not rajsingh.co.uk's).
2. Newsletter storage: `npx wrangler kv namespace create SUBSCRIBERS`, then paste the id into
   `wrangler.jsonc` (the commented `kv_namespaces` line). Optional: `npx wrangler secret put BUTTONDOWN_API_KEY`
   to also send sign-ups to Buttondown. Without either, the form answers "Sign-ups open soon".
3. `npm run deploy` (creates the Worker `almostfuture-web` and attaches almostfuturepodcast.com and www
   as custom domains; www redirects to the bare domain).
4. `npx wrangler secret put PREVIEW_PASSWORD` straight after the first deploy (or before, once the Worker exists).

Or connect the Git repo in Workers & Pages (Workers Builds): build command `npm run build`, deploy command `npx wrangler deploy`.

## Private preview (now)

While `PREVIEW` is `"on"` in `wrangler.jsonc` (the default), the Worker (`worker/gate.ts`) puts a password page in front
of every URL, serves a `robots.txt` that disallows everything, and adds `X-Robots-Tag: noindex` to every
response. The password is remembered in a cookie for 30 days; `/__logout` signs out. Changing the password
signs everyone out. If the secret isn't set yet, nobody gets in, so deploying first is safe. The MCP server accepts the password as `Authorization: Bearer <password>`.
For local testing put `PREVIEW_PASSWORD=...` in `.dev.vars` (git-ignored).

    npx wrangler secret put PREVIEW_PASSWORD     # set or change it
    # at launch: set "PREVIEW": "off" in wrangler.jsonc and deploy

## Launch day (1 May 2027)

The show is private until launch (brain guardrails), so the site ships with `noindex`.
- `src/data/site.ts`: set `indexable: true`.
- `public/_headers`: delete the `X-Robots-Tag` line.
- Fill in `listen` (Apple Podcasts, Spotify) in `src/data/site.ts` once the RSS host is chosen.
- Host bios in `src/data/site.ts` are **draft wording**: Raj and Tez must approve them first.

Export the waiting list with `npx wrangler kv key list --binding SUBSCRIBERS --remote` (keys are `sub:<email>`).

## Add an episode

One Markdown file per episode in `src/content/episodes/`, named `NNN-short-slug.md` (the file name is the URL).
Copy `000-template.md`, set `draft: false`, and fill in:
- `question`: the one buyer question the episode answers (the page's H1 and what AI search should match).
- `answer`: 2 to 4 sentences, the hosts' short answer.
- `topics`: each with Raj's engineering read, Tez's entrepreneurial read, optional blast radius and Hype or Here call.
- `sources`: a link for every fact. `youtubeId`, `audioUrl` when they exist.
- The body is the cleaned, speaker-labelled transcript (`**Raj:** ...`).

The episode page, JSON-LD (PodcastEpisode, FAQPage, BreadcrumbList), RSS, sitemap, `llms.txt`,
`llms-full.txt`, `/api/show.json` and the MCP tools all pick it up on the next build.
Drafts (`draft: true`) only build in `npm run dev` or with `SHOW_DRAFTS=1`.

## Where things live

| Path | What |
|---|---|
| `src/data/site.ts` | Show facts, socials, host bios, FAQs, `indexable` switch |
| `src/pages/index.astro` | The scrollytelling home page (copy and section order) |
| `src/scripts/horizon.ts` | The synthwave horizon canvas (sun, grid, stars) and its per-section scenes |
| `src/scripts/main.ts` | Scroll behaviour: 97% bar, chat bubbles, manifesto, running order, rings, sign-up form |
| `src/styles/global.css` | All styles; brand tokens at the top |
| `src/content.config.ts` | Episode schema |
| `src/pages/llms.txt.ts`, `llms-full.txt.ts`, `api/show.json.ts`, `rss.xml.ts`, `robots.txt.ts` | Machine-readable files |
| `worker/index.ts` | MCP server and newsletter endpoint |
| `wrangler.jsonc` | Cloudflare config |

## Design notes

- Light synthwave: a striped sun, perspective grid and horizon glow drawn on one Canvas 2D layer, loaded
  after first paint, ~30fps on phones, paused in background tabs, a still frame under reduced motion.
  Each section sets a `data-scene` (`dawn`, `cruise`, `horizon`, `sunset`, `dusk`, `glow`, `night`) and the sun
  moves to stay out from under the text.
- The 97% bar is the signature: the reading progress bar at the top stops at 97%, the "Why Almost Future"
  bar fills to 97% and sticks, and the footer carries it on every page. Never 100%.
- Montserrat (display) and Inter (body), self-hosted. Navy `#0B1033`, indigo `#1B0E3A`, plum `#3A1230`,
  orange `#FF7510`, amber `#FFB300`, ember `#FF4D00`.
- Never name either host's employer or that employer's clients. Raj and Tez are listed in that order.

## MCP server

`POST /mcp`, Streamable HTTP, stateless JSON responses, no auth, read-only. Tools: `get_show_info`,
`list_episodes`, `get_episode`, `search_episodes`; resources for each episode and `llms-full.txt`.
Data comes from `/api/show.json`, so it updates with every build. Docs for listeners at `/ai/`.

    claude mcp add --transport http almost-future https://almostfuturepodcast.com/mcp
