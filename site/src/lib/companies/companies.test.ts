// Checks the company pages against the files they are made from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cityPages } from '../cities/cities.ts';
import type { CityContents, Remnants, Town } from '../cities/types.ts';
import { isStretch, strands } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import { readClaims, readMap, readRecords } from '../rail/read-records.ts';
import { kindOf, operatorOf } from '../rail/records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import { readSources } from '../sources/read-sources.ts';
import type { Overlaps } from '../services/types.ts';
import { companyPageOf, companyPages } from './companies.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const file = readMap();
const names = file.names ?? {};
const records = readRecords();
const network = networkOf(file, records.services);
const sources = readSources();
const told = toldOf(records, file, readClaims());
const services = servicePages(told, network, names, records, read('maps/buses/overlaps.json') as Overlaps, sources);
const cities = cityPages(
    read('data/cities.json') as CityContents,
    read('data/remnants.json') as Remnants,
    read('maps/network/data/towns.json') as Town[],
    told,
    network,
    names,
    records,
    services,
    sources,
);

const pages = companyPages(told, network, records, services, cities, sources);
const page = (slug: string) => {
    const found = pages.find((candidate) => candidate.slug === slug);
    assert.ok(found, `no page at ${slug}`);
    return found;
};
const stretches = network.features.filter((feature) => isStretch(feature));
const idsOn = (stretch: (typeof stretches)[number]): string[] => stretch.properties.services.map((use) => use.id);

test('every company whose record has a page has one, at an address of its own', () => {
    assert.deepEqual(
        pages.map((company) => company.id).toSorted(),
        records.companies.flatMap((company) => (company.page === undefined ? [] : [company.id])).toSorted(),
    );
    assert.equal(new Set(pages.map((company) => company.slug)).size, pages.length);
    assert.ok(pages.length >= 4);
});

test('every service of the records is on the page of the company that operated it, and no other', () => {
    for (const service of records.services) {
        const holding = pages.filter((company) => company.ids.includes(service.id));
        assert.equal(holding.length, 1, `${service.id} is on ${String(holding.length)} pages`);
        assert.equal(holding[0]?.id, operatorOf(service), service.id);
        assert.equal(companyPageOf(pages, service.id), holding[0]);
    }
    assert.equal(companyPageOf(pages, 'no-such-service'), undefined);
    // A grouping of streets that was only a way to read a map is no service, and no company's.
    assert.equal(companyPageOf(pages, 'ot-telegraph'), undefined);
});

test('a company that operated a service and has no page stops the build', () => {
    const short = {
        ...records,
        companies: records.companies.map((company) =>
            company.id === 'southern-pacific' ? { id: company.id, name: company.name } : company,
        ),
    };
    assert.throws(() => companyPages(told, network, short, services, cities, sources), /has no page/v);
});

test('every company has services, cities, a length and a map, and its dates in order', () => {
    for (const company of pages) {
        assert.ok(company.services.length > 0, `${company.name} has no services`);
        assert.ok(company.cities.length > 0, `${company.name} ran in no city`);
        assert.ok(company.metres.tram + company.metres.train > 0, `${company.name} has no length`);
        assert.ok(company.frame, `${company.name} has no map`);
        assert.deepEqual(
            company.events.map((event) => event.date),
            company.events.map((event) => event.date).toSorted(),
            `${company.name}'s dates are out of order`,
        );
    }
});

test('the map lights every service of a company, and none that is not its own', () => {
    const kinds = new Map(records.services.map((service) => [service.id, kindOf(service)]));
    for (const company of pages) {
        const lit = strands(network, undefined, company.lit).filter((strand) => strand.lit);
        const mine = new Set(company.ids);
        /** The kinds of service the company had on a stretch of street. */
        const kindsOn = (stretch: (typeof stretches)[number]) =>
            new Set(idsOn(stretch).flatMap((id) => (mine.has(id) ? (kinds.get(id) ?? []) : [])));
        for (const stretch of stretches) {
            for (const kind of kindsOn(stretch))
                assert.ok(
                    lit.some((strand) => strand.stretch === stretch && strand.kind === kind),
                    `${company.name}'s ${kind} line on ${stretch.properties.street} is not lit`,
                );
        }
        for (const strand of lit)
            assert.ok(
                kindsOn(strand.stretch).has(strand.kind),
                `${company.name}'s map lights a ${strand.kind} line on ${strand.stretch.properties.street} that is not its own`,
            );
    }
    // The East Shore and Suburban's streets that no Key System service ran on are dark on the Key System's map.
    const key = strands(network, undefined, page('key-system').lit).filter((strand) => strand.lit);
    assert.ok(key.every((strand) => idsOn(strand.stretch).some((id) => !id.startsWith('ess-'))));
});

test("a service is linked where it has a page, and a tram with none is left off where its own company's numbered trams ran on its rails", () => {
    const paged = new Map(services.map((service) => [service.id, service.slug]));
    const numbered = services.filter((service) => service.type === 'tram' && service.number !== undefined);
    for (const company of pages) {
        for (const service of company.services) {
            assert.equal(service.slug, paged.get(service.id), service.id);
            assert.ok(service.metres > 0, `${service.id} has no length`);
            if (service.slug !== undefined) {
                assert.deepEqual(service.told, [], service.id);
                continue;
            }
            // The numbered trams that ran on its rails, which are all another company's and all named. One that
            // none ran on is named alone.
            assert.equal(service.group, 'tram', service.id);
            const on = numbered.filter((other) =>
                stretches.some((stretch) => idsOn(stretch).includes(service.id) && idsOn(stretch).includes(other.id)),
            );
            assert.ok(
                on.every((other) => !company.ids.includes(other.id)),
                `a numbered tram of ${company.name} ran on ${service.id}`,
            );
            assert.deepEqual(
                service.told.map((other) => other.slug),
                on.map((other) => other.slug),
                service.id,
            );
        }
        assert.equal(new Set(company.services.map((each) => each.id)).size, company.services.length);
    }
    // Every train has a page, and is linked.
    assert.ok(page('southern-pacific').services.every((each) => each.slug !== undefined));
    // Every numbered tram is the Key System's, and every train is on its company's page.
    assert.equal(
        page('key-system').services.filter((each) => each.group === 'numbered').length,
        told.filter((service) => service.no !== undefined).length,
    );
    const trains = records.services.filter((service) => service.type === 'train').map((service) => service.id);
    assert.deepEqual(
        pages
            .flatMap((company) => company.services.filter((each) => each.group === 'train').map((each) => each.id))
            .toSorted(),
        trains.toSorted(),
    );
});

test('the companies come out as the records have them', () => {
    const key = page('key-system');
    assert.equal(key.title, 'The Key System');
    // The companies whose track and services passed to it, the one with the most services first.
    assert.deepEqual(
        key.tookIn.map((other) => other.slug),
        ['oakland-traction', 'east-shore-and-suburban'],
    );
    assert.equal(key.into, undefined);
    assert.ok(key.metres.tram > 0 && key.metres.train > 0);
    assert.equal(key.services.find((service) => service.id === 'key-berkeley')?.heading, 'The Berkeley line');
    // An id keeps the code of the company a line was first filed under, so it does not say whose page a service is on:
    // the Hopkins Street rails are first seen on the Key System's own map of 1916.
    assert.ok(key.services.some((service) => service.id === 'ot-hopkins'));
    assert.ok(key.services.every((service) => !service.id.startsWith('ess-') && !service.id.startsWith('sp-')));

    // A service known only from its rails, with no page and no name, is named by them, on its own company's page.
    const traction = page('oakland-traction');
    assert.equal(traction.into?.slug, 'key-system');
    assert.equal(traction.metres.train, 0);
    const sixteenth = traction.services.find((service) => service.id === 'ot-16th');
    assert.deepEqual([sixteenth?.heading, sixteenth?.slug, sixteenth?.group], ['16th Street', undefined, 'tram']);

    const red = page('southern-pacific');
    assert.equal(red.metres.tram, 0);
    assert.ok(red.services.every((service) => service.kind === 'sp'));

    const richmond = page('east-shore-and-suburban');
    assert.equal(richmond.into?.slug, 'key-system');
    // Its cities are those its own services are drawn in, north to south.
    assert.deepEqual(
        richmond.cities.map((city) => city.name),
        ['Richmond', 'San Pablo', 'El Cerrito'],
    );
    // Its first service, on Macdonald Avenue, is a stub of its own on the rails the Key System's route 1 later ran
    // on, so the avenue is lit on this company's map though route 1 is not its service.
    assert.ok(richmond.services.every((service) => service.id.startsWith('ess-') && service.kind === 'tram'));
    assert.equal(richmond.ids.includes('key-1'), false);
    const lit = strands(network, undefined, richmond.lit).filter((strand) => strand.lit);
    assert.ok(lit.some((strand) => strand.stretch.properties.street === 'Macdonald Ave'));
    // The years are those of its services in the records, which lie within the company's own dates.
    assert.ok((richmond.ran.opened ?? '') >= '1904' && (richmond.ran.closed ?? '9999') <= '1933');
    assert.equal(richmond.events[0]?.when, 'July 28, 1904');
    assert.equal(richmond.events.find((event) => event.label === 'First tram')?.date, '1904-07-28');
});

test('no source is listed twice on a page', () => {
    for (const company of pages)
        assert.equal(new Set(company.sources.map((source) => source.url)).size, company.sources.length, company.name);
});
