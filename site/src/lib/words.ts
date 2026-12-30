// How a page puts the data in words: a street's name spelled out, a date, a length, and what a street was called in
// the cars' time.
import { plain } from './rail/records.ts';
import type { FormerNames } from './rail/records.ts';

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

/** When a street's historic name went, in words: `until 1996`, `until about 1911`, `until 1921 or earlier`. */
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

/** How a date is to be read, where it starts with the word: `by 1907` is 1907 or earlier. */
function readAs(date: string): 'by' | 'after' | 'about' | undefined {
    const [when] = date.split(' ', 1);
    return when === 'by' || when === 'after' || when === 'about' ? when : undefined;
}

/**
 * What a street was called in the cars' time, in words for a page, from the street records' historic names. `inTown`
 * chooses by a name's towns, and a name that went before `first`, the year of the street's first rails, is left out: it
 * is not one its cars ran under.
 */
export function formerNames(
    old: FormerNames[string] | undefined,
    inTown: (towns: string[]) => boolean,
    first: string | undefined,
): { name: string; town: string; where: string; until: string | undefined }[] {
    return (old ?? [])
        .filter((entry) => inTown(entry.towns))
        .filter(
            (entry) => first === undefined || entry.until === undefined || plain(entry.until.date).slice(0, 4) >= first,
        )
        .map((entry) => ({
            name: entry.names.map((name) => spelledOut(name)).join(' or '),
            town: entry.towns.join(' and '),
            where: entry.where ?? '',
            until: entry.until === undefined ? undefined : untilOf(plain(entry.until.date), readAs(entry.until.date)),
        }));
}

/** A length in miles, to a tenth. */
/** "Route 24" at the head of a sentence, and "This line" for a service with no number. */
export const routeNamed = (number: string | undefined): string =>
    number !== undefined && /^\d+$/v.test(number) ? `Route ${number}` : 'This line';

export const inMiles = (metres: number): string => (metres / 1609.344).toFixed(1);
