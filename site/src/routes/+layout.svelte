<!--
@component
What every page is set in. It loads the two stylesheets every page shares, colors first, so the build bundles them
with the styles of the page's own blocks, and it puts the header over every page and the footer under it. Once a page
has loaded in a browser it tells the site so, which is how the site counts its readers: site/CLAUDE.md, "Counting".
-->
<script lang="ts">
    import { onMount } from 'svelte';
    import { dev } from '$app/env';
    import { page } from '$app/state';
    import '../built/colors.css';
    import '../style.css';
    import Invite from '#lib/blocks/Invite.svelte';
    import SiteFooter from '#lib/blocks/SiteFooter.svelte';
    import SiteHeader from '#lib/blocks/SiteHeader.svelte';
    import { EVERY_SECTION } from '#lib/sections.ts';
    import { COUNT_PATH, readingOf } from '#lib/count/reading.ts';
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();

    /** Whether the page is of the history half: a section's index, or a page under one. */
    const history = $derived(
        EVERY_SECTION.some(({ route }) => page.route.id === route || page.route.id?.startsWith(`${route}/`) === true),
    );

    // The path alone, never the query: a street lookup's answer holds an address there. The dev server has nothing
    // at that address to take it.
    onMount(() => {
        if (!dev) {
            navigator.sendBeacon(COUNT_PATH, JSON.stringify(readingOf(location.pathname, document.referrer)));
        }
    });
</script>

{#if history}<Invite />{/if}

<SiteHeader onPoster={page.route.id === '/'} />

{@render children()}

<SiteFooter />
