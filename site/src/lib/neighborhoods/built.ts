// Every neighborhood's page, made once at build time from the records in data/rail/neighborhoods/, the claims they
// rest on, and the pages of their lines and their traces. The neighborhood pages and their index read it.
// .claude/rules/site-history-pages.md says more.
import { addresses } from '#lib/links/built.ts';
import { neighborhoodPages } from '#lib/neighborhoods/neighborhoods.ts';
import type { Neighborhood } from '#lib/neighborhoods/neighborhoods.ts';
import { claims, records } from '#lib/rail/built.ts';
import { pages as services } from '#lib/services/built.ts';
import { sources } from '#lib/sources/built.ts';
import { pages as traces } from '#lib/traces/built.ts';
import limits from '#maps/data/towns.json';

const files: Record<string, Neighborhood> = import.meta.glob('#data/rail/neighborhoods/*.json', {
    eager: true,
    import: 'default',
});

/** Every neighborhood's page, by town north to south. */
export const pages = neighborhoodPages(
    Object.values(files),
    claims,
    sources,
    services,
    records,
    traces,
    limits.map((town) => town.name),
    addresses,
);
