<!--
@component
A page's historic photographs, as a section of it that runs wider than the text, and nothing where there are none. One is
shown large with its caption, and under it is a row of small squares, one for each. A click on a
square puts that photograph in the large one's place. The first few squares are shown, and the last of their row is
"more", which brings the rest and then, as "Show fewer" after the last of them, takes them away again. The large picture is a link to its widest copy, and with scripts off so is each square.
The pictures are not the site's own files: they come from the campaign's photograph store, so they are plain `<img>`
elements, not `<enhanced:img>`.
-->
<script lang="ts">
    import PhotoCaption from '#lib/blocks/PhotoCaption.svelte';
    import type { Photo } from '#lib/photos/types.ts';

    interface Props {
        /** The photographs, the one to show first at their head. */
        photos: Photo[];
        /** How many squares the first row holds, "more" among them. */
        first?: number;
    }

    let { photos, first = 6 }: Props = $props();

    let figure: HTMLElement | undefined = $state();
    /** Which photograph is shown large. */
    let at = $state(0);
    const open = $derived(photos[at]);
    /** How many squares show before "more", which takes the last place of the row when there are more. */
    const shown = $derived(photos.length > first ? first - 1 : photos.length);

    function show(event: MouseEvent, index: number): void {
        // A click with a key held is the reader asking for a new tab, which the link gives.
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        at = index;
        // On a phone the large picture may be off the top of the screen: bring it back.
        if (figure !== undefined && figure.getBoundingClientRect().top < 0)
            figure.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /** After "Show fewer" the squares are a row or two again: keep the reader at them, not far down the page. */
    function closed(event: Event & { currentTarget: HTMLInputElement }): void {
        if (!event.currentTarget.checked) event.currentTarget.closest('li')?.scrollIntoView({ block: 'nearest' });
    }

    function keyed(event: KeyboardEvent): void {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        at = (at + (event.key === 'ArrowRight' ? 1 : -1) + photos.length) % photos.length;
    }
</script>

{#snippet square(photo: Photo, index: number, extra: boolean)}
    <li class={{ extra }}>
        <a
            href={photo.large}
            aria-current={index === at ? 'true' : undefined}
            onclick={(event) => {
                show(event, index);
            }}
        >
            <img
                class="square"
                src={photo.src}
                width="480"
                height="480"
                alt={photo.alt}
                loading="lazy"
                decoding="async"
            />
        </a>
    </li>
{/snippet}

{#if open !== undefined}
    <section aria-label="Photographs">
        <!-- The arrow keys step through the photographs from any link here. -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div onkeydown={keyed}>
            <figure bind:this={figure}>
                <a class="frame" href={open.large}>
                    {#key open.id}
                        <img
                            class="large"
                            src={open.src}
                            srcset={open.srcset}
                            sizes="(min-width: 52rem) 48rem, 100vw"
                            width={open.width}
                            height={open.height}
                            alt={open.alt}
                        />
                    {/key}
                </a>
                <figcaption aria-live="polite"><PhotoCaption photo={open} /></figcaption>
            </figure>

            {#if photos.length > 1}
                <!-- "More" is a checkbox, so that it works with scripts off: ticked, the rest of the squares come and
                     it reads "Show fewer". It is after them, so it ends the first row until they come. -->
                <ul role="list">
                    {#each photos as photo, index (photo.id)}{@render square(photo, index, index >= shown)}{/each}
                    {#if photos.length > shown}
                        <li class="more">
                            <label>
                                <input type="checkbox" onchange={closed} />
                                <span class="closed">+{photos.length - shown} more</span>
                                <span class="opened">Show fewer</span>
                            </label>
                        </li>
                    {/if}
                </ul>
            {/if}
        </div>
    </section>
{/if}

<style>
    /* Wider than the text. */
    section {
        max-width: 48rem;
        margin-top: var(--space-xl);
    }

    div {
        container-type: inline-size;
    }

    figure {
        margin: 0;
        scroll-margin-top: var(--space-m);
    }

    /* One shape for every photograph, so the page under it does not move as another is shown. A tall one has
       room at its sides. */
    .frame {
        aspect-ratio: 3 / 2;
        display: grid;
        place-items: center;
        min-height: 0;
    }

    .large {
        display: block;
        width: auto;
        max-width: 100%;
        height: auto;
        max-height: 100%;
        min-height: 0;
        border: 1px solid var(--ink);
    }

    figcaption {
        /* Room for a title of two lines, a place and a credit, so the squares under it keep still. */
        min-height: 6.5em;
        margin-top: var(--space-xs);
    }

    ul {
        display: grid;

        /* Three abreast, and six where there is room: a whole row of the first few, with "more" at its end. */
        grid-template-columns: repeat(3, 1fr);
        gap: var(--space-xs);
        margin: var(--space-xs) 0 0;
        padding: 0;
        list-style: none;
    }

    @container (min-width: 32rem) {
        ul {
            grid-template-columns: repeat(6, 1fr);
        }
    }

    /* A square as the photographs are, also when it stands in a row alone. */
    .more {
        position: relative;
        aspect-ratio: 1;
    }

    .extra {
        display: none;
    }

    ul:has(:checked) .extra {
        display: block;
    }

    .opened,
    ul:has(:checked) .closed {
        display: none;
    }

    ul:has(:checked) .opened {
        display: inline;
    }

    li a {
        display: block;
    }

    .square {
        display: block;
        width: 100%;
        height: auto;
        aspect-ratio: 1;
        object-fit: cover;
        border: 1px solid var(--ink);
    }

    /* The square of the photograph shown large. */
    [aria-current] .square {
        outline: 3px solid var(--brick);
        outline-offset: -3px;
    }

    label {
        display: grid;
        place-content: center;
        box-sizing: border-box;
        height: 100%;
        border: 1px solid var(--ink);
        text-align: center;
        cursor: pointer;
    }

    /* It is said in the links' color and underlined, as a thing to click. */
    label span {
        color: var(--brick);
        text-decoration: underline;
    }

    @media (hover: hover) {
        a:hover .square,
        label:hover {
            outline: 2px solid var(--brick);
            outline-offset: -2px;
        }
    }

    label:has(:focus-visible) {
        outline: 2px solid var(--brick);
        outline-offset: 2px;
    }

    /* The checkbox itself is not drawn. It still takes the keyboard. */
    input {
        position: absolute;
        opacity: 0;
    }
</style>
