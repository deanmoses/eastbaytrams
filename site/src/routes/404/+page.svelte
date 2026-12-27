<!--
@component
What any address with no page answers: the build writes this page to 404.html, which site/wrangler.jsonc has
Cloudflare serve with status 404. It is shown at any depth, which is why the site's links start at the root.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Masthead from '#lib/blocks/Masthead.svelte';
</script>

<svelte:head>
    <title>Page not found · East Bay Trams</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main>
    <Masthead kicker="East Bay Trams" title="End of the line" motto="There is no page at this address." />

    <p><a href={resolve('/')}>Back to the front page</a></p>
</main>
