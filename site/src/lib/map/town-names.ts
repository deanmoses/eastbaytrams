// The town names that go under the lines of a page's own map. The route pages and the city pages use it.
import type { Frame, Label } from '#lib/map/types.ts';
import { towns as whole } from '#lib/routes/towns.ts';
import close from '#maps/labels-1916.json';

// A map wider than this, in degrees of longitude, shows more ground than the close picture's lettering suits.
const WIDE = 0.2;

/**
 * The town names that lie under the lines of a map, all one size. A close map
 * borrows those of the Python build's close picture of Berkeley and Oakland, and a map that shows more ground than
 * that takes those of `#lib/routes/towns.ts`, as the index of the route pages does.
 */
export function townNames([west, south, east, north]: Frame): Label[] {
    const wide = east - west > WIDE;
    return (wide ? whole : close.labels.filter((label) => label.under === true)).filter(
        (label) =>
            label.at !== undefined &&
            west < label.at[0] &&
            label.at[0] < east &&
            south < label.at[1] &&
            label.at[1] < north,
    );
}
