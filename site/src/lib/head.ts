// What a page hands to PageHead.svelte, held to the lengths a search result shows: a title of about 60 characters
// and a description of about 160.
import { SITE_NAME } from './site.ts';

const TITLE = 60;
const DESCRIPTION = 160;

/** A page's title with the site's name after it, or alone where the two would run past what a search result shows. */
export function titled(title: string): string {
    const whole = `${title} · ${SITE_NAME}`;
    return whole.length <= TITLE ? whole : title;
}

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
