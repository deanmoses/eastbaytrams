// The sources in data/evidence/sources/, read once at build time. The route, city and system pages all cite them.
import type { Source } from '#lib/routes/sources.ts';
import { sourcesOf } from '#lib/routes/sources.ts';

const files: Record<string, Source> = import.meta.glob('#data/evidence/sources/*.json', {
    eager: true,
    import: 'default',
});

export const sources = sourcesOf(Object.values(files));
