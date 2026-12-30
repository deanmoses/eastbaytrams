<!--
@component
The works a page names under its notes, as a list: the maps and lists its lines were read from, which no one fact
of the page cites. Nothing is drawn where there is none.
-->
<script lang="ts">
    import type { Citation as Cited } from '#lib/sources/sources.ts';
    import Citation from './Citation.svelte';

    interface Props {
        /** The works, from `worksOf()`. */
        works: Cited[];
        /** What the works are to the page, as `Its lines were read from`. */
        lead: string;
    }

    let { works, lead }: Props = $props();
</script>

{#if works.length > 0}
    <p>{lead}:</p>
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
