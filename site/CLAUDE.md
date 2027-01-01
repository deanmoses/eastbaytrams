# The website

The source of eastbaytrams.org: a SvelteKit project whose build writes every page to a plain HTML file, which a Cloudflare Worker serves. **A push to `main` publishes it.**

This file holds what the code cannot tell you. Each file's opening comment says what it is for, so a note about one file goes there. Rules for one part of the site load by themselves when a file they cover is opened with the Read tool, but not by a search, so read them before planning a change:

- `.claude/rules/svelte.md` — components and CSS
- `.claude/rules/network-map.md` — the map, and how a page gets one
- `.claude/rules/site-history-pages.md` — the pages of services, towns, companies, neighborhoods and traces, photographs, and street lookup
- `.claude/rules/page-heads.md` — what search engines and link previews read

## Where things are

- `src/routes/` — the pages. Those under `src/routes/dev/` are the owner's tools, which no build publishes
- `src/lib/blocks/` — the components pages share. Look there before writing one
- `src/lib/` — the rest of the code, a folder to a subject. `src/lib/rail/` reads the records of the historic network
- `src/worker/` — the Worker's code, which only counts readers
- `src/built/`, `static/built/` — made files. Never edit one by hand. Git ignores them, apart from the pictures `render.py` makes
- `static/` — files other sites name by path. One a page loads goes through the build
- `art/`, `render.py` — the icons and the front page's link-preview picture
- `check-docs.ts`, `check-data.ts` — checks of the whole repo, kept here because this is its one Node project

## Working on it

Run these in `site/`, with the Node of `.node-version` or later:

- `npm ci` — installs the packages, once, and again after `package-lock.json` changes
- `npm run dev` — the dev server. The `site` entry of `.claude/launch.json` starts it
- `npm run quality` — format, lint, type check and tests, to run before a commit
- `npm run build`, then `npm run preview` — the site as published, with the content security policy in force. `npm run build:dev-pages` keeps the development pages: never publish that build

`scripts/check.sh` runs every check and the build, and the pre-push hook runs it.

- **This is SvelteKit 3,** which differs from version 2 in ways older notes get wrong: its config is in `vite.config.ts`, there is no `svelte.config.js`, `$lib` is written `#lib`, and `$app/environment` is `$app/env`. Look up its current docs before changing the config.
- **Node runs the build scripts and the tests with no compile step.** So a relative import ends in `.ts`, and enums, namespaces and parameter properties are errors.
- **The build never runs Python.** What it borrows from the rest of the repo is already built and committed there.
- **The build needs the network,** to fetch photographs for the share pictures, and the whole git history, to date the pages. It stops in a shallow checkout.
- **Run `python3 site/render.py` after changing a page in `art/`, a color, the font or the tram,** then look at each picture and commit them. No check catches a stale one.
- **Look at a change** at phone width as well as on a wide screen, and at <https://eastbaytrams.org> after a push.

### The lint

- **The code it asks for:** a condition is a boolean, so write `label.under === true` or `text !== ''`, not the bare value; a value of unknown shape, such as parsed JSON, is narrowed by a check, never by `as`; a regular expression has the `v` flag.
- **A rule comes off for one line** with a comment that names the rule and says why after `--`.
- **A rule comes off for good** only in the "turned off" or "taste" block of `eslint.config.ts`, with the reason. One that only holds a style can go without asking. One that catches bugs needs the owner's yes.

### Packages

- **Dependabot raises them,** and small updates merge themselves. A major stays open until a session is asked to take it: read its release notes against the code first. A merged update goes out with the next deploy, not by its own merge.
- **TypeScript stays at 6.** `svelte-check` calls its support of 7 experimental, and typescript-eslint does not take 7 yet.
- **`overrides` in `package.json` hold `domutils` and `katex`** above the versions `postcss-html` and `markdownlint-cli2` ask for, which have known vulnerabilities. Dependabot does not raise an override. Drop each once `npm ls` shows its package asked for at a fixed version.

## The pages

The site has two halves, each with a front door: the campaign's, `/`, and the history's, `/history`.

- **Never call the first half "the campaign" where a visitor reads it.** The menu's headings are "Bring trams back to the East Bay" and "The East Bay Historic Rail Network".
- **A town's page is under `/towns`,** as `/towns/berkeley`. No town page at the top level, as `/berkeley`, and no redirect from there.
- **No page or file may be at `/count`,** where pages send their readings.
- **Every link is a whole page load,** by `data-sveltekit-reload` in `src/app.html`. Never take it off: a page that SvelteKit swaps in has no map and is not counted.
- **`/reuse` makes promises about privacy.** A change that collects something from a visitor, sets a cookie, brings in another company or uses the count of readers for more changes that page in the same commit. It says a visitor's address is used to write back and for nothing else, so never add one to a list.
- **The front page's header is placed by the sizes in `src/lib/blocks/Frame.svelte`,** so change both together.
- **Which livery leads the campaign is undecided.** The Bow-tie on the front page is a placeholder.
- **Quotation marks are curly in a page's own words** and straight in the records, which the build makes curly.
- **Light only.** The site has no dark mode: it is meant to look like printed paper.

### A new page

- **A push publishes it,** and the sitemap lists it by itself.
- **It opens with `PageHead.svelte`,** with its own `title`, the words of its `h1` without the site's name, its `description` of 70 to 160 characters, its `kind` and, in the history half, its `trail`. The `above` of its `PageTitle.svelte` has the same steps as the `trail`, the widest first.
- **It needs a line in `shares`** in `src/lib/share/built.ts`, or the build stops.
- **One whose address comes from data,** in a folder named like `[slug]`, needs its addresses in `FILLED` in `src/routes/sitemap.xml/+server.ts`, or the build stops.
- **One that should not be listed** does without `PageHead`: it writes its own `<title>` and a `noindex` tag, as the 404 page does, and goes in `UNLISTED` there.
- **A development page** needs a line in the list in `src/routes/dev/+page.svelte`. Never link to one from a page a visitor sees.

## Rules

- **Colors.** Never write a color value in a page, a component or CSS. Use a variable from `src/built/colors.css`, or one of the short names `src/style.css` gives them. A new color goes in `style/colors.tokens.json` first.
- **Nothing loads from another company,** with one exception: Cloudflare Web Analytics, whose script Cloudflare adds as it serves a page, so it is not in the HTML and never shows under a local server. Cloudflare turned it on by itself: nothing in `infra/` declares it, and its settings API reports it as off though it collects. Add no other analytics. The historic photographs load from the campaign's own store, `photos.eastbaytrams.org`.
- **Before a page loads something from elsewhere,** widen the content security policy in `vite.config.ts` in the same commit.
- **Never set long caching in `static/_headers`.** Cloudflare puts it on "not found" answers too, so a visitor during a deploy could keep a broken page for a year. The caching of `/app/immutable/` is a rule in `infra/eastbaytrams.tf`, so renaming that folder means changing the rule.
- **Contact details are the three addresses in `MAIL` of `src/lib/site.ts`,** each a role, and nothing else: never a person's name, physical address or phone number.

## Counting

The site counts its own readers, because Cloudflare's free numbers cannot tell a reader from a robot. Once a browser has loaded a page, the page posts its path to `/count`, and the Worker writes a line. `analytics/CLAUDE.md` says how the count is read.

- **The Worker's code never runs for a page or a file,** only for an address that matches none. So a fault in it, or the free plan's limit of 100,000 runs a day, stops the counting and nothing else. **Never set `run_worker_first`** in `wrangler.jsonc`: past the limit, every address it names answers with an error. Ask the owner before having code run for more addresses.
- **Never send a query.** The address of a street lookup's answer has the visitor's own address in it.
- **To run the Worker here:** `npm run build`, then `npx wrangler dev`, at the version the deploy workflow pins. The dev server and `npm run preview` have none.
- **Not done:** nothing tests that a built page sends its reading.

## Publishing

`.github/workflows/deploy.yml` runs on a push to `main` that changes the site or anything its build reads.

- **Never deploy by hand,** and never change the Worker in the Cloudflare dashboard.
- **Undo a bad publish** by reverting its commit and pushing.
- **When the build reads something new from the repo,** add it to the workflow's `paths`, or a change to it is not published.
- **Stay within the free plan:** 20,000 files, and 25 MiB a file.
- **`infra/` must not gain a DNS record for the bare domain.** Cloudflare makes it from the `routes` of `wrangler.jsonc`.
- **Raise Wrangler's version in the workflow on purpose,** never to `latest`.
- **The repository secret `CLOUDFLARE_API_TOKEN`** is an account API token with two permissions and no more: Workers Admin on the account, and Workers Routes Write on the eastbaytrams.org zone. It is not the token in `infra/.env`. Only the owner makes it or sets the secret. Never print or handle its value.
