// The address files, read once at build time for the two addresses that hand them to the browser: a place's streets,
// and today's streets and landmarks round it for the map. site/CLAUDE.md says more, under "Street lookup".
import { baseIn } from '#lib/map/drawing.ts';
import type { Base } from '#lib/map/types.ts';
import places from '#addresses/data/places.json';
import landmarks from '#base/data/landmarks.json';
import streets from '#base/data/streets.json';
import { isAddresses, reach } from './address.ts';
import type { Addresses } from './address.ts';

// The base map handed over with a place reaches this far past its streets, in degrees: about a mile, so that a map
// of a spot at the place's edge is not blank on one side.
const MARGIN = 0.02;

const files: Record<string, unknown> = import.meta.glob('#addresses/data/*.json', {
    query: '?raw',
    import: 'default',
    eager: true,
});

/** The places that have an address file, north to south. */
export { default as places } from '#addresses/data/places.json';

/** A place's address file, as the text maps/addresses/ wrote. */
export function addressText(file: string): string | undefined {
    if (places.every((place) => place.file !== file)) return undefined;
    const [, text] = Object.entries(files).find(([path]) => path.endsWith(`/${file}`)) ?? [];
    return typeof text === 'string' ? text : undefined;
}

/** Today's streets and landmarks in and round a place. */
export function baseOf(file: string): Base | undefined {
    const text = addressText(file);
    if (text === undefined) return undefined;
    const addresses: unknown = JSON.parse(text);
    if (!isAddresses(addresses)) throw new Error(`maps/addresses/data/${file} has no place or no streets.`);
    const held: Addresses = addresses;
    return baseIn({ streets, landmarks }, reach(held, MARGIN));
}
