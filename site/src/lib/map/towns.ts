// The towns' names for a map: all one size, dark on a paper edge, each set beside its tram lines and never on them,
// as on the front page's candidate map. Every town of data/rail/towns/ with a page has its name here. Each has places
// for a close map, among its own lines. A city has one more for a map of the whole network, where the lines are too
// thick to set a name among and it goes out to the side: a place that is no city is left off that map, which has
// no room for it.
import type { Frame, Label, Point } from '#lib/map/types.ts';

interface Town {
    name: string;
    /** Its places on a close map, the best first: the first that is clear of the lines and the street names is used. */
    near: Point[];
    /** Its place on a map of the whole network. A town with none is not named on one. */
    far?: Point;
    /** On a map of the whole network: set on the bay, in the lettering's color for water. */
    onWater?: boolean;
    /** On such a map: set to end at its place, not about it. */
    ends?: boolean;
}

const TOWNS: Town[] = [
    {
        name: 'San Pablo',
        near: [
            [-122.3315, 37.957],
            [-122.343, 37.9535],
        ],
        far: [-122.345, 37.962],
    },
    { name: 'Richmond', near: [[-122.337, 37.944]], far: [-122.37, 37.923] },
    {
        name: 'East Richmond Heights',
        near: [
            [-122.3135, 37.9462],
            [-122.316, 37.9535],
        ],
    },
    { name: 'El Cerrito', near: [[-122.298, 37.922]], far: [-122.283, 37.92] },
    { name: 'Kensington', near: [[-122.2725, 37.9085]] },
    {
        name: 'Albany',
        near: [
            [-122.293, 37.894],
            [-122.2925, 37.8875],
        ],
        far: [-122.325, 37.893],
        onWater: true,
        ends: true,
    },
    {
        name: 'Berkeley',
        near: [
            [-122.2861, 37.8654],
            [-122.2885, 37.877],
            [-122.294, 37.857],
            [-122.303, 37.856],
            [-122.25, 37.851],
            [-122.27, 37.86],
        ],
        far: [-122.206, 37.869],
    },
    {
        name: 'Emeryville',
        near: [
            [-122.2845, 37.8417],
            [-122.2885, 37.8345],
            [-122.3, 37.8365],
        ],
        far: [-122.306, 37.849],
        onWater: true,
        ends: true,
    },
    {
        name: 'Piedmont',
        near: [
            [-122.2405, 37.8275],
            [-122.222, 37.829],
        ],
        far: [-122.2, 37.828],
    },
    {
        name: 'Oakland',
        near: [
            [-122.267, 37.8141],
            [-122.292, 37.796],
            [-122.212, 37.82],
            [-122.25, 37.812],
        ],
        far: [-122.1307, 37.77],
    },
    {
        name: 'Alameda',
        near: [
            [-122.27, 37.769],
            [-122.285, 37.781],
        ],
        far: [-122.31, 37.762],
        onWater: true,
    },
    { name: 'San Leandro', near: [[-122.16, 37.717]], far: [-122.112, 37.73] },
    { name: 'Ashland', near: [[-122.117, 37.691]] },
    {
        name: 'Cherryland',
        near: [
            [-122.104, 37.68],
            [-122.1, 37.6795],
            [-122.094, 37.6845],
        ],
    },
    { name: 'Hayward', near: [[-122.0835, 37.68]], far: [-122.125, 37.668] },
];

// A map wider than this, in degrees of longitude, shows the whole network or most of it.
const WIDE = 0.25;
// The size of a town's name in px of the drawing, and the space between its letters as a share of that.
const SIZE = 22;
// On a map narrower than this, in px, a name is this size.
const NARROW = 600;
const SIZE_NARROW = 15;
const SPACING = 0.12;

/**
 * The town names of a map, for the map component's `labels`. A name gives way to a street's name where the two
 * would meet. The map is drawn `width` px wide, and on a narrow one the names are set smaller: a name that would
 * not lie whole on the map is left out.
 */
/** Whether a map this many px wide is a narrow one, where level lettering is set smaller. */
export const narrow = (width: number): boolean => width < NARROW;
/** How much smaller level lettering is on a narrow map. */
export const NARROWER = SIZE_NARROW / SIZE;

/** Where a town's name may go: its one place on a map of the whole network, where it has one, or its places close in. */
const placesOf = (town: Town, wide: boolean): Point[] => {
    if (!wide) return town.near;
    return town.far === undefined ? [] : [town.far];
};

export function townNames([west, south, east, north]: Frame, width = 1200): Label[] {
    const wide = east - west > WIDE;
    const size = narrow(width) ? SIZE_NARROW : SIZE;
    // A name is set no nearer the map's edge than this share of its width and height, by a guess at how wide its
    // lettering is.
    const lon = (east - west) * 0.03;
    const lat = (north - south) * 0.04;
    const half = (name: string): number => ((name.length * size * (0.62 + SPACING)) / (2 * width)) * (east - west);
    return TOWNS.flatMap((town) =>
        placesOf(town, wide).map((at) => ({
            ...town,
            at,
            ends: wide && town.ends === true,
        })),
    )
        .filter(({ name, at, ends }) => {
            const middle = at[0] - (ends ? half(name) : 0);
            return (
                west + lon < middle - half(name) &&
                middle + half(name) < east - lon &&
                south + lat < at[1] &&
                at[1] < north - lat
            );
        })
        .map(({ name, at, onWater, ends }) => ({
            text: name.toUpperCase(),
            style: 'Bold',
            size,
            spacing: SPACING,
            at,
            // On a narrow map of many towns the lines leave no room, and a name lies over them on its paper edge.
            // Closer in a town has several places, and yielding is what picks the first that is clear.
            yields: !(wide && narrow(width)),
            ...(wide && onWater === true ? { ink: 'water' } : { halo: true }),
            ...(ends ? { anchor: 'end' } : {}),
        }));
}
