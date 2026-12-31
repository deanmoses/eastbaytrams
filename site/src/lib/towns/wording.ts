// The sentences a town's page says of it: its opening paragraph and what a search result shows. All are worked out
// from the page's facts.
import { described } from '../head.ts';
import { capital, counted, inWords, lengthWords, spelled, yearWords } from '../words.ts';
import type { TownPage } from './types.ts';

const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

/** The answer to "were there trams here?", in a sentence. */
function answerOf(town: TownPage): string {
    return town.metres.tram > 0
        ? `Trams ran along ${lengthWords(town.metres.tram)} of ${town.name}\u{2019}s streets.`
        : `No tram line is drawn inside ${town.name}\u{2019}s limits of today.`;
}

/** What a search result says: the answer, the years of the first and last tram, and what the page holds. */
export function descriptionOf(town: TownPage): string {
    const years =
        town.first === undefined || town.last === undefined
            ? []
            : [`The first ran in ${town.first.date.slice(0, 4)} and the last in ${town.last.date.slice(0, 4)}.`];
    return described([
        `${town.metres.tram > 0 ? 'Yes. ' : ''}${answerOf(town)}`,
        ...years,
        'The map, every line and street, and what became of them.',
    ]);
}

/** Where a single tram line ran: its street or two by name, and nothing for more, which a sentence cannot hold. */
export function alongOf(town: TownPage): string {
    const streets = town.streets.filter((street) => street.kinds.includes('tram')).map((street) => street.name);
    return streets.length > 0 && streets.length <= 2 ? ` along ${list.format(streets)}` : '';
}

/**
 * When trams ran here, in a sentence: the years where a source gives both, and the answer alone where none ran.
 * A first tram dated about a month or a day still fixes the year, so its years are counted as they are. One dated
 * about a year counts "about" as many.
 * A city with more than one tram line was "a city of trams". A city with a single line was "a tram town", and so
 * was a place that is no city, however many lines it had.
 */
export function eraOf(town: TownPage): string {
    if (town.metres.tram === 0) return answerOf(town);
    const was = `${town.name} was ${town.type === 'city' && town.trams.length > 1 ? 'a city of trams' : 'a tram town'}`;
    if (town.first === undefined || town.last === undefined) return `${was}.`;
    const [from, to] = [town.first.date.slice(0, 4), town.last.date.slice(0, 4)];
    // A first tram known only as running by a day gives no count of years.
    const loose = town.first.when.startsWith('about ');
    const about = loose && town.first.date.length === 4 ? 'about ' : '';
    return loose || town.first.when === inWords(town.first.date)
        ? `For ${about}${String(Number(to) - Number(from))} years, from ${from} to ${to}, ${was}.`
        : `${capital(yearWords(town.first))} ${was}, and it stayed one until ${to}.`;
}

/** The trains of a town with a single tram line, in a sentence: "Two train lines served the town as well." */
export function trainsOf(town: TownPage): string | undefined {
    if (town.trains.length === 0) return undefined;
    return `${capital(counted(town.trains.length, 'train line', 'train lines', true))} served the town as well.`;
}

/** How much rail the town had, in a sentence: its tram lines, its train lines and how many streets carried them. */
export function scaleOf(town: TownPage): string | undefined {
    const lines = [
        ...(town.trams.length > 0 ? [[town.trams.length, 'tram line'] as const] : []),
        ...(town.trains.length > 0 ? [[town.trains.length, 'train line'] as const] : []),
    ].map(([count, noun], at) => counted(count, noun, `${noun}s`, at === 0));
    if (lines.length === 0) return undefined;
    const streets = town.streets.length;
    const over =
        streets > 0 ? ` over ${streets <= 12 ? spelled(streets) : String(streets)} of the town\u{2019}s streets` : '';
    return `${capital(list.format(lines))} carried passengers${over}.`;
}
