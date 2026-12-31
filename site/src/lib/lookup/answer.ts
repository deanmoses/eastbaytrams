// Street lookup's answer in words: how far off a line ran, how long the walk is, and how many lines were near.
import { capital, spelled } from '../words.ts';
import type { Near } from './near.ts';

// A walker covers this many metres in a minute.
const PACE = 80;

const KINDS = [
    { kind: 'tram', noun: 'tram line' },
    { kind: 'key', noun: 'Key Route train line' },
    { kind: 'sp', noun: 'Southern Pacific train line' },
] as const;

/** A distance as a visitor would say it: feet up to a tenth of a mile, then miles. */
export function far(metres: number): string {
    const feet = metres * 3.28084;
    if (feet < 75) return 'on the street itself';
    if (feet < 528) return `${String(Math.round(feet / 50) * 50)} feet`;
    return `${(metres / 1609.344).toFixed(1)} miles`;
}

/** How many minutes a distance is on foot, and never none. */
export const minutes = (metres: number): number => Math.max(1, Math.round(metres / PACE));

/**
 * How many lines of each kind, to begin a sentence: "Two tram lines and 1 Southern Pacific train line". The first
 * number is a word up to twelve, since it opens the sentence.
 */
export function linesNear(services: Pick<Near, 'kind'>[]): string {
    const counts = KINDS.flatMap(({ kind, noun }) => {
        const count = services.filter((service) => service.kind === kind).length;
        return count === 0 ? [] : [{ count, words: count === 1 ? noun : `${noun}s` }];
    });
    return new Intl.ListFormat('en-US', { type: 'conjunction' }).format(
        counts.map(
            ({ count, words }, at) => `${at === 0 && count <= 12 ? capital(spelled(count)) : String(count)} ${words}`,
        ),
    );
}
