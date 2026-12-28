// Writes src/built/schemas/: the TypeScript type of each kind of record that has a schema, made from its schema in
// data/schemas/, with each field's description as its comment. Git ignores what it writes. The schemas are the one
// place a record's shape is written down: never write one of these types by hand.
//
// `npm run check` and `npm run lint` run it first, since both read the types. Usage: node schema-types.ts
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { compileFromFile } from 'json-schema-to-typescript';

const schemas = path.resolve(import.meta.dirname, '..', 'data', 'schemas');
const out = path.join(import.meta.dirname, 'src', 'built', 'schemas');

// The parts every record shares are written into the file of each type that uses them.
const files = readdirSync(schemas)
    .filter((file) => file.endsWith('.schema.json') && file !== 'common.schema.json')
    .toSorted();
mkdirSync(out, { recursive: true });
await Promise.all(
    files.map(async (file) => {
        const types = await compileFromFile(path.join(schemas, file), {
            cwd: schemas,
            additionalProperties: false,
            bannerComment: '// Built by site/schema-types.ts from data/schemas/. Do not edit.',
            // A list that may not be empty stays a plain list: the check holds its length, not the type.
            ignoreMinAndMaxItems: true,
        });
        // The tool numbers a type it had to write twice, as `Moment1` beside `Moment`: a description beside a `$ref`
        // to a shared object does it.
        const names = new Set(
            types.matchAll(/^export (?:interface|type) (?<name>\w+)/gmv).map((found) => found.groups?.['name'] ?? ''),
        );
        const copy = [...names].find((name) => names.has(/^(?<first>\D+)\d+$/v.exec(name)?.groups?.['first'] ?? ''));
        if (copy !== undefined) {
            throw new Error(
                `data/schemas/${file} makes a second copy of a shared type, ${copy}. ` +
                    'Take the description off the $ref and describe the object where it is defined.',
            );
        }
        writeFileSync(path.join(out, file.replace('.schema.json', '.d.ts')), types);
    }),
);
