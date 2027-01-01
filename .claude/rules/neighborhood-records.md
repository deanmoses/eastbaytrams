---
paths:
    - 'data/rail/neighborhoods/**'
    - 'docs/research/neighborhoods/**'
---

# The neighborhoods' records

A neighborhood is a part of a town that people know by a name today, and that the historic trams or trains made. `data/schemas/neighborhood.schema.json` says what its record holds, and `.claude/rules/page-copy.md` how its `page` is written.

- **Research it first, in a file of its own in `docs/research/neighborhoods/`,** as Northbrae is there: the test, its lines with what ties each to it, its tracts, and what was looked for and not found. A candidate that fails the test, or that nobody has judged, stays there and gets no record.
- **The test is a source's own word,** that the neighborhood was built around the trams or trains, or that they made its center or its shopping street. `docs/research/streetcar-suburbs.md` lists the East Bay places a source says it of. Never qualify one on dates, on a map, or on Wikipedia's category of streetcar suburbs.
- **Say "neighborhood", not "suburb",** and "tram" or "train" each where it is true: a neighborhood made by the ferry trains was not built by trams.
- **Never write that the tram came before the lots, or the lots before the tram,** unless the record holds both days. Each has been true of a neighborhood here.
- **Who was kept out gets one sentence in the story,** only where a source of the time gives it in its own words, as an advertisement's or a deed's. Never a section, a date or a field, and never from a source of today that says it of a seller's tracts in general.
- **Every line that ran through the middle is named in `services`,** whether or not a source names it of the neighborhood: a reader who lives there knows it ran. The middle is 250 m round the center, and `site/check-data.ts` refuses a record that leaves such a line out. Give one that no source ties to the neighborhood the claims that put its rails there, with `inferred`.
- **A line further out needs a source that ties it to the neighborhood.** One tied only by its place is left off. Write which were left off, and why, in the research, so that the next session does not add them.
- **No boundary is written anywhere in a record,** though a source gives one: sources disagree, and a page draws none.
- **Work out the center's `point`,** as `.claude/rules/trace-records.md` says of a trace's. `site/check-data.ts` refuses a service the built map draws far from it, and catches no other wrong point.
- **A `summary` goes on from the page's own first sentence,** "Northbrae is a historic tram neighborhood in Berkeley." So it begins "It was", and does not say again that it is a neighborhood or which town it is in. The list of neighborhoods shows it under the name. It may link its words as a passage's `text` does.
