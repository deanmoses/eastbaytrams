// The links in a page's copy. A passage's `text` may link its words to another page of the site, as
// `[Oakland Traction](company:oakland-traction)`, or to a page elsewhere, as `[the map](https://example.org/map)`.
// The pages draw them through src/lib/sources/prose.ts, and site/check-data.ts holds the records to what is read
// here, so the two never disagree on what a link is. It reads no file itself.

/** The kinds of record a link may name, each with the folder of its pages. */
export const FOLDER_OF = { service: 'services', company: 'companies', town: 'towns', trace: 'traces' } as const;

/** A run of a passage's words: plain, or the words of a link with where it leads. */
export interface Part {
    words: string;
    /** Where a link leads, as it is written: `company:key-system` or an address on the web. */
    to?: string;
}

/** A run of words as a page draws it. */
export interface Run {
    text: string;
    /** The address the words link to. */
    href?: string;
}

/** Where each record's page is, by the record as a link names it: `company:key-system` to `/companies/key-system`. */
export type Addresses = ReadonlyMap<string, string>;

/** A record with a page, as far as a link needs it. */
interface Paged {
    id: string;
    page?: { slug: string } | undefined;
}

// A link: words in square brackets, then where it leads in round ones. Neither holds a bracket of its own kind.
const LINK = /\[(?<words>[^\[\]]+)\]\((?<to>[^\(\)\s]+)\)/gv;

/** A passage's text as its runs of words, in order. */
export function partsOf(text: string): Part[] {
    const parts: Part[] = [];
    let at = 0;
    for (const found of text.matchAll(LINK)) {
        if (found.index > at) parts.push({ words: text.slice(at, found.index) });
        parts.push({ words: found.groups?.['words'] ?? '', to: found.groups?.['to'] ?? '' });
        at = found.index + found[0].length;
    }
    if (at < text.length) parts.push({ words: text.slice(at) });
    return parts;
}

/** A passage's words alone, as a reader sees them. */
export const plainOf = (text: string): string =>
    partsOf(text)
        .map((part) => part.words)
        .join('');

/** Whether a link leads to a page elsewhere on the web. */
const isOutside = (to: string): boolean => /^https?:\/\//v.test(to);

/** The address of every record's page. A record with no page has none, so nothing can link to it. */
export function addressesOf(records: Record<keyof typeof FOLDER_OF, Paged[]>): Addresses {
    const kinds = ['service', 'company', 'town', 'trace'] as const;
    return new Map(
        kinds.flatMap((kind) =>
            records[kind].flatMap((record): [string, string][] =>
                record.page === undefined ? [] : [[`${kind}:${record.id}`, `/${FOLDER_OF[kind]}/${record.page.slug}`]],
            ),
        ),
    );
}

/** The first bracket, asterisk or backtick in words that hold no link: a page would show it as it is typed. */
export const strayIn = (words: string): string | undefined => /[\[\]*`]/v.exec(words)?.[0];

/**
 * What is wrong with the links of a passage's text, in words: a link to a record that is not there or has no page,
 * a link with no words to show, and a bracket, an asterisk or a backtick that is not what makes a link. A round
 * bracket in an address on the web is written `%28` or `%29`.
 */
export function faultsOf(text: string, addresses: Addresses): string[] {
    return partsOf(text).flatMap((part) => {
        const stray = strayIn(part.words);
        if (stray !== undefined) return [`has a ${stray} that makes no link`];
        if (part.to === undefined) return [];
        if (part.words.trim() === '') return [`has a link to ${part.to} with no words`];
        if (isOutside(part.to)) return URL.canParse(part.to) ? [] : [`links to ${part.to}, which is no whole address`];
        if (addresses.has(part.to)) return [];
        const kind = part.to.slice(0, Math.max(0, part.to.indexOf(':')));
        const what = Object.hasOwn(FOLDER_OF, kind)
            ? 'no record with a page'
            : 'neither a record, as company:key-system, nor an address on the web';
        return [`links to ${part.to}, which is ${what}`];
    });
}

/**
 * A passage's text as a page draws it, given its words as the page shows them: `shown` is `plainOf(text)`, with
 * its quotation marks made curly or not. It fails on a link that leads nowhere, naming `from`, the record.
 */
export function runsOf(text: string, shown: string, addresses: Addresses, from: string): Run[] {
    const [fault] = faultsOf(text, addresses);
    if (fault !== undefined) throw new Error(`${from}: "${text}" ${fault}.`);
    let at = 0;
    return partsOf(text).map((part) => {
        const run = shown.slice(at, at + part.words.length);
        at += part.words.length;
        if (part.to === undefined) return { text: run };
        return { text: run, href: isOutside(part.to) ? part.to : (addresses.get(part.to) ?? '') };
    });
}
