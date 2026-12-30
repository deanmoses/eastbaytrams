// The code of the Worker that serves the site. Cloudflare serves every page and file by itself and never runs this
// for one. It runs for an address that matches no file, which is where a page sends its reading: this writes the
// reading down as one line, with what Cloudflare knows of the browser that sent it. Anything else gets the answer it
// would get with no code here. site/CLAUDE.md says why, under "Counting", and analytics/CLAUDE.md reads the lines.

import { COUNT_PATH, LONGEST, readingIn, type Reading } from '../lib/count/reading.ts';

/** The store of lines, a Workers Analytics Engine dataset. */
interface Dataset {
    writeDataPoint: (point: { blobs: string[]; indexes: string[] }) => void;
}

interface Env {
    /** The site's files. */
    files: { fetch: (request: Request) => Promise<Response> };
    reads: Dataset;
}

/** A request as Cloudflare hands it over, with what it knows of the sender. */
interface Incoming extends Request {
    readonly cf?: Readonly<Record<string, unknown>>;
}

/** An index is at most 96 bytes, and a path is ASCII. */
const INDEX_BYTES = 96;

/** The longest user agent kept, and the longest of anything Cloudflare says of the sender, in characters. */
const AGENT_KEPT = 500;
const SAID_KEPT = 100;

/** What a line holds, in order. READ_COLUMNS of analytics/traffic.py is the same list, which the test holds it to. */
export const COLUMNS = [
    'path',
    'referrer',
    'country',
    'region',
    'city',
    'asn',
    'network',
    'colo',
    'ip',
    'user_agent',
    'metro',
] as const;

const handler = {
    async fetch(request: Incoming, env: Env): Promise<Response> {
        const url = new URL(request.url);
        if (url.pathname !== COUNT_PATH) {
            return env.files.fetch(request);
        }
        return counted(request, url, env);
    },
};

export default handler;

/** Writes the reading a page sent and answers with nothing. A fault in the writing never shows. */
async function counted(request: Incoming, url: URL, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
        return answer(405);
    }
    // A page of the site sends its reading to its own address. Anything else is not one.
    if (request.headers.get('origin') !== url.origin) {
        return answer(403);
    }
    let body: string | undefined;
    try {
        body = await bodyOf(request);
    } catch {
        // The sender went away part way through.
        return answer(400);
    }
    if (body === undefined) {
        return answer(413);
    }
    const reading = readingIn(body, url.origin);
    if (reading === undefined) {
        return answer(400);
    }
    try {
        env.reads.writeDataPoint({ blobs: lineOf(request, reading), indexes: [reading.path.slice(0, INDEX_BYTES)] });
    } catch {
        // Counting must never fail a request.
    }
    return answer(204);
}

/**
 * A request's body as text, or nothing once it runs longer than a reading may. It is read a piece at a time, so a
 * sender cannot have the whole of a huge one read by leaving its length off.
 */
async function bodyOf(request: Request): Promise<string | undefined> {
    if (Number(request.headers.get('content-length') ?? 0) > LONGEST) {
        return undefined;
    }
    if (request.body === null) {
        return '';
    }
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    for (;;) {
        // Each piece waits on the one before it.
        const piece = await reader.read();
        if (piece.done) {
            return text + decoder.decode();
        }
        text += decoder.decode(piece.value, { stream: true });
        if (text.length > LONGEST) {
            await reader.cancel();
            return undefined;
        }
    }
}

/** The line for a reading, in the order of COLUMNS. */
export function lineOf(request: Incoming, reading: Reading): string[] {
    const cf = request.cf ?? {};
    const line: Record<(typeof COLUMNS)[number], string> = {
        path: reading.path,
        referrer: reading.referrer,
        country: said(cf['country']),
        region: said(cf['region']),
        city: said(cf['city']),
        asn: said(cf['asn']),
        network: said(cf['asOrganization']),
        colo: said(cf['colo']),
        ip: (request.headers.get('cf-connecting-ip') ?? '').slice(0, SAID_KEPT),
        // eslint-disable-next-line @typescript-eslint/naming-convention -- the column's name in the store
        user_agent: (request.headers.get('user-agent') ?? '').slice(0, AGENT_KEPT),
        metro: said(cf['metroCode']),
    };
    return COLUMNS.map((column) => line[column]);
}

/** A value of Cloudflare's as text, or '' when it gave none. */
function said(value: unknown): string {
    if (typeof value === 'string') {
        return value.slice(0, SAID_KEPT);
    }
    return typeof value === 'number' ? String(value) : '';
}

function answer(status: number): Response {
    return new Response(null, { status, headers: { 'cache-control': 'no-store' } });
}
