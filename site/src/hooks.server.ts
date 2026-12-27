import type { Handle } from '@sveltejs/kit/hooks';

/**
 * Runs as each page is built. It has the page's head ask for the bold face of the typeface at once, since the title
 * is set in it: left alone, a browser fetches a font only after it has read the stylesheet. The regular face is used
 * by map lettering alone, so it waits. Stylesheets and scripts keep SvelteKit's own rule.
 */
export const handle: Handle = async ({ event, resolve }) =>
    resolve(event, {
        preload: ({ type, path }) =>
            type === 'js' || type === 'css' || (type === 'font' && path.includes('Northbrae-Bold')),
    });
