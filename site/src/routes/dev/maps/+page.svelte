<!--
@component
The network map component, drawing both geometry files. A development page: the build leaves it out.
-->
<script lang="ts">
    import { browser } from '$app/env';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { KINDS, isLine } from '#lib/map/drawing.ts';
    import type { Frame, Geometry, Kind } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const kindNames: Record<Kind, string> = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };

    const lineCount = (geometry: Geometry): number => geometry.features.filter((feature) => isLine(feature)).length;

    // A closer frame than either picture, to show the component framing an area of a page's choosing.
    const berkeley: Frame = [-122.31, 37.845, -122.235, 37.895];

    const pictures = $derived([data.track, data.routes]);

    // The controls below work only in the browser.
    let chosenIndex = $state(0);
    let kinds = $state([...KINDS]);
    let route = $state('');
    const chosen = $derived(pictures[chosenIndex] ?? data.track);
    const routeNames = $derived([...new Set(chosen.geometry.features.map((feature) => feature.properties.route))]);
    const lit = $derived(route ? { routes: [route], kinds } : { kinds });
</script>

<svelte:head>
    <title>Network map component · development</title>
</svelte:head>

<main class="dev">
    <h1>Network map component</h1>
    <p>A development page. No map here is approved for the live site, and the build leaves this page out.</p>

    {#each pictures as picture (picture.file)}
        <h2>{picture.file}</h2>
        <p>
            {lineCount(picture.geometry)} lines and {picture.geometry.features.length - lineCount(picture.geometry)} ends
            in the file, of {picture.geometry.date}. Framed and lettered as the Python build's picture.
        </p>
        <NetworkMap
            geometry={picture.geometry}
            water={data.water}
            frame={picture.labels.frame}
            width={picture.labels.width}
            alt={picture.labels.alt}
            labels={picture.labels.labels}
            plate={picture.labels.plate}
            plateKey={picture.labels.key}
        />
    {/each}

    <h2>A closer frame, with the trams lit up</h2>
    <p>Berkeley from track-1916.geojson, with <code>lit={`{{ kinds: ['tram'] }}`}</code>, no lettering and no plate.</p>
    <NetworkMap
        geometry={data.track.geometry}
        water={data.water}
        frame={berkeley}
        width={900}
        lit={{ kinds: ['tram'] }}
        alt="The tram lines of Berkeley about 1916, with the train lines drawn faint."
    />

    <h2>One route lit up within the network</h2>
    <p>routes.geojson with <code>lit={`{{ routes: ['6'] }}`}</code>.</p>
    <NetworkMap
        geometry={data.routes.geometry}
        water={data.water}
        frame={[-122.33, 37.78, -122.19, 37.9]}
        width={900}
        lit={{ routes: ['6'] }}
        alt="Route 6 lit up within the Key System's tram lines of 1932."
    />

    <h2>Drawn in the browser</h2>
    {#if browser}
        <form>
            <label>
                Geometry
                <select bind:value={chosenIndex} onchange={() => (route = '')}>
                    {#each pictures as option, index (option.file)}<option value={index}>{option.file}</option>{/each}
                </select>
            </label>
            <label>
                Route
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
            geometry={chosen.geometry}
            water={data.water}
            frame={chosen.labels.frame}
            width={chosen.labels.width}
            {lit}
            alt={chosen.labels.alt}
        />
    {:else}
        <p>
            This part needs JavaScript, which only the dev server gives this page: run <code>npm run dev</code> in
            <code>site/</code>.
        </p>
    {/if}
</main>

<style>
    .dev {
        max-width: 76rem;
    }

    .dev h1 {
        font: 700 3rem/1 var(--display);
        color: var(--green);
        margin: 1rem 0;
    }

    .dev h2 {
        margin-top: 3rem;
    }

    form {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1.5rem;
        margin-bottom: 1rem;
    }
</style>
