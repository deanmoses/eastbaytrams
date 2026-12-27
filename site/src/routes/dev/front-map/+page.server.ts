// The old network, today's shore and the shore of 1920, and what each line's page says of it, read at build time.
// maps/shoreline/'s water file has the shape of maps/network/data/water.json and stands in for it.
import network from '#maps/data/network.geojson?raw';
import shore from '#shore/data/water-1920.json';
import water from '#maps/data/water.json';
import streets from '#base/data/streets.json';
import landmarks from '#base/data/landmarks.json';
import { baseIn } from '#lib/map/drawing.ts';
import type { Frame } from '#lib/map/types.ts';
import { slugs } from '#lib/cities/built.ts';
import { pages } from '#lib/routes/built.ts';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Network } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

// Berkeley, Emeryville and Oakland, cropped tight.
const FRAME: Frame = [-122.307, 37.793, -122.23, 37.898];

// The same, with more of the bay to the west: open water for the show's card of facts to lie on.
const SHOW_FRAME: Frame = [-122.35, 37.793, -122.23, 37.898];

export const load: PageServerLoad = () => ({
    /** Today's shore, which a reader recognizes. */
    water,
    /** The shore of 1920, for the two still pictures. */
    shore,
    frame: FRAME,
    showFrame: SHOW_FRAME,
    network: parsed(network),
    /** Today's streets and landmarks, as much as the frame shows. */
    base: baseIn({ streets, landmarks }, SHOW_FRAME),
    /** What the show and the links need of each line's page. */
    pages: pages.map(({ id, slug, heading, towns, span, metres, buses }) => ({
        id,
        slug,
        heading,
        towns,
        span,
        metres,
        buses: buses.map((bus) => bus.route),
    })),
    /** Each city's page address, by the city's name. */
    cities: slugs,
});
