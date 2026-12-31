// Checks the town pages against the files they are made from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isStretch, strands } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import { readClaims, readMap, readRecords, readTowns, readNames, readAddresses } from '../rail/read-records.ts';
import { calledOf } from '../rail/records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import { readSources } from '../sources/read-sources.ts';
import type { Overlaps } from '../services/types.ts';
import { townPages } from './towns.ts';
import type { Limits } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const contents = readTowns();
const towns = read('maps/network/data/towns.json') as Limits[];
const file = readMap();
const names = readNames();
const records = readRecords();
const links = readAddresses();
const network = networkOf(file, records.services);
const sources = readSources();
const claims = readClaims();
const told = toldOf(records, file, claims);
const services = servicePages(
    told,
    network,
    names,
    records,
    read('maps/buses/overlaps.json') as Overlaps,
    sources,
    claims,
    links,
);

const pages = townPages(contents, towns, told, network, names, records, services, sources, claims, links);
const page = (name: string) => {
    const found = pages.find((candidate) => candidate.name === name);
    assert.ok(found, `no page for ${name}`);
    return found;
};

test('every town whose record has a page has one, in the order of the limits file, at an address of its own', () => {
    const paged = new Set(contents.filter((town) => town.page !== undefined).map((town) => town.name));
    assert.deepEqual(
        pages.map((town) => town.name),
        towns.map((town) => town.name).filter((name) => paged.has(name)),
    );
    assert.equal(new Set(pages.map((town) => town.slug)).size, pages.length);
});

test('every town has lines, streets and a map that lights them by its name', () => {
    for (const town of pages) {
        assert.ok(town.frame, `${town.name} has no map`);
        assert.ok(town.streets.length > 0, `${town.name} has no streets`);
        assert.ok(town.metres.tram > 0, `${town.name} has no tram line`);
        const lit = strands(network, undefined, town.lit).filter((strand) => strand.lit);
        assert.ok(lit.length > 0, `the map lights nothing in ${town.name}`);
        assert.ok(
            lit.every((strand) => strand.stretch.properties.town === town.name),
            `the map lights a line outside ${town.name}`,
        );
    }
});

test('every line of the file lies in a town that has a record, and every town has a line', () => {
    const stretches = network.features.filter((feature) => isStretch(feature));
    const placed = new Set(stretches.flatMap((stretch) => stretch.properties.town ?? []));
    assert.ok(stretches.every((stretch) => stretch.properties.town !== undefined));
    assert.deepEqual([...placed].toSorted(), contents.map((town) => town.name).toSorted());
});

test('Berkeley comes out as the files have it', () => {
    const berkeley = page('Berkeley');
    assert.equal(berkeley.slug, 'berkeley');
    assert.equal(berkeley.heading, 'The trams of Berkeley');
    // Route 24 ran in Berkeley alone, so all of it is here.
    const dwight = services.find((service) => service.slug === '24-dwight-way');
    assert.equal(berkeley.trams.find((tram) => tram.slug === '24-dwight-way')?.metres, dwight?.metres);
    assert.ok(berkeley.trains.some((train) => train.kind === 'key'));
    assert.ok(berkeley.trains.some((train) => train.kind === 'sp'));
    // Every train line has a page, and the town links to it and counts it among no tram lines.
    for (const town of pages) {
        for (const train of town.trains) {
            const own = services.find((service) => service.slug === train.slug);
            assert.equal(own?.type, 'train', `${train.name} in ${town.name}`);
            assert.equal(train.name, own.heading);
        }
        assert.ok(town.trams.every((tram) => services.find((own) => own.slug === tram.slug)?.type !== 'train'));
    }
    assert.ok(berkeley.trains.some((train) => train.slug === 'key-route-berkeley'));
    assert.deepEqual(
        berkeley.neighbors.map((other) => other.name),
        ['Kensington', 'Albany', 'Emeryville', 'Oakland'],
    );
    const grove = berkeley.streets.find((street) => street.name === 'Martin Luther King Jr Way');
    assert.equal(
        grove?.formerly.some((old) => old.name === 'Grove Street'),
        true,
    );
});

test('a street is told by the name it has today in that town', () => {
    const streets = (name: string) => page(name).streets.map((street) => street.name);
    for (const town of ['San Leandro', 'Ashland']) {
        assert.ok(streets(town).includes('East 14th Street'), town);
        assert.ok(!streets(town).includes('International Boulevard'), town);
    }
    assert.ok(streets('Oakland').includes('International Boulevard'));
    assert.ok(!streets('Oakland').includes('East 14th Street'));
    assert.equal(services.find((service) => service.slug === 'san-lorenzo')?.ends[0], 'East 14th Street');
});

test('a first and a last tram are told in words, with their source', () => {
    const hayward = page('Hayward');
    assert.equal(hayward.first?.when, 'May 7, 1892');
    assert.equal(hayward.last?.when, 'March 10, 1935');
    // Each has the number of its note, and the story's passages theirs.
    const emeryville = page('Emeryville');
    assert.deepEqual(emeryville.first?.marks, [{ n: 1, first: true }]);
    const marked = emeryville.story.flat().flatMap((passage) => passage.marks);
    assert.ok(marked.length > 0 && marked.every((mark) => emeryville.notes[mark.n - 1]?.marked === true));
});

test('no source is listed twice on a page', () => {
    for (const town of pages)
        assert.equal(new Set(town.works.map((work) => work.url)).size, town.works.length, town.name);
    // One a note cites is not named again under the notes.
    const emeryville = page('Emeryville');
    const noted = new Set(emeryville.notes.map((note) => note.citation.url));
    assert.ok(emeryville.works.length > 0 && emeryville.works.every((work) => !noted.has(work.url)));
});

test('a tram service with no page is named by its tracks, and only where no page covers its street', () => {
    const paged = new Set(services.filter((service) => service.type === 'tram').map((service) => service.id));
    const stretches = network.features.filter((feature) => isStretch(feature));
    const unpaged = records.services.filter((service) => service.type === 'tram' && !paged.has(service.id));
    let named = 0;
    for (const town of pages) {
        for (const unlinked of town.trams.filter((tram) => tram.slug === undefined)) {
            const service = unpaged.find((each) => calledOf(records, each).name === unlinked.heading);
            assert.ok(service, `${unlinked.heading} is no tram service without a page`);
            assert.equal(unlinked.numbered, false);
            const alone = stretches.some(
                (stretch) =>
                    stretch.properties.town === town.name &&
                    stretch.properties.services.some((use) => use.id === service.id) &&
                    stretch.properties.services.every((use) => !paged.has(use.id)),
            );
            assert.ok(alone, `a page covers all of ${unlinked.heading} in ${town.name}`);
            named += 1;
        }
    }
    // The 16th Street cars in Oakland have no page and no name: they are named by their rails.
    assert.ok(named > 0);
    const sixteenth = page('Oakland').trams.find((tram) => tram.heading === '16th Street');
    assert.ok(sixteenth !== undefined && sixteenth.slug === undefined && sixteenth.metres > 0);
});

test('two towns whose lines meet each name the other', () => {
    for (const town of pages) {
        for (const other of town.neighbors)
            assert.ok(
                page(other.name).neighbors.some((back) => back.name === town.name),
                `${other.name} does not name ${town.name}`,
            );
    }
    // A place that is no city is a neighbor as a city is.
    assert.deepEqual(page('Hayward').neighbors, [{ name: 'Cherryland', slug: 'cherryland' }]);
});
