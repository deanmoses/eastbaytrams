<!--
@component
A map on a page of text: it runs wider than the text, and its heading and its caption, where it has them, keep to the text's width.
The map goes in as its content.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        /** The map. */
        children: Snippet;
        /** What the map shows, in a sentence or two. */
        caption?: string | undefined;
        /** A heading over the map, where the page gives it a section's heading of its own. */
        heading?: string | undefined;
    }

    let { children, caption, heading }: Props = $props();
</script>

<figure>
    {#if heading !== undefined}<h2>{heading}</h2>{/if}
    {@render children()}
    {#if caption !== undefined}<figcaption>{caption}</figcaption>{/if}
</figure>

<style>
    figure {
        max-width: var(--measure-wide);
        margin-top: var(--space-xl);
    }

    h2,
    figcaption {
        max-width: var(--measure);
        margin-inline: auto;
    }
</style>
