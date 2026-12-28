// The old network, today's shore and streets, and what each line's page says of it, read at build time.
import network from '#maps/data/network.geojson?raw';
import water from '#maps/data/water.json';
import { baseFor } from '#lib/map/base.ts';
import type { Frame } from '#lib/map/types.ts';
import { slugs } from '#lib/cities/built.ts';
import { cards } from '#lib/routes/built.ts';
import { townNames } from '#lib/routes/towns.ts';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Network } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

// Berkeley, Emeryville and Oakland, with the bay to the west: open water for the show's card of facts to lie on.
const SHOW_FRAME: Frame = [-122.35, 37.793, -122.23, 37.898];

export const load: PageServerLoad = () => ({
    /** Today's shore, which a reader recognizes. */
    water,
    showFrame: SHOW_FRAME,
    network: parsed(network),
    /** Today's streets and landmarks, as much as the frame shows. */
    base: baseFor(SHOW_FRAME),
    /** A card of facts for every line that has a page. */
    cards,
    /** The towns' names, placed as on every other map. */
    towns: townNames(SHOW_FRAME),
    /** Each city's page address, by the city's name. */
    cities: slugs,
});
