<!--
@component
The story on a history page: its section, under the heading "The story". Nothing is drawn where the record has none.
-->
<script lang="ts">
    import type { CitedPassage } from '#lib/sources/prose.ts';
    import Passages from './Passages.svelte';

    interface Props {
        /** The story, a paragraph to an entry, from `proseOf()`. */
        story: CitedPassage[][];
    }

    let { story }: Props = $props();
</script>

{#if story.length > 0}
    <section>
        <h2>The story</h2>
        {#each story as paragraph, at (at)}<p><Passages passages={paragraph} /></p>{/each}
    </section>
{/if}
