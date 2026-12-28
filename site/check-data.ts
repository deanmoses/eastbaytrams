// Fails when a record under data/ that has a schema does not fit it, or points at something that is not there. The schemas
// in data/schemas/ say what each record may hold. This adds what a schema cannot say: that a record's id is its
// file's name, that a service's name has a number or a name, that a claim has a quote or a statement, that a work's rights are given in full, that every claim, company and source it names exists, that every street of a run has a basis,
// and that a service's routing rides only streets some track has rails on. It lives in site/ because that is the
// repo's one Node project, whose lint and type check cover it. scripts/lint.sh runs it.
//
// Usage: node site/check-data.ts

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { DATA, validator } from './data-schemas.ts';

/** What a work's rights have to give beside the reason, where that is not the evidence alone. */
const NEEDED_BY_REASON = new Map([
    ['free license', ['evidence', 'license', 'license url', 'credit']],
    ['in copyright', []],
]);

/** Each folder of records under data/, and the schema its files fit. */
const FOLDERS = {
    'evidence/sources': 'source.schema.json',
    'evidence/claims': 'claim.schema.json',
    'rail/companies': 'company.schema.json',
    'rail/tracks': 'track.schema.json',
    'rail/services': 'service.schema.json',
} as const;

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function read(file: string): unknown {
    return JSON.parse(readFileSync(file, 'utf8'));
}

/** Every .json file under a folder, as paths from it, in order. */
function filesUnder(folder: string): string[] {
    return readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.json'))
        .toSorted();
}

const strings = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const records = (value: unknown): Json[] => (Array.isArray(value) ? value.filter((item) => isRecord(item)) : []);

/** Every value held under `key`, at any depth. */
function held(value: unknown, key: string): unknown[] {
    if (Array.isArray(value)) return value.flatMap((item) => held(item, key));
    if (!isRecord(value)) return [];
    return Object.entries(value).flatMap(([name, inner]) => [...(name === key ? [inner] : []), ...held(inner, key)]);
}

const ajv = validator();

const problems: string[] = [];
const loaded = new Map<string, Map<string, Json>>();

// A folder of records that FOLDERS does not name would never be checked. So a JSON file in a folder of data/ has to be
// in one that it names, or be a schema.
const known = [...Object.keys(FOLDERS), 'schemas'];
const loose = new Set([path.join('rail', 'off-track.json')]);
for (const file of filesUnder(DATA).filter((name) => name.includes(path.sep))) {
    if (!loose.has(file) && known.every((folder) => !file.startsWith(folder + path.sep))) {
        problems.push(`data/${file}: no schema is named for its folder in FOLDERS, in site/check-data.ts`);
    }
}

for (const [folder, schema] of Object.entries(FOLDERS)) {
    const fits = ajv.getSchema(schema);
    if (fits === undefined) throw new Error(`data/schemas/${schema} is missing.`);
    const byId = new Map<string, Json>();
    for (const file of filesUnder(path.join(DATA, folder))) {
        const where = `data/${folder}/${file}`;
        const record = read(path.join(DATA, folder, file));
        if (fits(record) !== true) {
            problems.push(
                ...(fits.errors ?? []).map((error) => `${where}: ${error.instancePath} ${error.message ?? ''}`),
            );
        }
        if (!isRecord(record)) continue;
        const id = file.slice(0, -'.json'.length);
        if (record['id'] !== id) problems.push(`${where}: its id has to be ${id}, the file's name`);
        byId.set(id, record);
    }
    loaded.set(folder, byId);
}

const claims = loaded.get('evidence/claims') ?? new Map<string, Json>();
const companies = loaded.get('rail/companies') ?? new Map<string, Json>();
const tracks = loaded.get('rail/tracks') ?? new Map<string, Json>();
const services = loaded.get('rail/services') ?? new Map<string, Json>();

const sources = loaded.get('evidence/sources') ?? new Map<string, Json>();

for (const [id, claim] of claims) {
    if (claim['quote'] === undefined && claim['statement'] === undefined) {
        problems.push(`claim ${id}: it has neither a quote nor a statement`);
    }
    const { source } = claim;
    if (typeof source !== 'string') continue;
    if (!sources.has(source)) problems.push(`claim ${id}: no source ${source} in data/evidence/sources/`);
    if (!id.startsWith(`${source}/`)) problems.push(`claim ${id}: its id has to start with its source, ${source}`);
}

for (const [kind, all] of [
    ['source', sources],
    ['company', companies],
    ['track', tracks],
    ['service', services],
] as const) {
    for (const [id, record] of all) {
        for (const claim of held(record, 'claims').flatMap((list) => strings(list))) {
            if (!claims.has(claim)) problems.push(`${kind} ${id}: no claim ${claim} in data/evidence/claims/`);
        }
        for (const company of held(record, 'company')) {
            if (typeof company === 'string' && !companies.has(company)) {
                problems.push(`${kind} ${id}: no company ${company} in data/rail/companies/`);
            }
        }
        // A work's rights: a license has to be named in full, and any reason but copyright needs its evidence.
        const rights = record['rights'];
        if (isRecord(rights)) {
            const needed = NEEDED_BY_REASON.get(String(rights['reason'])) ?? ['evidence'];
            for (const field of needed) {
                if (rights[field] === undefined) {
                    problems.push(`${kind} ${id}: rights of "${String(rights['reason'])}" need \`${field}\``);
                }
            }
        }
        for (const name of records(record['names'])) {
            if (name['number'] === undefined && name['name'] === undefined) {
                problems.push(`${kind} ${id}: a name has neither a number nor a name`);
            }
        }
        // A track's runs are its own, and a service's are those of its routings.
        const runs = [
            ...records(record['runs']),
            ...records(record['routings']).flatMap((routing) => records(routing['runs'])),
        ];
        for (const run of runs) {
            const along = strings(run['along']);
            const own = records(run['street basis']).flatMap((entry) => strings(entry['streets']));
            for (const street of own) {
                if (!along.includes(street))
                    problems.push(`${kind} ${id}: a street basis is for ${street}, which the run is not along`);
            }
            if (run['basis'] !== undefined) continue;
            for (const street of along) {
                if (!own.includes(street)) problems.push(`${kind} ${id}: ${street} has no basis`);
            }
        }
        for (const street of records(record['use']).flatMap((entry) => strings(entry['streets']))) {
            if (runs.every((run) => !strings(run['along']).includes(street))) {
                problems.push(`${kind} ${id}: its use names ${street}, which no run of it is along`);
            }
        }
    }
}

// A track is one street with its two ends, or, where it is not yet moved to that shape, a bundle of runs.
for (const [id, track] of tracks) {
    const one = ['street', 'from', 'to', 'basis'].filter((field) => track[field] !== undefined);
    if (track['runs'] === undefined ? one.length < 4 : one.length > 0) {
        problems.push(`track ${id}: it holds either \`runs\`, or all of \`street\`, \`from\`, \`to\` and \`basis\``);
    }
    for (const entry of records(track['use'])) {
        const given = track['runs'] === undefined ? entry['streets'] : entry['between'];
        if (given !== undefined) problems.push(`track ${id}: its use names a place in the other shape's way`);
    }
}
// A run of legs names its tracks. Each leg ends where the next begins: at the next track's street, the next leg
// starting from this one's, or at a place both name. Whether a cross street really meets the track is not checked.
for (const [id, service] of services) {
    for (const run of records(service['routings']).flatMap((routing) => records(routing['runs']))) {
        const legs = records(run['legs']).map((leg) => {
            const track = tracks.get(String(leg['track']));
            const [start, end] = strings(leg['between']);
            if (track === undefined)
                problems.push(`service ${id}: no track ${String(leg['track'])} in data/rail/tracks/`);
            else if (typeof track['street'] !== 'string') {
                problems.push(`service ${id}: a leg rides ${String(leg['track'])}, which is not yet one street`);
            }
            if (run['basis'] === undefined && leg['basis'] === undefined) {
                problems.push(`service ${id}: its leg on ${String(leg['track'])} has no basis`);
            }
            return { track: String(leg['track']), street: String(track?.['street']), start, end };
        });
        for (const [at, leg] of legs.slice(1).entries()) {
            const before = legs[at];
            const turns = before?.end === leg.street && leg.start === before.street;
            if (!turns && before?.end !== leg.start) {
                problems.push(`service ${id}: its leg on ${leg.track} does not begin where the leg before it ends`);
            }
        }
    }
}

// A stub is a service known only from its rails. It holds nothing a source would give, so the mark cannot outlive
// what it says; it names tracks that are there, none that another stub names, and at least one stretch that no
// service's leg rides, since rails a known service explains show no other service.
const ridden = new Set(
    [...services.values()]
        .flatMap((service) => records(service['routings']))
        .flatMap((routing) => records(routing['runs']))
        .flatMap((run) => records(run['legs']))
        .map((leg) => String(leg['track'])),
);
const stubbed = new Map<string, string>();
for (const [id, service] of services) {
    const { stub } = service;
    if (!isRecord(stub)) {
        if (service['routings'] === undefined) problems.push(`service ${id}: it has neither \`routings\` nor \`stub\``);
        continue;
    }
    for (const field of ['when', 'names', 'routings']) {
        if (service[field] !== undefined) problems.push(`service ${id}: a stub holds no \`${field}\``);
    }
    const named = records(stub['tracks']);
    for (const part of named) {
        const name = String(part['track']);
        const track = tracks.get(name);
        if (track === undefined) problems.push(`service ${id}: no track ${name} in data/rail/tracks/`);
        else if (part['between'] !== undefined && track['runs'] !== undefined) {
            problems.push(`service ${id}: it is known between two streets of ${name}, which is not yet one street`);
        }
        const key = `${name} ${strings(part['between']).join(' to ')}`;
        const other = stubbed.get(key);
        if (other !== undefined)
            problems.push(`service ${id}: the stub ${other} is known from the same rails, ${name}`);
        stubbed.set(key, id);
    }
    if (named.every((part) => part['between'] === undefined && ridden.has(String(part['track'])))) {
        problems.push(`service ${id}: a service's legs ride all the rails this stub is known from`);
    }
}

const along = (record: Json): string[] => records(record['runs']).flatMap((run) => strings(run['along']));
const rails = new Set([...tracks.values()].flatMap((track) => [...along(track), ...strings([track['street']])]));
// A routing on a street no track rides is refused, but for those data/rail/off-track.json lists with a reason. An
// entry there that is no longer one is refused too, so the list cannot go stale.
const listed = read(path.join(DATA, 'rail', 'off-track.json'));
const accepted = new Set(
    Object.entries(isRecord(listed) && isRecord(listed['accepted']) ? listed['accepted'] : {}).flatMap(
        ([service, streets]) =>
            isRecord(streets) ? Object.keys(streets).map((street) => `${service}: ${street}`) : [],
    ),
);
for (const [id, service] of services) {
    for (const street of new Set(records(service['routings']).flatMap((routing) => along(routing)))) {
        if (rails.has(street)) continue;
        if (!accepted.delete(`${id}: ${street}`)) {
            problems.push(`service ${id}: a routing rides ${street}, which no track in data/rail/tracks/ has`);
        }
    }
}
for (const entry of accepted) problems.push(`data/rail/off-track.json lists ${entry}, which is not off track`);

for (const problem of problems) console.log(problem);
const count = loaded.values().reduce((sum, all) => sum + all.size, 0);
console.log(`${String(problems.length)} problems in ${String(count)} records with a schema under data/`);
process.exitCode = problems.length > 0 ? 1 : 0;
