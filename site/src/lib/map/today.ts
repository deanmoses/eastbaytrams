// Fetches what the map a reader can move and zoom is drawn from: every street of today, from the file
// /near/streets.json, and the historic network with what goes with it, from /near/network.json.
import { resolve } from '$app/paths';
import type { Frame, Landmark, Network, Street, Water } from './types.ts';
import type { Called } from './zoom.ts';

/** The part of the world the historic network lies in, as the front page's map frames it: a map cannot be moved out of it. */
export const BOUNDS: Frame = [-122.4, 37.655, -122.062, 37.9605];

/** Whether a value fetched is a list of streets, as far as each having a class, a name and points. */
function isStreets(value: unknown): value is Street[] {
    if (!Array.isArray(value)) return false;
    return value.every(
        (street: unknown) =>
            typeof street === 'object' &&
            street !== null &&
            'class' in street &&
            'name' in street &&
            'points' in street,
    );
}

/** Every street of today, or nothing where the file cannot be had: the map then goes without. */
export async function streetsOfToday(): Promise<Street[] | undefined> {
    try {
        const response = await fetch(resolve('/near/streets.json'));
        if (!response.ok) return undefined;
        const value: unknown = await response.json();
        return isStreets(value) ? value : undefined;
    } catch {
        return undefined;
    }
}

/** What /near/network.json holds. */
export interface Ground {
    network: Network;
    water: Water[];
    landmarks: Landmark[];
    called: Record<string, Called>;
}

/** Whether a value fetched has the four parts of that file. The build wrote it, so the parts are not looked into. */
function isGround(value: unknown): value is Ground {
    if (typeof value !== 'object' || value === null) return false;
    return 'network' in value && 'water' in value && 'landmarks' in value && 'called' in value;
}

/** The historic network and what goes with it, or nothing where the file cannot be had: the page keeps its still map. */
export async function groundOfOld(): Promise<Ground | undefined> {
    try {
        const response = await fetch(resolve('/near/network.json'));
        if (!response.ok) return undefined;
        const value: unknown = await response.json();
        return isGround(value) ? value : undefined;
    } catch {
        return undefined;
    }
}
