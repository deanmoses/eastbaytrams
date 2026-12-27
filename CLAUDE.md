# East Bay Trams

This repo holds the website eastbaytrams.org and the digital assets for a public campaign to bring trams back to San Francisco's East Bay.  The campaign's short name is East Bay Trams, in full San Francisco East Bay Trams.  Town pride is strong, so using local names like "Berkeley Trams", "Oakland Trams" in assets is also supported.

The repo is worked on by AI agents, not read by people. Write docs for an agent that arrives with no context.  The repo is public: never put names, contact information or other private details about the people involved in it.

Read `docs/brief.md` before any creative work. It is the founding brief.

## Where things are

- `docs/` — the brief, and the research in `docs/research/`
- `style/` — the visual rules, and the campaign colors as design tokens
- `fonts/northbrae/` — the campaign typeface, Northbrae
- `models/tram_car/` — the tram: paint definitions, front and side drawings and a 3D viewer
- `site/` — the website: one hand-written page of plain HTML and CSS, and the config of the Cloudflare Worker that serves it
- `infra/` — OpenTofu config for the campaign's Cloudflare account: the DNS records of eastbaytrams.org
- `scripts/` — the checks every change must pass, the GitHub repository's settings, and the cleanup of finished worktrees
- `.github/workflows/` — CI, and the deploy that publishes the site on a push to `main`
- `reference/` — reference photos. Git ignores this folder, so it may be missing. Never publish anything from it.

## Where instructions live

- **This file** holds what applies to all work, always: the argument, the terms, the facts rule, the tram car, licenses and builds.
- **A folder's `CLAUDE.md`** holds what is about that folder's own contents: what is there, how to change and build it, and the reasons behind its design. Read it before changing anything in that folder, and record new decisions there.
- **`.claude/rules/`** holds rules for a kind of work that crosses folders, or for a folder git ignores. Each file names the paths it loads for.
  - `visual-style.md` — the look of anything the campaign shows
  - `reference-photos.md` — collecting and using the photos in `reference/`

State a rule in one place and point to it from the others. No folder has a `README.md` except the root, which points here.

## The argument

The campaign is about identity, not practicality. The thesis is that Berkeley was a tram town and now should be reclaiming its own heritage: trams built this place. Don't argue from cost alone, because that framing favors bus rapid transit.  We suspect arguing about one line in isolation is also a losing battle, because the NIMBYs will be more engaged at the City Council level.  The way this wins is by broad public support for the concept that the East Bay and Berkeley is tram territory.

## Terminology

- Say "tram" for what the campaign proposes.
  - Not "light rail": it invites comparison with bus rapid transit.
  - Not "trolley": it sounds like San Francisco's tourist trolleys.
  - "Streetcar" is fine for the historic system and for San Francisco's touristy vintage F line. Don't use it for what we propose: it looks backward, and the campaign is about the future.

## Facts

- Never invent statistics, dates, costs, quotes or endorsements.
- `docs/research/` holds what the campaign knows, with a source for claims where practicable. `comparables.md` covers other cities' systems, `bay-area-history.md` the old East Bay network, `tram-towns.md` what the trams left in each town, and `bay-area-today.md` current politics and rules.

## The tram car

- Small: the size of the Coventry Very Light Rail vehicle, 11 m long.
- One rigid body. Not jointed or articulated.
- Battery-powered. No overhead wires, poles or pantographs.
- Driverless.
- Runs in its own lane, on grassy track where the setting allows.

`models/tram_car/` defines how the car looks. Read its `CLAUDE.md` before drawing the tram anywhere, and work from its drawings and 3D viewer, so the car is the same in every piece.

## Visual work

Read `.claude/rules/visual-style.md` before any visual work. It loads by itself for work in `style/`, `site/`, `models/` and `fonts/`. The campaign colors are in `style/`.

## Licenses

Three licenses apply, and `README.md` says which covers what: the Open Font License for `fonts/northbrae/`, MIT for other code, and CC0 for everything else. The copyright holder in every notice is "The San Francisco East Bay Trams Authors", never a person's name. Only add material the project can release under these terms.

## Builds

The font and the tram are each built by a `build.py` in their own folder. The built files are committed, so other work uses them directly and never needs to run a build. Never edit a built file by hand: change the source and rebuild. Each folder's `CLAUDE.md` says which files are built.

The website keeps copies of the colors, the font and the tram drawings in `site/public/built/`. After rebuilding the font or the tram, or changing a color, run `python3 site/build.py` to refresh them.

To look at a built page, serve the repo root with `python3 -m http.server` and open the page from there. `.claude/launch.json` defines this server as `pages`, on port 8765. The 3D viewer loads three.js from a CDN, so it shows nothing when opened as a local file without network access.

## Landing a change

**Commit and push to `main` without asking,** once the work is done. No pull request: that is explicit permission, for a cloud session too. A push that changes anything under `site/` publishes it to eastbaytrams.org within a minute or so.

Several Claude sessions work at once, each in its own worktree under `.claude/worktrees/`. The main checkout stays on `main` with no changes of its own. Never switch branches, stash or commit in another checkout.

1. **Work in a worktree.** The desktop app makes one for its sessions. A session that starts in the main checkout makes one first: `git fetch origin && git worktree add .claude/worktrees/<name> -b <branch> origin/main`.
2. **Push each change as soon as it works,** as one commit on the latest `main`: `git fetch origin main && git rebase origin/main`, then `git push origin HEAD:main`. The pre-push hook runs `scripts/check.sh`; never skip it with `--no-verify`. Refused because another session pushed: rebase and push again.
3. **Look at the runs** for the commit on `main`: CI, and Deploy when the site changed. If one fails, fix it forward at once: the change is already live.
4. **Run `git pull --ff-only` in the main checkout.** A desktop-app session leaves its worktree alone; any other removes its own from there, with `git worktree remove` and `git branch -D`.

More about how this is set up:

- **The hook needs turning on once per clone:** `git config core.hooksPath .githooks`. Worktrees share the setting.
- **Checks.** `scripts/check.sh` is the one list of checks. The pre-push hook, CI and the deploy all run it. Add a check there and nowhere else.
- **Commits** carry no person's name in their message, like everything else in this public repo.
- **Finished worktrees** are removed by `scripts/clean-worktrees.sh`, which a hook in `.claude/settings.json` runs as each session starts. It removes only a worktree whose work has reached `main` and that has no changes of its own.
- **The repository's settings** are in `scripts/github-setup.sh`: nobody can force-push or delete `main`, and anyone but an admin needs a pull request that passes CI's `merge-ok` job. Change a setting there and run the script, never in the browser.
- **Publishing** is in `site/CLAUDE.md`. A push to `main` is the only way to publish. Never deploy by hand.
