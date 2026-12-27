<!--
@component
The hero: a poster. A picture fills the foot of a frame with the same double border as the masthead's plate, and the
title sits above it and in its sky. The picture is 3 by 2, with sky across its top fifth or so.
-->
<script lang="ts">
    import TitleLettering from './TitleLettering.svelte';

    interface Props {
        /** The small line above the title. */
        kicker: string;
        /** The page's one <h1>. */
        title: string;
        /** The line under the squares. */
        motto: string;
        /** The picture's address, with its size in px and what a screen reader says in its place. */
        picture: string;
        pictureWidth: number;
        pictureHeight: number;
        alt: string;
    }

    let { kicker, title, motto, picture, pictureWidth, pictureHeight, alt }: Props = $props();
</script>

<header class="hero">
    <img class="landscape" src={picture} width={pictureWidth} height={pictureHeight} {alt} />
    <div class="title">
        <TitleLettering {kicker} {title} {motto} />
    </div>
</header>

<style>
    .hero {
        --band: clamp(8px, 1.6vw, 16px);
        --title-size: clamp(3rem, 13vw, 6.5rem);
        --squares-margin: 1rem;

        position: relative;
        isolation: isolate;
        overflow: hidden;
        max-width: 72rem;
        margin: clamp(0.75rem, 3vw, 2rem) auto;
        width: calc(100% - 2 * clamp(0.75rem, 3vw, 2rem));
        border: var(--band) solid var(--gold);
        border-radius: 10px;
    }

    /* The thin green line inside the gold band. */
    .hero::before {
        content: '';
        position: absolute;
        inset: 6px;
        z-index: 2;
        border: 2px solid var(--green);
        pointer-events: none;
    }

    /* The picture is pinned to the foot of the frame at its own shape, 3 by 2. Its top edge fades into the paper, so
	   the sky carries on up behind the lettering. */
    .landscape {
        position: absolute;
        bottom: 0;
        left: 0;
        z-index: -1;
        width: 100%;
        height: auto;
        aspect-ratio: 3 / 2;
        object-fit: cover;
        mask-image: linear-gradient(to bottom, transparent, black 22%);
    }

    .title {
        /* The space under the lettering is the part of the picture below its sky. Padding in percent is measured
		   from the frame's width, as the picture's height is, so the lettering always ends where the rooftops begin. */
        padding: clamp(1.6rem, 4vw, 2.6rem) 1.25rem 45%;
        text-align: center;
    }

    /* On a phone the picture is square, cropped to its middle, so the tram stays large. */
    @media (width <= 40rem) {
        .landscape {
            aspect-ratio: 1;
        }

        .title {
            padding-bottom: 62%;
        }
    }
</style>
