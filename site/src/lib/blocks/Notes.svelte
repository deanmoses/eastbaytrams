<!--
@component
A page's numbered notes, as a list at its foot: each the source one fact was read in, with its words. A number in the
text, from `NoteMarks.svelte`, links to its note here, and the note links back to the first such number. The list is
in the HTML the build writes, so the notes are read without JavaScript.

Where a reader has a pointer or a keyboard, the note also shows in a card beside a number that is pointed at or
focused. The card is another way to the same words and holds nothing the list does not.
-->
<script lang="ts">
    import { on } from 'svelte/events';
    import type { Note } from '#lib/sources/notes.ts';
    import NoteBody from './NoteBody.svelte';

    interface Props {
        /** The page's notes, in order, from a `NoteBook`. */
        notes: Note[];
        /** Whether the list shows the notes' numbers. A page with no number in its text leaves them off. */
        numbered?: boolean;
    }

    let { notes, numbered = true }: Props = $props();

    // A card stays this long after the pointer leaves its number, in ms, so that the pointer can cross to the card.
    const LINGERS = 150;
    // The card's gap from its number and from the window's edges, in px.
    const GAP = 8;

    /** The note in the card, and where the card is, in px from the window's top left. Nothing while none shows. */
    let shown: { note: Note; x: number; y: number; above: boolean } | undefined = $state();
    let card: HTMLElement | undefined = $state();
    let leaving: ReturnType<typeof setTimeout> | undefined;

    const stay = (): void => {
        clearTimeout(leaving);
    };
    const hide = (): void => {
        stay();
        shown = undefined;
    };
    const leave = (): void => {
        stay();
        leaving = setTimeout(hide, LINGERS);
    };

    /** The number an event happened on, where it happened on one. */
    function markOf(event: Event): HTMLElement | undefined {
        const mark = event.target instanceof Element ? event.target.closest('a[data-note]') : null;
        return mark instanceof HTMLElement ? mark : undefined;
    }

    function show(event: Event): void {
        const mark = markOf(event);
        const note = notes.find((one) => String(one.n) === mark?.dataset['note']);
        if (mark === undefined || note === undefined) return;
        stay();
        const box = mark.getBoundingClientRect();
        // Above the number where it is in the lower half of the window, so the card is not cut off.
        const above = box.top > innerHeight / 2;
        shown = { note, x: box.left, y: (above ? innerHeight - box.top : box.bottom) + GAP, above };
    }

    $effect(() => {
        const offs = [
            on(document, 'mouseover', (event) => {
                if (matchMedia('(hover: hover)').matches) show(event);
            }),
            on(document, 'mouseout', (event) => {
                if (markOf(event) !== undefined) leave();
            }),
            on(document, 'focusin', show),
            on(document, 'focusout', (event) => {
                if (markOf(event) !== undefined) leave();
            }),
            on(document, 'keydown', (event) => {
                if (event.key === 'Escape') hide();
            }),
            // The card is placed against the window, so it would stay put while its number moved away.
            on(document, 'scroll', hide, { passive: true }),
        ];
        return () => {
            for (const off of offs) off();
            stay();
        };
    });

    // The card's place is set on the element, as CSS variables: the lint keeps `style` out of the markup. Its left
    // edge is kept inside the window, which needs its width, so this runs once the card is drawn.
    $effect(() => {
        if (shown === undefined || card === undefined) return;
        const room = document.documentElement.clientWidth - card.offsetWidth - GAP;
        card.style.setProperty('--left', `${String(Math.max(GAP, Math.min(shown.x, room)))}px`);
        card.style.setProperty(shown.above ? '--bottom' : '--top', `${String(shown.y)}px`);
        card.style.removeProperty(shown.above ? '--top' : '--bottom');
    });
</script>

<ol class={{ plain: !numbered }}>
    {#each notes as note (note.n)}
        <li id="note-{note.n}">
            {#if note.marked}
                <a class="back" href="#cited-{note.n}" aria-label="Back to where note {note.n} is cited">
                    &#x21A9;&#xFE0E;
                </a>
            {:else if note.about !== undefined}<i>{note.about}:</i>{/if}
            <NoteBody {note} />
        </li>
    {/each}
</ol>

{#if shown !== undefined}
    <aside bind:this={card} class="card" onmouseenter={stay} onmouseleave={leave} aria-hidden="true">
        <NoteBody note={shown.note} />
    </aside>
{/if}

<style>
    ol {
        padding-inline-start: var(--space-l);
        font-size: var(--size-small);
    }

    .plain {
        padding-inline-start: 0;
        list-style: none;
    }

    li {
        margin-bottom: var(--space-xs);

        /* Where a number's link lands: clear of the window's top edge. */
        scroll-margin-top: var(--space-l);
        overflow-wrap: anywhere;
    }

    /* The note a number was just followed to is lit, and fades. */
    li:target {
        animation: lit 2s ease-out;
    }

    @keyframes lit {
        from {
            background-color: color-mix(in srgb, var(--gold) 45%, transparent);
        }

        to {
            background-color: transparent;
        }
    }

    .back {
        text-decoration: none;
        margin-inline-end: var(--space-2xs);
    }

    .card {
        position: fixed;
        inset: var(--top, auto) auto var(--bottom, auto) var(--left, 0);
        z-index: 10;
        box-sizing: border-box;
        width: min(24rem, calc(100vw - 1rem));
        padding: var(--space-s);
        border: 1px solid var(--green);
        border-radius: 4px;
        background: var(--paper);
        box-shadow: 0 2px 10px color-mix(in srgb, var(--ink) 25%, transparent);
        font-size: var(--size-small);
        overflow-wrap: anywhere;
    }

    @media print {
        .card {
            display: none;
        }
    }
</style>
