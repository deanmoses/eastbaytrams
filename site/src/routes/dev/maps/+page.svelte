<!--
@component
The network map component, drawing the historic network in several ways. A development page: the build leaves it out.
-->
<script lang="ts">
    import { browser } from '$app/env';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { KINDS, isStretch } from '#lib/map/drawing.ts';
    import type { Kind, Selection } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const kindNames: Record<Kind, string> = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };

    const stretches = $derived(data.network.features.filter((feature) => isStretch(feature)));
    const shared = $derived(stretches.filter((stretch) => stretch.properties.kinds.length > 1));
    // A reader sees a service's number and name. The ids are what the filters take.
    const serviceChoices = $derived(
        [...new Set(stretches.flatMap((stretch) => stretch.properties.services.map((service) => service.id)))]
            .map((id) => {
                const called = data.called[id];
                return {
                    id,
                    label: [called?.number, called?.name ?? id].filter((part) => part !== undefined).join(' '),
                };
            })
            .toSorted((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true })),
    );
    const dates = $derived(
        [
            ...new Set(
                stretches.flatMap((stretch) => stretch.properties.evidence.flatMap((claim) => claim.asOf ?? [])),
            ),
        ].toSorted((a, b) => a.localeCompare(b)),
    );

    // The controls below work only in the browser.
    let kinds = $state([...KINDS]);
    let service = $state('');
    let drawn = $state('');
    const show: Selection | undefined = $derived.by(() => {
        if (drawn === 'routed') return { routed: true };
        return drawn ? { date: drawn } : undefined;
    });
    const lit: Selection = $derived({ kinds, ...(service ? { ids: [service] } : {}) });
</script>

<svelte:head>
    <title>Network map component · development</title>
</svelte:head>

<main class="dev">
    <h1>Network map component</h1>
    <p>A development page. No map here is approved for the live site, and the build leaves this page out.</p>
    <p>
        Every map is drawn from maps/network/data/network.geojson: {stretches.length} stretches of street and
        {data.network.features.length - stretches.length} ends, {shared.length} of the stretches carrying more than one kind
        of line ({[...new Set(shared.map((stretch) => stretch.properties.street))].join(', ')}).
    </p>

    <h2>The whole network</h2>
    <p>
        With no <code>show</code>, framed and lettered by <code>labels-1916.json</code>. Where a street carried more
        than one kind of line, they run side by side.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.labels1916.frame}
        base={data.bases.whole}
        width={data.labels1916.width}
        alt={data.labels1916.alt}
        labels={data.labels1916.labels}
        plate={data.labels1916.plate}
        plateKey={data.labels1916.key}
    />

    <h2>The tram routes of 1932</h2>
    <p><code>show={`{{ routed: true }}`}</code>, framed and lettered by <code>labels.json</code>.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.labels1932.frame}
        base={data.bases.routes1932}
        width={data.labels1932.width}
        show={{ routed: true }}
        alt={data.labels1932.alt}
        labels={data.labels1932.labels}
        plate={data.labels1932.plate}
        plateKey={data.labels1932.key}
    />

    <h2>Shared streets: Shattuck Avenue and Adeline Street</h2>
    <p>
        The whole network. North of University Avenue a tram line and the Southern Pacific share Shattuck Avenue. From
        University Avenue the Key Route joins them, and the two trains go on down Adeline Street.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frames.shattuck}
        base={data.bases.shattuck}
        width={900}
        border={false}
        alt="Shattuck Avenue and Adeline Street in Berkeley, with tram, Key Route and Southern Pacific lines side by side."
    />

    <h2>Shared streets: Telegraph Avenue</h2>
    <p>The whole network near 55th Street: a tram line and a Key Route train.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frames.telegraph}
        base={data.bases.telegraph}
        width={900}
        border={false}
        alt="Telegraph Avenue near 55th Street in Oakland, with its tram line and a Key Route train side by side."
    />

    <h2>Shared streets: Yerba Buena Avenue</h2>
    <p>The whole network: a tram line and a Key Route train.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frames.yerbaBuena}
        base={data.bases.yerbaBuena}
        width={900}
        border={false}
        alt="Yerba Buena Avenue in Emeryville, with its tram line and Key Route train side by side."
    />

    <h2>One route lit up within the network</h2>
    <p><code>lit={`{{ ids: ['key-6'] }}`}</code>, with the whole network drawn.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frames.route6}
        base={data.bases.route6}
        width={900}
        lit={{ ids: ['key-6'] }}
        alt="Route 6 lit up within the whole network."
    />

    <h2>One train line lit up</h2>
    <p>
        <code>lit={`{{ ids: ['key-berkeley'] }}`}</code>, with the whole network drawn. On Shattuck Avenue the Key Route
        alone is lit.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frames.berkeley}
        base={data.bases.berkeley}
        width={900}
        lit={{ ids: ['key-berkeley'] }}
        alt="The Key Route's Berkeley line lit up within the whole network."
    />

    <h2>What one source shows</h2>
    <p><code>show={`{{ date: '1911' }}`}</code>: the lines the 1911 map is evidence for.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frames.berkeley}
        base={data.bases.berkeley}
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
                    <option value="routed">the lines with a known route</option>
                    {#each dates as option (option)}<option value={option}>
                            what the source of {option} shows
                        </option>{/each}
                </select>
            </label>
            <label>
                Light up service
                <select bind:value={service}>
                    <option value="">every service</option>
                    {#each serviceChoices as choice (choice.id)}<option value={choice.id}>{choice.label}</option>{/each}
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
            base={data.bases.whole}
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
