// Picks the old photographs a page shows from data/photos.json. It reads no file, so a page and the test both hand
// it the file's contents. site/CLAUDE.md says more, under "Photographs".
import { inWords } from '../routes/routes.ts';
import type { PagePhotos, Photo, PhotoEntry, PhotoFile } from './types.ts';

/** Where the copies for the web are served from: the photos-derived bucket, as photos/CLAUDE.md describes. */
export const PHOTO_HOST = 'https://photos.eastbaytrams.org';

/** The date in words. `by` is said as "or earlier", since "by 1911" reads as a credit. */
function dated(entry: PhotoEntry): string {
    if (entry.when === 'by') return `${inWords(entry.date)} or earlier`;
    return inWords(entry.date, entry.when === 'about' || entry.when === 'after' ? entry.when : undefined);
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
        date: entry.date,
        when: dated(entry),
        where: entry.place?.where,
        source: entry.page,
        license:
            rights.license === undefined
                ? undefined
                : { name: rights.license, url: rights['license url'], credit: rights.credit ?? '' },
    };
}

/**
 * The photographs taken where a route or line ran, and only those with copies for the web. `lead` is the id of the
 * one picked by hand to lead the page. The rest come closest first: a photograph of a place few lines passed is more
 * likely to show this one than a photograph of a corner that ten did. Then oldest first.
 */
export function photosOf(file: PhotoFile, line: string, lead?: string): PagePhotos {
    const here = file.photos
        .filter((entry) => entry.lines?.includes(line) === true && entry.image !== undefined)
        .toSorted(
            (a, b) =>
                (a.lines?.length ?? 0) - (b.lines?.length ?? 0) ||
                a.date.localeCompare(b.date) ||
                a.id.localeCompare(b.id),
        );
    const first = here.find((entry) => entry.id === lead);
    if (lead !== undefined && first === undefined)
        throw new Error(
            `data/routes.json gives ${line} the photograph ${lead}, which has no copy or was not taken there.`,
        );
    return {
        lead: first === undefined ? undefined : shown(first),
        rest: here.filter((entry) => entry !== first).flatMap((entry) => shown(entry) ?? []),
    };
}
