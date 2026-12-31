// A check of what the build wrote: what a search engine and a link preview read of every page. vite.config.ts runs
// it on every build, on every page, before it takes out the development pages, so a page that fails stops the
// build. It holds:
//
//   - one title, with the site's name; the page's own title, which is its og:title, no longer than OWN_TITLE and
//     the same words as its h1
//   - one description, of 70 to 160 characters; no title and no description shared by two pages
//   - a canonical link at the page's own address, the same as its og:url
//   - every og: tag a preview reads, and the card type; a share picture that the build wrote, 1200 by 630 and
//     under the 600 kB that the strictest preview takes, and no two pages sharing one
//   - structured data that parses, whose nodes name only nodes that are there, with whole addresses, and a
//     breadcrumb trail on every page but the front page
//   - HTML of no more than PAGE_BYTES
//   - `lang` on the page, exactly one h1, no heading level skipped, and words for every picture
//   - a sitemap that lists every such page once and nothing else
//
// A page marked `noindex` is held only to its title, its language, its headings and its pictures, and a
// development page to nothing.
//
// Usage: node check-heads.ts [folder]   (after a build: `npm run build:dev-pages` keeps every page)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'htmlparser2';
import sharp from 'sharp';
import { OWN_TITLE } from './src/lib/head.ts';
import { ORIGIN, SITE_NAME } from './src/lib/site.ts';

/** An element of a parsed page, as far as this check reads one. */
interface Element {
    name?: string;
    data?: string;
    attribs?: Record<string, string>;
    children?: Element[];
}

const DESCRIPTION = { least: 70, most: 160 };
const PICTURE = { width: 1200, height: 630, bytes: 600_000 };
/**
 * The most a page's HTML may weigh, before compression. Apple's link preview reads 1 MB of a page. A page with a
 * map this heavy most likely holds the map's data again: .claude/rules/network-map.md.
 */
const PAGE_BYTES = 1_000_000;
const OG = ['og:type', 'og:site_name', 'og:url', 'og:title', 'og:description', 'og:image', 'og:image:alt'];

function all(node: Element, test: (node: Element) => boolean, found: Element[] = []): Element[] {
    if (test(node)) found.push(node);
    for (const child of node.children ?? []) all(child, test, found);
    return found;
}

const named = (node: Element, name: string): Element[] => all(node, (one) => one.name === name);
const text = (node: Element): string => node.data ?? (node.children ?? []).map((child) => text(child)).join('');

function htmlFiles(folder: string): string[] {
    return readdirSync(folder).flatMap((entry) => {
        const file = path.join(folder, entry);
        if (statSync(file).isDirectory()) return htmlFiles(file);
        return file.endsWith('.html') ? [file] : [];
    });
}

/** Every `@id` a piece of structured data gives a node, and every one it only points to. */
function ids(value: unknown, given: Set<string>, pointed: Set<string>): void {
    if (Array.isArray(value)) {
        for (const item of value) ids(item, given, pointed);
        return;
    }
    if (typeof value !== 'object' || value === null) return;
    const entries: [string, unknown][] = Object.entries(value);
    const id = entries.find(([key]) => key === '@id')?.[1];
    if (typeof id === 'string') (entries.length === 1 ? pointed : given).add(id);
    for (const [, inner] of entries) ids(inner, given, pointed);
}

/** Every address in a piece of structured data that is not whole. */
function partAddresses(value: unknown, key = ''): string[] {
    if (Array.isArray(value)) return value.flatMap((item) => partAddresses(item, key));
    if (typeof value === 'object' && value !== null) {
        return Object.entries(value).flatMap(([inner, held]) => partAddresses(held, inner));
    }
    const address = ['@id', 'url', 'item', 'contentUrl', 'logo', 'license', 'acquireLicensePage'].includes(key);
    return address && typeof value === 'string' && !/^https?:\/\//v.test(value) ? [`${key} ${value}`] : [];
}

/** What is wrong with the heads of the pages a build wrote into `folder`, each fault a line. */
export async function faultsOf(folder: string): Promise<string[]> {
    const faults: string[] = [];
    const titles = new Map<string, string[]>();
    const descriptions = new Map<string, string[]>();
    const pictures = new Map<string, string[]>();
    const listable: string[] = [];

    for (const file of htmlFiles(folder).toSorted()) {
        const page = `/${path.relative(folder, file).replace(/\.html$/v, '')}`.replace(/^\/index$/v, '/');
        // A development page is the owner's tool, which no build publishes.
        if (page === '/dev' || page.startsWith('/dev/')) continue;
        const fault = (words: string): void => {
            faults.push(`${page}: ${words}`);
        };
        const source = readFileSync(file, 'utf8');
        const bytes = Buffer.byteLength(source);
        if (bytes > PAGE_BYTES)
            fault(`it weighs ${String(Math.round(bytes / 1000))} kB, over ${String(PAGE_BYTES / 1000)} kB`);
        const document: Element = parseDocument(source);
        const [head] = named(document, 'head');
        if (head === undefined) {
            fault('it has no head');
            continue;
        }
        const metas = named(head, 'meta');
        const meta = (key: string): string[] =>
            metas
                .filter((one) => one.attribs?.['name'] === key || one.attribs?.['property'] === key)
                .map((one) => one.attribs?.['content'] ?? '');

        if ((named(document, 'html')[0]?.attribs?.['lang'] ?? '') === '') fault('its <html> has no lang');
        const tabs = named(head, 'title').map((one) => text(one));
        if (tabs.length !== 1) fault(`it has ${String(tabs.length)} titles`);
        const levels = all(document, (one) => /^h[1-6]$/v.test(one.name ?? '')).map((one) => Number(one.name?.[1]));
        if (levels.filter((level) => level === 1).length !== 1) fault('it does not have exactly one h1');
        let last = 0;
        for (const level of levels) {
            if (level > last + 1) {
                fault(`a heading skips from h${String(last)} to h${String(level)}`);
                break;
            }
            last = level;
        }
        for (const picture of named(document, 'img')) {
            if (picture.attribs?.['alt'] === undefined)
                fault(`a picture has no alt: ${picture.attribs?.['src'] ?? ''}`);
        }
        for (const drawing of named(document, 'svg')) {
            const told =
                drawing.attribs?.['aria-label'] !== undefined ||
                drawing.attribs?.['aria-hidden'] === 'true' ||
                named(drawing, 'title').length > 0;
            if (!told) fault('a drawing has neither words for it nor aria-hidden');
        }

        // The 404 page is not listed, and says so.
        if (meta('robots').some((content) => content.includes('noindex'))) continue;
        listable.push(page);
        const address = ORIGIN + page;

        const [tab = ''] = tabs;
        if (!tab.includes(SITE_NAME)) fault(`its title does not name the site: ${tab}`);
        titles.set(tab, [...(titles.get(tab) ?? []), page]);
        const [own = ''] = meta('og:title');
        if (own.length > OWN_TITLE)
            fault(`its own title is ${String(own.length)} characters, over ${String(OWN_TITLE)}`);
        if (!tab.startsWith(own)) fault(`its title does not start with its own title: ${tab}`);
        const [heading = ''] = named(document, 'h1').map((one) => text(one).replaceAll(/\s+/gv, ' ').trim());
        if (own !== heading) fault(`its own title, "${own}", is not its heading, "${heading}"`);

        const described = meta('description');
        const [description = ''] = described;
        if (described.length !== 1) fault(`it has ${String(described.length)} descriptions`);
        if (description.length < DESCRIPTION.least || description.length > DESCRIPTION.most) {
            fault(`its description is ${String(description.length)} characters: ${description}`);
        }
        descriptions.set(description, [...(descriptions.get(description) ?? []), page]);

        const canonical = named(head, 'link')
            .filter((link) => link.attribs?.['rel'] === 'canonical')
            .map((link) => link.attribs?.['href']);
        if (canonical.length !== 1 || canonical[0] !== address) fault(`its canonical link is ${canonical.join(', ')}`);
        for (const key of OG) {
            if (meta(key).length !== 1 || meta(key)[0] === '') fault(`it has ${String(meta(key).length)} of ${key}`);
        }
        if (meta('og:url')[0] !== address) fault(`its og:url is ${meta('og:url').join(', ')}`);
        if (meta('twitter:card')[0] !== 'summary_large_image') fault('it has no large card for a preview');

        const [picture = ''] = meta('og:image');
        pictures.set(picture, [...(pictures.get(picture) ?? []), page]);
        const kept = path.join(folder, picture.slice(ORIGIN.length));
        if (!picture.startsWith(`${ORIGIN}/`) || !existsSync(kept)) {
            fault(`its share picture was not built: ${picture}`);
        } else {
            const { width, height } = await sharp(kept).metadata();
            if (width !== PICTURE.width || height !== PICTURE.height) {
                fault(`its share picture is ${String(width)} by ${String(height)}`);
            }
            if (meta('og:image:width')[0] !== String(width) || meta('og:image:height')[0] !== String(height)) {
                fault('its og:image:width and og:image:height are not its share picture\u{2019}s');
            }
            if (statSync(kept).size > PICTURE.bytes) fault(`its share picture is ${String(statSync(kept).size)} bytes`);
        }

        const scripts = named(head, 'script').filter((one) => one.attribs?.['type'] === 'application/ld+json');
        if (scripts.length !== 1) fault(`it has ${String(scripts.length)} pieces of structured data`);
        for (const script of scripts) {
            let data: unknown;
            try {
                data = JSON.parse(text(script));
            } catch {
                fault('its structured data does not parse');
                continue;
            }
            const given = new Set<string>();
            const pointed = new Set<string>();
            ids(data, given, pointed);
            for (const id of pointed) if (!given.has(id)) fault(`its structured data points to ${id}, which it lacks`);
            for (const part of partAddresses(data))
                fault(`its structured data has an address that is not whole: ${part}`);
            if (!given.has(address)) fault('its structured data has no node for the page itself');
            if (page !== '/' && !given.has(`${address}#breadcrumbs`)) fault('its structured data has no breadcrumbs');
        }
    }

    for (const [held, what] of [
        [titles, 'a title'],
        [descriptions, 'a description'],
        [pictures, 'a share picture'],
    ] as const) {
        for (const [value, pages] of held) {
            if (pages.length > 1) faults.push(`${pages.join(' and ')} share ${what}: ${value}`);
        }
    }

    const sitemap = [
        ...readFileSync(path.join(folder, 'sitemap.xml'), 'utf8').matchAll(/<loc>(?<address>[^<]+)<\/loc>/gv),
    ]
        .map((found) => found.groups?.['address'] ?? '')
        .toSorted();
    const wanted = listable.map((page) => ORIGIN + page).toSorted();
    if (sitemap.join('\n') !== wanted.join('\n')) {
        const extra = sitemap.filter((address) => !wanted.includes(address));
        const missing = wanted.filter((address) => !sitemap.includes(address));
        faults.push(
            `the sitemap does not list the pages once each: it lacks ${missing.join(', ') || 'none'}, and has ${extra.join(', ') || 'none'} that is no page or is listed twice`,
        );
    }
    return faults;
}

// eslint-disable-next-line n/no-unsupported-features/node-builtins -- Node 24, which the site needs, has it
if (import.meta.main) {
    const faults = await faultsOf(process.argv[2] ?? 'build');
    for (const fault of faults) console.error(`check-heads: ${fault}`);
    if (faults.length > 0) process.exitCode = 1;
    else console.log('check-heads: passed');
}
