<!--
@component
What every page is set in. It loads the two stylesheets every page shares, colors first, so the build bundles them
with the styles of the page's own blocks, and it puts the header over every page and the footer under it.
-->
<script lang="ts">
    import { page } from '$app/state';
    import '../built/colors.css';
    import '../style.css';
    import SiteFooter from '#lib/blocks/SiteFooter.svelte';
    import SiteHeader from '#lib/blocks/SiteHeader.svelte';
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();
</script>

<SiteHeader onPoster={page.route.id === '/'} />

{@render children()}

<SiteFooter />
