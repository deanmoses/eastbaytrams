// The sources the network data cites, as the pages take them: by id. Each is a record of data/evidence/sources/, whose
// type site/schema-types.ts makes from its schema.
import type { Source } from '../../built/schemas/source.d.ts';

export type { Source } from '../../built/schemas/source.d.ts';

/** Every source, by its id. */
export interface Sources {
    sources: Record<string, Source>;
}

/** The sources by id, from their records. */
export function sourcesOf(records: Source[]): Sources {
    return { sources: Object.fromEntries(records.map((source) => [source.id, source])) };
}

/** What a page says a source is. A website is said to be one, whoever wrote it. */
export function kindOf(source: Source): string {
    if (source.primary) return 'A record of the time.';
    return source.type === 'website' ? 'A website.' : 'A later history.';
}

/** A citation's parts, in the order they are written: who, what, in what, when. */
export interface Citation {
    /** Who wrote it or issued it. Left out where the title or the publication already names them. */
    author: string | undefined;
    title: string;
    /** Whether the title is of one piece in a larger work, and so goes in quotation marks. */
    piece: boolean;
    /** The publication it appeared in. */
    publication: string | undefined;
    /** When it was published, as the data has a date: `1890-08-01`. */
    issued: string | undefined;
    /** The page it was read on. */
    url: string;
}

const within = (whole: string | undefined, part: string): boolean =>
    whole?.toLowerCase().includes(part.toLowerCase()) === true;

/**
 * How a source is cited, as it was read: on the page and in the issue of `read`, a claim, where one is given. A
 * creator who is the work itself, as a newspaper is its own, or who is only a site's address, is no author. A date the
 * title or the publication already gives is not said twice.
 */
export function citationOf(source: Source, read?: { url: string; issued?: string | undefined }): Citation {
    const { creator, title, isPartOf } = source;
    const issued = source.issued ?? read?.issued;
    const year = issued?.slice(0, 4);
    const named = within(title, creator) || within(creator, title) || within(isPartOf, creator);
    return {
        author: named || /\.[a-z]{2,}$/v.test(creator) ? undefined : creator,
        title,
        piece: isPartOf !== undefined,
        publication: isPartOf,
        issued: year !== undefined && (within(title, year) || within(isPartOf, year)) ? undefined : issued,
        url: read?.url ?? source.url,
    };
}
