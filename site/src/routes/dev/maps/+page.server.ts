// The map data, read at build time from maps/network/, which builds and commits it. The pictures' frames and
// lettering are borrowed from the labels files the Python build draws from, so the two drawings can be compared.
import network from '#maps/data/network.geojson?raw';
import water from '#maps/data/water.json';
import labels1916 from '#maps/labels-1916.json';
import labels1932 from '#maps/labels.json';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Network } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

export const load: PageServerLoad = () => ({
    water,
    network: parsed(network),
    labels1916,
    labels1932,
});
