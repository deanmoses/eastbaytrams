<!--
@component
The page of one town: an opening paragraph on when trams ran there and how much rail it had, its lines lit up on the
map of the whole network, its photographs, its first and last tram, its story, the services and trains that ran there,
its streets that carried rails and its sources. Everything on it comes from data, and a section with no data is left
off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Dated from '#lib/blocks/Dated.svelte';
    import LineName from '#lib/blocks/LineName.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import SmallPrint from '#lib/blocks/SmallPrint.svelte';
    import StreetRow from '#lib/blocks/StreetRow.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import Story from '#lib/blocks/Story.svelte';
    import Works from '#lib/blocks/Works.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import type { TramHere } from '#lib/towns/types.ts';
    import { alongOf, descriptionOf, eraOf, scaleOf, trainsOf } from '#lib/towns/wording.ts';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { townTitle } from '#lib/head.ts';
    import { capital, counted, joiner, milesOf } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const town = $derived(data.page);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    const ran = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };
    /** The first and the last tram, where a source gives them. */
    const events = $derived([
        ...(town.first === undefined ? [] : [{ ...town.first, label: 'First tram' }]),
        ...(town.last === undefined ? [] : [{ ...town.last, label: 'Last tram' }]),
    ]);
    /** Whether the town had trams and trains both, so that each needs a table with a heading of its own. */
    const both = $derived(town.trams.length > 0 && town.trains.length > 0);
    /** Whether the town had a single tram line, which gets a plainer opening than a town with a network. */
    const single = $derived(town.trams.length === 1);
    /** The companies that ran the town's trams, and not only its trains. */
    const tramFirms = $derived(data.companies.filter((company) => company.trams));
    const along = $derived(alongOf(town));
</script>

<PageHead
    kind="article"
    title={townTitle(town.name)}
    description={descriptionOf(town)}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Tram towns', path: resolve('/towns') },
    ]}
    about={{ kind: 'town', name: town.name }}
    photo={data.photos[0]}
/>

{#snippet named(tram: TramHere)}
    <LineName
        route={tram.route}
        name={tram.line}
        href={tram.slug === undefined ? undefined : resolve('/services/[slug]', { slug: tram.slug })}
    />
{/snippet}

<main>
    <PageTitle
        title={town.heading}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/towns'), text: 'Tram towns' },
        ]}
    >
        <p>
            {eraOf(town)}
            {#snippet firms(these: typeof data.companies)}
                {#each these as company, at (company.slug)}
                    <a href={resolve('/companies/[slug]', { slug: company.slug })}>{company.name}</a>{joiner(
                        these.length,
                        at,
                    )}
                {/each}
            {/snippet}
            {#if single}
                {#if tramFirms.length > 0}
                    The tram ran{along}, run by the {@render firms(tramFirms)}
                    {tramFirms.length === 1 ? 'company' : 'companies'}.
                {:else if along !== ''}
                    The tram ran{along}.
                {/if}
                {#if town.neighbors.length > 0}
                    The same rails ran on to
                    {#each town.neighbors as other, at (other.slug)}
                        <a href={resolve('/towns/[slug]', { slug: other.slug })}>{other.name}</a>{joiner(
                            town.neighbors.length,
                            at,
                        )}
                    {/each}, part of <a href={resolve('/history')}>the East Bay’s tram network</a>.
                {:else}
                    It was part of <a href={resolve('/history')}>the East Bay’s tram network</a>.
                {/if}
                {trainsOf(town)}
            {:else}
                {scaleOf(town)}
                {#if data.companies.length > 0}
                    {capital(counted(data.companies.length, 'company', 'companies', true))}
                    ran this network: {@render firms(data.companies)}.
                {/if}
            {/if}
        </p>
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if events.length > 0}
        <section>
            <h2>First &amp; Last Trams</h2>
            <Dated {events} years />
        </section>
    {/if}

    <Story story={town.story} />

    {#if town.trams.length > 0 || town.trains.length > 0}
        <section>
            <!-- With one kind of line the section's heading names it, and the table needs none of its own. -->
            <h2>{both ? 'The lines' : `The ${town.trams.length > 0 ? 'tram' : 'train'} lines`}</h2>
            {#if town.trams.length > 0}
                {#if both}<h3>Trams</h3>{/if}
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {town.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each town.trams as tram (tram.heading)}
                            <tr>
                                <th scope="row">
                                    {@render named(tram)}
                                </th>
                                <td>{milesOf(tram.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
            {#if town.trains.length > 0}
                {#if both}<h3>Trains</h3>{/if}
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {town.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each town.trains as train (train.name)}
                            <tr>
                                <th scope="row">
                                    {#if train.slug === undefined}
                                        {train.name}
                                    {:else}
                                        <a href={resolve('/services/[slug]', { slug: train.slug })}>{train.name}</a>
                                    {/if}
                                </th>
                                <td>{milesOf(train.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
        </section>
    {/if}

    {#if town.streets.length > 0}
        <section>
            <h2>The streets that carried rails</h2>
            <table>
                <thead>
                    <tr><th scope="col">Street</th><th scope="col">Miles</th><th scope="col">Lines</th></tr>
                </thead>
                <tbody>
                    {#each town.streets as street (street.name)}
                        <StreetRow name={street.name} formerly={street.formerly} columns={3}>
                            <td>{milesOf(street.metres)}</td>
                            <td>
                                {#each street.lines as line, at (line.slug)}
                                    <a href={resolve('/services/[slug]', { slug: line.slug })}>
                                        {at === 0 ? line.name.charAt(0).toUpperCase() + line.name.slice(1) : line.name}
                                    </a>{joiner(street.lines.length, at)}
                                {:else}
                                    {list.format(street.kinds.map((kind) => ran[kind]))}
                                {/each}
                            </td>
                        </StreetRow>
                    {/each}
                </tbody>
            </table>
            <SmallPrint>
                {#if town.type === 'city'}
                    {town.name} is the ground inside its limits of today.
                {:else}
                    {town.name} belongs to no city, so no law fixes its limits. It is the ground the Census Bureau counts
                    as {town.name} today.
                {/if}
            </SmallPrint>
        </section>
    {/if}

    {#if town.notes.length > 0 || town.works.length > 0}
        <section>
            <h2>Sources</h2>
            {#if town.notes.length > 0}<Notes notes={town.notes} />{/if}
            <Works works={town.works} after={town.notes.length > 0} />
        </section>
    {/if}
</main>
