<!--
@component
The page of one historic company: a paragraph on what it was, its services lit up on the map of the whole network,
its photographs, its dates and story, the services themselves, the towns it ran in, what is not certain and its
sources. Everything on it comes from data, and a section with no data is left off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import Dated from '#lib/blocks/Dated.svelte';
    import LineName from '#lib/blocks/LineName.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import SmallPrint from '#lib/blocks/SmallPrint.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import Passages from '#lib/blocks/Passages.svelte';
    import Works from '#lib/blocks/Works.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { described } from '#lib/head.ts';
    import { capital, counted, joiner, milesOf, yearsRan } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const company = $derived(data.page);

    const trams = $derived(company.services.filter((service) => service.group !== 'train'));
    const trains = $derived(company.services.filter((service) => service.group === 'train'));
    // The services in the tables the page lists them in: its trams, then its trains. One with none is left off.
    const groups = $derived(
        [
            { title: 'Trams', services: trams },
            { title: 'Trains', services: trains },
        ].filter((each) => each.services.length > 0),
    );
    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    /** How many lines it ran, in words: "38 tram lines", "ten tram lines and nine train lines". */
    const lines = $derived(
        list.format(
            [[trams.length, 'tram line'] as const, [trains.length, 'train line'] as const].flatMap(([count, noun]) =>
                count > 0 ? [counted(count, noun)] : [],
            ),
        ),
    );
    /** The network's life in whole decades, for "more than 90 years": nothing where the records give no years. */
    const decades = $derived(
        data.network.opened === undefined || data.network.closed === undefined
            ? undefined
            : Math.floor((Number(data.network.closed) - Number(data.network.opened)) / 10) * 10,
    );
    /** When it took other companies in, to begin a sentence: one year where they merged together. */
    const tookOver = $derived.by(() => {
        const [year, ...more] = data.tookInYears;
        return year === undefined || more.length > 0 ? 'Over the years it' : `In ${year} it`;
    });
</script>

<PageHead
    kind="article"
    title={company.title}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Tram companies', path: resolve('/companies') },
    ]}
    about={{ kind: 'company', name: company.name }}
    photo={data.photos[0]}
    description={described([...company.summary.split(/(?<=\.) /v), 'The map, the lines, the towns and the dates.'])}
/>

<main>
    <PageTitle
        title={company.title}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/companies'), text: 'Tram companies' },
        ]}
    >
        <p>
            {#if decades !== undefined}For more than {decades} years, the East Bay had a thriving rail network.{/if}
            {capital(company.inWords)} was one of the <a href={resolve('/companies')}>companies</a> that ran this
            network.
            {#if company.began !== undefined}
                {#if company.beganWith === undefined}
                    The company began running in {company.began}, and came to run {lines}.
                {:else}
                    The company began running in {company.began}, {company.beganWith}, and came to run {lines}.
                {/if}
            {:else if company.ran.opened === undefined}
                It ran {lines}.
            {:else}
                Its first line opened in {company.ran.opened}, and it came to run {lines}.
            {/if}
            {#if company.into !== undefined}
                {company.ended === undefined ? 'The' : `In ${company.ended} the`} company was merged into
                <a href={resolve('/companies/[slug]', { slug: company.into.slug })}>{company.into.inWords}</a>.
            {:else if company.tookIn.length > 0}
                {tookOver} took over the lines of
                {#each company.tookIn as other, at (other.slug)}
                    <a href={resolve('/companies/[slug]', { slug: other.slug })}>{other.inWords}</a>{joiner(
                        company.tookIn.length,
                        at,
                    )}
                {/each}.
                {#if company.ran.closed !== undefined}Its last line closed in {company.ran.closed}.{/if}
            {:else if company.ran.closed !== undefined}
                Its last line closed in {company.ran.closed}.
            {/if}
        </p>
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if company.events.length > 0}
        <section>
            <h2>Key dates</h2>
            <Dated events={company.events} />
        </section>
    {/if}

    {#if company.history.length > 0}
        <section>
            <h2>The story</h2>
            {#each company.history as paragraph, at (at)}<p><Passages passages={paragraph} /></p>{/each}
        </section>
    {/if}

    {#if company.services.length > 0}
        <section>
            <!-- With one kind of line the section's heading names it, and the table needs none of its own. -->
            <h2>
                {groups.length === 1 ? `The ${groups[0]?.title === 'Trains' ? 'train' : 'tram'} lines` : 'The lines'}
            </h2>
            {#each groups as each (each.title)}
                {#if groups.length > 1}<h3>{each.title}</h3>{/if}
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles</th><th scope="col">Ran</th></tr>
                    </thead>
                    <tbody>
                        {#each each.services as service (service.id)}
                            <tr>
                                <th scope="row">
                                    <LineName
                                        route={service.route}
                                        name={service.line}
                                        href={service.slug === undefined
                                            ? undefined
                                            : resolve('/services/[slug]', { slug: service.slug })}
                                    />
                                </th>
                                <td>{milesOf(service.metres)}</td>
                                <td>
                                    {yearsRan(service)}
                                    {#if service.later !== undefined}
                                        <CellNote>
                                            Later run by
                                            <a href={resolve('/companies/[slug]', { slug: service.later.slug })}>
                                                {service.later.title.replace(/^The /v, 'the ')}
                                            </a>.
                                        </CellNote>
                                    {/if}
                                    {#if service.told.length > 0}
                                        <CellNote>
                                            Its rails later carried
                                            {#each service.told as other, index (other.slug)}
                                                {#if index > 0}{index === service.told.length - 1 ? ' and ' : ', '}{/if}
                                                <a href={resolve('/services/[slug]', { slug: other.slug })}>
                                                    {other.heading}
                                                </a>{/each}.
                                        </CellNote>
                                    {/if}
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/each}
            <SmallPrint>
                The years are from a line&rsquo;s first opening to its last closing, whoever ran it then. A blank is a
                date not found.
            </SmallPrint>
        </section>
    {/if}

    {#if company.towns.length > 0}
        <section>
            <h2>The towns</h2>
            <table>
                <thead>
                    <tr><th scope="col">Town</th><th scope="col">Lines</th><th scope="col">Miles</th></tr>
                </thead>
                <tbody>
                    <!-- By length, the longest first: the table shows where the company mattered most. -->
                    {#each company.towns.toSorted((a, b) => b.metres - a.metres) as town (town.slug)}
                        <tr>
                            <th scope="row">
                                <a href={resolve('/towns/[slug]', { slug: town.slug })}>{town.name}</a>
                            </th>
                            <td>{town.lines}</td>
                            <td>{milesOf(town.metres)}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if company.uncertain.length > 0}
        <section>
            <h2>What is not certain</h2>
            <ul>
                {#each company.uncertain as doubt, at (at)}<li><Passages passages={doubt} /></li>{/each}
            </ul>
        </section>
    {/if}

    {#if company.notes.length > 0 || company.works.length > 0}
        <section>
            <h2>Sources</h2>
            {#if company.notes.length > 0}<Notes notes={company.notes} />{/if}
            <Works works={company.works} after={company.notes.length > 0} />
        </section>
    {/if}
</main>
