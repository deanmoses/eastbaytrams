// Every service's page, made once at build time from what holds the old network: the records in data/rail/, with each
// page's own words, the claims in data/evidence/claims/, the map from maps/network/ and the buses from maps/buses/.
// The service pages and their index both read it. site/CLAUDE.md says more, under "Service pages".
import { resolve } from '$app/paths';
import overlaps from '#buses/overlaps.json';
import { file, network, names } from '#lib/map/built.ts';
import type { Card } from '#lib/map/types.ts';
import { claims, records } from '#lib/rail/built.ts';
import { toldOf } from '#lib/rail/told.ts';
import { inMiles } from '#lib/words.ts';
import { listOf, servicePages } from '#lib/services/services.ts';
import { sources } from '#lib/sources/built.ts';

/** What the records tell of every service: its dates, its streets in order and its page's own words. */
export const told = toldOf(records, file, claims);

/** Every service's page: the numbered trams, then the trams with no number, then the trains. */
export const pages = servicePages(told, network, names, records, overlaps, sources);

/** Every service of the records, with a page or without: what the index lists. */
export const list = listOf(told, network, records, pages);

/** The credit the bus operators ask for wherever their data is shown. */
export const { credit } = overlaps;

const LIST = new Intl.ListFormat('en-US');

/** A card of facts for every service that has a page, for a map that shows one when its service is clicked. */
export const cards: Card[] = pages.map((page) => {
    // Years only, to keep the card small: the page has the days.
    const years = page.span.map((event) => event.date.slice(0, 4));
    const [from, to] = years;
    return {
        id: page.id,
        href: resolve('/dev/services/[slug]', { slug: page.slug }),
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
