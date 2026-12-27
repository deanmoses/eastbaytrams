// The sitemap: every page of the site that search engines should list, which static/robots.txt points them to. The
// build writes it to sitemap.xml from the pages under src/routes/, so a new page is listed without anyone adding it.
import { ORIGIN } from '#lib/site.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

/** Pages that are not listed: the 404 page and the development pages, which are marked `noindex` too. */
const UNLISTED = [/^\/404$/v, /^\/dev(?:\/|$)/v];

/** The path of every page, from the folder its +page.svelte is in. A folder in round brackets is not in the path. */
const paths = Object.keys(import.meta.glob('/src/routes/**/+page.svelte')).map((file) => {
    const folders = file
        .slice('/src/routes/'.length, -'+page.svelte'.length)
        .split('/')
        .filter((folder) => folder !== '' && !folder.startsWith('('));
    return `/${folders.join('/')}`;
});

export const GET: RequestHandler = () => {
    const listed = paths.filter((path) => UNLISTED.every((pattern) => !pattern.test(path))).toSorted();
    // A page whose address has a part filled in from data has no one address to list here.
    const open = listed.find((path) => path.includes('['));
    if (open !== undefined) throw new Error(`The sitemap cannot list ${open}: give it the page's real addresses.`);
    const body = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...listed.map((path) => `  <url><loc>${ORIGIN}${path}</loc></url>`),
        '</urlset>',
        '',
    ].join('\n');
    return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
