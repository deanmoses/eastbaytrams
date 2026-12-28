// The old photographs, read once at build time from data/photos.json, with each page's lead from data/routes.json
// and each service's kind, dates and companies from data/rail/. site/CLAUDE.md says more, under "Photographs".
import file from '#data/photos.json';
import contents from '#data/routes.json';
import { photosOf } from '#lib/photos/photos.ts';
import type { Photo, Ran } from '#lib/photos/types.ts';

interface Moment {
    date: string;
}
interface ServiceRecord {
    id: string;
    type: string;
    when?: { from?: Moment; to?: Moment };
    operators?: { company: string }[];
}
interface CompanyRecord {
    id: string;
    successor?: { company: string };
}

const services: Record<string, ServiceRecord> = import.meta.glob('#data/rail/services/*.json', {
    eager: true,
    import: 'default',
});
const companies: Record<string, CompanyRecord> = import.meta.glob('#data/rail/companies/*.json', {
    eager: true,
    import: 'default',
});

/** A company with those it grew out of and into: a car of any of them may be on a service of any other. */
function kin(company: string): string[] {
    const all = Object.values(companies);
    const found = new Set([company]);
    for (let size = 0; size !== found.size;) {
        size = found.size;
        for (const one of all) {
            if (one.successor !== undefined && found.has(one.id)) found.add(one.successor.company);
            if (one.successor !== undefined && found.has(one.successor.company)) found.add(one.id);
        }
    }
    return [...found];
}

/** What picking photographs needs of a service. One with no record yet is taken as a tram that always ran. */
function ran(id: string): Ran {
    const service = Object.values(services).find((one) => one.id === id);
    return {
        id,
        type: service?.type ?? 'tram',
        from: service?.when?.from?.date,
        to: service?.when?.to?.date,
        companies: (service?.operators ?? []).flatMap((operator) => kin(operator.company)),
    };
}

/** The photographs of a service, by its permanent id, the one that leads its page first. */
export const photographsOf = (line: string): Photo[] =>
    photosOf(file, ran(line), contents.routes.find((route) => route.id === line)?.photo);
