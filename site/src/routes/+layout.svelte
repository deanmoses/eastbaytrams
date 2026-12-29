<!--
@component
What every page is set in. It loads the two stylesheets every page shares, colors first, so the build bundles them
with the styles of the page's own blocks, and it puts the footer under the page and, once the site is launched, the
header over every page. site/launch.ts is the launch switch.
-->
<script lang="ts">
    import { page } from '$app/state';
    import '../built/colors.css';
    import '../style.css';
    import SiteFooter from '#lib/blocks/SiteFooter.svelte';
    import SiteHeader from '#lib/blocks/SiteHeader.svelte';
    import { launched } from '#lib/launch.ts';
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();
</script>

{#if launched}<SiteHeader onPoster={page.route.id === '/'} />{/if}

{@render children()}

<SiteFooter />
