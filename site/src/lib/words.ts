// How a page puts the data in words: a street's name spelled out, a date, a length, and what a street was called in
// the cars' time.
import { plain, readAs } from './rail/records.ts';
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

/** A date as a record writes it, in words: `about 1891-05-12` is about May 12, 1891. */
export const dateWords = (date: string): string => inWords(plain(date), readAs(date));

/** When a street's historic name went, in words: `until 1996`, `until about 1911`, `until 1921 or earlier`. */
function untilOf(date: string, when?: 'by' | 'after' | 'about'): string {
    if (when === 'by') return `until ${inWords(date)} or earlier`;
    return `until ${inWords(date, when)}`;
}

/**
 * What a street was called, as a sentence under its name of today: "Was Grove Street until November 8, 1983: the
 * whole street in Berkeley." Where the name applied is left off when the record does not give it.
 */
export function wasCalled(old: { name: string; where: string; until: string | undefined }): string {
    const until = old.until === undefined ? '' : ` ${old.until}`;
    const where = old.where === '' ? '' : `: ${old.where}`;
    return `Was ${old.name}${until}${where}.`;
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

/** A length under this many metres would show as 0.0 miles. */
const SHORT = 80;

const UNITS = [
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
];
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A count below a hundred in words, as "thirty-four", to begin a sentence with. A larger one stays in figures. */
export function spelled(count: number): string {
    if (count < 1 || count > 99) return String(count);
    const unit = UNITS[(count % 10) - 1];
    const tens = TENS[Math.floor(count / 10) - 2];
    if (count < 20 || tens === undefined) return UNITS[count - 1] ?? String(count);
    return unit === undefined ? tens : `${tens}-${unit}`;
}

/** A count with its noun: the number in words where it begins a sentence or is twelve or less, as "twelve tram lines". */
export const counted = (count: number, noun: string, plural = `${noun}s`, begins = false): string =>
    `${begins || count <= 12 ? spelled(count) : String(count)} ${count === 1 ? noun : plural}`;

/** The years a line ran: "1909–1938", or "from 1909" or "until 1938" where one of them was not found. */
export function yearsRan({ opened, closed }: { opened: string | undefined; closed: string | undefined }): string {
    if (opened !== undefined && closed !== undefined) return `${opened}–${closed}`;
    if (opened !== undefined) return `from ${opened}`;
    return closed === undefined ? '' : `until ${closed}`;
}

/** A dated fact's date as its year alone, with the words that go with it, as "by 1908". */
export const yearWords = (event: { date: string; when: string }): string =>
    event.when.replace(inWords(event.date), () => event.date.slice(0, 4));

/** What follows an item of a list in words, where each item is a link: a comma, "and", or nothing after the last. */
export function joiner(length: number, at: number): string {
    const left = length - 1 - at;
    if (left === 0) return '';
    if (left > 1) return ', ';
    return length > 2 ? ', and ' : ' and ';
}

/**
 * A line's name for `LineName.svelte`: a numbered tram's number, and the name to stand under it, as `1` and "The
 * Hayward to Richmond line". Any other line has no number here and keeps the heading it is given.
 */
export function numbered(
    page: { type: 'tram' | 'train'; number: string | undefined; title: string } | undefined,
    heading: string,
): { route: string | undefined; line: string } {
    const route = page?.type === 'tram' && /^\d+$/v.test(page.number ?? '') ? page.number : undefined;
    return { route, line: route === undefined || page === undefined ? heading : `The ${page.title} line` };
}

/**
 * A length for a sentence: "2.1 miles", and for one too short to show as a tenth of a mile, "about 200 feet", to
 * the nearest fifty. A line is cut at a town's limit to within a few metres, so a short length is not exact.
 */
export const lengthWords = (metres: number): string =>
    metres < SHORT
        ? `about ${String(Math.max(50, Math.round(metres / 0.3048 / 50) * 50))} feet`
        : `${inMiles(metres)} miles`;

/** A length for a table, in miles: one too short to show as a tenth of a mile says so. */
export const milesOf = (metres: number): string => (metres < SHORT ? 'under 0.1' : inMiles(metres));

/** Words with a capital first letter, to begin a sentence. */
export const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);
