<!--
@component
The hero: a poster. A picture fills the foot of the double-bordered frame, and the title sits above it and in its
sky. The picture is 3 by 2, with sky across its top fifth or so.
-->
<script lang="ts">
    import Frame from './Frame.svelte';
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
    <Frame>
        <img class="landscape" src={picture} width={pictureWidth} height={pictureHeight} {alt} />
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
