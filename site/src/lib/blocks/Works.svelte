<!--
@component
The works a page names under its notes, as a list: the maps and lists its lines were read from, which no one fact
of the page cites. Nothing is drawn where there is none. Under numbered notes the list is led in with "Also drawn
from:", and with no notes above it the "Sources" heading is lead enough.
-->
<script lang="ts">
    import type { Citation as Cited } from '#lib/sources/sources.ts';
    import Citation from './Citation.svelte';

    interface Props {
        /** The works, from `worksOf()`. */
        works: Cited[];
        /** Whether numbered notes are above the list. */
        after: boolean;
    }

    let { works, after }: Props = $props();
</script>

{#if works.length > 0}
    {#if after}<p>Also drawn from:</p>{/if}
    <ul>
        {#each works as work (work.url)}<li><Citation citation={work} /></li>{/each}
    </ul>
{/if}

<style>
    p,
    ul {
        font-size: var(--size-small);
    }
</style>
