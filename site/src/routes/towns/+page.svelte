<!--
@component
The index of the town pages: the map of the whole old network, and a row for each town with a link to its page. docs/history-pages.md plans it, under "Town pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    /** The years the trams ran, where a source gives them: "1892 to 1935". */
    const ran = (town: (typeof data.towns)[number]): string =>
        [town.first, town.last]
            .map((event) => event?.date.slice(0, 4) ?? '')
            .join(town.first && town.last ? ' to ' : '');
</script>

<PageHead
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    kind="collection"
    items={data.towns.map((town) => ({ name: town.name, path: resolve('/towns/[slug]', { slug: town.slug }) }))}
    title="The East Bay’s tram towns"
    description="Trams ran in {data.towns.length} towns of the East Bay, from {data.towns[0]?.name} to {data.towns.at(
        -1,
    )?.name}. Was yours one? A page for each town, with its map, its lines and its streets."
/>

<main>
    <PageTitle title="The tram towns" above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}>
        <p>
            Trams ran in {data.towns.length} towns of the East Bay, from {data.towns[0]?.name} to {data.towns.at(-1)
                ?.name}.
        </p>
    </PageTitle>

    <MapFigure>
        <PickMap
            map={data.map}
            alt="Map of the East Bay's historic tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>

    <section>
        <table>
            <thead>
                <tr>
                    <th scope="col">Town</th><th scope="col">Tram lines</th><th scope="col">
                        Miles of tram streets
                    </th><th scope="col">Trams ran</th>
                </tr>
            </thead>
            <tbody>
                {#each data.towns as town (town.slug)}
                    <tr>
                        <th scope="row">
                            <a href={resolve('/towns/[slug]', { slug: town.slug })}>{town.name}</a>
                        </th>
                        <td>{town.trams}</td>
                        <td>{inMiles(town.metres.tram)}</td>
                        <td>{ran(town)}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
        <p>
            <small>
                A town is the ground inside its limits of today. Lengths are of the lines as far as they are drawn.
            </small>
        </p>
    </section>
</main>
