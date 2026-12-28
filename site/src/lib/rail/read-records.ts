// The records under data/rail/ and the built map file, read from the files and held to their schemas, for the tests.
// A build reads the records through built.ts, and the map through src/lib/map/built.ts.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';
import { DATA, validator } from '../../../data-schemas.ts';
import type { Company, Records, Service, Track } from './records.ts';

const ajv = validator();

/** Every record of a folder of data/rail/, held to its schema. */
function folder<Held>(name: string, schema: string): Held[] {
    const fits = ajv.compile<Held>({ $ref: schema });
    const from = path.join(DATA, 'rail', name);
    return readdirSync(from)
        .filter((file) => file.endsWith('.json'))
        .toSorted()
        .map((file) => {
            const record: unknown = JSON.parse(readFileSync(path.join(from, file), 'utf8'));
            if (!fits(record)) throw new Error(`data/rail/${name}/${file}: ${ajv.errorsText(fits.errors)}`);
            return record;
        });
}

/** Every service, track and company. */
export function readRecords(): Records {
    return {
        services: folder<Service>('services', 'service.schema.json'),
        tracks: folder<Track>('tracks', 'track.schema.json'),
        companies: folder<Company>('companies', 'company.schema.json'),
    };
}

/** The built map file, maps/network/data/network.geojson. */
export function readMap(): NetworkMap {
    const fits = ajv.compile<NetworkMap>({ $ref: 'network-map.schema.json' });
    const file: unknown = JSON.parse(
        readFileSync(path.join(DATA, '..', 'maps', 'network', 'data', 'network.geojson'), 'utf8'),
    );
    if (!fits(file)) throw new Error(`maps/network/data/network.geojson: ${ajv.errorsText(fits.errors)}`);
    return file;
}
