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
    if (Number(request.headers.get('content-length') ?? 0) > LONGEST) {
        return answer(413);
    }
    const reading = readingIn(await request.text(), url.origin);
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
 * The line for a reading, in the order analytics/traffic.py reads it: path, referrer, country, region, city, network
 * number, network name, data center, address, user agent, metro area.
 */
export function lineOf(request: Incoming, reading: Reading): string[] {
    const cf = request.cf ?? {};
    return [
        reading.path,
        reading.referrer,
        said(cf['country']),
        said(cf['region']),
        said(cf['city']),
        said(cf['asn']),
        said(cf['asOrganization']),
        said(cf['colo']),
        request.headers.get('cf-connecting-ip') ?? '',
        request.headers.get('user-agent') ?? '',
        said(cf['metroCode']),
    ];
}

/** A value of Cloudflare's as text, or '' when it gave none. */
function said(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    return typeof value === 'number' ? String(value) : '';
}

function answer(status: number): Response {
    return new Response(null, { status, headers: { 'cache-control': 'no-store' } });
}
