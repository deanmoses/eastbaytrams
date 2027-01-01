// Checks the neighborhood pages against the records they come from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { networkOf } from '../map/network.ts';
import { photosAround } from '../photos/photos.ts';
import {
    readAddresses,
    readClaims,
    readMap,
    readNames,
    readNeighborhoods,
    readPhotos,
    readRecords,
    readTraces,
} from '../rail/read-records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import type { Overlaps } from '../services/types.ts';
import { readSources } from '../sources/read-sources.ts';
import type { Limits } from '../towns/types.ts';
import { tracePages } from '../traces/traces.ts';
import { neighborhoodPages } from './neighborhoods.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const file = readMap();
const records = readRecords();
const links = readAddresses();
const claims = readClaims();
const sources = readSources();
const services = servicePages(
    toldOf(records, file, claims),
    networkOf(file, records.services),
    readNames(),
    records,
    read('maps/buses/overlaps.json') as Overlaps,
    sources,
    claims,
    links,
);
const towns = (read('maps/network/data/towns.json') as Limits[]).map((town) => town.name);
const traces = tracePages(readTraces(), claims, sources, services, records, towns, links);
const neighborhoods = readNeighborhoods();
const pages = neighborhoodPages(neighborhoods, claims, sources, services, records, traces, towns, links);
const page = (id: string) => {
    const found = pages.find((candidate) => candidate.id === id);
    assert.ok(found, `no page for ${id}`);
    return found;
};

test('every neighborhood with a page has one, and the pages run north to south', () => {
    assert.equal(pages.length, neighborhoods.filter((place) => place.page !== undefined).length);
    const order = pages.map((one) => towns.indexOf(one.towns[0] ?? ''));
    assert.deepEqual(
        order,
        order.toSorted((a, b) => a - b),
    );
});

test('the notes are numbered as the page is read: its dates, then its story', () => {
    for (const one of pages) {
        const first = [...one.events, ...one.story.flat()].flatMap((cited) =>
            cited.marks.flatMap((mark) => (mark.first ? mark.n : [])),
        );
        assert.deepEqual(
            first,
            first.map((_, at) => at + 1),
            one.id,
        );
        assert.equal(one.notes.length, first.length, one.id);
    }
});

test('every line of the record is a tram or a train of the page, once, and is lit on its map', () => {
    for (const one of pages) {
        const named = neighborhoods.find((place) => place.id === one.id)?.services.map((line) => line.service);
        assert.deepEqual([...one.trams, ...one.trains].map((line) => line.id).toSorted(), named?.toSorted(), one.id);
        assert.deepEqual(one.lit.ids, named, one.id);
    }
});

test('the map is drawn round the center', () => {
    for (const one of pages) {
        const [west, south, east, north] = one.frame;
        const [longitude, latitude] = one.center.point;
        assert.ok(Math.abs((west + east) / 2 - longitude) < 1e-4 && Math.abs((south + north) / 2 - latitude) < 1e-4);
    }
});

test('the opening is the summary, drawn with its links, and the summary is its words alone', () => {
    for (const one of pages) {
        assert.equal(one.opening.runs.map((run) => run.text).join(''), one.summary, one.id);
        assert.doesNotMatch(one.summary, /[\[\]]/v, one.id);
        assert.deepEqual(one.opening.marks, [], one.id);
    }
});

test('the heading names the neighborhood first', () => {
    for (const one of pages) assert.equal(one.heading, `${one.name} was tram territory`);
});

test('Northbrae has its tram and its trains apart, and its traces with their pages', () => {
    const northbrae = page('northbrae');
    assert.deepEqual(
        northbrae.trams.map((line) => line.id),
        ['key-6', 'key-arlington-euclid'],
    );
    assert.deepEqual(
        northbrae.trains.map((line) => line.id),
        ['key-sacramento', 'sp-shattuck', 'key-berkeley'],
    );
    assert.equal(northbrae.trams[0]?.route, '6');
    assert.deepEqual(
        northbrae.traces.map((trace) => trace.id),
        ['northbrae-circle', 'northbrae-tunnel', 'fountain-walk', 'berkeley-paths'],
    );
    assert.ok(northbrae.traces.every((trace) => traces.some((one) => one.slug === trace.slug)));
});

test('a line whose tie to the neighborhood is inferred says so, and a neighborhood with no traces has none', () => {
    const elmwood = page('elmwood');
    assert.deepEqual(
        [...elmwood.trams, ...elmwood.trains].map((line) => [line.id, line.inferred]),
        [
            ['key-6', false],
            ['key-31', true],
            ['ot-ashby', true],
            ['key-claremont', true],
        ],
    );
    assert.deepEqual(elmwood.traces, []);
});

test('a photograph that names a neighborhood or a trace of it is on its page, and the lead is first', () => {
    const photos = readPhotos();
    for (const one of pages) {
        const shown = photosAround(
            photos,
            one.id,
            one.traces.map((trace) => trace.id),
            one.photo,
        );
        if (one.photo !== undefined) assert.equal(shown[0]?.id, one.photo, one.id);
    }
    const shown = new Set(photosAround(photos, 'northbrae', ['northbrae-tunnel']).map((photo) => photo.id));
    assert.ok(shown.has('the-fountain-at-the-circle-northbrae-2020'));
    assert.ok(shown.has('northbrae-tunnel-south-portal-2011'));
    assert.deepEqual(photosAround(photos, 'no-such-place', []), []);
});
