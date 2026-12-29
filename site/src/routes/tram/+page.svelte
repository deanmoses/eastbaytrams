<!--
@component
The kind of tram the campaign has in mind: how small it is, what it does for a street, and Coventry's, where the idea
comes from. The tram in the pictures is a stand-in, not a design, and the page says so: its size is Coventry's.
What is said of Coventry's rests on docs/research/comparables.md, which gives the source of each figure.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Frame from '#lib/blocks/Frame.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import { PHOTO_HOST } from '#lib/photos/photos.ts';
    import tramOnGrass from '#lib/pictures/tram-on-grass.webp?w=1536;1152;768;540&enhanced';
    import ScaleDrawing from '#lib/tram/ScaleDrawing.svelte';
    import TrackDepth from '#lib/tram/TrackDepth.svelte';

    /** The address of the photograph of Coventry's prototype, up to its width. */
    const PROTOTYPE = `${PHOTO_HOST}/coventry-tram-prototype/247dd984`;
</script>

<PageHead
    title="A new kind of tram"
    description="So frequent, you can forget the timetable. The small, battery-powered tram we want on East Bay streets."
/>

<main>
    <PageTitle title="A new kind of tram" above={[{ href: resolve('/'), text: 'Bring trams back to the East Bay' }]}>
        <p class="line">So frequent, you can forget the timetable.</p>
        <p>
            San Francisco&rsquo;s East&nbsp;Bay was tram territory for nearly 80 years. We want to bring trams back, and
            this is the kind we have in mind.
        </p>
    </PageTitle>

    <figure class="picture">
        <Frame>
            <enhanced:img
                src={tramOnGrass}
                sizes="min(72rem, 100vw)"
                fetchpriority="high"
                alt="A small teal and cream tram with tall windows and a cream bow-tie across its nose. There are no wires above it."
            />
        </Frame>
        <figcaption>A stand-in, to show the idea. Nobody has designed the real one yet.</figcaption>
    </figure>

    <section>
        <p>Picture a kind of tram you may not have seen before:</p>
        <ul class="points" role="list">
            <li><b>Small &amp; light.</b> Cheaper: shallow tracks leave most utilities where they are.</li>
            <li><b>Battery-powered.</b> No overhead wires or poles.</li>
            <li><b>On time.</b> In their own lane, so traffic can&rsquo;t hold them up.</li>
            <li><b>Frequent.</b> Driverless, so they can come often.</li>
        </ul>
    </section>

    <section class="wide">
        <h2>Smaller than a bus</h2>
        <p>
            Picture one car, about 36 feet long. That&rsquo;s shorter than a standard AC Transit bus, and much shorter
            than the streetcars that ran here a century ago. There&rsquo;d be room for more than 50 people, about 20 of
            them sitting down.
        </p>
        <ScaleDrawing />
    </section>

    <section>
        <h2>Just walk out and catch&nbsp;one</h2>
        <p>
            Trams should come every five minutes, and more at rush hour. You don&rsquo;t plan around it. You walk to the
            street corner, and one comes.
        </p>
        <p>
            Small driverless trams make that possible. Instead of one big one every 20 or 30 minutes, run a small one
            every 5.
        </p>
    </section>

    <section class="wide">
        <h2>Easy on the street</h2>
        <p>
            A light tram needs only a shallow track. This is cheaper to build: most utility pipes and cables stay where
            they are.
        </p>
        <TrackDepth />
    </section>

    <section class="beside">
        <h2>Borrowed from England</h2>
        <p>
            The city of Coventry, England, set out with the University of Warwick to develop a tram that was smaller,
            lighter and cheaper to install.
        </p>
        <!-- The photograph's files are where photos/CLAUDE.md says, with no record in data/: it is not of the historic network. -->
        <figure>
            <img
                src="{PROTOTYPE}-480.webp"
                srcset="{PROTOTYPE}-480.webp 480w, {PROTOTYPE}-850.webp 850w"
                sizes="min(26rem, 100vw)"
                width="850"
                height="524"
                loading="lazy"
                alt="A small silver tram with black windows and blue door frames, on a track in a city street."
            />
            <figcaption>
                Coventry&rsquo;s prototype on the street, June 2025.
                <small>
                    <a
                        href="https://commons.wikimedia.org/wiki/File:Coventry_Very_Light_Rail_Demonstration_(1),_Greyfriars_Road,_Coventry_-_geograph.org.uk_-_8067396.jpg"
                    >
                        Photo
                    </a>: P L Chadwick,
                    <a href="https://creativecommons.org/licenses/by-sa/2.0">CC BY-SA 2.0</a>
                </small>
            </figcaption>
        </figure>
        <p>
            In 2025 the city laid 720 feet of track in the middle of town in just eight weeks. The prototype tram ran
            for over six weeks and more than 3,000 people rode it. A longer test track has now been laid, and the city
            is talking to manufacturers about building the next tram.
        </p>
        <p>The tram we picture has the same size and passenger capacity as Coventry&rsquo;s.</p>
        <p>
            <a href="https://www.coventry.gov.uk/coventry-light-rail/coventry-light-rail-vehicle">
                Coventry&rsquo;s page about its tram
            </a>
        </p>
    </section>

    <section>
        <h2>Questions</h2>
        <h3>Has anyone done driverless yet?</h3>
        <p>
            Yes. Moscow already has driverless trams. Coventry says its tram could go driverless within weeks: the
            hurdle is regulation, not technology.
        </p>
        <p>The Bay Area is the home of self-driving cars. Why not self-driving trams too?</p>
        <h3>Could we buy Coventry&rsquo;s?</h3>
        <p>
            Perhaps. The city says it can sell its tram to other cities. The Bay Area could also build its own. What
            matters is the idea: small, light and frequent.
        </p>
        <h3>Why not Bus Rapid Transit (BRT)?</h3>
        <p>
            Do you want to live in a BRT town or a tram town? We think most people here would say tram. A tram belongs
            in a neighborhood where people walk and bike. And we&rsquo;ve been tram towns before.
        </p>
    </section>

    <section>
        <h2>Trams have run here before</h2>
        <p>
            <a href={resolve('/near')}>See which lines ran near you</a>.
        </p>
    </section>
</main>

<style>
    .line {
        margin-block: var(--space-m) var(--space-s);
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-lead);
        line-height: var(--leading-display);
        letter-spacing: var(--tracking-display);
        color: var(--green);
        text-wrap: balance;
    }

    /* The frame keeps a gutter of its own, so the page's is undone. */
    .picture {
        --frame-max: 60rem;

        display: flow-root;
        max-width: none;
        margin: 0 calc(-1 * var(--gutter));
    }

    /* The frame's own margin is the space above it. */
    .picture figcaption {
        margin-top: 0;
        padding-inline: var(--gutter);
        font-style: italic;
        text-align: center;
    }

    .points {
        list-style: none;
        margin: 0;
        padding: 0;
    }

    .points li {
        padding: var(--space-s) 0;
        border-bottom: 1px solid var(--khaki);
    }

    .points li:last-child {
        border-bottom: 0;
    }

    .points b {
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
        color: var(--brick);
        margin-right: 0.35em;
    }

    /* A section with a drawing in it: the drawing runs wider than the text round it. */
    .wide {
        max-width: var(--measure-wide);
    }

    .wide > h2,
    .wide > p {
        max-width: var(--measure);
        margin-inline: auto;
    }

    /* The Coventry section: its photograph hangs beside the text where there is room, and sits in it where not. */
    .beside {
        position: relative;
        max-width: var(--measure-wide);
        container-type: inline-size;
    }

    .beside > * {
        max-width: var(--measure);
        margin-inline: auto;
    }

    .beside figure {
        max-width: 26rem;
    }

    /* The credit the license asks for, quieter than the caption. */
    .beside small {
        display: block;
        font-size: var(--size-credit);
        color: var(--color-tram-fairing-grey);
    }

    .beside small a {
        color: inherit;
    }

    @container (width >= 66rem) {
        .beside figure {
            position: absolute;
            top: 0;
            left: calc(50% + var(--measure) / 2 + var(--space-xl));
            width: calc(50% - var(--measure) / 2 - var(--space-xl));
            margin: 0;
        }
    }
</style>
