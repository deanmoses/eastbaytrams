<!--
@component
The index of the company pages: the map of the whole old network, and a row for each company with a
link to its page. A development page for now: the build leaves it out. docs/history-pages.md plans it, under "Company
pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    /** A length for a table, and a dash where the company had none of the kind. */
    const miles = (metres: number): string => (metres === 0 ? '\u{2013}' : inMiles(metres));
</script>

<svelte:head>
    <title>The companies · East Bay Trams</title>
    <meta
        name="description"
        content="The companies that ran the East Bay's trams and trains: {list.format(
            data.companies.map((company) => company.name),
        )}. A page for each, with its map."
    />
</svelte:head>

<main>
    <PageTitle title="The companies" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>
            The East Bay&rsquo;s trams and trains were the work of several companies. Together their lines made one
            network.
        </p>
    </PageTitle>

    <MapFigure>
        <PickMap
            map={data.map}
            alt="Map of the East Bay's old tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>

    <section>
        <h2>The companies</h2>
        <table>
            <thead>
                <tr>
                    <th scope="col">Company</th><th scope="col">Lines ran</th><th scope="col">Cities</th><th
                        scope="col"
                    >
                        Miles of tram streets
                    </th><th scope="col">Miles of train streets</th>
                </tr>
            </thead>
            <tbody>
                {#each data.companies as company (company.slug)}
                    <tr>
                        <th scope="row">
                            <a href={resolve('/dev/companies/[slug]', { slug: company.slug })}>{company.title}</a>
                        </th>
                        <td>
                            {[company.ran.opened, company.ran.closed].filter((year) => year !== undefined).join(' to ')}
                        </td>
                        <td>{company.cities}</td>
                        <td>{miles(company.metres.tram)}</td>
                        <td>{miles(company.metres.train)}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
        <p>
            <small>
                The years are of the first opening and the last closing of any of a company&rsquo;s lines, horse cars
                and steam trains among them. Lengths are of the lines as far as they are drawn. A street that two
                companies used is counted for each.
            </small>
        </p>
    </section>
</main>
