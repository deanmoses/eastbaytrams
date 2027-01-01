# The research

What has been found out about the historic network, the towns and other cities' systems.

## What each file covers

- `bay-area-history.md` — the historic East Bay network, and the ferries from Berkeley
- `bay-area-today.md` — current politics and rules
- `comparables.md` — other cities' systems
- `line-dates.md` — when each line opened and closed, and how the 1932 route list checks against sources of the time
- `line-dates-evidence.md` — the source for every date, and the source's own words for each date the map data uses
- `missing-lines.md` — what sources say, in their own words, about lines the map data lacks and streets it holds only in part, for drawing them from
- `neighborhoods/` — neighborhoods of today that were built around the trams, a file for each, and the test for a record of one. Its `CLAUDE.md` says what a file holds
- `network-maps.md` — the source maps and route list for a map of the network
- `open-questions.md` — what is not known or settled, and where it has been looked for
- `photographs.md` — which historic photographs the campaign may publish, and where they were looked for
- `revival-attempts.md` — every proposal, study and plan since the trams stopped for rail on the streets of Berkeley and its neighbors, how each ended, the objections and who made them, and what Berkeley's plans still say. Read it before writing copy that answers an objection or cites a plan
- `street-names.md` — what each street of the network was called then, and when its name changed
- `streetcar-suburbs.md` — what a streetcar suburb is, which East Bay places a source calls one, and what sources say such a place is like, and which neighborhoods outside Berkeley and Oakland could get a page
- `traces.md` — what the trams left in each town that can still be seen, with the sources and photographs for each
- `track-second-reading.json` — a second, independent reading of which streets the 1916 and 1911 maps show rails on
- `tram-towns.md` — each town's trams, and their first and last days

The rest of this file is about what holds the research together: the claims, the texts that were read and the open questions. They are there to make a fact easy to trace to its source and to stop a session searching where another already looked.

## Claims

A claim holds what one source says about one thing, in the source's own words. Each is a file under `data/evidence/claims/`, in a folder named after its source, and `data/schemas/claim.schema.json` says what one holds. A fact in `data/rail/` names the claims it rests on in its `basis`, and the claims that say otherwise in `against`.

- **A quote is the source's own words,** copied exactly and kept to a sentence or two. Never a summary. Words read as OCR keep the OCR's misread letters: a page shows them as they are, says a machine read them, and links to the scan. A word the scan breaks over two lines is joined, as `began` for `be- gan`: the break is the column's, not a misreading.
- **A claim is never changed to fit a fact.** If the fact and the claim differ, read the source again.
- **To add or change a date in the data:** read the source, write or change the claim, then the record. If the source cannot be opened, say so in `medium` and put the question in `open-questions.md`.
- **A claim nothing cites is refused** by `site/check-data.ts`, unless a question in `open-questions.md` names its file as something to read.
- **`line-dates-evidence.md` holds rows no claim was made from,** for events the data does not use.
- **A claim records the address and the day, not a copy of the page.** Most texts read for the street names and the line dates are kept, as "The texts that were read" below says, but not every page a claim names. One Railroad Commission decision has already gone from its address.

## The texts that were read

About 1.2 GB of old newspapers, city directories, Railroad Commission decisions, railfan magazines and saved web pages is in `reference/research-sources/` of the main checkout. Git ignores it, so it is on one machine only and a worktree does not show it. Its `README.md` says what is where.

- **Search it before the web,** with `python3 scripts/search_sources.py 'Euclid avenue' extension --from 1911 --to 1913`. It finds the main checkout from a worktree, looks for a street in its other spellings, and says what a street was called then. `--help` has the rest. Most of these texts were fetched for one question and never read for any other.
- **Never use grep for this.** It misses a name cut by a line's end, in capitals or shortened to "ave" or "av".
- **No hit is not proof.** The OCR is rough, the newspapers are only the issues that were fetched, and a decision that is a scan with no text is not searched. Say what was searched when writing down a dead end.
- **Keep what you fetch.** Save a source's text there as `.txt`, with its date in the file's name, as `1912-12-03`, and the next search finds it. Without a date in the name, `--from` and `--to` leave it out: for a file named by an archive's number, add the date to `DATES` in the script. Save a page of today's web under a folder named `web`, so that a year in its name is not taken for its date.
- **The Markdown files there are earlier sessions' notes, not sources.** The search leaves them out unless `--notes` asks. Cite the source a note names, never the note.

## Open questions

`open-questions.md` lists what is not known or not settled, each with what bears on it, what is known, where it was looked for, what blocks it and what would settle it.

- **Before searching for something, look there, and read the record's own `reasoning`:** a doubt may be written only in the record. For a track's days, `select event, date, basis.reasoning from track_dates where track = 'ot-euclid-ave'` with `data/views.sql`. `street-names.md` and `photographs.md` keep their own lists of names and photographs not found.
- **After searching, write down where you looked and what you found,** with the day, even when it was nothing. A dead end not written down will be walked again.
- **A question that is a list shrinks.** When one item of it is worked on, give the item a question of its own, or write what was found into its record, and take it out of the list.
- **When a question is settled,** move it to "Settled" with what settled it, and change the records.
- **A gap is written in one place.** A doubt that a record's `reasoning` or a page's `caveat` states gets a question only where there is more to say than the record does: where it was looked for, what blocks it, what would settle it.
- **Never write a count or a list of records that a query gives,** as how many claims are `unnamed`: it is wrong within days. Ask `data/views.sql`. A judgment about them stays, as which ends rest on weak ground and why.
- **Every question has a `Bears on` line and a `Would settle it` line,** written so. The lint refuses one without.
- **An id in backticks has to be a record's.** When a record is renamed, split or taken out, change the questions that name it: the lint refuses an id that is no record's.
