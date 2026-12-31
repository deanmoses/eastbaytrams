// Checks the trace pages against the records they come from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Limits } from '../towns/types.ts';
import { networkOf } from '../map/network.ts';
import { photosAt } from '../photos/photos.ts';
import {
    readClaims,
    readMap,
    readPhotos,
    readRecords,
    readTraces,
    readNames,
    readAddresses,
} from '../rail/read-records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import type { Overlaps } from '../services/types.ts';
import { readSources } from '../sources/read-sources.ts';
import { tracePages } from './traces.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const file = readMap();
const records = readRecords();
const links = readAddresses();
const claims = readClaims();
const sources = readSources();
const network = networkOf(file, records.services);
const services = servicePages(
    toldOf(records, file, claims),
    network,
    readNames(),
    records,
    read('maps/buses/overlaps.json') as Overlaps,
    sources,
    claims,
    links,
);
const towns = (read('maps/network/data/towns.json') as Limits[]).map((town) => town.name);
const traces = readTraces();
const pages = tracePages(traces, claims, sources, services, records, towns, links);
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
        assert.ok(one.notes.length > 0, one.id);
        for (const note of one.notes) assert.ok(note.says.length > 0, one.id);
        // The notes its story's numbers lead to come first, in the order the story cites them.
        const first = one.story
            .flat()
            .flatMap((passage) => passage.marks.flatMap((mark) => (mark.first ? mark.n : [])));
        assert.deepEqual(
            one.notes.flatMap((note) => (note.marked ? note.n : [])),
            first,
            one.id,
        );
        assert.deepEqual(
            first,
            first.map((_, at) => at + 1),
            one.id,
        );
    }
    // A source that says otherwise than the story is among the notes, and says so.
    assert.ok(page('northbrae-tunnel').notes.some((note) => note.otherwise));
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
    assert.ok(page('oakland-stairs').parts.some((part) => part.slug === 'davidson-stairs'));
});
