<!--
@component
What every page is set in. It loads the two stylesheets every page shares, colors first, so the build bundles them
with the styles of the page's own blocks.
-->
<script lang="ts">
    import '../built/colors.css';
    import '../style.css';
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();
</script>

{@render children()}
