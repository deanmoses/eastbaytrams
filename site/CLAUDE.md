# The website

The source of eastbaytrams.org. For now it is one page, the campaign's front door. A push to `main` publishes it, as "Publishing" below explains.

## Plain HTML and CSS

The site is hand-written HTML and CSS with no framework, no JavaScript and no build of its pages. The owner chose this on 26 December 2026 for a one-page site, on the principle of not building what is not yet needed.

The site is expected to grow. The agreed next step, when it does, is SvelteKit with its static adapter, which builds every page to plain files. Move to it when hand-written pages start to hurt, which means when a header, footer or other block has to be kept the same in several files. Don't add a framework, a template system or a script that assembles pages before then, and don't move without asking the owner.

## What is here

- `public/` — the whole site. This folder is what gets published, and nothing outside it is. Links between its files are relative, so the pages also work under the local server, which serves them at `/site/public/`.
- `public/index.html`, `public/style.css` — the page and its one stylesheet, written by hand.
- `public/404.html` — what any address with no file answers. It can be asked for at any depth, so its links start at the root, `/`, and it looks unstyled under the local server.
- `wrangler.jsonc` — the config of the Cloudflare Worker that serves `public/`.
- `public/built/` — copies of shared assets from the rest of the repo, made by `build.py`. Never edit them by hand.
- `build.py` — refreshes `public/built/`. It needs Python 3 and only the standard library.

`public/built/` holds:

- `colors.css` — every color in `style/colors.tokens.json` as a CSS variable. The token `{color.livery.bay-teal}` becomes `--color-livery-bay-teal`.
- `Northbrae-*.woff2` — the campaign typeface, from `fonts/northbrae/fonts/`.
- `tram-*.svg` — the tram drawings, from `models/tram_car/drawings/`.

Run `python3 site/build.py` after any change to the colors, the font or the tram, and commit the result. A change to the page or stylesheet needs no build.

## Rules

- **Colors.** Never write a color value in the HTML or CSS. Use a variable from `built/colors.css`. A new color goes in `style/colors.tokens.json` first, then run the build.
- **The tram.** Show it only with the drawings in `built/`. Never redraw it for the site.
- **Copy.** Every fact on the page comes from `docs/facts/`, in wording those files support. Read their "Say" and "Do not say" lines before writing about the ferry, bus rapid transit or Hopkins Street.
- **No third-party requests.** The page loads nothing from another host: no web fonts, analytics or scripts. Body text uses serif fonts already on the reader's device.
- **No contact details.** The domain has no mail service, and the repo is public.

## How the page is made

- **Masthead.** It follows the lettering dress in `.claude/rules/visual-style.md`: green Northbrae Bold with a khaki outline at 78% line height, a row of brick squares, and a gold band outside a thin green line.
- **The tram picture.** Each drawing file holds a front and a side view. The `<img>` crops to the side view with an SVG view in its address, `#svgView(viewBox(430,280,1100,326))`, and the stylesheet sets the image's `aspect-ratio` to the same 1100 by 326. Change the two together: if they differ, the front view shows at the edge.
- **Livery.** The page shows the Bow-tie livery. Which livery leads the campaign is still undecided, as `models/tram_car/CLAUDE.md` says, so this is a placeholder choice.
- **Light only.** The page has no dark mode. It is meant to look like printed paper.

## Publishing

The site is served by a Cloudflare Worker named `eastbaytrams-site`, in the campaign's own account. It has no code: Cloudflare serves the files in `public/` as they are. `wrangler.jsonc` is its whole config.

- **A push to `main` publishes.** `.github/workflows/deploy.yml` runs when anything under `site/` changes: it runs `scripts/check.sh`, then `wrangler deploy`. Never deploy by hand, and never change the Worker in the Cloudflare dashboard.
- **The free plan is enough,** and the site must stay within it. Requests for static files are free and unlimited. The limits are 20,000 files and 25 MiB a file. Adding code to the Worker would bring a daily request limit, so ask the owner first.
- **One address.** The Worker answers only at `eastbaytrams.org`. Its `workers.dev` address and per-version preview addresses are off. `www.eastbaytrams.org` is not set up.
- **The domain** is attached as a custom domain in `wrangler.jsonc`, which has Cloudflare make the DNS record and certificate. So `infra/` holds no record for the bare domain, and must not gain one.
- **Wrangler's version** is pinned in the deploy workflow. Raise it there on purpose, never to `latest`.
- **Wrangler, not Cloudflare's newer `cf` CLI,** because `cf` is configured by a TypeScript file and this repo has no Node project. Revisit this when the site moves to SvelteKit.
- **The token.** The workflow reads the repository secret `CLOUDFLARE_API_TOKEN`: an account API token of the campaign's account, made from the "Edit Cloudflare Workers" template and limited to that account and the eastbaytrams.org zone. It is a different token from the one in `infra/.env`. Only the owner makes it or sets the secret. Never print or handle its value.
- **Undoing a bad publish:** revert the commit and push. The push publishes the previous state.

## Looking at it

Start the `pages` server from `.claude/launch.json`, which serves the repo root, and open `/site/public/index.html`. Check it at phone width as well as on a wide screen. After a push, look at https://eastbaytrams.org itself.

## Known weak points

- The dates for the University & Ferries line (1891, 1903, 1937) rest on a single web page, as `docs/facts/bay-area-history.md` warns. The page uses them. Replace or confirm them when a second source is found.
- "More is coming" promises posters, maps and ways to help. None exists on the site yet.
