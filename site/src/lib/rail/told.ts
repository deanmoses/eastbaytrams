// What a page takes of a service: its number and name, its page's own words, the order of the streets it rode, where
// it really ended, and when its rails opened and closed. All of it is worked out from the records under data/rail/,
// the claims under data/evidence/claims/ and the built map file. It reads no file itself: the build hands it the
// three, and a test does the same from disk through read-records.ts.
import type { Claim } from '../../built/schemas/claim.d.ts';
import type { NetworkMap, TrackHere } from '../../built/schemas/network-map.d.ts';
import type { Paragraph } from '../../built/schemas/service.d.ts';
import { spelledOut } from '../words.ts';
import { calledOf, order, plain, readAs, spanOf, tracksOf } from './records.ts';
import { leastSure, unsureOf } from './sure.ts';
import type { Unsure } from './sure.ts';
import type { Records, Service, Track } from './records.ts';

export type { Claim } from '../../built/schemas/claim.d.ts';

/** How a date is to be read where the source does not give it outright: no later than, no earlier than, or about. */
type Read = 'by' | 'after' | 'about';

/** What ran when a line opened. A street that had horse cars and then electric ones has a date for each. */
type Power = NonNullable<NonNullable<Track['use']>[number]['power']>;

/** When a service, or a part of it, opened or closed. */
export interface Dated {
    /** The part of the service the date holds for, in words. `the whole route` or `the whole line` where it is all. */
    part: string;
    /** A year, a year and month, or a day: `1905`, `1909-03`, `1891-05-12`. */
    date: string;
    when?: Read;
    /** On an opening only: what ran, where the record says. */
    as?: Power;
    /** On an opening that changed the cars on rails already there: what ran before. */
    from?: Power;
    /** Every claim the date rests on, by id, on every track it is the date of. None where the date is a guess. */
    claims: string[];
    /** Every claim that gives another date, by id. */
    against: string[];
}

/** A name the service had at another time. */
export interface OtherName {
    name: string;
    /** The month it began, as `1934-11`, where known. */
    from?: string;
}

/** What a service's page says that is written for a reader: the `page` of its record, and its other names. */
interface PageWords {
    /** The page's address under the service pages' folder. */
    slug: string;
    /** The service's name, every word spelled out. One with no name is called by its street or place. */
    title: string;
    /** The photograph that leads the page, by its id in data/rail/photos/, picked by hand. */
    photo?: string;
    otherNames: OtherName[];
    /** The service's story, a paragraph to an entry. */
    story: Paragraph[];
    /** What of the service is not held or not certain, in one to three plain sentences for a visitor. */
    caveat?: Paragraph;
}

/** What a page takes of a service. */
export interface Told {
    /** Its permanent id, such as `key-24`, which every file joins on. */
    id: string;
    /** Its number, or letters where it had those. A service known only from its rails has none. */
    no?: string;
    name: string;
    /** Its page's own words. A service with none has no page. */
    page?: PageWords;
    /** Whether the whole of it is drawn: `part` where a run goes on past an end, or its routing lacks something. */
    drawn: 'all' | 'part';
    opened: Dated[];
    closed: Dated[];
    /** The streets it stopped running on while it went on elsewhere, each with the day: a later routing lacks them. */
    left: Dated[];
    /** Where it really ended, by the name of today in that town. An end it only carries on from is left out. */
    ends: string[];
    /** The streets it rode, in order, one list to a run. */
    runs: string[][];
    /** What each street it rode is known from, by the street's name of today. */
    known: Record<string, Known>;
}

/** What shows rails in a street where a service rode them, and the service on them. */
interface Known {
    /** The claims, by id: those that show the service there, then those the rails rest on where it rode them. */
    claims: string[];
    /** Where no source names the street outright for the rails, on some stretch the service rode. */
    rails?: Unsure;
    /** Where a leg of the service has a basis of its own that names no source for the street outright. */
    rode?: Unsure;
}

type Use = NonNullable<Track['use']>[number];

/** A dated fact of a track and what it says: an opening or a closing of part of it. */
interface Happened {
    what: 'opened' | 'closed';
    track: string;
    /** The date as the record writes it, with `about`, `by` or `after` before it where it has one. */
    written: string;
    as: Power | undefined;
    from: Power | undefined;
    part: string;
    /** Whether it holds wherever the service rode the track. */
    throughout: boolean;
    /** The claims the date rests on, by id. */
    claims: string[];
    /** The claims that give another date, by id. */
    against: string[];
}

const LIST = new Intl.ListFormat('en-US');

/** Whether a `use` of the map file is this `use` of the record: the same power and the same days. */
function isUse(here: NonNullable<TrackHere['use']>[number], use: Use): boolean {
    if ('on' in here.when || 'on' in use.when) return false;
    const { from, to } = spanOf(use.when);
    return here.power === use.power && here.when.from === from && here.when.to === to;
}

/**
 * The entries of a track's `use` that are of a service's own cars: those that name it, or where none does, those that
 * name no service.
 */
function usesOf(service: string, track: Track): Use[] {
    const uses = track.use ?? [];
    const own = uses.filter((use) => use.services?.includes(service) === true);
    return own.length > 0 ? own : uses.filter((use) => use.services === undefined);
}

/**
 * What the pages take of every service, in the order of the records. `claims` is every claim of
 * data/evidence/claims/, of which a date's source and link are read.
 */
export function toldOf(records: Records, map: NetworkMap, claims: Claim[]): Told[] {
    const trackOf = new Map(records.tracks.map((track) => [track.id, track]));
    const claimOf = new Map(claims.map((claim) => [claim.id, claim]));
    // Each track as the map file has it, stretch by stretch.
    const laid = new Map<string, TrackHere[]>();
    // What a cross street a service ended at is called today in the town of that end, by service and cross street.
    const endCalled = new Map<string, string>();
    for (const feature of map.features) {
        if ('end' in feature.properties) {
            const { end, called, services = [] } = feature.properties;
            if (called !== undefined) for (const id of services) endCalled.set(`${id} ${end}`, called);
        }
        if (!('tracks' in feature.properties)) continue;
        for (const here of feature.properties.tracks ?? []) {
            if (typeof here !== 'string') laid.set(here.id, [...(laid.get(here.id) ?? []), here]);
        }
    }

    /** Whether the service rode a track from end to end: every stretch of the map file with the track has it. */
    const rodeAll = (service: string, track: Track): boolean =>
        (laid.get(track.id) ?? []).every((here) => here.services.some((riding) => riding.id === service));

    /**
     * Whether a track's dated fact holds where the service rode the track. A part told only in words is placed
     * nowhere, so it counts only for a service that rode the whole track.
     */
    const rode = (service: string, track: Track, use: Use): boolean => {
        if (use.between === undefined) return use.part === undefined || rodeAll(service, track);
        return (laid.get(track.id) ?? []).some(
            (here) =>
                here.services.some((riding) => riding.id === service) &&
                (here.use ?? []).some((held) => isUse(held, use)),
        );
    };

    /**
     * Whether a track's dated fact holds on all of the track that the service rode: it is of the whole track, or
     * every stretch of the map file that has the service on the track has it. A part told only in words is a part.
     */
    const throughout = (service: string, track: Track, use: Use): boolean =>
        use.between === undefined
            ? use.part === undefined
            : (laid.get(track.id) ?? [])
                  .filter((here) => here.services.some((riding) => riding.id === service))
                  .every((here) => (here.use ?? []).some((held) => isUse(held, use)));

    /** Whether two dated facts of one track hold on some of the same rails. */
    const overlap = (track: Track, a: Use, b: Use): boolean =>
        a.between === undefined ||
        b.between === undefined ||
        (laid.get(track.id) ?? []).some(
            (here) =>
                (here.use ?? []).some((held) => isUse(held, a)) && (here.use ?? []).some((held) => isUse(held, b)),
        );

    /** What ran before an opening: the power of the latest earlier one of `uses` of another power on the same rails. */
    function before(track: Track, uses: Use[], use: Use): Power | undefined {
        const { from } = spanOf(use.when);
        if (from === undefined || use.power === undefined) return undefined;
        return uses
            .flatMap((other) => {
                const began = spanOf(other.when).from;
                const earlier =
                    other !== use &&
                    other.power !== undefined &&
                    other.power !== use.power &&
                    began !== undefined &&
                    order(plain(began), plain(from)) < 0 &&
                    overlap(track, use, other);
                return earlier ? [{ began: plain(began), power: other.power }] : [];
            })
            .toSorted((a, b) => a.began.localeCompare(b.began))
            .at(-1)?.power;
    }

    /** The part of a track a dated fact holds for, in words. */
    function partOf(track: Track, use: Use): string {
        if (use.part !== undefined) return use.part;
        const { name } = track;
        const [from, to] = use.between ?? [];
        return from === undefined || to === undefined ? name : `${name}, from ${spelledOut(from)} to ${spelledOut(to)}`;
    }

    /** The openings and closings of the rails a service rode, where it rode them. */
    function happenedOn(service: Service): Happened[] {
        return tracksOf(service).flatMap((id) => {
            const track = trackOf.get(id);
            if (track === undefined) return [];
            const uses = usesOf(service.id, track);
            return uses
                .filter((use) => rode(service.id, track, use))
                .flatMap((use): Happened[] => {
                    if ('on' in use.when) return [];
                    const { from, to } = use.when;
                    const part = partOf(track, use);
                    const all = throughout(service.id, track, use);
                    return [
                        ...(from === undefined
                            ? []
                            : [
                                  {
                                      what: 'opened' as const,
                                      track: id,
                                      written: from.date,
                                      as: use.power,
                                      from: before(track, uses, use),
                                      part,
                                      throughout: all,
                                      claims: from.basis?.claims ?? [],
                                      against: from.basis?.against ?? [],
                                  },
                              ]),
                        ...(to === undefined
                            ? []
                            : [
                                  {
                                      what: 'closed' as const,
                                      track: id,
                                      written: to.date,
                                      as: undefined,
                                      from: undefined,
                                      part,
                                      throughout: all,
                                      claims: to.basis?.claims ?? [],
                                      against: to.basis?.against ?? [],
                                  },
                              ]),
                    ];
                });
        });
    }

    const piers = new Set((map.piers ?? []).map((pier) => pier.name));

    /** A date with its source, as a page takes it. */
    const dated = (
        part: string,
        written: string,
        rests: string[],
        against: string[],
        as?: Power,
        from?: Power,
    ): Dated => {
        const read = readAs(written);
        return {
            part,
            date: plain(written),
            ...(read === undefined ? {} : { when: read }),
            ...(as === undefined ? {} : { as }),
            ...(from === undefined ? {} : { from }),
            claims: [...new Set(rests)],
            against: [...new Set(against)],
        };
    };

    /**
     * The tracks a service stopped riding while it went on elsewhere, each with the day: those of its earlier routings
     * that a later routing, with a first day, no longer has. What the rails did after that day was not the service's.
     */
    function leftOf(service: Service): Map<string, { date: string; claims: string[] }> {
        const left = new Map<string, { date: string; claims: string[] }>();
        const ridden = new Set<string>();
        for (const routing of service.routings ?? []) {
            const now = new Set(routing.runs.flatMap((run) => run.legs.map((leg) => leg.track)));
            const from = routing.when !== undefined && 'from' in routing.when ? routing.when.from : undefined;
            if (from !== undefined) {
                for (const track of ridden) {
                    if (!now.has(track) && !left.has(track)) {
                        left.set(track, { date: from.date, claims: from.basis?.claims ?? [] });
                    }
                }
            }
            for (const track of now) ridden.add(track);
        }
        return left;
    }

    /**
     * The days a service left streets it had ridden, the streets of each day together. A street whose rails closed
     * that day is told as the closing, and not again here.
     */
    function leavingsOf(service: Service): Dated[] {
        const closings = happenedOn(service).filter((one) => one.what === 'closed');
        const left = [...leftOf(service)].filter(([track, one]) =>
            closings.every((closing) => !(closing.track === track && plain(closing.written) === plain(one.date))),
        );
        return [...new Set(left.map(([, one]) => one.date))].map((date) => {
            const then = left.filter(([, one]) => one.date === date);
            const names = then.flatMap(([track]) => trackOf.get(track)?.name ?? []);
            return dated(
                LIST.format([...new Set(names)]),
                date,
                then.flatMap(([, one]) => one.claims),
                [],
            );
        });
    }

    /** A service's openings or closings: those of its rails, each once, and its own first or last day. */
    function datesOf(service: Service, what: Happened['what'], whole: string): Dated[] {
        const life = service.when !== undefined && 'on' in service.when ? undefined : service.when;
        const last = life?.to?.date;
        const ridden = tracksOf(service);
        const began = life?.from?.date;
        const onRails = happenedOn(service).filter((one) => one.what === what);
        // What happened before the service's first day or after its last was other services' doing on the same rails.
        // So was what happened on a street after the service had left it.
        const gone = leftOf(service);
        const happened = onRails.filter((one) => {
            const after = gone.get(one.track)?.date;
            return (
                (began === undefined || order(plain(one.written), plain(began)) >= 0) &&
                (last === undefined || order(plain(one.written), plain(last)) <= 0) &&
                (after === undefined || order(plain(one.written), plain(after)) <= 0)
            );
        });
        const keyOf = (one: Happened): string => `${one.written}|${one.as ?? ''}`;
        const together = [...new Set(happened.map((one) => keyOf(one)))].map((key) => {
            const same = happened.filter((one) => keyOf(one) === key);
            const [first] = same;
            // The whole of it, where it holds on every track the service rode and all along each.
            const onEvery = ridden.every((track) => same.some((one) => one.track === track && one.throughout));
            const parts = [...new Set(same.map((one) => one.part))];
            return dated(
                onEvery ? whole : LIST.format(parts),
                first?.written ?? '',
                same.flatMap((one) => one.claims),
                same.flatMap((one) => one.against),
                first?.as,
                same.find((one) => one.from !== undefined)?.from,
            );
        });
        const own = what === 'opened' ? life?.from : life?.to;
        const told = own !== undefined && together.some((one) => one.date === plain(own.date));
        // A line to a ferry pier shared the way there with others, on tracks whose days are not the line's own. The
        // day the line itself began is then the day of all of it. Where the pier's own first day is held, each part's
        // opening is told as it is.
        const day = own === undefined ? undefined : together.find((one) => one.date === plain(own.date));
        const toPier = ridden.filter((track) => piers.has(trackOf.get(track)?.street ?? ''));
        const pierOpened = what === 'opened' && onRails.some((one) => toPier.includes(one.track));
        if (what === 'opened' && day !== undefined && toPier.length > 0 && !pierOpened && together.length === 1) {
            day.part = whole;
        }
        // On its last day all of a service ended but what had closed before, whichever of its rails have a day held.
        const closedBefore = what === 'closed' && (together.some((one) => one !== day) || gone.size > 0);
        const left = closedBefore ? whole.replace('whole', 'rest of the') : whole;
        if (what === 'closed' && day !== undefined) day.part = left;
        return [
            ...together,
            ...(own === undefined || told
                ? []
                : [dated(left, own.date, own.basis?.claims ?? [], own.basis?.against ?? [])]),
        ];
    }

    /**
     * The streets of a stub's tracks, in the order listed, as one run, and the ends only one of its tracks has. An end
     * named by the street of another of its tracks is where the two meet, and no end.
     */
    function stubOf(service: Service): Pick<Told, 'ends' | 'runs'> {
        const known = (service.stub?.tracks ?? []).flatMap((entry) => {
            const track = trackOf.get(entry.track);
            return track === undefined ? [] : [{ track, ends: entry.between ?? [track.from, track.to] }];
        });
        const ends = known.flatMap((entry) => entry.ends);
        const goesOn = new Set(known.flatMap((entry) => (entry.track['goes on'] ?? []).map((end) => end.at)));
        const streets = known.map((entry) => entry.track.street);
        return {
            ends: ends.filter(
                (end) => ends.indexOf(end) === ends.lastIndexOf(end) && !goesOn.has(end) && !streets.includes(end),
            ),
            runs: known.length === 0 ? [] : [streets.filter((street, at) => street !== streets[at - 1])],
        };
    }

    /** The streets of each run of each routing, and each run's two ends, apart from those it goes on from. */
    function pathOf(service: Service): Pick<Told, 'ends' | 'runs'> {
        const runs = (service.routings ?? []).flatMap((routing) => routing.runs);
        return {
            ends: [
                ...new Set(
                    runs.flatMap((run) => {
                        const goesOn = new Set((run['goes on'] ?? []).map((end) => end.at));
                        return [run.legs[0]?.between[0], run.legs.at(-1)?.between[1]].flatMap((end) =>
                            end === undefined || goesOn.has(end) ? [] : [end],
                        );
                    }),
                ),
            ],
            runs: runs.map((run) => {
                const streets = run.legs.flatMap((leg) => trackOf.get(leg.track)?.street ?? []);
                return streets.filter((street, at) => street !== streets[at - 1]);
            }),
        };
    }

    // How sure the map file is of a stretch of rails: by the best of what it rests on there.
    const WORSE = { read: undefined, inferred: 'inferred', guessed: 'guessed' } as const;
    const best = (here: TrackHere): Unsure | undefined => {
        const sure = new Set(here.evidence.map((evidence) => evidence.certainty));
        if (sure.has('read')) return WORSE.read;
        return sure.has('inferred') ? WORSE.inferred : WORSE.guessed;
    };

    /** What each street a service rode is known from: its legs' own bases, and the rails' where it rode them. */
    function knownOf(service: Service): Record<string, Known> {
        const known: Record<string, Known> = {};
        const legs = (service.routings ?? []).flatMap((routing) => routing.runs.flatMap((run) => run.legs));
        for (const id of tracksOf(service)) {
            const track = trackOf.get(id);
            if (track === undefined) continue;
            const own = legs.flatMap((leg) => (leg.track === id && leg.basis !== undefined ? [leg.basis] : []));
            const under = (laid.get(id) ?? []).filter((here) => here.services.some((one) => one.id === service.id));
            const already = known[track.street];
            const rails = leastSure([already?.rails, ...under.map((here) => best(here))]);
            const ridden = leastSure([already?.rode, ...own.map((basis) => unsureOf(basis, claimOf))]);
            known[track.street] = {
                claims: [
                    ...new Set([
                        ...(already?.claims ?? []),
                        ...own.flatMap((basis) => basis.claims ?? []),
                        ...under.flatMap((here) => here.evidence.flatMap((evidence) => evidence.claims ?? [])),
                    ]),
                ],
                ...(rails === undefined ? {} : { rails }),
                ...(ridden === undefined ? {} : { rode: ridden }),
            };
        }
        return known;
    }

    return records.services.map((service): Told => {
        const called = calledOf(records, service);
        const whole = called.number === undefined ? 'the whole line' : 'the whole route';
        const { page } = service;
        const path = service.stub === undefined ? pathOf(service) : stubOf(service);
        const partly = (service.routings ?? []).some(
            (routing) => routing.incomplete !== undefined || routing.runs.some((run) => run['goes on'] !== undefined),
        );
        return {
            id: service.id,
            ...(called.number === undefined ? {} : { no: called.number }),
            name: called.name,
            ...(page === undefined
                ? {}
                : {
                      page: {
                          slug: page.slug,
                          title: page.title,
                          ...(page.photo === undefined ? {} : { photo: page.photo }),
                          otherNames: (service.names ?? []).slice(1).flatMap((other): OtherName[] => {
                              const name = other.name ?? other.number;
                              const { from } = spanOf(other.when);
                              return name === undefined
                                  ? []
                                  : [{ name, ...(from === undefined ? {} : { from: plain(from) }) }];
                          }),
                          story: page.story ?? [],
                          ...(page.caveat === undefined ? {} : { caveat: page.caveat }),
                      },
                  }),
            drawn: partly ? 'part' : 'all',
            opened: datesOf(service, 'opened', whole),
            closed: datesOf(service, 'closed', whole),
            left: leavingsOf(service),
            ...path,
            ends: path.ends.map((end) => endCalled.get(`${service.id} ${end}`) ?? end),
            known: knownOf(service),
        };
    });
}
