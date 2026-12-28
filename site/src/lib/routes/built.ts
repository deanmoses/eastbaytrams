// Every route's page, made once at build time from the files that hold the old network: the route list and its lines
// from maps/network/, the buses from maps/buses/ and each page's own words from data/. The route pages and their
// index both read it. site/CLAUDE.md says more, under "Route pages".
import { resolve } from '$app/paths';
import overlaps from '#buses/overlaps.json';
import contents from '#data/routes.json';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Card, Network } from '#lib/map/types.ts';
import { inMiles, routePages } from '#lib/routes/routes.ts';
import network from '#maps/data/network.geojson?raw';
import list from '#maps/network.json';
import { sources } from '#lib/routes/built-sources.ts';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

/** The lines of the old network. */
export const lines = parsed(network);

/** Every route's page, in the order of the route list. */
export const pages = routePages(contents, list, lines, overlaps, sources);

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
