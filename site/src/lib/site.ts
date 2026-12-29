// What the site is called and where it lives, for the places that must give a whole address: the head of a page
// search engines list, and the sitemap. It also holds the addresses a visitor may write to.

/** The site's address, with no slash at its end. A page's whole address is this and then its path. */
export const ORIGIN = 'https://eastbaytrams.org';

/** The campaign's short name, as a link preview and a search result show it. */
export const SITE_NAME = 'East Bay Trams';

/** The campaign's name in full. */
export const SITE_FULL_NAME = 'San Francisco East Bay Trams';

/** The addresses a visitor may write to, each a role and never a person: anything at all, the press, and the historic
    network's history. infra/CLAUDE.md says what carries the mail. */
export const MAIL = {
    hello: 'hello@eastbaytrams.org',
    press: 'press@eastbaytrams.org',
    history: 'history@eastbaytrams.org',
} as const;
