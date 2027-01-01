---
paths:
    - 'data/rail/services/**'
    - 'data/rail/companies/**'
    - 'data/rail/towns/**'
    - 'data/rail/neighborhoods/**'
    - 'data/rail/traces/**'
---

# The copy in a record's `page`

A record's `page` is copy for the website, cited like any fact: its words name the claims they rest on, and the page shows each as a numbered note with the source's own words.

- **Say only what the research or the claims support.** Leave a field out where there is nothing sourced to say: never write to fill one.
- **Do not repeat what the page works out from the records:** openings and closings, streets, towns, lengths, buses.
- **These services get a page:** every train, every tram with a number, and every tram without one unless a numbered tram ran all of it. That one is told on the numbered tram's page.
- **A train's `slug` starts with its company and its `title` does not:** `southern-pacific-ninth-street`, `Ninth Street`. The slug would otherwise pass for the tram's on the same street, and the page adds the company to the title.
- **Never write that a company ran a line after it was merged away.** Oakland Traction, the Key Route and the East Shore and Suburban merged on 21 March 1912. Tell a later line as one "the railway had built", or as part of what became the Key System.
- **Write dates in prose month first:** February 1, 1938.
- **Never name the source in the copy,** as "the Oakland Tribune reported that" or "a Berkeley history remembers". State the fact: the note beside it names the source.
- **Say "tram", not "car",** for the vehicle: most readers take "car" for an automobile. So "a shuttle tram", never "a shuttle car". A quote keeps the source's word.

## Linking it

A passage's `text` may link its words to another record's page. The schema of a passage says how a link is written.

- **Link a service, a company, a town, a neighborhood or a trace where the copy first names it,** and not again in the same story.
- **Link only a record that has a page.** A rejected trace has none. `site/check-data.ts` refuses the link.
- **Link "streetcar suburb" to the page that explains it,** as `[a streetcar suburb](page:streetcar-suburbs)`, where a story first says it. `PAGES` in `site/src/lib/links/links.ts` holds the pages a link may name so.
- **A neighborhood's `summary` and a trace's may link their words too,** since the page draws each under its heading. No other record's may. A record linked there is not linked again in the story.
- **The words in the link are the copy's own,** as `the railway` or `Oakland Traction`: write the sentence first, then mark the words.
- **A link never crosses from one passage to the next.** Cut the passage elsewhere, or link fewer words.
- **Link to a page elsewhere only where a reader gains by leaving:** a source is cited by its claim, never by a link in the copy.

## Citing it

- **A paragraph is a list of passages.** Cut it where the claims change: a passage is the words that rest on one set of claims, a sentence or several, or a clause where one sentence joins facts from different places. The page sets the notes' numbers after each passage, so end one at a comma or a full stop.
- **Every passage that states a fact of the history has a `basis`.** One in our own words has none: that a date was not found, a sentence that only leads into the next.
- **Read the claim before citing it.** Its quote or statement must say what the passage says. One in `against` must show where it differs: a reader sees its words under "Says otherwise". Where it does not, find the claim that does or write one from the source, as `docs/research/CLAUDE.md` says. Never bend a claim, and never keep a sentence no claim supports: cut it, or log what was searched in `docs/research/open-questions.md`.
- **Never cite a claim whose `medium` is `not opened`.** A reader would see our words for the source and none of its own. Open the source and write the claim again first. `site/check-data.ts` refuses it.
- **Follow a fact that rests only on Wikipedia or the 1932 list to what that page cites,** and cite that where it can be read. Where it cannot, cite the page and put the question in `docs/research/open-questions.md`.
- **A fact a page tells twice names the same claims both times.** A company's merger is in its story and among its `dates`. The claims that say otherwise, and the reasoning, go once: on the dated fact where there is one.
- **`summary` and `title` carry no notes,** so they say only what the story below them cites.
- **A trace's passages cite only claims in the trace's own `basis`.**
