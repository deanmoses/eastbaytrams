# The address files

Where each block of each street is today, and which house numbers it holds. The website's street lookup, which `docs/history-pages.md` plans under "Street lookup", turns what a visitor gives it into a point with these files: a house number on a street, or a corner of two streets. It does so in the visitor's browser, so an address is never sent anywhere. That is why the campaign keeps its own files and uses no outside geocoding service.

The files hold nothing about the historic lines. How far a point is from a line is measured afterwards, by `site/src/lib/lookup/near.ts`.

## Files

- `build.py` — downloads the Census files and writes everything in `data/`. Standard library only. It keeps its downloads in `.cache/`, which git ignores.
- `data/places.json` — built. The towns that have a file, north to south, each with its `name`, its `file` and how many `streets` and `blocks` the file holds.
- `data/berkeley.json` and the rest — built, one for each town. Never edit one by hand.

To rebuild: `python3 build.py`. It takes under a minute once the downloads are cached, and prints each file's size. With the same Census files it writes the same bytes. No check rebuilds them. Rebuild when a town's record is added or taken away, or to take a newer year of the Census files, by `YEAR`; then run `npm --prefix site test`, which reads every file, and `python3 data/check_legs.py`, which holds the historic network's records to these streets and may find a corner moved, and commit them all.

## A place's file

`{"place": "Berkeley", "streets": {...}}`, with one street to a line of the file, so a change shows as a small diff.

- **A street is named as the Census names it,** such as `Hillegass Ave` or `Martin Luther King Jr Way`, and has a list of its blocks.
- **A block is a list of numbers.** The first four are its two ends, as longitude and latitude to five decimal places. Where the Census gives house numbers there are four more: the first and last number of the left side, then of the right, as the block runs from its first end to its second. A side with no numbers has two zeros. A block with none on either side is its four coordinates alone.
- **A block is straight here.** Only its ends are kept, so a house on a winding street is put on the line between them. That is near enough to say which lines ran within a walk.
- **Two streets meet where their blocks share an end.** The Census gives every junction one point, and both streets' blocks carry it to the same five places.
- **Numbers can run against the block,** from high to low, and a side can mix odd and even.

## Which towns, and which side of a limit

A file for each town that has a record in `data/rail/towns/`, a city or a place of no city, in the order of `maps/network/data/towns.json`. The build reads the records, and holds no list of its own. So a new town gets its file by its record: run `maps/network/fetch.py` first, then this build. A place the historic network did not run in has no file, though a line may pass within a walk of its edge: the owner dropped El Sobrante, Rollingwood and Castro Valley on 28 December 2026 to keep one list of towns. San Lorenzo had a branch of its own until 1927, which is not drawn: `docs/research/open-questions.md` has it, and it gets a record when that branch is drawn. The build does not delete the file of a town whose record is taken away: delete it by hand. Ground that is in no place the Census draws, such as the regional parks, is in no file.

- **A block belongs to the place its houses are in.** The Census says which place lies on each side of every block. A street along a town limit is in both towns' files, each with its own side's numbers and zeros for the other.
- **A street that runs through several places** is in each one's file, with its blocks there. San Pablo Avenue is in seven.

## What is left out, and what is weak

- **Freeways, ramps, paths and the roads of parking lots.** `ROADS` in `build.py` lists the Census's classes that are kept.
- **A street's other names.** The Census files a street under one name here. A second name, such as a state highway's number, is in another of its files and is not read.
- **Numbers with letters in them,** which are rare: such a side is kept as having none.
- **Between a quarter and a third of blocks have no numbers:** short links at junctions, blocks along parks and freeways, and some ordinary blocks. `house()` in `site/src/lib/lookup/address.ts` puts a number that no block holds at the end of the block whose numbers come nearest, and says it is not exact.
- **The Census's number ranges are what could be, not what is:** a block given 2501 to 2599 may have six houses. A house is placed by its share of the range, so it can be some tens of metres off along its block.
- **Not checked against real addresses.** The test knows only that Berkeley's 2500 block of Hillegass Avenue starts at Dwight Way.

## The source

The US Census Bureau's TIGER/Line files of 2024: the edges and faces of Alameda and Contra Costa counties, and California's places. They are a work of the US government, so in the public domain, and the data here is covered by the repo's CC0 like the other map data.
