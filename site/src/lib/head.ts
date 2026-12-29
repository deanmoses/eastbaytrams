// What a page hands to PageHead.svelte, and how its head words them: a description held to the 160 characters or so
// that a search result shows, and a title with the site's name after it.
import { SITE_NAME } from './site.ts';

const DESCRIPTION = 160;

/**
 * What a browser tab shows of a page: its title, then the site's name. A long title keeps the name too. A search
 * engine cuts what it has no room for from the end, which is the name, and shows the site's name above the title
 * anyway, while a tab, a bookmark and a history list show the start. So a title is never cut here, and
 * check-heads.ts holds a page's own title to OWN_TITLE.
 */
export function titled(title: string): string {
    return `${title} · ${SITE_NAME}`;
}

/** The most a page's own title may run to, in characters: a question a search result shows whole on a desk. */
export const OWN_TITLE = 70;

/** The title of a town's page: the question a search asks. */
export const townTitle = (town: string): string => `Were there trams in ${town}?`;

/**
 * A description made of whole sentences, in order, leaving out each one that would run it past what a search result
 * shows. The first is always kept: one that is too long by itself is cut at a word.
 */
export function described(sentences: string[]): string {
    const [first = '', ...rest] = sentences;
    let text = first;
    if (text.length > DESCRIPTION) {
        const cut = text.slice(0, DESCRIPTION - 1);
        text = `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/v, '')}\u{2026}`;
    }

    for (const sentence of rest) {
        if (text.length + 1 + sentence.length <= DESCRIPTION) text = `${text} ${sentence}`;
    }

    return text;
}

/**
 * A list in words that names as many of its items as fit in `room` characters and counts the rest: "Broadway,
 * College Avenue and 8 more streets".
 */
export function listed(items: string[], room: number, more: string): string {
    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    const whole = list.format(items);
    if (whole.length <= room) return whole;
    for (let kept = items.length - 1; kept > 0; kept -= 1) {
        const text = list.format([...items.slice(0, kept), `${String(items.length - kept)} more ${more}`]);
        if (text.length <= room) return text;
    }

    return `${String(items.length)} ${more}`;
}
