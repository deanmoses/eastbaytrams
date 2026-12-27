// The map data, read at build time from maps/network/, which builds and commits it. The pictures' frames and
// lettering are borrowed from the labels files the Python build draws from, so the two drawings can be compared.
import network from '#maps/data/network.geojson?raw';
import water from '#maps/data/water.json';
import labels1916 from '#maps/labels-1916.json';
import labels1932 from '#maps/labels.json';
import type { Network } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    water,
    // Nothing checks the file's shape here: it is the repo's own file, and the test reads it.
    network: JSON.parse(network) as Network,
    labels1916,
    labels1932,
});
