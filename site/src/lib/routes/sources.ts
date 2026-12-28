// The sources the network data cites, as the pages take them: by id. Each is a record of data/evidence/sources/, whose
// type site/schema-types.ts makes from its schema.
import type { Source } from '../../built/schemas/source.d.ts';

export type { Source } from '../../built/schemas/source.d.ts';

/** Every source, by its id. */
export interface Sources {
    sources: Record<string, Source>;
}

/** The sources by id, from their records. */
export function sourcesOf(records: Source[]): Sources {
    return { sources: Object.fromEntries(records.map((source) => [source.id, source])) };
}

/** What a page says a source is. A website is said to be one, whoever wrote it. */
export function kindOf(source: Source): string {
    if (source.primary) return 'A record of the time.';
    return source.type === 'website' ? 'A website.' : 'A later history.';
}
