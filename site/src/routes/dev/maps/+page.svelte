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
    const routeNames = $derived(
        [...new Set(lines.flatMap((line) => (line.properties.routes ?? []).map((use) => use.route)))].toSorted((a, b) =>
            a.localeCompare(b, 'en', { numeric: true }),
        ),
    );
    const dates = $derived(
        [...new Set(lines.flatMap((line) => line.properties.evidence.flatMap((claim) => claim.shows ?? [])))].toSorted(
            (a, b) => a.localeCompare(b),
        ),
    );

    // Shattuck Avenue from University Avenue to Adeline Street, which carried all three kinds of line.
    const shattuck: Frame = [-122.279, 37.856, -122.257, 37.876];
    // Yerba Buena Avenue in Emeryville, which carried a tram line and a Key Route train.
    const yerbaBuena: Frame = [-122.288, 37.824, -122.27, 37.836];
    const berkeley: Frame = [-122.31, 37.845, -122.235, 37.895];

    // The controls below work only in the browser.
    let kinds = $state([...KINDS]);
    let route = $state('');
    let date = $state('');
    let only1932 = $state(false);
    const show: Selection | undefined = $derived.by(() => {
        if (only1932) return { routes: 'all' };
        return date ? { date } : undefined;
    });
    const lit: Selection = $derived(route ? { routes: [route], kinds } : { kinds });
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
        line ({shared.map((line) => line.properties.street).join(', ')}).
    </p>

    <h2>The whole network</h2>
    <p>
        Nothing left out and nothing lit, in the frame and lettering of the Python build's 1916 picture. The file cannot
        yet say which lines are the track of 1916, so this is that track and the routes of 1932 together. A dot marks
        each end the file calls <code>last</code>.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.labels1916.frame}
        width={data.labels1916.width}
        alt="Map of every tram line, Key Route train and Southern Pacific train in the file, in Berkeley and Oakland."
        labels={data.labels1916.labels.filter((label) => label.under === true)}
    />

    <h2>The tram routes of 1932</h2>
    <p><code>show={`{{ routes: 'all' }}`}</code>, framed and lettered as the Python build's picture.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.labels1932.frame}
        width={data.labels1932.width}
        show={{ routes: 'all' }}
        alt={data.labels1932.alt}
        labels={data.labels1932.labels}
        plate={data.labels1932.plate}
        plateKey={data.labels1932.key}
    />

    <h2>A shared street: Shattuck Avenue</h2>
    <p>From University Avenue to Adeline Street it carried all three kinds, drawn side by side.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={shattuck}
        width={900}
        border={false}
        alt="Shattuck Avenue in Berkeley, with its tram line, Key Route train and Southern Pacific train side by side."
    />

    <h2>A shared street: Yerba Buena Avenue</h2>
    <p>A tram line and a Key Route train.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={yerbaBuena}
        width={900}
        border={false}
        alt="Yerba Buena Avenue in Emeryville, with its tram line and Key Route train side by side."
    />

    <h2>One route lit up within the network</h2>
    <p><code>lit={`{{ routes: ['6'] }}`}</code>, with the whole network drawn.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={[-122.33, 37.78, -122.19, 37.9]}
        width={900}
        lit={{ routes: ['6'] }}
        alt="Route 6 lit up within the whole network."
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
                <select bind:value={date} disabled={only1932}>
                    <option value="">everything</option>
                    {#each dates as option (option)}<option value={option}>
                            what the source of {option} shows
                        </option>{/each}
                </select>
            </label>
            <label><input type="checkbox" bind:checked={only1932} /> Only the routes of 1932</label>
            <label>
                Light up route
                <select bind:value={route}>
                    <option value="">every route</option>
                    {#each routeNames as name (name)}<option value={name}>{name}</option>{/each}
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
