<!--
@component
What every page is set in. It loads the two stylesheets every page shares, colors first, so the build bundles them
with the styles of the page's own blocks, and it puts the footer under the page.
-->
<script lang="ts">
    import '../built/colors.css';
    import '../style.css';
    import SiteFooter from '#lib/blocks/SiteFooter.svelte';
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();
</script>

{@render children()}

<SiteFooter />
