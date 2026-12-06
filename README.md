# Panj Darya — News from the land of five rivers

A trilingual (English, हिन्दी, ਪੰਜਾਬੀ) news website built with Next.js 16 (App Router) and Tailwind CSS 4. It pulls live headlines from public RSS feeds of Indian and international newsrooms, refreshes every five minutes, and links every story back to its publisher.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000  (redirects to /en, /hi or /pa)
npm test           # parser, ranking, newsroom and formatting unit tests (Vitest)
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL` (see `.env.example`) in production so canonical URLs, the sitemap, RSS and JSON-LD use your domain.

## What's where

| Path | Purpose |
| --- | --- |
| `lib/feeds.ts` | Feed list per language and section (edit here to add/remove sources) |
| `lib/parse.ts` | RSS parsing, image extraction, summaries, slugs/ids |
| `lib/news.ts` | Fetching with ISR caching (`revalidate: 300`) + in-process memo |
| `lib/rank.ts` | Trending (stories most newsrooms cover), search, related stories |
| `lib/i18n.ts` | Languages, sections and all UI copy in en / hi / pa |
| `app/[lang]/…` | Home, section pages, story pages (`/news/[slug]`), search, RSS |
| `app/api/live` | JSON feed polled by the breaking ticker and live panel every 2 min |
| `proxy.ts` | Sends `/` to the reader's language (saved choice, then Accept-Language) |
| `lib/newsroom/` | Publishing: validation, story store, editor sign-in, translated form copy |
| `app/[lang]/newsroom` | The publish desk (sign in, write, choose section, publish, delete) |
| `app/media/[file]` | Serves photos uploaded from the newsroom |
| `components/ui/marquee.tsx` | Ticker marquee from 21st.dev (kevingirelli/marquee) |

## Publishing your own stories

Editors can publish their own reporting at `/en/newsroom` (or `/hi/…`, `/pa/…`). The **Publish news** link sits in the top bar and the footer.

1. Set `EDITOR_PASSWORD` (10+ characters) and `SESSION_SECRET` (32+ random characters) in `.env.local`, then restart. Without them, publishing stays off.
2. Sign in with the password, pick the story's language and section, and write the headline, summary, story and reporter name. A photo is optional: upload a JPG, PNG or WebP (up to 3 MB), or paste an `https://` link.
3. **Publish story** puts it on that language's front page in the **From our newsroom** band, in its section, in the breaking ticker, the Latest feed, search, RSS and the sitemap. The story page shows the full text.
4. Stories published from the newsroom are listed under the form, where they can be deleted.

Stories are saved in `data/newsroom.json` and photos in `data/uploads/` (git-ignored; set `NEWSROOM_DATA_DIR` to move them). This file store suits one server (a VPS or `next start`). On serverless hosts such as Vercel the disk is neither shared nor kept, so swap `lib/newsroom/store.ts` for a database there. Five wrong passwords from one address lock sign-in for 15 minutes.

## Notes

- Story pages show the publisher's headline, summary and image, with a prominent link to the full report; full articles are not copied.
- Feeds sometimes rate-limit or change. A failed feed is logged and skipped; the section still renders from the other sources.
- Caching uses the previous (non–Cache Components) model on purpose: time-based ISR fits feeds that change every few minutes.
