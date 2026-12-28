// The records under data/rail/ and the claims under data/evidence/claims/, read once at build time. Every page that
// needs a service, a track or a company reads them here. A test reads them through read-records.ts.
import type { Company, Records, Service, Track } from '#lib/rail/records.ts';
import type { Claim } from '#lib/rail/told.ts';

const services: Record<string, Service> = import.meta.glob('#data/rail/services/*.json', {
    eager: true,
    import: 'default',
});
const tracks: Record<string, Track> = import.meta.glob('#data/rail/tracks/*.json', {
    eager: true,
    import: 'default',
});
const companies: Record<string, Company> = import.meta.glob('#data/rail/companies/*.json', {
    eager: true,
    import: 'default',
});

export const records: Records = {
    services: Object.values(services),
    tracks: Object.values(tracks),
    companies: Object.values(companies),
};

const said: Record<string, Claim> = import.meta.glob('#data/evidence/claims/**/*.json', {
    eager: true,
    import: 'default',
});

/** Every claim, of which a page reads a date's source and where it can be checked. */
export const claims: Claim[] = Object.values(said);
