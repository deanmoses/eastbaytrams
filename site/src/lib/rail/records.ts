// What the pages and the map take from the records under data/rail/: a service's kind, the tracks it rides, its
// company's name and what to call it. told.ts works out the rest of what a page takes of a service. It reads no file
// itself: built.ts hands the records to a build, and read-records.ts to a test. The records' own types are made from their schemas, in src/built/schemas/.
import type { Company } from '../../built/schemas/company.d.ts';
import type { Service } from '../../built/schemas/service.d.ts';
import type { Street } from '../../built/schemas/street.d.ts';
import type { Track } from '../../built/schemas/track.d.ts';
import type { Kind } from '../map/types.ts';

export type { Company } from '../../built/schemas/company.d.ts';
export type { Service } from '../../built/schemas/service.d.ts';
export type { Track } from '../../built/schemas/track.d.ts';

/** What each street was called while cars ran on it, by today's name: the entries of every street of that name. */
export type FormerNames = Record<string, Street['formerly']>;

/**
 * The historic names of every street that has a record, by the street's name of today. A name in two towns, as
 * Webster Street, is two records and one entry here: each name says which towns it was used in.
 */
export function formerNamesOf(streets: Street[]): FormerNames {
    const names: FormerNames = {};
    for (const { street, formerly } of streets) names[street] = [...(names[street] ?? []), ...formerly];
    return names;
}

/** The records of the historic network. */
export interface Records {
    services: Service[];
    tracks: Track[];
    companies: Company[];
}

/** When a fact held, as every record writes it. */
type When = NonNullable<Service['when']>;

// A date of the records is text that may start with a word: `1905`, `by 1903-05-07`, `about 1911-07`. These three are
// the one place that takes the word off. Never sort, slice or compare a record's date as it is written: `by 1880` sorts
// after `1950`.

/** A date without the `about`, `by` or `after` before it. */
export const plain = (date: string): string => date.slice(date.lastIndexOf(' ') + 1);

/** How a date is to be read, where it starts with the word: `by 1907` is 1907 or earlier. */
export function readAs(date: string): 'by' | 'after' | 'about' | undefined {
    const [how] = date.split(' ', 1);
    return how === 'by' || how === 'after' || how === 'about' ? how : undefined;
}

/** Two dates as the records write them in order, oldest first, whatever word either starts with. */
export const byDate = (a: string, b: string): number => plain(a).localeCompare(plain(b));

/** The first and last day of a span, as written. A fact known only `on` a day has neither. */
export function spanOf(when: When | undefined): { from: string | undefined; to: string | undefined } {
    if (when === undefined || 'on' in when) return { from: undefined, to: undefined };
    return { from: when.from?.date, to: when.to?.date };
}

/** The day a fact is known to have held on, where it is written so. */
function dayOf(when: When | undefined): string | undefined {
    return when !== undefined && 'on' in when ? when.on.date : undefined;
}

/** Two dates in order, each cut to what both give: 1911-07 is neither before nor after 1911. */
export const order = (a: string, b: string): number => a.slice(0, b.length).localeCompare(b.slice(0, a.length));

/** Whether a fact's `when` holds a date: the day it is known on, or a day within its span. */
function holds(when: When | undefined, date: string): boolean {
    if (when === undefined) return false;
    if ('on' in when) return order(plain(when.on.date), date) === 0;
    const { from, to } = spanOf(when);
    if (from === undefined && to === undefined) return false;
    return (from === undefined || order(date, plain(from)) >= 0) && (to === undefined || order(date, plain(to)) <= 0);
}

/**
 * The kind of a service of this type that this company ran, whose id is `company`: a tram, or a train of the Key
 * Route or of the Southern Pacific. It fails on a train of any other company, which no map has a line for. `id` is
 * the service, for the error.
 */
export function kindFrom(type: Service['type'], company: string | undefined, id: string): Kind {
    if (type === 'tram') return 'tram';
    if (company === 'key-system') return 'key';
    if (company === 'southern-pacific') return 'sp';
    throw new Error(
        `The service ${id} is a train of ${company ?? 'no company'}: the site draws the trains of key-system and ` +
            'southern-pacific alone.',
    );
}

/** A service's kind, by the last company that ran it. */
export const kindOf = (service: Service): Kind =>
    kindFrom(service.type, service.operators?.at(-1)?.company, service.id);

/** The tracks a service rides, by id: those its legs name, or those its stub is known from. */
export function tracksOf(service: Service): string[] {
    return [
        ...new Set([
            ...(service.routings ?? []).flatMap((routing) =>
                routing.runs.flatMap((run) => run.legs.map((leg) => leg.track)),
            ),
            ...(service.stub?.tracks ?? []).map((known) => known.track),
        ]),
    ];
}

/**
 * The sources a service's path rests on, by id: those of the claims its runs or its stub name. A claim's id starts
 * with its source's. The map file gives what the rails rest on, stretch by stretch, and nothing of what shows that
 * a service rode them, so a page that cites a service's sources takes these too.
 */
export function sourcesOf(service: Service): string[] {
    const claims = [
        ...(service.routings ?? []).flatMap((routing) => routing.runs.flatMap((run) => run.basis?.claims ?? [])),
        ...(service.stub?.basis.claims ?? []),
    ];
    return [...new Set(claims.map((claim) => claim.slice(0, claim.indexOf('/'))))];
}

/**
 * The company that last ran a service, by its id: the last operator its record names, which the others passed the
 * service on to. `check-data.ts` holds the operators to that order. It fails on a service with none.
 */
export function operatorOf(service: Service): string {
    const company = service.operators?.at(-1)?.company;
    if (company === undefined) throw new Error(`data/rail/services/${service.id}.json names no operator.`);
    return company;
}

/** A company that ran a service. */
export interface Ran {
    /** The company's id. */
    company: string;
    /** What the public called it on the day it is known to have run the service, else the company's own name. */
    name: string;
    /** The year it is known to have run the service in, where its record gives a day. */
    seen: string | undefined;
    /** The year the service passed to it from the company before, by that company's `successor`. */
    since: string | undefined;
    /** The claims that show it running the service, by id. */
    claims: string[];
}

/**
 * Every company that ran a service, the earliest first and each once. It fails on a service with no operator, or
 * one whose company has no record.
 */
export function ranOf(records: Records, service: Service): Ran[] {
    const operators = service.operators ?? [];
    if (operators.length === 0) throw new Error(`data/rail/services/${service.id}.json names no operator.`);
    const ran: Ran[] = [];
    let before: Company | undefined;
    for (const operator of operators) {
        const company = records.companies.find((one) => one.id === operator.company);
        if (company === undefined) {
            throw new Error(
                `data/rail/services/${service.id}.json names the operator ${operator.company}, which ` +
                    'data/rail/companies/ does not hold.',
            );
        }
        if (company.id === before?.id) {
            ran.at(-1)?.claims.push(...(operator.basis.claims ?? []));
            continue;
        }
        const day = dayOf(operator.when);
        const called =
            day === undefined ? undefined : (company.names ?? []).find((name) => holds(name.when, plain(day)));
        const passed = before?.successor?.company === company.id ? before.successor.when : undefined;
        ran.push({
            company: company.id,
            name: called?.name ?? company.name,
            seen: day === undefined ? undefined : plain(day).slice(0, 4),
            since: passed !== undefined && 'on' in passed ? plain(passed.on.date).slice(0, 4) : undefined,
            claims: [...(operator.basis.claims ?? [])],
        });
        before = company;
    }
    return ran;
}

/**
 * The name a page gives the company that last ran a service: what the public called it on the day it is known to
 * have run the service, as `Key Route` in 1911, else the company's own name.
 */
export function companyOf(records: Records, service: Service): string {
    return ranOf(records, service).at(-1)?.name ?? '';
}

/** What a reader is to call a service: its number, where it had one, and its name. */
export interface Called {
    /** Its number, such as `6`. */
    number?: string;
    /** Its name, such as `College` or `Berkeley line`. */
    name: string;
}

const LIST = new Intl.ListFormat('en-US');

/**
 * What to call a service: the first of its names, else its page's title, else the names of the tracks it is known
 * from, as `16th Street`. A stub has no name of its own, and none is made up for it.
 */
export function calledOf(records: Records, service: Service): Called {
    const [first] = service.names ?? [];
    const rails = tracksOf(service).flatMap((id) => records.tracks.find((track) => track.id === id)?.name ?? []);
    return {
        ...(first?.number === undefined ? {} : { number: first.number }),
        name: first?.name ?? service.page?.title ?? LIST.format([...new Set(rails)]),
    };
}

/** What to call every service, by its id: what a page that runs in the browser names a service by. */
export function allCalled(records: Records): Record<string, Called> {
    return Object.fromEntries(records.services.map((service) => [service.id, calledOf(records, service)]));
}
