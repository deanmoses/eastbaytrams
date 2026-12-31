// The schemas in data/schemas/, loaded into one validator. site/check-data.ts and the tests both read records through
// it, so a schema is found and held in the same way by each.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { ErrorObject } from 'ajv';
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
 * have to list each field again to say nothing of it. Verbose, so an error holds the schema it broke, which `refusals`
 * reads the rule's description from.
 */
export function validator(): Ajv2020 {
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, verbose: true });
    for (const file of schemaFiles) {
        const schema: unknown = JSON.parse(readFileSync(path.join(SCHEMAS, file), 'utf8'));
        if (!isRecord(schema) || schema['$id'] !== file) {
            throw new Error(`data/schemas/${file} has to have its file name as its $id.`);
        }
        ajv.addSchema(schema);
    }
    return ajv;
}

type Refusal = ErrorObject<string, Record<string, unknown>>;

/** A place in a record by its fields, as `names[0].basis`, from the validator's `/names/0/basis`. */
function placeOf(pointer: string): string {
    return pointer
        .split('/')
        .slice(1)
        .map((step) => step.replaceAll('~1', '/').replaceAll('~0', '~'))
        .reduce((place, step) => {
            if (/^\d+$/v.test(step)) return `${place}[${step}]`;
            return place === '' ? step : `${place}.${step}`;
        }, '');
}

/** What a part of a schema says of itself. */
function described(schema: unknown): string | undefined {
    return isRecord(schema) && typeof schema['description'] === 'string' ? schema['description'] : undefined;
}

/** A value as a record writes it, in backticks. */
const written = (value: unknown): string => `\`${typeof value === 'string' ? value : JSON.stringify(value)}\``;

const quoted = (names: unknown[]): string => names.map((name) => written(name)).join(', ');

/**
 * The rule of the `then` or the `else` an error is in, in the schema's own words. An error does not say which rule it
 * is in, and a field forbidden with `false` holds no schema to ask. So the rule is found through the `if` that failed
 * with it: the `if` names the branch, and the error's path in the schema starts with that branch's. Of several, the
 * one furthest into the value and then into the schema is the innermost. The validator writes a path from the start of
 * a shared part, not of the record, so two rules can have the same path, and the place in the value tells them apart.
 */
function branchRule(error: Refusal, all: Refusal[]): string | undefined {
    const [inner] = all
        .filter((other) => other.keyword === 'if')
        .map((other) => {
            const branch = String(other.params['failingKeyword']);
            return {
                at: other.instancePath,
                path: `${other.schemaPath.slice(0, -'if'.length)}${branch}/`,
                rule: described(isRecord(other.parentSchema) ? other.parentSchema[branch] : undefined),
            };
        })
        .filter(
            ({ at, path: start }) =>
                error.schemaPath.startsWith(start) &&
                (error.instancePath === at || error.instancePath.startsWith(`${at}/`)),
        )
        .toSorted((one, other) => other.at.length - one.at.length || other.path.length - one.path.length);
    return inner?.rule;
}

/** The field whose presence brought the rule an error broke: the entry of a `dependentSchemas` it is under. */
function broughtBy(error: Refusal): string | undefined {
    const field = /\/dependentSchemas\/(?<field>[^\/]+)\//v.exec(error.schemaPath)?.groups?.['field'];
    return field === undefined ? undefined : decodeURIComponent(field);
}

/** One error in plain words, without its rule. Undefined for one that only repeats what others say. */
function worded(error: Refusal, all: Refusal[]): string | undefined {
    const place = placeOf(error.instancePath);
    const it = place === '' ? 'it' : `\`${place}\``;
    const { params, parentSchema: parent } = error;
    switch (error.keyword) {
        case 'if': {
            // The errors of the `then` or the `else` say what is wrong, and `branchRule` reads the rule from this one.
            return undefined;
        }
        case 'oneOf': {
            // An error further in says what is wrong with the form that was meant.
            if (all.some((other) => other.instancePath.startsWith(`${error.instancePath}/`))) return undefined;
            return `${it} fits none of the forms it may take`;
        }
        case 'additionalProperties': {
            const name = params['additionalProperty'];
            const fields = isRecord(parent) && isRecord(parent['properties']) ? parent['properties'] : {};
            const listed = Object.keys(fields).filter((field) => fields[field] !== false);
            const lists = listed.length === 0 ? '' : `, which lists: ${quoted(listed)}`;
            return `${it} has a field \`${String(name)}\` that is not in the schema${lists}`;
        }
        case 'false schema': {
            return `${it} may not be held here`;
        }
        case 'required': {
            return `${it} lacks \`${String(params['missingProperty'])}\``;
        }
        case 'dependentRequired': {
            return `${it} has \`${String(params['property'])}\` and so needs \`${String(params['missingProperty'])}\``;
        }
        case 'enum': {
            const allowed = Array.isArray(params['allowedValues']) ? params['allowedValues'] : [];
            return `${it} has to be one of: ${quoted(allowed)}`;
        }
        case 'const': {
            return `${it} has to be ${written(params['allowedValue'])}`;
        }
        case 'not': {
            return `${it} may not be ${written(error.data)}`;
        }
        case 'pattern': {
            if (described(parent) !== undefined) return `${it} is not written as it has to be`;
            break;
        }
        default: {
            break;
        }
    }
    // Any other keyword in the validator's own words, which start with `must`.
    return `${it} ${error.message ?? ''}`;
}

// The errors that the description of their own part of the schema explains: how a text is written, which forms a
// value takes. For any other, that description is of the field and says nothing of the mistake.
const EXPLAINED_BY_ITS_PART = new Set(['oneOf', 'pattern', 'minProperties']);

/**
 * What a schema refused of a value, a line to a problem, in plain words. A line gives the rule that was broken where
 * the error is in a `then` or an `else`: that rule's `description`, which is why each has one. One under a
 * `dependentSchemas` names the field that brought the rule.
 *
 * Of a `oneOf`, each form reports why the value is not of that form, which says nothing of the form that was meant. So
 * those errors are left out, and one line says the value fits no form.
 */
export function refusals(errors: Refusal[] | null | undefined): string[] {
    const forms = new Set(
        (errors ?? []).filter((error) => error.keyword === 'oneOf').map((error) => error.instancePath),
    );
    const all = (errors ?? []).filter(
        (error) => !(forms.has(error.instancePath) && /\/oneOf\/\d+\/[^\/]+$/v.test(error.schemaPath)),
    );
    const lines = all.flatMap((error) => {
        const line = worded(error, all);
        if (line === undefined) return [];
        const brought = broughtBy(error);
        const whole = brought === undefined ? line : `${line}, since \`${brought}\` is held`;
        const rule = EXPLAINED_BY_ITS_PART.has(error.keyword) ? described(error.parentSchema) : branchRule(error, all);
        return [rule === undefined ? whole : `${whole}. ${rule}`];
    });
    return [...new Set(lines)];
}
