// Structured data for a page's head: what tells a search engine, in schema.org's words, what the page is, where it
// sits in the site, whose the site is and what its picture is. PageHead.svelte writes it for every page. The types
// are schema-dts's, which are made from schema.org's own vocabulary, so the type check refuses a type or a property
// schema.org does not have. .claude/rules/page-heads.md says which types were chosen and why. It names no person.
import type {
    Article,
    BreadcrumbList,
    CollectionPage,
    Graph,
    ImageObject,
    Organization,
    Thing,
    WebApplication,
    WebPage,
    WebSite,
} from 'schema-dts';
import { ORIGIN, SITE_FULL_NAME, SITE_NAME } from './site.ts';

/** A page above this one, or one this page lists: its name and its path from the site's root. */
export interface Crumb {
    name: string;
    path: string;
}

/** What the page is about, where schema.org has a type for it. A service has none. */
export type About =
    | { kind: 'town'; name: string }
    | { kind: 'place'; name: string; town: string; point: [longitude: number, latitude: number] | undefined }
    | { kind: 'company'; name: string };

/** A photograph of the page, as a search engine's picture search reads it. */
interface Pictured {
    /** The address of its widest copy. */
    url: string;
    width: number;
    height: number;
    title: string;
    alt: string;
    /** Where its holder shows it. */
    source: string;
    /** The license and the credit it asks for. A photograph in the public domain has neither. */
    license: { url: string | undefined; credit: string } | undefined;
}

/** Everything a page's structured data is made from. */
export interface Described {
    /** The page's path from the site's root: `/` or `/towns/berkeley`. */
    path: string;
    /**
     * What the page is: the front page; a page of history, with a subject and a story; a list of pages; a tool that
     * works in the browser; or a plain page.
     */
    kind: 'home' | 'article' | 'collection' | 'tool' | 'page';
    title: string;
    description: string;
    /** The pages above it, from the one under the front page down. */
    trail: Crumb[];
    /** The share picture: its whole address and what it shows. */
    picture: { url: string; width: number; height: number; alt: string };
    /** The photograph that leads the page. */
    photo?: Pictured | undefined;
    about?: About | undefined;
    /** The pages it lists, in order, where it is a list. */
    items?: Crumb[] | undefined;
    /** The day its record last changed, as `2026-12-28`. */
    modified?: string | undefined;
    /** The day it was first published, as `2026-12-28`. */
    published?: string | undefined;
}

const WEBSITE = `${ORIGIN}/#website`;
const ORGANIZATION = `${ORIGIN}/#organization`;
const CALIFORNIA = { '@type': 'PostalAddress', addressRegion: 'CA', addressCountry: 'US' } as const;

const whole = (path: string): string => ORIGIN + path;

function aboutOf(about: About): Thing {
    if (about.kind === 'town') return { '@type': 'City', name: about.name, address: CALIFORNIA };
    if (about.kind === 'company') return { '@type': 'Organization', name: about.name };
    return {
        '@type': 'Place',
        name: about.name,
        address: { ...CALIFORNIA, addressLocality: about.town },
        ...(about.point === undefined
            ? {}
            : { geo: { '@type': 'GeoCoordinates', longitude: about.point[0], latitude: about.point[1] } }),
    };
}

/** A page's structured data: one graph, whose nodes name each other by `@id`. */
export function graphOf(page: Described): Graph {
    const url = whole(page.path);
    const home = page.kind === 'home';

    // The site and the campaign. The front page says all of it, which is where a search engine reads the site's
    // name from; every other page names the two, so that its graph stands alone.
    const site: WebSite = {
        '@type': 'WebSite',
        '@id': WEBSITE,
        url: `${ORIGIN}/`,
        name: SITE_NAME,
        ...(home ? { alternateName: SITE_FULL_NAME } : {}),
        inLanguage: 'en-US',
        publisher: { '@id': ORGANIZATION },
    };
    const campaign: Organization = {
        '@type': 'Organization',
        '@id': ORGANIZATION,
        name: SITE_NAME,
        url: `${ORIGIN}/`,
        ...(home
            ? {
                  alternateName: SITE_FULL_NAME,
                  logo: `${ORIGIN}/built/icon-192.png`,
                  description: "A public campaign to bring trams back to San Francisco's East Bay.",
              }
            : {}),
    };

    const card: ImageObject = {
        '@type': 'ImageObject',
        '@id': `${url}#share-picture`,
        url: page.picture.url,
        contentUrl: page.picture.url,
        width: { '@type': 'QuantitativeValue', value: page.picture.width, unitCode: 'E37' },
        height: { '@type': 'QuantitativeValue', value: page.picture.height, unitCode: 'E37' },
        description: page.picture.alt,
    };
    const { photo } = page;
    const photograph: ImageObject | undefined =
        photo === undefined
            ? undefined
            : {
                  '@type': 'ImageObject',
                  '@id': `${url}#photograph`,
                  url: photo.url,
                  contentUrl: photo.url,
                  width: { '@type': 'QuantitativeValue', value: photo.width, unitCode: 'E37' },
                  height: { '@type': 'QuantitativeValue', value: photo.height, unitCode: 'E37' },
                  name: photo.title,
                  description: photo.alt,
                  // Where a reader finds the photograph and its terms: its holder's own page.
                  acquireLicensePage: photo.source,
                  ...(photo.license === undefined
                      ? {}
                      : {
                            // The credit is whom the license asks to be named, often the photograph's holder and
                            // not its maker, so it is never given as the `creator`.
                            creditText: photo.license.credit,
                            ...(photo.license.url === undefined ? {} : { license: photo.license.url }),
                        }),
              };
    const lead = { '@id': photograph === undefined ? `${url}#share-picture` : `${url}#photograph` };

    const trail = [{ name: SITE_NAME, path: '/' }, ...page.trail, { name: page.title, path: page.path }];
    const breadcrumbs: BreadcrumbList | undefined = home
        ? undefined
        : {
              '@type': 'BreadcrumbList',
              '@id': `${url}#breadcrumbs`,
              itemListElement: trail.map((crumb, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: crumb.name,
                  item: whole(crumb.path),
              })),
          };

    const shared = {
        '@id': url,
        url,
        name: page.title,
        description: page.description,
        isPartOf: { '@id': WEBSITE },
        inLanguage: 'en-US',
        primaryImageOfPage: lead,
        ...(breadcrumbs === undefined ? {} : { breadcrumb: { '@id': `${url}#breadcrumbs` } }),
        ...(page.published === undefined ? {} : { datePublished: page.published }),
        ...(page.modified === undefined ? {} : { dateModified: page.modified }),
    };
    const listed: CollectionPage | undefined =
        page.kind === 'collection'
            ? {
                  '@type': 'CollectionPage',
                  ...shared,
                  mainEntity: {
                      '@type': 'ItemList',
                      numberOfItems: page.items?.length ?? 0,
                      itemListElement: (page.items ?? []).map((item, index) => ({
                          '@type': 'ListItem',
                          position: index + 1,
                          name: item.name,
                          url: whole(item.path),
                      })),
                  },
              }
            : undefined;
    const plain: WebPage = {
        '@type': 'WebPage',
        ...shared,
        ...(home ? { about: { '@id': ORGANIZATION } } : {}),
        ...(page.kind === 'tool' ? { mainEntity: { '@id': `${url}#tool` } } : {}),
    };

    // A page of history is an article by the campaign: schema.org's word for a page with a subject and a story.
    // A trace's page is headed by a question, and is still an article: a search engine's question-and-answer types
    // are for pages where readers send in the answers.
    const article: Article | undefined =
        page.kind === 'article'
            ? {
                  '@type': 'Article',
                  '@id': `${url}#article`,
                  headline: page.title,
                  description: page.description,
                  image:
                      photograph === undefined
                          ? [{ '@id': `${url}#share-picture` }]
                          : [lead, { '@id': `${url}#share-picture` }],
                  author: { '@id': ORGANIZATION },
                  publisher: { '@id': ORGANIZATION },
                  mainEntityOfPage: { '@id': url },
                  isPartOf: { '@id': WEBSITE },
                  inLanguage: 'en-US',
                  ...(page.published === undefined ? {} : { datePublished: page.published }),
                  ...(page.modified === undefined ? {} : { dateModified: page.modified }),
                  ...(page.about === undefined ? {} : { about: aboutOf(page.about) }),
              }
            : undefined;

    // A tool that costs nothing and runs in any browser. With no rating it earns no special search result, and
    // none is made up.
    const tool: WebApplication | undefined =
        page.kind === 'tool'
            ? {
                  '@type': 'WebApplication',
                  '@id': `${url}#tool`,
                  name: page.title,
                  url,
                  description: page.description,
                  applicationCategory: 'ReferenceApplication',
                  operatingSystem: 'Any',
                  browserRequirements: 'Requires JavaScript',
                  isAccessibleForFree: true,
                  offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
                  provider: { '@id': ORGANIZATION },
              }
            : undefined;

    return {
        '@context': 'https://schema.org',
        '@graph': [site, campaign, listed ?? plain, breadcrumbs, article, tool, photograph, card].filter(
            (node) => node !== undefined,
        ),
    };
}

/**
 * The script element that holds a page's structured data, for `{@html}` inside `<svelte:head>`. A "<" in the data
 * is written as its escape, so nothing in it can end the element.
 */
export function structuredDataTag(data: object): string {
    return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', String.raw`\u003c`)}</script>`;
}
