// The whole old network, the places in it whose shape looks wrong, and the water, read at build time from
// maps/network/, which builds and commits the data.
import network from '#maps/data/network.geojson?raw';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import { isNetwork } from '#lib/map/drawing.ts';
import { suspects } from '#lib/map/suspects.ts';
import type { Network } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

export const load: PageServerLoad = () => {
    const whole = parsed(network);
    return { water, network: whole, frame: labels.frame, suspects: suspects(whole) };
};
