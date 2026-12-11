# joshuaedo.com (v5)

The source for [joshuaedo.com](https://joshuaedo.com), a personal portfolio built with Astro and edited through Keystatic. It's a static site with a visual editor, page transitions, a tap-through year-in-review story and a few small canvas effects.

You're welcome to read it, learn from it and borrow ideas. If you build your own site from it, please replace the words, images, resume files and branding with your own. Those belong to Joshua and aren't part of what's on offer here.

## Stack

- [Astro 7](https://astro.build), static output, deployed with the `@astrojs/vercel` adapter
- [Keystatic](https://keystatic.com) for editing content (local files, or GitHub-backed in production)
- React 19 (only for the Keystatic admin)
- GSAP + ScrollTrigger and Lenis for motion and smooth scrolling
- Vercel Web Analytics and Speed Insights
- Fonts from Fontsource: Instrument Serif, Instrument Sans, IBM Plex Mono

## Getting started

You need Node 26 (see `.nvmrc`).

```bash
git clone https://github.com/joshuaedo/portfolio-v5-astro.git
cd portfolio-v5-astro
nvm use            # or install Node 26 another way
npm install
npm run dev        # http://localhost:4321
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server. The editor at `/keystatic` runs in GitHub mode, so it needs the env vars below. |
| `npm run edit` | Dev server with Keystatic in local mode. No sign-in; saves go straight to the files in `src/content/`. Start here. |
| `npm run build` | Production build into `.vercel/output/` |
| `npm run preview` | Serves the production build |

## Editing content

All the words and most of the images are plain YAML in `src/content/`. You can edit those by hand, but the editor is nicer:

1. Run `npm run edit`.
2. Open http://localhost:4321/keystatic.
3. Pick a page or project, change it, press **Save**.
4. Refresh the site in another tab to see it.

![Editor dashboard](docs/editor/1-dashboard.png)

**Pages** are single pages (Home, the three discipline pages, About, Wrapped, Work with me, Archive). **Work** is the collection of projects and case studies. **Site settings** holds the name, email, social links and the link-preview image.

![Editing a page](docs/editor/2-edit-a-page.png)

Each field maps to one piece of text on the page, in roughly the order it appears. Lists have an **Add** button, a bin icon per row, and a drag handle for reordering.

### The Wrapped story

`/wrapped` is a full-screen story you tap or swipe through, styled after Spotify Wrapped. It's exactly one viewport tall with no footer.

![Wrapped slides in the editor](docs/editor/3-about-slides.png)

Slides live in the **Wrapped** singleton under **Slides, in order**. Each slide has a type, a small label, a headline, body text (blank lines become paragraphs) and a background tone (dark, violet or lilac). The types:

| Type | What it shows |
|---|---|
| Text | Label, headline and body |
| Football | Text plus a portrait photo from the Football section further down the form |
| Running | Text, a stat row and a route line drawn from `src/data/run.json` |
| Loaded fries | Text plus a sortable score table from the Food section |
| Music | Text plus a stack of share cards from the Music section (tap to flick through) |
| Numbers | A grid of big figures. Write each item as `value \| label`, for example `62,954 \| minutes of music` |
| List | A two-column list, one line per item |

Controls: tap the right side or press → to go forward, tap the left side or press ← to go back, swipe on touch, press space or hold to pause. Text slides advance after 8.5 seconds; the heavier ones get 15. You can deep-link a slide with its hash, for example `/wrapped#s-run`.

![Uploading a photo](docs/editor/4-football-photo.png)
![Uploading the music cards](docs/editor/5-wrapped-cards.png)

### Projects

![A project in the editor](docs/editor/6-a-project.png)

Every project has a discipline, an order within that discipline, and two switches. **Featured** shows it large and on the home page. **Hidden (archived)** keeps the entry but takes it off the site.

### Image sizes that work well

| Where | Shape | Size |
|---|---|---|
| Wrapped photo slide | Portrait 4:5 | 1200 × 1500 px or larger |
| Music share cards | 9:16 | 1080 × 1920 px |
| Project screenshots | 16:10 or 16:9 | 1600 px wide |
| Link preview | 1.91:1 | 1200 × 630 px |

Keep images under about 600 KB. WebP at quality 80 is a good default.

## Project structure

```
src/
  content/pages/      one YAML file per page (edited in Keystatic)
  content/projects/   one YAML file per project
  components/         Header, Footer, project rows and so on
  layouts/Base.astro  the shell: head, page transition sheet, header, footer
  lib/content.ts      content loaders and the order of the three disciplines
  pages/              routes
  scripts/main.ts     page transitions, first-load sheet, Lenis, nav state
  scripts/effects.ts  story player, static dissolve, survey grid, linework, sortable tables
  scripts/hero.ts     the home hero
  styles/global.css   every style, with design tokens at the top
  data/run.json       route data for the running slide
public/
  images/             site images
  resume/             resume PDFs and preview images
keystatic.config.ts   editor schema (every form field lives here)
astro.config.mjs      integrations, adapter and redirects
```

## How a few things work

**Page transitions.** A violet sheet (`.pt` in `Base.astro`) persists across navigations with `transition:persist`. On `astro:before-preparation` it slides up and shows the next page's name, the browser's own view transition is skipped, and on `astro:page-load` it lifts away while the new page fades in. On a first visit or a direct URL load, an inline script in the head adds `pt-boot` so the sheet starts covered and lifts as soon as the page is ready. A CSS failsafe hides it after 4 seconds if JavaScript never runs, and it's skipped entirely with `prefers-reduced-motion`.

**Redirects.** `/resume` redirects to `/work-with-me` through `redirects` in `astro.config.mjs`. On Vercel that becomes a 301 in the build config. The resume PDFs still live under `/resume/` in `public/`.

**Work with me.** The enquiry button links out to a Google Form. Paste the form's share link into the **Work with me** page in the editor; the card hides itself while the field is empty.

## Deploying your own copy

1. Push the project to your own GitHub repository.
2. In Vercel, import it. The Astro preset is detected; leave build settings on their defaults and set Node.js to 26.x.
3. Change `REPO` at the top of `keystatic.config.ts` to `your-name/your-repo`.
4. For the online editor, run `npm run dev` once, open `/keystatic` and follow Keystatic's prompt to create a GitHub App. It writes four values to `.env`. Add the callback URL `https://your-domain/api/keystatic/github/oauth/callback` to the app, install it on your repo, and copy the four values into Vercel's environment variables:

   ```
   KEYSTATIC_GITHUB_CLIENT_ID
   KEYSTATIC_GITHUB_CLIENT_SECRET
   KEYSTATIC_SECRET
   PUBLIC_KEYSTATIC_GITHUB_APP_SLUG
   ```

5. Redeploy. Saves at `your-domain/keystatic` now commit to the repo and trigger a new deploy.

`.env` is git-ignored. Don't commit it. `.env.example` lists the variables.

## Notes

- `/keystatic` and `/api/` are disallowed in `public/robots.txt`.
- `package.json` pins a few transitive dependencies under `overrides` to keep `npm audit` clean.

## Licence

The code is free to learn from and adapt. The written content, photos, resume files, the "Josh." mark and anything else personal are © Joshua Edo and not licensed for reuse.
