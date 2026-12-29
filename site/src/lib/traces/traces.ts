// Joins the records a trace's page is made from into what the page shows. It reads no file itself: built.ts hands it
// their contents, and traces.test.ts does the same from disk. site/CLAUDE.md says more, under "Trace pages".
import type { Trace } from '../../built/schemas/trace.d.ts';
import type { Frame, Point } from '../map/types.ts';
import { calledOf } from '../rail/records.ts';
import type { Records } from '../rail/records.ts';
import type { Claim } from '../rail/told.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import { kindOf } from '../sources/sources.ts';

export type { Trace } from '../../built/schemas/trace.d.ts';

/** How far a trace's map reaches to each side of it and above and below, in metres. */
const REACH = { across: 900, up: 600 };
const METRES_PER_DEGREE = 111_320;

/** A source a trace rests on, with what it says of the trace. */
interface TraceSource {
    title: string;
    /** Where it says so: the page of the first of its claims. */
    url: string;
    /** What kind of source it is, in a sentence. */
    kind: string;
    /** How far to trust it, where its record says. */
    reliability: string | undefined;
    /** What it says, each in its own words where they were copied, and in ours where not. */
    says: { words: string; quoted: boolean }[];
}

/** A service a trace belonged to. */
interface TraceService {
    id: string;
    /** As its page's heading names it, or for a service with no page, as its record names it. */
    heading: string;
    /** Its page's address. A service with no page has none: it is named and not linked. */
    slug: string | undefined;
}

/** Another trace, with its page's address. */
interface TraceLink {
    slug: string;
    name: string;
    /** Its page's heading: the question. */
    title: string;
}

/** Everything a trace's page shows. */
export interface TracePage {
    id: string;
    slug: string;
    name: string;
    /** The page's heading: the question. */
    title: string;
    /** The answer, in a sentence or two. */
    summary: string;
    text: string[];
    town: string;
    where: string | undefined;
    point: Point | undefined;
    /** Why it is not confirmed, where no source read shows it at first hand. */
    hearsay: string | undefined;
    /** Whether one work alone says it. */
    single: boolean;
    services: TraceService[];
    /** The part of the world its map shows: nothing where it has no point. */
    frame: Frame | undefined;
    /** The photograph that leads the page, by its id. */
    photo: string | undefined;
    sources: TraceSource[];
    /** The wider trace it is one of, as a town's stairs and paths. */
    partOf: TraceLink | undefined;
    /** The traces that are part of it, by name. */
    parts: TraceLink[];
}

/** The part of the world round a point that a trace's map shows. */
function frameAround([longitude, latitude]: Point): Frame {
    const lon = REACH.across / (METRES_PER_DEGREE * Math.cos((latitude * Math.PI) / 180));
    const lat = REACH.up / METRES_PER_DEGREE;
    const round = (value: number): number => Math.round(value * 1e5) / 1e5;
    return [round(longitude - lon), round(latitude - lat), round(longitude + lon), round(latitude + lat)];
}

/** A trace's point, where its record gives one. */
function pointOf(trace: Trace): Point | undefined {
    const [longitude, latitude] = trace.point ?? [];
    return longitude === undefined || latitude === undefined ? undefined : [longitude, latitude];
}

/**
 * Every published trace's page, in the order of `towns`, the cities north to south, and by name within a city. It fails where a
 * trace names a claim, a source, a city or a service that is not there, or two share an address. A rejected trace
 * has no page: its record is kept for what was read and why it failed.
 */
export function tracePages(
    traces: Trace[],
    claims: Claim[],
    sources: Sources,
    services: ServicePage[],
    records: Records,
    towns: string[],
): TracePage[] {
    const claimed = new Map(claims.map((claim) => [claim.id, claim]));
    const pages = traces.flatMap((trace): TracePage[] => {
        const from = `data/rail/traces/${trace.id}.json`;
        const written = trace.page;
        if (trace.status === 'rejected' || written === undefined) return [];
        if (!towns.includes(trace.town)) throw new Error(`${from} is in ${trace.town}, which is no city with a page.`);
        const rests = (trace.basis.claims ?? []).map((id) => {
            const claim = claimed.get(id);
            if (claim === undefined) throw new Error(`${from} rests on the claim ${id}, which is not there.`);
            return claim;
        });
        const works = [...new Set(rests.map((claim) => claim.source))];
        const point = pointOf(trace);
        const linkOf = (other: Trace): TraceLink[] =>
            other.page === undefined || other.status === 'rejected'
                ? []
                : [{ slug: other.page.slug, name: other.name, title: other.page.title }];
        const made: TracePage = {
            id: trace.id,
            slug: written.slug,
            name: trace.name,
            title: written.title,
            summary: written.summary,
            text: written.text ?? [],
            town: trace.town,
            where: trace.where,
            point,
            hearsay: trace.hearsay,
            single: works.length === 1,
            services: (trace.services ?? []).map((id) => {
                const page = services.find((candidate) => candidate.id === id);
                if (page !== undefined) return { id, heading: page.heading, slug: page.slug };
                const service = records.services.find((candidate) => candidate.id === id);
                if (service === undefined) throw new Error(`${from} names the service ${id}, which is not there.`);
                return { id, heading: calledOf(records, service).name, slug: undefined };
            }),
            frame: point === undefined ? undefined : frameAround(point),
            photo: written.photo,
            partOf: traces.filter((other) => other.id === trace.partOf).flatMap(linkOf)[0],
            parts: traces
                .filter((other) => other.partOf === trace.id)
                .flatMap(linkOf)
                .toSorted((a, b) => a.name.localeCompare(b.name)),
            sources: works.map((id) => {
                const source = sources.sources[id];
                const said = rests.filter((claim) => claim.source === id);
                if (source === undefined) throw new Error(`${from} rests on the source ${id}, which is not there.`);
                return {
                    title: source.isPartOf === undefined ? source.title : `${source.title}, ${source.isPartOf}`,
                    url: said[0]?.url ?? source.url,
                    kind: kindOf(source),
                    reliability: source.reliability,
                    says: said.map((claim) => ({
                        words: claim.quote ?? claim.statement ?? '',
                        quoted: claim.quote !== undefined,
                    })),
                };
            }),
        };
        return [made];
    });
    const slugs = pages.map((page) => page.slug);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined) throw new Error(`Two traces have the address ${twice}.`);
    return pages.toSorted(
        (a, b) => towns.indexOf(a.town) - towns.indexOf(b.town) || a.name.localeCompare(b.name, 'en-US'),
    );
}
