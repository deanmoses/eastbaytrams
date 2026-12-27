// The track of about 1916 and the bay shore of the time, read at build time. maps/network/ builds the first and
// maps/shoreline/ the second, whose water file has the shape of maps/network/data/water.json and stands in for it.
import network from '#maps/data/network.geojson?raw';
import water from '#shore/data/water-1920.json';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Network } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

export const load: PageServerLoad = () => ({ water, network: parsed(network) });
