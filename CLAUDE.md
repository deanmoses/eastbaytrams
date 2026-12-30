# East Bay Trams

This repo holds the website eastbaytrams.org and the digital assets for a public campaign to bring trams back to San Francisco's East Bay. The campaign's short name is East Bay Trams, in full San Francisco East Bay Trams. Town pride is strong, so using local names like "Berkeley Trams", "Oakland Trams" in assets is also supported.

**The repo is public.** Never put private details about the people involved in it, such as contact information. The founder's name is on the About and Press pages. Ask before adding it, or anyone else's name, anywhere else.

## The argument

The campaign is about identity, not practicality. The thesis is that Berkeley was a tram town and now should be reclaiming its own heritage: trams built this place. Don't argue from cost alone, because that framing favors bus rapid transit. We suspect arguing about one line in isolation is also a losing battle, because the NIMBYs will be more engaged at the City Council level. The way this wins is by broad public support for the concept that the East Bay and Berkeley is tram territory.

**Never put a boundary on what the campaign proposes,** such as "from Richmond to Hayward" or "eleven towns": it reads as a limit on where trams can go. That is how far the historic network reached, so say it of the history only. For the campaign, say "the East Bay".

## Terminology

- Say "tram" for what the campaign proposes.
    - Not "light rail": it invites comparison with bus rapid transit.
    - Not "trolley": it sounds like San Francisco's tourist trolleys.
    - "Streetcar" is fine for the historic system and for San Francisco's touristy vintage F line. Don't use it for what we propose: it looks backward, and the campaign is about the future.
- Say "historic" for what ran here before: the historic network, historic trams, a historic line, historic photographs. Not "old".

## The tram car

- Small: the size of the Coventry Very Light Rail vehicle, 11 m long.
- One rigid body. Not jointed or articulated.
- Battery-powered. No overhead wires, poles or pantographs.
- Driverless.
- Runs in its own lane, on grassy track where the setting allows.

In copy, lead with what the reader gets: cheaper, on time, frequent. Don't lead with what divides people, such as driverless.

## Where things are

Most folders have a `CLAUDE.md` with their own rules, which loads when you open a file there. Read it before planning work in one.

The campaign's look:

- `.claude/rules/visual-style.md` — how anything the campaign shows should look. Read it before visual work in a folder not listed in its `paths`
- `style/` — the colors, the only place a color value is written
- `fonts/northbrae/` — the campaign typeface, Northbrae
- `models/tram_car/` — the tram, as drawings and a 3D model. Draw the tram from these everywhere, so the car is the same in every piece

The history:

- `docs/research/` — what has been found out about the historic lines, the towns, other cities' trams and East Bay politics today. **Look there before stating a fact or searching the web,** starting with its `CLAUDE.md`, which says what each file covers
- `docs/domain-model.md` — what the words track, service and company mean here
- `data/` — the historic network, its photographs and what is left of it, as records written by hand, with the sources each rests on. **To change a fact about the network, change it here:** the maps and the website's history pages are made from these
- `photos/` — the script that stores the photographs' files, which are never in git
- `maps/network/` — traces the historic lines along today's streets, from the records
- `maps/buses/`, `maps/base/`, `maps/addresses/` — which of today's buses run along the historic lines, today's streets and landmarks for under them, and where each address is
- `maps/shoreline/` — the bay's shore in the trams' time. The website's maps still draw today's
- `reference/` — photos to draw from, and the old newspapers and directories the research was read from. Git ignores it, so it is in the main checkout only, or missing. **Never publish anything from it.** Search the texts with `scripts/search_sources.py`

The website:

- `site/` — the website and the code of the Cloudflare Worker that serves it
- `docs/history-pages.md` — what the history pages are for, and what is not built yet
- `analytics/` — who reads the site. Read its `CLAUDE.md` before quoting a number of readers
- `infra/` — the Cloudflare account's DNS and storage, as OpenTofu config
- `scripts/github-setup.sh` — the GitHub repository's settings. Change them there, never in the browser

## Making a change

- **Never edit a built file by hand.** Change its source and rebuild. Each folder's `CLAUDE.md` says which files are built. Built files are committed, apart from the website's, so using one never needs a build.
- **After changing a track or a service in `data/rail/`,** run `python3 maps/network/build.py` and commit the map with it.
- **Only add material the project can release** under the licenses in `README.md`. The copyright holder in every notice is "The San Francisco East Bay Trams Authors".
- **Never format by hand.** `scripts/lint.sh --fix` formats everything outside `site/`, and `npm run format` in `site/` the rest.
- **`scripts/check.sh` runs every check,** and the pre-push hook runs it. The lint's tools come from `brew install actionlint gitleaks shellcheck shfmt uv`: a missing one is skipped on a Mac and fails in CI.

### Docs

The repo is worked on by AI agents, not read by people. Write docs for an agent that arrives with no context.

- **Write down only what the code cannot say:** a rule, the reason for it, a trap. A description of what the code does goes stale. A line stays only if an agent without it would likely do something wrong.
- **State what is so,** not who decided it or when.
- **Put a rule where it loads.** About one file: a comment in that file. About a folder: its `CLAUDE.md`. About files in several folders: a file in `.claude/rules/`, with `paths`. About all work here: this file.
- **When a file moves or goes, change the docs that name it.** The lint refuses a doc that names a file that is not there.

## Landing a change

**Commit and push to `main` without asking,** once the work is done. No pull request: that is explicit permission, for a cloud session too.

**A push can publish.** One that changes `site/`, `data/`, or a map, color, font file or tram drawing the site uses goes live on eastbaytrams.org within a few minutes, once its checks pass.

Several Claude sessions work at once, each in its own worktree under `.claude/worktrees/`. The main checkout stays on `main` with no changes of its own. Never switch branches, stash or commit in another checkout.

1. **Work in a worktree.** The desktop app makes one for its sessions. A session that starts in the main checkout makes one first: `git fetch origin && git worktree add .claude/worktrees/<name> -b <branch> origin/main`.
2. **Push each change as soon as it works,** as one commit on the latest `main`: `git fetch origin main && git rebase origin/main`, then `git push origin HEAD:main`. Never skip the pre-push hook with `--no-verify`. Refused because another session pushed: rebase and push again.
3. **Look at the runs** for the commit on `main`: CI, and Deploy when the push publishes. If one fails, fix it forward at once: the change is already on `main`.
4. **Run `git pull --ff-only` in the main checkout.** A desktop-app session leaves its worktree alone; any other removes its own from there, with `git worktree remove` and `git branch -D`.

On a fresh clone, turn the pre-push hook on once: `git config core.hooksPath .githooks`. Worktrees share the setting.
