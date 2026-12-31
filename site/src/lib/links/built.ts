// Where every record's page is, read once at build time: what a link in a page's copy leads to. A test reads it
// through readAddresses() of src/lib/rail/read-records.ts.
import { addressesOf } from '#lib/links/links.ts';
import { records, towns } from '#lib/rail/built.ts';
import type { Trace } from '../../built/schemas/trace.d.ts';

// The traces are read here and not from src/lib/traces/built.ts, which reads the service pages, which read this.
const traces: Record<string, Trace> = import.meta.glob('#data/rail/traces/*.json', { eager: true, import: 'default' });

export const addresses = addressesOf({
    service: records.services,
    company: records.companies,
    town: towns,
    trace: Object.values(traces),
});
