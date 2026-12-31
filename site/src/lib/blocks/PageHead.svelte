<!--
@component
The head of a page that search engines list: its title and description, its one true address, what a shared link's
preview shows, and its structured data. The address is worked out from where the page is, so a page never writes
its own, and the share picture is the one src/lib/share/built.ts lists for that address.

A page that should not be listed, such as the 404 page, does not use this: it writes its `<title>` and a `noindex`
tag itself, and src/routes/sitemap.xml/+server.ts must leave it out.
-->
<script lang="ts">
    import { page } from '$app/state';
    import { titled } from '#lib/head.ts';
    import type { Photo } from '#lib/photos/types.ts';
    import { ORIGIN, SITE_NAME } from '#lib/site.ts';
    import { graphOf, structuredDataTag } from '#lib/structured-data.ts';
    import type { About, Crumb, Described } from '#lib/structured-data.ts';

    interface Props {
        /**
         * The page's own title, without the site's name: what a search result and a shared link's preview show. A
         * browser tab shows it with the site's name after it. Under about 60 characters, and never over 70.
         */
        title: string;
        /** What a search result shows under the title. Under about 160 characters. */
        description: string;
        /**
         * What the page is, for its structured data: a page of history (`article`), a list of pages
         * (`collection`), a tool, the front page (`home`), or a plain page.
         */
        kind?: Described['kind'];
        /** The pages above it, from the one under the front page down: in the history half, `/history` first. */
        trail?: Crumb[];
        /** What the page is about, where its structured data can say. */
        about?: About | undefined;
        /** The photograph that leads the page, where it has one. */
        photo?: Photo | undefined;
        /** The pages it lists, in order, where it is a list. */
        items?: Crumb[] | undefined;
        /** The whole of what a browser tab shows, where it is not the title and the site's name: the front page's. */
        tab?: string | undefined;
        /** The description in a shared link's preview, where it differs. */
        shareDescription?: string | undefined;
    }

    let {
        title,
        description,
        kind = 'page',
        trail = [],
        about,
        photo,
        items,
        tab,
        shareDescription = description,
    }: Props = $props();

    // Whole, with the domain: a search engine and a link preview read these away from the site.
    const address = $derived(ORIGIN + page.url.pathname);
    // The page's own share picture, or the site's, which site/render.py draws from art/og.html.
    const picture = $derived(
        page.data.share === undefined
            ? {
                  url: `${ORIGIN}/built/og.png`,
                  type: 'image/png',
                  alt: 'East Bay Trams, in green poster lettering, above a small teal and cream tram on grassy track.',
              }
            : { url: ORIGIN + page.data.share.picture, type: 'image/jpeg', alt: page.data.share.alt },
    );
    const data = $derived(
        graphOf({
            path: page.url.pathname,
            kind,
            title,
            description,
            trail,
            picture: { url: picture.url, width: 1200, height: 630, alt: picture.alt },
            photo:
                photo === undefined
                    ? undefined
                    : {
                          url: photo.large,
                          width: photo.width,
                          height: photo.height,
                          title: photo.title,
                          alt: photo.alt,
                          source: photo.source,
                          license: photo.license,
                      },
            about,
            items,
            modified: page.data.modified,
            published: page.data.published,
        }),
    );
</script>

<svelte:head>
    <title>{tab ?? titled(title)}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={address} />
    <!-- A search result may show the page's picture large. -->
    <meta name="robots" content="max-image-preview:large" />

    <meta property="og:type" content={kind === 'article' ? 'article' : 'website'} />
    <meta property="og:site_name" content={SITE_NAME} />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content={address} />
    <!-- Without the site's name, which a preview shows beside it. -->
    <meta property="og:title" content={title} />
    <meta property="og:description" content={shareDescription} />
    <meta property="og:image" content={picture.url} />
    <meta property="og:image:type" content={picture.type} />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content={picture.alt} />
    {#if kind === 'article' && page.data.published !== undefined}
        <meta property="article:published_time" content={page.data.published} />
    {/if}
    {#if kind === 'article' && page.data.modified !== undefined}
        <meta property="article:modified_time" content={page.data.modified} />
    {/if}
    <meta name="twitter:card" content="summary_large_image" />

    <!-- eslint-disable-next-line svelte/no-at-html-tags -- the data is the page's own, and structuredDataTag() escapes its "<" -->
    {@html structuredDataTag(data)}
</svelte:head>
