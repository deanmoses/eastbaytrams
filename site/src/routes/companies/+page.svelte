<!--
@component
The index of the company pages: the map of the whole historic network, and a row for each company with a
link to its page.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { described } from '#lib/head.ts';
    import { yearsRan } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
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
                    <th scope="col">Company</th><th scope="col">Lines</th><th scope="col"> Ran </th>
                </tr>
            </thead>
            <tbody>
                {#each data.companies as company (company.slug)}
                    <tr>
                        <th scope="row">
                            <a href={resolve('/companies/[slug]', { slug: company.slug })}>{company.title}</a>
                        </th>
                        <td>{company.services}</td>
                        <td>{yearsRan({ opened: company.began, closed: company.ended })}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
    </section>

    <MapFigure>
        <StillPickMap map={data.map} />
    </MapFigure>
</main>
