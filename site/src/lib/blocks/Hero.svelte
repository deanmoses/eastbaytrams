<!--
@component
The hero: a poster. A picture fills the foot of the double-bordered frame, and the title sits above it and in its
sky. The picture is 3 by 2, with sky across its top fifth or so. The build writes it at several widths and in newer
formats, and a browser takes the smallest that fills the frame. It goes first inside the page's `<main>`, so that the
title is part of what the page is about, and runs the whole width of the page.
-->
<script lang="ts">
    import type { Picture } from '@sveltejs/enhanced-img';
    import Frame from './Frame.svelte';
    import TitleLettering from './TitleLettering.svelte';

    interface Props {
        /** The small line above the title. */
        kicker: string;
        /** The page's one <h1>. */
        title: string;
        /** The line under the squares. */
        motto: string;
        /** The picture, imported with `?enhanced` on the end of its path. */
        picture: Picture;
        /** What a screen reader says in the picture's place. */
        alt: string;
    }

    let { kicker, title, motto, picture, alt }: Props = $props();
</script>

<header class="hero">
    <Frame>
        <!-- The picture is as wide as the frame, which grows to --measure-wide. At a phone's width it is cropped
             square, so it is drawn half as wide again as the frame. It is the largest thing on the page, so the
             browser is told to fetch it first. -->
        <enhanced:img
            class="landscape"
            src={picture}
            sizes="(width <= 40rem) 150vw, min(72rem, 100vw)"
            fetchpriority="high"
            {alt}
        />
        <div class="title">
            <TitleLettering {kicker} {title} {motto} />
        </div>
    </Frame>
</header>

<style>
    .hero {
        --title-size: var(--size-title);
        --squares-margin: var(--space-m);
        --frame-max: var(--measure-wide);

        /* The hero is a child of main, which holds its children to a column of text inside a gutter. It runs the whole
           width of the page instead, from the top, and leaves main's space under itself. A box of its own keeps
           the frame's margins inside it. */
        display: flow-root;
        max-width: none;
        margin: calc(-1 * var(--space-m)) calc(-1 * var(--gutter)) 0;
        padding-bottom: var(--space-m);

        /* The hero is laid out by its own width, below, not the window's. */
        container-type: inline-size;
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

        /* A printer would leave the fade out, and the picture would end in a hard edge behind the title. */
        print-color-adjust: exact;

        /* stylelint-disable-next-line color-named -- a mask's black is not a color: it means "show the picture here" */
        mask-image: linear-gradient(to bottom, transparent, black 22%);
    }

    .title {
        /* The space under the lettering is the part of the picture below its sky. Padding in percent is measured
		   from the frame's width, as the picture's height is, so the lettering always ends where the rooftops begin. */
        padding: clamp(1.6rem, 4vw, 2.6rem) var(--gutter) 45%;
        text-align: center;
    }

    /* At a phone's width the picture is square, cropped to its middle, so the tram stays large. */
    @container (width <= 40rem) {
        .landscape {
            aspect-ratio: 1;
        }

        .title {
            padding-bottom: 62%;
        }
    }
</style>
