// The old network, made once at build time from the built map file and the service records. Every page that draws
// or measures the network reads it here. site/CLAUDE.md says more, under "The network map".
import file from '#maps/data/network.geojson?raw';
import { isNetworkMap, networkOf } from '#lib/map/network.ts';
import type { OldNames } from '#lib/map/network.ts';
import { records } from '#lib/rail/built.ts';

const parsed: unknown = JSON.parse(file);
if (!isNetworkMap(parsed)) throw new Error('maps/network/data/network.geojson has no features.');

/** The lines of the old network, each with its kinds. */
export const lines = networkOf(parsed, records.services);

/** What each street was called while cars ran on it, by today's name. */
export const names: OldNames = parsed.names ?? {};
