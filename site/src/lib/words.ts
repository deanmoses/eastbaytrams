// How a page puts the data in words: a street's name spelled out, a date, a length, and what a street was called in
// the cars' time.
import type { OldNames } from './map/network.ts';

const WORDS = new Map([
    ['St', 'Street'],
    ['Ave', 'Avenue'],
    ['Blvd', 'Boulevard'],
    ['Rd', 'Road'],
    ['Dr', 'Drive'],
    ['Pl', 'Place'],
    ['Ter', 'Terrace'],
    ['E', 'East'],
    ['W', 'West'],
    ['N', 'North'],
    ['S', 'South'],
]);

/** A street's name with every word spelled out: the Census writes `E 14th St` and `6th St`. */
export function spelledOut(street: string): string {
    return street
        .split(' ')
        .map((word, index, words) => {
            const isEdge = index === 0 || index === words.length - 1;
            return isEdge && words.length > 1 ? (WORDS.get(word) ?? word) : word;
        })
        .join(' ')
        .replace('Macarthur', 'MacArthur');
}
const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

/**
 * A date of the data in words: `1938-02-01` is February 1, 1938, `1911-07` July 1911 and `1916` 1916. A date the
 * source does not give outright says so: `by`, `after` or `about` goes before it.
 */
export function inWords(date: string, when?: 'by' | 'after' | 'about'): string {
    const [year = '', month, day] = date.split('-', 3);
    const named = month === undefined ? undefined : MONTHS[Number(month) - 1];
    let words = year;
    if (named !== undefined)
        words = day === undefined ? `${named} ${year}` : `${named} ${String(Number(day))}, ${year}`;
    return when === undefined ? words : `${when} ${words}`;
}

/** When an old street name went, in words: `until 1996`, `until about 1911`, `until 1921 or earlier`. */
function untilOf(date: string, when?: 'by' | 'after' | 'about'): string {
    if (when === 'by') return `until ${inWords(date)} or earlier`;
    return `until ${inWords(date, when)}`;
}

/**
 * What a street was called, as a sentence under its name of today: "Was Grove Street until November 8, 1983: the
 * whole street in Berkeley." Where the name applied is left off when the data does not give it, or says it is not
 * stated, with or without a researcher's guess after it.
 */
export function wasCalled(old: { name: string; where: string; until: string | undefined }): string {
    const until = old.until === undefined ? '' : ` ${old.until}`;
    const where = old.where === '' || old.where.startsWith('not stated') ? '' : `: ${old.where}`;
    return `Was ${old.name}${until}${where}.`;
}

/** How an old name's date is to be read, where the map file says: it holds the word as any text. */
function readAs(when: string | undefined): 'by' | 'after' | 'about' | undefined {
    return when === 'by' || when === 'after' || when === 'about' ? when : undefined;
}

/**
 * What a street was called in the cars' time, in words for a page, from the map file's old names. `inTown` chooses
 * by an old name's town, and a name that went before `first`, the year of the street's first rails, is left out: it
 * is not one its cars ran under.
 */
export function formerNames(
    old: OldNames[string] | undefined,
    inTown: (towns: string[]) => boolean,
    first: string | undefined,
): { name: string; town: string; where: string; until: string | undefined }[] {
    return (old ?? [])
        .filter((entry) => inTown((entry.town ?? '').split(' and ')))
        .filter((entry) => first === undefined || entry.until === undefined || entry.until.slice(0, 4) >= first)
        .map((entry) => ({
            name: entry.name
                .split(';')
                .map((name) => spelledOut(name.trim()))
                .join(' or '),
            town: entry.town ?? '',
            where: entry.where ?? '',
            until: entry.until === undefined ? undefined : untilOf(entry.until, readAs(entry.when)),
        }));
}

/** A length in miles, to a tenth. */
/** "Route 24" at the head of a sentence, and "This line" for a service with no number. */
export const routeNamed = (number: string | undefined): string =>
    number !== undefined && /^\d+$/v.test(number) ? `Route ${number}` : 'This line';

export const inMiles = (metres: number): string => (metres / 1609.344).toFixed(1);
