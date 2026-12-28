<!--
@component
A map on a page of text: it runs wider than the text, and its caption, where it has one, keeps to the text's width.
The map goes in as its content.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        /** The map. */
        children: Snippet;
        /** What the map shows, in a sentence or two. */
        caption?: string | undefined;
    }

    let { children, caption }: Props = $props();
</script>

<figure>
    {@render children()}
    {#if caption !== undefined}<figcaption>{caption}</figcaption>{/if}
</figure>

<style>
    figure {
        max-width: var(--measure-wide);
        margin-top: var(--space-xl);
    }

    figcaption {
        max-width: var(--measure);
        margin-inline: auto;
    }
</style>
