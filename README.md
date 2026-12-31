# IndiQuant — marketing site

The public marketing site at **[indiquantresearch.in](https://indiquantresearch.in)**.

This is **not** the participant portal. Contributors download datasets, build models and
submit predictions on `platform-frontend/`, which deploys separately to
`platform.indiquantresearch.in`. This repository explains the platform and sends people
there; the two swapped roles early on and the names never caught up.

## Stack

- **TanStack Start** (React 19, file-based routing in `src/routes/`) on **Vite 8**
- **`src/components/night/`** holds every page and graphic, with one stylesheet,
  `night.css` (class prefixes are per component, because the sheet is global). The
  graphics are plain WebGL 2 with no 3D library; each falls back to a still frame when
  the visitor asks for reduced motion
- **bun** as the package manager

## Commands

```bash
bun install
bun run dev          # local dev server
bun run test         # node --test over src/**/*.test.ts
bun run lint         # eslint
bun run format       # prettier --write
bun run build        # SSR build (nitro)
bun run build:pages  # static build for GitHub Pages
```

## Deploy

Pushing to `main` triggers `.github/workflows/deploy-pages.yml`, which runs
`bun run build:pages` and publishes `dist/client` to GitHub Pages. The custom domain
comes from `public/CNAME`.

`build:pages` sets `GITHUB_PAGES=true`, which disables nitro and turns on prerendering
with `crawlLinks` and **`failOnError`**, then runs `scripts/write-sitemap.mjs`, which
lists every prerendered page that is not `noindex` — a broken link or a missing asset fails the
build rather than shipping quietly. Run it locally before pushing anything that adds a
route or a file under `public/`.

## Layout

```
src/routes/            one file per address; the head tags live here
src/components/night/  the pages and their graphics
src/lib/               facts used in more than one place (schedule, entities, links, head tags)
public/                served as is: icons, social card, robots.txt, CNAME, 404 page
scripts/               the sitemap writer
archive/               the 2025 static site, kept for reference; not built or served
```

## Search

- Each indexable route passes `pageHead()` a path, breadcrumb name, title and description.
  It returns the canonical link, social tags and breadcrumb data.
- `__root.tsx` holds the Organization and WebSite data.
- The sitemap is written from the built pages, so a new route appears in it on its own.
  Forwarding pages are `noindex` and stay out.
- Google Search Console ownership is proved by the `google-site-verification` TXT record in DNS, not by a file. Do not remove that record.

## Conventions

- **External links** always use `target="_blank" rel="noopener noreferrer"`.
- The site is **permanently dark**. There is no theme toggle.
- Motion respects `prefers-reduced-motion`: every graphic draws one still frame.
- **The closing clock** and the NSE holiday list are in `src/lib/schedule.ts`; entity
  names and addresses in `src/lib/entities.ts`; the contact address in
  `src/lib/contact.ts`.
- **Head tags come from `pageHead()`** in `src/lib/seo.ts`: absolute, trailing-slash
  canonical and `og:url`, and each route's own title and description.
- **`public/og-image.jpg`** is a 1200 by 630 capture of the home page hero.
- **The logo** is drawn once in `Header.jsx` and once in `Footer.jsx`. Do not redraw it.

See `CLAUDE.md` for the architectural guardrails — chiefly that this layer renders
backend-supplied state and never becomes a second source of truth.
