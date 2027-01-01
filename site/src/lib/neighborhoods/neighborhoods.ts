// Joins the records a neighborhood's page is made from into what the page shows. It reads no file itself: built.ts
// hands it their contents, and neighborhoods.test.ts does the same from disk. .claude/rules/site-history-pages.md
// says more.
import type { Neighborhood } from '../../built/schemas/neighborhood.d.ts';
import { plainOf, runsOf } from '../links/links.ts';
import type { Addresses } from '../links/links.ts';
import { frameAround } from '../map/measure.ts';
import type { Frame, Point } from '../map/types.ts';
import { curlyQuotes } from '../quotes.ts';
import { calledOf, kindOf } from '../rail/records.ts';
import type { Records } from '../rail/records.ts';
import type { Claim } from '../rail/told.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import { noteBook } from '../sources/notes.ts';
import type { Note } from '../sources/notes.ts';
import { datedOf, proseOf } from '../sources/prose.ts';
import type { CitedPassage, DatedFact } from '../sources/prose.ts';
import type { TracePage } from '../traces/traces.ts';
import { numbered } from '../words.ts';

export type { Neighborhood } from '../../built/schemas/neighborhood.d.ts';

/**
 * How far a neighborhood's map reaches to each side of its center and above and below, in metres. A neighborhood
 * has no boundary, so the map is the same size for each: a walk of about fifteen minutes to either side.
 */
const REACH = { across: 1350, up: 900 };

/** A line of the neighborhood, as a list names it. */
export interface LineHere {
    id: string;
    /** A numbered tram's number, and the name to stand under it: with no number, the heading. */
    route: string | undefined;
    line: string;
    /** Its page's address. A line with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** Whether no source names the line as the neighborhood's, so that its tie is worked out: the record's `inferred`. */
    inferred: boolean;
}

/** A trace in the neighborhood, with its page's address. */
interface TraceHere {
    id: string;
    slug: string;
    name: string;
    /** Its page's heading: the question. */
    title: string;
    summary: string;
    /** Where it is, where its record says. */
    point: Point | undefined;
}

/** Everything a neighborhood's page shows. */
export interface NeighborhoodPage {
    id: string;
    slug: string;
    name: string;
    /** The page's heading: "Northbrae was tram territory". */
    heading: string;
    /** The towns it is in, the one its center lies in first. */
    towns: string[];
    /** Its center: what it is, as words that can end a sentence, and where. */
    center: { name: string; point: Point };
    /** What the trams or trains made of it, in a sentence or two: its words alone, as a list or a search result shows them. */
    summary: string;
    /** The same words as the page's opening draws them, with their links. They carry no notes. */
    opening: CitedPassage;
    /** The days in its making, oldest first. */
    events: DatedFact[];
    /** Its story, a paragraph to an entry, each as its passages. */
    story: CitedPassage[][];
    /** Its lines, in the order of its record: the trams, and the trains. */
    trams: LineHere[];
    trains: LineHere[];
    /** What the trams or trains left in it, in the order of its record. */
    traces: TraceHere[];
    /** What the map lights up: its lines. */
    lit: { ids: string[] };
    /** The part of the world its map shows, round its center. */
    frame: Frame;
    /** The photograph that leads the page, by its id. */
    photo: string | undefined;
    /** Every note the page cites, in the order it first cites them: its dates, then its story. */
    notes: Note[];
}

/**
 * Every neighborhood's page, in the order of `towns`, the towns north to south, and by name within a town. A
 * neighborhood whose record has no `page` has none. `traces` are the traces' pages. It fails where a record names
 * a town, a service or a trace's page that is not there, a center with no point, or two share an address.
 */
export function neighborhoodPages(
    neighborhoods: Neighborhood[],
    claims: Claim[],
    sources: Sources,
    services: ServicePage[],
    records: Records,
    traces: TracePage[],
    towns: string[],
    links: Addresses,
): NeighborhoodPage[] {
    const claimed = new Map(claims.map((claim) => [claim.id, claim]));
    const pages = neighborhoods.flatMap((place): NeighborhoodPage[] => {
        const from = `data/rail/neighborhoods/${place.id}.json`;
        const written = place.page;
        if (written === undefined) return [];
        const stray = place.towns.find((town) => !towns.includes(town));
        if (stray !== undefined) throw new Error(`${from} is in ${stray}, which is no town with a page.`);
        const [longitude, latitude] = place.center.point;
        if (longitude === undefined || latitude === undefined) throw new Error(`${from} has a center with no point.`);
        const point: Point = [longitude, latitude];
        const lines = place.services.map(({ service: id, basis }) => {
            const inferred = basis.inferred === true;
            const page = services.find((candidate) => candidate.id === id);
            if (page !== undefined) {
                return {
                    type: page.type,
                    line: { id, ...numbered(page, page.heading), slug: page.slug, inferred },
                };
            }
            const service = records.services.find((candidate) => candidate.id === id);
            if (service === undefined) throw new Error(`${from} names the service ${id}, which is not there.`);
            const { name } = calledOf(records, service);
            return {
                type: kindOf(service) === 'tram' ? ('tram' as const) : ('train' as const),
                line: { id, route: undefined, line: name, slug: undefined, inferred },
            };
        });
        // The notes are numbered in the order the page cites them: its dates, then its story.
        const book = noteBook(claimed, sources, from);
        const events = (written.dates ?? []).map((dated) => datedOf(book, dated));
        const story = proseOf(book, written.story, links);
        // The quotation marks are made curly here, as a passage's are, so that a link's ends do not mislead them.
        const summary = curlyQuotes(plainOf(written.summary));
        return [
            {
                id: place.id,
                slug: written.slug,
                name: place.name,
                heading: `${place.name} was tram territory`,
                towns: place.towns,
                center: { name: place.center.name, point },
                summary,
                opening: { text: summary, runs: runsOf(written.summary, summary, links, from), marks: [] },
                events,
                story,
                trams: lines.flatMap(({ type, line }) => (type === 'tram' ? [line] : [])),
                trains: lines.flatMap(({ type, line }) => (type === 'train' ? [line] : [])),
                traces: (place.traces ?? []).map((id) => {
                    const trace = traces.find((candidate) => candidate.id === id);
                    if (trace === undefined) throw new Error(`${from} names the trace ${id}, which has no page.`);
                    const { slug, name, title, point: spot } = trace;
                    return { id, slug, name, title, summary: trace.summary, point: spot };
                }),
                lit: { ids: lines.map(({ line }) => line.id) },
                frame: frameAround(point, REACH),
                photo: written.photo,
                notes: book.notes,
            },
        ];
    });
    const slugs = pages.map((page) => page.slug);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined) throw new Error(`Two neighborhoods have the address ${twice}.`);
    const first = (page: NeighborhoodPage): number => towns.indexOf(page.towns[0] ?? '');
    return pages.toSorted((a, b) => first(a) - first(b) || a.name.localeCompare(b.name, 'en-US'));
}
