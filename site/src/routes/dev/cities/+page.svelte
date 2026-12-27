<!--
@component
The index of the city pages: the map of the whole old network, and a row for each city with a link to its page. A
development page for now: the build leaves it out. docs/history-pages.md plans it, under "City pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles } from '#lib/routes/routes.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    /** The years the trams ran, where a source gives them: "1892 to 1935". */
    const ran = (city: (typeof data.cities)[number]): string =>
        [city.first, city.last]
            .map((event) => event?.date.slice(0, 4) ?? '')
            .join(city.first && city.last ? ' to ' : '');
</script>

<svelte:head>
    <title>The tram towns · East Bay Trams</title>
    <meta
        name="description"
        content="Trams ran in {list.format(data.cities.map((city) => city.name))}. A page for each city, with its map."
    />
</svelte:head>

<main>
    <PageTitle title="The tram towns" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>
            Trams ran in {data.cities.length} cities of the East Bay, from {data.cities[0]?.name} to {data.cities.at(-1)
                ?.name}.
        </p>
    </PageTitle>

    <MapFigure>
        <PickMap
            network={data.network}
            water={data.water}
            frame={data.frame}
            base={data.base}
            cards={data.cards}
            labels={data.towns}
            alt="Map of the East Bay's old tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>

    <section>
        <h2>The cities</h2>
        <table>
            <thead>
                <tr>
                    <th scope="col">City</th><th scope="col">Tram lines</th><th scope="col">
                        Miles of tram streets
                    </th><th scope="col">Trams ran</th>
                </tr>
            </thead>
            <tbody>
                {#each data.cities as city (city.slug)}
                    <tr>
                        <th scope="row">
                            <a href={resolve('/dev/cities/[slug]', { slug: city.slug })}>{city.name}</a>
                        </th>
                        <td>{city.lines}</td>
                        <td>{inMiles(city.metres.tram)}</td>
                        <td>{ran(city)}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
        <p>
            <small>
                A city is the ground inside its limits of today. Lengths are of the lines as far as they are drawn.
            </small>
        </p>
    </section>
</main>
