<!--
@component
Someone's own words, set off by a rule down the side, with who said them underneath. The words go in the
`<blockquote>` and the attribution in the `<figcaption>` outside it, as HTML asks: a quotation holds nothing but what
was said. The rule is the quotation mark, so the
words go in without any, and a dash leads the attribution.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        /** What was said, a paragraph or an excerpt each, without quotation marks. */
        words: string[];
        /** Whether the words are excerpts from here and there, not running text: an ellipsis leads each after the first. */
        excerpts?: boolean;
        /** Who said it: a name, or a `Citation`. */
        by: Snippet;
    }

    let { words, excerpts = false, by }: Props = $props();
</script>

<figure>
    <blockquote>
        {#each words as said, index (said)}
            <p>{excerpts && index > 0 ? '… ' : ''}{said}</p>
        {/each}
    </blockquote>
    <figcaption>&mdash; {@render by()}</figcaption>
</figure>

<style>
    figure {
        margin: var(--space-xs) 0 var(--space-l);
        padding-inline-start: var(--space-m);
        border-inline-start: 3px solid var(--gold);
    }

    blockquote {
        margin: 0;
        padding: 0;
        border: 0;
    }

    p {
        margin-block: 0 var(--space-xs);
    }

    p:last-child {
        margin-bottom: 0;
    }

    figcaption {
        margin-top: var(--space-2xs);
    }
</style>
