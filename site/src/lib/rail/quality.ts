// The known weak spots of the historic network's data, worked out from the records under data/rail/, the claims under
// data/evidence/claims/ and the built map file: what is a guess, what is missing, what has no day, and what a source
// disputes or nobody read. /dev/quality shows them. Nothing here is a list written by hand: a weak spot goes when its
// record is mended. It reads no file itself: the build hands it the records, and a test does the same from disk.
// What no record can hold, such as a line nobody has found, is in docs/research/open-questions.md and
// docs/research/missing-lines.md.
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';
import { inMiles, inWords, spelledOut } from '../words.ts';
import { calledOf, companyOf, plain, tracksOf } from './records.ts';
import type { Company, Records, Service, Track } from './records.ts';
import type { Claim } from './told.ts';

/** Something named in words a reader knows, with where to read more of it. */
export interface Named {
    text: string;
    /** A service's page, by its address under the service pages' folder. */
    slug?: string;
    /** A page of another site: where a claim can be checked. */
    url?: string;
}

/** Things under a label. */
interface Riders {
    label: string;
    named: Named[];
}

/** One weak spot. */
interface Item {
    /** The service, track or claim it is about. */
    subject: Named;
    /** The part of it, or the fact about it, that is weak. */
    where?: string;
    /** What the record says of it, in the record's own words, a sentence or two to an entry. */
    says: string[];
    /** Other things it touches, under a label: the services that rode a track, the facts that rest on a claim. */
    riders?: Riders;
}

/** One kind of weak spot, with every case of it. */
export interface Section {
    /** A short name for the page's own links. */
    id: string;
    title: string;
    /** What the kind is, in plain words, and how large it is where a count of items does not say. */
    about: string;
    items: Item[];
    /** Held where the items are numbered, as the rings on a map of them are. */
    numbered?: true;
}

/** Kinds of weak spot that answer one question. */
export interface Group {
    title: string;
    sections: Section[];
}

/** Why a fact is held, as every record writes it. */
interface Basis {
    claims?: string[];
    against?: string[];
    reasoning?: string;
    inferred?: true;
}

interface Moment {
    date: string;
    basis?: Basis;
}

type When = { on: Moment } | { from?: Moment; to?: Moment };

/** A fact of a record that has a basis of its own. */
interface Fact {
    subject: Named;
    /** The services that rode a track, where the fact is a track's. */
    riders: Named[];
    /** What the fact says, as the end of "we hold ...": `its first day, May 12, 1891`. */
    what: string;
    /** What kind of thing it says, for the kinds that are told apart. */
    kind: 'rails' | 'path' | 'end' | 'day' | 'name' | 'company' | 'other';
    basis: Basis;
}

/** How a fact was come by: read in a source, fitted to a line a source does not name, or guessed. */
type Grade = 'read' | 'fit' | 'guess';

const LIST = new Intl.ListFormat('en-US');
const METRES_PER_DEGREE = 111_320;
const SQUASH = Math.cos((37.8 * Math.PI) / 180);
// A length of track shorter than this, in metres, is a corner's width and no part of a track.
const SLIVER = 15;

/** The length of a line, in metres. */
function lengthOf(points: number[][]): number {
    let metres = 0;
    for (const [at, point] of points.entries()) {
        const before = points[at - 1];
        if (before === undefined) continue;
        const x = (point[0] ?? 0) - (before[0] ?? 0);
        const y = (point[1] ?? 0) - (before[1] ?? 0);
        metres += Math.hypot(x * SQUASH * METRES_PER_DEGREE, y * METRES_PER_DEGREE);
    }
    return metres;
}

/** A date as a record writes it, in words: `about 1891-05-12` is about May 12, 1891. */
function dayOf(written: string): string {
    const word = written.includes(' ') ? written.slice(0, written.indexOf(' ')) : undefined;
    return inWords(plain(written), word === 'by' || word === 'after' || word === 'about' ? word : undefined);
}

/** Two cross streets in words: `from Broadway to Bancroft Way`. */
const span = (between: readonly string[]): string =>
    `from ${spelledOut(between[0] ?? '')} to ${spelledOut(between[1] ?? '')}`;

/** Whether a span holds a first day, or a last one. */
const has = (when: When, which: 'first' | 'last'): boolean =>
    !('on' in when) && (which === 'first' ? when.from : when.to) !== undefined;

/** A sentence that ends as one. */
const sentence = (words: string): string => (/[.!?]$/v.test(words) ? words : `${words}.`);

/**
 * The known weak spots of the records, in groups. `map` is the built map file, of which the lengths and the days
 * that hold on each stretch are read, and `titles` gives each source's title by its id.
 */
export function qualityOf(records: Records, map: NetworkMap, claims: Claim[], titles: Record<string, string>): Group[] {
    const claimOf = new Map(claims.map((claim) => [claim.id, claim]));
    const trackOf = new Map(records.tracks.map((one) => [one.id, one]));
    const companyName = (id: string): string => records.companies.find((company) => company.id === id)?.name ?? id;
    const titleOf = (source: string): string => titles[source] ?? source;

    /** A track's street in words. */
    const streetOf = (one: Track): string => one.name ?? spelledOut(one.street);

    /** A service in words: its number and name, or its name and what it was. */
    function service(one: Service): Named {
        const called = calledOf(records, one);
        // A service with no name is called by its rails, and rails with no name by their street.
        const rode = tracksOf(one).flatMap((id) => trackOf.get(id) ?? []);
        const name = called.name === '' ? LIST.format([...new Set(rode.map((each) => streetOf(each)))]) : called.name;
        let text = `${name} tram line`;
        if (called.number !== undefined) text = `Route ${called.number}, ${name}`;
        else if (one.type === 'train') {
            // The company as the public called it when the train is first known, as the pages name it.
            const company = one.operators?.[0] === undefined ? '' : `${companyOf(records, one)} `;
            text = `${name}, a ${company}train`;
        }
        return { text, ...(one.page === undefined ? {} : { slug: one.page.slug }) };
    }

    /** A track in words: its street, its two ends and whose rails they were. */
    function track(one: Track): Named {
        const owner = one.owners?.[0]?.company;
        const town = one.town === undefined ? '' : ` in ${one.town}`;
        const whose = owner === undefined ? '' : ` (${companyName(owner)} rails)`;
        return { text: `${streetOf(one)}${town}, ${span([one.from, one.to])}${whose}` };
    }

    /** The services that rode each track. */
    const riders = new Map<string, Named[]>();
    for (const one of records.services) {
        for (const id of tracksOf(one)) riders.set(id, [...(riders.get(id) ?? []), service(one)]);
    }
    const ridden = (one: Track): { riders?: Riders } => {
        const named = riders.get(one.id) ?? [];
        return named.length === 0 ? {} : { riders: { label: 'Ridden by', named } };
    };

    function gradeOf(basis: Basis | undefined): Grade {
        const cited = basis?.claims ?? [];
        if (cited.length === 0) return 'guess';
        const named = cited.some((id) => basis?.inferred !== true && claimOf.get(id)?.unnamed !== true);
        return named ? 'read' : 'fit';
    }

    // Each track as the map file has it: the length of each stretch, what the rails rest on there and their days.
    interface Laid {
        metres: number;
        /** The claims the rails rest on there, as one text. */
        rests: string;
        grade: Grade;
        first: boolean;
        last: boolean;
    }
    const laid = new Map<string, Laid[]>();
    for (const feature of map.features) {
        if (!('tracks' in feature.properties) || feature.geometry.type !== 'LineString') continue;
        const metres = lengthOf(feature.geometry.coordinates);
        for (const here of feature.properties.tracks ?? []) {
            if (typeof here === 'string') continue;
            const bases = new Set(here.evidence.map((evidence) => evidence.basis));
            let grade: Grade = 'guess';
            if (bases.has('read')) grade = 'read';
            else if (bases.has('inferred')) grade = 'fit';
            const use = here.use ?? [];
            laid.set(here.id, [
                ...(laid.get(here.id) ?? []),
                {
                    metres,
                    rests: here.evidence
                        .flatMap((evidence) => evidence.claims ?? [])
                        .toSorted()
                        .join(' '),
                    grade,
                    first: use.some((held) => 'from' in held.when),
                    last: use.some((held) => 'to' in held.when),
                },
            ]);
        }
    }
    const everyStretch = [...laid.values()].flat();
    const metresOf = (stretches: Laid[]): number => stretches.reduce((sum, stretch) => sum + stretch.metres, 0);
    const drawn = metresOf(everyStretch);
    const share = (grade: Grade): string =>
        `About ${inMiles(metresOf(everyStretch.filter((stretch) => stretch.grade === grade)))} of the ` +
        `${inMiles(drawn)} miles of track drawn.`;

    // Where rails lay: a track's own basis, and each part of it that rests on other grounds.
    function rails(grade: Grade): Item[] {
        return records.tracks.flatMap((one) => {
            const stretches = one.stretches ?? [];
            const parts: { basis: Basis; where: string }[] = [
                { basis: one.basis, where: stretches.length === 0 ? 'the whole of it' : 'the rest of it' },
                ...stretches.map((entry) => ({ basis: entry.basis, where: span(entry.between) })),
            ];
            const here = laid.get(one.id);
            return (
                parts
                    .filter((part) => gradeOf(part.basis) === grade)
                    // A track's own basis covers no rails where its parts cover every stretch the map has of it.
                    .filter((part) => {
                        const rests = (part.basis.claims ?? []).toSorted().join(' ');
                        return here === undefined || here.some((stretch) => stretch.rests === rests);
                    })
                    .map((part) => ({
                        subject: track(one),
                        where: part.where,
                        says: part.basis.reasoning === undefined ? [] : [part.basis.reasoning],
                        ...ridden(one),
                    }))
            );
        });
    }

    // Where a service ran: each leg rests on its own basis, else on its run's.
    function paths(grade: Grade): Item[] {
        return records.services.flatMap((one) =>
            (one.routings ?? []).flatMap((routing) =>
                routing.runs.flatMap((run) =>
                    run.legs.flatMap((leg): Item[] => {
                        const basis: Basis | undefined = leg.basis ?? run.basis;
                        const rode = trackOf.get(leg.track);
                        if (gradeOf(basis) !== grade || rode === undefined) return [];
                        return [
                            {
                                subject: service(one),
                                where: `on ${streetOf(rode)}, ${span(leg.between)}`,
                                says: basis?.reasoning === undefined ? [] : [basis.reasoning],
                            },
                        ];
                    }),
                ),
            ),
        );
    }

    const incomplete = records.services.flatMap((one) =>
        (one.routings ?? []).flatMap((routing): Item[] => {
            if (routing.incomplete === undefined) return [];
            const { reasoning } = routing.incomplete.basis;
            return [{ subject: service(one), says: reasoning === undefined ? [] : [reasoning] }];
        }),
    );

    const stubs = records.services.flatMap((one): Item[] => {
        if (one.stub === undefined) return [];
        const streets = one.stub.tracks.flatMap((known) => {
            const rode = trackOf.get(known.track);
            if (rode === undefined) return [];
            return [`${streetOf(rode)}, ${span(known.between ?? [rode.from, rode.to])}`];
        });
        return [{ subject: service(one), where: `the rails on ${LIST.format(streets)}`, says: [] }];
    });

    // Ends that are no real end: of a service's run, and of a track.
    const onward = [
        ...records.services.flatMap((one) =>
            (one.routings ?? []).flatMap((routing) =>
                routing.runs.flatMap((run) =>
                    (run['goes on'] ?? []).map((end) => ({ end, item: { subject: service(one) } })),
                ),
            ),
        ),
        ...records.tracks.flatMap((one) =>
            (one['goes on'] ?? []).map((end) => ({ end, item: { subject: track(one), ...ridden(one) } })),
        ),
    ];
    const goesOn = (known: boolean): Item[] =>
        onward
            .filter(({ end }) => (end.where !== undefined) === known)
            .map(({ end, item }) => ({
                ...item,
                where: `at ${spelledOut(end.at)}`,
                says: end.where === undefined ? [] : [end.where],
            }));
    const unsourcedEnds = onward.filter(({ end }) => gradeOf(end.basis) === 'guess').length;

    // The days cars ran, stretch by stretch of the map file.
    function noDay(which: 'first' | 'last'): Item[] {
        return records.tracks.flatMap((one): Item[] => {
            const here = laid.get(one.id) ?? [];
            const whole = metresOf(here);
            const lacking = metresOf(here.filter((stretch) => !stretch[which]));
            const none = (one.use ?? []).every((use) => !has(use.when, which));
            if (here.length === 0 ? !none : lacking < SLIVER) return [];
            const inWordsOnly = (one.use ?? []).some((use) => use.part !== undefined && has(use.when, which));
            return [
                {
                    subject: track(one),
                    where:
                        here.length === 0 || whole - lacking < SLIVER
                            ? 'the whole of it'
                            : `${inMiles(lacking)} of its ${inMiles(whole)} miles`,
                    says: inWordsOnly
                        ? [`A ${which} day is told in words for part of it, and is not placed on the map.`]
                        : [],
                    ...ridden(one),
                },
            ];
        });
    }

    const inWordsOnly = records.tracks.flatMap((one) =>
        (one.use ?? []).flatMap((use): Item[] => {
            if (use.part === undefined || use.between !== undefined) return [];
            const when: When = use.when;
            const cars = use.power === undefined ? 'cars' : `${use.power} cars`;
            const days =
                'on' in when
                    ? []
                    : [
                          ...(when.from === undefined ? [] : [{ moment: when.from, words: `First day of ${cars}` }]),
                          ...(when.to === undefined ? [] : [{ moment: when.to, words: `Last day of ${cars}` }]),
                      ];
            return [
                {
                    subject: track(one),
                    where: use.part,
                    says: days.flatMap(({ moment, words }) => [
                        `${words}: ${dayOf(moment.date)}.`,
                        ...(moment.basis?.reasoning === undefined ? [] : [moment.basis.reasoning]),
                    ]),
                    ...ridden(one),
                },
            ];
        }),
    );

    // Every fact with a basis of its own, to find those a source disputes and those that rest on a weak reading.
    const facts: Fact[] = [];
    const days = (when: When | undefined, subject: Named, named: Named[], of: string): void => {
        if (when === undefined) return;
        const moments =
            'on' in when
                ? [{ moment: when.on, words: `the day ${of} is known on` }]
                : [
                      { moment: when.from, words: `the first day of ${of}` },
                      { moment: when.to, words: `the last day of ${of}` },
                  ];
        for (const { moment, words } of moments) {
            if (moment?.basis === undefined) continue;
            facts.push({
                subject,
                riders: named,
                what: `${words}, ${dayOf(moment.date)}`,
                kind: 'day',
                basis: moment.basis,
            });
        }
    };
    for (const one of records.services) {
        const subject = service(one);
        const add = (what: string, kind: Fact['kind'], basis: Basis | undefined): void => {
            if (basis !== undefined) facts.push({ subject, riders: [], what, kind, basis });
        };
        days(one.when, subject, [], 'the service');
        for (const name of one.names ?? []) {
            const words = [name.number === undefined ? [] : [`the number ${name.number}`], name.name ?? []].flat();
            add(`its name, ${words.join(' ')}`, 'name', name.basis);
            days(name.when, subject, [], 'that name');
        }
        for (const operator of one.operators ?? []) {
            add(`that ${companyName(operator.company)} ran it`, 'company', operator.basis);
            days(operator.when, subject, [], `${companyName(operator.company)} running it`);
        }
        for (const routing of one.routings ?? []) {
            days(routing.when, subject, [], 'this path');
            add('what its path lacks', 'other', routing.incomplete?.basis);
            for (const run of routing.runs) {
                add('its path', 'path', run.basis);
                for (const leg of run.legs) {
                    const rode = trackOf.get(leg.track);
                    add(
                        `its path on ${rode === undefined ? leg.track : streetOf(rode)}, ${span(leg.between)}`,
                        'path',
                        leg.basis,
                    );
                }
                for (const end of run['goes on'] ?? []) {
                    add(`that it went on from ${spelledOut(end.at)}`, 'end', end.basis);
                }
            }
        }
        add('that cars ran on its rails', 'other', one.stub?.basis);
    }
    for (const one of records.tracks) {
        const subject = track(one);
        const named = riders.get(one.id) ?? [];
        const add = (what: string, kind: Fact['kind'], basis: Basis): void => {
            facts.push({ subject, riders: named, what, kind, basis });
        };
        add('where its rails lay', 'rails', one.basis);
        for (const entry of one.stretches ?? [])
            add(`where its rails lay, ${span(entry.between)}`, 'rails', entry.basis);
        for (const owner of one.owners ?? []) {
            add(`that ${companyName(owner.company)} owned it`, 'company', owner.basis);
            days(owner.when, subject, named, `${companyName(owner.company)} owning it`);
        }
        for (const use of one.use ?? []) {
            const cars = use.power === undefined ? 'cars' : `${use.power} cars`;
            let place = '';
            if (use.between !== undefined) place = `, ${span(use.between)}`;
            else if (use.part !== undefined) place = ` on ${use.part}`;
            days(use.when, subject, named, `${cars}${place}`);
        }
        for (const end of one['goes on'] ?? [])
            add(`that the rails went on from ${spelledOut(end.at)}`, 'end', end.basis);
    }
    for (const one of records.companies) {
        const subject: Named = { text: one.name };
        days(one.when, subject, [], 'the company');
        for (const basis of basesOf(one))
            facts.push({ subject, riders: [], what: 'a fact of the company', kind: 'company', basis });
    }

    /** What a claim says: our plain statement of it, else the source's own words. */
    const saidBy = (id: string): string => {
        const claim = claimOf.get(id);
        if (claim === undefined) return id;
        const words = claim.statement ?? (claim.quote === undefined ? undefined : `\u{201C}${claim.quote}\u{201D}`);
        return `${titleOf(claim.source)}${words === undefined ? '' : `: ${words}`}`;
    };
    const told = (fact: Fact): Named => ({
        text: `${fact.subject.text}: ${fact.what}`,
        ...(fact.subject.slug === undefined ? {} : { slug: fact.subject.slug }),
    });

    const disputed = facts
        .filter((fact) => fact.basis.against !== undefined)
        .map((fact): Item => ({
            subject: fact.subject,
            where: fact.what,
            says: [
                ...(fact.basis.reasoning === undefined ? [] : [fact.basis.reasoning]),
                ...(fact.basis.against ?? []).map((id) => `Says otherwise: ${sentence(saidBy(id))}`),
            ],
            ...(fact.riders.length === 0 ? {} : { riders: { label: 'Ridden by', named: fact.riders } }),
        }));

    // The facts that rest on each claim.
    const resting = new Map<string, Fact[]>();
    for (const fact of facts) {
        for (const id of fact.basis.claims ?? []) resting.set(id, [...(resting.get(id) ?? []), fact]);
    }
    const READ: Record<string, string> = {
        'not opened': 'not opened: its words were taken from research notes',
        'search snippet': 'seen only as a few words in a search result',
    };
    const unread = claims.flatMap((claim): Item[] => {
        const how = claim.medium === undefined ? undefined : READ[claim.medium];
        const rest = resting.get(claim.id) ?? [];
        if (how === undefined || rest.length === 0) return [];
        const words = claim.statement ?? claim.quote;
        return [
            {
                subject: {
                    text: `${titleOf(claim.source)}${claim.issued === undefined ? '' : `, ${dayOf(claim.issued)}`}`,
                    url: claim.url,
                },
                where: how,
                says: words === undefined ? [] : [words],
                riders: { label: 'Rests on it', named: rest.map((fact) => told(fact)) },
            },
        ];
    });

    // Claims that a fact rests on and that do not say how their source was read, by source.
    const unsaid = new Map<string, number>();
    for (const claim of claims) {
        if (claim.medium !== undefined || !resting.has(claim.id)) continue;
        unsaid.set(claim.source, (unsaid.get(claim.source) ?? 0) + 1);
    }
    const noMedium = [...unsaid].map(([source, count]): Item => ({
        subject: { text: titleOf(source) },
        where: count === 1 ? '1 claim' : `${String(count)} claims`,
        says: [],
    }));

    const unsourced = facts
        .filter((fact) => ['name', 'company', 'day'].includes(fact.kind) && gradeOf(fact.basis) === 'guess')
        .map((fact): Item => ({
            subject: fact.subject,
            where: fact.what,
            says: fact.basis.reasoning === undefined ? [] : [fact.basis.reasoning],
        }));

    return [
        {
            title: 'Where it ran',
            sections: [
                {
                    id: 'rails-guessed',
                    title: 'Rails that are a guess',
                    about: `No source we hold shows rails here. The record has only our reasoning. ${share('guess')}`,
                    items: rails('guess'),
                },
                {
                    id: 'rails-fitted',
                    title: 'Rails fitted to a line on a map',
                    about:
                        'A source draws a line here and does not name the street, or names the street and not this ' +
                        `much of it. Which street, and how far, is our fit. ${share('fit')}`,
                    items: rails('fit'),
                },
                {
                    id: 'paths-guessed',
                    title: 'Parts of a route that are a guess',
                    about: 'Rails lay on these streets, but no source we hold shows this route or line using them.',
                    items: paths('guess'),
                },
                {
                    id: 'paths-fitted',
                    title: 'Parts of a route fitted to a source',
                    about:
                        'A source shows the route or line about here without naming the street, or names the street ' +
                        'and not the cross streets. The rest is our fit.',
                    items: paths('fit'),
                },
                {
                    id: 'incomplete',
                    title: 'Routes missing part of their path',
                    about: 'The record says part of the path is not held, or is held only by assumption.',
                    items: incomplete,
                },
                {
                    id: 'stubs',
                    title: 'Lines known only from their rails',
                    about:
                        'Cars ran on these rails, so some service did. Its number, its name, its days and where else ' +
                        'it went are not known.',
                    items: stubs,
                },
                {
                    id: 'goes-on',
                    title: 'Ends that went on, and where to',
                    about:
                        'The cars or the rails carried on from these ends, along a part that is not drawn. ' +
                        `Of the ${String(onward.length)} ends that went on, in this list and the next, ` +
                        `${String(unsourcedEnds)} name no source.`,
                    items: goesOn(true),
                },
                {
                    id: 'goes-on-unknown',
                    title: 'Ends that went on, with no word of where to',
                    about:
                        'The record says the cars or the rails carried on from these ends and does not say where. ' +
                        'Some are only where one historic line met the next.',
                    items: goesOn(false),
                },
            ],
        },
        {
            title: 'When it ran',
            sections: [
                {
                    id: 'no-first-day',
                    title: 'Rails with no first day',
                    about: 'No day is held for when cars first ran here.',
                    items: noDay('first'),
                },
                {
                    id: 'no-last-day',
                    title: 'Rails with no last day',
                    about: 'No day is held for when cars last ran here.',
                    items: noDay('last'),
                },
                {
                    id: 'in-words',
                    title: 'Days told only in words',
                    about:
                        'A source gives a day for part of a street, and which part is not known. So the day is on ' +
                        'no map and on no route\u{2019}s page, unless the route rode the whole track.',
                    items: inWordsOnly,
                },
            ],
        },
        {
            title: 'What the sources say',
            sections: [
                {
                    id: 'disputed',
                    title: 'Facts a source disputes',
                    about: 'A source gives another day or another street than the one we hold. Each says why we did not follow it.',
                    items: disputed,
                },
                {
                    id: 'unread',
                    title: 'Sources nobody opened',
                    about:
                        'A fact rests on these, and the source itself was not read: its words came from research ' +
                        'notes or from a search result.',
                    items: unread,
                },
                {
                    id: 'no-medium',
                    title: 'Sources with no word on how they were read',
                    about:
                        'A fact rests on claims from these sources, and the claims do not say whether a scan, a ' +
                        'text or only a note was read.',
                    items: noMedium,
                },
                {
                    id: 'unsourced',
                    title: 'Names, companies and days with no source',
                    about: 'A name, who ran or owned something, or a day, held with no source named for it.',
                    items: unsourced,
                },
            ],
        },
    ];
}

/** Every basis in a company's record but those of its own first and last day. */
function basesOf(company: Company): Basis[] {
    const found: Basis[] = [];
    const walk = (value: unknown, key: string): void => {
        if (Array.isArray(value)) for (const entry of value) walk(entry, key);
        else if (typeof value === 'object' && value !== null) {
            if (key === 'basis') found.push(value);
            else for (const [name, held] of Object.entries(value)) walk(held, name);
        }
    };
    for (const [name, held] of Object.entries(company)) if (name !== 'when') walk(held, name);
    return found;
}
