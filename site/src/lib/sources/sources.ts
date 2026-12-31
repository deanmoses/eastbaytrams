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

/** A citation's parts, in the order they are written: who, what, in what, when. */
export interface Citation {
    /** Who wrote it or issued it. Left out where the title or the publication already names them. */
    author: string | undefined;
    title: string;
    /** The heading the piece was printed under, where the work is a run of issues and the claim gives one. */
    headline: string | undefined;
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
export function citationOf(
    source: Source,
    read?: { url: string; issued?: string | undefined; headline?: string | undefined },
): Citation {
    const { creator, title, 'part of': partOf } = source;
    const issued = source.issued ?? read?.issued;
    const year = issued?.slice(0, 4);
    const named = within(title, creator) || within(creator, title) || within(partOf, creator);
    return {
        author: named || /\.[a-z]{2,}$/v.test(creator) ? undefined : creator,
        title,
        headline: read?.headline,
        piece: partOf !== undefined,
        publication: partOf,
        issued: year !== undefined && (within(title, year) || within(partOf, year)) ? undefined : issued,
        url: read?.url ?? source.url,
    };
}

/**
 * The mark that ends a title or a headline in a citation: a comma where `more` of the citation follows, a full stop
 * where none does, and nothing where the words end in a mark of their own.
 */
export function stopAfter(words: string, more: boolean): string {
    if (/[.?!]$/v.test(words)) return '';
    return more ? ',' : '.';
}
