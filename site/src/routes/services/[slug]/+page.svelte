<!--
@component
The page of one historic service, a tram or a train: where it ran, lit up on the map of the whole network, the
streets it used with the buses on them now, its story and its sources. Everything on it comes from data, and a
section with no data is left off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import NoteMarks from '#lib/blocks/NoteMarks.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import Notice from '#lib/blocks/Notice.svelte';
    import Passages from '#lib/blocks/Passages.svelte';
    import Story from '#lib/blocks/Story.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import SmallPrint from '#lib/blocks/SmallPrint.svelte';
    import StreetRow from '#lib/blocks/StreetRow.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { joiner } from '#lib/words.ts';
    import { busesInWords } from '#lib/services/buses.ts';
    import type { StreetRidden } from '#lib/services/types.ts';
    import {
        alongOf,
        descriptionOf,
        eraOf,
        layOf,
        otherNamesOf,
        thingOf,
        unsureOf,
        yearsOf,
    } from '#lib/services/wording.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const service = $derived(data.page);
    const train = $derived(service.type === 'train');
    /** What a reader calls the service, in a sentence. */
    const thing = $derived(thingOf(service));
    const years = $derived(yearsOf(service));
    const along = $derived(alongOf(service));

    /** The page of each numbered tram this one met, by its number. */
    const pageOf = $derived(
        new Map(service.met.flatMap((other) => (other.number === undefined ? [] : [[other.number, other.slug]]))),
    );
    /** The numbered trams on a street, each with its page. */
    const sharing = (street: StreetRidden) => street.shared.map((number) => ({ number, slug: pageOf.get(number) }));
    /** Whether any street was shared: the column is left off where none was. */
    const anyShared = $derived(service.streets.some((street) => street.shared.length > 0));

    const busWords = $derived(busesInWords(service.buses, service.streets));
</script>

{#snippet townLinks()}
    {#each service.towns as town, at (town)}
        {#if data.towns[town] === undefined}{town}{:else}<a href={resolve('/towns/[slug]', { slug: data.towns[town] })}>
                {town}
            </a>{/if}{joiner(service.towns.length, at)}
    {/each}{service.towns.length > 0 ? '.' : ''}
{/snippet}

<!-- The companies that ran it, in order: "Oakland Traction and then the Key System". -->
{#snippet firms()}
    {#each data.ranBy as ran, at (ran.company)}
        {at > 0 ? ' and then ' : ''}{#if ran.slug === undefined}{ran.name}{:else}<a
                href={resolve('/companies/[slug]', { slug: ran.slug })}
            >
                {ran.name}
            </a>{/if}
    {/each}
{/snippet}

<PageHead
    kind="article"
    title={service.heading}
    description={descriptionOf(service)}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Tram and train lines', path: resolve('/services') },
    ]}
    photo={data.photos[0]}
/>

<main>
    <PageTitle
        title={service.heading}
        under={years}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/services'), text: 'Tram and train lines' },
        ]}
    >
        <p class="lead">
            {#if service.stub}
                Rails lay here{layOf(service)}{service.towns.length > 0 ? ' through' : '.'}
                {@render townLinks()}
                The rails were owned by
                {@render firms()}.
            {:else}
                {eraOf(service)}{service.towns.length > 0 ? ' through' : '.'}
                {@render townLinks()}
                {#if along !== ''}{along}{/if}
                {train ? 'The line' : 'It'} was run by
                {@render firms()}, as part of
                <a href={resolve('/history')}>the East Bay&rsquo;s {train ? 'rail' : 'tram'} network</a>.
            {/if}
            {otherNamesOf(service)}
        </p>
    </PageTitle>

    {#if service.stub}
        <Notice label="Provisional article">
            We know rails lay here, but not yet which route ran on them.
            {#if years !== undefined}The dates on this page are those of the rails.{/if}
        </Notice>
    {/if}

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if service.events.length > 0}
        <section>
            <h2>Key dates</h2>
            <table>
                <thead>
                    <tr><th scope="col">Date</th><th scope="col">What</th><th scope="col">Where</th></tr>
                </thead>
                <tbody>
                    {#each service.events as event (event.what + event.date + event.part)}
                        <tr>
                            <th scope="row"><DateInWords date={event.date} words={event.when} /></th>
                            <td>
                                {event.did}{event.earlier ? `, before this ${thing}` : ''}
                            </td>
                            <td>
                                {event.part.charAt(0).toUpperCase() + event.part.slice(1)}<NoteMarks
                                    marks={event.marks}
                                />
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    <Story story={service.story} />

    {#if service.streets.length > 0}
        <section>
            <h2>Along the line</h2>
            {#if service.covered !== undefined}
                <p class="buses">
                    {#if busWords === undefined}
                        No all-day bus follows these streets today.
                    {:else}
                        {busWords}
                    {/if}
                </p>
                <SmallPrint>{data.credit}</SmallPrint>
            {/if}
            <table>
                <thead>
                    <tr>
                        <th scope="col">Street</th>
                        {#if anyShared}
                            <th scope="col">{train ? 'Tram routes on the street' : 'Shared with'}</th>
                        {/if}
                        <th scope="col">Sources</th>
                    </tr>
                </thead>
                <tbody>
                    {#each service.streets as street (street.name)}
                        <StreetRow name={street.name} formerly={street.formerly} columns={anyShared ? 3 : 2}>
                            {#if anyShared}
                                <td>
                                    {#if street.shared.length > 0}
                                        {street.shared.length > 1 ? 'Routes' : 'Route'}
                                        {#each sharing(street) as { number, slug }, at (number)}
                                            {#if slug === undefined}{number}{:else}<a
                                                    href={resolve('/services/[slug]', { slug })}
                                                >
                                                    {number}
                                                </a>{/if}{joiner(street.shared.length, at)}
                                        {/each}
                                    {/if}
                                </td>
                            {/if}
                            <td>
                                {unsureOf(street, thing)}<NoteMarks marks={street.marks} />
                            </td>
                        </StreetRow>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if service.caveat !== undefined}
        <section>
            <h2>What is not certain</h2>
            <p><Passages passages={service.caveat} /></p>
        </section>
    {/if}

    {#if service.notes.length > 0}
        <section>
            <h2>Sources</h2>
            <Notes notes={service.notes} />
        </section>
    {/if}
</main>

<style>
    /* The page's opening sentence, larger than the text under it. */
    .lead {
        font-size: var(--size-lead);
        line-height: var(--leading-display);
    }

    /* The credit of the bus data sits close under the sentence it is for. */
    .buses {
        margin-bottom: 0;
    }

    section {
        --small-print-top: 0;
    }
</style>
