<!--
@component
The index of the services: the map of the historic network, and under each company every service it ran, trams and trains
together, with a link to the page of each that has one. 
docs/history-pages.md plans it, under "Service pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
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
    /** The years a service ran: "1909–1938", or "from 1909" or "until 1938" where one of them was not found. */
    function ran({ opened, closed }: Row): string {
        if (opened !== undefined && closed !== undefined) return `${opened}–${closed}`;
        if (opened !== undefined) return `from ${opened}`;
        return closed === undefined ? '' : `until ${closed}`;
    }
</script>

<PageHead
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    kind="collection"
    items={data.companies.flatMap((company) =>
        company.services.flatMap((service) =>
            service.slug === undefined
                ? []
                : [{ name: service.name, path: resolve('/services/[slug]', { slug: service.slug }) }],
        ),
    )}
    title="The East Bay’s tram and train lines"
    description="Every tram and train line of the East Bay’s historic network, {years[0]} to {years[1]}, on one map and listed by the company that ran it, with a page for each."
/>

<main>
    <PageTitle
        title="The tram and train lines"
        above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}
    >
        <p>
            Every tram and train line of the historic East Bay rail network. The oldest opened in {years[0]} and the last
            closed in
            {years[1]}.
        </p>
    </PageTitle>

    <MapFigure caption="A train line is drawn only as far as it ran along streets.">
        <StillPickMap map={data.map} />
    </MapFigure>

    {#each data.companies as company (company.slug)}
        <section>
            <h2><a href={resolve('/companies/[slug]', { slug: company.slug })}>{company.name}</a></h2>
            <table>
                <thead>
                    <tr>
                        <th scope="col">Line</th><th scope="col" class="wide">Kind</th><th scope="col">Through</th><th
                            scope="col"
                            class="wide"
                        >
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
                                    <a href={resolve('/services/[slug]', { slug: service.slug })}>{service.name}</a>
                                {/if}
                            </th>
                            <td class="wide">{service.type === 'tram' ? 'Tram' : 'Train'}</td>
                            <td>{through(service.towns)}</td>
                            <td class="wide">{miles(service)}</td>
                            <td class="ran">{ran(service)}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/each}
    <p>
        <small>
            <span class="wide">A length marked &ldquo;or more&rdquo; is of a line not drawn to its end.</span> A line with
            no link is known only from its rails, and has no page yet.
        </small>
    </p>
</main>

<style>
    /* The tables ask the page's own width, not the window's. */
    main {
        container-type: inline-size;
    }

    .ran {
        white-space: nowrap;
    }

    /* On a phone five columns leave each a word wide, so the kind and the length go, with the note on lengths. */
    @container (width < 34rem) {
        .wide {
            display: none;
        }
    }
</style>
