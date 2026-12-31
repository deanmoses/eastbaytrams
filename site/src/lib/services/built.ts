// Every service's page, made once at build time from what holds the historic network: the records in data/rail/, with each
// page's own words, the claims in data/evidence/claims/, the map from maps/network/ and the buses from maps/buses/.
// The service pages and their index both read it. .claude/rules/site-history-pages.md says more.
import { resolve } from '$app/paths';
import overlaps from '#buses/overlaps.json';
import { addresses } from '#lib/links/built.ts';
import { file, network } from '#lib/map/built.ts';
import type { Card } from '#lib/map/types.ts';
import { claims, names, records } from '#lib/rail/built.ts';
import { toldOf } from '#lib/rail/told.ts';
import { listOf, mainStreets, servicePages } from '#lib/services/services.ts';
import type { ServicePage } from '#lib/services/types.ts';
import { sources } from '#lib/sources/built.ts';

/** What the records tell of every service: its dates, its streets in order and its page's own words. */
export const told = toldOf(records, file, claims);

/** Every service's page: the numbered trams, then the trams with no number, then the trains. */
export const pages = servicePages(told, network, names, records, overlaps, sources, claims, addresses);

/** Every service of the records, with a page or without: what the index lists. */
export const list = listOf(told, network, records, pages);

/** The credit the bus operators ask for wherever their data is shown. */
export const { credit } = overlaps;

const LIST = new Intl.ListFormat('en-US');

/** Where a service ran, for its card. One that kept to a street often has its name, so its towns are told too. */
function ranAlong({ streets, towns }: ServicePage): string {
    const main = mainStreets(streets);
    const where = main.length === 1 && towns.length > 0 ? ` in ${LIST.format(towns)}` : '';
    return `Ran along ${LIST.format(main)}${where}`;
}

/** The years a service ran, or the one that is known with what happened in it. The page has the days. */
function yearsOf({ span }: ServicePage): string | undefined {
    const [first, last] = span;
    if (first === undefined) return undefined;
    const from = first.date.slice(0, 4);
    return last === undefined ? `${first.label} ${from}` : `${from}–${last.date.slice(0, 4)}`;
}

/** A card of facts for every service that has a page, for a map that shows one when its service is clicked. */
export const cards: Card[] = pages.map((page) => {
    const years = yearsOf(page);
    return {
        id: page.id,
        href: resolve('/services/[slug]', { slug: page.slug }),
        heading: page.heading,
        ...(years === undefined ? {} : { under: years }),
        text: ranAlong(page),
    };
});
