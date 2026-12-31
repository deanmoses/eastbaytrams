<!--
@component
A paragraph of a page's copy: its passages in order, each with its links and followed by the numbers of the notes
it rests on. It is a run of words with no element round it, so a page puts it in a `<p>`, a list item or a table cell.
-->
<script lang="ts">
    import type { CitedPassage } from '#lib/sources/prose.ts';
    import NoteMarks from './NoteMarks.svelte';

    interface Props {
        /** The paragraph, from `proseOf()` or `paragraphOf()`. */
        passages: CitedPassage[];
    }

    let { passages }: Props = $props();
    const gap = ' ';
</script>

{#each passages as passage, at (at)}{at > 0
        ? gap
        : ''}{#each passage.runs as run, part (part)}{#if run.href === undefined}{run.text}{:else}<a href={run.href}>
                {run.text}
            </a>{/if}{/each}<NoteMarks marks={passage.marks} />{/each}
