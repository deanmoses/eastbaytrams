// The records under data/rail/ are read as the types site/schema-types.ts makes from their schemas. This holds the
// three together on one real record: the schema passes it, and what the type promises is what the file has. It also
// holds the helpers that read a date to data/date-cases.json, which the views of data/views.sql are held to as well.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { Service } from '../../built/schemas/service.d.ts';
import { DATA, isRecord, refusals, validator } from '../../../data-schemas.ts';
import { plain, readAs } from './records.ts';

const ajv = validator();
const isService = ajv.compile<Service>({ $ref: 'service.schema.json' });

test('route 4 fits the schema of a service, and reads as its type', () => {
    const record: unknown = JSON.parse(readFileSync(path.join(DATA, 'rail', 'services', 'key-4.json'), 'utf8'));
    if (!isService(record)) assert.fail(refusals(isService.errors).join('; '));
    assert.equal(record.type, 'tram');
    assert.equal(record.names?.[0]?.number, '4');
    assert.deepEqual(
        record.operators?.map((operator) => operator.company),
        ['oakland-traction', 'key-system'],
    );
    const life = record.when;
    assert.ok(life !== undefined && 'from' in life);
    assert.equal(life.from.date, 'about 1891-05-12');
    assert.equal(life.to?.date, '1948-11-27');
    const [run] = record.routings?.[0]?.runs ?? [];
    assert.ok(run !== undefined && 'legs' in run);
    assert.deepEqual(
        run.legs.slice(0, 3).map((leg) => leg.track),
        ['ot-broadway', 'ot-telegraph-ave', 'ot-shattuck-ave-south'],
    );
    assert.deepEqual(run.legs[0]?.between, ['2nd St', 'Telegraph Ave']);
});

test('a service the schema refuses is not taken for one', () => {
    assert.equal(isService({ id: 'key-4', type: 'bus' }), false);
    assert.equal(isService({ id: 'key-4', type: 'tram', when: { on: { date: '1932' }, to: { date: '1948' } } }), false);
});

test('a date is read as data/date-cases.json says', () => {
    const file: unknown = JSON.parse(readFileSync(path.join(DATA, 'date-cases.json'), 'utf8'));
    const cases: unknown = isRecord(file) ? file['cases'] : undefined;
    assert.ok(Array.isArray(cases) && cases.length > 0);
    for (const one of cases) {
        assert.ok(isRecord(one) && typeof one['date'] === 'string');
        assert.equal(plain(one['date']), one['plain'], one['date']);
        assert.equal(readAs(one['date']) ?? null, one['word'], one['date']);
    }
});
