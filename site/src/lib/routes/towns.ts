// The towns' names for a map that shows the whole network, set as the close maps set theirs: all one size, pale,
// under the lines. maps/network/labels-1916.json has the same for the close picture of Berkeley and Oakland; its
// names are too large for a map this wide, and stop at Oakland. The towns are the campaign's eleven, from
// docs/research/bay-area-history.md, each placed on its tram lines, off to the side of where they are thickest so that the name can still be read.
import type { Frame, Label } from '#lib/map/types.ts';
import close from '#maps/labels-1916.json';

const PLACES: [name: string, longitude: number, latitude: number][] = [
    ['San Pablo', -122.345, 37.962],
    ['Richmond', -122.345, 37.94],
    ['El Cerrito', -122.3, 37.916],
    ['Albany', -122.297, 37.889],
    ['Berkeley', -122.252, 37.873],
    ['Emeryville', -122.283, 37.844],
    ['Piedmont', -122.226, 37.826],
    ['Oakland', -122.208, 37.806],
    ['Alameda', -122.262, 37.767],
    ['San Leandro', -122.152, 37.723],
    ['Hayward', -122.112, 37.677],
];

/** The town names of a map of the whole network, for the map component's `labels`. */
export const towns: Label[] = PLACES.map(([name, longitude, latitude]) => ({
    text: name.toUpperCase(),
    style: 'Bold',
    size: 30,
    spacing: 0.25,
    at: [longitude, latitude],
    under: true,
}));

// A map wider than this, in degrees of longitude, shows more ground than the close picture's lettering suits.
const WIDE = 0.2;

/**
 * The town names that lie under the lines of a map, all one size. A close map
 * borrows those of the Python build's close picture of Berkeley and Oakland, and a map that shows more ground than
 * that takes those above, as the index of the route pages does.
 */
export function townNames([west, south, east, north]: Frame): Label[] {
    const wide = east - west > WIDE;
    return (wide ? towns : close.labels.filter((label) => label.under === true)).filter(
        (label) =>
            label.at !== undefined &&
            west < label.at[0] &&
            label.at[0] < east &&
            south < label.at[1] &&
            label.at[1] < north,
    );
}
