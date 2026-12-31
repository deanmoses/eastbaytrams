<!--
@component
What one note says: the source as it was read, where in it, what its link asks of a reader, and its words. Words a
machine read from a scan are shown as it read them, and say so. It is a run of
words with no element round it: `Notes.svelte` puts it in a list item and in the card beside a number.
-->
<script lang="ts">
    import type { Note } from '#lib/sources/notes.ts';
    import Citation from './Citation.svelte';
    import DateInWords from './DateInWords.svelte';

    interface Props {
        note: Note;
    }

    let { note }: Props = $props();
    const gap = ' ';
    /** A locator is written in the middle of a sentence, as `volume 27, page 191`: it opens one here. */
    const where = $derived(
        note.locator === undefined ? undefined : note.locator.charAt(0).toUpperCase() + note.locator.slice(1),
    );
</script>

{#if note.short === undefined}<Citation citation={note.citation} />{:else}<a href={note.citation.url}>
        {note.short}
    </a>{where === undefined ? '.' : ','}{/if}{#if where !== undefined}{gap}{note.short === undefined
        ? where
        : note.locator}.{/if}
{#if note.access === 'subscription'}Subscription required.{/if}
{#if note.otherwise}<i>Says otherwise.</i>{/if}
{#if note.asOf !== undefined}Shows the lines of <DateInWords date={note.asOf} />.{/if}
{#each note.says as said (said.words)}
    <span class="says">
        {#if said.quoted}&ldquo;{said.words}&rdquo;{:else}{said.words}{/if}
        {#if said.machineRead}<small>Machine-read text, errors uncorrected.</small>{/if}
    </span>
{/each}

<style>
    .says {
        display: block;
        margin-top: var(--space-2xs);
        padding-inline-start: var(--space-s);
        border-inline-start: 2px solid var(--gold);
    }

    /* Our note on the quote, not the source's words: on its own line, at the size of a credit. */
    small {
        display: block;
        font-size: var(--size-credit);
    }
</style>
