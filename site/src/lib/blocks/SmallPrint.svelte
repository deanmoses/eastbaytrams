<!--
@component
A note under a table or a sentence that a reader may skip: how a figure was counted, or whose data it is. It is set
smaller and greyer than the text it follows, as a picture's credit is.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        /** The note. */
        children: Snippet;
    }

    let { children }: Props = $props();
</script>

<p><small>{@render children()}</small></p>

<style>
    p {
        margin-top: var(--small-print-top, var(--space-xs));
        font-size: var(--size-credit);
        color: var(--color-tram-fairing-grey);
    }

    /* The size is the paragraph's, so that its lines sit as close as their letters ask. */
    small {
        font-size: inherit;
    }
</style>
