// The sentences a service's page says of it: its opening paragraph, its years, its other names, and what a search
// result shows. All are worked out from the page's facts. The sentence on today's buses is in buses.ts.
import { described, listed } from '../head.ts';
import { capital, counted, inMiles, routeNamed } from '../words.ts';
import type { ServicePage, StreetRidden } from './types.ts';

const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

/** What a reader calls the service, in a sentence: a tram with a number is a route, and any other a line. */
export const thingOf = ({ type, number }: Pick<ServicePage, 'type' | 'number'>): 'route' | 'line' =>
    type === 'tram' && number !== undefined ? 'route' : 'line';

/** A heading inside a sentence: "the Shattuck Avenue line", and "Route 4" as it is. */
const lower = (words: string): string => words.replace(/^The /v, 'the ');

/** The years of its first opening and last closing, as the span has them. */
const spanOf = ({ span }: Pick<ServicePage, 'span'>): (string | undefined)[] =>
    span.map((fact) => fact.date.slice(0, 4));

/** Whether the one date known is a closing: "Until 1938", and not "From 1909". */
const onlyClosed = ({ span }: Pick<ServicePage, 'span'>): boolean => span[0]?.label.includes('losed') === true;

/** The years it ran, for the line under the title. The days are in the page's table, with their sources. */
export function yearsOf(service: Pick<ServicePage, 'span'>): string | undefined {
    const [from, to] = spanOf(service);
    if (from === undefined) return undefined;
    if (to !== undefined) return `${from} \u{2013} ${to}`;
    return `${onlyClosed(service) ? 'Until' : 'From'} ${from}`;
}

/** What a search result says: who ran where, with as many of the streets as fit, and what the page holds. */
export function descriptionOf(service: ServicePage): string {
    const named = routeNamed(service.number);
    let subject = named;
    if (thingOf(service) === 'route') subject = `${named} of the Key System`;
    else if (service.type === 'train') subject = `The trains of ${service.heading.replace(/^The/v, 'the')}`;
    // The towns in a few words: "Richmond to Hayward" for a service through many.
    const where =
        service.towns.length > 3
            ? `from ${service.towns[0] ?? ''} to ${service.towns.at(-1) ?? ''}`
            : `in ${list.format(service.towns)}`;
    const start = `${subject} ran${service.towns.length > 0 ? ` ${where}` : ''}`;
    const streets = service.streets.map((street) => street.name);
    const last = 'Its map, streets, dates and the buses there now.';
    // What is left for the streets of the 160 characters a search result shows, with ", along " and the stops.
    const room = 160 - start.length - last.length - 10;
    const ran = streets.length > 0 ? `${start}, along ${listed(streets, room, 'streets')}.` : `${start}.`;
    return described([ran, last]);
}

/**
 * How the opening begins: how long it ran, and that it carried passengers. A train line's name does not say it was
 * one, so its trains are the subject: "the trains of the Key Route's Berkeley line".
 */
export function eraOf(service: Pick<ServicePage, 'type' | 'heading' | 'span'>): string {
    const [from, to] = spanOf(service);
    // A name with a comma in it closes with another.
    const heading = service.heading.includes(',') ? `${service.heading},` : service.heading;
    const who = service.type === 'train' ? `the trains of ${lower(heading)}` : lower(heading);
    if (from === undefined) return `${capital(who)} carried passengers`;
    if (to !== undefined)
        return `For ${String(Number(to) - Number(from))} years, from ${from} to ${to}, ${who} carried passengers`;
    return `${onlyClosed(service) ? 'Until' : 'From'} ${from}, ${who} carried passengers`;
}

/** Its longest streets, in a sentence: all of them where there are four or fewer, since "one other street" is as long as its name. */
export function alongOf(service: {
    type: ServicePage['type'];
    streets: Pick<StreetRidden, 'name' | 'metres'>[];
}): string {
    const streets = service.streets.toSorted((x, y) => y.metres - x.metres).map((street) => street.name);
    if (streets.length === 0) return '';
    const more = streets.length - 3;
    const told = more > 1 ? [...streets.slice(0, 3), counted(more, 'other street')] : streets;
    return `${service.type === 'train' ? 'They' : 'Its trams'} ran along ${list.format(told)}.`;
}

/** Where rails known with no route lay: " for 2.1 miles between Oakland and Berkeley", as far as is known. */
export function layOf(service: Pick<ServicePage, 'type' | 'metres' | 'drawn' | 'ends'>): string {
    // Only a train's running along streets is drawn: not its piers or its own right of way.
    const part = service.drawn === 'part' || service.type === 'train';
    const length =
        service.metres > 0 ? ` for ${inMiles(service.metres)} miles${part ? ', as far as it is drawn,' : ''}` : '';
    // A service can branch or be drawn in part, so it may have one end or three.
    if (service.ends.length === 0) return length;
    return `${length} ${service.ends.length === 2 ? 'between' : 'to'} ${list.format(service.ends)}`;
}

/**
 * Its other names, in sentences. A letter came later, with the transbay services, and is told as a line: "It was
 * later known as the F line." Any other name is one it had alongside its own.
 */
export function otherNamesOf(service: Pick<ServicePage, 'otherNames' | 'buses'>): string {
    const worded = (found: ServicePage['otherNames'], end: string): string =>
        list.format(found.map(({ name }) => `the ${name}${end}`));
    const letters = service.otherNames.filter((other) => /^[A-Z]$/v.test(other.name));
    const others = service.otherNames.filter((other) => !letters.includes(other));
    // Where the line had one letter and a bus with that letter runs along it today, the letter lives on. The
    // bus is read from today's timetables, so the words go when the bus does.
    const [letter] = letters;
    const bus = letters.length === 1 ? service.buses.find((each) => each.route === letter?.name) : undefined;
    const carried =
        bus === undefined ? '' : `, the letter today\u{2019}s ${bus.operator} ${bus.route} bus still carries`;
    return [
        others.length > 0 ? `Also known as ${worded(others, '')}.` : '',
        letters.length > 0 ? `It was later known as ${worded(letters, ' line')}${carried}.` : '',
    ]
        .filter((sentence) => sentence !== '')
        .join(' ');
}

/**
 * What is not read outright from a source that names the street: the rails in it, or that the service rode them.
 * Nothing where both are.
 */
export function unsureOf(street: Pick<StreetRidden, 'rails' | 'rode'>, thing: 'route' | 'line'): string {
    const how = { guessed: 'a guess', inferred: 'inferred' };
    if (street.rails !== undefined) return `Rails ${how[street.rails]}`;
    return street.rode === undefined ? '' : `${capital(thing)} ${how[street.rode]}`;
}
