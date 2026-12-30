# East Bay Trams

This repo holds the website eastbaytrams.org and the digital assets for a public campaign to bring trams back to San Francisco's East Bay. The campaign's short name is East Bay Trams, in full San Francisco East Bay Trams. Town pride is strong, so using local names like "Berkeley Trams", "Oakland Trams" in assets is also supported.

The repo is worked on by AI agents, not read by people. Write docs for an agent that arrives with no context. The repo is public: never put private details about the people involved in it, such as contact information. The founder's name is on the About and Press pages. Ask before adding it, or anyone else's name, anywhere else.

Read `docs/brief.md` before any creative work. It is the founding brief.

## Where things are

- `docs/` — the brief, `history-pages.md`, a plan for pages and features about the historic network, and the research in `docs/research/`: `comparables.md` covers other cities' systems, `bay-area-history.md` the historic East Bay network, `tram-towns.md` each town's trams and their first and last days, `traces.md` what the trams left in each town that can still be seen, with the sources and photographs for each, `network-maps.md` the source maps and route list for a map of that network, `street-names.md` what each street of that network was called then and when its name changed, `line-dates.md` when each line opened and closed and how the 1932 route list checks against sources of the time, with `line-dates-evidence.md` the source for every date and the source's own words for each date the map data uses, `track-second-reading.json` a second, independent reading of which streets the 1916 and 1911 maps show rails on, `missing-lines.md` what sources say, in their own words, about lines the map data lacks and streets it holds only in part, for drawing them from, `bay-area-today.md` current politics and rules, `photographs.md` which historic photographs the campaign may publish and where they were looked for, and `open-questions.md` what is not known or settled and where it has been looked for. Read `docs/research/CLAUDE.md` before adding to the research
- `style/` — the campaign colors as design tokens
- `fonts/northbrae/` — the campaign typeface, Northbrae
- `models/tram_car/` — the tram: paint definitions, front and side drawings and a 3D viewer. Draw the tram from these everywhere, so the car is the same in every piece
- `maps/network/` — the historic tram network as a map, traced along today's streets by a script from the records in `data/rail/`. The website's map component draws it. First readings, on development pages only
- `maps/buses/` — which of today's bus routes, AC Transit's and the Emery Go-Round's, run along the streets of each historic line, worked out by a script from the operators' timetable feeds and written to `overlaps.json`. The website's service pages read it
- `maps/shoreline/` — the bay shore of the tram era as data, built by a script from government surveys: the water, the ferry piers and the track on them, for 1931 and 1920. Not yet used by the maps in `maps/network/`, which still draw today's shore
- `maps/base/` — today's East Bay as data, for a faint base under the historic lines: the streets, classed as freeway, major or minor, and the landmarks a resident knows, each with the scale from which a map shows it, built by a script from the Census Bureau's files and a few parks of the US Geological Survey's. The website's map draws it on a development page
- `maps/addresses/` — where each block of each street is and which house numbers it holds, for each town that has a record, built by a script from the Census Bureau's files. The website's street lookup turns an address into a point with it
- `data/` — what the website says that no build can work out, written by hand, as records with a schema. `data/CLAUDE.md` gives their rules:
    - the historic photographs the campaign may publish, in `data/rail/photos/`, each with why it may and where it was taken. What `photos/publish.py` stored of each is in `photos/images.json`, which that script alone writes
    - the start of the historic network as records that follow `docs/domain-model.md`, in `data/rail/`, with the claims they rest on and the sources those are read from in `data/evidence/`, and a schema for each kind of record in `data/schemas/`. It holds everything the old network data does. The map in `maps/network/` is built from it, and the website's service, town and company pages read it. With them in `data/rail/streets/` is what each street was called while cars ran on it, where that was not today's name, and in `data/rail/traces/` are the traces, what the trams and trains left that is still out in the world, which the website's trace pages read. A service's, a company's, a town's or a trace's `page` there is its page's address, title and words
- `photos/` — where the historic photographs' files are kept, in two Cloudflare R2 buckets and never in git, and the script that fetches each one, stores it and makes the copies the site shows
- `site/` — the website: a SvelteKit project whose build writes every page to a plain file, the network map component, and the config and code of the Cloudflare Worker that serves the built files and counts the pages read
- `analytics/` — who reads the site: a script that fetches the site's own count of its readers and Cloudflare's counts to this machine, outside the repo, and sorts people from bots. Read `analytics/CLAUDE.md` before quoting a number of readers
- `infra/` — OpenTofu config for the campaign's Cloudflare account: the DNS records of eastbaytrams.org and the buckets of the photographs
- `scripts/` — the checks every change must pass, the lint of the whole repo, the search of the research's texts, the GitHub repository's settings, and the cleanup of finished worktrees
- `.github/` — CI, the deploy that publishes the site on a push to `main`, and Dependabot's weekly dependency updates, which `site/CLAUDE.md` explains
- `.claude/rules/visual-style.md` — the look of anything the campaign shows. Read it before visual work in a folder not listed in its `paths`
- `.claude/rules/svelte.md` — how the site's components and CSS are written. Read it before changing either
- `reference/` — reference photos, and in `reference/research-sources/` the texts the research was read from: old newspapers, directories and decisions. Git ignores this folder, so it is in the main checkout only, or missing. Never publish anything from it. `scripts/search_sources.py` searches the texts, and `docs/research/CLAUDE.md` says how

## The argument

The campaign is about identity, not practicality. The thesis is that Berkeley was a tram town and now should be reclaiming its own heritage: trams built this place. Don't argue from cost alone, because that framing favors bus rapid transit. We suspect arguing about one line in isolation is also a losing battle, because the NIMBYs will be more engaged at the City Council level. The way this wins is by broad public support for the concept that the East Bay and Berkeley is tram territory.

**Never put a boundary on what the campaign proposes,** such as "from Richmond to Hayward" or "eleven towns": it reads as a limit on where trams can go. That is how far the historic network reached, so say it of the history only. For the campaign, say "the East Bay".

## Terminology

- Say "tram" for what the campaign proposes.
    - Not "light rail": it invites comparison with bus rapid transit.
    - Not "trolley": it sounds like San Francisco's tourist trolleys.
    - "Streetcar" is fine for the historic system and for San Francisco's touristy vintage F line. Don't use it for what we propose: it looks backward, and the campaign is about the future.
- Say "historic" for what ran here before: the historic network, historic trams, a historic line, historic photographs. Not "old". This holds in docs, code comments and records too, since their words end up in copy. Quotes keep their own words.

## The tram car

- Small: the size of the Coventry Very Light Rail vehicle, 11 m long.
- One rigid body. Not jointed or articulated.
- Battery-powered. No overhead wires, poles or pantographs.
- Driverless.
- Runs in its own lane, on grassy track where the setting allows.

In copy, lead with what the reader gets: cheaper, on time, frequent. Don't lead with what divides people, such as driverless.

## Licenses

Three licenses apply, and `README.md` says which covers what. The copyright holder in every notice is "The San Francisco East Bay Trams Authors", never a person's name. Only add material the project can release under these terms.

## Builds

The font and the tram are each built by a `build.py` in their own folder. The built files are committed, so other work uses them directly and never needs to run a build. The website is the exception: its build is in Node, runs in CI and on every push, and commits nothing it writes. `site/CLAUDE.md` explains it. Never edit a built file by hand: change the source and rebuild. Each folder's `CLAUDE.md` says which files are built.

## The lint

`scripts/lint.sh` lints everything outside the website's code, and `scripts/check.sh` runs it before the site's own lint, so a push that fails it is refused.

- **Prettier** formats the Markdown, the YAML and the records under `data/` that have a schema, with the site's config. `scripts/lint.sh --fix` applies it, and formats the Python and the shell scripts. Never format by hand.
- **markdownlint** checks every Markdown file. `.markdownlint.jsonc` holds the two rules that are off.
- **Doc references.** A path in backticks, a link or an `npm run` script that a doc names has to be there, and so does a doc that code names. Each `paths` line of a rule in `.claude/rules/` has to match a file. So move a doc's mentions with the file. `site/check-docs.ts` is the check, and its header says what it reads as a name.
- **The map against the records.** `maps/network/data/network.geojson` has to be what `maps/network/build.py` makes from the records in `data/rail/`. `build.py --check` is the check, so run the build after changing a track or a service.
- **Legs on their tracks.** Every track's ends and every leg's cross streets in `data/rail/` have to meet the track's street, in order, by today's streets in `maps/addresses/data/`. `data/check_legs.py` is the check, and `data/CLAUDE.md` says what it reads and how a fault is let stand.
- **Photographs' rights.** Every photograph in `data/rail/photos/` names the rule that puts it in the public domain, or its license and credit, and the evidence for it, and what it names exists. `data/check_photos.py` and `site/check-data.ts` are the checks, and `data/CLAUDE.md` says what a record must hold, under "Photographs".
- **Ruff** lints and formats the Python, with its default rules and lines to 120. Its config is in `pyproject.toml`, and `uv.lock` holds its version, which Dependabot raises. `scripts/lint.sh --fix` formats, and applies the fixes ruff holds safe. Never format by hand, and never with another ruff: run this one with `uv run ruff`.
- **The search and the views.** `scripts/test_search_sources.py` tests the search of the research's texts on a small folder of its own, and `data/check_views.py` checks that `data/views.sql` still reads the records, with the DuckDB that `uv.lock` holds.
- **shellcheck and shfmt** check the shell scripts, **actionlint** the workflows, and every action is pinned to a commit id.
- **gitleaks** scans every commit for a secret.
- **The five system tools** come from `brew install actionlint gitleaks shellcheck shfmt uv`. A missing one is skipped on a Mac and fails in CI, which installs uv with an action and the rest with `scripts/install-lint-tools.sh`. Dependabot does not see the versions pinned there.
- **Not linted:** the OpenTofu config, and the HTML and the rest of the JSON outside `site/`, most of which is built. The Python's types are not checked.

## Landing a change

**Commit and push to `main` without asking,** once the work is done. No pull request: that is explicit permission, for a cloud session too. A push that changes anything under `site/`, or the colors, font files or tram drawings the site borrows, publishes it to eastbaytrams.org within a minute or so.

Several Claude sessions work at once, each in its own worktree under `.claude/worktrees/`. The main checkout stays on `main` with no changes of its own. Never switch branches, stash or commit in another checkout.

1. **Work in a worktree.** The desktop app makes one for its sessions. A session that starts in the main checkout makes one first: `git fetch origin && git worktree add .claude/worktrees/<name> -b <branch> origin/main`.
2. **Push each change as soon as it works,** as one commit on the latest `main`: `git fetch origin main && git rebase origin/main`, then `git push origin HEAD:main`. The pre-push hook runs `scripts/check.sh`, which builds the website and so needs Node; never skip it with `--no-verify`. Refused because another session pushed: rebase and push again.
3. **Look at the runs** for the commit on `main`: CI, and Deploy when the site changed. If one fails, fix it forward at once: the change is already live.
4. **Run `git pull --ff-only` in the main checkout.** A desktop-app session leaves its worktree alone; any other removes its own from there, with `git worktree remove` and `git branch -D`.

On a fresh clone, turn the pre-push hook on once: `git config core.hooksPath .githooks`. Worktrees share the setting.
