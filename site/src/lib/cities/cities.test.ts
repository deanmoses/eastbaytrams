// Checks the city pages against the files they are made from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isLine, strands } from '../map/drawing.ts';
import type { Network } from '../map/types.ts';
import { lengthOf, routePages } from '../routes/routes.ts';
import { readSources } from '../routes/read-sources.ts';
import type { Overlaps, RouteContents, RouteList } from '../routes/types.ts';
import { cityPages } from './cities.ts';
import type { CityContents, Remnants, Town } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const contents = read('data/cities.json') as CityContents;
const remnants = read('data/remnants.json') as Remnants;
const towns = read('maps/network/data/towns.json') as Town[];
const list = read('maps/network/network.json') as RouteList;
const network = read('maps/network/data/network.geojson') as Network;
const sources = readSources();
const routes = routePages(
    read('data/routes.json') as RouteContents,
    list,
    network,
    read('maps/buses/overlaps.json') as Overlaps,
    sources,
);

const pages = cityPages(contents, remnants, towns, list, network, routes, sources);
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
            lit.every((strand) => strand.line.properties.town === city.name),
            `the map lights a line outside ${city.name}`,
        );
    }
});

test("every line of the file that lies in a city is on that city's page", () => {
    const lines = network.features.filter((feature) => isLine(feature));
    const placed = new Set(lines.flatMap((line) => line.properties.town ?? []));
    assert.deepEqual([...placed].toSorted(), pages.map((city) => city.name).toSorted());
});

test('the towns a route names are the cities the map puts 150 m or more of it in', () => {
    const lines = network.features.filter((feature) => isLine(feature));
    for (const route of routes) {
        const metres = new Map<string, number>();
        for (const line of lines) {
            const { town } = line.properties;
            const uses = [...(line.properties.routes ?? []), ...(line.properties.track_lines ?? [])];
            if (town === undefined || uses.every((use) => use.id !== route.id)) continue;
            metres.set(town, (metres.get(town) ?? 0) + lengthOf(line));
        }
        const drawn = [...metres].filter(([, length]) => length >= 150).map(([town]) => town);
        assert.deepEqual(route.towns.toSorted(), drawn.toSorted(), route.heading);
    }
});

test('Berkeley comes out as the files have it', () => {
    const berkeley = page('Berkeley');
    assert.equal(berkeley.slug, 'berkeley');
    assert.equal(berkeley.heading, 'The trams of Berkeley');
    // Route 24 ran in Berkeley alone, so all of it is here.
    const dwight = routes.find((route) => route.slug === '24-dwight-way');
    assert.equal(berkeley.routes.find((route) => route.slug === '24-dwight-way')?.metres, dwight?.metres);
    assert.ok(berkeley.trains.some((train) => train.kind === 'key'));
    assert.ok(berkeley.trains.some((train) => train.kind === 'sp'));
    // Every train line has a page, and the city links to it and counts it among no tram lines.
    for (const city of pages) {
        for (const train of city.trains) {
            const own = routes.find((route) => route.slug === train.slug);
            assert.equal(own?.kind, 'train', `${train.name} in ${city.name}`);
            assert.equal(train.name, own.heading);
        }
        assert.ok(city.routes.every((route) => routes.find((own) => own.slug === route.slug)?.kind !== 'train'));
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

test('a tram line with no page is named only where no page covers its street', () => {
    const paged = new Set(routes.filter((route) => route.kind !== 'train').map((route) => route.id));
    const lines = network.features.filter((feature) => isLine(feature));
    for (const city of pages) {
        for (const unlinked of city.routes.filter((route) => route.slug === undefined)) {
            const listed = list.track.lines.find((line) => line.name === unlinked.heading);
            assert.ok(listed, `${unlinked.heading} is no line of the track layer`);
            assert.equal(paged.has(listed.id), false, `${unlinked.heading} has a page and no link to it`);
            const alone = lines.some(
                (line) =>
                    line.properties.town === city.name &&
                    line.properties.track_lines?.some((use) => use.id === listed.id) === true &&
                    [...(line.properties.routes ?? []), ...(line.properties.track_lines ?? [])].every(
                        (use) => !paged.has(use.id),
                    ),
            );
            assert.ok(alone, `a page covers all of ${unlinked.heading} in ${city.name}`);
        }
    }
    // The East Shore and Suburban's line is San Pablo's only one, and has no page.
    assert.deepEqual(
        page('San Pablo').routes.map((route) => route.slug),
        [undefined],
    );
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
