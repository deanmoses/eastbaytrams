// The sources in data/evidence/sources/, read from the files and held to their schema, for the tests. A build reads
// them through built-sources.ts.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { DATA, refusals, validator } from '../../../data-schemas.ts';
import type { Source, Sources } from './sources.ts';
import { sourcesOf } from './sources.ts';

const folder = path.join(DATA, 'evidence', 'sources');

/** Every source, by its id. */
export function readSources(): Sources {
    const ajv = validator();
    const isSource = ajv.compile<Source>({ $ref: 'source.schema.json' });
    const records = readdirSync(folder)
        .filter((file) => file.endsWith('.json'))
        .map((file) => {
            const record: unknown = JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
            if (!isSource(record))
                throw new Error(`data/evidence/sources/${file}: ${refusals(isSource.errors).join('; ')}`);
            return record;
        });
    return sourcesOf(records);
}
