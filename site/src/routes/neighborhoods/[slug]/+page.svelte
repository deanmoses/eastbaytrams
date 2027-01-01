<!--
@component
The page of one neighborhood: what and where it is and what the trams or trains made of it, its center marked on the
map with its lines lit, its photographs, the days in its making, its story, its lines, what the trams left in it and
its sources. Everything on it comes from data, and a section with no data is left off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import Dated from '#lib/blocks/Dated.svelte';
    import LineName from '#lib/blocks/LineName.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Passages from '#lib/blocks/Passages.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import Story from '#lib/blocks/Story.svelte';
    import Unlisted from '#lib/blocks/Unlisted.svelte';
    import { described } from '#lib/head.ts';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { NEIGHBORHOODS_LIVE } from '#lib/neighborhoods/live.ts';
    import type { LineHere } from '#lib/neighborhoods/neighborhoods.ts';
    import { joiner } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const place = $derived(data.page);

    /** Its towns as a sentence names them: "Berkeley and Oakland". */
    const where = $derived(new Intl.ListFormat('en-US', { type: 'conjunction' }).format(place.towns));
    /** Whether it had trams and trains both, so that each needs a list with a heading of its own. */
    const both = $derived(place.trams.length > 0 && place.trains.length > 0);
</script>

{#if NEIGHBORHOODS_LIVE}
    <PageHead
        kind="article"
        title={place.heading}
        description={described([
            `${place.name} is a historic tram neighborhood in ${where}.`,
            ...place.summary.split(/(?<=\.) /v),
        ])}
        trail={[
            { name: 'East Bay Historic Rail Network', path: resolve('/history') },
            { name: 'Tram neighborhoods', path: resolve('/neighborhoods') },
        ]}
        about={{ kind: 'place', name: place.name, town: place.towns[0] ?? '', point: place.center.point }}
        photo={data.photos[0]}
    />
{:else}
    <Unlisted title={place.heading} />
{/if}

{#snippet lines(these: LineHere[])}
    <ul>
        {#each these as line (line.id)}
            <li>
                <LineName
                    route={line.route}
                    name={line.line}
                    href={line.slug === undefined ? undefined : resolve('/services/[slug]', { slug: line.slug })}
                />
                <!-- A line is marked only where its tie to the neighborhood is inferred, as a street on a line's page is. -->
                {#if line.inferred}<CellNote>Inferred</CellNote>{/if}
            </li>
        {/each}
    </ul>
{/snippet}

<main>
    <PageTitle
        title={place.heading}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/neighborhoods'), text: 'Tram neighborhoods' },
        ]}
    >
        <!-- The page says what and where it is, and the record's summary goes on from there. -->
        <p>
            {place.name} is a historic <a href={resolve('/neighborhoods')}>tram neighborhood</a> in
            {#each place.towns as town, at (town)}
                {#if data.towns[town] === undefined}{town}{:else}<a
                        href={resolve('/towns/[slug]', { slug: data.towns[town] })}
                    >
                        {town}
                    </a>{/if}{joiner(place.towns.length, at)}
            {/each}. <Passages passages={[place.opening]} />
        </p>
    </PageTitle>

    <MapFigure heading="The historic trams of {place.name}">
        <StillPickMap map={data.map} />
    </MapFigure>

    <Photographs photos={data.photos} />

    {#if place.events.length > 0}
        <section>
            <h2>Key dates</h2>
            <Dated events={place.events} />
        </section>
    {/if}

    <Story story={place.story} />

    {#if place.trams.length > 0 || place.trains.length > 0}
        <section>
            <!-- With one kind of line the section's heading names it, and the list needs none of its own. -->
            <h2>{both ? 'The lines' : `The ${place.trams.length > 0 ? 'tram' : 'train'} lines`}</h2>
            {#if place.trams.length > 0}
                {#if both}<h3>Trams</h3>{/if}
                {@render lines(place.trams)}
            {/if}
            {#if place.trains.length > 0}
                {#if both}<h3>Trains</h3>{/if}
                {@render lines(place.trains)}
            {/if}
        </section>
    {/if}

    {#if place.traces.length > 0}
        <section>
            <h2>What is left to see</h2>
            <ul>
                {#each place.traces as trace (trace.slug)}
                    <li><a href={resolve('/traces/[slug]', { slug: trace.slug })}>{trace.title}</a></li>
                {/each}
            </ul>
        </section>
    {/if}

    {#if place.notes.length > 0}
        <section>
            <h2>Sources</h2>
            <Notes notes={place.notes} />
        </section>
    {/if}
</main>
