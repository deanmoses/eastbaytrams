<!--
@component
Pages under dev/ are for development only: they show work the owner has not approved for the live site. The build
leaves them out of build/, as vite.config.ts explains. Never link to one from a page a visitor sees.
-->
<script lang="ts">
    import type { LayoutProps } from './$types';

    let { children }: LayoutProps = $props();
</script>

<svelte:head>
    <meta name="robots" content="noindex" />
</svelte:head>

{@render children()}
