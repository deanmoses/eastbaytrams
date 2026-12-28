// Every route's page, made once at build time from the files that hold the old network: the services from
// data/rail/, the route list and the lines from maps/network/, the buses from maps/buses/ and each page's own words
// from data/. The route pages and their index both read it. site/CLAUDE.md says more, under "Route pages".
import { resolve } from '$app/paths';
import overlaps from '#buses/overlaps.json';
import contents from '#data/routes.json';
import { lines, names } from '#lib/map/built.ts';
import type { Card } from '#lib/map/types.ts';
import { records } from '#lib/rail/built.ts';
import { inMiles, routePages } from '#lib/routes/routes.ts';
import list from '#maps/network.json';
import { sources } from '#lib/routes/built-sources.ts';

/** Every route's page, in the order of the route list. */
export const pages = routePages(contents, list, lines, names, records, overlaps, sources);

/** The credit the bus operators ask for wherever their data is shown. */
export const { credit } = overlaps;

const LIST = new Intl.ListFormat('en-US');

/** A card of facts for every line that has a page, for a map that shows one when its line is clicked. */
export const cards: Card[] = pages.map((page) => {
    // Years only, to keep the card small: the page has the days.
    const years = page.span.map((event) => event.date.slice(0, 4));
    const [from, to] = years;
    return {
        id: page.id,
        href: resolve('/dev/routes/[slug]', { slug: page.slug }),
        heading: page.heading,
        ...(from !== undefined && to !== undefined ? { years: `${from}–${to}` } : {}),
        ran: `Ran ${inMiles(page.metres)} miles through ${LIST.format(page.towns)}`,
        facts: [
            ...(to === undefined ? page.span.map((event, at) => ({ label: event.label, text: years[at] ?? '' })) : []),
            ...(page.buses.length > 0
                ? [{ label: 'Today', text: `Bus ${page.buses.map((bus) => bus.route).join(', ')}` }]
                : []),
        ],
    };
});
