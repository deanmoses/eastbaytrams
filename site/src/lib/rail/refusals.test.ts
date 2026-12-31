// What a schema refuses is told in plain words, with the rule that was broken. These hold the wording on real records
// with one thing made wrong in each, since whoever writes a record reads these lines to mend it.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { DATA, isRecord, refusals, validator } from '../../../data-schemas.ts';

const ajv = validator();

type Json = Record<string, unknown>;

function record(file: string): Json {
    const read: unknown = JSON.parse(readFileSync(path.join(DATA, file), 'utf8'));
    assert.ok(isRecord(read));
    return read;
}

/** What the schema of a kind of record says of a value: no line where it fits. */
function said(kind: string, value: unknown): string[] {
    const fits = ajv.getSchema(`${kind}.schema.json`);
    assert.ok(fits !== undefined);
    return fits(value) === true ? [] : refusals(fits.errors);
}

const trace = record('rail/traces/key-route-boulevard.json');
const service = record('rail/services/key-4.json');
const photo = record('rail/photos/key-route-pier-from-the-shore.json');
const without = (from: Json, field: string): Json =>
    Object.fromEntries(Object.entries(from).filter(([name]) => name !== field));

test('the records the mistakes are made in fit their schemas', () => {
    assert.deepEqual(said('trace', trace), []);
    assert.deepEqual(said('service', service), []);
    assert.deepEqual(said('photo', photo), []);
});

test('a field the schema does not list is named, with those it does list', () => {
    assert.deepEqual(said('trace', { ...trace, page: { slug: 'a', title: 'b', sumary: 'c', summary: 'd' } }), [
        '`page` has a field `sumary` that is not in the schema, which lists: `slug`, `title`, `summary`, `story`, `photo`',
    ]);
    const [line = ''] = said('trace', { ...trace, colour: 'red' });
    assert.match(line, /^it has a field `colour` that is not in the schema, which lists: `id`, `status`, /v);
});

test('a broken rule of a kind of record is told once, with the rule in the schema’s words', () => {
    assert.deepEqual(said('trace', { ...trace, status: 'rejected' }), [
        'it lacks `rejection`. A rejected trace has a `rejection` and no `page`.',
        '`page` may not be held here. A rejected trace has a `rejection` and no `page`.',
    ]);
    assert.deepEqual(said('trace', without(trace, 'page')), [
        'it lacks `page`. A trace that is not `rejected` has a `page` and no `rejection`.',
    ]);
    assert.deepEqual(said('trace', without(trace, 'status')), ['it lacks `status`']);
    assert.deepEqual(
        said('service', { ...service, stub: { tracks: [{ track: 'ot-broadway' }], basis: { reasoning: 'x' } } }),
        [
            '`when` may not be held here. A stub is known only from its rails, so it has no `when`, `names` or `routings`.',
            '`names` may not be held here. A stub is known only from its rails, so it has no `when`, `names` or `routings`.',
            '`routings` may not be held here. A stub is known only from its rails, so it has no `when`, `names` or `routings`.',
        ],
    );
    assert.deepEqual(said('service', without(service, 'routings')), [
        'it lacks `routings`. A service that is no `stub` has `routings`.',
    ]);
});

test('a rule within a rule gives the innermost one', () => {
    const rights = { reason: 'free license', evidence: 'The holder’s page.', checked: '2026-12-31' };
    assert.deepEqual(said('photo', { ...photo, rights }), [
        '`rights` lacks `license`. A `free license` needs `license` and `license url`.',
        '`rights` lacks `license url`. A `free license` needs `license` and `license url`.',
    ]);
    assert.deepEqual(
        said('photo', { ...photo, rights: { ...rights, license: 'CC BY 2.0', 'license url': 'https://x' } }),
        ['`rights` lacks `credit`. Every license but `CC0 1.0` asks for a `credit`.'],
    );
    assert.deepEqual(said('photo', { ...photo, rights: { reason: 'in copyright', checked: '2026-12-31' } }), [
        '`rights.reason` may not be `in copyright`',
    ]);
});

test('a value that fits no form says so once, unless an error further in says what is wrong', () => {
    const [line = '', ...rest] = said('service', { ...service, when: { on: { date: '1932' }, to: { date: '1948' } } });
    assert.match(line, /^`when` fits none of the forms it may take\. When a fact held, in one of two forms\./v);
    assert.deepEqual(rest, []);
    const [bad = '', ...more] = said('service', { ...service, when: { from: { date: '1932-13' } } });
    assert.match(bad, /^`when\.from\.date` is not written as it has to be\. A year, a month or a day, /v);
    assert.deepEqual(more, []);
});

test('a place in a list is counted from 0, as the validator counts', () => {
    const names = [{ basis: { reasoning: 'x' } }];
    assert.deepEqual(said('service', { ...service, names }), [
        '`names[0]` lacks `name`. A name has a `number`, a `name` or both.',
    ]);
});

test('any other mistake is told in the validator’s own words, with the field named', () => {
    assert.deepEqual(said('service', { ...service, id: 4 }), ['`id` must be string']);
    assert.deepEqual(said('service', { ...service, type: 'bus' }), ['`type` has to be one of: `tram`, `train`']);
    assert.deepEqual(said('photo', { ...photo, turn: 90 }), ['it has `turn` and so needs `crop`']);
    assert.deepEqual(said('photo', { ...photo, services: ['key-4', 'key-4'] }), [
        '`services` must NOT have duplicate items (items ## 0 and 1 are identical)',
    ]);
    assert.deepEqual(said('photo', { ...photo, title: '' }), ['`title` must NOT have fewer than 1 characters']);
});

test('a rule that a field brings names the field', () => {
    const track = record('rail/tracks/ot-broadway.json');
    const use = [{ between: ['2nd St', '14th St'], part: 'The south end.', when: { on: { date: '1900' } } }];
    assert.deepEqual(said('track', { ...track, use }), ['`use[0].part` may not be held here, since `between` is held']);
    assert.deepEqual(said('photo', { ...photo, weak: 'poor print', 'repeat of': 'another' }), [
        '`weak` has to be `repeat`, since `repeat of` is held',
    ]);
});

test('a rule in a shared part of a schema is that part’s, though the validator writes its path from the part', () => {
    const map = record('../maps/network/data/network.geojson');
    const features = Array.isArray(map['features']) ? map['features'] : [];
    const stretch: unknown = features.find(
        (feature) => isRecord(feature) && isRecord(feature['geometry']) && feature['geometry']['type'] === 'LineString',
    );
    assert.ok(isRecord(stretch) && isRecord(stretch['properties']) && Array.isArray(stretch['properties']['tracks']));
    const tracks: unknown[] = stretch['properties']['tracks'];
    const [track, ...others] = tracks;
    assert.ok(isRecord(track));
    const guessed = { ...track, evidence: [{ certainty: 'guessed', source: 'a-map' }] };
    const made = { ...stretch, properties: { ...stretch['properties'], tracks: [guessed, ...others] } };
    const lines = said('network-map', { ...map, features: [made] });
    assert.ok(
        lines.includes(
            '`features[0].properties.tracks[0].evidence[0].source` may not be held here. ' +
                'A guess rests on no source, so it names none.',
        ),
        lines.join('\n'),
    );
});

test('of two rules with the same path, a line gets the one that is where its mistake is', () => {
    // The validator writes the path of a rule from the shared part it is in, where it keeps the part apart as it does
    // one that refers on to another. `inlineRefs` off keeps this small part apart, so both rules are at `#/then`.
    const made = new Ajv2020({ allErrors: true, strict: true, verbose: true, inlineRefs: false });
    const fits = made.compile({
        type: 'object',
        properties: { kind: { type: 'string' }, part: { $ref: '#/$defs/part' }, extra: { type: 'string' } },
        if: { properties: { kind: { const: 'plain' } }, required: ['kind'] },
        // eslint-disable-next-line unicorn/no-thenable -- `then` is JSON Schema's keyword, and nothing awaits a schema
        then: { description: 'The rule of the whole.', properties: { extra: false } },
        $defs: {
            part: {
                type: 'object',
                properties: { kind: { type: 'string' }, note: { type: 'string' } },
                if: { properties: { kind: { const: 'plain' } }, required: ['kind'] },
                // eslint-disable-next-line unicorn/no-thenable -- `then` is JSON Schema's keyword, and nothing awaits a schema
                then: { description: 'The rule of the part.', properties: { note: false } },
            },
        },
    });
    assert.equal(fits({ kind: 'plain', extra: 'a', part: { kind: 'plain', note: 'b' } }), false);
    assert.deepEqual(refusals(fits.errors), [
        '`extra` may not be held here. The rule of the whole.',
        '`part.note` may not be held here. The rule of the part.',
    ]);
});

test('two mistakes in one record are both told', () => {
    assert.deepEqual(said('trace', { ...without(trace, 'town'), kind: 'bridge' }), [
        'it lacks `town`',
        '`kind` has to be one of: `street`, `building`, `structure`, `marker`, `path`, `name`, `saying`',
    ]);
});

test('whatever a schema refuses, a line says so', () => {
    const kinds: [kind: string, from: Json][] = [
        ['trace', trace],
        ['service', service],
        ['photo', photo],
        ['track', record('rail/tracks/ot-broadway.json')],
        ['company', record('rail/companies/key-system.json')],
        ['town', record('rail/towns/berkeley.json')],
    ];
    let refused = 0;
    for (const [kind, from] of kinds) {
        const fits = ajv.getSchema(`${kind}.schema.json`);
        assert.ok(fits !== undefined);
        const made = Object.keys(from).flatMap((field) => [
            without(from, field),
            { ...from, [field]: 7 },
            { ...from, [field]: {} },
            { ...from, [field]: [] },
            { ...from, [field]: '' },
            { ...from, [`${field} too`]: from[field] },
        ]);
        for (const one of made) {
            if (fits(one) === true) continue;
            refused += 1;
            assert.ok(refusals(fits.errors).length > 0, `${kind}: ${JSON.stringify(fits.errors)}`);
        }
    }
    assert.ok(refused > 200, String(refused));
});

/** Every `then` and `else` at any depth of a schema, with where it is. */
function rulesIn(schema: unknown, at: string): [where: string, rule: unknown][] {
    if (Array.isArray(schema)) return schema.flatMap((inner, index) => rulesIn(inner, `${at}/${String(index)}`));
    if (!isRecord(schema)) return [];
    return Object.entries(schema).flatMap(([name, inner]): [string, unknown][] => {
        const here = `${at}/${name}`;
        const own: [string, unknown][] = name === 'then' || name === 'else' ? [[here, inner]] : [];
        return [...own, ...rulesIn(inner, here)];
    });
}

test('every `then` and `else` in a schema says what its rule is, since that is what whoever breaks it reads', () => {
    const folder = path.join(DATA, 'schemas');
    const rules = readdirSync(folder).flatMap((file) =>
        rulesIn(JSON.parse(readFileSync(path.join(folder, file), 'utf8')), file),
    );
    assert.ok(rules.length > 10);
    for (const [where, rule] of rules) {
        assert.ok(isRecord(rule) && typeof rule['description'] === 'string', `${where} has no description`);
    }
});
