---
paths:
    - 'site/src/lib/services/**'
    - 'site/src/lib/towns/**'
    - 'site/src/lib/companies/**'
    - 'site/src/lib/traces/**'
    - 'site/src/lib/neighborhoods/**'
    - 'site/src/lib/photos/**'
    - 'site/src/lib/rail/**'
    - 'site/src/lib/lookup/**'
    - 'site/src/lib/blocks/Photographs.svelte'
    - 'site/src/lib/blocks/PhotoCaption.svelte'
    - 'site/src/routes/services/**'
    - 'site/src/routes/towns/**'
    - 'site/src/routes/companies/**'
    - 'site/src/routes/traces/**'
    - 'site/src/routes/neighborhoods/**'
    - 'site/src/routes/near/**'
---

# The site's history pages

The pages of the historic services, towns, companies, neighborhoods and traces, their photographs, and street lookup. The schemas in `data/schemas/` say what their records hold, `.claude/rules/page-copy.md` how their copy is written, and the comments in the code say how each page is made from them.

## Every page

- **A page holds no fact of its own.** All it says is worked out from the records in `data/`, the built map file and `maps/buses/overlaps.json`. Never write a list of services, a date or a weak spot of the data into a file under `site/`.
- **A section with no data is left off.** Never fill one in, and never draw a stand-in for a missing map or picture.
- **A page's copy and dates go through `site/src/lib/sources/prose.ts`,** which gives each passage the numbers of its notes, and are drawn with `site/src/lib/blocks/Passages.svelte`. Never write a second way to cite on one kind of page. A link in the copy is read by `site/src/lib/links/links.ts`, for the page and for `site/check-data.ts` alike.
- **A new `+page.server.ts` hands what it returns through `curled()`** of `site/src/lib/quotes.ts`, or the page shows the records' words with typewriter quotation marks. `/near` does not: its page matches street names as typed.
- **The kinds of page share an order and their names for things,** and differ only on purpose. A town's, a company's and a line's run: opening paragraph, map, photographs, dates, "The story", its tables, then sources. A company's and a line's dates are "Key dates". Headings say "The", never "Its". A section with one kind of line is "The tram lines" or "The train lines", with no heading over its table.
- **What two kinds of page show alike is one block in `site/src/lib/blocks/`:** a line's name in a table is `LineName.svelte`, a table of dates `Dated.svelte`, a street with its historic names `StreetRow.svelte`, and a line's years are `yearsRan()` of `site/src/lib/words.ts`.
- **The opening paragraph is made by the page from the records,** and says what the thing was to the East Bay's rail network before any count. A company's never gives a count of the companies, which the mergers make arguable.
- **A record with a `page` gets a page with no change to the code.** Look at it after: its map and wording are only as good as its data.

## Services

- **A page's openings and closings are those of the rails its service rode,** so a date on a page changes when a track's `use` does, and one track's date shows on the page of every service that rode it.
- **A service that a later routing takes off a street is told as having left it that day,** in "Key dates", and what the rails did after is not on its page. So when a route is cut back or split, give it a routing from that day, with the day's claims on the routing's `from`.
- **A train's page says "train" and never "tram".**
- **No page is of a lettered service.** A letter is told only as another of a service's `names`, where the research ties that line to it.
- **No page's copy gives the date of the 1932 list.** A reader has no interest in it. A page's sources name the list.
- **Never write that a company of the 1911 map ran a line after 1912,** when Oakland Traction and the East Shore and Suburban merged into another company. `ranBy()` in `site/src/lib/services/services.ts` words it from the records. The Key Route is the Key System under an earlier name, so its trains were run by "the Key System".
- **Keep the bus operators' credit** wherever the buses show. Their terms ask for it.
- **The opening sentence carries no note numbers.** What it says is cited by name at the end of the page's sources, as "Where it ran".
- **A street is marked only where it is inferred or a guess.** One with no mark is read from a source that names it.

## Towns

- **A town is a city or a place that belongs to no city, as Kensington, and both get the same page.** "Town" is the word for either. "City" is said only of a city, as in "a city of trams".
- **A town is the ground inside its limits of today.** A place that is no city has only the limits the Census Bureau draws for its counts, and its page says so.
- **A new town's page needs its name placed by hand in `site/src/lib/map/towns.ts`,** or no map letters it.
- **Never give a count of the numbered routes alone.** Those are the routes of the 1932 list, which was not the network's peak.

## Companies

- **A service is on the page of every company that ran it.** One that a company handed on counts for it only on rails that were its own, by the tracks' `owners`: its length, its towns and what its map lights.
- **Read the companies from `site/src/lib/companies/built.ts` in a page's `+page.server.ts`,** never from `site/src/lib/services/built.ts` or `site/src/lib/towns/built.ts`, which it imports.

## Traces

- **A trace's page links to its town, and to its services on its map, and their pages do not link back.** Never list traces on a town's page.
- **Hearsay is labeled, never left out.** The page shows the words of every claim the trace rests on.

## Neighborhoods

- **A neighborhood's page lists its traces,** under "What is left to see" and as dots on its map, though a town's lists none.
- **Its lines are named and carry no years.** The record does not hold when a line served the neighborhood, and a line's own years mislead: the F train ran from 1903 and reached Northbrae in 1941. A line is marked "Inferred" only where its `basis` in the record is.
- **No tract is shown but where the story tells of it.**
- **The map is the same size for every neighborhood,** drawn round its center. Never fit it to the lines or draw an edge: a neighborhood has no boundary.
- **The heading says "tram territory" of every neighborhood, and the map's "The historic trams of".** The rest of the page says "tram" or "train" each where it is true.

## Photographs

- **Read them from `site/src/lib/photos/built.ts`** in a build, and with `readPhotos()` of `site/src/lib/rail/read-records.ts` in a test. A page writes `<Photographs photos={data.photos} />` and nothing round it.
- **The one that leads a page is picked by hand,** as the `photo` of its record's `page`. Pick one that shows a tram on a tram's page and a train on a train's, and nothing of the other kind where there is a choice: a reader cannot tell which car in a picture is the page's.
- **A photograph under a license shows its credit and names the license,** on the page and on a share picture. The license asks for it.
- **Not done:** a photograph placed only to an area is on no service's page, and one with no town is on no town's.

## Street lookup, at `/near`

- **The answer is worked out in the browser.** Never send an address to a geocoding service or to code on a server.
- **The page makes no promise of privacy,** such as "What you type stays on your device": none could check it, and the link to an answer holds the address asked about.
- **A "no" never says no tram ran there.** It says no line on the map so far, since the map has known gaps.
- **Distance is to a line, not to a stop.** No source read gives stops, and a tram stopped at any corner where someone rang the bell or flagged it.
- **Do not swap the street list for the browser's `<datalist>`,** which is patchy on phones.
- **Not done:** a street alone gives no answer, two streets that meet twice give the first corner found, a narrow phone squeezes the table, and nothing tests the page itself.
