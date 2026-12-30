<!--
@component
The numbers of the notes a fact rests on, as `[3][4]`, set after the fact's words. Each is a link to its note in the
page's `Notes.svelte`, which shows the note in a card beside the number where a reader has a pointer. Nothing is drawn
for a fact with no note.
-->
<script lang="ts">
    import type { Mark } from '#lib/sources/notes.ts';

    interface Props {
        /** The fact's marks, from a `NoteBook`. */
        marks: Mark[];
    }

    let { marks }: Props = $props();
</script>

{#each marks as mark (mark.n)}<sup>
        <a href="#note-{mark.n}" id={mark.first ? `cited-${String(mark.n)}` : undefined} data-note={mark.n}>
            <span class="sr">Note </span>[{mark.n}]
        </a>
    </sup>{/each}

<style>
    sup {
        font: inherit;
        font-size: smaller;
        font-weight: 400;
        line-height: 0;
        letter-spacing: 0;
        margin-inline-start: 0.15em;

        /* A number stays on the line of the word it follows. */
        white-space: nowrap;
    }

    /* A word joiner: without it a browser may break the line after a full stop that an opening bracket follows.
       It is drawn by CSS so that copied words do not carry it. */
    sup::before {
        content: '\2060';
    }

    a {
        text-decoration: none;

        /* Where a note's back-link lands: clear of the window's top edge. */
        scroll-margin-top: var(--space-l);
    }

    .sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
</style>
