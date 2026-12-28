// The whole old network, the places in it whose shape looks wrong, and the water, read at build time from
// maps/network/, which builds and commits the data.
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import { lines } from '#lib/map/built.ts';
import { suspects } from '#lib/map/suspects.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    water,
    network: lines,
    frame: labels.frame,
    suspects: suspects(lines),
});
