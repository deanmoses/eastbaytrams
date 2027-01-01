// Picks the historic photographs a page shows from the records in data/rail/photos/. It reads no file, so a page and the
// test both hand it the photographs. .claude/rules/site-history-pages.md says more.
import { byDate, plain, readAs } from '../rail/records.ts';
import { inWords } from '../words.ts';
import type { Car, Fleet, Photo, PhotoEntry, PhotoImages, Photograph, Ran } from './types.ts';

/** Where the copies for the web are served from: the photos-derived bucket, as photos/CLAUDE.md describes. */
export const PHOTO_HOST = 'https://photos.eastbaytrams.org';

/** The date in words. `by` is said as "or earlier", since "by 1911" reads as a credit. */
function dated(entry: PhotoEntry): string {
    const how = readAs(entry.date);
    if (how === 'by') return `${inWords(plain(entry.date))} or earlier`;
    return inWords(plain(entry.date), how);
}

function shown(entry: PhotoEntry): Photo | undefined {
    const { image, rights } = entry;
    const [narrowest] = image?.widths ?? [];
    const [width, height] = image?.pixels ?? [];
    if (image === undefined || narrowest === undefined || width === undefined || height === undefined) return undefined;
    const copy = (wide: number): string => `${PHOTO_HOST}/${image.path}-${String(wide)}.webp`;
    return {
        id: entry.id,
        title: entry.title,
        alt: entry.shows,
        src: copy(narrowest),
        large: copy(image.widths.at(-1) ?? narrowest),
        srcset: image.widths.map((wide) => `${copy(wide)} ${String(wide)}w`).join(', '),
        width,
        height,
        date: plain(entry.date),
        when: dated(entry),
        where: entry.place?.where,
        source: entry.url,
        license:
            rights.license === undefined
                ? undefined
                : { name: rights.license, url: rights['license url'], credit: rights.credit ?? '' },
    };
}

/**
 * Each photograph's record with its copies for the web, where photos/images.json has any. This is the one place the two
 * are joined: a build does it in built.ts and a test in ../rail/read-records.ts.
 */
export function withImages(records: Photograph[], images: PhotoImages): PhotoEntry[] {
    return records.map((record) => {
        const { path, widths, pixels } = images[record.id] ?? {};
        if (path === undefined || widths === undefined || pixels === undefined) return record;
        return { ...record, image: { path, widths, pixels } };
    });
}

/** One photograph, by its id. It stops the build where there is none, or none with a copy for the web. */
export function photoNamed(file: PhotoEntry[], id: string): Photo {
    const entry = file.find((one) => one.id === id);
    const photo = entry === undefined ? undefined : shown(entry);
    if (photo === undefined) throw new Error(`A page asks for the photograph ${id}, which is none with a copy.`);
    return photo;
}

/** How far out a date told as `about` may be, in years: a photograph's, then a service's. */
const ABOUT_PHOTO = 5;
const ABOUT_SERVICE = 1;

/** The earliest and latest a date can be, in years: `by 1906` is any time to the end of 1906. */
function span(text: string, about: number): [number, number] {
    const how = readAs(text);
    const [year, month] = plain(text).split('-', 2);
    if (year === undefined || year === '') return [-Infinity, Infinity];
    const start = Number(year) + (month === undefined ? 0 : (Number(month) - 1) / 12);
    const end = start + (month === undefined ? 1 : 1 / 12);
    if (how === 'by') return [-Infinity, end];
    if (how === 'after') return [start, Infinity];
    return how === 'about' ? [start - about, end + about] : [start, end];
}

/** Whether the photograph was surely taken before the service or company began or after it ended. */
function outside(entry: PhotoEntry, service: Pick<Ran, 'from' | 'to'>): boolean {
    const [earliest, latest] = span(entry.date, ABOUT_PHOTO);
    const [began] = service.from === undefined ? [-Infinity] : span(service.from, ABOUT_SERVICE);
    const [, ended] = service.to === undefined ? [0, Infinity] : span(service.to, ABOUT_SERVICE);
    return latest < began || earliest > ended;
}

/** Whether a car could be the service's: not one of another service, another kind or another company. */
const could = (car: Car, service: Ran): boolean =>
    (car.service === undefined || car.service === service.id) &&
    car.type === service.type &&
    (car.company === undefined || service.companies.includes(car.company));

/** How well a photograph suits the service: its own car, a car that may be its own, or the empty street. */
function rank(entry: PhotoEntry, service: Ran): number {
    const cars = entry.cars ?? [];
    if (cars.some((car) => car.service === service.id)) return 0;
    return cars.length > 0 ? 1 : 2;
}

/** The weaknesses that keep a photograph off every page. A page that wants a kind back leaves it out of here. */
const SKIPPED: ReadonlySet<string> = new Set(['repeat', 'nothing to see', 'engineering plate', 'poor print']);

/** The photographs with copies for the web and no weakness a page skips. */
const copied = (file: PhotoEntry[]): PhotoEntry[] =>
    file.filter((entry) => entry.image !== undefined && (entry.weak === undefined || !SKIPPED.has(entry.weak)));

/**
 * A page's photographs as it shows them: the one picked by hand to lead it first, then the rest in their order.
 * `lead` is that one's id. `gives` says who picked it, as `data/rail/services/key-4.json gives its page`, and `must` what a
 * photograph of the page has to be, for the error that stops the build when the lead is not one of them.
 */
function led(chosen: PhotoEntry[], lead: string | undefined, gives: string, must: string): Photo[] {
    const first = chosen.find((entry) => entry.id === lead);
    if (lead !== undefined && first === undefined)
        throw new Error(`${gives} the photograph ${lead}, which is not one of its photographs: ${must}.`);
    return [...(first === undefined ? [] : [first]), ...chosen.filter((entry) => entry !== first)].flatMap(
        (entry) => shown(entry) ?? [],
    );
}

/**
 * The photographs of a service, and only those with copies for the web: taken where it ran and while it ran, as
 * far as the date tells, and showing the empty street or a car that could be its own. One whose every car is
 * another service's is left out. `lead` is the id of the one picked by hand, which comes first. The rest come with
 * the service's own cars first, then closest first: a photograph of a place few services passed is more likely
 * to show this one than a photograph of a corner that ten did. Then oldest first.
 */
export function photosOf(file: PhotoEntry[], service: Ran, lead?: string): Photo[] {
    const here = copied(file)
        .filter(
            (entry) =>
                entry.services?.includes(service.id) === true &&
                !outside(entry, service) &&
                (entry.cars === undefined || entry.cars.length === 0 || entry.cars.some((car) => could(car, service))),
        )
        .toSorted(
            (a, b) =>
                rank(a, service) - rank(b, service) ||
                (a.services?.length ?? 0) - (b.services?.length ?? 0) ||
                byDate(a.date, b.date) ||
                a.id.localeCompare(b.id),
        );
    return led(
        here,
        lead,
        `data/rail/services/${service.id}.json gives its page`,
        'it must have a copy, be taken where and while the service ran, and not show only another service\u{2019}s cars',
    );
}

/** Oldest first, which is how a town's page and a company's page show theirs. */
const oldestFirst = (a: PhotoEntry, b: PhotoEntry): number => byDate(a.date, b.date) || a.id.localeCompare(b.id);

/**
 * The photographs taken in a town, by its name, and only those with copies for the web. Every year and every car
 * is the town's, so none is left out. `lead` is the id of the one picked by hand, which comes first. The rest are
 * oldest first.
 */
export function photosIn(file: PhotoEntry[], town: string, lead?: string): Photo[] {
    const here = copied(file)
        .filter((entry) => entry.place?.town === town)
        .toSorted(oldestFirst);
    return led(
        here,
        lead,
        `Its record in data/rail/towns/ gives ${town}`,
        'it must have a copy and be taken in the town',
    );
}

/**
 * The photographs of a trace, by its id, and only those with copies for the web: those that name it. `lead` is the
 * id of the one picked by hand, which comes first. The rest are oldest first.
 */
export function photosAt(file: PhotoEntry[], trace: string, lead?: string): Photo[] {
    const here = copied(file)
        .filter((entry) => entry.traces?.includes(trace) === true)
        .toSorted(oldestFirst);
    return led(here, lead, `data/rail/traces/${trace}.json gives its page`, 'it must have a copy and name the trace');
}

/**
 * The photographs of a neighborhood, by its id, and only those with copies for the web: those that name it, and
 * those that name one of `traces`, the traces in it. `lead` is the id of the one picked by hand, which comes first.
 * The rest are oldest first.
 */
export function photosAround(file: PhotoEntry[], neighborhood: string, traces: string[], lead?: string): Photo[] {
    const here = copied(file)
        .filter(
            (entry) =>
                entry.neighborhoods?.includes(neighborhood) === true ||
                entry.traces?.some((trace) => traces.includes(trace)) === true,
        )
        .toSorted(oldestFirst);
    return led(
        here,
        lead,
        `data/rail/neighborhoods/${neighborhood}.json gives its page`,
        'it must have a copy and name the neighborhood or a trace of it',
    );
}

/**
 * The photographs of a company, and only those with copies for the web: those that name it, taken while it ran, as
 * far as the date tells. One whose every car is surely another company's, or of a kind it never ran, is left out,
 * and the empty street is kept. `lead` is the id of the one picked by hand, which comes first. The rest are oldest
 * first.
 */
export function photosBy(file: PhotoEntry[], fleet: Fleet, lead?: string): Photo[] {
    const own = (car: Car): boolean =>
        fleet.types.includes(car.type) && (car.company === undefined || car.company === fleet.company);
    const its = copied(file)
        .filter(
            (entry) =>
                entry.companies?.includes(fleet.company) === true &&
                !outside(entry, fleet) &&
                (entry.cars === undefined || entry.cars.length === 0 || entry.cars.some((car) => own(car))),
        )
        .toSorted(oldestFirst);
    return led(
        its,
        lead,
        `data/rail/companies/${fleet.company}.json gives its page`,
        'it must have a copy, name the company, be taken while it ran, and not show only another company\u{2019}s cars',
    );
}
