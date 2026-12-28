// Checks the photographs a page shows against the files they come from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readRecords } from '../rail/read-records.ts';
import type { CityContents } from '../cities/types.ts';
import type { SystemContents } from '../systems/types.ts';
import { PHOTO_HOST, photosBy, photosIn, photosOf } from './photos.ts';
import type { Fleet, PhotoEntry, PhotoFile, Ran } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, repo), 'utf8'));
const file = read('data/photos.json') as PhotoFile;
const { services } = readRecords();
const cities = read('data/cities.json') as CityContents;
const systems = read('data/systems.json') as SystemContents;

/** A tram service of the Key System and the company it grew out of, which ran for as long as is asked. */
const tram = (id: string, from?: string, to?: string): Ran => ({
    id,
    type: 'tram',
    from,
    to,
    companies: ['key-system', 'oakland-traction'],
});
const train = (id: string, company: string): Ran => ({ ...tram(id), type: 'train', companies: [company] });
const ids = (service: Ran): string[] => photosOf(file, service).map((photo) => photo.id);

/** A photograph of one service's street, as the file would hold it. */
const entry = (id: string, more: Partial<PhotoEntry>): PhotoEntry => ({
    id,
    title: id,
    shows: id,
    page: 'https://example.org',
    date: '1908',
    rights: { reason: 'published before 1931' },
    lines: ['key-4'],
    image: { path: `${id}/0`, widths: [480], pixels: [480, 320] },
    ...more,
});

test('a service shows the photographs taken where it ran that have copies', () => {
    const rest = photosOf(file, tram('key-12'));
    const wanted = file.photos.filter((one) => one.lines?.includes('key-12') === true && one.image !== undefined);
    assert.ok(rest.length > 0);
    assert.equal(rest.length, wanted.length);
    for (const photo of rest) {
        assert.ok(photo.src.startsWith(`${PHOTO_HOST}/${photo.id}/`));
        assert.ok(photo.srcset.includes(photo.large));
    }
});

test("a photograph whose every car is another service's is left out, and the empty street is kept", () => {
    const made: PhotoFile = {
        photos: [
            entry('empty', { cars: [] }),
            entry('a-tram', { cars: [{ type: 'tram', power: 'electric' }] }),
            entry('a-train', { cars: [{ type: 'train', power: 'steam' }] }),
            entry('another-company', { cars: [{ type: 'tram', power: 'electric', company: 'southern-pacific' }] }),
            entry('another-service', { cars: [{ type: 'tram', power: 'electric', service: 'key-5' }] }),
            entry('both', {
                cars: [
                    { type: 'train', power: 'steam' },
                    { type: 'tram', power: 'electric', service: 'key-4' },
                ],
            }),
        ],
    };
    const shown = photosOf(made, tram('key-4')).map((photo) => photo.id);
    assert.deepEqual(shown, ['both', 'a-tram', 'empty']);
});

test('a photograph surely taken before a service began or after it ended is left out', () => {
    const made: PhotoFile = {
        photos: [
            entry('before', { date: '1902' }),
            entry('long-before', { date: '1895', when: 'about' }),
            entry('maybe-before', { date: '1903', when: 'about' }),
            entry('by-a-later-year', { date: '1930', when: 'by' }),
            entry('during', { date: '1920' }),
            entry('after', { date: '1950' }),
        ],
    };
    const shown = photosOf(made, tram('key-4', '1906-05', '1948-11-27')).map((photo) => photo.id);
    assert.deepEqual(shown.toSorted(), ['by-a-later-year', 'during', 'maybe-before']);
});

test("the steam trains on Shattuck Avenue are on the train service's page and not the tram's", () => {
    const steam = 'steam-train-on-shattuck-avenue-north-from-kittredge';
    assert.ok(ids(train('sp-shattuck', 'southern-pacific')).includes(steam));
    assert.ok(!ids(tram('key-4')).includes(steam));
});

test('every lead a service\u{2019}s record picks is a photograph of that service, and comes first and once', () => {
    const picked = services.flatMap((service) =>
        service.page?.photo === undefined ? [] : [{ id: service.id, photo: service.page.photo }],
    );
    assert.ok(picked.length > 0);
    for (const route of picked) {
        // The kind alone: the page's own check, with the service's dates and companies, runs in the build.
        const kind = route.id.startsWith('sp-') || ['key-berkeley', 'key-piedmont'].includes(route.id);
        const companies = ['key-system', 'oakland-traction', 'east-shore-and-suburban', 'southern-pacific'];
        const service = { ...tram(route.id), type: kind ? 'train' : 'tram', companies };
        const [lead, ...rest] = photosOf(file, service, route.photo);
        assert.equal(lead?.id, route.photo);
        assert.ok(rest.every((photo) => photo.id !== route.photo));
    }
});

test("a lead that is not one of the service's photographs stops the build", () => {
    assert.throws(() => photosOf(file, tram('key-10'), 'streetcar-on-castro-street-hayward'));
    assert.throws(() => photosOf(file, tram('key-10'), '40th-street-at-piedmont-avenue-oakland'));
});

test('a photograph under a license carries its credit, and one in the public domain carries none', () => {
    const made: PhotoFile = {
        photos: [
            entry('free', {}),
            entry('licensed', { rights: { reason: 'free license', license: 'CC BY 2.0', credit: 'AC Transit' } }),
        ],
    };
    const [free, licensed] = photosOf(made, tram('key-4'));
    assert.equal(free?.license, undefined);
    assert.equal(licensed?.license?.credit, 'AC Transit');
});

test('a service with no photograph shows none', () => {
    assert.deepEqual(photosOf(file, tram('no-such-service')), []);
});

test('a city shows the photographs taken in it, of every year and car, oldest first behind its lead', () => {
    const made: PhotoFile = {
        photos: [
            entry('later', { date: '1940', place: { where: 'a yard', town: 'Albany' } }),
            entry('a-train', { date: '1920', place: { where: 'a station', town: 'Albany' } }),
            entry('early', { date: '1880', place: { where: 'a street', town: 'Albany' } }),
            entry('elsewhere', { place: { where: 'a street', town: 'Berkeley' } }),
            entry('nowhere', {}),
        ],
    };
    const shown = (lead?: string): string[] => photosIn(made, 'Albany', lead).map((photo) => photo.id);
    assert.deepEqual(shown(), ['early', 'a-train', 'later']);
    assert.deepEqual(shown('later'), ['later', 'early', 'a-train']);
    assert.throws(() => shown('elsewhere'));
});

test("a system shows the photographs that name it, less those of another's cars or another time", () => {
    const system: Fleet = {
        slug: 'southern-pacific',
        types: ['train'],
        from: 'about 1862',
        to: '1941-07-25',
        companies: ['southern-pacific'],
    };
    const mine = { systems: ['key-system', 'southern-pacific'] };
    const made: PhotoFile = {
        photos: [
            entry('its-train', { ...mine, date: '1911', cars: [{ type: 'train', power: 'electric' }] }),
            entry('no-cars-told', { ...mine, date: '1905' }),
            entry('empty', { ...mine, date: '1900', cars: [] }),
            entry('a-tram', { ...mine, cars: [{ type: 'tram', power: 'electric' }] }),
            entry('a-key-train', { ...mine, cars: [{ type: 'train', power: 'electric', company: 'key-system' }] }),
            entry('after-it-ended', { ...mine, date: '1950' }),
            entry('not-named', { systems: ['key-system'] }),
        ],
    };
    assert.deepEqual(
        photosBy(made, system).map((photo) => photo.id),
        ['empty', 'no-cars-told', 'its-train'],
    );
    assert.throws(() => photosBy(made, system, 'a-tram'));
});

test('every lead picked in data/cities.json and data/systems.json is a photograph of that page', () => {
    const picked = cities.cities.filter((city) => city.photo !== undefined);
    assert.ok(picked.length > 0);
    for (const city of picked) assert.equal(photosIn(file, city.name, city.photo)[0]?.id, city.photo);
    for (const system of systems.systems) {
        // The tag alone: the page's own check, with the system's dates, kinds and companies, runs in the build.
        const all: Fleet = {
            slug: system.slug,
            types: ['tram', 'train'],
            from: undefined,
            to: undefined,
            companies: ['key-system', 'oakland-traction', 'east-shore-and-suburban', 'southern-pacific'],
        };
        assert.equal(photosBy(file, all, system.photo)[0]?.id, system.photo);
    }
});
