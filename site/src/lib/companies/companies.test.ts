// Checks the company pages against the files they are made from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { townPages } from '../towns/towns.ts';
import type { Limits } from '../towns/types.ts';
import { isStretch, strands } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import { readClaims, readMap, readRecords, readTowns, readNames, readAddresses } from '../rail/read-records.ts';
import { kindOf, ranOf } from '../rail/records.ts';
import { toldOf } from '../rail/told.ts';
import { servicePages } from '../services/services.ts';
import { readSources } from '../sources/read-sources.ts';
import type { Overlaps } from '../services/types.ts';
import { companyPages } from './companies.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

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
const towns = townPages(
    readTowns(),
    read('maps/network/data/towns.json') as Limits[],
    told,
    network,
    names,
    records,
    services,
    sources,
    claims,
    links,
);

const pages = companyPages(told, network, records, services, towns, sources, claims, links);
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

test('every service of the records is on the page of each company that ran it, and no other', () => {
    for (const service of records.services) {
        const holding = pages.filter((company) => company.ids.includes(service.id));
        assert.deepEqual(
            holding.map((company) => company.id).toSorted(),
            ranOf(records, service)
                .map((ran) => ran.company)
                .toSorted(),
            service.id,
        );
    }
    // A grouping of streets that was only a way to read a map is no service, and no company's.
    assert.ok(pages.every((company) => !company.ids.includes('ot-telegraph')));
});

test('a service a company handed on is on its page on its own rails alone, and names who ran it later', () => {
    const traction = page('oakland-traction');
    const key = page('key-system');
    const four = traction.services.find((service) => service.id === 'key-4');
    assert.ok(four);
    assert.equal(four.later?.slug, 'key-system');
    assert.equal(key.services.find((service) => service.id === 'key-4')?.later, undefined);
    // Route 4 went on up Arlington Avenue on rails the Key System laid in 1912, so it is shorter here.
    assert.ok(four.metres < (key.services.find((service) => service.id === 'key-4')?.metres ?? 0));
    const lit = strands(network, undefined, traction.lit).filter((strand) => strand.lit);
    const streets = new Set(lit.map((strand) => strand.stretch.properties.street));
    assert.ok(streets.has('Telegraph Ave'));
    // Route 1 ran on to Richmond on the East Shore and Suburban's rails, which were never Oakland Traction's.
    assert.ok(!streets.has('Macdonald Ave') && !streets.has('Arlington Ave'));
    // A service it ran to the end is told whole, whoever's rails it rode.
    assert.ok(traction.services.every((service) => service.later !== undefined || service.id.startsWith('ot-')));
});

test('a company that operated a service and has no page stops the build', () => {
    const short = {
        ...records,
        companies: records.companies.map((company) =>
            company.id === 'southern-pacific' ? { id: company.id, name: company.name } : company,
        ),
    };
    assert.throws(() => companyPages(told, network, short, services, towns, sources, claims, links), /has no page/v);
});

test('every company has services, towns, a length and a map, and its dates in order', () => {
    for (const company of pages) {
        assert.ok(company.services.length > 0, `${company.name} has no services`);
        assert.ok(company.towns.length > 0, `${company.name} ran in no town`);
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
        const rails = new Set(company.lit.tracks);
        /** The kinds of service the company had on a stretch of street, on the rails its map lights. */
        const kindsOn = (stretch: (typeof stretches)[number]) =>
            new Set(
                stretch.properties.services.flatMap((use) =>
                    mine.has(use.id) && rails.has(use.track) ? (kinds.get(use.id) ?? []) : [],
                ),
            );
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
    // Its own years are its record's, not its lines': its oldest line opened under an earlier company.
    assert.equal(key.began, '1903');
    assert.ok((key.ran.opened ?? '') < '1903');
    assert.equal(key.inWords, 'the Key System');
    assert.deepEqual(
        key.tookIn.map((other) => other.inWords),
        ['Oakland Traction', 'the East Shore and Suburban'],
    );
    // A town's count is of the lines the page lists, and a line counts in every town it ran through.
    for (const each of pages) {
        for (const town of each.towns) assert.ok(town.lines >= 1 && town.lines <= each.services.length);
        if (each.towns.length > 1)
            assert.ok(each.towns.reduce((sum, town) => sum + town.lines, 0) >= each.services.length);
    }
    const first = key.services.find((service) => service.id === 'key-1');
    assert.deepEqual([first?.route, first?.line], ['1', 'The Hayward to Richmond line']);
    assert.ok(key.metres.tram > 0 && key.metres.train > 0);
    assert.equal(key.services.find((service) => service.id === 'key-berkeley')?.heading, 'The Berkeley line');
    assert.ok(key.services.every((service) => !service.id.startsWith('ess-') && !service.id.startsWith('sp-')));
    assert.ok(key.services.every((service) => service.later === undefined));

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
    // Its towns are those its own services are drawn in, north to south.
    assert.deepEqual(
        richmond.towns.map((town) => town.name),
        ['San Pablo', 'Richmond', 'East Richmond Heights', 'El Cerrito'],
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
    // Its dates are numbered first, then its story: the opening day is the first note, in both. The merger's
    // rival day is a note that says otherwise.
    assert.deepEqual(richmond.events[0].marks[0], { n: 1, first: true });
    assert.deepEqual(richmond.story[0]?.[0]?.marks, [{ n: 1, first: false }]);
    assert.ok(richmond.notes.some((note) => note.otherwise));
});

test('no source is listed twice on a page', () => {
    for (const company of pages)
        assert.equal(new Set(company.works.map((work) => work.url)).size, company.works.length, company.name);
});
