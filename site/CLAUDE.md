# The website

The source of eastbaytrams.org. For now it is one page, the campaign's front door. A push to `main` publishes it, as "Publishing" below explains.

## Plain HTML and CSS

The site is hand-written HTML and CSS with no framework, no JavaScript and no build of its pages. The owner chose this on 26 December 2026 for a one-page site, on the principle of not building what is not yet needed.

The site is expected to grow. The agreed next step, when it does, is SvelteKit with its static adapter, which builds every page to plain files. Move to it when hand-written pages start to hurt, which means when a header, footer or other block has to be kept the same in several files. Don't add a framework, a template system or a script that assembles pages before then, and don't move without asking the owner.

## What is here

- `public/` — the whole site. This folder is what gets published, and nothing outside it is. Links between its files are relative, so the pages also work under the local server, which serves them at `/site/public/`.
- `public/index.html`, `public/style.css` — the page and its one stylesheet, written by hand.
- `public/404.html` — what any address with no file answers. It can be asked for at any depth, so its links start at the root, `/`, and it looks unstyled under the local server.
- `public/_headers` — the security headers Cloudflare adds to every file it serves. It is read by Cloudflare and never served. The local server ignores it.
- `public/robots.txt`, `public/sitemap.xml` — what search engines read first: everyone may index the site, and the list of its pages.
- `wrangler.jsonc` — the config of the Cloudflare Worker that serves `public/`.
- `public/built/` — files made by the two scripts below. Never edit them by hand.
- `build.py` — copies shared assets from the rest of the repo into `public/built/`. It needs Python 3 and only the standard library.
- `art/` — small pages that draw the site's pictures: the icons and the link-preview picture. They are sources, not part of the site.
- `render.py` — photographs the pages in `art/` into `public/built/`. It needs a Mac with Google Chrome.

`public/built/` holds:

- `colors.css` — every color in `style/colors.tokens.json` as a CSS variable. The token `{color.livery.bay-teal}` becomes `--color-livery-bay-teal`.
- `Northbrae-*.woff2` — the campaign typeface, from `fonts/northbrae/fonts/`.
- `tram-*.svg` — the tram drawings, from `models/tram_car/drawings/`.

Run `python3 site/build.py` after any change to the colors, the font or the tram, and commit the result. A change to the page or stylesheet needs no build.

`render.py` adds the pictures:

- `favicon.ico` — the tab icon: 16 px from `art/icon-tiny.html`, 32 and 48 px from `art/icon-small.html`.
- `icon-192.png` — the same icon, larger, for search results, from `art/icon.html`.
- `apple-touch-icon.png` — the icon on a phone's home screen, from `art/touch-icon.html`.
- `og.png` — the picture in a shared link's preview, 1200 by 630, from `art/og.html`.

Run `python3 site/render.py` after changing a page in `art/`, and also after `build.py` has changed a color, the font or the tram, then look at each picture and commit them. No check runs it, because it needs Chrome and two runs do not give the same bytes. So a stale picture is not caught: running it is on whoever makes the change.

## Rules

- **Colors.** Never write a color value in the HTML or CSS. Use a variable from `built/colors.css`. A new color goes in `style/colors.tokens.json` first, then run the build.
- **No third-party requests, with one exception.** The page loads nothing from another host: no web fonts, and no scripts of its own. Body text uses serif fonts already on the reader's device. The exception is Cloudflare Web Analytics, which the owner chose on 26 December 2026 as the site's only analytics. Cloudflare adds its script to each page as it serves it, so the script is not in the HTML and never shows under the local server. It sets no cookie and stores nothing in the browser. Cloudflare turned it on for the zone by itself, so nothing in `infra/` declares it, and its settings API reports it as off even though it collects. The numbers are in the Cloudflare dashboard, under Web Analytics; they count browsers that ran the script, so readers with an ad blocker are missing, and they are sampled. Add no other analytics.
- **The content security policy.** `public/_headers` lets a page load stylesheets, pictures and fonts from this site, and the Web Analytics script, and nothing else: no other script runs, no inline `<style>` or `style=` attribute applies, no form is sent, and nothing loads from another host. The browser blocks what the policy leaves out without any sign on the page, and the local server does not send the policy, so a break shows only on the live site. Before a page uses something new, widen the policy in the same commit, and look at the live page and its console after the push.
- **No contact details.** The domain has no mail service, and the repo is public.

## How the page is made

- **The hero is a poster.** One frame holds the landscape, the lettering and the tram, so the first screen shows a place and not only a name. It replaced a lettered plate with the tram on a plain green strip below it, which showed no place at all. `404.html` still uses that plate, so the `.masthead` and `.plate` styles stay.
- **Lettering.** It follows the lettering dress in `.claude/rules/visual-style.md`: green Northbrae Bold with a khaki outline at 78% line height, a row of brick squares, and a gold band outside a thin green line. The band and line frame the whole hero.
- **The landscape.** An inline SVG in `index.html`, drawn by hand in flat shapes after 1920s travel posters: the view east from the Berkeley waterfront, with the bay, the far shore, the Campanile, the hills and a rising sun. Each shape has a class, and `style.css` gives the class its color, because the page may not hold a color value or an inline style. The owner published it on 26 December 2026. A richer illustration, made in another session, is planned to replace it.
- **How the hero scales.** Everything is sized from one length, `--tram`, the tram's width: the landscape's width and the gap under the lettering are multiples of it. So the tram covers the same part of the picture at every screen width, and the Campanile always clears the motto. The hero has a largest width for the same reason. The rails are drawn in CSS, not in the landscape, so they stay under the wheels. After changing any of these, look at 320, 375, 768, 1200 and 1680 px wide.
- **The tram picture.** Each drawing file holds a front and a side view. The `<img>` crops to the side view with an SVG view in its address, `#svgView(viewBox(430,280,1100,326))`, and the stylesheet sets the image's `aspect-ratio` to the same 1100 by 326. Change the two together: if they differ, the front view shows at the edge. The side view is flat on to the reader; a three-quarter view would suit the scene better and is not drawn yet.
- **Livery.** The page shows the Bow-tie livery. Which livery leads the campaign is still undecided, as `models/tram_car/CLAUDE.md` says, so this is a placeholder choice.
- **The town list.** The roll of eleven towns in the first section is set in Northbrae Bold in brick, as a line with a weight of its own. The owner asked for it on 26 December 2026. The towns and their order, north to south, come from `docs/research/bay-area-history.md`.
- **Light only.** The page has no dark mode. It is meant to look like printed paper.

## Search engines and shared links

The `<head>` of `index.html` holds what a search engine or a link preview reads. It is all static.

- **Title and description** are what a search result shows. Keep the title under about 60 characters and the description under about 160.
- **Whole addresses.** The canonical link, the `og:` tags and the structured data need addresses with the domain, `https://eastbaytrams.org/...`. Everything else in the page stays relative.
- **Structured data** names the site and the campaign as "East Bay Trams", with "San Francisco East Bay Trams" as the other name. It names no person.
- **The icon is the tram's front view.** At 192 px and on a phone's home screen it is the drawing in `built/`, cropped. In a browser tab that drawing turns to mush, so 32 and 48 px use a simplified drawing of the same car: same outline and colors, a shorter windscreen, a taller teal band, a larger bow-tie and headlight, and no roll sign, corner lamps or wheels. At 16 px even that is too much, so the icon is the bow-tie alone, with the headlight where its points meet, on the livery's teal. The owner chose both on 26 December 2026. A browser picks the size, so an ordinary screen shows the bow-tie and a high-density one the small tram. If the tram's front or the Bow-tie livery changes, redraw `art/icon-small.html` and `art/icon-tiny.html` to match.
- **A new page** needs its own title, description, canonical link and `og:` tags, and a line in `sitemap.xml`.
- **Not done:** the site is not registered with Google Search Console or Bing Webmaster Tools. That is the owner's to do, and proving ownership takes a DNS record in `infra/`.

## Publishing

The site is served by a Cloudflare Worker named `eastbaytrams-site`, in the campaign's own account. It has no code: Cloudflare serves the files in `public/` as they are. `wrangler.jsonc` is its whole config.

- **A push to `main` publishes.** `.github/workflows/deploy.yml` runs when anything under `site/` changes: it runs `scripts/check.sh`, then `wrangler deploy`. Never deploy by hand, and never change the Worker in the Cloudflare dashboard.
- **The free plan is enough,** and the site must stay within it. Requests for static files are free and unlimited. The limits are 20,000 files and 25 MiB a file. Adding code to the Worker would bring a daily request limit, so ask the owner first.
- **One address.** The Worker answers only at `eastbaytrams.org`. Its `workers.dev` address and per-version preview addresses are off. `www.eastbaytrams.org` redirects to it, by a rule in `infra/`, not by the Worker.
- **The domain** is attached as a custom domain in `wrangler.jsonc`, which has Cloudflare make the DNS record and certificate. So `infra/` holds no record for the bare domain, and must not gain one.
- **Wrangler's version** is pinned in the deploy workflow. Raise it there on purpose, never to `latest`.
- **Wrangler, not Cloudflare's newer `cf` CLI,** because `cf` is configured by a TypeScript file and this repo has no Node project. Revisit this when the site moves to SvelteKit.
- **The token.** The workflow reads the repository secret `CLOUDFLARE_API_TOKEN`: an account API token of the campaign's account with two permissions and no more: Workers Admin on the account, which a deploy needs to create the Worker, and Workers Routes Write on the eastbaytrams.org zone, which attaching the domain needs. It is a different token from the one in `infra/.env`. Only the owner makes it or sets the secret. Never print or handle its value.
- **Undoing a bad publish:** revert the commit and push. The push publishes the previous state.

## Looking at it

Start the `pages` server from `.claude/launch.json`, which serves the repo root, and open `/site/public/index.html`. Check it at phone width as well as on a wide screen. After a push, look at https://eastbaytrams.org itself.
