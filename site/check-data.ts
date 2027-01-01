// Fails when a record under data/ that has a schema does not fit it, or when the built map file,
// maps/network/data/network.geojson, does not fit its own. The schemas in data/schemas/ hold every rule about one
// record's own fields. This holds the rules that need another record, a file's name or a doc:
//
// - Order: a record's fields, at every depth, go in the order its schema lists them.
// - Ids: a record's id is its file's name, a track's is made of its street and town, and a street's of its name and
//   town.
// - Names of other records: every town, service, track, trace, company, source, claim and photograph that a record,
//   photos/images.json or the built map names is a record.
// - Tracks and services: a track lies in a street of its town, every street of a run has a basis, and a routing
//   rides only streets some track has rails on.
// - Photographs: nothing free as published before 1931 is dated later, a printed photograph is no younger than its
//   print, a repeat names another photograph, and photos/images.json fits its schema and holds only photographs.
// - Claims: every claim is cited by a record or named in docs/research/, a trace's page cites only the trace's own
//   claims, no page's copy cites a claim whose source was not opened, the claims read at one site agree on whether
//   its links ask for a subscription, and only a claim read in a newspaper or a magazine has a headline.
// - Neighborhoods: one has towns, services and traces that are records, shares its name with no town, qualifies on
//   claims that hold a source's own words and name the thing, names no service whose rails the built map draws far from
//   its center and every service it draws through its middle, and leads its page with a photograph of it or of a trace
//   of it.
// - Links: a link in a page's copy leads to a record that has a page or to an address on the web, never to its own
//   page, and no field of a page holds a bracket, asterisk or backtick but those that make a link in a `text`.
//
// It lives in site/ because that is the repo's one Node project, whose lint and type check cover it. scripts/lint.sh
// runs it.
//
// Usage: node site/check-data.ts

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { DATA, isRecord, refusals, validator } from './data-schemas.ts';
import { addressesOf, faultsOf, partsOf, strayIn } from './src/lib/links/links.ts';
import { plain } from './src/lib/rail/records.ts';

/** Each folder of records under data/, and the schema its files fit. */
const FOLDERS = {
    'evidence/sources': 'source.schema.json',
    'evidence/claims': 'claim.schema.json',
    'rail/companies': 'company.schema.json',
    'rail/neighborhoods': 'neighborhood.schema.json',
    'rail/photos': 'photo.schema.json',
    'rail/tracks': 'track.schema.json',
    'rail/services': 'service.schema.json',
    'rail/streets': 'street.schema.json',
    'rail/towns': 'town.schema.json',
    'rail/traces': 'trace.schema.json',
} as const;

type Json = Record<string, unknown>;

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

/** A value that is text, or no text where it is anything else. */
const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');

const records = (value: unknown): Json[] => (Array.isArray(value) ? value.filter((item) => isRecord(item)) : []);

/** Every value held under `key`, at any depth. */
function held(value: unknown, key: string): unknown[] {
    if (Array.isArray(value)) return value.flatMap((item) => held(item, key));
    if (!isRecord(value)) return [];
    return Object.entries(value).flatMap(([name, inner]) => [...(name === key ? [inner] : []), ...held(inner, key)]);
}

/** Every text held at any depth, with the name of the field it is in. */
function wordsIn(value: unknown, field = ''): [field: string, words: string][] {
    if (typeof value === 'string') return [[field, value]];
    if (Array.isArray(value)) return value.flatMap((item) => wordsIn(item, field));
    if (!isRecord(value)) return [];
    return Object.entries(value).flatMap(([name, inner]) => wordsIn(inner, name));
}

const ajv = validator();

/** The schema a `$ref` leads to, as `common.schema.json#/$defs/when` or `#/$defs/place`, and the file it is in. */
function resolved(node: unknown, file: string): [node: unknown, file: string] {
    if (!isRecord(node) || typeof node['$ref'] !== 'string') return [node, file];
    const [from = '', pointer = ''] = node['$ref'].split('#', 2);
    const home = from === '' ? file : from;
    let found: unknown = ajv.getSchema(home)?.schema;
    for (const step of pointer.split('/').slice(1)) found = isRecord(found) ? found[step] : undefined;
    return resolved(found, home);
}

/**
 * Where a value's fields, at any depth, are not in the order its schema lists them. A field the schema does not list
 * is the schema's check's to refuse. Of a `oneOf`, the shape that has all the value's fields is the one it is held to.
 * It follows `properties`, `items`, `$ref` and `oneOf`, which is all a record's schema uses: teach it any other keyword
 * that comes to hold an object, or what is under it goes unchecked.
 */
function outOfOrder(value: unknown, schema: unknown, file: string, at = ''): string[] {
    const [node, home] = resolved(schema, file);
    if (!isRecord(node)) return [];
    if (Array.isArray(value)) {
        return value.flatMap((item, index) => outOfOrder(item, node['items'], home, `${at}[${String(index)}]`));
    }
    if (!isRecord(value)) return [];
    const keys = Object.keys(value);
    const fields = (shape: unknown): Json =>
        isRecord(shape) && isRecord(shape['properties']) ? shape['properties'] : {};
    const shapes = Array.isArray(node['oneOf']) ? node['oneOf'].map((one) => resolved(one, home)) : [];
    const [shape, from] = shapes.find(([one]) => keys.every((key) => Object.hasOwn(fields(one), key))) ?? [node, home];
    const listed = fields(shape);
    const sorted = Object.keys(listed).filter((key) => keys.includes(key));
    const wrong = keys.length === sorted.length && keys.some((key, index) => key !== sorted[index]);
    return [
        ...(wrong
            ? [`${at === '' ? 'its fields' : `the fields of ${at}`} go in the schema's order: ${sorted.join(', ')}`]
            : []),
        ...keys.flatMap((key) => outOfOrder(value[key], listed[key], from, at === '' ? key : `${at}.${key}`)),
    ];
}

const problems: string[] = [];
const loaded = new Map<string, Map<string, Json>>();

// A folder of records that FOLDERS does not name would never be checked. So a JSON file in a folder of data/ has to be
// in one that it names, or be a schema.
const known = [...Object.keys(FOLDERS), 'schemas'];
for (const file of filesUnder(DATA).filter((name) => name.includes(path.sep))) {
    if (known.every((folder) => !file.startsWith(folder + path.sep))) {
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
            problems.push(...refusals(fits.errors).map((line) => `${where}: ${line}`));
        }
        if (!isRecord(record)) continue;
        problems.push(...outOfOrder(record, fits.schema, schema).map((found) => `${where}: ${found}`));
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
const traces = loaded.get('rail/traces') ?? new Map<string, Json>();
const photos = loaded.get('rail/photos') ?? new Map<string, Json>();
const streets = loaded.get('rail/streets') ?? new Map<string, Json>();
const places = loaded.get('rail/towns') ?? new Map<string, Json>();
const neighborhoods = loaded.get('rail/neighborhoods') ?? new Map<string, Json>();

for (const [id, claim] of claims) {
    const { source } = claim;
    if (typeof source !== 'string') continue;
    if (!sources.has(source)) problems.push(`claim ${id}: no source ${source} in data/evidence/sources/`);
    if (!id.startsWith(`${source}/`)) problems.push(`claim ${id}: its id has to start with its source, ${source}`);
}

// A site asks every reader for a subscription or none: a claim that leaves `access` out beside one that has it was
// forgotten, and its note would send a reader to a wall unwarned.
const hostOf = (claim: Json): string | undefined => {
    const url = textOf(claim['url']);
    return URL.canParse(url) ? new URL(url).host : undefined;
};
const walled = new Map<string, string>();
for (const [id, claim] of claims) {
    const host = hostOf(claim);
    if (host !== undefined && claim['access'] !== undefined) walled.set(host, id);
}
for (const [id, claim] of claims) {
    const like = walled.get(hostOf(claim) ?? '');
    if (like !== undefined && claim['access'] === undefined) {
        problems.push(`claim ${id}: it has no access, and ${like}, read at the same site, has one`);
    }
}

// A headline is of an item in a run of issues. A work that is one piece has its own title, and a note would show both.
const ISSUED = new Set(['newspaper', 'magazine']);
for (const [id, claim] of claims) {
    const type = textOf(sources.get(textOf(claim['source']))?.['type']);
    if (claim['headline'] !== undefined && !ISSUED.has(type)) {
        problems.push(`claim ${id}: it has a headline, and its source is no newspaper or magazine`);
    }
}

// A claim has to be cited by a record, in `claims` or `against`, or named in the research, where it is something to read.
const cited = new Set<string>();
for (const all of [sources, companies, tracks, services, streets, traces, places, neighborhoods]) {
    for (const record of all.values()) {
        for (const claim of [...held(record, 'claims'), ...held(record, 'against')].flatMap((list) => strings(list))) {
            cited.add(claim);
        }
    }
}
const researchFolder = path.join(DATA, '..', 'docs', 'research');
const research = readdirSync(researchFolder)
    .filter((name) => name.endsWith('.md'))
    .map((name) => readFileSync(path.join(researchFolder, name), 'utf8'))
    .join('\n');
for (const id of claims.keys()) {
    if (!cited.has(id) && !research.includes(`data/evidence/claims/${id}.json`)) {
        problems.push(`claim ${id}: no record cites it and no file in docs/research/ names it`);
    }
}

for (const [kind, all] of [
    ['source', sources],
    ['company', companies],
    ['track', tracks],
    ['service', services],
    ['street', streets],
    ['trace', traces],
    ['town', places],
    ['neighborhood', neighborhoods],
    ['photo', photos],
] as const) {
    for (const [id, record] of all) {
        for (const claim of [...held(record, 'claims'), ...held(record, 'against')].flatMap((list) => strings(list))) {
            if (!claims.has(claim)) problems.push(`${kind} ${id}: no claim ${claim} in data/evidence/claims/`);
        }
        // A fact resting only on claims that do not name the thing is our fit, and has to say how it follows.
        for (const basis of held(record, 'basis')) {
            if (!isRecord(basis) || basis['reasoning'] !== undefined) continue;
            const rests = strings(basis['claims']);
            if (rests.length > 0 && rests.every((claim) => claims.get(claim)?.['unnamed'] === true)) {
                problems.push(`${kind} ${id}: a basis rests only on claims that name nothing, and gives no reasoning`);
            }
        }
        for (const company of held(record, 'company')) {
            if (typeof company === 'string' && !companies.has(company)) {
                problems.push(`${kind} ${id}: no company ${company} in data/rail/companies/`);
            }
        }
        const rights = record['rights'];
        // What is free for being published before 1931 is dated before it: a photograph by its `date`, a work by `issued`.
        const dated = /\d{4}/v.exec(textOf(record['date'] ?? record['issued']))?.[0];
        if (
            isRecord(rights) &&
            rights['reason'] === 'published before 1931' &&
            dated !== undefined &&
            dated >= '1931'
        ) {
            problems.push(`${kind} ${id}: its rights are "published before 1931", and it is dated ${dated}`);
        }
    }
}

// A track's id is its first owner's code, its street, its town where it has one, and a side where one owner has two
// tracks in the street. Nothing holds that the code is the owner's.
const worded = (text: string): string =>
    text
        .toLowerCase()
        .replaceAll(/[^a-z0-9]+/gv, '-')
        .replaceAll(/^-|-$/gv, '');
for (const [id, track] of tracks) {
    const street = worded(String(track['street']));
    const base = typeof track['town'] === 'string' ? `${street}-${worded(track['town'])}` : street;
    const rest = id.replace(/^(?:ot|ess|key|sp)-/v, '');
    if (rest === id || ![base, ...['north', 'south', 'east', 'west'].map((side) => `${base}-${side}`)].includes(rest)) {
        problems.push(`track ${id}: its id has to be ot, ess, key or sp, then ${base}, then a side where it needs one`);
    }
}
// Tracks side by side name each other, and lie in one street.
for (const [id, track] of tracks) {
    for (const other of strings(track['beside'])) {
        const beside = tracks.get(other);
        if (beside === undefined) problems.push(`track ${id}: no track ${other} in data/rail/tracks/`);
        else if (
            !strings(beside['beside']).includes(id) ||
            beside['street'] !== track['street'] ||
            beside['town'] !== track['town']
        ) {
            problems.push(`track ${id}: it is beside ${other}, which is not in its street or does not name it back`);
        }
    }
}
// An end marked as one the rails or the cars went on from is an end of its track or its run.
for (const [id, track] of tracks) {
    for (const mark of records(track['goes on'])) {
        if (mark['at'] !== track['from'] && mark['at'] !== track['to']) {
            problems.push(`track ${id}: it goes on at "${String(mark['at'])}", which is neither of its ends`);
        }
    }
}
const slugs = new Map<string, string>();
for (const [id, service] of services) {
    for (const run of records(service['routings']).flatMap((routing) => records(routing['runs']))) {
        const legs = records(run['legs']);
        const ends = new Set([strings(legs[0]?.['between'])[0], strings(legs.at(-1)?.['between'])[1]]);
        for (const mark of records(run['goes on'])) {
            if (!ends.has(String(mark['at']))) {
                problems.push(`service ${id}: a run goes on at "${String(mark['at'])}", which is neither of its ends`);
            }
        }
    }
    const page = service['page'];
    if (!isRecord(page)) continue;
    const slug = String(page['slug']);
    const taken = slugs.get(slug);
    if (taken !== undefined) problems.push(`service ${id}: its page's slug is service ${taken}'s too`);
    slugs.set(slug, id);
}
// The companies that ran a service are in the order they ran it, each passing it to the next by its `successor`,
// and each is dated where there are two. The rails a service rode were a company's of that same line: its own, one
// it took over, or one that took it over. So a train never rides another company's rails unseen. Rails that passed to a
// company that is no successor, as the Southern Pacific's did to the Key System, need only one owner of that line.
const successorOf = (company: string): string | undefined => {
    const next = companies.get(company)?.['successor'];
    return isRecord(next) ? String(next['company']) : undefined;
};
const passedTo = (from: string, to: string): boolean => {
    const seen = new Set<string>();
    let at: string | undefined = from;
    while (at !== undefined && at !== to && !seen.has(at)) {
        seen.add(at);
        at = successorOf(at);
    }
    return at === to;
};
for (const [id, service] of services) {
    const operators = records(service['operators']);
    const ran = operators.map((operator) => String(operator['company']));
    for (const [at, company] of ran.entries()) {
        const next = ran[at + 1];
        if (next !== undefined && next !== company && successorOf(company) !== next) {
            problems.push(
                `service ${id}: its operators name ${company} and then ${next}, which is not ${company}'s \`successor\`. ` +
                    'List them in the order they ran it',
            );
        }
    }
    if (new Set(ran).size > 1 && operators.some((operator) => !isRecord(operator['when']))) {
        problems.push(`service ${id}: it has two operators, so each needs a \`when\``);
    }
    const last = ran.at(-1);
    const ridden = new Set([
        ...records(service['routings'])
            .flatMap((routing) => records(routing['runs']))
            .flatMap((run) => records(run['legs']))
            .map((leg) => String(leg['track'])),
        ...records(isRecord(service['stub']) ? service['stub']['tracks'] : []).map((entry) => String(entry['track'])),
    ]);
    for (const [track, record] of tracks) {
        const named = records(record['use']).some((use) => strings(use['services']).includes(id));
        if (named && !ridden.has(track)) {
            problems.push(`track ${track}: a \`use\` of it names the service ${id}, which does not ride it`);
        }
    }
    for (const track of ridden) {
        const owners = records(tracks.get(track)?.['owners']).map((entry) => String(entry['company']));
        if (
            last !== undefined &&
            owners.length > 0 &&
            owners.every((owner) => !passedTo(owner, last) && !passedTo(last, owner))
        ) {
            const whose = owners.join(' and ');
            problems.push(
                `service ${id}: it rides ${track}, which was ${whose}'s, and no \`successor\` joins ${whose} and ` +
                    `${last}, which ran it. Name the company whose rails they were, or the one that ran the service`,
            );
        }
    }
}
// The towns are those whose limits the map is cut by, each once, and no two pages share an address. A town named by
// a track, a trace, a photograph or the built map is one of them, and a town's photograph is a record.
const townNames = new Set<string>();
const townSlugs = new Set<unknown>();
for (const [id, town] of places) {
    const name = String(town['name']);
    const page = isRecord(town['page']) ? town['page'] : {};
    const { photo, slug } = page;
    if (townNames.has(name)) problems.push(`town ${id}: another town has its name, ${name}`);
    if (townSlugs.has(slug)) problems.push(`town ${id}: its page's slug is another town's too`);
    townNames.add(name);
    if (slug !== undefined) townSlugs.add(slug);
    if (typeof photo === 'string' && !photos.has(photo)) {
        problems.push(`town ${id}: no photograph ${photo} in data/rail/photos/`);
    }
}
const TOWNS = 'maps/network/data/towns.json';
const limits = records(read(path.join(DATA, '..', TOWNS))).map((town) => String(town['name']));
for (const name of limits) {
    if (!townNames.has(name)) problems.push(`${TOWNS}: ${name} has no record in data/rail/towns/`);
}
for (const [id, town] of places) {
    if (!limits.includes(String(town['name']))) problems.push(`town ${id}: ${TOWNS} has no ${String(town['name'])}`);
}
const noTown = (town: unknown): town is string => typeof town === 'string' && !townNames.has(town);
for (const [id, track] of tracks) {
    if (noTown(track['town'])) problems.push(`track ${id}: no town named ${track['town']} in data/rail/towns/`);
}
// A street's id is its name of today and its town where it has one. Some track lies in it, in that town or in none
// as the record says, so a street has a record only where rails lay, and every town a name was used in is a record.
for (const [id, street] of streets) {
    const name = worded(String(street['street']));
    const base = typeof street['town'] === 'string' ? `${name}-${worded(street['town'])}` : name;
    if (id !== base) problems.push(`street ${id}: its id has to be ${base}, its street and its town`);
    if (noTown(street['town'])) problems.push(`street ${id}: no town named ${street['town']} in data/rail/towns/`);
    const lies = tracks
        .values()
        .some((track) => track['street'] === street['street'] && track['town'] === street['town']);
    if (!lies) {
        problems.push(
            `street ${id}: no track in data/rail/tracks/ has its \`street\` and its \`town\`, so no cars ran on it`,
        );
    }
    const today = records(street['today']).flatMap((entry) => strings(entry['towns']));
    if (new Set(today).size < today.length) problems.push(`street ${id}: a town is in two entries of its \`today\``);
    for (const town of [...today, ...records(street['formerly']).flatMap((entry) => strings(entry['towns']))]) {
        if (noTown(town)) problems.push(`street ${id}: a name of it is in ${town}, no town of data/rail/towns/`);
    }
}
// A photograph names only what is there, and the photograph that leads a page is a record.
for (const [id, photo] of photos) {
    const town = isRecord(photo['place']) ? photo['place']['town'] : undefined;
    if (noTown(town)) problems.push(`photo ${id}: it is in ${town}, no town of data/rail/towns/`);
    for (const [field, all, folder] of [
        ['tracks', tracks, 'rail/tracks'],
        ['services', services, 'rail/services'],
        ['traces', traces, 'rail/traces'],
        ['companies', companies, 'rail/companies'],
        ['neighborhoods', neighborhoods, 'rail/neighborhoods'],
    ] as const) {
        for (const name of strings(photo[field])) {
            if (!all.has(name))
                problems.push(`photo ${id}: no ${name} in data/${folder}/, which its \`${field}\` name`);
        }
    }
    for (const car of records(photo['cars'])) {
        const { service } = car;
        if (typeof service === 'string' && !services.has(service)) {
            problems.push(`photo ${id}: a car of it is of ${service}, which is not in data/rail/services/`);
        }
    }
    const printed = isRecord(photo['printed in']) ? photo['printed in'] : {};
    const { source } = printed;
    if (typeof source === 'string' && !sources.has(source)) {
        problems.push(`photo ${id}: it was printed in ${source}, which is not in data/evidence/sources/`);
    }
    // A printed photograph gives its issue's day only where the work is a run of issues, and is no younger than it.
    const work = typeof source === 'string' ? sources.get(source) : undefined;
    if (work !== undefined) {
        const run = ['directory', 'magazine', 'newspaper'].includes(String(work['type']));
        if (run !== (printed['issued'] !== undefined)) {
            problems.push(`photo ${id}: \`printed in\` gives \`issued\` for a run of issues, and for no other work`);
        }
        const out = textOf(printed['issued'] ?? work['issued']);
        const taken = plain(String(photo['date']));
        const length = Math.min(out.length, taken.length);
        if (taken.slice(0, length) > out.slice(0, length)) {
            problems.push(`photo ${id}: it is dated ${taken}, after ${out}, when it was printed`);
        }
    }
    const better = photo['repeat of'];
    if (typeof better === 'string' && (!photos.has(better) || better === id)) {
        problems.push(`photo ${id}: it is a repeat of ${better}, which is no other photograph`);
    }
}
for (const [kind, all] of [
    ['service', services],
    ['company', companies],
    ['trace', traces],
    ['neighborhood', neighborhoods],
] as const) {
    for (const [id, record] of all) {
        const lead = isRecord(record['page']) ? record['page']['photo'] : undefined;
        if (typeof lead === 'string' && !photos.has(lead)) {
            problems.push(`${kind} ${id}: no photograph ${lead} in data/rail/photos/`);
        }
    }
}
// What photos/publish.py stored is of photographs that have a record.
const fitsImages = ajv.getSchema('photo-images.schema.json');
if (fitsImages === undefined) throw new Error('data/schemas/photo-images.schema.json is missing.');
const IMAGES = 'photos/images.json';
const images = read(path.join(DATA, '..', IMAGES));
if (fitsImages(images) !== true) {
    problems.push(...refusals(fitsImages.errors).map((line) => `${IMAGES}: ${line}`));
}
for (const id of Object.keys(isRecord(images) ? images : {})) {
    if (!photos.has(id)) problems.push(`${IMAGES}: no photograph ${id} in data/rail/photos/`);
}
// A trace is in a town that has a record, names services that are there, and shares its page's address with no other.
const traceSlugs = new Map<string, string>();
for (const [id, trace] of traces) {
    if (!townNames.has(String(trace['town']))) {
        problems.push(`trace ${id}: its town ${String(trace['town'])} is no town of data/rail/towns/`);
    }
    for (const service of strings(trace['services'])) {
        if (!services.has(service)) problems.push(`trace ${id}: no service ${service} in data/rail/services/`);
    }
    const partOf = typeof trace['part of'] === 'string' ? trace['part of'] : undefined;
    const whole = partOf === undefined ? undefined : traces.get(partOf);
    if (partOf !== undefined && (whole === undefined || whole['part of'] !== undefined)) {
        problems.push(`trace ${id}: it is part of ${partOf}, which is no trace or is a part itself`);
    }
    if (whole !== undefined && (whole['status'] !== trace['status'] || whole['kind'] !== trace['kind'])) {
        problems.push(`trace ${id}: it has not the status and the kind of the trace it is part of`);
    }
    if (!isRecord(trace['page'])) continue;
    const slug = String(trace['page']['slug']);
    const taken = traceSlugs.get(slug);
    if (taken !== undefined) problems.push(`trace ${id}: its page's slug is trace ${taken}'s too`);
    traceSlugs.set(slug, id);
}
// A trace's story says no more than the trace rests on: a passage's claims are among the trace's own.
for (const [id, trace] of traces) {
    const own = new Set(held(trace['basis'], 'claims').flatMap((list) => strings(list)));
    const against = new Set(held(trace['basis'], 'against').flatMap((list) => strings(list)));
    const page = isRecord(trace['page']) ? trace['page'] : {};
    for (const claim of [...held(page, 'claims'), ...held(page, 'against')].flatMap((list) => strings(list))) {
        if (!own.has(claim) && !against.has(claim)) {
            problems.push(`trace ${id}: its page cites ${claim}, which is not in the trace's basis`);
        }
    }
}
// A page's copy cites only what was read: a claim taken from research notes, whose source nobody opened, shows a
// reader our words for the source and none of its own.
for (const [kind, all] of [
    ['service', services],
    ['town', places],
    ['company', companies],
    ['trace', traces],
    ['neighborhood', neighborhoods],
] as const) {
    for (const [id, record] of all) {
        const page = isRecord(record['page']) ? record['page'] : {};
        for (const claim of [...held(page, 'claims'), ...held(page, 'against')].flatMap((list) => strings(list))) {
            if (claims.get(claim)?.['medium'] === 'not opened') {
                problems.push(`${kind} ${id}: its page cites ${claim}, whose source was not opened. Read it first`);
            }
        }
    }
}
// A link in a page's copy leads to a record that has a page, or to an address on the web, and never to its own
// page. A bracket or an asterisk that is part of no link would show on the page as typed.
const paged = (all: Map<string, Json>): { id: string; page?: { slug: string } }[] =>
    [...all].map(([id, record]) => {
        const slug = isRecord(record['page']) ? record['page']['slug'] : undefined;
        return typeof slug === 'string' ? { id, page: { slug } } : { id };
    });
const addresses = addressesOf({
    service: paged(services),
    company: paged(companies),
    town: paged(places),
    trace: paged(traces),
    neighborhood: paged(neighborhoods),
});
for (const [kind, all] of [
    ['service', services],
    ['town', places],
    ['company', companies],
    ['trace', traces],
    ['neighborhood', neighborhoods],
] as const) {
    for (const [id, record] of all) {
        const page = isRecord(record['page']) ? record['page'] : {};
        // A neighborhood's page and a trace's draw the summary under the heading, with its links, as they do a passage.
        const linked = kind === 'neighborhood' || kind === 'trace' ? ['text', 'summary'] : ['text'];
        for (const text of linked.flatMap((field) => held(page, field)).map((one) => textOf(one))) {
            const faults = [
                ...faultsOf(text, addresses),
                ...(partsOf(text).some((part) => part.to === `${kind}:${id}`) ? ['links to its own page'] : []),
            ];
            problems.push(...faults.map((fault) => `${kind} ${id}: "${text}" ${fault}`));
        }
        // Only those take a link: a page draws every other field as it is typed.
        for (const [field, words] of wordsIn(page)) {
            const stray = linked.includes(field) ? undefined : strayIn(words);
            if (stray !== undefined)
                problems.push(`${kind} ${id}: its \`${field}\`, "${words}", has a ${stray}, and it takes no link`);
        }
    }
}
// A track and a service never share an id: a service's id is what the pages join on.
for (const id of tracks.keys()) {
    if (services.has(id)) problems.push(`track ${id}: a service has this id, so the track needs another`);
}
// A street name that is in two towns says which on every track that has it.
const towns = new Map<string, Set<unknown>>();
for (const track of tracks.values()) {
    const street = String(track['street']);
    towns.set(street, (towns.get(street) ?? new Set()).add(track['town']));
}
for (const [id, track] of tracks) {
    const among = towns.get(String(track['street']));
    if (among !== undefined && among.size > 1 && track['town'] === undefined) {
        problems.push(`track ${id}: another track in a street of its name has a \`town\`, so it needs one`);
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

// A stub is a service known only from its rails. It names tracks that are there, none that another stub names.
const stubbed = new Map<string, string>();
for (const [id, service] of services) {
    const { stub } = service;
    if (!isRecord(stub)) continue;
    const named = records(stub['tracks']);
    for (const part of named) {
        const name = String(part['track']);
        const track = tracks.get(name);
        if (track === undefined) problems.push(`service ${id}: no track ${name} in data/rail/tracks/`);
        const key = `${name} ${strings(part['between']).join(' to ')}`;
        const other = stubbed.get(key);
        if (other !== undefined)
            problems.push(`service ${id}: the stub ${other} is known from the same rails, ${name}`);
        stubbed.set(key, id);
    }
}

// What ran on a track is a fact about a service, so a track no service names says nothing of whether trams or trains
// used it. A track known only from its rails gets a stub.
const ridden = new Set(
    held([...services.values()], 'track').flatMap((name) => (typeof name === 'string' ? [name] : [])),
);
for (const id of tracks.keys()) {
    if (!ridden.has(id)) problems.push(`track ${id}: no service rides it, not even a stub`);
}

// The built map file fits its schema, and holds ids only: every track, service and claim it names is a record.
const fitsMap = ajv.getSchema('network-map.schema.json');
if (fitsMap === undefined) throw new Error('data/schemas/network-map.schema.json is missing.');
const MAP = 'maps/network/data/network.geojson';
const map = read(path.join(DATA, '..', MAP));
if (fitsMap(map) !== true) {
    problems.push(...refusals(fitsMap.errors).map((line) => `${MAP}: ${line}`));
}
const strays = new Set<string>();
const named = { track: new Set<string>(), service: new Set<string>(), claim: new Set<string>() };
for (const feature of records(isRecord(map) ? map['features'] : undefined)) {
    const properties = isRecord(feature['properties']) ? feature['properties'] : {};
    // A stretch's tracks are records of what lies there, and an end's are ids.
    for (const track of records(properties['tracks'])) {
        named.track.add(String(track['id']));
        for (const service of records(track['services'])) named.service.add(String(service['id']));
    }
    for (const id of strings(properties['tracks'])) named.track.add(id);
    for (const id of strings(properties['services'])) named.service.add(id);
    for (const claim of held(properties, 'claims').flatMap((list) => strings(list))) named.claim.add(claim);
    if (noTown(properties['town'])) strays.add(properties['town']);
}
for (const town of strays) problems.push(`${MAP}: no town named ${town} in data/rail/towns/`);
for (const [kind, all, folder] of [
    ['track', tracks, 'rail/tracks'],
    ['service', services, 'rail/services'],
    ['claim', claims, 'evidence/claims'],
] as const) {
    for (const id of [...named[kind]].toSorted()) {
        if (!all.has(id)) problems.push(`${MAP}: no ${kind} ${id} in data/${folder}/`);
    }
}

// A neighborhood is in a town that has a record and is none itself, and names services and traces that are there.
// It qualifies on a source's own word: each claim of `qualifies` has a quote, and names the thing.
const NEAR = 1000;
/** How far from its center the middle of a neighborhood reaches, in metres: about two blocks. */
const MIDDLE = 250;
/** Metres from a point to the nearest part of a line, taking the ground as flat, which it is across one neighborhood. */
function metresFrom([x, y]: [number, number], line: [number, number][]): number {
    const east = 111_320 * Math.cos((y * Math.PI) / 180);
    const flat = line.map(([lon, lat]): [number, number] => [(lon - x) * east, (lat - y) * 110_540]);
    return Math.min(
        ...flat.map(([ax, ay], index) => {
            const [bx, by] = flat[index + 1] ?? [ax, ay];
            const along = (bx - ax) ** 2 + (by - ay) ** 2;
            const part = along === 0 ? 0 : Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / along));
            return Math.hypot(ax + part * (bx - ax), ay + part * (by - ay));
        }),
    );
}
const pair = (value: unknown): value is [number, number] =>
    Array.isArray(value) && value.length === 2 && value.every((part) => typeof part === 'number');
/** The stretches of the built map that each service rode. */
const drawn = new Map<string, [number, number][][]>();
for (const feature of records(isRecord(map) ? map['features'] : undefined)) {
    const geometry = isRecord(feature['geometry']) ? feature['geometry'] : {};
    if (geometry['type'] !== 'LineString' || !Array.isArray(geometry['coordinates'])) continue;
    const properties = isRecord(feature['properties']) ? feature['properties'] : {};
    const line = geometry['coordinates'].filter((point) => pair(point));
    for (const service of records(properties['tracks']).flatMap((track) => records(track['services']))) {
        const id = String(service['id']);
        drawn.set(id, [...(drawn.get(id) ?? []), line]);
    }
}
const neighborhoodNames = new Map<string, string>();
const neighborhoodSlugs = new Map<string, string>();
for (const [id, place] of neighborhoods) {
    const name = String(place['name']);
    if (townNames.has(name) || places.has(id)) {
        problems.push(`neighborhood ${id}: ${name} is a town of data/rail/towns/, and a town gets no neighborhood`);
    }
    const twin = neighborhoodNames.get(name);
    if (twin !== undefined) problems.push(`neighborhood ${id}: neighborhood ${twin} has its name, ${name}`);
    neighborhoodNames.set(name, id);
    for (const town of strings(place['towns'])) {
        if (!townNames.has(town)) {
            problems.push(`neighborhood ${id}: its town ${town} is no town of data/rail/towns/`);
        }
    }
    for (const claim of held(place['qualifies'], 'claims').flatMap((list) => strings(list))) {
        const word = claims.get(claim);
        if (word === undefined) continue;
        if (word['quote'] === undefined || word['unnamed'] === true || word['medium'] === 'not opened') {
            problems.push(
                `neighborhood ${id}: it qualifies on ${claim}, which has no quote, names nothing or was not opened`,
            );
        }
    }
    const center = isRecord(place['center']) ? place['center']['point'] : undefined;
    const lines = records(place['services']).map((entry) => String(entry['service']));
    for (const service of lines) {
        if (!services.has(service)) {
            problems.push(`neighborhood ${id}: no service ${service} in data/rail/services/`);
            continue;
        }
        if (lines.indexOf(service) !== lines.lastIndexOf(service)) {
            problems.push(`neighborhood ${id}: it names the service ${service} twice`);
        }
        const rode = drawn.get(service) ?? [];
        if (pair(center) && rode.every((line) => metresFrom(center, line) > NEAR)) {
            problems.push(
                `neighborhood ${id}: the built map draws ${service} nowhere within ${String(NEAR)} m of its center`,
            );
        }
    }
    // A line through the middle is the neighborhood's whether or not a source says so, so that a new line drawn there
    // is not left off its page.
    for (const [service, rode] of drawn) {
        if (pair(center) && !lines.includes(service) && rode.some((line) => metresFrom(center, line) <= MIDDLE)) {
            problems.push(
                `neighborhood ${id}: the built map draws ${service} within ${String(MIDDLE)} m of its center, so it belongs in its services`,
            );
        }
    }
    for (const trace of strings(place['traces'])) {
        if (traces.get(trace)?.['status'] !== 'published') {
            problems.push(`neighborhood ${id}: ${trace} is no trace with a page in data/rail/traces/`);
        }
    }
    const page = isRecord(place['page']) ? place['page'] : {};
    const lead = typeof page['photo'] === 'string' ? photos.get(page['photo']) : undefined;
    const ofIt =
        strings(lead?.['neighborhoods']).includes(id) ||
        strings(lead?.['traces']).some((trace) => strings(place['traces']).includes(trace));
    if (lead !== undefined && !ofIt) {
        problems.push(`neighborhood ${id}: its page's photograph names neither it nor a trace of it`);
    }
    const { slug } = page;
    if (typeof slug !== 'string') continue;
    const taken = neighborhoodSlugs.get(slug);
    if (taken !== undefined) problems.push(`neighborhood ${id}: its page's slug is neighborhood ${taken}'s too`);
    neighborhoodSlugs.set(slug, id);
}

for (const problem of problems) console.log(problem);
const count = loaded.values().reduce((sum, all) => sum + all.size, 0);
console.log(`${String(problems.length)} problems in ${String(count)} records with a schema under data/ and ${MAP}`);
process.exitCode = problems.length > 0 ? 1 : 0;
