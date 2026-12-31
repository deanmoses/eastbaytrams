// The schemas in data/schemas/, loaded into one validator. site/check-data.ts and the tests both read records through
// it, so a schema is found and held in the same way by each.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';

export const DATA = path.resolve(import.meta.dirname, '..', 'data');
const SCHEMAS = path.join(DATA, 'schemas');

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Every schema's file name, in order. A schema's `$id` is its file name. */
const schemaFiles: string[] = readdirSync(SCHEMAS)
    .filter((file) => file.endsWith('.schema.json'))
    .toSorted();

/**
 * A validator that holds every schema, each under its file name. Strict, so a mistyped keyword is an error. One strict
 * rule is off: that a `required` names only fields its own `properties` lists. A rule in an `if` or a `then` would
 * have to list each field again to say nothing of it.
 */
export function validator(): Ajv2020 {
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
    for (const file of schemaFiles) {
        const schema: unknown = JSON.parse(readFileSync(path.join(SCHEMAS, file), 'utf8'));
        if (!isRecord(schema) || schema['$id'] !== file) {
            throw new Error(`data/schemas/${file} has to have its file name as its $id.`);
        }
        ajv.addSchema(schema);
    }
    return ajv;
}
