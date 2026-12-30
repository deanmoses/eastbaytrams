// Typeset quotation marks for the words a page takes from the records. The records under data/ are typed with the
// keyboard's straight marks, ' and ", and a page shows the curly ones, as the pages written by hand do. A page's
// `+page.server.ts` hands what it returns through curled(), last, so everything before it reads the records as
// they are written.

/** Text that is no prose: markup, such as a map's drawing, and an address. Its marks are left alone. */
function isProse(text: string): boolean {
    return !text.startsWith('<') && !text.startsWith('/') && !text.includes('://');
}

/** One text with its straight marks made curly: a mark that opens a word opens, and any other closes. */
export function curlyQuotes(text: string): string {
    if (!isProse(text)) return text;
    return text
        .replaceAll(/(?<=^|[\s\(\[\u{2014}\u{2013}\/\-])"/gv, '\u{201C}')
        .replaceAll('"', '\u{201D}')
        .replaceAll(/(?<=^|[\s\(\[\u{2014}\u{2013}\/\u{201C}\-])'(?=\p{L})/gv, '\u{2018}')
        .replaceAll("'", '\u{2019}');
}

function curledValue(value: unknown): unknown {
    if (typeof value === 'string') return curlyQuotes(value);
    if (Array.isArray(value)) return value.map((item: unknown) => curledValue(item));
    if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, curledValue(item)]));
    }
    return value;
}

/**
 * What a page's load returns, with the straight marks of every text in it made curly. Keys are left alone, and so
 * is anything that is not text, a list or a plain object.
 */
export function curled<T>(data: T): T {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- curledValue() changes only the characters of strings, so the shape it returns is the shape it was given
    return curledValue(data) as T;
}
