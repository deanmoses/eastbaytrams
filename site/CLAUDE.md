# The website

The source of eastbaytrams.org. For now it has one page a visitor sees, the campaign's front door. A push to `main` publishes it, as "Publishing" below explains.

## SvelteKit, built to plain files

The site is a SvelteKit project. Its build writes every page ahead of time to a plain HTML file in `build/`, and the Cloudflare Worker serves those files with no code of its own. The owner's plan for this is in `docs/history-pages.md`, under "Build strategy". The site moved from hand-written HTML on 27 December 2026.

- **The build never runs Python.** What it borrows from the rest of the repo is already built and committed there.
- **The code is TypeScript,** under every check the compiler offers: `tsconfig.json` lists them. Components are `<script lang="ts">`. Node runs `assets.ts` and the tests as they are, with no compile step, so a relative import ends in `.ts`, and syntax Node cannot strip (enums, namespaces, parameter properties) is an error.
- **This is SvelteKit 3,** which differs from version 2 in ways older notes get wrong: its config is in `vite.config.ts`, there is no `svelte.config.js`, `$lib` is written `#lib`, and `$app/environment` is `$app/env`. Look up its current docs before changing the config.

## What is here

- `src/routes/` — the pages. `+page.svelte` is the front page. `404/+page.svelte` is what any address with no page answers: the build writes it to `404.html`. `+layout.ts` holds the options every page shares, and `+layout.svelte` loads the two stylesheets every page shares and puts the footer under every page.
- `src/routes/dev/` — pages for development only, which no build publishes. "Development pages" below.
- `src/app.html` — the frame every page is set in, with the icons. It names no stylesheet and no font: the build adds those. It wraps the page in `<div data-page>`, which SvelteKit asks for so that what a browser extension adds to the body cannot break a page that runs in the browser. `src/style.css` makes the wrapper take no space.
- **Components and CSS have rules of their own** in `.claude/rules/svelte.md`: where a style goes, the scales of sizes and spaces, and how a component is written. It loads by itself when a component or `src/style.css` is opened with the Read tool, but not by a search. Read it before planning a change to either.
- `src/lib/blocks/` — the blocks pages are made of, each a component with its own styles: the double-bordered frame, the hero poster and the masthead plate that sit in it, the title lettering, the row of squares, the head of a plain page (`PageTitle.svelte`), the ruled list of facts under it (`Facts.svelte`), the figure a map sits in on a page of text (`MapFigure.svelte`), and a note under a table cell's own words (`CellNote.svelte`), all four of which the route and city pages use, a date in words marked up as a `<time>` (`DateInWords.svelte`), and the footer.
- `src/lib/map/` — the network map component. "The network map" below.
- `src/lib/routes/` — joins the files a route page is made from. "Route pages" below.
- `src/lib/cities/` — the same for a city page. "City pages" below.
- `src/lib/systems/` — the same for a system page. "System pages" below.
- `src/lib/lookup/` — street lookup's code. "Street lookup" below.
- `src/style.css` — what every page shares: the typeface, the reset, short names for the palette, the scales of type sizes and spaces, how plain text is set, and how a page prints. `.claude/rules/svelte.md` says what goes in it.
- `src/built/` — `colors.css` and the font files, made by `assets.ts`, below. Git ignores it. Never edit it by hand.
- `src/lib/pictures/` — the pictures pages show. The build writes each at several widths and in newer formats, as `.claude/rules/svelte.md` says.
- `src/hooks.server.ts` — runs as each page is built, and has the page's head preload the bold face of the typeface, which the title is set in. The regular face, used by map lettering alone, is left to load when needed.
- `src/pictures.d.ts` — the type of a picture imported with its widths.
- `static/` — files published as they are, at the same path: `static/robots.txt` is served at `/robots.txt`.
- `static/_headers` — the headers Cloudflare adds to the files it serves: the ban on framing and the referrer policy on every file, and a year's caching on the files under `/_app/immutable/`, which the build names after their contents. It is read by Cloudflare and never served. No local server sends them.
- `static/robots.txt` — what search engines read first: everyone may index the site, and where its sitemap is.
- `src/routes/sitemap.xml/+server.ts` — writes `sitemap.xml`, the list of the site's pages, from the pages under `src/routes/`.
- `src/lib/site.ts` — the site's address and names, for the places that must give a whole address.
- `static/built/` — files made by `assets.ts` and `render.py`, below. Never edit them by hand.
- `assets.ts` — the part of the build that copies shared assets from the rest of the repo into `static/built/` and `src/built/`.
- `check-docs.ts` — a check of the whole repo's docs, not of the site: every file and npm script a doc names is there. It is here because `site/` is the repo's one Node project. `scripts/lint.sh` runs it.
- `tsconfig.json`, `src/maps.d.ts` — what the type check reads, and which type each map data file has.
- `svelte-options.ts` — the Svelte compiler's options, in a file of their own so that the build and the lint read the same ones.
- `eslint.config.ts`, `prettier.config.ts`, `stylelint.config.ts`, `knip.jsonc` — the lint's config. "The lint" below.
- `.npmrc` — npm refuses a Node older than `package.json` allows, and never picks a package version less than 7 days old.
- `vite.config.ts` — the build's config: SvelteKit, its static adapter, the content security policy, and the step that keeps development pages out of `build/`.
- `package.json`, `package-lock.json` — the Node packages, at exact versions. Dependabot raises them, as "Dependency updates" below says. To raise one by hand, commit the lockfile with it. `allowScripts` in `package.json` says which packages may run a script when installed: none do.
- **TypeScript stays at 6,** not 7. The owner chose 6 on 27 December 2026, because `svelte-check` calls its TypeScript 7 support experimental and needs a helper package for it. The lint's typed rules also need it: they come from typescript-eslint, which does not take TypeScript 7 yet (8.76 allows below 6.1). TypeScript has no part in building the site.
- `wrangler.jsonc` — the config of the Cloudflare Worker that serves `build/`.
- `art/` — small pages that draw the site's pictures: the icons and the link-preview picture. They are sources, not part of the site.
- `render.py` — photographs the pages in `art/` into `static/built/`. It needs a Mac with Google Chrome, and Node.
- `build/`, `.svelte-kit/`, `node_modules/` — made by the build and by `npm ci`. Git ignores them.

## The build

It needs Node 24 or later. `.node-version` names the version CI and the deploy use, and is the one place to change it. Run these in `site/`:

- `npm ci` — installs the packages, once, and again after `package-lock.json` changes.
- `npm run dev` — the dev server, with every page including the development pages. The `site` entry of `.claude/launch.json` starts it on port 5183, or on a free port when another session's server holds that one.
- `npm run build` — writes the site to `build/`, without the development pages. This is what gets published.
- `npm run build:dev-pages` — the same, with the development pages kept, to look at them as built files. Never publish this build.
- `npm run preview` — serves what the last build wrote, as the live site would. The `site-built` entry of `.claude/launch.json` starts it.
- `npm run check` — the type check of the pages, components and build scripts, by `svelte-check`. A warning fails it.
- `npm run lint` — the lint, below. `npm run format` rewrites files the way its formatter wants them, and `npm run lint:fix` applies the fixes ESLint and Stylelint can make themselves.
- `npm run quality` — format, lint, type check and tests in one, to run before a commit. It does not build: `scripts/check.sh` does.
- `npm test` — the tests of the code in `src/`, run by Node's own test runner.

`scripts/check.sh` runs the repo's lint, then this lint, the type check, the tests and the build, and fails if a development page or a map is in `build/`. Nothing built is committed, so there is nothing to refresh by hand after a change to the colors, the font or the tram: the next build picks it up. The deploy runs when one of those changes, as "Publishing" says.

`assets.ts` runs at the start of every build and when the dev server starts. Git ignores what it writes. It writes `colors.css` and the font into `src/built/`, for the build to bundle under addresses named after their contents, and the tram drawings into `static/built/`, to be published as they are:

- `colors.css` — every color in `style/colors.tokens.json` as a CSS variable. The token `{color.livery.bay-teal}` becomes `--color-livery-bay-teal`.
- `Northbrae-*.woff2` — the campaign typeface, from `fonts/northbrae/fonts/`.
- `tram-*.svg` — the tram drawings, from `models/tram_car/drawings/`.

`render.py` adds the pictures to the same folder, and these are committed:

- `favicon.ico` — the tab icon: 16 px from `art/icon-tiny.html`, 32 and 48 px from `art/icon-small.html`.
- `icon-192.png` — the same icon, larger, for search results, from `art/icon.html`.
- `apple-touch-icon.png` — the icon on a phone's home screen, from `art/touch-icon.html`.
- `og.png` — the picture in a shared link's preview, 1200 by 630, from `art/og.html`.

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

## Development pages

A page under `src/routes/dev/` shows work the owner has not approved for the live site. The dev server serves it. Every build renders it, which proves it still builds, and then `vite.config.ts` deletes it from `build/`, and `scripts/check.sh` fails if one is still there.

- **Never link to a development page** from a page a visitor sees. The sitemap leaves out everything under `/dev`.
- **`/dev`** is the index of the development pages, where the owner starts: a link to each page below, with a line on what it shows. Its list is written by hand in `src/routes/dev/+page.svelte`, so a new development page needs a line there.
- **`/dev/type`** is a specimen of `src/style.css`: every type size and space, and each plain element a long page will use. Look at it after changing that file.
- **`/dev/routes`** is the index of the route pages, and **`/dev/routes/24-dwight-way`** one of the pages it links to, one for each old tram line and train line. "Route pages" below.
- **`/dev/cities`** is the index of the city pages, and **`/dev/cities/berkeley`** one of the 11 it links to. "City pages" below.
- **`/dev/systems`** is the index of the system pages, and **`/dev/systems/key-system`** one of the 3 it links to. "System pages" below.
- **`/dev/front-map`** is the candidate for the front page, for the owner to judge: one line at a time over today's shore and streets, with a card of its facts, every line and town name a link. Its five lines are stand-ins, named in the page.
- **`/dev/suspects`** shows where the old network's data needs a second look. `src/lib/map/suspects.ts` finds the places whose shape looks wrong: a hook or spike, a step sideways, a stub, and a kind of line that stops where the file marks no end. The page rings and lists them, then lights the lines whose best evidence is a guess or an inference. A suspect is fixed in `maps/network/`, never here, and not every suspect is a fault: a hill street winds. The thresholds are at the top of that file. `suspects.test.ts` tests it on made-up lines, then holds the real file to `maps/network/suspects-accepted.json`, the faults that folder has let stand: a suspect with no entry there fails the test, and so does an entry that matches no suspect. So a push of map data with a new shape fault is refused. The fix is in `maps/network/`: mend the fault, or list it with a reason.
- **`/dev/maps`** shows the network map component drawing the combined geometry file in several ways, and is where another treatment of the map is tried: the track of about 1916, the routes of 1932, the shared streets close up, a route and a track line lit up, and what one source shows. Its controls change what is drawn and lit.
- **`/dev/near`** is street lookup: a visitor gives a place, a street and a house number or cross street, and is told which old lines ran within a walk. "Street lookup" below.

## The network map

`src/lib/map/NetworkMap.svelte` draws the old network as SVG, from `maps/network/data/network.geojson`, the combined geometry file that `maps/network/` builds and commits. It moved to that file from the two layer files, `routes.geojson` and `track-1916.geojson`, on 27 December 2026, and nothing in `site/` reads those two now. `docs/history-pages.md` plans it, under "Network map". **No map is approved for the live site:** the owner has not approved one, and the route data is a first reading with known gaps, listed in `maps/network/CLAUDE.md`. Ask the owner before putting the component on a page a visitor sees. When a map is approved, take the test for one out of `scripts/check.sh`, which fails today on any built page that holds a map.

- **It takes** the `network` (the contents of `network.geojson`), the `water` (the contents of `water.json`), the `frame` to show as west, south, east and north, and optionally `show` and `lit`. `show` says which lines to draw, and with none the whole network is drawn. `lit` says which of those to light up: the rest are drawn faint, and with no `lit` every line is at full strength. `labels`, `plate` and `plateKey` add lettering and a title plate, in the form of `maps/network/labels.json`.
- **`show` and `lit` are the same kind of filter,** on a line of one kind on one stretch of street: `kinds`, such as `['tram']`; `layers`, `['track']` or `['routes']`; `track`, a list of track line ids, such as `['key-berkeley']`; `routes`, a list of route ids, such as `['key-6']`, or `'all'` for any numbered route; `towns`, a list of cities by name, such as `['Berkeley']`, for the lines inside their limits of today; and `date`, which finds what a source of that date shows or a route used on it, matching by how the date starts. A line must meet every condition given. `{ layers: ['track'] }` is the track of about 1916 and `{ layers: ['routes'] }` the tram routes of 1932.
- **Filters take ids, and a reader sees numbers and names.** `maps/network/CLAUDE.md` says how the ids are made, under "How a route is written". Each of a stretch's `track_lines` carries its kind, so a track line's id chooses that line alone on a shared street, and the track layer is each kind it has a line of there. The component reads `track_lines` and not the older `track`, the list of bare names.
- **A shared street is drawn as parallel lines.** Where a stretch carries more than one kind, each is drawn 6 px from the next. A line lies on the side it turns off by, and keeps that side along shared stretches that follow one another, so none crosses another. A line that carries on alone eases back to the middle of its street, and a line that meets a shared stretch bends to meet its own kind there. Only kinds that `show` draws take a place.
- **Links.** `links` makes a link of each route or line of track it names, along the whole of its line, highlighted under the pointer; `onpoint` tells the page which one the pointer is on. With `onpick` a click on a line calls the page and does not follow the link, as the show does to put that line's card on the map; the card is then the link to the line's page. A label with an `href` is a link too. `solo` shows one line alone: every line faint and that one drawn in over them.
- **`base`** draws today's streets and landmarks under the lines, from `maps/base/data/` through the `#base` alias.
- **A new page's map is two calls:** `pageMap(frame)` from `src/lib/routes/map.ts` in its `+page.server.ts`, and `PickMap.svelte` to draw what that returns. The look comes with them, so a page sets none of its own. A map more than 0.25 degrees wide gets no minor streets, which would add some 760 kB.
- **The base and the links cost page weight,** which a live page would need brought down. The base adds about 180 kB on a map of the whole network, 60 kB on Dwight Way's, 410 kB on College Avenue's and 530 kB on Oakland's, and the links and cards about 110 kB more on each, on pages of about 700 kB before either.
- **A label marked `yields` gives way** to lettering already set, in the order the labels are given, and a town's name to the lit lines too. `pageMap()` puts the towns before a page's own street names.
- **`PickMap.svelte`** makes a link of each line that has a page, and a click lays the line's card on the map, in the corner `clearCorner()` in `drawing.ts` finds farthest from it. On a small map no corner may be clear. With scripts off a click leads straight to the line's page. A route's page sets `strong`, which draws its lit line heavier. City and system pages cannot: two lines that share a street are drawn 6 px apart.
- **`LineCard.svelte`** is the card, which `PickMap.svelte` and `RouteShow.svelte` both lay on the map.
- **`RouteShow.svelte`** is the map showing one line at a time, with a card of facts and controls to stop, step and pick. The card lies over the map, in the corner the lit line keeps most clear of, which `clearCorner()` in `drawing.ts` finds, and under the map where the map is narrow. `/dev/front-map` gives it a frame with the bay on the left, so the card lies on water. Before the browser starts it, it is the whole network beside a list of links.
- **It draws at build time,** so the map is in the page's HTML and shows without JavaScript, and it draws the same in the browser.
- **A page reads the data in its `+page.server.ts`,** through the `#maps` alias for `maps/network/`, as `src/routes/dev/maps/` does. The site only reads that folder. Never edit it from here.
- **`types.ts` holds the shapes of the map data files,** written by hand from `maps/network/CLAUDE.md`. Nothing checks them against the files but the build and the test, which read every one. A `Label` is set by `px` on the drawing or by `at` in the world, never both, and only one set by `at` can follow a street with `beside`: the type holds a label written in the site's code to that, and the test holds the labels files to it. A file of a new shape needs its type there and a line in `src/maps.d.ts`.
- **`drawing.ts` holds the arithmetic,** apart from the component, so that street lookup and the year slider can use it: the projection, the filters, joining stretches of one kind into chains so that dashes and corners carry on, laying shared streets side by side, which ends get a dot, and how far a point is from a line.
- **Dots mark the ends of the rails.** With the whole network drawn, a dot goes at each point the file marks `last`. With only some of it drawn `last` no longer answers, since a line may end where one that is not drawn went on: then a dot goes at each point of the file where one drawn stretch ends and no other comes within 45 m. A point the file marks `goes_on`, where the line carried on beyond what is drawn, never gets a dot.
- **Its test** is `drawing.test.ts`: every kind of line on every stretch of the file is drawn, in one unbroken chain, shared stretches apart and the rest down the middle, and the layer and track-line filters find what the file holds. Nothing tests the SVG the component writes: look at `/dev/maps` after a change.
- **Two lines of one kind side by side on a street are a fault in the data,** not something to work around here. `maps/network/CLAUDE.md` says where to look, under "A divided street is traced along one roadway".
- **The frames and lettering** of the Python build's two pictures are in `maps/network/labels*.json`, which `/dev/maps` borrows, less their town names.
- **Town names** come from `townNames(frame)` in `src/lib/routes/towns.ts`. Their places were set by eye on the city pages and the indexes: look at those after moving one.

## Route pages

A page for each old tram line and train line, which `docs/history-pages.md` plans under "Route pages": the 23 numbered routes of the 1932 list, each tram line of the track layer that none of those routes ran on, sixteen so far, and each train line of that layer, fourteen. All are built as development pages, with an index of them at `/dev/routes`. **No route page is live:** the owner has not yet approved the layout, and a route page holds a map, which "The network map" above says is not approved for the live site.

- **A page is made from four places,** and holds no fact of its own. `data/routes.json` has the page's address, name, towns, history and what the history rests on, written by hand. `maps/network/network.json` has the route's streets, ends, notes, opening and closing dates and the old names of streets; `maps/network/sources.json` the sources those cite; and `maps/network/data/network.geojson` its lines. `maps/buses/overlaps.json` has the buses. The site only reads them, through the `#data`, `#maps` and `#buses` aliases.
- **`src/lib/routes/routes.ts` joins them.** `routePages()` returns every route's facts: its heading, ends, length, the streets it ran along with the other routes on the same rails, the routes it met, the buses that follow it, the frame and street lettering of its map, and its sources. It reads no file, so the page and the test both hand it the files' contents. `types.ts` beside it holds the files' shapes.
- **Files join on a route's permanent id,** such as `key-24`, which `maps/network/CLAUDE.md` describes under "How a route is written". The content file, the route list, the geometry file and the bus overlaps all carry it, and the map lights a route up by it. The route's number, `24`, is only shown.
- **A line of track gets a page by being named in `data/routes.json`,** by its id, such as `ot-broadway-terrace`. Its page is made as a route's is, from its entry in the track layer of `network.json`, with `kind` set to `line`: it has no number, its heading is "The Broadway Terrace line", and the map lights it among the track, not the routes. `docs/history-pages.md` says which lines get one. A line the routes ran all of gets none.
- **A train line is a third kind of page,** `train`, made as a tram line's is: every line of the track layer whose `kind` is `key` or `sp`, five of the Key Route's and nine of the Southern Pacific's. Its heading has its company, as "The Southern Pacific's Shattuck Avenue line", since a tram line may be named after the same street, and its address has it too: `key-route-berkeley`, `southern-pacific-shattuck-avenue`. The map lights it among the track, in the trains' green. The page says "train" and never "tram" of it.
- **The pages are of track lines, not of the lettered services.** The data has no A, B, C, E, F or H. A letter is told on a page only as another name in `data/routes.json`, where the research ties that line to it, and the history there says what the tie rests on.
- **Only a train's running along streets is drawn,** so its length is always given "as far as it is drawn", and "or more" on the index. No train line has a `caveat` yet, so none has "What is not certain": what is not drawn of each is in its `note`, which is not shown.
- **On a train's page the street table's last column is the tram routes on the same street.** Trains and trams did not share rails.
- **The build stops** when a route of the list has no entry in `data/routes.json`, an entry names neither a route nor a line of track, or two entries share an address. The test fails when a train line of the track layer has no entry.
- **A section with no data is left off the page.** Never fill one in.
- **No page's copy gives the date of the 1932 list.** The owner ruled on 27 December 2026 that a reader has no interest in it. A page's sources name the list.
- **Two routes met** where their lines come within 25 m: they shared a street where the geometry file puts both on one stretch, and otherwise they crossed or touched. A bus is named when it runs all day along a tenth of the route or more. Both settings are at the top of `routes.ts`.
- **The map frames itself:** the route, a margin, and a shape between upright and wide. Its street names are set along the longest stretch of each street.
- **Every route is drawn.** `NOT_DRAWN` in the test lists the routes the route list gives no streets for, and is empty.
- **Dates.** A date the source does not give outright is told with its `by`, `after` or `about`. Every date is in the page's table with its source, linked to the issue it was read in where the data has one.
- **What ran is told only where it was not always electric.** A route that only ever had electric cars says "Opened". One that had horse, cable or steam cars says "Opened as a horse line", and a later opening of the same part reads as the change: "Became an electric line". The route list marks such a change with `from`, the kind of car that ran before, and the page reads that.
- **Old street names** are told under a street in "Along the line", each with where it applied, in the data's own words. Where the data says that is not stated, with or without a researcher's guess after it, the name is told without it: `wasCalled()` in `src/lib/routes/routes.ts` writes the sentence for both the route and the city pages. Each is a row of its own under the street's row, never inside the street's header cell, which a screen reader says again with every cell of the row. A name is left out when it went before the route's first opening, or belongs to a town the route did not run through, by the route's towns in `data/routes.json`.
- **The map's street names keep clear of each other.** The route's own streets are set first, longest first, then up to 14 of the other streets that carried a line. Each name is taken to cover a straight piece of ground along its street, and one that would come too near another is left out. One of the other streets also gives way to a town's name. The settings are at the top of `routes.ts`, and assume the map is drawn 1200 px wide.
- **At most four buses are named,** longest first, each with its operator. The credit under them is the bus data's own `credit`, which names every operator counted.
- **`src/lib/routes/built.ts` reads the files once,** through the aliases, and hands every route's page to the two pages that show them: `src/routes/dev/routes/[slug]/`, a route's page, and `src/routes/dev/routes/`, the index. Every route of the list has a page, so a new route in the list and in `data/routes.json` gets one with no change here. Look at it after: a route's map and wording are only as good as its data.
- **The index** draws the map of every line, in the frame of `maps/network/labels.json`.
- **The index lists** a row for each page in three groups, the numbered routes, the other tram lines and then the trains, a table to a company: its towns, its length and the years it ran. The years in its opening sentence are the trams' alone.
- **The index's map shows the trains too,** since 27 December 2026: it draws the whole network, with a caption that says which line is which. A train line in the list has to be findable on the map above it, and `docs/history-pages.md` rules that the map shows more than trams.
- **The facts at the head of a page** give the route's ends, as "Ran between" for two and "Ended at" for any other number, since a route can branch or be drawn in part; and its first opening and last closing, plainly where one date holds for the whole route and as "First opened" and "Last part closed" otherwise. A change of what ran is not an opening.
- **"Run by"** gives the line's `company`. A route's is the Key System. A line's is the company of the 1911 map, and unless that is the Key System or the Southern Pacific the page adds "in 1911", because Oakland Traction, the Key Route and the East Shore and Suburban merged into another company in 1912: never write that such a company ran a line after that. The words link to the page of the system the line belonged to, which `systemOf()` in `src/lib/systems/systems.ts` finds by the line's id, and so does each company's heading over the trains on the index. So a Key Route train line reads "Key Route, in 1911", though its trains ran until 1958 under later names. The Southern Pacific kept its name; the Interurban Electric Railway ran its trains from December 1938, which a line's history says.
- **A route's `caveat`** is shown under "What is not certain": the data's own sentences for a visitor on what is not drawn and what is in doubt. Its `note`, written for a researcher, is not shown, and neither is a date's.
- **A page's sources** are what its dates cite and what shows a line of its own kind on its streets, then what its history rests on, from `sources` in `data/routes.json`. A map that shows only the tram on a street is not cited on the train's page.
- **The lines a page met** are the routes by number, then the tram lines, then the trains by company. A tram's page and a train's name each other.
- **The test** is `src/lib/routes/routes.test.ts`: every route has one page and an address of its own, every drawn route has a map, streets, buses and sources, the map lights each route by its id and in its own kind, every date cites a source, every train line of the track layer has a page, and route 24 and the Key Route's Berkeley line come out as the files have them.
- **To go live,** a page needs these, none done yet: the owner's approval of a map; a move out of `dev/`; `PageHead` for its head, in place of the title and description it writes itself; its addresses taught to `src/routes/sitemap.xml/+server.ts`; `data/**`, `maps/network/**` and `maps/buses/**` added to the paths that start the deploy in `.github/workflows/deploy.yml`; and the bus operators' credit kept wherever the buses show.

## City pages

A page for each of the 11 cities the old network ran in, which `docs/history-pages.md` plans under "City pages". All are built as development pages, with an index of them at `/dev/cities`. **No city page is live,** for the reasons no route page is. They are made the way the route pages are, and what "Route pages" above says of data, sections and going live holds here too.

- **A page is made from five places.** `data/cities.json` has the city's address, its first and last tram and its history, and `data/remnants.json` what is left to see there, both written by hand. `maps/network/data/towns.json` says which cities there are. `maps/network/data/network.geojson` has the lines, each with the `town` it lies in, and `maps/network/network.json` the old street names and the train lines' names. The route pages give the links.
- **`src/lib/cities/cities.ts` joins them.** `cityPages()` returns every city's facts: the routes and lines that ran in it with their length there, its train lines, its streets that carried rails, its remnants, the cities its lines ran on into, the frame and lettering of its map, and its sources. `types.ts` beside it holds the files' shapes, and `built.ts` reads the files once for the pages.
- **A city is today's city limits.** A line belongs to the city the geometry file puts it in, and one outside every city, as in Kensington or Ashland, is on no page. Every length on a page is of the lines as far as they are drawn, inside those limits.
- **The build stops** when `data/cities.json` and the limits file do not hold the same cities in the same order, two cities share an address, a remnant names a town that is no city, or a route page names one.
- **"Tram lines" counts what the page lists** under "The lines that ran here": the numbered routes and the other tram lines together, with no year. A count of the numbered routes alone is not given: those are the routes of the 1932 list, which was not the network's peak, and "Route pages" above rules that no page's copy gives that list's date.
- **The page answers the question first:** "Yes. Trams ran along 22.9 miles of Berkeley's streets." The first and last tram follow where `data/cities.json` has them, each with its source in a table lower down.
- **The map lights the city's own lines,** by the `towns` filter of the map component, among the whole network drawn faint. It frames itself round those lines, as a route's map does.
- **"The lines that ran here"** lists the numbered routes of 1932, then the other tram lines, then the trains, each with its miles in the city. A route or line with a page is linked. A tram line of the track layer with no page is named, unlinked, where it ran in the city on a street that no tram's page covers, as the East Shore and Suburban's line does in San Pablo. Every train line has a page, and is linked by its page's heading.
- **Streets are listed longest first,** each with what ran on it and its old names in that city. An old name is left out when it went before the earliest opening of any line on the street. That opening is of the whole line, not of the street, so a name can be told that went before the street's own rails.
- **"Where the lines went on to"** links the cities a line of this one runs straight on into: the geometry file cuts a line at a limit, so the two cities share the point. Hayward has none, since Ashland and Cherryland lie between it and San Leandro.
- **A route page links each of its towns** to that city's page, and `built.ts` hands it the addresses.
- **The index** draws the whole network and a row for each city: its tram lines, its miles of tram streets and the years its trams ran, where known.
- **The test** is `src/lib/cities/cities.test.ts`: every city of the limits file has a page, lines, streets and a map that lights only its own lines, a route's towns in `data/routes.json` are the cities the map puts 150 m or more of it in, every remnant is on its own city's page, and Berkeley comes out as the files have it.
- **To go live,** a city page needs what a route page does, and a move to its address at the top level, as `/berkeley`, which `docs/history-pages.md` gives.

## System pages

A page for each old system, a company's trams or trains with the companies it grew out of, which `docs/history-pages.md` plans under "System pages": the Key System, the Southern Pacific's red trains and the East Shore and Suburban. All are built as development pages, with an index of them at `/dev/systems`. **No system page is live,** for the reasons no route page is. They are made the way the city pages are, and what "Route pages" above says of data, sections and going live holds here too.

- **A page is made from four places.** `data/systems.json` has the system's address, names, companies, dates, history and what is not certain, written by hand. `maps/network/network.json` has every route and line with its `company`, and `maps/network/data/network.geojson` their stretches of street. The route and city pages give the links.
- **`src/lib/systems/systems.ts` joins them.** `systemPages()` returns every system's facts: its lines with their length and years, the cities it ran in, its length of street, the system it joined and those it took in, what its map lights and frames, and its sources. `types.ts` beside it holds the file's shape, and `built.ts` reads the files once for the pages.
- **A line belongs to a system by its `company`.** A system's `companies` in `data/systems.json` name the companies of the network file whose routes and lines are its own. The Key System takes `Key System`, `Oakland Traction` and `Key Route`; the other two take the company of their own name.
- **The build stops** when a company of the network file is in no system or in two, a system names a company no line has, two systems share an address, or one is merged into a system that is not in the file.
- **"Its lines" lists three groups:** the numbered tram routes, the other tram lines, and the train lines, each with its miles as drawn and the years of its first opening and last closing. A route or line with a page is linked, by reading the route pages through `src/lib/routes/built.ts`, and every train line has one.
- **A tram line of the track layer with no page is left off** where a numbered route of its own system ran on its rails: it is a grouping of streets made for reading the maps, such as "West Oakland", and those routes' pages tell it. So the Key System's page lists no such line. A city's page differs: it names one where it ran in the city on a street no page covers. One whose rails carried only another system's routes is listed, with those routes named and linked under it: the East Shore and Suburban's lines on Macdonald Avenue and San Pablo Avenue, which the Key System's route 1 ran on.
- **A train line is named without its company,** as "The Berkeley line", since the page's heading has said whose it is. A tram route or line is named by its page's heading, and a line with no page as the track layer has it, less the company.
- **A line's years are two columns,** its first opening and its last closing, as years. They are of the whole line, so the parts of a long route opened and closed at other times, and the page says so under the table. A blank is a date the data does not have.
- **Lengths count a stretch of street once for a system,** as tram streets where the system had a tram line or route on it and as train streets where it had a train. A street two systems used is counted for each: the Key System's route 1 ran on the East Shore and Suburban's rails in Richmond.
- **The map lights the system's lines** among the whole network drawn faint, and frames itself round them. The map component's filters choose by kind or by track line and cannot choose "these routes or those track lines", so `litFor()` in `systems.ts` tries each filter that could fit and keeps the one that lights all of the system's lines and the least besides. The Southern Pacific is lit by its kind and the East Shore and Suburban by its track lines, both exactly. The Key System is lit as every tram line and every Key Route train, which lights the East Shore and Suburban's lines too: the page's `alsoLit` names them and the map's caption says so. A filter by company in `src/lib/map/` would mend it.
- **A map more than 0.12 degrees wide has no street names,** only the towns' names. That is the Key System's and the Southern Pacific's.
- **The facts at the head of a page** are the dates that `data/systems.json` gives a `label`, the miles of tram and train streets, the cities, and the system it became part of or took in. Every date is in the table under "Its story" with its source.
- **No page says a company ran a line after it was merged away in 1912.** The years beside a line are the line's own, whoever ran it, and the page says so under the table.
- **Route and city pages do not link to a system's page yet.** For a route's page, `systemOf(pages, id)` in `systems.ts` gives the system of a route or line by its permanent id, and each system's `ids` lists them. For a city's page, each system's `cities` names the cities it ran in. Read `pages` from `src/lib/systems/built.ts` in the page's `+page.server.ts`, not in `src/lib/routes/built.ts` or `src/lib/cities/built.ts`, which it imports.
- **The index** draws the whole network and a row for each system: the years its lines ran, how many cities it ran in, and its miles of tram and train streets. The years are worked out, as the first opening and the last closing of any of its lines in the network file, and not read from the dates in `data/systems.json`.
- **The test** is `src/lib/systems/systems.test.ts`: every route and line of the network file is in one system, by its company; a company left out stops the build; every system has dates, lines, cities and a map that lights all of its lines, and names any other system it lights too; a line is linked where it has a page; and the three systems come out as the files have them.
- **To go live,** a system page needs what a route page does, and an address, which is not decided: `docs/history-pages.md` says so.

## Street lookup

"Were there trams near you?", which `docs/history-pages.md` plans under "Street lookup". It is a development page, `/dev/near`. **It is not live,** for the reason no route page is: it holds a map.

- **The answer is worked out in the browser.** The page is built with its form and nothing else. When a visitor chooses a place, it fetches that place's two files, and from then on what is typed goes nowhere. Never send an address to a server, this site's or another's. The page does not tell a visitor so: the owner cut "What you type stays on your device" on 27 December 2026, as a claim few would think of and none could check.
- **Two addresses hand over a place's files,** each built ahead of time to a plain file for each place: `/dev/near/places/berkeley.json` is the address file as `maps/addresses/` built it, and `/dev/near/base/berkeley.json` today's streets and landmarks in and about a mile round the place, cut from `maps/base/` for the map. `src/lib/lookup/built.ts` reads both, through the `#addresses` and `#base` aliases. The site only reads those folders.
- **`src/lib/lookup/address.ts` finds the spot.** `house()` places a house number on a street and says whether a block's own numbers hold it, `corners()` finds where two streets meet, and `crossings()` lists the streets each street meets, for the cross street list. `maps/addresses/CLAUDE.md` says what the files hold and where they are weak.
- **`src/lib/lookup/near.ts` measures.** `linesNear()` gives every route and track line of the geometry file with how far it is from a point and the nearest place on it, `told()` leaves out a tram line of the track layer where a numbered route ran on the same rails, and `within()` keeps those inside a walk of 800 m, or the nearest alone. It measures for itself, since `offLine()` of `src/lib/map/drawing.ts` does not give the nearest place.
- **The street is picked from the place's own list,** which the page draws itself under the field as a visitor types: up to eight streets that start with the letters, then those with a later word that does. The arrow keys and Enter work it, and it is marked up as a combobox for a screen reader. It is not the browser's `<datalist>`: that showed no list at all in the Claude app's browser pane, and is known to be patchy on phones. What is typed is matched to the list whatever its capitals, and free text is never parsed. The cross street is a list of the streets the chosen one meets. A house number, where given, is used and the cross street is not.
- **A street alone gives no answer yet.** The plan has it; the page asks for a number or a cross street.
- **Two streets that meet twice** give the first corner found. The page does not ask which.
- **The answer is a sentence, then a table.** The sentence counts the lines and names the spot, with no "Yes" before it, as the owner worded it: "Six tram lines, 1 Key Route train line, and 2 Southern Pacific train lines ran within a ten-minute walk of Grant Street at Cedar Street, Berkeley." Its first number is a word, since it opens the sentence. The table has each line with its page linked, what ran and its first and last dates from the route pages, the street it was nearest on, and how far in feet or miles with the minutes on foot. Distances are straight lines, not along the streets, and the page says so.
- **A dropdown's arrow is the page's own,** a solid triangle in the ink set in from the border, in place of the browser's thin one, which the owner found cheap and too near the edge.
- **A field that cannot be used yet is shown, not hidden,** so a visitor sees the whole task and the form does not jump as it is filled. It has a dashed border, its name faded, and a hint in it that says what to do first: "Choose a city first" in the street field, and "Using the house number" in the cross street list once a number is typed. The house number and cross street fields say nothing while no street is chosen: the owner found "Choose a street first" there a distraction from choosing the street.
- **A "no" never says no tram ran there.** It says no line on the map so far, names the nearest drawn, and says some lines are not drawn yet. The map data has known gaps, which `maps/network/CLAUDE.md` lists.
- **The map** shows 1,300 m to each side of the spot and 1,000 m up and down, or as far as the nearest line where that is farther, with today's streets under the whole network and the spot ringed by the component's `marks`. No line is lit: a filter of the component cannot choose a route or a track line, only both. Every line with a page is a link, by the component's `links`: it is highlighted along its whole length under the pointer and leads to its page. Following one leaves the page, and the answer is gone on coming back, until an answer has an address of its own.
- **Not done:** an address of its own for each answer, which the plan's next step is; a narrow phone squeezes the table's four columns; and nothing tests the page itself, only the code under it, in `src/lib/lookup/near.test.ts` and `src/lib/lookup/address.test.ts`. Look at `/dev/near` after a change.

## Rules

- **Colors.** Never write a color value in a page, a component or CSS. Use a variable from `src/built/colors.css`, or one of the short names `src/style.css` gives them. A new color goes in `style/colors.tokens.json` first.
- **No third-party requests, with one exception.** The page loads nothing from another host: no web fonts, and no scripts of its own. Body text uses serif fonts already on the reader's device. The exception is Cloudflare Web Analytics, which the owner chose on 26 December 2026 as the site's only analytics. Cloudflare adds its script to each page as it serves it, so the script is not in the HTML and never shows under a local server. It sets no cookie and stores nothing in the browser. Cloudflare turned it on for the zone by itself, so nothing in `infra/` declares it, and its settings API reports it as off even though it collects. The numbers are in the Cloudflare dashboard, under Web Analytics; they count browsers that ran the script, so readers with an ad blocker are missing, and they are sampled. Add no other analytics.
- **The content security policy** is set in `vite.config.ts`, under `csp`, and SvelteKit writes it into each built page. It allows the site's own scripts, styles, pictures and fonts, and nothing from another host but the analytics. `static/_headers` adds the ban on framing. Before a page loads something from elsewhere, widen the policy in the same commit. `npm run preview` serves the built site with the policy in force: a blocked thing shows in the browser's console there.
- **No contact details.** The domain has no mail service, and the repo is public.

## How the page is made

- **Livery.** The page shows the Bow-tie livery. Which livery leads the campaign is still undecided, as `models/tram_car/CLAUDE.md` says, so this is a placeholder choice.
- **The town list.** The roll of eleven towns in the first section is set in Northbrae Bold in brick, as a line with a weight of its own. The owner asked for it on 26 December 2026. The towns and their order, north to south, come from `docs/research/bay-area-history.md`.
- **Light only.** The page has no dark mode. It is meant to look like printed paper.

## Search engines and shared links

`src/lib/blocks/PageHead.svelte` writes what a search engine or a link preview reads of a page, with the icons in `src/app.html`. The front page adds the structured data in a `<svelte:head>` of its own. It is all static.

- **Title and description** are what a search result shows. Keep the title under about 60 characters and the description under about 160.
- **Whole addresses.** The canonical link, the `og:` tags and the structured data need addresses with the domain, `https://eastbaytrams.org/...`. Everything else in the page stays relative.
- **Structured data** is written into the head by `structuredDataTag()` of `src/lib/structured-data.ts`, which a new page with data of its own uses too. It names the site and the campaign as "East Bay Trams", with "San Francisco East Bay Trams" as the other name. It names no person.
- **The icon is the tram's front view.** At 192 px and on a phone's home screen it is the drawing in `built/`, cropped. In a browser tab that drawing turns to mush, so 32 and 48 px use a simplified drawing of the same car: same outline and colors, a shorter windscreen, a taller teal band, a larger bow-tie and headlight, and no roll sign, corner lamps or wheels. At 16 px even that is too much, so the icon is the bow-tie alone, with the headlight where its points meet, on the livery's teal. The owner chose both on 26 December 2026. A browser picks the size, so an ordinary screen shows the bow-tie and a high-density one the small tram. If the tram's front or the Bow-tie livery changes, redraw `art/icon-small.html` and `art/icon-tiny.html` to match.
- **The 404 page also answers at `/404`,** with status 200, because it is built as a page. It is marked `noindex` and nothing links to it.
- **A new page** puts `<PageHead>` from `src/lib/blocks/PageHead.svelte` at its top, with its own title and description. The component writes the canonical link and the `og:` tags, working the page's address out from where it is, and the sitemap lists the page by itself.
- **A page that should not be listed** does not use `PageHead`: it writes its `<title>` and `<meta name="robots" content="noindex" />` itself, as the 404 page does, and its path goes in `UNLISTED` in `src/routes/sitemap.xml/+server.ts`.
- **A page whose address is filled in from data,** in a folder named like `[slug]`, stops the build at the sitemap until that file is taught the page's real addresses.
- **Not done:** the site is not registered with Google Search Console or Bing Webmaster Tools. That is the owner's to do, and proving ownership takes a DNS record in `infra/`.

## Publishing

The site is served by a Cloudflare Worker named `eastbaytrams-site`, in the campaign's own account. It has no code: Cloudflare serves the files in `build/` as they are. `wrangler.jsonc` is its whole config.

- **A push to `main` publishes.** `.github/workflows/deploy.yml` runs when anything under `site/` changes, or anything the build borrows: the colors, the font files or the tram drawings. It runs `scripts/check.sh`, which builds the site into `build/`, then `wrangler deploy`, which uploads that folder. Never deploy by hand, and never change the Worker in the Cloudflare dashboard.
- **The free plan is enough,** and the site must stay within it. Requests for static files are free and unlimited. The limits are 20,000 files and 25 MiB a file. Adding code to the Worker would bring a daily request limit, so ask the owner first.
- **One address.** The Worker answers only at `eastbaytrams.org`. Its `workers.dev` address and per-version preview addresses are off. `www.eastbaytrams.org` redirects to it, by a rule in `infra/`, not by the Worker.
- **The domain** is attached as a custom domain in `wrangler.jsonc`, which has Cloudflare make the DNS record and certificate. So `infra/` holds no record for the bare domain, and must not gain one.
- **Wrangler's version** is pinned in the deploy workflow. Raise it there on purpose, never to `latest`. The workflow turns off `.npmrc`'s 7-day wait for that one command, so a pin newer than that still installs.
- **Wrangler, not Cloudflare's newer `cf` CLI.** It was chosen when the repo had no Node project, because `cf` is configured by a TypeScript file. The site is a Node project now, and the choice has not been looked at again.
- **The token.** The workflow reads the repository secret `CLOUDFLARE_API_TOKEN`: an account API token of the campaign's account with two permissions and no more: Workers Admin on the account, which a deploy needs to create the Worker, and Workers Routes Write on the eastbaytrams.org zone, which attaching the domain needs. It is a different token from the one in `infra/.env`. Only the owner makes it or sets the secret. Never print or handle its value.
- **Undoing a bad publish:** revert the commit and push. The push publishes the previous state.

## Looking at it

Start the `site` server from `.claude/launch.json`, which runs the dev server, and open `/`. Check it at phone width as well as on a wide screen. Before a push that changes the front page, compare it with the live one. After a push, look at <https://eastbaytrams.org> itself.
