<!--
@component
The index of the neighborhood pages: the map of the whole historic network with a dot at each neighborhood's center, and
the neighborhoods town by town, each by its name with what the trams or trains made of it.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Unlisted from '#lib/blocks/Unlisted.svelte';
    import { described, listed } from '#lib/head.ts';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { NEIGHBORHOODS_LIVE } from '#lib/neighborhoods/live.ts';
    import { joiner } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const TITLE = 'Tram neighborhoods';
    /** The towns that have a neighborhood, in the order of the neighborhoods: north to south. */
    const towns = $derived([...new Set(data.neighborhoods.map((place) => place.town))]);
</script>

{#if NEIGHBORHOODS_LIVE}
    <PageHead
        trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
        kind="collection"
        items={data.neighborhoods.map((place) => ({
            name: place.name,
            path: resolve('/neighborhoods/[slug]', { slug: place.slug }),
        }))}
        title={TITLE}
        description={described([
            `Neighborhoods of the East Bay that the historic trams and trains made: ${listed(
                data.neighborhoods.map((place) => place.name),
                60,
                'neighborhoods',
            )}.`,
            'A page for each, with its map, its lines and its story.',
        ])}
    />
{:else}
    <Unlisted title={TITLE} />
{/if}

<main>
    <PageTitle title={TITLE} above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]} />

    <!-- What a tram neighborhood is, in ordinary paragraphs and a list, not as the line under the title: it is too
         long to be centered there. -->
    <section>
        <p>
            A <strong>tram neighborhood</strong> is a neighborhood that was built along a tram line in the era before most
            families owned a private car. The tram shaped the neighborhood:
        </p>
        <ul>
            <li><strong>walkable streets</strong>: a 5&ndash;10 minute walk from a tram</li>
            <li>
                <strong>commercial corridors</strong>: shops, cafes, and grocers along tram lines
            </li>
            <li><strong>mixed housing</strong>: houses on side streets and apartments near the shops</li>
        </ul>
        <p>
            Many of America&rsquo;s most vibrant, beloved neighborhoods are tram neighborhoods. Some in the
            San&nbsp;Francisco East&nbsp;Bay are
            {#each data.neighborhoods as place, at (place.slug)}
                <a href={resolve('/neighborhoods/[slug]', { slug: place.slug })}>{place.name}</a>{joiner(
                    data.neighborhoods.length,
                    at,
                )}
            {/each}.
        </p>
    </section>

    <MapFigure heading="Map of the neighborhoods">
        <StillPickMap map={data.map} />
    </MapFigure>

    {#each towns as town (town)}
        <section>
            <h2>
                {#if data.towns[town] === undefined}{town}{:else}<a
                        href={resolve('/towns/[slug]', { slug: data.towns[town] })}
                    >
                        {town}
                    </a>{/if}
            </h2>
            <dl>
                {#each data.neighborhoods.filter((place) => place.town === town) as place (place.slug)}
                    <dt><a href={resolve('/neighborhoods/[slug]', { slug: place.slug })}>{place.name}</a></dt>
                    <dd>{place.summary}</dd>
                {/each}
            </dl>
        </section>
    {/each}

    <section>
        <p>
            Places like these are also called <a href={resolve('/streetcar-suburbs')}>streetcar suburbs</a>.
        </p>
    </section>
</main>

<style>
    dt {
        margin-top: var(--space-s);
        font-weight: 700;
    }

    dd {
        margin: 0;
    }
</style>
