// Joins the files a route page is made from into the facts each page shows. It reads no file itself: a page's
// +page.server.ts hands it their contents, and routes.test.ts does the same from disk. site/CLAUDE.md says more,
// under "Route pages".
import { isLine } from '../map/drawing.ts';
import type { OldNames } from '../map/network.ts';
import type { Frame, Kind, Label, Line, Network, Point } from '../map/types.ts';
import { companyOf, kindOf, sourcesOf } from '../rail/records.ts';
import type { Records } from '../rail/records.ts';
import type {
    BusNow,
    ListedRoute,
    Dated,
    Event,
    Overlaps,
    RouteContents,
    RouteList,
    RouteMet,
    RoutePage,
    Source,
    Sources,
    StreetRidden,
} from './types.ts';

// Two routes met where their lines come this close, in metres. A street the Census draws as two roadways can set a
// line up to 20 m off the middle, and the next street over is 60 m away or more.
const MEETS = 25;
// A bus is named on the page when it runs all day along this share of the route or more. A long route through
// downtown Oakland shares Broadway with twenty bus routes, each for a few blocks.
const FOLLOWS = 0.1;
// At most this many buses are named, longest first.
const BUSES_AT_MOST = 4;
// The map of a route shows this much more than the route itself, and never less than this many metres from its
// middle to an edge, so that a route of two blocks still sits in a piece of the network.
const MARGIN = 1.35;
const LEAST = 900;
// The narrowest and widest shapes of that map, as width over height.
const SHAPES: [narrowest: number, widest: number] = [0.8, 1.5];
// The sizes of street names on that map, in px of the drawing: the route's own streets, and the others.
const LETTERING = 20;
const LETTERING_OTHERS = 15;
// Another street is named when a stretch of it this long, in metres, lies on the map. At most this many are named,
// longest first.
const NAMED_FROM = 300;
const NAMES_AT_MOST = 14;
// The map is drawn this many px wide, which sets how much ground a name covers: the map component's own default.
const DRAWN_WIDE = 1200;
// A letter is about this share of its size wide, and names keep this share of the larger one's size clear of each
// other. One of the route's own streets may come closer to another name than a street that is only named.
const LETTER_WIDE = 0.62;
const OWN_CLEAR = 1;
const OTHERS_CLEAR = 2.2;
// A name is set no nearer the map's edge than this share of its width and height.
const EDGE = 0.06;

// The companies that kept their name for as long as their lines ran. Any other is a company of the 1911 map that
// merged into another in 1912.
const LASTING = new Set(['Key System', 'Southern Pacific']);

// What the route list calls a date's part when the date holds for all of the route.
const WHOLE = new Set(['the whole route', 'the whole line']);

const METRES_PER_DEGREE = 111_320;
// How much shorter a degree of longitude is than one of latitude, at the middle of the East Bay. One value for the
// whole network keeps a straight street straight, and is out by under 1% from Richmond to Hayward.
const SQUASH = Math.cos((37.8 * Math.PI) / 180);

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

/**
 * A street's name for the map's lettering: spelled out but for its last word, which stays `Ave`, `St` or `Blvd`, and
 * with `MLK` for Martin Luther King.
 */
function lettered(street: string): string {
    const short = street.split(' ').at(-1);
    const words = spelledOut(street).split(' ');
    const name = words.length > 1 && short !== undefined ? [...words.slice(0, -1), short].join(' ') : words.join(' ');
    return name.replace('Martin Luther King', 'MLK');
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
export const inMiles = (metres: number): string => (metres / 1609.344).toFixed(1);

/** A place in metres east and north of the equator and the prime meridian, true enough across the East Bay. */
function flat([longitude, latitude]: Point): [x: number, y: number] {
    return [longitude * SQUASH * METRES_PER_DEGREE, latitude * METRES_PER_DEGREE];
}

type Flat = ReturnType<typeof flat>;
type Segment = [from: Flat, to: Flat];

const span = (a: Flat, b: Flat): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** How far a place is from a straight piece of line. */
function fromSegment(point: Flat, [from, to]: Segment): number {
    const along = [to[0] - from[0], to[1] - from[1]] as const;
    const squared = along[0] ** 2 + along[1] ** 2;
    if (squared === 0) return span(point, from);
    const share = ((point[0] - from[0]) * along[0] + (point[1] - from[1]) * along[1]) / squared;
    const held = Math.min(1, Math.max(0, share));
    return span(point, [from[0] + along[0] * held, from[1] + along[1] * held]);
}

/** Which side of a straight piece of line a place is on: positive, negative, or 0 on it. */
function side([from, to]: Segment, point: Flat): number {
    return Math.sign((to[0] - from[0]) * (point[1] - from[1]) - (to[1] - from[1]) * (point[0] - from[0]));
}

/** How far apart two straight pieces of line are: nothing where they cross. */
function between(a: Segment, b: Segment): number {
    const crosses = side(a, b[0]) !== side(a, b[1]) && side(b, a[0]) !== side(b, a[1]);
    if (crosses) return 0;
    return Math.min(fromSegment(a[0], b), fromSegment(a[1], b), fromSegment(b[0], a), fromSegment(b[1], a));
}

/** A stretch of street as straight pieces. */
function segments(line: Line): Segment[] {
    const points = line.geometry.coordinates.map((point) => flat(point));
    return points.flatMap((point, index): Segment[] => {
        const next = points[index + 1];
        return next === undefined ? [] : [[point, next]];
    });
}

export const lengthOf = (line: Line): number => segments(line).reduce((sum, [from, to]) => sum + span(from, to), 0);

/** The place halfway along a stretch of street. */
function middleOf(line: Line): Point | undefined {
    const points = line.geometry.coordinates;
    let left = lengthOf(line) / 2;
    for (const [index, point] of points.entries()) {
        const next = points[index + 1];
        if (next === undefined) break;
        const piece = span(flat(point), flat(next));
        if (piece >= left && piece > 0) {
            const share = left / piece;
            return [point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share];
        }
        left -= piece;
    }
    return points[0];
}

/** The services that rode a stretch of street, by id, each once. */
const servicesOn = (line: Line): string[] => [...new Set(line.properties.services.map((service) => service.id))];

/** What a page needs of a service that only its record says. */
interface Facts {
    kind: Kind;
    /** Who ran it, as a page names the company: `Key Route` for a train of 1911. */
    company: string;
    /** Its number, where the route list gives it one. */
    no: string | undefined;
}

/** In the order route numbers are read: 2 before 10, and a route with letters for a number last. */
const byNumber = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true });

/**
 * The page's heading. A route with no number of its own, such as the Chestnut Street cars, is named alone. A train
 * line is named with its company, since a tram line may have the same street's name: "The Southern Pacific’s Shattuck
 * Avenue line".
 */
function headingOf(facts: Facts, title: string): string {
    if (facts.kind !== 'tram') return `The ${facts.company}\u{2019}s ${title} line`;
    return /^\d+$/v.test(facts.no ?? '') ? `Route ${facts.no ?? ''}, the ${title} line` : `The ${title} line`;
}

/** The part of the world a map of these stretches shows: the stretches, a margin, and a shape that suits a page. */
export function frameOf(lines: Line[]): Frame | undefined {
    const points = lines.flatMap((line) => line.geometry.coordinates);
    if (points.length === 0) return undefined;
    const west = Math.min(...points.map((point) => point[0]));
    const east = Math.max(...points.map((point) => point[0]));
    const south = Math.min(...points.map((point) => point[1]));
    const north = Math.max(...points.map((point) => point[1]));
    const middle: Point = [(west + east) / 2, (south + north) / 2];

    let across = Math.max(((east - west) / 2) * SQUASH * METRES_PER_DEGREE * MARGIN, LEAST);
    let up = Math.max(((north - south) / 2) * METRES_PER_DEGREE * MARGIN, LEAST);
    const shape = Math.min(SHAPES[1], Math.max(SHAPES[0], across / up));
    if (across / up < shape) across = up * shape;
    else up = across / shape;

    const lon = across / (SQUASH * METRES_PER_DEGREE);
    const lat = up / METRES_PER_DEGREE;
    const round = (value: number): number => Math.round(value * 1e5) / 1e5;
    return [round(middle[0] - lon), round(middle[1] - lat), round(middle[0] + lon), round(middle[1] + lat)];
}

/** The longest stretch of each street among these, with the place halfway along it, where that is on the map. */
function namingSpots(lines: Line[], [west, south, east, north]: Frame): { line: Line; at: Point; metres: number }[] {
    const lon = (east - west) * EDGE;
    const lat = (north - south) * EDGE;
    const longest = new Map<string, { line: Line; at: Point; metres: number }>();
    for (const line of lines) {
        const at = middleOf(line);
        if (at === undefined) continue;
        if (at[0] < west + lon || at[0] > east - lon || at[1] < south + lat || at[1] > north - lat) continue;
        const metres = lengthOf(line);
        const held = longest.get(line.properties.street);
        if (held === undefined || metres > held.metres) longest.set(line.properties.street, { line, at, metres });
    }
    return [...longest.values()];
}

/**
 * The map's street names: each street of the route, set large along the longest stretch of it the route used, then
 * the longer of the other streets that carried a line, set smaller where they do not crowd a name already there.
 */
export function labelsOf(own: Line[], all: Line[], frame: Frame): Label[] {
    // A street the route did not run on gives way to a town's name: the map component leaves it out where they meet.
    const lettering = (line: Line, at: Point, size: number): Label => ({
        text: lettered(line.properties.street),
        size,
        style: 'Bold',
        at,
        beside: line.properties.street,
        halo: true,
        ...(size === LETTERING ? {} : { yields: true }),
    });
    // The ground a name covers, as a straight piece along its street, in metres.
    const metresPerPx = ((frame[2] - frame[0]) * SQUASH * METRES_PER_DEGREE) / DRAWN_WIDE;
    const covers = (line: Line, at: Point, size: number): Segment => {
        const points = line.geometry.coordinates;
        const [fromX, fromY] = flat(points[0] ?? at);
        const [toX, toY] = flat(points.at(-1) ?? at);
        const length = Math.hypot(toX - fromX, toY - fromY) || 1;
        const half = (lettered(line.properties.street).length * size * LETTER_WIDE * metresPerPx) / 2;
        const [x, y] = flat(at);
        const along = [((toX - fromX) / length) * half, ((toY - fromY) / length) * half] as const;
        return [
            [x - along[0], y - along[1]],
            [x + along[0], y + along[1]],
        ];
    };
    const ridden = new Set(own.map((line) => line.properties.street));
    const set: { covered: Segment; label: Label }[] = [];
    /** Sets a name unless it would come too near one already set. */
    const place = (line: Line, at: Point, size: number, clear: number): boolean => {
        const covered = covers(line, at, size);
        if (set.some((placed) => between(placed.covered, covered) < size * clear * metresPerPx)) return false;
        set.push({ covered, label: lettering(line, at, size) });
        return true;
    };
    // The route's longer streets first, so that a short one gives way where two would run into each other.
    for (const { line, at } of namingSpots(own, frame).toSorted((a, b) => b.metres - a.metres)) {
        place(line, at, LETTERING, OWN_CLEAR);
    }
    const others = namingSpots(
        all.filter((line) => !ridden.has(line.properties.street)),
        frame,
    )
        .filter((spot) => spot.metres >= NAMED_FROM)
        .toSorted((a, b) => b.metres - a.metres);
    let named = 0;
    for (const { line, at } of others) {
        if (named === NAMES_AT_MOST) break;
        if (place(line, at, LETTERING_OTHERS, OTHERS_CLEAR)) named += 1;
    }
    return set.map((placed) => placed.label);
}

/** The streets a route ran along, in the order it ran, each with the other routes on the same rails. */
function streetsOf(
    listed: ListedRoute,
    lines: Line[],
    numberOf: Map<string, string>,
    names: OldNames,
    towns: string[],
): StreetRidden[] {
    const first = (listed.opened ?? []).map((opening) => opening.date.slice(0, 4)).toSorted()[0];
    const drawn = new Set(lines.map((line) => line.properties.street));
    const ridden = listed.runs.flatMap((run) => run.streets.slice(1, -1));
    // A street the list names twice is told once, and one the list does not name is told last.
    const inOrder = [...new Set([...ridden.filter((street) => drawn.has(street)), ...drawn])];
    return inOrder.map((street) => {
        const stretches = lines.filter((line) => line.properties.street === street);
        const others = stretches
            .flatMap((line) => servicesOn(line))
            .flatMap((id) => (id === listed.id ? [] : (numberOf.get(id) ?? [])));
        return {
            name: spelledOut(street),
            metres: Math.round(stretches.reduce((sum, line) => sum + lengthOf(line), 0)),
            shared: [...new Set(others)].toSorted(byNumber),
            // A street runs through several towns under one name today. Where the route's towns are known, only
            // their old names are told.
            formerly: formerNames(
                names[street],
                (named) => towns.length === 0 || named.some((town) => towns.includes(town)),
                first,
            ),
        };
    });
}

/** A route counts as running through a town that holds this much of it, in metres. */
const IN_TOWN = 150;

/**
 * The towns a route ran through, in the order it ran: the cities the map puts enough of its line in. A street's
 * stretches are taken from the end the route came onto it by, which is the end nearest the street before.
 */
function townsOf(listed: ListedRoute, lines: Line[]): string[] {
    const metres = new Map<string, number>();
    for (const line of lines) {
        const { town } = line.properties;
        if (town !== undefined) metres.set(town, (metres.get(town) ?? 0) + lengthOf(line));
    }
    const endsOfLine = (line: Line): Flat[] =>
        [line.geometry.coordinates[0], line.geometry.coordinates.at(-1)].flatMap((point) =>
            point === undefined ? [] : [flat(point)],
        );
    const nearest = (from: Flat, places: Flat[]): number => Math.min(...places.map((place) => span(from, place)));
    const towns: string[] = [];
    for (const run of listed.runs) {
        const ridden = run.streets
            .slice(1, -1)
            .map((street) => lines.filter((line) => line.properties.street === street));
        for (const [at, own] of ridden.entries()) {
            const beside = (at > 0 ? ridden[at - 1] : ridden[1])?.flatMap((line) => endsOfLine(line)) ?? [];
            const ends = own.flatMap((line) => endsOfLine(line));
            const joint = ends.toSorted((a, b) => nearest(a, beside) - nearest(b, beside))[0];
            // The first street is taken from its far end, since it is the next street that it meets.
            const start =
                at > 0 || joint === undefined ? joint : ends.toSorted((a, b) => span(b, joint) - span(a, joint))[0];
            const inOrder =
                start === undefined || beside.length === 0
                    ? own
                    : own.toSorted((a, b) => nearest(start, endsOfLine(a)) - nearest(start, endsOfLine(b)));
            for (const line of inOrder) {
                const { town } = line.properties;
                if (town !== undefined && (metres.get(town) ?? 0) >= IN_TOWN && !towns.includes(town)) towns.push(town);
            }
        }
    }
    // A service the route list gives no runs has no order to tell its towns in: they are told as the file has them.
    if (listed.runs.length === 0) return [...metres].filter(([, held]) => held >= IN_TOWN).map(([town]) => town);
    return towns;
}

/** Where a route really ended: the first and last name of each run, apart from the ends it carries on from. */
function endsOf(listed: ListedRoute): string[] {
    const goesOn = new Set(listed['goes on at']);
    const named = listed.runs.flatMap((run) => [run.streets[0], run.streets.at(-1)]);
    return [...new Set(named.flatMap((name) => (name === undefined || goesOn.has(name) ? [] : [spelledOut(name)])))];
}

/** The all-day buses that follow the route, longest first. */
function busesOf(id: string, overlaps: Overlaps): { buses: BusNow[]; covered: number | undefined } {
    const line = overlaps.lines.find((entry) => entry.id === id);
    if (line === undefined) return { buses: [], covered: undefined };
    const buses = line.buses
        .filter((bus) => bus.service === 'all-day' && bus.share >= FOLLOWS)
        .toSorted((a, b) => b.share - a.share || byNumber(a.route, b.route))
        .slice(0, BUSES_AT_MOST)
        .map((bus) => ({
            route: bus.route,
            operator: overlaps['bus routes'][bus.route]?.operator ?? '',
            name: overlaps['bus routes'][bus.route]?.name ?? '',
            share: bus.share,
            stretches: bus.stretches.map((stretch) => ({
                street: spelledOut(stretch.street),
                from: stretch.from === null ? undefined : spelledOut(stretch.from),
                to: stretch.to === null ? undefined : spelledOut(stretch.to),
            })),
        }));
    return { buses, covered: line.covered['all-day'] };
}

/**
 * What a date records, in words. What ran is told only for a route that ever ran anything but electric cars: an
 * electric line is what a reader takes a tram line to be. An opening with a `from` changed the cars on rails that
 * were already there, so it reads as the change. `mixed` says whether the route ever ran anything but electric cars.
 */
function didOf(what: 'opened' | 'closed', entry: Dated, mixed: boolean): string {
    if (what === 'closed') return 'Closed';
    if (entry.as === undefined) return 'Opened';
    const line = `${entry.as === 'electric' ? 'an' : 'a'} ${entry.as} line`;
    if (entry.from !== undefined) return `Became ${line}`;
    return mixed ? `Opened as ${line}` : 'Opened';
}

/**
 * The first opening and the last closing, for the head of the page. A date that holds for the whole route is told
 * plainly, and otherwise as the first or last of its parts.
 */
function spanOf(events: Event[]): RoutePage['span'] {
    // A change of what ran is not an opening.
    const opened = events.filter((event) => event.what === 'opened' && !event.change);
    const closed = events.filter((event) => event.what === 'closed');
    const first = opened[0];
    const last = closed.at(-1);
    return [
        ...(first === undefined
            ? []
            : [
                  {
                      label: opened.length === 1 && first.whole ? 'Opened' : 'First opened',
                      when: first.when,
                      date: first.date,
                  },
              ]),
        ...(last === undefined
            ? []
            : [
                  {
                      label: closed.length === 1 && last.whole ? 'Closed' : 'Last part closed',
                      when: last.when,
                      date: last.date,
                  },
              ]),
    ];
}

/** Fails when the content file and the records do not hold the same pages, or two pages share an address. */
function checked(contents: RouteContents, records: Records): void {
    const services = new Map(records.services.map((service) => [service.id, service]));
    const written = contents.routes.map((content) => content.id);
    // Every service whose record has a page has one here.
    const missing = [...services.values()]
        .filter((service) => service.page !== undefined && !written.includes(service.id))
        .map((service) => service.id);
    if (missing.length > 0) throw new Error(`data/routes.json has no entry for ${missing.join(', ')}.`);
    const extra = written.filter((id, index) => !services.has(id) || written.indexOf(id) !== index);
    if (extra.length > 0) throw new Error(`data/routes.json has an entry too many for ${extra.join(', ')}.`);
    const slugs = contents.routes.map((content) => content.slug);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined) throw new Error(`data/routes.json gives two routes the address ${twice}.`);
    const odd = slugs.find((slug) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/v.test(slug));
    if (odd !== undefined) throw new Error(`data/routes.json has an address that is not plain: ${odd}.`);
}

/**
 * Every route's page: the services the content file gives a page, in the order of the route list. `names` is the map
 * file's old street names. It fails when the content file and the records disagree about which pages there are.
 */
export function routePages(
    contents: RouteContents,
    list: RouteList,
    network: Network,
    names: OldNames,
    records: Records,
    overlaps: Overlaps,
    sources: Sources,
): RoutePage[] {
    checked(contents, records);
    const stretches = network.features.filter((feature) => isLine(feature));
    const contentOf = new Map(contents.routes.map((content) => [content.id, content]));
    // What the route list holds of a service: its number, dates, runs and notes. A service it does not list has none.
    const listedOf = new Map([...list.routes.lines, ...list.track.lines].map((listed) => [listed.id, listed]));
    const listed = (id: string): ListedRoute => listedOf.get(id) ?? { id, name: '', runs: [] };
    const factsOf = new Map(
        records.services.map((service): [string, Facts] => [
            service.id,
            { kind: kindOf(service), company: companyOf(records, service), no: listedOf.get(service.id)?.no },
        ]),
    );
    // The services with a page, in the order of the route list, and one it does not list last.
    const places = [...listedOf.keys()];
    const paged = records.services
        .filter((service) => contentOf.has(service.id))
        .map((service) => ({ id: service.id, at: places.indexOf(service.id) }))
        .toSorted((a, b) => (a.at < 0 ? Infinity : a.at) - (b.at < 0 ? Infinity : b.at) || a.id.localeCompare(b.id))
        .map(({ id }) => id);
    /** What has a page and rode a stretch of street. */
    const pagesOn = (line: Line): string[] => servicesOn(line).filter((id) => contentOf.has(id));
    const linesOf = new Map<string, Line[]>();
    for (const line of stretches) {
        for (const id of pagesOn(line)) linesOf.set(id, [...(linesOf.get(id) ?? []), line]);
    }
    const pieces = new Map([...linesOf].map(([route, lines]) => [route, lines.flatMap((line) => segments(line))]));
    const numberOf = new Map([...factsOf].flatMap(([id, facts]) => (facts.no === undefined ? [] : [[id, facts.no]])));
    // Routes in the order of their numbers, then the tram lines that had none, by name, then the trains, by company.
    const place = (id: string): [rank: number, name: string] => {
        const title = contentOf.get(id)?.title ?? id;
        const facts = factsOf.get(id);
        if (facts !== undefined && facts.kind !== 'tram') return [2, `${facts.company} ${title}`];
        const number = numberOf.get(id);
        return number !== undefined && /^\d+$/v.test(number) ? [0, number] : [1, title];
    };
    const inOrder = (a: string, b: string): number => {
        const [first, second] = [place(a), place(b)];
        return first[0] - second[0] || byNumber(first[1], second[1]);
    };

    /** The routes another one met: first those it shared a street with, then those it only crossed or touched. */
    function met(id: string): RouteMet[] {
        const shared = new Set((linesOf.get(id) ?? []).flatMap((line) => pagesOn(line)));
        shared.delete(id);
        const mine = pieces.get(id) ?? [];
        const near = [...pieces]
            .filter(([other]) => other !== id && !shared.has(other))
            .filter(([, theirs]) => mine.some((a) => theirs.some((b) => between(a, b) <= MEETS)))
            .map(([other]) => other);
        const named = (other: string, how: RouteMet['how']): RouteMet[] => {
            const content = contentOf.get(other);
            const facts = factsOf.get(other);
            return content === undefined || facts === undefined
                ? []
                : [
                      {
                          route: facts.no ?? '',
                          train: facts.kind !== 'tram',
                          slug: content.slug,
                          heading: headingOf(facts, content.title),
                          how,
                      },
                  ];
        };
        return [
            ...[...shared].toSorted(inOrder).flatMap((other) => named(other, 'shared')),
            ...near.toSorted(inOrder).flatMap((other) => named(other, 'crossed')),
        ];
    }

    return paged.flatMap((id): RoutePage[] => {
        const content = contentOf.get(id);
        const facts = factsOf.get(id);
        if (content === undefined || facts === undefined) return [];
        const held = listed(id);
        const lines = linesOf.get(id) ?? [];
        const towns = townsOf(held, lines);
        const streets = streetsOf(held, lines, numberOf, names, towns);
        const mixed = (held.opened ?? []).some((entry) => entry.as !== undefined && entry.as !== 'electric');
        const dated = [
            ...(held.opened ?? []).map((entry) => ({ what: 'opened' as const, entry })),
            ...(held.closed ?? []).map((entry) => ({ what: 'closed' as const, entry })),
        ];
        const frame = frameOf(lines);
        const cited = new Set([
            // A street's evidence is for every kind of line on it: a train's page cites what shows the trains.
            ...lines.flatMap((line) =>
                line.properties.evidence.flatMap((claim) => (claim.kind === facts.kind ? (claim.source ?? []) : [])),
            ),
            // What shows that the service rode them is its record's to say.
            ...records.services.filter((service) => service.id === id).flatMap((service) => sourcesOf(service)),
            ...dated.map(({ entry }) => entry.source),
        ]);
        const events = dated
            .toSorted((a, b) => a.entry.date.localeCompare(b.entry.date))
            .map(({ what, entry }) => ({
                what,
                change: entry.from !== undefined,
                did: didOf(what, entry, mixed),
                part: entry.part,
                whole: WHOLE.has(entry.part),
                date: entry.date,
                when: inWords(entry.date, entry.when),
                cited: sources.sources[entry.source]?.title,
                link: entry.url ?? sources.sources[entry.source]?.url,
            }));
        // A tram service with a number is a route, and one with none a line.
        const kind = facts.no === undefined ? 'line' : 'route';
        return [
            {
                id,
                route: facts.no ?? '',
                kind: facts.kind === 'tram' ? kind : 'train',
                // A company of the 1911 map that merged into another the year after: say the year.
                company: LASTING.has(facts.company) ? `The ${facts.company}` : `${facts.company}, in 1911`,
                operator: facts.company,
                lit: { ids: [id] },
                slug: content.slug,
                heading: headingOf(facts, content.title),
                title: content.title,
                towns,
                otherNames: content['other names'] ?? [],
                history: content.history ?? [],
                drawn: held.drawn ?? 'all',
                caveat: held.caveat,
                events,
                span: spanOf(events),
                ends: endsOf(held),
                metres: Math.round(lines.reduce((sum, line) => sum + lengthOf(line), 0)),
                streets,
                met: met(id),
                ...busesOf(id, overlaps),
                frame,
                labels: frame === undefined ? [] : labelsOf(lines, stretches, frame),
                sources: Object.entries(sources.sources)
                    .filter(([source]) => cited.has(source))
                    .map(([, source]): Source => source)
                    .toSorted((a, b) => (a.temporal ?? '').localeCompare(b.temporal ?? '')),
                // A source the dates or the lines already cite is listed once.
                storySources: (content.sources ?? []).filter((source) =>
                    Object.entries(sources.sources).every(([key, kept]) => !cited.has(key) || kept.url !== source.url),
                ),
            },
        ];
    });
}
