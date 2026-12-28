// Checks the system pages against the files they are made from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cityPages } from '../cities/cities.ts';
import type { CityContents, Remnants, Town } from '../cities/types.ts';
import { isLine, strands } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import { readMap, readRecords } from '../rail/read-records.ts';
import { companyOf, kindOf } from '../rail/records.ts';
import { routePages } from '../routes/routes.ts';
import { readSources } from '../routes/read-sources.ts';
import type { Overlaps, RouteContents, RouteList } from '../routes/types.ts';
import { systemOf, systemPages } from './systems.ts';
import type { SystemContents } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const contents = read('data/systems.json') as SystemContents;
const list = read('maps/network/network.json') as RouteList;
const file = readMap();
const names = file.names ?? {};
const records = readRecords();
const network = networkOf(file, records.services);
const sources = readSources();
const routes = routePages(
    read('data/routes.json') as RouteContents,
    list,
    network,
    names,
    records,
    read('maps/buses/overlaps.json') as Overlaps,
    sources,
);
const cities = cityPages(
    read('data/cities.json') as CityContents,
    read('data/remnants.json') as Remnants,
    read('maps/network/data/towns.json') as Town[],
    list,
    network,
    names,
    records,
    routes,
    sources,
);

const pages = systemPages(contents, list, network, records, routes, cities, sources);
const page = (slug: string) => {
    const found = pages.find((candidate) => candidate.slug === slug);
    assert.ok(found, `no page at ${slug}`);
    return found;
};
const lines = network.features.filter((feature) => isLine(feature));
const idsOn = (line: (typeof lines)[number]): string[] => line.properties.services.map((use) => use.id);

test('every system of the file has one page, at an address of its own', () => {
    assert.deepEqual(
        pages.map((system) => system.slug),
        contents.systems.map((system) => system.slug),
    );
    assert.equal(new Set(pages.map((system) => system.slug)).size, pages.length);
    assert.ok(pages.length >= 3);
});

test('every service of the records belongs to one system, by its company', () => {
    for (const service of records.services) {
        const holding = pages.filter((system) => system.ids.includes(service.id));
        assert.equal(holding.length, 1, `${service.id} is in ${String(holding.length)} systems`);
        assert.equal(holding[0]?.companies.includes(companyOf(records, service)), true, service.id);
        assert.equal(systemOf(pages, service.id), holding[0]);
    }
    assert.equal(systemOf(pages, 'no-such-line'), undefined);
    // A grouping of streets that was only a way to read a map is no service, and no system's.
    assert.equal(systemOf(pages, 'ot-telegraph'), undefined);
    // A company is named as the public called it when the service is first known: the trains of 1911 were the
    // Key Route's, and every company so named is one the systems file covers.
    assert.deepEqual(
        [...new Set(records.services.map((service) => companyOf(records, service)))].toSorted(),
        contents.systems.flatMap((system) => system.companies).toSorted(),
    );
});

test('a company the systems file leaves out stops the build', () => {
    const short = { systems: contents.systems.filter((system) => system.slug !== 'southern-pacific') };
    assert.throws(() => systemPages(short, list, network, records, routes, cities, sources), /no system/v);
});

test('every system has dates, lines, cities, a length and a map', () => {
    for (const system of pages) {
        assert.ok(system.events.length > 0, `${system.name} has no dates`);
        assert.ok(system.lines.length > 0, `${system.name} has no lines`);
        assert.ok(system.cities.length > 0, `${system.name} ran in no city`);
        assert.ok(system.metres.tram + system.metres.train > 0, `${system.name} has no length`);
        assert.ok(system.frame, `${system.name} has no map`);
        assert.deepEqual(
            system.events.map((event) => event.date),
            system.events.map((event) => event.date).toSorted(),
            `${system.name}'s dates are out of order`,
        );
    }
});

test('the map lights every line of a system, and no line that is not its own', () => {
    const kinds = new Map(records.services.map((service) => [service.id, kindOf(service)]));
    for (const system of pages) {
        const lit = strands(network, undefined, system.lit).filter((strand) => strand.lit);
        const mine = new Set(system.ids);
        /** The kinds of line the system had on a stretch of street. */
        const kindsOn = (line: (typeof lines)[number]) =>
            new Set(idsOn(line).flatMap((id) => (mine.has(id) ? (kinds.get(id) ?? []) : [])));
        for (const line of lines) {
            for (const kind of kindsOn(line))
                assert.ok(
                    lit.some((strand) => strand.line === line && strand.kind === kind),
                    `${system.name}'s ${kind} line on ${line.properties.street} is not lit`,
                );
        }
        for (const strand of lit)
            assert.ok(
                kindsOn(strand.line).has(strand.kind),
                `${system.name}'s map lights a ${strand.kind} line on ${strand.line.properties.street} that is not its own`,
            );
    }
    // The East Shore and Suburban's lines that no Key System route ran on are dark on the Key System's map.
    const key = strands(network, undefined, page('key-system').lit).filter((strand) => strand.lit);
    assert.ok(key.every((strand) => idsOn(strand.line).some((id) => !id.startsWith('ess-'))));
});

test("a line is linked where it has a page, and a tram service with none is left off where its own system's routes ran on its rails", () => {
    const paged = new Map(routes.map((route) => [route.id, route.slug]));
    const numbered = routes.filter((route) => route.kind === 'route');
    for (const system of pages) {
        for (const line of system.lines) {
            assert.equal(line.slug, paged.get(line.id), line.id);
            assert.ok(line.metres > 0, `${line.id} has no length`);
            if (line.slug !== undefined) {
                assert.deepEqual(line.told, [], line.id);
                continue;
            }
            // The routes that ran on its rails, which are all another system's and all named. One no route ran on
            // is named alone.
            assert.equal(line.group, 'tram', line.id);
            const on = numbered.filter((route) =>
                lines.some((stretch) => idsOn(stretch).includes(line.id) && idsOn(stretch).includes(route.id)),
            );
            assert.ok(
                on.every((route) => !system.ids.includes(route.id)),
                `a route of ${system.name} ran on ${line.id}`,
            );
            assert.deepEqual(
                line.told.map((route) => route.slug),
                on.map((route) => route.slug),
                line.id,
            );
        }
        assert.equal(new Set(system.lines.map((line) => line.id)).size, system.lines.length);
    }
    // Every train line has a page, and is linked.
    assert.ok(page('southern-pacific').lines.every((line) => line.slug !== undefined));
    // Every numbered route is the Key System's, and every train line is on its system's page.
    assert.equal(page('key-system').lines.filter((line) => line.group === 'route').length, list.routes.lines.length);
    const trains = records.services.filter((service) => service.type === 'train').map((service) => service.id);
    assert.deepEqual(
        pages
            .flatMap((system) => system.lines.filter((line) => line.group === 'train').map((line) => line.id))
            .toSorted(),
        trains.toSorted(),
    );
});

test('the systems come out as the files have them', () => {
    const key = page('key-system');
    assert.equal(key.title, 'The Key System');
    assert.deepEqual(
        key.cities.map((city) => city.name),
        cities.filter((city) => city.name !== 'San Pablo').map((city) => city.name),
    );
    assert.deepEqual(
        key.tookIn.map((other) => other.slug),
        ['east-shore-and-suburban'],
    );
    assert.ok(key.metres.tram > 0 && key.metres.train > 0);
    // A service known only from its rails, with no page and no name, is named by them, where no route ran on them.
    const sixteenth = key.lines.find((line) => line.id === 'ot-16th');
    assert.deepEqual([sixteenth?.heading, sixteenth?.slug, sixteenth?.group], ['16th Street', undefined, 'tram']);
    assert.deepEqual(key.ran, { opened: '1869', closed: '1958' });
    assert.equal(key.lines.find((line) => line.id === 'key-berkeley')?.heading, 'The Berkeley line');

    const red = page('southern-pacific');
    assert.equal(red.metres.tram, 0);
    assert.ok(red.lines.every((line) => line.kind === 'sp'));

    const richmond = page('east-shore-and-suburban');
    assert.equal(richmond.into?.slug, 'key-system');
    // Its cities are those its own services are drawn in, north to south.
    assert.deepEqual(
        richmond.cities.map((city) => city.name),
        ['Richmond', 'San Pablo', 'El Cerrito'],
    );
    // Its first line, on Macdonald Avenue, is known only as the rails the Key System's route 1 ran on. No service of
    // its own rides them, so the line is the Key System's on these pages, and not lit on this system's map.
    assert.ok(richmond.lines.every((line) => line.id.startsWith('ess-') && line.kind === 'tram'));
    assert.equal(richmond.ids.includes('key-1'), false);
    const lit = strands(network, undefined, richmond.lit).filter((strand) => strand.lit);
    assert.ok(lit.length > 0 && lit.every((strand) => strand.line.properties.street !== 'Macdonald Ave'));
    // The years are those of its services in the route list, which lie within the system's own dates.
    assert.ok((richmond.ran.opened ?? '') >= '1904' && (richmond.ran.closed ?? '9999') <= '1933');
    assert.equal(richmond.events[0]?.when, 'July 28, 1904');
    assert.equal(richmond.events.find((event) => event.label === 'First tram')?.date, '1904-07-28');
});

test('no source is listed twice on a page', () => {
    for (const system of pages)
        assert.equal(new Set(system.sources.map((source) => source.url)).size, system.sources.length, system.name);
});
