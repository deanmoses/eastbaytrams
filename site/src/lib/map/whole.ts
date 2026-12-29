// The map of the whole historic network with the towns its street lookup covers, for the two pages that lead with them:
// the front page and /history.
import { places } from '#lib/lookup/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import type { StillMap } from '#lib/map/still-map.ts';
import type { Frame, Label } from '#lib/map/types.ts';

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
    map: StillMap;
    /** Each place the lookup covers, with the name `/near` knows it by in its address. */
    places: { name: string; place: string }[];
}

/** `key` names the page it is for, as `stillMap()` asks. */
export const whole = (key: string): Whole => ({
    map: stillMap(key, pageMap(WHOLE, { labels: [SAN_PABLO] }), {
        alt: "Map of the East Bay's historic tram and train lines, from Richmond through Berkeley and Oakland to Hayward.",
    }),
    places: places.map(({ name, file }) => ({ name, place: file.replace(/\.json$/v, '') })),
});
