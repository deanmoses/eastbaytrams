// The historic network, made once at build time from the built map file and the service records. Every page that draws
// or measures the network reads it here. site/CLAUDE.md says more, under "The network map".
import raw from '#maps/data/network.geojson?raw';
import { isNetworkMap, networkOf } from '#lib/map/network.ts';
import type { OldNames } from '#lib/map/network.ts';
import { records } from '#lib/rail/built.ts';
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';

const parsed: unknown = JSON.parse(raw);
if (!isNetworkMap(parsed)) throw new Error('maps/network/data/network.geojson has no features.');

/** The built map file as it is written, for what reads a track's days from it. */
export const file: NetworkMap = parsed;

/** The historic network as the site holds it: its stretches of street, each with its kinds, and its ends. */
export const network = networkOf(parsed, records.services);

/** What each street was called while cars ran on it, by today's name. */
export const names: OldNames = parsed.names ?? {};
