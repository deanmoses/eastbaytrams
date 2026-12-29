import type { HandleClientError } from '@sveltejs/kit/hooks';

/** What each browser says when a script it was told to import did not arrive: Chrome, Firefox, Safari. */
const NOT_LOADED = /dynamically imported module|importing a module script failed/iv;

/** A wait that never ends, so that SvelteKit goes no further with the error it handed over. */
const forever = new Promise<never>(() => {
    // Never settled.
});

/**
 * Runs in the browser when a page fails there. Every page is whole in its HTML before any script runs, so a script
 * that does not arrive must not cost the reader the page. It can fail to arrive while a deploy spreads: for a few
 * seconds one Cloudflare location serves the new page and another does not have its files yet. Left alone, SvelteKit
 * then wipes the page and draws "500 Internal Error" in its place.
 *
 * So when the page being opened lost a script, the wait never ends and the HTML stays as it was served, without what
 * its scripts would have added. When a link was followed and the next page's script did not arrive, the browser loads
 * that page whole instead. This leans on SvelteKit awaiting this hook before it clears the page: after raising
 * SvelteKit, take a script out of a build and see that the page still shows.
 *
 * SvelteKit also calls this when it fetches a page ahead of a click. The site does not ask for that, so it
 * never happens. Before adding `data-sveltekit-preload-data`, change this: a failed fetch on a hover would open the
 * link.
 */
export const handleError: HandleClientError = async ({ error, event }) => {
    if (!(error instanceof Error) || !NOT_LOADED.test(error.message)) {
        return;
    }
    if (event.url.pathname !== location.pathname) {
        location.assign(event.url);
    }
    await forever;
};
