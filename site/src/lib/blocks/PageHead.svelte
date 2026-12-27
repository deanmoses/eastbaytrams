<!--
@component
The head of a page that search engines list: its title and description, its one true address, and what a shared
link's preview shows. The address is worked out from where the page is, so a page never writes its own.

A page that should not be listed, such as the 404 page, does not use this: it writes its `<title>` and a `noindex`
tag itself, and src/routes/sitemap.xml/+server.ts must leave it out.
-->
<script lang="ts">
    import { page } from '$app/state';
    import { ORIGIN, SITE_NAME } from '#lib/site.ts';

    interface Props {
        /** What a browser tab and a search result show. Under about 60 characters. */
        title: string;
        /** What a search result shows under the title. Under about 160 characters. */
        description: string;
        /** The title in a shared link's preview, where it differs. The preview names the site beside it. */
        shareTitle?: string | undefined;
        /** The description in a shared link's preview, where it differs. */
        shareDescription?: string | undefined;
    }

    let { title, description, shareTitle = title, shareDescription = description }: Props = $props();

    // Whole, with the domain: a search engine and a link preview read these away from the site.
    const address = $derived(ORIGIN + page.url.pathname);
</script>

<svelte:head>
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={address} />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={SITE_NAME} />
    <meta property="og:url" content={address} />
    <meta property="og:title" content={shareTitle} />
    <meta property="og:description" content={shareDescription} />
    <!-- The link-preview picture, which site/render.py draws from art/og.html. -->
    <meta property="og:image" content="{ORIGIN}/built/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta
        property="og:image:alt"
        content="East Bay Trams, in green poster lettering, above a small teal and cream tram on grassy track."
    />
    <meta name="twitter:card" content="summary_large_image" />
</svelte:head>
