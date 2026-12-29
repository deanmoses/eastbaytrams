<!--
@component
What a reporter needs for a story: the campaign in a paragraph, facts with their sources, words to quote, and pictures
to download. The files to download are in static/press/. The facts are in docs/research/bay-area-history.md and
docs/research/comparables.md.
-->
<script lang="ts">
    import { asset, resolve } from '$app/paths';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import historicMap from '#lib/pictures/press-map.webp?w=1200;768;540&enhanced';
    import tramFront from '#lib/pictures/press-tram-front.webp?w=1200;768;540&enhanced';
    import tramSide from '#lib/pictures/press-tram-side.webp?w=1200;768;540&enhanced';
    import tramThreeQuarter from '#lib/pictures/press-tram-three-quarter.webp?w=1200;768;540&enhanced';
    import tramOnStreet from '#lib/pictures/tram-on-street.webp?w=1536;1152;768;540&enhanced';
    import { MAIL } from '#lib/site.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const TRAMS = [
        {
            picture: tramOnStreet,
            file: asset('press/east-bay-tram-on-a-street.jpg'),
            size: '1536 × 1024',
            title: 'On a shopping street',
            note: 'Made with AI, based on our 3D model.',
            alt: 'A small green and cream tram signed Fourth Street on a street of shops, with people walking, a cyclist in a bike lane and golden hills behind.',
        },
        {
            picture: tramThreeQuarter,
            file: asset('press/east-bay-tram-three-quarter.jpg'),
            size: '4000 × 2250',
            title: 'Three-quarter view',
            note: 'Rendered from our 3D model.',
            alt: 'A small teal and cream tram on grassy track, seen from its front corner, with rows of teal seats behind tall windows.',
        },
        {
            picture: tramSide,
            file: asset('press/east-bay-tram-side.jpg'),
            size: '4000 × 2250',
            title: 'From the side',
            note: 'Rendered from our 3D model.',
            alt: 'The teal and cream tram from the side: one short car with two double doors and two wide windows between them.',
        },
        {
            picture: tramFront,
            file: asset('press/east-bay-tram-front.jpg'),
            size: '4000 × 2250',
            title: 'From the front',
            note: 'Rendered from our 3D model.',
            alt: 'The teal and cream tram from the front, with one round headlight at the center of a cream bow-tie.',
        },
    ];
</script>

<!-- Under each quote, since a reporter copies one at a time. -->
{#snippet by()}
    <footer>Dean Moses, founder of East&nbsp;Bay Trams</footer>
{/snippet}

<PageHead
    title="Press"
    description="For reporters: the campaign to bring trams back to the East Bay in brief, with facts, quotes, and pictures and a map to download."
/>

<main>
    <PageTitle title="Press">
        <p>Writing a story? Here are facts, quotes and pictures you can use.</p>
        <p class="address"><a href="mailto:{MAIL.press}?subject=Press">{MAIL.press}</a></p>
    </PageTitle>

    <section>
        <h2>In brief</h2>
        <p>
            East&nbsp;Bay Trams is a campaign to bring trams back to Berkeley, Oakland and the rest of San
            Francisco&rsquo;s East&nbsp;Bay. Trams ran here from 1869 to 1948, and many neighborhoods grew up around
            them. The campaign wants a new network of small, battery-powered trams that come every few minutes. Berkeley
            resident Dean Moses started it in late 2026.
        </p>
        <p><a href={resolve('/about')}>More about the campaign</a></p>
    </section>

    <section>
        <h2>Facts</h2>
        <h3>The historic East&nbsp;Bay tram network</h3>
        <ul>
            <li>
                The first tram was pulled by a horse, along Telegraph and Broadway in Oakland, in
                <a href="https://projects.journalism.berkeley.edu/actransit/conis_feature.html">1869</a>.
            </li>
            <li>
                At the peak in the 1920s, trams and the Key System&rsquo;s trains carried
                <a href="https://www.kqed.org/news/12073762/the-rise-and-fall-of-bay-area-streetcar-transit-system">
                    more than 100 million passengers a year
                </a>.
            </li>
            <li>
                The last tram ran on <a href="https://en.wikipedia.org/wiki/Key_System">November 28, 1948</a>. Buses
                replaced them.
            </li>
            <li>In many places, <a href={resolve('/trams-came-first')}>the tram came before the houses</a>.</li>
        </ul>
        <h3>The kind of tram we want</h3>
        <ul>
            <li>
                About the size of Coventry&rsquo;s: one car, 36 feet long, with room for 56 people, 20 of them sitting
                down. That&rsquo;s shorter than a standard AC Transit bus.
            </li>
            <li>Battery-powered, with no overhead wires.</li>
            <li>In its own lane, every five minutes, and more often at rush hour.</li>
            <li>Driverless, so it can come often.</li>
            <li>
                Modeled on <a href="https://www.coventry.gov.uk/coventry-light-rail/coventry-light-rail-vehicle">
                    the one Coventry, England, is developing
                </a>, which carried more than 3,000 people in a trial in 2025.
            </li>
        </ul>
        <p><a href={resolve('/tram')}>More about the tram</a></p>
    </section>

    <section>
        <h2>Quotes</h2>
        <p>Use any of these.</p>
        <h3>On taking a tram to the ferry</h3>
        <p>
            In November 2026, Berkeley&rsquo;s City Council <a
                href="https://www.berkeleyside.org/2026/11/18/berkeley-ferry-san-francisco-marina-waterfront"
            >
                approved the permit
            </a>
            for
            <a
                href="https://berkeleyca.gov/your-government/our-work/capital-projects/berkeley-pier-ferry-access-project"
            >
                a new ferry terminal
            </a> at the Marina.
        </p>
        <blockquote>
            <p>
                &ldquo;For years I drove to the Berkeley Marina to catch the Tideline ferry to San Francisco. It was
                great. My commute never felt like a grind. But how much more magical would it have been to get to the
                ferry by tram?&rdquo;
            </p>
            {@render by()}
        </blockquote>
        <h3>Why trams?</h3>
        <blockquote>
            <p>
                &ldquo;Ninety percent of the trips out of my house are on foot. It&rsquo;s healthy, it&rsquo;s scenic,
                it&rsquo;s social. But that means my world is fairly small. Trams would make it bigger. I could pop over
                to Oakland or Solano for lunch, or catch a show, and never need the car.&rdquo;
            </p>
            {@render by()}
        </blockquote>
        <h3>On trams and buses</h3>
        <blockquote>
            <p>
                &ldquo;Buses do an important job, and we need them. But I&rsquo;ve never been on one that made me happy.
                A tram ride can be the best part of the trip.&rdquo;
            </p>
            {@render by()}
        </blockquote>
        <h3>On streets people love</h3>
        <blockquote>
            <p>
                &ldquo;The most beloved streets in the world are made for walking, and trams fit right in. They can rub
                shoulders with pedestrians. They can cross a plaza or a park. They can even run on grass.&rdquo;
            </p>
            {@render by()}
        </blockquote>
        <h3>On bikes</h3>
        <blockquote>
            <p>
                &ldquo;I ride a bike. But what about when it&rsquo;s raining? Or cold, like every evening here? Berkeley
                is aging, and I don&rsquo;t see many 70-year-olds on bikes. That&rsquo;s going to be me in 20 years.
                Trams work for all of us, all the time.&rdquo;
            </p>
            {@render by()}
        </blockquote>
        <h3>On going driverless</h3>
        <blockquote>
            <p>
                &ldquo;We can&rsquo;t afford to run a tram every five minutes with a driver on each one. Without
                drivers, we might.&rdquo;
            </p>
            {@render by()}
        </blockquote>
    </section>

    <section class="wide">
        <h2>Pictures of the tram</h2>
        <p>
            This tram is a stand-in. It shows the kind of tram we have in mind, but nobody has designed the real one
            yet. Please say so in your caption. The pictures are free to use, with no need to ask. Credit: East&nbsp;Bay
            Trams.
        </p>
        <p>
            Its colors are a nod to the trams that ran here. The green, the cream and the bow-tie across the nose come
            from <a
                href="https://www.wrm.org/visit/car-roster/passenger-cars/streetcars/item/58-east-bay-street-railways-352"
            >
                car 352
            </a>, an East&nbsp;Bay streetcar built in 1911 and restored to the way it looked in 1931. The Western
            Railway Museum in Solano County has it, and it still runs.
        </p>
        <ul class="pictures" role="list">
            {#each TRAMS as { picture, file, size, title, note, alt } (file)}
                <li>
                    <enhanced:img src={picture} sizes="(min-width: 48rem) 35rem, 100vw" loading="lazy" {alt} />
                    <b>{title}</b>
                    <p>{note}</p>
                    <a href={file} download>Download JPEG</a>
                    <small>{size} pixels</small>
                </li>
            {/each}
        </ul>
    </section>

    <section>
        <h2>Map of the historic network</h2>
        <p>
            Trams are in red, trains in blue, over today&rsquo;s streets. It shows lines from different years together,
            and some are still missing. Free to use. Credit: East&nbsp;Bay Trams.
        </p>
        <figure>
            <enhanced:img
                src={historicMap}
                sizes="min(34rem, 100vw)"
                loading="lazy"
                alt="Map of the East Bay's historic tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
            />
            <figcaption>
                <a href={asset('press/east-bay-historic-rail-map.png')} download>Download PNG</a>
                <small>3456 × 3954 pixels</small>
            </figcaption>
        </figure>
        <p>Your town has a map and a history of its own: <a href={resolve('/towns')}>find your town</a>.</p>
    </section>

    <section>
        <h2>Historic photographs</h2>
        <p>
            Click a photograph for our largest copy. The credit and terms are under each one, and &ldquo;Source&rdquo;
            leads to the original. There are more on <a href={resolve('/towns')}>the towns&rsquo; pages</a>.
        </p>
    </section>
    <Photographs photos={data.photos} />

    <section>
        <h2>Logo</h2>
        <img
            src={asset('press/east-bay-trams-logo.svg')}
            width="160"
            height="160"
            loading="lazy"
            alt="The East Bay Trams logo: a cream and green tram before teal hills, on a square ochre tile."
        />
        <p>
            <a href={asset('press/east-bay-trams-logo.svg')} download>Download SVG</a> or
            <a href={asset('press/east-bay-trams-logo.png')} download>PNG</a>
        </p>
    </section>

    <section>
        <h2>Need something else?</h2>
        <p>An interview, another picture, a fact checked? Write to us.</p>
        <p class="address"><a href="mailto:{MAIL.press}?subject=Press">{MAIL.press}</a></p>
    </section>
</main>

<style>
    .address {
        font-size: var(--size-lead);
        overflow-wrap: anywhere;
    }

    blockquote {
        margin: var(--space-xs) 0 var(--space-l);
        padding-inline-start: var(--space-m);
        border-inline-start: 3px solid var(--gold);
    }

    blockquote p {
        margin: 0;
    }

    blockquote footer {
        margin-top: var(--space-2xs);
        font-size: var(--size-small);
        font-style: italic;
    }

    .wide {
        max-width: var(--measure-wide);
    }

    .wide > h2,
    .wide > p {
        max-width: var(--measure);
        margin-inline: auto;
    }

    /* Two across where there is room, one on a phone. */
    .pictures {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
        gap: var(--space-xl) var(--space-l);
        margin: var(--space-l) 0 0;
        padding: 0;
        list-style: none;
    }

    .pictures b {
        display: block;
        margin-top: var(--space-xs);
    }

    .pictures p {
        margin: 0;
    }

    small {
        margin-inline-start: var(--space-xs);
        font-size: var(--size-small);
    }
</style>
