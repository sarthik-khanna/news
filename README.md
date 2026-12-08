# Taran Updates — News from the land of five rivers

A trilingual (English, हिन्दी, ਪੰਜਾਬੀ) news website built with Next.js 16 (App Router) and Tailwind CSS 4. It pulls live headlines from the English RSS feeds of Indian and international newsrooms, refreshes every five minutes, and links every story back to its publisher. The Hindi and Punjabi editions show those same stories, machine-translated. One admin can publish the site's own stories, in any of the three languages, from a dashboard backed by Neon Postgres.

## Run it

This project uses **pnpm** (pinned in `package.json` → `packageManager`).

```bash
pnpm install
cp .env.example .env.local   # then fill it in (see "Admin dashboard")
pnpm db:setup                # create the Neon tables and the admin account
pnpm dev                     # http://localhost:3000  (English at /, Hindi at /hi, Punjabi at /pa)
pnpm test                    # parser, ranking, admin and store unit tests (Vitest)
pnpm build && pnpm start
```

Set `NEXT_PUBLIC_SITE_URL` in production so canonical URLs, the sitemap, RSS and JSON-LD use your domain. The public site works without a database (feeds only); the admin dashboard needs one.

## Hindi and Punjabi

There is one set of news in three editions. `/`, `/hi` and `/pa` carry the same stories at the same addresses, so pressing हिन्दी or ਪੰਜਾਬੀ on a story shows that story translated. Feed stories are English; a story from the dashboard is in whichever language it was written in, shown as written in that edition and translated in the other two (a Punjabi story is translated from Punjabi into English and into Hindi).

- Pages choose their stories from the originals, then translate only what they show (headlines on lists; summary and full text on the story page). Text already in the page's language is never sent.
- Translations are saved in the `translations` table, so each piece of text is translated once per language. Run `pnpm db:setup` on any database that does not have the table yet, or that was set up before English became a translation target (the table's language check gains `en`). Without a database, translations are kept in memory only.
- The translator is Google's free endpoint (`lib/translate/google.ts`). It needs no key, but it is unofficial: it can rate-limit or change without notice. If it fails, the page shows the original text and tries again later. To use a paid service, replace `requestTranslations` in that file.
- Story text goes to Google to be translated, as do Hindi or Punjabi search words (those are not saved).
- A search typed in Hindi or Punjabi matches the words as typed (finding stories written in that language) and their English translation (finding the English stories).
- Each story page's `<head>` is in the page's language: title, description, Open Graph (with `og:locale` and the other two editions as `og:locale:alternate`), Twitter card, and `hreflang` links to all three editions plus `x-default` (English).
- Each edition is cached separately for five minutes, so a list page in one language can be one refresh behind another.
- The table grows with the news. To trim it: `DELETE FROM translations WHERE created_at < now() - interval '60 days';` (anything still needed is translated again).

## Sections

Five sections in all three languages: **News**, **Sports**, **Entertainment**, **Technology** (phones, gadgets, AI, apps) and **Digital Play** (gaming and esports). Only feeds that ship a photo with each story are used, and feed stories without a picture are dropped, so every card shows the publisher's real image.

Technology and Digital Play draw on the same tech feeds: Digital Play keeps only the gaming stories (the `GAMING` filter in `lib/feeds.ts`).

The home page uses [Aceternity UI](https://ui.aceternity.com) components: News on a [Bento Grid](https://ui.aceternity.com/components/bento-grid), Entertainment on [Focus Cards](https://ui.aceternity.com/components/focus-cards) and Digital Play on the [Card Hover Effect](https://ui.aceternity.com/components/card-hover-effect); Technology is a row of four picture cards. Section pages open with the same bento. The admin sign-in uses [Background Beams](https://ui.aceternity.com/components/background-beams) and the inputs from the [Signup Form](https://ui.aceternity.com/components/signup-form).

## What's where

| Path | Purpose |
| --- | --- |
| `lib/feeds.ts` | English feed list per section (edit here to add/remove sources) |
| `lib/translate/` | Translation between the editions: the translator call, the saved translations and localising stories |
| `lib/parse.ts` | RSS parsing, image extraction, summaries, slugs/ids |
| `lib/news.ts` | Fetching with ISR caching (`revalidate: 300`) + in-process memo |
| `lib/rank.ts` | Trending (stories most newsrooms cover), search, related stories |
| `lib/i18n.ts` | Languages, sections and all UI copy in en / hi / pa |
| `app/[lang]/…` | Home, section pages, story pages (`/news/[slug]`), search, RSS |
| `app/api/live` | JSON feed polled by the breaking ticker and live panel every 2 min |
| `proxy.ts` | Serves English without a prefix (`/`, `/sports`; old `/en/…` links redirect), and sends Hindi/Punjabi readers from `/` to `/hi` or `/pa` |
| `db/schema.sql`, `lib/db.ts` | Neon Postgres tables (admins, posts, post_meta, media, translations) and the connection |
| `scripts/db-setup.mts` | `pnpm db:setup`: creates tables, upserts the admin, imports the old `data/` file store once (recorded in `setup_steps`, so deleted stories don't come back) |
| `lib/admin/` | Admin accounts, scrypt password hashing, signed session cookies, dashboard figures |
| `lib/newsroom/` | Story validation, the database store, per-edition meta tags (`meta.ts`), form copy |
| `app/admin` | Admin sign-in (`/admin/login`); the dashboard pages are in `app/admin/(panel)` |
| `components/admin/` | Dashboard sidebar, header, chart, story rows and the delete dialog |
| `app/media/[file]` | Serves photos uploaded from the dashboard (stored in Neon) |
| `components/ui/` | Aceternity UI components, the 21st.dev marquee, and [shadcn/ui](https://ui.shadcn.com) (new-york v4) for the dashboard |

## Admin dashboard

Only the admin can publish. There is no public link to the dashboard: go to **`/admin`** (old `/en/newsroom` links redirect there).

1. Create a [Neon](https://neon.tech) database and put its connection string in `.env.local` as `DATABASE_URL`. Also set `SESSION_SECRET` (32+ random characters), `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Run `pnpm db:setup`. It creates the tables and the admin account (the password is stored as an scrypt hash). Run it again after changing `ADMIN_EMAIL` or `ADMIN_PASSWORD`; a password change signs out open sessions.
3. Sign in at `/admin/login`. The dashboard has three pages, reached from the sidebar:
   - **Overview** (`/admin`): totals, stories this week, stories per language, a weekly publishing chart by language, each section's share, and the latest stories.
   - **Write a story** (`/admin/publish`): pick the language you are writing in (English, हिन्दी or ਪੰਜਾਬੀ) and the section, write the headline, summary, story and reporter name, and add a photo (JPG, PNG or WebP up to 3 MB, or an `https://` link). After publishing, the page shows the story's title, description and address in each edition, as search engines and social apps will see them; publishing translates the story then, so the first readers don't wait.
   - **Published stories** (`/admin/stories`): every story, filterable by section (the sidebar's section links open it filtered). **Edit** (`/admin/stories/<id>/edit`) opens the story in the same form: change its language, section, text, reporter or photo (replace it, or tick *Remove the photo*) and save. The story keeps its id and publish time, so old links still work even if the headline changes, and the other editions are translated again. Below the story, **Search and share text** sets each edition's own meta title and description (what search engines and social apps show), in place of the automatic translated headline and summary; an empty field stays automatic. This text is kept in the `post_meta` table, so run `pnpm db:setup` once to add it. **Delete** asks in a confirmation dialog first.
4. **Publish story** puts it on the front page of all three editions (translated for the two languages it wasn't written in), in its section, the ticker, the Latest feed, search, RSS and the sitemap. Publishing and deleting both take effect on the live site at once: the cached story list (`POSTS_TAG`) and every reader page are refreshed.

Five wrong sign-ins from one address lock sign-in for 15 minutes. Sessions last 8 hours.

## Notes

- Story pages show the publisher's headline, summary and image, with a prominent link to the full report; full articles are not copied.
- Feeds sometimes rate-limit or change. A failed feed is logged and skipped; the section still renders from the other sources.
- Caching uses the previous (non–Cache Components) model on purpose: time-based ISR fits feeds that change every few minutes.
