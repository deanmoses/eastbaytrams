<!--
@component
A note under a table cell's own words, on a line of its own: an old street name, or where a date was read.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        /** The note. */
        children: Snippet;
    }

    let { children }: Props = $props();
</script>

<small>{@render children()}</small>

<style>
    small {
        display: block;
        font-weight: 400;
    }
</style>
