// Checks the city pages against the files they are made from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isStretch, strands } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import { readClaims, readMap, readRecords } from '../rail/read-records.ts';
import { calledOf } from '../rail/records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import { readSources } from '../sources/read-sources.ts';
import type { Overlaps } from '../services/types.ts';
import { cityPages } from './cities.ts';
import type { CityContents, Remnants, Town } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const contents = read('data/cities.json') as CityContents;
const remnants = read('data/remnants.json') as Remnants;
const towns = read('maps/network/data/towns.json') as Town[];
const file = readMap();
const names = file.names ?? {};
const records = readRecords();
const network = networkOf(file, records.services);
const sources = readSources();
const told = toldOf(records, file, readClaims());
const services = servicePages(told, network, names, records, read('maps/buses/overlaps.json') as Overlaps, sources);

const pages = cityPages(contents, remnants, towns, told, network, names, records, services, sources);
const page = (name: string) => {
    const found = pages.find((candidate) => candidate.name === name);
    assert.ok(found, `no page for ${name}`);
    return found;
};

test('every city of the limits file has one page, at an address of its own', () => {
    assert.deepEqual(
        pages.map((city) => city.name),
        towns.map((town) => town.name),
    );
    assert.equal(new Set(pages.map((city) => city.slug)).size, pages.length);
});

test('every city has lines, streets and a map that lights them by its name', () => {
    for (const city of pages) {
        assert.ok(city.frame, `${city.name} has no map`);
        assert.ok(city.streets.length > 0, `${city.name} has no streets`);
        assert.ok(city.metres.tram > 0, `${city.name} has no tram line`);
        const lit = strands(network, undefined, city.lit).filter((strand) => strand.lit);
        assert.ok(lit.length > 0, `the map lights nothing in ${city.name}`);
        assert.ok(
            lit.every((strand) => strand.stretch.properties.town === city.name),
            `the map lights a line outside ${city.name}`,
        );
    }
});

test("every line of the file that lies in a city is on that city's page", () => {
    const stretches = network.features.filter((feature) => isStretch(feature));
    const placed = new Set(stretches.flatMap((stretch) => stretch.properties.town ?? []));
    assert.deepEqual([...placed].toSorted(), pages.map((city) => city.name).toSorted());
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
    // Every train line has a page, and the city links to it and counts it among no tram lines.
    for (const city of pages) {
        for (const train of city.trains) {
            const own = services.find((service) => service.slug === train.slug);
            assert.equal(own?.type, 'train', `${train.name} in ${city.name}`);
            assert.equal(train.name, own.heading);
        }
        assert.ok(city.trams.every((tram) => services.find((own) => own.slug === tram.slug)?.type !== 'train'));
    }
    assert.ok(berkeley.trains.some((train) => train.slug === 'key-route-berkeley'));
    assert.deepEqual(
        berkeley.neighbors.map((other) => other.name),
        ['Albany', 'Oakland'],
    );
    const grove = berkeley.streets.find((street) => street.name === 'Martin Luther King Jr Way');
    assert.equal(
        grove?.formerly.some((old) => old.name === 'Grove Street'),
        true,
    );
    assert.ok(berkeley.remnants.some((remnant) => remnant.id === 'northbrae-tunnel'));
});

test('a first and a last tram are told in words, with their source', () => {
    const hayward = page('Hayward');
    assert.equal(hayward.first?.when, 'May 7, 1892');
    assert.equal(hayward.last?.when, 'March 10, 1935');
    assert.ok(hayward.sources.some((source) => source.url === hayward.first?.source.url));
});

test('a remnant is on the page of its own city and no other', () => {
    for (const remnant of remnants.remnants) {
        const showing = pages.filter((city) => city.remnants.some((shown) => shown.id === remnant.id));
        assert.deepEqual(
            showing.map((city) => city.name),
            [remnant.town],
        );
    }
});

test('no source is listed twice on a page', () => {
    for (const city of pages)
        assert.equal(new Set(city.sources.map((source) => source.url)).size, city.sources.length, city.name);
});

test('a tram service with no page is named by its tracks, and only where no page covers its street', () => {
    const paged = new Set(services.filter((service) => service.type === 'tram').map((service) => service.id));
    const stretches = network.features.filter((feature) => isStretch(feature));
    const unpaged = records.services.filter((service) => service.type === 'tram' && !paged.has(service.id));
    let named = 0;
    for (const city of pages) {
        for (const unlinked of city.trams.filter((tram) => tram.slug === undefined)) {
            const service = unpaged.find((each) => calledOf(records, each).name === unlinked.heading);
            assert.ok(service, `${unlinked.heading} is no tram service without a page`);
            assert.equal(unlinked.numbered, false);
            const alone = stretches.some(
                (stretch) =>
                    stretch.properties.town === city.name &&
                    stretch.properties.services.some((use) => use.id === service.id) &&
                    stretch.properties.services.every((use) => !paged.has(use.id)),
            );
            assert.ok(alone, `a page covers all of ${unlinked.heading} in ${city.name}`);
            named += 1;
        }
    }
    // The 16th Street cars in Oakland have no page and no name: they are named by their rails.
    assert.ok(named > 0);
    const sixteenth = page('Oakland').trams.find((tram) => tram.heading === '16th Street');
    assert.ok(sixteenth !== undefined && sixteenth.slug === undefined && sixteenth.metres > 0);
});

test('two cities whose lines meet each name the other', () => {
    for (const city of pages) {
        for (const other of city.neighbors)
            assert.ok(
                page(other.name).neighbors.some((back) => back.name === city.name),
                `${other.name} does not name ${city.name}`,
            );
    }
    assert.deepEqual(page('Hayward').neighbors, []);
});
