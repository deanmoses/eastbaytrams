// Checks the trace pages against the records they come from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Limits } from '../cities/types.ts';
import { networkOf } from '../map/network.ts';
import { photosAt } from '../photos/photos.ts';
import { readClaims, readMap, readPhotos, readRecords, readTraces } from '../rail/read-records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import type { Overlaps } from '../services/types.ts';
import { readSources } from '../sources/read-sources.ts';
import { tracePages } from './traces.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const file = readMap();
const records = readRecords();
const claims = readClaims();
const sources = readSources();
const network = networkOf(file, records.services);
const services = servicePages(
    toldOf(records, file, claims),
    network,
    file.names ?? {},
    records,
    read('maps/buses/overlaps.json') as Overlaps,
    sources,
);
const towns = (read('maps/network/data/towns.json') as Limits[]).map((town) => town.name);
const traces = readTraces();
const pages = tracePages(traces, claims, sources, services, records, towns);
const page = (id: string) => {
    const found = pages.find((candidate) => candidate.id === id);
    assert.ok(found, `no page for ${id}`);
    return found;
};

test('every published trace has one page, and the pages run north to south', () => {
    assert.equal(pages.length, traces.filter((trace) => trace.status === 'published').length);
    const order = pages.map((one) => towns.indexOf(one.town));
    assert.deepEqual(
        order,
        order.toSorted((a, b) => a - b),
    );
});

test('every page says who says so, in words', () => {
    for (const one of pages) {
        assert.ok(one.sources.length > 0, one.id);
        for (const source of one.sources) {
            assert.ok(source.says.length > 0, one.id);
            for (const said of source.says) assert.notEqual(said.words, '', one.id);
        }
    }
});

test('a trace that one work alone speaks for is marked so', () => {
    assert.equal(page('key-route-boulevard').single, false);
    assert.equal(page('highland-avenue').single, true);
});

test('a trace with a point has a map with the point in it, and one without has none', () => {
    for (const one of pages) {
        if (one.point === undefined || one.frame === undefined) {
            assert.equal(one.frame, undefined, one.id);
            assert.equal(one.point, undefined, one.id);
            continue;
        }
        const [west, south, east, north] = one.frame;
        assert.ok(west < one.point[0] && one.point[0] < east && south < one.point[1] && one.point[1] < north, one.id);
    }
});

test('the Northbrae Tunnel links to the trains that ran through it', () => {
    assert.deepEqual(
        page('northbrae-tunnel').services.map((service) => service.id),
        ['sp-shattuck', 'key-berkeley'],
    );
});

test('a photograph that names a trace is on its page, and the lead is one of them', () => {
    const photos = readPhotos();
    for (const one of pages) {
        const shown = photosAt(photos, one.id, one.photo);
        if (one.photo !== undefined) assert.equal(shown[0]?.id, one.photo, one.id);
    }
    assert.ok(photosAt(photos, 'key-route-plaza').length > 0);
});

test('a stair names the stairs of its town, whose page lists it', () => {
    assert.equal(page('fountain-walk').partOf?.slug, 'berkeley-paths');
    assert.deepEqual(
        page('oakland-stairs').parts.map((part) => part.slug),
        ['davidson-stairs', 'trestle-glen-stairs'],
    );
});
