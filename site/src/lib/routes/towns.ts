// The towns' names for a map that shows the whole network, set as the close maps set theirs: all one size, pale,
// under the lines. maps/network/labels-1916.json has the same for the close picture of Berkeley and Oakland; its
// names are too large for a map this wide, and stop at Oakland. The towns are the campaign's eleven, from
// docs/research/bay-area-history.md, each placed on its tram lines, off to the side of where they are thickest so that the name can still be read.
import type { Label } from '#lib/map/types.ts';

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
