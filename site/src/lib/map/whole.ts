// The map of the whole historic network with the towns its street lookup covers, for the two pages that lead with them:
// the front page and /history.
import { places } from '#lib/lookup/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import type { Frame, Label, MapData } from '#lib/map/types.ts';
import { credit } from '#lib/services/built.ts';

/** The whole network, up to where the data of today's streets ends, just past the last stop in San Pablo. */
const WHOLE: Frame = [-122.4, 37.655, -122.062, 37.9605];

/** San Pablo's name, which the shared town names leave off a map that ends this near it. Set as they are. */
const SAN_PABLO: Label = {
    text: 'SAN PABLO',
    style: 'Bold',
    size: 22,
    spacing: 0.12,
    at: [-122.287, 37.9515],
    halo: true,
};

export interface Whole {
    map: MapData;
    /** The bus operators' credit, owed where a line's card names today's buses. */
    credit: string;
    /** Each place the lookup covers, with the name `/near` knows it by in its address. */
    places: { name: string; place: string }[];
}

export const whole = (): Whole => ({
    map: pageMap(WHOLE, { labels: [SAN_PABLO] }),
    credit,
    places: places.map(({ name, file }) => ({ name, place: file.replace(/\.json$/v, '') })),
});
