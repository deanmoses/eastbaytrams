---
paths:
    - 'site/src/lib/map/**'
    - 'site/src/lib/blocks/WholeMap.svelte'
    - 'site/src/routes/**/+page.server.ts'
    - 'site/src/routes/near/**'
    - 'site/src/routes/dev/**'
---

# The site's network map

`site/src/lib/map/` draws the historic network from `maps/network/data/network.geojson`. The network is a first reading with known gaps, which `/dev/quality` shows. The comment at the head of each file there says what it does.

## Putting a map on a page

- **The whole network** is `whole()` of `site/src/lib/map/whole.ts`, drawn by `site/src/lib/blocks/WholeMap.svelte`.
- **Any other page's map is two steps.** In its `+page.server.ts`, `stillMap(key, pageMap(frame), own)`, from `site/src/lib/map/still-map.ts` and `site/src/lib/map/page-map.ts`. In the page, `StillPickMap.svelte` with what that returns. `key` is the page's path, which no other page's map may share. `own` says which lines are lit, the rings and the words for a screen reader. A page sets no look of its own.
- **Never send the network to the page in its HTML.** The build draws the map as finished markup, which shows and links without JavaScript, and the browser fetches the data only once the map comes on show. Only `/near` uses `ZoomMap.svelte` directly, since its map depends on the address a visitor gives.

## Changing the map

- **Never edit `maps/network/` from the site's code.** The site reads it through the `#maps` alias.
- **Change lettering and line weights in `sheetOf()`** of `site/src/lib/map/zoom.ts`. It sets both the built drawing and the live map that takes its place, which should be hard to tell apart on a wide screen: look at a page before and after its map goes live.
- **Change the ground in `site/src/lib/map/ground.ts`:** the order of built ground, green, water, piers and streets, and each one's color and strength. The site's maps, the share pictures and `/dev/base-map` all draw from it, so never set a ground color or a street's weight in one of them.
- **To add a landmark, or change when one shows,** change `maps/base/base.json` and rebuild there. `zoom.ts` has no rule of its own for landmarks.
- **After an upgrade of Svelte, open a built page with a map and click a line.** In the browser `StillPickMap.svelte` counts on Svelte to keep the markup the build wrote, which it does only while the component gives some other string and not an empty one. If the map goes blank, this is why.
- **Nothing tests the SVG.** Look at `/dev/maps` after a change, and at the town pages and the indexes after moving a town's name, whose place was set by eye.

## The data behind it

- **Read the network from `site/src/lib/map/built.ts`,** never from the file. Read the records from `site/src/lib/rail/built.ts` in a build and `site/src/lib/rail/read-records.ts` in a test.
- **The map file holds ids and no names.** A name, a page or a company comes from the record, by id. A service with no name and no page is called by the `name` of its tracks. Never make a name up.
- **What `networkOf()` returns goes to the browser.** Add a field to it only when a page reads it.
- **A service is on a stretch once for each day a routing of it is known there.** Count ids, not entries.
- **Two lines of one kind side by side on a street are a fault in the data.** Do not work around it here: `maps/network/CLAUDE.md` says where to look, under "When a line comes out wrong".
- **A new shape fault in the map file fails a test,** `site/src/lib/map/suspects.test.ts`. Mend it in `maps/network/`, or list it with a reason in `maps/network/suspects-accepted.json`: a hill street winds, so not every suspect is a fault.
- **A map file of a new shape** needs its type in `site/src/lib/map/types.ts` and a line in `site/src/maps.d.ts`. The type of the built map file is made from its schema: never write it by hand.
