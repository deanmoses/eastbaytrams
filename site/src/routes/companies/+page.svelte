<!--
@component
The index of the company pages: the map of the whole old network, and a row for each company with a
link to its page. docs/history-pages.md plans it, under "Company
pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { described } from '#lib/head.ts';
    import { inMiles } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    /** A length for a table, and a dash where the company had none of the kind. */
    const miles = (metres: number): string => (metres === 0 ? '\u{2013}' : inMiles(metres));
</script>

<PageHead
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    kind="collection"
    items={data.companies.map((company) => ({
        name: company.name,
        path: resolve('/companies/[slug]', { slug: company.slug }),
    }))}
    title="Who ran the East Bay’s trams and trains?"
    description={described([
        `The companies that ran the East Bay\u{2019}s trams and trains: ${list.format(data.companies.map((company) => company.name))}.`,
        'A page for each.',
    ])}
/>

<main>
    <PageTitle title="The companies" above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}>
        <p>Several companies owned and operated trams and trains in the historic East Bay rail network.</p>
    </PageTitle>

    <section>
        <table>
            <thead>
                <tr>
                    <th scope="col">Company</th><th scope="col">Lines ran</th><th scope="col">Towns</th><th scope="col">
                        Miles of tram streets
                    </th><th scope="col">Miles of train streets</th>
                </tr>
            </thead>
            <tbody>
                {#each data.companies as company (company.slug)}
                    <tr>
                        <th scope="row">
                            <a href={resolve('/companies/[slug]', { slug: company.slug })}>{company.title}</a>
                        </th>
                        <td>
                            {[company.ran.opened, company.ran.closed].filter((year) => year !== undefined).join(' to ')}
                        </td>
                        <td>{company.towns}</td>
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

    <MapFigure>
        <PickMap
            map={data.map}
            alt="Map of the East Bay's historic tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>
</main>
