// What a page tells the site once it has loaded in a browser: that it was read, and what linked to it. The layout
// sends it and the Worker in src/worker/ writes it down. site/CLAUDE.md says why, under "Counting".

/** Where a page sends its reading. No page or file may have this address. */
export const COUNT_PATH = '/count';

/** The longest reading the Worker takes, in characters. */
export const LONGEST = 2000;

/** The longest path or referrer kept, in characters. */
const KEPT = 300;

export interface Reading {
    /** The page's path, with no query: a street lookup's answer holds an address there. */
    path: string;
    /** The page that linked here, with no query, or '' for none. */
    referrer: string;
}

/** The reading a browser on a page would send. */
export function readingOf(path: string, referrer: string): Reading {
    return { path, referrer };
}

/** The reading in a message's text, cleaned, or nothing if the text is not one. `origin` is the site's own. */
export function readingIn(text: string, origin: string): Reading | undefined {
    if (text.length > LONGEST) {
        return undefined;
    }
    let sent: unknown;
    try {
        sent = JSON.parse(text);
    } catch {
        return undefined;
    }
    if (typeof sent !== 'object' || sent === null || !('path' in sent) || typeof sent.path !== 'string') {
        return undefined;
    }
    if (!sent.path.startsWith('/') || sent.path.startsWith('//')) {
        return undefined;
    }
    const page = URL.parse(sent.path, origin);
    if (page === null) {
        return undefined;
    }
    const referrer = 'referrer' in sent && typeof sent.referrer === 'string' ? sent.referrer : '';
    return { path: page.pathname.slice(0, KEPT), referrer: withoutQuery(referrer).slice(0, KEPT) };
}

/** An address with its query and fragment left off, or '' if it is not a web address. */
function withoutQuery(address: string): string {
    const parsed = URL.parse(address);
    if (parsed === null || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) {
        return '';
    }
    return `${parsed.origin}${parsed.pathname}`;
}
