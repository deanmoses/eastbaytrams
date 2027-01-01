// The sitemap: every page of the site that search engines should list, which static/robots.txt points them to. The
// build writes it to sitemap.xml from the pages under src/routes/, so a new page is listed without anyone adding it.
import { pages as companies } from '#lib/companies/built.ts';
import { modified } from '#lib/modified.ts';
import { pages as services } from '#lib/services/built.ts';
import { pages as neighborhoods } from '#lib/neighborhoods/built.ts';
import { NEIGHBORHOODS_LIVE } from '#lib/neighborhoods/live.ts';
import { ORIGIN } from '#lib/site.ts';
import { pages as towns } from '#lib/towns/built.ts';
import { pages as traces } from '#lib/traces/built.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

/**
 * Pages that are not listed: the 404 page, which is marked `noindex` too, the development pages, and the
 * neighborhoods' pages until they are published, which are marked `noindex` until then.
 */
const UNLISTED = [/^\/404$/v, /^\/dev(?:\/|$)/v, ...(NEIGHBORHOODS_LIVE ? [] : [/^\/neighborhoods(?:\/|$)/v])];

/**
 * The real addresses of each page whose address has a part filled in from data, by its route. A new route of that
 * kind stops the build until it is given here.
 */
const FILLED: Record<string, string[]> = {
    '/towns/[slug]': towns.map((page) => `/towns/${page.slug}`),
    '/services/[slug]': services.map((page) => `/services/${page.slug}`),
    '/companies/[slug]': companies.map((page) => `/companies/${page.slug}`),
    '/traces/[slug]': traces.map((page) => `/traces/${page.slug}`),
    '/neighborhoods/[slug]': neighborhoods.map((page) => `/neighborhoods/${page.slug}`),
};

/** The path of every page, from the folder its +page.svelte is in. A folder in round brackets is not in the path. */
const routes = Object.keys(import.meta.glob('/src/routes/**/+page.svelte')).map((file) => {
    const folders = file
        .slice('/src/routes/'.length, -'+page.svelte'.length)
        .split('/')
        .filter((folder) => folder !== '' && !folder.startsWith('('));
    return `/${folders.join('/')}`;
});

export const GET: RequestHandler = () => {
    const listed = routes
        .filter((route) => UNLISTED.every((pattern) => !pattern.test(route)))
        .flatMap((route) => {
            if (!route.includes('[')) return [route];
            const filled = FILLED[route];
            if (filled === undefined) {
                throw new Error(`The sitemap cannot list ${route}: give it the page's real addresses.`);
            }
            return filled;
        })
        .toSorted();
    const body = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...listed.map((path) => {
            // The day the page's record last changed, where it has a record: never the day of the build.
            const day = modified[path];
            return `  <url><loc>${ORIGIN}${path}</loc>${day === undefined ? '' : `<lastmod>${day}</lastmod>`}</url>`;
        }),
        '</urlset>',
        '',
    ].join('\n');
    return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
