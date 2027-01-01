<!--
@component
The head of a page that is built and not yet published: its title, and a tag that asks search engines not to list
it. It stands where `PageHead.svelte` will, and src/routes/sitemap.xml/+server.ts leaves the page out.
-->
<script lang="ts">
    import { titled } from '#lib/head.ts';

    interface Props {
        /** The page's own title, without the site's name: the words of its `h1`. */
        title: string;
    }

    let { title }: Props = $props();
</script>

<svelte:head>
    <title>{titled(title)}</title>
    <meta name="robots" content="noindex" />
</svelte:head>
