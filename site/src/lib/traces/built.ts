// Every trace's page, made once at build time from the records in data/rail/traces/, the claims they rest on and the
// sources of those. The trace pages and their index read it. .claude/rules/site-history-pages.md says more.
import { addresses } from '#lib/links/built.ts';
import { claims, records } from '#lib/rail/built.ts';
import { pages as services } from '#lib/services/built.ts';
import { sources } from '#lib/sources/built.ts';
import { tracePages } from '#lib/traces/traces.ts';
import type { Trace } from '#lib/traces/traces.ts';
import limits from '#maps/data/towns.json';

const files: Record<string, Trace> = import.meta.glob('#data/rail/traces/*.json', { eager: true, import: 'default' });

/** Every trace's page, by town north to south. */
export const pages = tracePages(
    Object.values(files),
    claims,
    sources,
    services,
    records,
    limits.map((town) => town.name),
    addresses,
);
