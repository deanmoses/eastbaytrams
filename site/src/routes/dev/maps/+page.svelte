<!--
@component
The network map component, drawing the combined geometry file in several ways. A development page: the build leaves it out.
-->
<script lang="ts">
    import { browser } from '$app/env';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { KINDS, isLine } from '#lib/map/drawing.ts';
    import type { Frame, Kind, Selection } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const kindNames: Record<Kind, string> = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };

    const lines = $derived(data.network.features.filter((feature) => isLine(feature)));
    const shared = $derived(lines.filter((line) => line.properties.kinds.length > 1));
    // A reader sees a route's number and a track line's name. The ids are what the filters take.
    const routeChoices = $derived(
        [
            ...new Map(
                lines.flatMap((line) => (line.properties.routes ?? []).map((use) => [use.id, use] as const)),
            ).values(),
        ].toSorted((a, b) => a.route.localeCompare(b.route, 'en', { numeric: true })),
    );
    const dates = $derived(
        [...new Set(lines.flatMap((line) => line.properties.evidence.flatMap((claim) => claim.shows ?? [])))].toSorted(
            (a, b) => a.localeCompare(b),
        ),
    );

    const trackChoices = $derived(
        [
            ...new Map(
                lines.flatMap((line) =>
                    (line.properties.track_lines ?? []).map((trackLine) => [trackLine.id, trackLine] as const),
                ),
            ).values(),
        ].toSorted((a, b) => a.name.localeCompare(b.name)),
    );

    // Shattuck Avenue from Rose Street down to where Adeline Street leaves it, and Adeline Street beyond: trams,
    // Key Route trains and Southern Pacific trains in turn share the street.
    const shattuck: Frame = [-122.283, 37.846, -122.255, 37.884];
    // Telegraph Avenue near 55th Street, where a Key Route train ran a short way along the tram line.
    const telegraph: Frame = [-122.272, 37.832, -122.254, 37.846];
    // Yerba Buena Avenue in Emeryville, which carried a tram line and a Key Route train.
    const yerbaBuena: Frame = [-122.288, 37.824, -122.27, 37.836];
    const berkeley: Frame = [-122.31, 37.845, -122.235, 37.895];

    // The controls below work only in the browser.
    let kinds = $state([...KINDS]);
    let route = $state('');
    let trackLine = $state('');
    let drawn = $state('');
    const show: Selection | undefined = $derived.by(() => {
        if (drawn === 'track') return { layers: ['track'] };
        if (drawn === 'routes') return { layers: ['routes'] };
        return drawn ? { date: drawn } : undefined;
    });
    const lit: Selection = $derived({
        kinds,
        ...(route ? { routes: [route] } : {}),
        ...(trackLine ? { track: [trackLine] } : {}),
    });
</script>

<svelte:head>
    <title>Network map component · development</title>
</svelte:head>

<main class="dev">
    <h1>Network map component</h1>
    <p>A development page. No map here is approved for the live site, and the build leaves this page out.</p>
    <p>
        Every map is drawn from maps/network/data/network.geojson: {lines.length} stretches of street and
        {data.network.features.length - lines.length} ends, {shared.length} of the stretches carrying more than one kind of
        line ({[...new Set(shared.map((line) => line.properties.street))].join(', ')}).
    </p>

    <h2>The track of about 1916</h2>
    <p>
        <code>show={`{{ layers: ['track'] }}`}</code>, framed and lettered as the Python build's picture. Where a street
        carried more than one kind of line, they run side by side.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.labels1916.frame}
        width={data.labels1916.width}
        show={{ layers: ['track'] }}
        alt={data.labels1916.alt}
        labels={data.labels1916.labels}
        plate={data.labels1916.plate}
        plateKey={data.labels1916.key}
    />

    <h2>The tram routes of 1932</h2>
    <p><code>show={`{{ layers: ['routes'] }}`}</code>, framed and lettered as the Python build's picture.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.labels1932.frame}
        width={data.labels1932.width}
        show={{ layers: ['routes'] }}
        alt={data.labels1932.alt}
        labels={data.labels1932.labels}
        plate={data.labels1932.plate}
        plateKey={data.labels1932.key}
    />

    <h2>Shared streets: Shattuck Avenue and Adeline Street</h2>
    <p>
        The track of about 1916. North of University Avenue a tram line and the Southern Pacific share Shattuck Avenue.
        From University Avenue the Key Route joins them, and the two trains go on down Adeline Street.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={shattuck}
        width={900}
        show={{ layers: ['track'] }}
        border={false}
        alt="Shattuck Avenue and Adeline Street in Berkeley, with tram, Key Route and Southern Pacific lines side by side."
    />

    <h2>Shared streets: Telegraph Avenue</h2>
    <p>The track of about 1916 near 55th Street: a tram line and a Key Route train.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={telegraph}
        width={900}
        show={{ layers: ['track'] }}
        border={false}
        alt="Telegraph Avenue near 55th Street in Oakland, with its tram line and a Key Route train side by side."
    />

    <h2>Shared streets: Yerba Buena Avenue</h2>
    <p>The whole network: a tram line and a Key Route train.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={yerbaBuena}
        width={900}
        border={false}
        alt="Yerba Buena Avenue in Emeryville, with its tram line and Key Route train side by side."
    />

    <h2>One route lit up within the network</h2>
    <p><code>lit={`{{ routes: ['key-6'] }}`}</code>, with the whole network drawn.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={[-122.33, 37.78, -122.19, 37.9]}
        width={900}
        lit={{ routes: ['key-6'] }}
        alt="Route 6 lit up within the whole network."
    />

    <h2>One track line lit up</h2>
    <p>
        <code>lit={`{{ track: ['key-berkeley'] }}`}</code>, with the track of about 1916 drawn. On Shattuck Avenue the
        Key Route alone is lit.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={berkeley}
        width={900}
        show={{ layers: ['track'] }}
        lit={{ track: ['key-berkeley'] }}
        alt="The Key Route's Berkeley line lit up within the track of about 1916."
    />

    <h2>What one source shows</h2>
    <p><code>show={`{{ date: '1911' }}`}</code>: the lines the 1911 map is evidence for.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={berkeley}
        width={900}
        show={{ date: '1911' }}
        alt="The lines in Berkeley that the 1911 map shows."
    />

    <h2>Drawn in the browser</h2>
    {#if browser}
        <form>
            <label>
                Draw
                <select bind:value={drawn}>
                    <option value="">everything</option>
                    <option value="track">the track of about 1916</option>
                    <option value="routes">the routes of 1932</option>
                    {#each dates as option (option)}<option value={option}>
                            what the source of {option} shows
                        </option>{/each}
                </select>
            </label>
            <label>
                Light up route
                <select bind:value={route}>
                    <option value="">every route</option>
                    {#each routeChoices as choice (choice.id)}<option value={choice.id}>
                            {choice.route}
                            {choice.name}
                        </option>{/each}
                </select>
            </label>
            <label>
                Light up track line
                <select bind:value={trackLine}>
                    <option value="">every line</option>
                    {#each trackChoices as choice (choice.id)}<option value={choice.id}>{choice.name}</option>{/each}
                </select>
            </label>
            {#each KINDS as kind (kind)}
                <label><input type="checkbox" bind:group={kinds} value={kind} /> {kindNames[kind]}</label>
            {/each}
        </form>
        <NetworkMap
            network={data.network}
            water={data.water}
            frame={data.labels1916.frame}
            width={data.labels1916.width}
            {show}
            {lit}
            alt="The network, drawn as the controls above say."
        />
    {:else}
        <p>
            This part needs JavaScript, which only the dev server gives this page: run <code>npm run dev</code> in
            <code>site/</code>.
        </p>
    {/if}
</main>

<style>
    /* Everything on this page runs wide, the text too. */
    .dev {
        --measure: 76rem;
    }

    .dev h2 {
        margin-top: var(--space-2xl);
    }

    form {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-xs) var(--space-l);
        margin-bottom: var(--space-m);
    }
</style>
