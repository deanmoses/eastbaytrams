// The old photographs, read once at build time from data/photos.json, with each page's lead from its service's record,
// data/cities.json, its company's record or its trace's, and each service's kind, dates and companies from data/rail/.
// site/CLAUDE.md says more, under "Photographs".
import towns from '#data/cities.json';
import file from '#data/photos.json';
import { photosAt, photosBy, photosIn, photosOf } from '#lib/photos/photos.ts';
import type { Photo, Ran } from '#lib/photos/types.ts';
import { records } from '#lib/rail/built.ts';
import { plain, spanOf } from '#lib/rail/records.ts';
import type { Service } from '#lib/rail/records.ts';
import type { CompanyPage } from '#lib/companies/types.ts';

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
export const photographsOf = (id: string): Photo[] =>
    photosOf(file, ran(id), services.find((service) => service.id === id)?.page?.photo);

/** The photographs taken in a city, by its name, the one that leads its page first. */
export const photographsIn = (town: string): Photo[] =>
    photosIn(file, town, towns.cities.find((city) => city.name === town)?.photo);

/** The photographs that show a trace's place, by its id, the one that leads its page first. */
export const photographsAt = (trace: string, lead: string | undefined): Photo[] => photosAt(file, trace, lead);

/** A date as a service's record writes it, from one of a company's page: `about 1862`. */
const written = (dated: { date: string; when?: string } | undefined): string | undefined =>
    dated === undefined ? undefined : `${dated.when ?? ''} ${dated.date}`.trim();

/**
 * The photographs of a company, the one that leads its page first. The company ran from the first of its page's
 * dates to the last.
 */
export function photographsBy(company: CompanyPage): Photo[] {
    const content = companies.find((one) => one.id === company.id)?.page;
    const dates = (content?.dates ?? []).toSorted((a, b) => a.date.localeCompare(b.date));
    return photosBy(
        file,
        {
            company: company.id,
            types: [...new Set(company.services.map((service) => (service.kind === 'tram' ? 'tram' : 'train')))],
            from: written(dates[0]),
            to: written(dates.at(-1)),
        },
        content?.photo,
    );
}
