// The records under data/rail/, the claims under data/evidence/claims/ and the built map file, read from the files
// and held to their schemas, for the tests.
// A build reads the records through built.ts, and the map through src/lib/map/built.ts.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Neighborhood } from '../../built/schemas/neighborhood.d.ts';
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';
import type { PhotoImages } from '../../built/schemas/photo-images.d.ts';
import type { Photograph } from '../../built/schemas/photo.d.ts';
import type { Street } from '../../built/schemas/street.d.ts';
import type { Trace } from '../../built/schemas/trace.d.ts';
import { addressesOf } from '../links/links.ts';
import type { Addresses } from '../links/links.ts';
import { DATA, refusals, validator } from '../../../data-schemas.ts';
import type { Town } from '../towns/types.ts';
import { withImages } from '../photos/photos.ts';
import type { PhotoEntry } from '../photos/types.ts';
import { formerNamesOf } from './records.ts';
import type { Company, FormerNames, Records, Service, Track } from './records.ts';
import type { Claim } from './told.ts';

const ajv = validator();

/** Every record of a folder of data/, and of the folders in it, held to its schema. */
function folder<Held>(name: string, schema: string): Held[] {
    const fits = ajv.compile<Held>({ $ref: schema });
    const from = path.join(DATA, name);
    return readdirSync(from, { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.json'))
        .toSorted()
        .map((file) => {
            const record: unknown = JSON.parse(readFileSync(path.join(from, file), 'utf8'));
            if (!fits(record)) throw new Error(`data/${name}/${file}: ${refusals(fits.errors).join('; ')}`);
            return record;
        });
}

/** Every service, track and company. */
export function readRecords(): Records {
    return {
        services: folder<Service>('rail/services', 'service.schema.json'),
        tracks: folder<Track>('rail/tracks', 'track.schema.json'),
        companies: folder<Company>('rail/companies', 'company.schema.json'),
    };
}

/** What each street of data/rail/streets/ was called while cars ran on it, by today's name. */
export function readNames(): FormerNames {
    return formerNamesOf(folder<Street>('rail/streets', 'street.schema.json'));
}

/** Every town's record. */
export function readTowns(): Town[] {
    return folder<Town>('rail/towns', 'town.schema.json');
}

/** Where every record's page is, for the links in a page's copy. */
export function readAddresses(): Addresses {
    const { services, companies } = readRecords();
    return addressesOf({
        service: services,
        company: companies,
        town: readTowns(),
        trace: readTraces(),
        neighborhood: readNeighborhoods(),
    });
}

/** Every claim of data/evidence/claims/. */
export function readClaims(): Claim[] {
    return folder<Claim>('evidence/claims', 'claim.schema.json');
}

/** Every trace of data/rail/traces/. */
export function readTraces(): Trace[] {
    return folder<Trace>('rail/traces', 'trace.schema.json');
}

/** Every neighborhood of data/rail/neighborhoods/. */
export function readNeighborhoods(): Neighborhood[] {
    return folder<Neighborhood>('rail/neighborhoods', 'neighborhood.schema.json');
}

/** Every photograph of data/rail/photos/, with its copies for the web from photos/images.json. */
export function readPhotos(): PhotoEntry[] {
    const fits = ajv.compile<PhotoImages>({ $ref: 'photo-images.schema.json' });
    const images: unknown = JSON.parse(readFileSync(path.join(DATA, '..', 'photos', 'images.json'), 'utf8'));
    if (!fits(images)) throw new Error(`photos/images.json: ${refusals(fits.errors).join('; ')}`);
    return withImages(folder<Photograph>('rail/photos', 'photo.schema.json'), images);
}

/** The built map file, maps/network/data/network.geojson. */
export function readMap(): NetworkMap {
    const fits = ajv.compile<NetworkMap>({ $ref: 'network-map.schema.json' });
    const file: unknown = JSON.parse(
        readFileSync(path.join(DATA, '..', 'maps', 'network', 'data', 'network.geojson'), 'utf8'),
    );
    if (!fits(file)) throw new Error(`maps/network/data/network.geojson: ${refusals(fits.errors).join('; ')}`);
    return file;
}
