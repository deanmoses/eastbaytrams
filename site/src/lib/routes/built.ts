// Every route's page, made once at build time from the files that hold the old network: the route list and its lines
// from maps/network/, the buses from maps/buses/ and each page's own words from data/. The route pages and their
// index both read it. site/CLAUDE.md says more, under "Route pages".
import overlaps from '#buses/overlaps.json';
import contents from '#data/routes.json';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Network } from '#lib/map/types.ts';
import { routePages } from '#lib/routes/routes.ts';
import network from '#maps/data/network.geojson?raw';
import list from '#maps/network.json';
import sources from '#maps/sources.json';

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
