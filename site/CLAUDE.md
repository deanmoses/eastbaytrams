# The website

The source of eastbaytrams.org. The campaign's pages and the history pages are all live. A push to `main` publishes, as "Publishing" explains.

## SvelteKit, built to plain files

The site is a SvelteKit project. Its build writes every page ahead of time to a plain HTML file in `build/`, and the Cloudflare Worker serves those files without running code for any of them. The owner's plan for this is in `docs/history-pages.md`, under "Build strategy".

- **The build never runs Python.** What it borrows from the rest of the repo is already built and committed there.
- **The code is TypeScript,** under every check the compiler offers: `tsconfig.json` lists them. Components are `<script lang="ts">`. Node runs `assets.ts` and the tests as they are, with no compile step, so a relative import ends in `.ts`, and syntax Node cannot strip (enums, namespaces, parameter properties) is an error.
- **This is SvelteKit 3,** which differs from version 2 in ways older notes get wrong: its config is in `vite.config.ts`, there is no `svelte.config.js`, `$lib` is written `#lib`, and `$app/environment` is `$app/env`. Look up its current docs before changing the config.

## What is here

- `src/routes/` — the pages. `+page.svelte` is the front page. `404/+page.svelte` is what any address with no page answers: the build writes it to `404.html`. `+layout.ts` holds the options every page shares, and `+layout.svelte` loads the two stylesheets every page shares and puts the header over every page and the footer under it. The history pages are in `history/`, `trams-came-first/`, `services/`, `towns/`, `companies/`, `traces/` and `near/`.
- `src/routes/dev/` — pages for development only, which no build publishes. "Development pages" below.
- `src/app.html` — the frame every page is set in, with the icons. It names no stylesheet and no font: the build adds those. It wraps the page in `<div data-page>`, which SvelteKit asks for so that what a browser extension adds to the body cannot break a page that runs in the browser. `src/style.css` makes the wrapper take no space.
- **Components and CSS have rules of their own** in `.claude/rules/svelte.md`: where a style goes, the scales of sizes and spaces, and how a component is written. It loads by itself when a component or `src/style.css` is opened with the Read tool, but not by a search. Read it before planning a change to either.
- `src/lib/blocks/` — the blocks pages are made of, each a component with its own styles: the double-bordered frame, the hero poster and the masthead plate that sit in it, the title lettering, the row of squares, the head of a plain page (`PageTitle.svelte`), the ruled list of facts under it (`Facts.svelte`), the figure a map sits in on a page of text (`MapFigure.svelte`), and a note under a table cell's own words (`CellNote.svelte`), which the service and town pages use, though a service's page has no list of facts, a date in words marked up as a `<time>` (`DateInWords.svelte`), the tablet that says a page is provisional (`Notice.svelte`), the historic photographs of a page (`Photographs.svelte`) with what is said under one (`PhotoCaption.svelte`), someone's own words with who said them underneath (`Quotation.svelte`), a source cited (`Citation.svelte`, from the parts `citationOf()` of `src/lib/sources/sources.ts` gives), the map of the whole network with its line of help (`WholeMap.svelte`), the form that leads into street lookup (`StreetForm.svelte`), the header (`SiteHeader.svelte`) with the logo (`Logo.svelte`), and the footer.
- `src/lib/map/` — the network map component. "The network map" below.
- `src/lib/services/` — joins the files a service's page is made from. "Service pages" below.
- `src/lib/sources/` — the sources in `data/evidence/sources/`, by id, for every page that cites one.
- `src/lib/words.ts` — how a page puts the data in words: a street's name spelled out, a date, a length.
- `src/lib/quotes.ts` — makes the records' straight quotation marks and apostrophes curly. **A page's `+page.server.ts` hands what it returns through `curled()`,** a new page's too, or the page shows the records' words with typewriter marks. `/near` does not: its page matches street names as typed. Write the records with straight marks, and the words in a page or a component with curly ones.
- `src/lib/head.ts` — holds a page's description to the length a search result shows, and names the site after its title.
- `src/lib/structured-data.ts`, `src/lib/share/`, `src/lib/modified.ts`, `check-heads.ts` — a page's structured data, its share picture, the day its record last changed, and the check of every built page's head. "Search engines and shared links" below.
- `src/lib/sections.ts` — the pages of the history half that the menu lists, with each one's name there and the title on its share picture.
- `src/lib/towns/` — the same for a town page. "Town pages" below.
- `src/lib/companies/` — the same for a company page. "Company pages" below.
- `src/lib/traces/` — the same for a trace's page. "Trace pages" below.
- `src/lib/photos/` — picks the historic photographs a page shows. "Photographs" below.
- `src/lib/rail/` — reads the records under `data/rail/` and the claims under `data/evidence/claims/`, for every page that needs a service, a track, a company or a town. "The network map" and "Service pages" below.
- `src/lib/lookup/` — street lookup's code. "Street lookup" below.
- `src/style.css` — what every page shares: the typeface, the reset, short names for the palette, the scales of type sizes and spaces, how plain text is set, and how a page prints. `.claude/rules/svelte.md` says what goes in it.
- `src/built/` — `colors.css` and the font files, made by `assets.ts`, below, and the types `schema-types.ts` makes. Git ignores it. Never edit it by hand.
- `src/lib/pictures/` — the pictures pages show. The build writes each at several widths and in newer formats, as `.claude/rules/svelte.md` says.
- `src/hooks.server.ts` — runs as each page is built, and has the page's head preload the bold face of the typeface, which the title is set in. The regular face, used by map lettering alone, is left to load when needed.
- `src/pictures.d.ts` — the type of a picture imported with its widths.
- `src/app.d.ts`, `src/opentype.d.ts` — the type of what every page's data holds for its head, and of the part of `opentype.js` the share pictures use, which comes without types.
- `static/` — files published as they are, at the same path: `static/robots.txt` is served at `/robots.txt`.
- `static/_headers` — the headers Cloudflare adds to the files it serves: the ban on framing and the referrer policy. **Never set long caching there:** Cloudflare puts it on "not found" answers too, so a visitor during a deploy could keep a broken page for as long as it lasts. The year's caching of the files under `/app/immutable/` is a rule in `infra/eastbaytrams.tf`, so renaming that folder means changing the rule. It is read by Cloudflare and never served. No local server sends them.
- `static/robots.txt` — what search engines read first: everyone may index the site, and where its sitemap is.
- `src/routes/sitemap.xml/+server.ts` — writes `sitemap.xml`, the list of the site's pages, from the pages under `src/routes/`.
- `src/routes/share/` — draws each page's share picture to `/share/<the page's path>.jpg`.
- `src/routes/+layout.server.ts` — hands every page's head its share picture and the day its record last changed.
- `src/lib/count/`, `src/worker/` — what a page sends once a browser has loaded it, and the Worker's code that writes it down. "Counting" below.
- `src/lib/site.ts` — the site's address and names, for the places that must give a whole address.
- `static/built/` — files made by `assets.ts` and `render.py`, below. Never edit them by hand.
- `assets.ts` — the part of the build that copies shared assets from the rest of the repo into `static/built/` and `src/built/`.
- `check-docs.ts` — a check of the whole repo's docs, not of the site: every file and npm script a doc names is there. It is here because `site/` is the repo's one Node project. `scripts/lint.sh` runs it.
- `check-data.ts` — a check of the records under `data/` that have a schema and of the built map file, not of the site: each fits its schema and names only what is there. It is here for the reason `check-docs.ts` is. `scripts/lint.sh` runs it.
- `data-schemas.ts` — loads the schemas in `data/schemas/` into one validator, for `check-data.ts` and the tests.
- `schema-types.ts` — writes the TypeScript type of each kind of record that has a schema into `src/built/schemas/`, from `data/schemas/`. `npm run check` and `npm run lint` run it first.
- `tsconfig.json`, `src/maps.d.ts` — what the type check reads, and which type each map data file has.
- `svelte-options.ts` — the Svelte compiler's options, in a file of their own so that the build and the lint read the same ones.
- `eslint.config.ts`, `prettier.config.ts`, `stylelint.config.ts`, `knip.jsonc` — the lint's config. "The lint" below.
- `.npmrc` — npm refuses a Node older than `package.json` allows, and never picks a package version less than 7 days old.
- `vite.config.ts` — the build's config: SvelteKit, its static adapter, the content security policy, and the step that keeps the development pages out of `build/`.
- `package.json`, `package-lock.json` — the Node packages, at exact versions. Dependabot raises them, as "Dependency updates" below says. To raise one by hand, commit the lockfile with it. `allowScripts` in `package.json` says which packages may run a script when installed: none do.
- **TypeScript stays at 6,** not 7. The owner chose 6 on 27 December 2026, because `svelte-check` calls its TypeScript 7 support experimental and needs a helper package for it. The lint's typed rules also need it: they come from typescript-eslint, which does not take TypeScript 7 yet (8.76 allows below 6.1). TypeScript has no part in building the site.
- `wrangler.jsonc` — the config of the Cloudflare Worker that serves `build/` and runs `src/worker/index.ts`.
- `art/` — small pages that draw the site's pictures: the icons and the front page's link-preview picture. They are sources, not part of the site.
- `render.py` — photographs the pages in `art/` into `static/built/`. It needs a Mac with Google Chrome, and Node.
- `build/`, `.svelte-kit/`, `node_modules/` — made by the build and by `npm ci`. Git ignores them.

## The build

It needs Node 24 or later. `.node-version` names the version CI and the deploy use, and is the one place to change it. Run these in `site/`:

- `npm ci` — installs the packages, once, and again after `package-lock.json` changes.
- `npm run dev` — the dev server, with every page and the development pages. The `site` entry of `.claude/launch.json` starts it on port 5183, or on a free port when another session's server holds that one.
- `npm run build` — writes the site to `build/`. This is what gets published.
- `npm run build:dev-pages` — the site with the development pages kept too. Never publish this build.
- `npm run preview` — serves what the last build wrote, as the live site would. The `site-built` entry of `.claude/launch.json` starts it.
- `npm run check` — the type check of the pages, components and build scripts, by `svelte-check`. A warning fails it.
- `npm run lint` — the lint, below. `npm run format` rewrites files the way its formatter wants them, and `npm run lint:fix` applies the fixes ESLint and Stylelint can make themselves.
- `npm run quality` — format, lint, type check and tests in one, to run before a commit. It does not build: `scripts/check.sh` does.
- `npm test` — the tests of the code in `src/`, run by Node's own test runner.

`scripts/check.sh` runs the repo's lint, then this lint, the type check, the tests and the build, which itself stops at a page whose head `check-heads.ts` faults, and fails if `build/` holds a development page or lacks a page of each kind. Nothing built is committed, so there is nothing to refresh by hand after a change to the colors, the font or the tram: the next build picks it up. The deploy runs when one of those changes, as "Publishing" says.

`assets.ts` runs at the start of every build and when the dev server starts. Git ignores what it writes. It writes `colors.css` and the font into `src/built/`, for the build to bundle under addresses named after their contents, and the tram drawings into `static/built/`, to be published as they are:

- `colors.css` — every color in `style/colors.tokens.json` as a CSS variable. The token `{color.livery.bay-teal}` becomes `--color-livery-bay-teal`.
- `Northbrae-*.woff2` — the campaign typeface, from `fonts/northbrae/fonts/`.
- `tram-*.svg` — the tram drawings, from `models/tram_car/drawings/`.

`render.py` adds the icons and the front page's link-preview picture to the same folder, and these are committed. Its header says which page in `art/` each comes from.

Run `python3 site/render.py` after changing a page in `art/`, a color, the font or the tram, then look at each picture and commit them. It runs `assets.ts` first. No check runs it, because it needs Chrome and two runs do not give the same bytes. So a stale picture is not caught: running it is on whoever makes the change. The plan is to move it to JavaScript.

## The lint

`npm run lint` runs four tools, and `scripts/check.sh` runs it after the repo's own lint, so a push that fails one is refused.

- **Prettier** formats code, CSS, HTML, JSON and Markdown under `site/`: 4 spaces, single quotes, lines to 120. `npm run format` applies it. Never format by hand.
- **ESLint** checks the TypeScript and the components' scripts with type information. The recommended rules of ESLint, typescript-eslint (strict) and unicorn are on, with more picked by name in `eslint.config.ts`; every rule of the Svelte, regexp and eslint-comments plugins is on, apart from those that file turns off. It also checks the JSON files, and holds what Node itself runs (the configs, `assets.ts`, the tests) to eslint-plugin-n's rules. A warning fails. A rule comes off only in that file's "turned off" or "taste" block, with the reason: one that only holds a style can go without asking, and one that catches bugs needs the owner's yes. A comment that turns a rule off for one line names the rule and says why after `--`.
- **The lint asks for these of the code,** and a session meets them most often: a condition is a boolean, so write `label.under === true` or `text !== ''`, not the bare value; a value of unknown shape, such as parsed JSON, is narrowed by a check, never by `as`; a regular expression has the `v` flag.
- **Stylelint** checks CSS in `.css`, `.html` and `.svelte` files against stylelint-config-standard. It refuses a color written out as hex, by name or by a function such as `rgb()`, which is the first rule of "Rules" below, a length written into `font` or `font-size`, and a `:hover` style outside `@media (hover: hover)`; `.claude/rules/svelte.md` explains both. A comment that turns a rule off for one line names the rule and says why after `--`.
- **knip** fails on a file nothing imports, an export nothing uses and a package nothing needs.
- **The rest of the repo has a lint of its own,** `scripts/lint.sh`, which the root `CLAUDE.md` describes. Its markdownlint and its check of what docs name read this folder's Markdown too; formatting that Markdown stays with Prettier here.

## Dependency updates

Dependabot proposes updates every Monday, as pull requests: the packages of `site/`, and the actions the workflows use. `.github/dependabot.yml` is its config.

- **Small updates merge themselves.** `.github/workflows/dependabot-auto-merge.yml` merges a patch, a minor of a package past 0.x, and any update of an action, once the `merge-ok` check passes on it.
- **A major stays open** until a session is asked to take it: read its release notes against the code first.
- **A merged update is not published by its own merge.** It goes out with the next deploy.
- **Nothing is proposed in its first 7 days,** apart from a fix for a known vulnerability.
- **Held where they are:** TypeScript below 6.1, and `@types/node` at the major of `.node-version`.
- **Not covered:** the Wrangler version in the deploy workflow.
- **`overrides` in `package.json` hold `domutils` and `katex`** above what `postcss-html` and `markdownlint-cli2` ask for, since the versions those ask for have known vulnerabilities. Dependabot does not raise an override. Drop each once `npm ls` shows its package asked for at a fixed version.

## What is published

From here to "Rules", a line stays only if an agent without it would likely do something wrong: no account of what a page shows, which the code gives.

**A push publishes every page outside `src/routes/dev/`,** a new one too, and the sitemap lists it. A bad publish is undone by reverting its commit.

The addresses:

- `/history`, the front door of the history half: the whole network's map and the ways into the rest.
- `/services` and `/services/<slug>`, a service's page.
- `/towns` and `/towns/<slug>`, as `/towns/berkeley`. The owner settled this on 28 December 2026: no town page at the top level, as `/berkeley`, and no redirect from there.
- `/companies` and `/companies/<slug>`.
- `/traces` and `/traces/<slug>`.
- `/trams-came-first`, how the lines came before the neighborhoods: a page of the history half, written by hand.
- `/near`, street lookup, with the files it fetches: `/near/streets.json` and those under `/near/base/` and `/near/places/`. Every page's map fetches `/near/streets.json` and `/near/network.json`.
- `/tram`, the kind of tram the campaign has in mind, `/about`, what the campaign wants, why now and who is behind it, `/press`, facts, quotes and pictures for reporters, `/contact`, where to write to the campaign, and `/reuse`, the terms of reuse and the privacy note, all four of which the footer links to.

The site has two halves, each with a front door: the campaign's, `/`, and the history's, `/history`. The menu in the header, `src/lib/blocks/SiteHeader.svelte`, lists the pages of each.

- **Never call the first half "the campaign" where a visitor reads it.** The menu's headings are "Bring trams back to the East Bay" and "The East Bay Historic Rail Network". They are labels, not links.
- **On the front page the header is the menu's button alone,** over the poster, which gives the site's name itself. Its place is worked out from the sizes in `src/lib/blocks/Frame.svelte`, so change both together.
- **The links above a title** are the `above` of `src/lib/blocks/PageTitle.svelte`, the widest first: an index of the history has `/history`, and a page under an index has `/history` and then its index. The same steps go in the `trail` of its `PageHead`. The two front doors, `/about`, `/press`, `/contact` and `/reuse` have none.
- **`/reuse` makes promises about privacy.** A change that collects something from a visitor, or brings in another company, changes that page in the same commit. It says a visitor's address is used to write back and for nothing else, so never add one to a list.
- **A page with a map weighs 350 to 620 kB of HTML, some 60 to 170 kB as Cloudflare sends it.** Most of it is the map's drawing. The build fails at a page over 1 MB, which is as much as Apple's link preview reads: `check-heads.ts` holds the limit.
- **Every link is a whole page load:** `data-sveltekit-reload` on the `<body>` of `src/app.html`. Never take it off: a page that SvelteKit swaps in has no map, as "The network map" explains.

## Development pages

A page under `src/routes/dev/` is a tool for the owner: the data's weak spots, the map component, the type. The dev server serves it. Every build renders it, which proves it still builds, and then `vite.config.ts` deletes it from `build/`, and `scripts/check.sh` fails if one is still there.

- **Never link to a development page** from a page a visitor sees. The sitemap leaves out everything under `/dev`.
- **`/dev`** is the index of the development pages, where the owner starts. Its list is written by hand in `src/routes/dev/+page.svelte`, with a line on what each page shows, so a new development page needs a line there. It lists the history pages too.
- **`/dev/type`** is a specimen of `src/style.css`. Look at it after changing that file.
- **`/dev/quality`** shows where the historic network's data is weak. `src/lib/rail/quality.ts` works every line of it out from the records, the claims and the built map file as the page is built, so never write a weak spot into the page: a new kind goes in that file, with a case in its test. It also shows the two lists of faults let stand, `maps/network/suspects-accepted.json` and `data/legs-accepted.json`, with their reasons. A shape suspect is fixed in `maps/network/`, never here, and not every suspect is a fault: a hill street winds. `src/lib/map/suspects.test.ts` holds the real file to `maps/network/suspects-accepted.json`, so a push of map data with a new shape fault is refused: mend the fault there, or list it with a reason.

## The network map

`src/lib/map/NetworkMap.svelte` draws the historic network as SVG, from `maps/network/data/network.geojson`. `docs/history-pages.md` plans it, under "Network map". The network data is a first reading with known gaps, which `/dev/quality` shows. The front page shows it through `src/routes/+page.server.ts`.

- **The site only reads `maps/network/`,** through the `#maps` alias. Never edit it from here.
- **The whole network's map** is `whole()` from `src/lib/map/whole.ts`, drawn by `src/lib/blocks/WholeMap.svelte`, on the front page and `/history`.
- **Any other new page's map is two steps:** in its `+page.server.ts`, `stillMap(key, pageMap(frame), own)` from `src/lib/map/still-map.ts` and `src/lib/map/page-map.ts`, and in the page `StillPickMap.svelte` with what that returns. `key` is the page's path, which no other page's map may share. Which lines are lit, the rings and the words for a screen reader go in `own`. The look comes with them, so a page sets none of its own. `/dev/maps` shows the drawing component's other uses.
- **A page's map is drawn at build time, and in the browser the map a reader can move and zoom takes its place.** `stillMap()` renders `NetworkMap.svelte` to markup and keeps it in `src/lib/map/still.ts`; `StillPickMap.svelte` writes it into the page as raw HTML. The page is sent the cards and the key, and none of the network, the shore or the streets. So the map shows without JavaScript, and a click on a line then leads to the line's page. Keep it so. Once the drawing comes on show, `StillPickMap.svelte` fetches `/near/network.json` and `/near/streets.json`, some 300 kB as Cloudflare sends them, and puts `ZoomMap.svelte` in the drawing's place, opened as the drawing is. The drawing stays in the page, hidden, and is what prints: keep it, since the other map is sized in px for the screen.
- **One function sets what both draw:** `sheetOf()` of `src/lib/map/zoom.ts` gives today's streets, every piece of lettering and the lines' weight for a frame at a scale. `stillMap()` calls it for the scale a page opens on, and `ZoomMap.svelte` at every scale after. So a page gives no street names and no look: change the lettering there, and look at a page before and after its map goes live, which should be hard to tell apart on a wide screen. That holds because `ZoomMap.svelte` draws only what shows until a reader first moves it: drawn wider from the start, names out of sight push the ones in sight.
- **A landmark shows from its own level in.** Each of `maps/base/data/landmarks.json` has `within`, the metres to a px inside which `groundIn()` of `zoom.ts` keeps it, drawn and named together. To change when one shows, or to add one, change `maps/base/base.json` and rebuild there: `zoom.ts` has no rule of its own for landmarks. `NetworkMap.svelte` leaves a name out where it would lie on a lit line or other lettering.
- **In the browser `StillPickMap.svelte` has no drawing to give,** and counts on Svelte to keep the raw HTML the build wrote when it takes the page over. Svelte does that only while the component gives some other string, not an empty one. After an upgrade of Svelte, open a built page with a map and click a line: if the map goes blank, this is why.
- **`ZoomMap.svelte` draws in the browser, anew at each scale,** from data handed to it. `/near` uses it directly, since its map depends on the address a visitor gives. Every other page reaches it through `StillPickMap.svelte`. `NetworkMap.svelte`'s `weight` and its `.weighted` styles are for both: a map with no weight is drawn by the plain rules.
- **The map file holds ids and no names.** `maps/network/data/network.geojson` is built from the records in `data/rail/`, and `data/schemas/network-map.schema.json` is its shape. A service's name, its page and its company's name come from its record, by id: `src/lib/rail/records.ts` works them out. A service with no name and no page is called by the `name` of its tracks. Never make a name up.
- **Read the records in one place:** `src/lib/rail/built.ts` in a build, and `src/lib/rail/read-records.ts` in a test. Read the network from `src/lib/map/built.ts`, which makes it once, not from the file.
- **The file has no kind, and the map draws by kind.** `networkOf()` in `src/lib/map/network.ts` works out `tram`, `key` or `sp` from each service's `type` and `company` in the file, the last of the companies that ran it, and stops the build at a train of any other company. A track's evidence counts for the kinds of that track's own services, so two companies' rails in one street each keep their own.
- **What `networkOf()` returns goes to the browser,** in `/near/network.json` and on `/near`. Add a field to it only when a page reads it: a track's `use` and the `claims` stay in the file.
- **A service is on a stretch once for each day a routing of it is known there.** Count ids, not entries.
- **Filters take service ids, and a reader sees numbers and names.** `{ routed: true }` chooses the numbered tram routes of the 1932 list: the services with a day on the stretch.
- **Two lines of one kind side by side on a street are a fault in the data,** not something to work around here. `maps/network/CLAUDE.md` says where to look, under "A divided street is traced along one roadway".
- **Never write the map file's type by hand.** `schema-types.ts` makes it from the schema. `src/lib/map/types.ts` holds what `networkOf()` returns and the shapes of the other files of `maps/network/`, written by hand: nothing checks those against the files but the build and the test, and a file of a new shape needs its type there and a line in `src/maps.d.ts`.
- **The base map and the links cost page weight.** "What is published" above gives the numbers.
- **Nothing tests the SVG the component writes.** Look at `/dev/maps` after a change. A town name's place was set by eye: look at the town pages and the indexes after moving one.

## Service pages

A page for each historic service that has one, a tram or a train, which `docs/history-pages.md` plans under "Service pages". `/services` is their index: every service of the records under the company that operated it, trams and trains together, and one with no page named without a link.

- **A page holds no fact of its own.** `src/lib/services/services.ts` joins it from the records in `data/rail/`, the built map file and `maps/buses/overlaps.json`, on a service's permanent id, and names its sources from `data/evidence/sources/`. The site only reads those. A service whose record has a `page` gets a page with no change here: look at it after, since a page's map and wording are only as good as its data.
- **Everything a page says of a service is worked out from the records,** by `toldOf()` in `src/lib/rail/told.ts`: its number, its page's words, its streets in order, its ends and its dates. No file under `site/` reads a list of services written by hand, and none may again.
- **A page's openings and closings are those of the rails its service rode,** each track's `use` where the map file has the service on it, with the service's own first and last day. So a date on a page changes when a track's `use` does, and one track's date shows on the page of every service that rode it. `src/lib/rail/told.ts` gives the rules in its comments.
- **The map file gives what the rails rest on, not what shows a service on them.** So a page also cites the sources of its service's runs or stub, from the record: `sourcesOf()` in `src/lib/rail/records.ts`.
- **A section with no data is left off the page.** Never fill one in.
- **No page is of a lettered service.** No record is named by its letter alone. A letter is told only as another of a service's `names`, where the research ties that line to it.
- **A train's page says "train" and never "tram".** Most trains had rails of their own; the Key Route's 12th Street line is taken to have run on the trams'.
- **No page's copy gives the date of the 1932 list.** A reader has no interest in it. A page's sources name the list.
- **Never write that a company of the 1911 map ran a line after 1912,** when Oakland Traction and the East Shore and Suburban merged into another company. So a page says "in 1911" of them, and of a tram that outlived the merger "Oakland Traction in 1911 and the Key System from 1912": `ranBy()` in `src/lib/services/services.ts` words it from the record's `operators` and the first company's `successor`. Never write the year into a page. The Key Route is the Key System under an earlier name, so its trains were run by "the Key System".
- **The index lists a service once,** under the last company that ran it: `operatorOf()` in `src/lib/rail/records.ts`.
- **The bus operators' credit** is kept wherever the buses show. Their terms ask for it.

## Town pages

A page for each town that is a city, 11 of them, which `docs/history-pages.md` plans under "Town pages". Each is under `/towns`, as `/towns/berkeley`, with the index at `/towns`. `src/lib/towns/` makes them the way the service pages are made, and what "Service pages" above rules holds here too.

- **Only a city has a page, and it is today's limits.** A town that is no city, as Kensington or Ashland, has a record and no page: a service's page names it without a link.
- **No count of the numbered routes alone is given.** Those are the routes of the 1932 list, which was not the network's peak.

## Company pages

A page for each company that operated a service, which `docs/history-pages.md` plans under "Company pages". Their index is `/companies`. `src/lib/companies/` makes them, and what "Service pages" above rules holds here too.

- **A service is on the page of every company that ran it,** each `operators` entry of its record: `ranOf()` in `src/lib/rail/records.ts`. The owner settled on 29 December 2026 that a service may be on two companies' pages. A company gets a page when its record in `data/rail/companies/` has a `page`, and the build stops at a service whose company has none.
- **A service a company handed on counts for it only on rails that were its own,** by the tracks' `owners`: its length, its towns and what its map lights. Route 1 ran on to Richmond and route 4 up Arlington Avenue, on rails that were never Oakland Traction's. The page says who ran the service later. A company's `lit` names the tracks, and each service on a stretch carries its `track` for this.
- **Rails one company laid and only another's service is known on are that other's here.** The East Shore and Suburban's Macdonald Avenue is the Key System's route 1 alone, until a service of its own rides those tracks in `data/rail/`.
- **No page says a company ran a service after it was merged away in 1912.** The years beside a service are its own, whoever ran it.
- **Read the companies from `src/lib/companies/built.ts` in a page's `+page.server.ts`,** not in `src/lib/services/built.ts` or `src/lib/towns/built.ts`, which it imports.

## Trace pages

A page for each trace of `data/rail/traces/`: something the trams or trains left that is still out in the world. Their index is `/traces`. `src/lib/traces/` makes them, and what "Service pages" above rules holds here too. `data/CLAUDE.md` says what a trace is, under "Traces".

- **A trace's page links to its town and its services, and their pages do not link back.** The owner settled this on 28 December 2026. Never list traces on a town's page.
- **A rejected trace has no page.** A record whose `status` is `rejected` is kept for what was read and why it failed, and `tracePages()` leaves it out.
- **A trace that is part of a wider one links to it, and the wider one lists its parts:** a stair and its town's stairs. `partOf` of the record says which.
- **Hearsay is labeled, never left out.** A trace with `hearsay` shows it in the tablet under the page's opening words.
- **The page shows the words of every claim the trace rests on,** under "Who says so".
- **A trace with no point has no map,** and one with no photograph has no picture. Never draw a stand-in for either.

## Photographs

A service's page shows the historic photographs taken where it ran, a town's those taken in it, a company's those that name it, and a trace's those that name it. `data/rail/photos/` holds a record of each, and `photos/CLAUDE.md` says where their files are kept: not in the repo, and not in the site's build. **Read them in one place:** `src/lib/photos/built.ts` in a build and `readPhotos()` of `src/lib/rail/read-records.ts` in a test, which both join a record to its copies in `photos/images.json`. `src/lib/photos/` picks them and `src/lib/blocks/Photographs.svelte` shows them.

- **One leads the page, picked by hand:** the `photo` of the `page` in a service's record, or of a company's record, or of a trace's record, or of a town's record. The build stops when it names one the page does not show. Pick one that shows a tram on a tram's page and a train on a train's, and nothing of the other kind where there is a choice. A reader cannot tell which car in a picture is the page's.
- **A photograph under a license shows its credit and names the license,** which the license asks for.
- **The pictures are plain `<img>` elements from `photos.eastbaytrams.org`,** the one exception to the rule that a picture is an `<enhanced:img>`. The content security policy in `vite.config.ts` names that host.
- **A page writes `<Photographs photos={data.photos} />` and nothing round it.** The block is its own section and draws nothing where there are none.
- **Not done:** a photograph placed only to an area has no `services`, so it is on no service's page; one with no town is on no town's; and the map shows none.

## Street lookup

"Were there trams near you?", which `docs/history-pages.md` plans under "Street lookup". It is `/near`, made by `src/lib/lookup/`.

- **The answer is worked out in the browser.** Never send an address to a geocoding service or to code on a server. The answer's own link does hold what was asked, so opening one sends it to the site's host as a page address.
- **The page makes no promise of privacy,** such as "What you type stays on your device": none could check it.
- **Do not swap the street list for the browser's `<datalist>`,** which is patchy on phones. Free text is never parsed.
- **A "no" never says no tram ran there.** It says no line on the map so far, since the map data has known gaps.
- **Not done:** a street alone gives no answer, two streets that meet twice give the first corner found, a narrow phone squeezes the table, and nothing tests the page itself.

## Rules

- **Colors.** Never write a color value in a page, a component or CSS. Use a variable from `src/built/colors.css`, or one of the short names `src/style.css` gives them. A new color goes in `style/colors.tokens.json` first.
- **No third-party requests, with one exception.** The page loads nothing from another host: no web fonts, and no scripts of its own. Body text uses serif fonts already on the reader's device. The exception is Cloudflare Web Analytics, which the owner chose on 26 December 2026. Cloudflare adds its script to each page as it serves it, so the script is not in the HTML and never shows under a local server. It sets no cookie and stores nothing in the browser. Cloudflare turned it on for the zone by itself, so nothing in `infra/` declares it, and its settings API reports it as off even though it collects. The numbers are in the Cloudflare dashboard, under Web Analytics; they count browsers that ran the script, so readers with an ad blocker are missing, and they are sampled. The site's own count of its readers, under "Counting" below, goes to no other host. Add no other analytics. The historic photographs are not a third party's: they load from `photos.eastbaytrams.org`, the campaign's own store, on the history pages.
- **The content security policy** is set in `vite.config.ts`, under `csp`, and SvelteKit writes it into each built page. It allows the site's own scripts, styles, pictures and fonts, pictures from the campaign's photograph store, and nothing from another host but the analytics. `static/_headers` adds the ban on framing. Before a page loads something from elsewhere, widen the policy in the same commit. `npm run preview` serves the built site with the policy in force: a blocked thing shows in the browser's console there.
- **Contact details are the three addresses in `MAIL` of `src/lib/site.ts`,** each a role, and nothing else: never a person's name, address or phone number, since the repo is public. `infra/CLAUDE.md` says what carries the mail, under "Email". Never publish an address there before the owner has said it takes mail.

## Counting

The site counts its own readers, because Cloudflare's free numbers cannot tell a reader from a robot. The owner chose this on 29 December 2026. `analytics/CLAUDE.md` says how the count is read.

- **A page tells the site once a browser has loaded it.** `src/routes/+layout.svelte` posts the page's path and the page that linked to it to `/count`, and `src/worker/index.ts` writes one line to a Workers Analytics Engine dataset, with the sender's address, network, city and browser. Cloudflare keeps a line three months.
- **The Worker's code never runs for a page or a file.** It runs for an address that matches no file. So a fault in it, or the free plan's limit of 100,000 runs a day, stops the counting and nothing else. **Never set `run_worker_first`** in `wrangler.jsonc`: past the limit, every address it names answers with an error.
- **Never send a query.** A street lookup's answer has the address asked about in its query. The page sends its path alone, and the Worker drops the query of what linked to it.
- **`/reuse` says what the count is for, not what a line holds,** so that it does not go stale. Change it in the same commit as anything that uses a line for more than counting pages and telling readers from robots, or that sets a cookie.
- **No page or file may be at `/count`.**
- **The dev server and `npm run preview` have no Worker,** so nothing is sent from the first and nothing takes it on the second. To run the Worker here: `npm run build`, then `npx wrangler dev`, at the version the deploy workflow pins.
- **Each page counts because each link is a whole page load.** Without `data-sveltekit-reload` in `src/app.html`, only the first page of a visit would send a reading.
- **Not done:** nothing tests that a built page sends its reading.

## How the page is made

- **Livery.** The page shows the Bow-tie livery. Which livery leads the campaign is still undecided, as `models/tram_car/CLAUDE.md` says, so this is a placeholder choice.
- **Light only.** The page has no dark mode. It is meant to look like printed paper.

## Search engines and shared links

`src/lib/blocks/PageHead.svelte` writes everything a search engine or a link preview reads of a page, with the icons in `src/app.html`. It is all static. `docs/history-pages.md` gives the aim: to win searches such as "were there trams in Berkeley?", to be what an AI summary cites, and for a shared link to look good.

- **A new page** puts `<PageHead>` at its top with its own `title`, without the site's name, its `description`, its `kind` and, in the history half, its `trail`. The component works out the page's address, and writes the canonical link, the `og:` tags and the structured data. The sitemap lists the page by itself. **A new page also needs a line in `shares` in `src/lib/share/built.ts`,** or the build stops: two pages may not share a picture.
- **`check-heads.ts` holds every built page to all of this,** and its header lists what it asks. `vite.config.ts` runs it on every build, before the development pages are taken out, so a fault stops any build. Run it alone with `node check-heads.ts build` after `npm run build`.
- **A title is never cut.** A browser tab shows the page's title and then the site's name, whatever the length: a search engine cuts from the end, which is the name, and shows the site's name above the title anyway. `og:title` is the title alone. The check refuses a page's own title over 70 characters, so shorten the record's title, not the code.
- **A description is whole sentences,** by `described()` of `src/lib/head.ts`, under about 160 characters. The check refuses one under 70, and two pages with the same one.
- **Whole addresses.** The canonical link, the `og:` tags and the structured data need addresses with the domain, `https://eastbaytrams.org/...`. Everything else in the page stays relative.
- **Structured data is one graph a page,** made by `graphOf()` of `src/lib/structured-data.ts`. It names the site and the campaign as "East Bay Trams", with "San Francisco East Bay Trams" as the other name on the front page, where a search engine reads a site's name. **It names no person:** an article's author is the campaign.
    - **Every page:** `WebSite`, `Organization`, a `WebPage` and its picture, and under the front page a `BreadcrumbList`.
    - **A service's, town's, company's and trace's page** is an `Article`, with the photograph that opens the page as an `ImageObject` with its credit and license, and what it is `about` where schema.org has a type: a town a `City`, a trace a `Place` with its point, a company an `Organization`.
    - **An index** is a `CollectionPage` with an `ItemList` of its pages. **`/near`** is a `WebApplication`, free, with no rating: none is made up, so it earns no special search result.
    - **A trace's page is not a `QAPage` or an `FAQPage`,** though a question heads it. Google keeps `QAPage` for pages where readers send in the answers, and stopped showing FAQ results in May 2026. Do not add either.
    - **The types are checked against schema.org by the type check:** the builder's nodes are typed by `schema-dts`, which is made from the vocabulary, so `npm run check` refuses a type or a property schema.org lacks. Keep each node typed. Read Google's current page for a type before adding one: it has retired several.
- **Every page but the front page has a share picture of its own,** 1200 by 630, which the build draws: no Chrome, and nothing committed. `src/lib/share/built.ts` lists them and `src/lib/share/card.ts` draws them with `sharp`, lettering the title from Northbrae's own outlines with `opentype.js`. Look at a few in `build/share/` after changing either.
    - **What one shows:** the title beside the photograph picked to lead a service's, a town's or a company's page, or else its map with its lines lit; a trace's first photograph, or else its place marked with a dot on the map; the whole network for `/history` and the indexes of lines and towns; the tram where a page has none of these.
    - **A photograph under a license has its credit and the license's name on the picture,** which the license asks for wherever the photograph is shown. Keep it.
    - **The build fetches each photograph from `photos.eastbaytrams.org`,** three tries and then it stops, and keeps it in `node_modules/.cache/share-photographs/`. So a build needs the network, in CI too.
    - **Northbrae must have every letter of a title:** the build stops at one it lacks.
    - **Under 600 kB each,** WhatsApp's limit, which the check holds.
    - **They cost a build about 5 seconds,** 18 against 13. Moving the icons and the front page's `og.png` off `render.py` the same way is not done.
- **A page's date is the day its record last changed,** from git, by `src/lib/modified.ts`: the sitemap's `lastmod`, the `Article`'s `dateModified` and `article:modified_time`. Never write a build's date into any of them: a search engine trusts them only while they are true. An index has none. **The build needs the whole git history,** and stops in a shallow checkout: the workflows check out with `fetch-depth: 0`.
- **`max-image-preview:large`** is the one robots tag a listed page has. Add no `nosnippet` or `max-snippet`: a snippet is what an AI summary cites. No `llms.txt`: Google reads none.
- **The 404 page also answers at `/404`,** with status 200, because it is built as a page. It is marked `noindex` and nothing links to it.
- **A page that should not be listed** does not use `PageHead`: it writes its `<title>` and `<meta name="robots" content="noindex" />` itself, as the 404 page does, and its path goes in `UNLISTED` in `src/routes/sitemap.xml/+server.ts`.
- **A page whose address is filled in from data,** in a folder named like `[slug]`, stops the build at the sitemap until its real addresses are given in `FILLED` there.
- **Not done:** the site is not registered with Bing Webmaster Tools. That is the owner's to do: importing the site from Google Search Console needs no DNS record. The development pages are not marked `noindex`: no build publishes them.

## Publishing

The site is served by a Cloudflare Worker named `eastbaytrams-site`, in the campaign's own account. Cloudflare serves the files in `build/` as they are, without running code. The Worker's only code is the counting, under "Counting" above. `wrangler.jsonc` is its whole config.

- **A push to `main` publishes.** `.github/workflows/deploy.yml` runs when anything under `site/` changes, or anything the build borrows or reads: the colors, the font files, the tram drawings, the records under `data/`, the maps the pages read and `photos/images.json`. It runs `scripts/check.sh`, which builds the site into `build/`, then `wrangler deploy`, which uploads that folder and the Worker's code. Never deploy by hand, and never change the Worker in the Cloudflare dashboard.
- **The free plan is enough,** and the site must stay within it. Requests for static files are free and unlimited. The limits are 20,000 files and 25 MiB a file. The Worker's code has a limit of 100,000 runs a day, which "Counting" says how the pages are kept clear of. Ask the owner before having code run for more addresses.
- **One address.** The Worker answers only at `eastbaytrams.org`. Its `workers.dev` address and per-version preview addresses are off. `www.eastbaytrams.org` redirects to it, by a rule in `infra/`, not by the Worker.
- **The domain** is attached as a custom domain in `wrangler.jsonc`, which has Cloudflare make the DNS record and certificate. So `infra/` holds no record for the bare domain, and must not gain one.
- **Wrangler's version** is pinned in the deploy workflow. Raise it there on purpose, never to `latest`. The workflow turns off `.npmrc`'s 7-day wait for that one command, so a pin newer than that still installs.
- **Wrangler, not Cloudflare's newer `cf` CLI.** It was chosen when the repo had no Node project, because `cf` is configured by a TypeScript file. The site is a Node project now, and the choice has not been looked at again.
- **The token.** The workflow reads the repository secret `CLOUDFLARE_API_TOKEN`: an account API token of the campaign's account with two permissions and no more: Workers Admin on the account, which a deploy needs to create the Worker, and Workers Routes Write on the eastbaytrams.org zone, which attaching the domain needs. It is a different token from the one in `infra/.env`. Only the owner makes it or sets the secret. Never print or handle its value.
- **Undoing a bad publish:** revert the commit and push. The push publishes the previous state.

## Looking at it

Start the `site` server from `.claude/launch.json`, which runs the dev server, and open `/`. Check it at phone width as well as on a wide screen. Before a push that changes the front page, compare it with the live one. After a push, look at <https://eastbaytrams.org> itself.
