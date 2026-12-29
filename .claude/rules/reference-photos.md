---
paths:
    - 'reference/**'
---

# Reference photos

Rules for `reference/`, the photos to look at while drawing or writing. Git ignores that folder, so it may be missing and nothing in it reaches the public repo. These rules live here so that they survive when the folder does not.

- `reference/coventry-vlr/` — the modern vehicle the campaign's tram is sized after
- `reference/east-bay-streetcars/` — the historic East Bay system
- `reference/east-bay-maps/` — maps of the historic network, for drawing the campaign's own

Each folder has its own `CLAUDE.md` saying what its photos are for.

## Rules

- Never publish these files or copy them into the rest of the repo. None of them can be released under the repo's CC0 terms.
- Every photo has a `.md` file beside it with the same name. That file is the only record of the photo: there is no index to update. To add, rename or remove a photo, do the same to its `.md`. To search, grep the `.md` files.
- Keep each set small. Look at a candidate before saving it, and add it only when it shows something no photo here shows. Prefer replacing a weaker photo to adding beside it. Near-identical photos cost every later session time.
- Write the `.md` body by looking at the photo: say what it shows that is useful. Where a date or place is the source's claim, or your own reading of the photo, say which.

## The `.md` file

Front matter, then a body of plain sentences.

- `file` — the photo's filename
- `source` — the page the photo was found on
- `download` — the photo's own URL, for fetching it again
- `author`, `date`, `license` — where the source states them. Leave out what it does not state.

Each folder's `CLAUDE.md` lists any extra fields it uses.
