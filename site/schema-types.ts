// Writes src/built/schemas/: the TypeScript type of each kind of record that has a schema, made from its schema in
// data/schemas/, with each field's description as its comment. Git ignores what it writes. The schemas are the one
// place a record's shape is written down: never write one of these types by hand.
//
// `npm run check` and `npm run lint` run it first, since both read the types. Usage: node schema-types.ts
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { compile } from 'json-schema-to-typescript';
import { isRecord } from './data-schemas.ts';

const schemas = path.resolve(import.meta.dirname, '..', 'data', 'schemas');
const out = path.join(import.meta.dirname, 'src', 'built', 'schemas');

/** A schema's file as it is written. */
const read = (file: string): unknown => JSON.parse(readFileSync(path.join(schemas, file), 'utf8'));

/** The definition a `$ref` names, as `common.schema.json#/$defs/date` or `#/$defs/place`, from the file it is in. */
function named(ref: unknown, file: string): unknown {
    const [from = '', pointer = ''] = typeof ref === 'string' ? ref.split('#', 2) : [];
    let found: unknown = read(from === '' ? file : from);
    for (const step of pointer.split('/').slice(1)) found = isRecord(found) ? found[step] : undefined;
    return found;
}

/**
 * A schema as the tool can take it. A schema may describe a shared part where it uses it, or add a rule to it there.
 * The tool writes a second copy of a shared object or list for each such place, so there the `$ref` is left by
 * itself, as it is for a shared `oneOf`. Beside a shared text, number or list of words it keeps the description,
 * which becomes the field's comment, and nothing else: a type holds no rule.
 */
function forTypes(schema: unknown, file: string): unknown {
    if (Array.isArray(schema)) return schema.map((entry) => forTypes(entry, file));
    if (!isRecord(schema)) return schema;
    const { $ref: ref, description } = schema;
    if (ref === undefined) {
        return Object.fromEntries(Object.entries(schema).map(([key, value]) => [key, forTypes(value, file)]));
    }
    const shared = named(ref, file);
    const plain =
        isRecord(shared) &&
        (Array.isArray(shared['enum']) || ['string', 'number', 'integer', 'boolean'].includes(String(shared['type'])));
    return plain && description !== undefined ? { description, $ref: ref } : { $ref: ref };
}

// The parts every record shares are written into the file of each type that uses them.
const files = readdirSync(schemas)
    .filter((file) => file.endsWith('.schema.json') && file !== 'common.schema.json')
    .toSorted();
mkdirSync(out, { recursive: true });
await Promise.all(
    files.map(async (file) => {
        const shape = forTypes(read(file), file);
        if (!isRecord(shape)) throw new Error(`data/schemas/${file} is no schema.`);
        const types = await compile(shape, file.replace('.schema.json', ''), {
            cwd: schemas,
            additionalProperties: false,
            bannerComment: '// Built by site/schema-types.ts from data/schemas/. Do not edit.',
            // A list that may not be empty stays a plain list: the check holds its length, not the type.
            ignoreMinAndMaxItems: true,
        });
        // The tool numbers a type it had to write twice, as `Moment1` beside `Moment`. `forTypes` takes away the cause
        // it knows, so this is one it does not.
        const names = new Set(
            types.matchAll(/^export (?:interface|type) (?<name>\w+)/gmv).map((found) => found.groups?.['name'] ?? ''),
        );
        const copy = [...names].find((name) => names.has(/^(?<first>\D+)\d+$/v.exec(name)?.groups?.['first'] ?? ''));
        if (copy !== undefined) {
            throw new Error(
                `data/schemas/${file} makes a second copy of a shared type, ${copy}. ` +
                    'Find what sits beside a $ref to it, and have forTypes in site/schema-types.ts leave it out.',
            );
        }
        writeFileSync(path.join(out, file.replace('.schema.json', '.d.ts')), types);
    }),
);
