<!--
@component
The index of the services: the map of the old network, and under each company every service it ran, trams and trains
together, with a link to the page of each that has one. A development page for now: the build leaves it out.
docs/history-pages.md plans it, under "Service pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    type Row = (typeof data.companies)[number]['services'][number];
    const all = $derived(data.companies.flatMap((company) => company.services));
    /** The year the first of the services opened and the year the last of them closed. */
    const years = $derived([
        all.flatMap((service) => service.opened ?? []).toSorted()[0] ?? '',
        all
            .flatMap((service) => service.closed ?? [])
            .toSorted()
            .at(-1) ?? '',
    ]);
    /** "Richmond to Hayward" for a service through many towns, and the towns themselves for one through a few. */
    const through = (towns: string[]): string =>
        towns.length > 3 ? `${towns[0] ?? ''} to ${towns.at(-1) ?? ''}` : towns.join(', ');
    /** What a row's miles say: a service not drawn to its end, and every train, has more than is drawn. */
    const miles = (service: Row): string =>
        `${inMiles(service.metres)}${service.drawn === 'part' || service.type === 'train' ? ' or more' : ''}`;
    /** The years a service ran: "1909 to 1938", or "from 1909" or "until 1938" where one of them was not found. */
    function ran({ opened, closed }: Row): string {
        if (opened !== undefined && closed !== undefined) return `${opened} to ${closed}`;
        if (opened !== undefined) return `from ${opened}`;
        return closed === undefined ? '' : `until ${closed}`;
    }
</script>

<svelte:head>
    <title>The tram and train lines · East Bay Trams</title>
    <meta
        name="description"
        content="Every tram and train line of the historic East Bay rail network, listed by the company that ran it, on a map and with a page for each. The oldest opened in {years[0]} and the last closed in {years[1]}."
    />
</svelte:head>

<main>
    <PageTitle title="The tram and train lines" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>
            Every tram and train line of the historic East Bay rail network. The oldest opened in {years[0]} and the last
            closed in
            {years[1]}.
        </p>
    </PageTitle>

    <MapFigure caption="A train line is drawn only as far as it ran along streets.">
        <PickMap
            map={data.map}
            alt="Map of the East Bay's tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>

    {#each data.companies as company (company.slug)}
        <section>
            <h2><a href={resolve('/dev/companies/[slug]', { slug: company.slug })}>{company.name}</a></h2>
            <table>
                <thead>
                    <tr>
                        <th scope="col">Line</th><th scope="col">Kind</th><th scope="col">Through</th><th scope="col">
                            Miles
                        </th><th scope="col">Ran</th>
                    </tr>
                </thead>
                <tbody>
                    {#each company.services as service (service.id)}
                        <tr>
                            <th scope="row">
                                {#if service.slug === undefined}
                                    {service.name}
                                {:else}
                                    <a href={resolve('/dev/services/[slug]', { slug: service.slug })}>{service.name}</a>
                                {/if}
                            </th>
                            <td>{service.type === 'tram' ? 'Tram' : 'Train'}</td>
                            <td>{through(service.towns)}</td>
                            <td>{miles(service)}</td>
                            <td>{ran(service)}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/each}
    <p>
        <small>
            A length marked &ldquo;or more&rdquo; is of a line not drawn to its end. A line with no link is known only
            from its rails, and has no page yet.
        </small>
    </p>
</main>
