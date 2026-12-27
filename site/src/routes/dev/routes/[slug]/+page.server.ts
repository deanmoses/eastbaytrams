// A route's page, made at build time from the files that hold the old network: the route list and its lines from
// maps/network/, the buses from maps/buses/ and the page's own words from data/. site/CLAUDE.md says more, under
// "Route pages".
import { error } from '@sveltejs/kit';
import overlaps from '#buses/overlaps.json';
import contents from '#data/routes.json';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Label, Network } from '#lib/map/types.ts';
import { routePages } from '#lib/routes/routes.ts';
import network from '#maps/data/network.geojson?raw';
import water from '#maps/data/water.json';
import labels from '#maps/labels-1916.json';
import list from '#maps/network.json';
import sources from '#maps/sources.json';
import type { EntryGenerator, PageServerLoad } from './$types';

// The routes that have a page so far, by id. Two samples, for the owner to judge the layout: docs/history-pages.md plans a
// page for every route. A route not named here is told on other pages without a link.
const BUILT = new Set(['key-24', 'key-6']);

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

const lines = parsed(network);
const pages = routePages(contents, list, lines, overlaps, sources);
const built = pages.filter((page) => BUILT.has(page.id));

export const entries: EntryGenerator = () => built.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = built.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no route page at this address.');
    const [west, south, east, north] = page.frame ?? [0, 0, 0, 0];
    // The town names of the close picture of Berkeley and Oakland, which lie under the lines.
    const towns: Label[] = labels.labels.filter(
        (label) =>
            label.under === true &&
            label.at !== undefined &&
            west < label.at[0] &&
            label.at[0] < east &&
            south < label.at[1] &&
            label.at[1] < north,
    );
    return {
        page,
        network: lines,
        water,
        towns,
        /** How many routes the list has. */
        count: pages.length,
        /** The addresses that have a page. */
        linked: built.map((candidate) => candidate.slug),
        /** The credit AC Transit asks for wherever its data is shown. */
        credit: overlaps.feed.credit,
    };
};
