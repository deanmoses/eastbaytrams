// The old photographs, read once at build time from data/photos.json, with each page's lead from data/routes.json,
// data/cities.json or data/systems.json, and each service's kind, dates and companies from data/rail/.
// site/CLAUDE.md says more, under "Photographs".
import towns from '#data/cities.json';
import file from '#data/photos.json';
import contents from '#data/routes.json';
import fleets from '#data/systems.json';
import { photosBy, photosIn, photosOf } from '#lib/photos/photos.ts';
import type { Photo, Ran } from '#lib/photos/types.ts';
import { records } from '#lib/rail/built.ts';
import { plain, spanOf } from '#lib/rail/records.ts';
import type { Company, Service } from '#lib/rail/records.ts';
import type { SystemPage } from '#lib/systems/types.ts';

const { services, tracks, companies } = records;

/** A company with those it grew out of and into: a car of any of them may be on a service of any other. */
function kin(company: string): string[] {
    const found = new Set([company]);
    for (let size = 0; size !== found.size;) {
        size = found.size;
        for (const one of companies) {
            if (one.successor !== undefined && found.has(one.id)) found.add(one.successor.company);
            if (one.successor !== undefined && found.has(one.successor.company)) found.add(one.id);
        }
    }
    return [...found];
}

/** Whether two pairs of cross streets are the same two, in either order. */
const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((end) => b.includes(end));

/**
 * The days of the rails a stub is known from: the first that any opened and the last that any closed. Of a track
 * it is known on only between two streets, the days of the whole track and of that same stretch count, and no
 * other stretch's, nor a part told only in words.
 */
function railDays(service: Service): { from: string | undefined; to: string | undefined } {
    const spans = (service.stub?.tracks ?? []).flatMap((known) =>
        (tracks.find((track) => track.id === known.track)?.use ?? [])
            .filter((entry) =>
                entry.between === undefined
                    ? entry.part === undefined || known.between === undefined
                    : same(entry.between, known.between ?? []),
            )
            .map((entry) => spanOf(entry.when)),
    );
    const by = (a: string, b: string): number => plain(a).localeCompare(plain(b));
    return {
        from: spans.flatMap((span) => span.from ?? []).toSorted(by)[0],
        to: spans
            .flatMap((span) => span.to ?? [])
            .toSorted(by)
            .at(-1),
    };
}

/** What picking photographs needs of a service. One with no record yet is taken as a tram that always ran. */
function ran(id: string): Ran {
    const service = services.find((one) => one.id === id);
    const life = spanOf(service?.when);
    return {
        id,
        type: service?.type ?? 'tram',
        from: life.from ?? (service === undefined ? undefined : railDays(service).from),
        to: life.to ?? (service === undefined ? undefined : railDays(service).to),
        companies: (service?.operators ?? []).flatMap((operator) => kin(operator.company)),
    };
}

/** The photographs of a service, by its permanent id, the one that leads its page first. */
export const photographsOf = (line: string): Photo[] =>
    photosOf(file, ran(line), contents.routes.find((route) => route.id === line)?.photo);

/** The photographs taken in a city, by its name, the one that leads its page first. */
export const photographsIn = (town: string): Photo[] =>
    photosIn(file, town, towns.cities.find((city) => city.name === town)?.photo);

/** A date as a service's record writes it, from one of a system's: `about 1862`. */
const written = (dated: { date: string; when?: string } | undefined): string | undefined =>
    dated === undefined ? undefined : `${dated.when ?? ''} ${dated.date}`.trim();

/**
 * The photographs of a system, the one that leads its page first. The system ran from the first of its dates to
 * the last. A company of its file is a company record by any name the record gives it: the Key Route is the Key
 * System's record.
 */
export function photographsBy(system: SystemPage): Photo[] {
    const entry = fleets.systems.find((one) => one.slug === system.slug);
    const dates = (entry?.dates ?? []).toSorted((a, b) => a.date.localeCompare(b.date));
    const called = (company: Company): string[] => [company.name, ...(company.names ?? []).map((one) => one.name)];
    return photosBy(
        file,
        {
            slug: system.slug,
            types: [...new Set(system.lines.map((line) => (line.kind === 'tram' ? 'tram' : 'train')))],
            from: written(dates[0]),
            to: written(dates.at(-1)),
            companies: companies
                .filter((company) => called(company).some((name) => system.companies.includes(name)))
                .map((company) => company.id),
        },
        entry?.photo,
    );
}
