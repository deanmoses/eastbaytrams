import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COUNT_PATH, readingIn, readingOf } from '../lib/count/reading.ts';
import worker, { COLUMNS } from './index.ts';

const SITE = 'https://eastbaytrams.org';

interface Point {
    blobs: string[];
    indexes: string[];
}

/** A Worker's surroundings that keep what is written and say which requests went to the site's files. */
function surroundings(write: (point: Point) => void = () => undefined) {
    const lines: Point[] = [];
    const served: string[] = [];
    return {
        lines,
        served,
        env: {
            files: {
                fetch: async (request: Request) => {
                    served.push(new URL(request.url).pathname);
                    return new Response('not found', { status: 404 });
                },
            },
            reads: {
                writeDataPoint: (point: Point) => {
                    write(point);
                    lines.push(point);
                },
            },
        },
    };
}

/** A page's reading as a browser would post it. */
function posted(body: string, headers: Record<string, string> = {}): Request {
    const request = new Request(`${SITE}${COUNT_PATH}`, {
        method: 'POST',
        body,
        headers: { origin: SITE, 'user-agent': 'Mozilla/5.0 Test', 'cf-connecting-ip': '192.0.2.7', ...headers },
    });
    Object.defineProperty(request, 'cf', {
        value: {
            country: 'US',
            region: 'California',
            city: 'Berkeley',
            asn: 7922,
            asOrganization: 'Comcast',
            colo: 'SJC',
            metroCode: '807',
        },
    });
    return request;
}

test('a reading is written as one line, with what Cloudflare knows of the sender', async () => {
    const { env, lines } = surroundings();
    const body = JSON.stringify(readingOf('/towns/berkeley', 'https://www.google.com/search?q=berkeley+trams'));
    const response = await worker.fetch(posted(body), env);
    assert.equal(response.status, 204);
    assert.deepEqual(lines, [
        {
            blobs: [
                '/towns/berkeley',
                'https://www.google.com/search',
                'US',
                'California',
                'Berkeley',
                '7922',
                'Comcast',
                'SJC',
                '192.0.2.7',
                'Mozilla/5.0 Test',
                '807',
            ],
            indexes: ['/towns/berkeley'],
        },
    ]);
});

test('a reading keeps no query: a street lookup’s answer has an address in it', () => {
    assert.deepEqual(readingIn('{"path":"/near?at=1+Main+St","referrer":"https://eastbaytrams.org/near?at=2"}', SITE), {
        path: '/near',
        referrer: 'https://eastbaytrams.org/near',
    });
});

test('what is not a reading is refused and nothing is written', async () => {
    const { env, lines } = surroundings();
    const good = JSON.stringify(readingOf('/', ''));
    assert.equal((await worker.fetch(posted('not json'), env)).status, 400);
    assert.equal((await worker.fetch(posted('{"path":"//evil.example/"}'), env)).status, 400);
    assert.equal((await worker.fetch(posted('{"path":5}'), env)).status, 400);
    assert.equal((await worker.fetch(posted(JSON.stringify(readingOf(`/${'x'.repeat(3000)}`, ''))), env)).status, 413);
    assert.equal((await worker.fetch(posted(good, { origin: 'https://elsewhere.example' }), env)).status, 403);
    assert.equal((await worker.fetch(new Request(`${SITE}${COUNT_PATH}`), env)).status, 405);
    assert.deepEqual(lines, []);
});

test('a reading with no referrer, or one that is no web address, has none', () => {
    assert.equal(readingIn('{"path":"/"}', SITE)?.referrer, '');
    assert.equal(readingIn('{"path":"/","referrer":"android-app://com.example"}', SITE)?.referrer, '');
});

test('a fault in the writing never shows', async () => {
    const { env } = surroundings(() => {
        throw new Error('the store is down');
    });
    assert.equal((await worker.fetch(posted(JSON.stringify(readingOf('/', ''))), env)).status, 204);
});

test('any other address gets what the site’s files answer', async () => {
    const { env, served, lines } = surroundings();
    const response = await worker.fetch(new Request(`${SITE}/wp-login.php`), env);
    assert.equal(response.status, 404);
    assert.deepEqual(served, ['/wp-login.php']);
    assert.deepEqual(lines, []);
});

test('a request from no page of the site is refused', async () => {
    const { env, lines } = surroundings();
    const body = JSON.stringify(readingOf('/', ''));
    const bare = new Request(`${SITE}${COUNT_PATH}`, { method: 'POST', body });
    assert.equal((await worker.fetch(bare, env)).status, 403);
    assert.equal((await worker.fetch(posted(body, { origin: 'null' }), env)).status, 403);
    assert.deepEqual(lines, []);
});

test('a body too long is refused without being read whole, whether or not it gives its length', async () => {
    const { env, lines } = surroundings();
    let pieces = 0;
    const endless = new ReadableStream<Uint8Array>({
        pull(controller) {
            pieces += 1;
            controller.enqueue(new TextEncoder().encode('x'.repeat(1000)));
        },
    });
    const streamed = new Request(`${SITE}${COUNT_PATH}`, {
        method: 'POST',
        body: endless,
        headers: { origin: SITE },
        // @ts-expect-error -- Node asks for this of a request with a stream for a body, and the DOM's type lacks it.
        duplex: 'half',
    });
    assert.equal((await worker.fetch(streamed, env)).status, 413);
    assert.ok(pieces < 10);
    assert.equal((await worker.fetch(posted('{}', { 'content-length': '5000000' }), env)).status, 413);
    assert.deepEqual(lines, []);
});

test('a long user agent is cut, and a path that names another host is not a path', async () => {
    const { env, lines } = surroundings();
    const body = JSON.stringify(readingOf('/', ''));
    await worker.fetch(posted(body, { 'user-agent': 'x'.repeat(20_000) }), env);
    assert.equal(lines[0]?.blobs[COLUMNS.indexOf('user_agent')]?.length, 500);
    const path = readingIn(String.raw`{"path":"/\evil.example/x"}`, SITE)?.path;
    assert.ok(path === undefined || path.startsWith('/'));
    assert.ok(path === undefined || !path.includes('evil.example') || URL.parse(path, SITE)?.origin === SITE);
});

test('the script that reads the lines names the same columns in the same order', () => {
    const script = readFileSync(new URL('../../../analytics/traffic.py', import.meta.url), 'utf8');
    const listed = /^READ_COLUMNS = \[(?<names>[^\]]*)\]/mv.exec(script)?.groups?.['names'] ?? '';
    assert.deepEqual(
        [...listed.matchAll(/"(?<name>[^"]+)"/gv)].map((found) => found.groups?.['name']),
        [...COLUMNS],
    );
});

test('a body that breaks off part way is refused, and nothing is thrown', async () => {
    const { env, lines } = surroundings();
    const broken = new ReadableStream<Uint8Array>({
        pull(controller) {
            controller.error(new Error('the sender went away'));
        },
    });
    const request = new Request(`${SITE}${COUNT_PATH}`, {
        method: 'POST',
        body: broken,
        headers: { origin: SITE },
        // @ts-expect-error -- Node asks for this of a request with a stream for a body, and the DOM's type lacks it.
        duplex: 'half',
    });
    assert.equal((await worker.fetch(request, env)).status, 400);
    assert.deepEqual(lines, []);
});
