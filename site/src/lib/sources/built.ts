// The sources in data/evidence/sources/, read once at build time. The service, town and company pages all cite them.
import type { Source } from '#lib/sources/sources.ts';
import { sourcesOf } from '#lib/sources/sources.ts';

const files: Record<string, Source> = import.meta.glob('#data/evidence/sources/*.json', {
    eager: true,
    import: 'default',
});

export const sources = sourcesOf(Object.values(files));
