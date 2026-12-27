<!--
@component
A note under a table cell's own words, on a line of its own: where a date was read. Never put one in a header cell,
which a screen reader says again with every cell of its row: a street's old name has a row of its own.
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
