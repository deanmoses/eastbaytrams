# The records

The historic network as records written by hand: what ran where and when, the photographs, and what is left of it. The map, the bus matches and the website's history pages are made from them. `docs/domain-model.md` says what a track, a service and a company are.

- `rail/` — the facts and the pages' copy: tracks, services, companies, towns, neighborhoods, streets' historic names, photographs and traces
- `evidence/` — the sources, and the claims read from them, in a folder for each source
- `schemas/` — what each kind of record may hold. **Read a record's schema before writing one.** A field is described there and nowhere else, never here

Some records have rules of their own, in `.claude/rules/`. They load when you open such a record: read them before adding one.

- `page-copy.md` — the `page` of a service, a company, a town, a neighborhood or a trace, which is copy for the website, and how its words name their claims
- `trace-records.md` — what is a trace and what is not
- `photo-records.md` — which photographs get a record
- `neighborhood-records.md` — which neighborhoods get a record, and which lines one names

**For a question across the records,** as which dates rest on one source, use the views in `views.sql` with DuckDB, not a script. Its header says how to write a field and has the common questions written out. A view's columns are the fields of the record's schema, by the same names.

## After a change

- **A track or a service:** run `python3 maps/network/build.py` and commit the map file with it.
- **A new town:** run `python3 maps/network/fetch.py` for its limits, then the map's build.
- **A photograph's file or crop:** `photos/CLAUDE.md` says how its copies are made. `photos/publish.py` alone writes `photos/images.json`, and a photograph with no copy there is on no page.
- **A schema:** a rule about one record's own fields goes in its schema, and one that needs another record in `site/check-data.ts`. A `$ref` to a shared part may have a description or a rule of that place beside it, and a rule there needs its `type` too. A `then` and an `else` each need a `description` of one plain sentence: the check prints it to whoever breaks the rule. Then run `python3 data/build_records.py` and commit `records.sql` and `record-comments.sql`, which it builds, with it: the views take each record's shape and each field's description from them, so they follow the schema by themselves, and one in `views.sql` that names a field that has gone fails the lint. A new kind of record also needs its folder in `RECORDS` in `build_records.py` and in `FOLDERS` in `site/check-data.ts`, and a view in `views.sql`. A view added there needs a comment, and its rows in `rows_of_files` in `check_views.py`.
- **Anything:** `scripts/lint.sh` runs every check of the records. The head of each check's file says what it refuses.

## Facts and claims

- **A claim holds what a source says, and a record what we conclude.** Never change a claim to fit a fact. `docs/research/CLAUDE.md` says how to add one.
- **A fact's `basis` names its claims,** and gives the reasoning wherever the fact says more or other than they do. A claim that disagrees goes in `against`, so a rival date stays tied to the fact it disputes.
- **Be strict about what a source names.** Whether a fact is read, inferred or guessed is worked out from its `basis`. A street picked because a line on a small scan lies about there rests on an `unnamed` claim. A line taken further along a street than its source does is `inferred`. A fact with no claim is a guess, and its reasoning says so.
- **Code that reads a date's `by`, `after` or `about`** is tested against `date-cases.json`.
- **Leave out what is not known.** No empty value, no placeholder. An open question goes in `docs/research/open-questions.md`.
- **A directory is one source for a publisher's whole run,** as `husted-directory`, with the edition in each claim. A journal is one source for each volume, as `electric-railway-journal-1909`.
- **Most records were converted by a script, and are thin:** a claim with a quote and no statement, a date for a part of a track told only in words. Better them when you next read the source.

## Tracks

- **One company's rails in a street are one track,** however many services used them. Never cut a track for a date, or for a source that names only half of it: use `between` in its `use`, and `stretches`.
- **Two companies' rails in one street are two tracks,** each naming the other in `beside`. Two companies' services on a street do not show two sets of rails: one could run over the other's.
- **A day that is a service's goes on the service, not its rails.** The trams on 40th Street stopped in 1931 and the trains ran on over the same track until 1958, so 1931 is on the service.
- **`basis` says why rails are held in that street between those ends, and nothing else.** What is not drawn goes in a routing's `incomplete` or an end's `goes on`.
- **An id starts with the code of the first known owner:** `ot`, `ess`, `key` or `sp`.
- **A new place in words, or rails off the streets,** needs its entry in `maps/network/settings.json`, in `places` or `own ground`.

## Services

- **A service that rode a street with no track** needs the track added first, resting on what shows the service there.
- **Rails known only as rails get a service that is a `stub`,** since the map draws only what a service rode. Its days are the rails' days, so never word them as the service's.
- **Add a company to `operators` only where a source shows it running the service.** Never fill in who must have run it.
- **A Key Route train line has the letter of the later transbay service,** as `F`, only where `docs/research/line-dates.md` ties the line to it, and with no `from`: sources disagree on whether the letters came in 1934 or 1939.

## Streets' historic names

- **Only names cars could have run under get a record.** An earlier name, a spelling, and a street that is only a cross street stay in `docs/research/street-names.md`.
- **`where` is copy that a page shows.** Keep it when adding a `between`.
