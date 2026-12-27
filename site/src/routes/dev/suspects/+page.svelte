<!--
@component
Where the old network's data needs a second look: the places whose shape looks wrong, ringed and listed, and the
lines that rest on an inference or a guess. A development page: the build leaves it out.
-->
<script lang="ts">
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { KINDS, bestBasis, isLine, projection } from '#lib/map/drawing.ts';
    import type { Fault } from '#lib/map/suspects.ts';
    import type { Basis, Frame, Kind, Label } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const faults: Record<Fault, string> = {
        turn: 'Hook or spike',
        step: 'Step sideways',
        short: 'Stub',
        end: 'End with no end point',
    };
    const kindNames: Record<Kind, string> = { tram: 'Tram', key: 'Key Route', sp: 'Southern Pacific' };
    const bases: Basis[] = ['read', 'inferred', 'guessed'];

    // Berkeley and Oakland, the frame of the front page's candidate picture.
    const close: Frame = [-122.307, 37.793, -122.23, 37.898];
    const wide = 1200;
    const narrow = 800;

    // North to south, so the numbers run down the map.
    const listed = $derived(data.suspects.toSorted((a, b) => b.at[1] - a.at[1]));
    const marks = $derived(listed.map((suspect) => suspect.at));

    /** Each suspect's number, set beside its ring on a drawing of this frame and width. */
    function numbers(frame: Frame, width: number, size: number): Label[] {
        const view = projection(frame, width);
        return listed.map((suspect, index) => {
            const [x, y] = view.xy(suspect.at);
            return { text: String(index + 1), px: [x + 16, y + size / 3], size, anchor: 'start', halo: true };
        });
    }

    const lines = $derived(data.network.features.filter((feature) => isLine(feature)));
    /** How many stretches of street carry a kind of line whose best evidence has a basis. */
    const count = (kind: Kind, basis: Basis): number =>
        lines.filter((line) => line.properties.kinds.includes(kind) && bestBasis(line, kind) === basis).length;
</script>

<svelte:head>
    <title>Data suspects · Development</title>
</svelte:head>

<main class="dev">
    <h1>Data suspects</h1>
    <p>
        Where the old network's data needs a second look. The first part is shape: places a program finds where a line
        hooks, steps sideways, is a stub, or stops with no end point. The second is evidence: the lines that no source
        shows outright. Nothing here says whether track ran on a street. Only the sources can.
    </p>

    <h2>Shape: {listed.length} suspects</h2>
    <p>
        Each ring is numbered as in the list below. A suspect is not always a fault: a street in the hills winds, and a
        train's line may be meant to stop with no end point.
    </p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frame}
        width={wide}
        {marks}
        labels={numbers(data.frame, wide, 15)}
        alt="The whole old network, with a ring at each place where the shape of a line looks wrong."
    />

    <h3>Berkeley and Oakland</h3>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={close}
        width={narrow}
        {marks}
        labels={numbers(close, narrow, 17)}
        alt="Berkeley and Oakland, with a ring at each place where the shape of a line looks wrong."
    />

    <table>
        <thead>
            <tr>
                <th scope="col">No.</th><th scope="col">What</th><th scope="col">Street</th><th scope="col">
                    Lines
                </th><th scope="col">Measure</th><th scope="col">Where</th>
            </tr>
        </thead>
        <tbody>
            {#each listed as suspect, index (index)}
                <tr>
                    <td>{index + 1}</td>
                    <td>{faults[suspect.fault]}</td>
                    <td>{suspect.street}</td>
                    <td>{suspect.kinds.map((kind) => kindNames[kind]).join(', ')}</td>
                    <td>{suspect.measure}</td>
                    <td>{suspect.at[1].toFixed(5)}, {suspect.at[0].toFixed(5)}</td>
                </tr>
            {/each}
        </tbody>
    </table>

    <h2>Evidence</h2>
    <p>
        Every kind of line on every stretch of street says how it was come by: read off a source, inferred from what a
        source shows, or guessed. A stretch counts by the best of its evidence.
    </p>
    <table>
        <thead>
            <tr>
                <th scope="col">Stretches</th>{#each bases as basis (basis)}<th scope="col">{basis}</th>{/each}
            </tr>
        </thead>
        <tbody>
            {#each KINDS as kind (kind)}
                <tr>
                    <td>{kindNames[kind]}</td>
                    {#each bases as basis (basis)}<td>{count(kind, basis)}</td>{/each}
                </tr>
            {/each}
        </tbody>
    </table>

    <h3>Guessed</h3>
    <p>Lit: the lines no source shows or implies.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frame}
        width={wide}
        lit={{ basis: ['guessed'] }}
        alt="The whole old network, with the guessed lines at full strength and the rest faint."
    />

    <h3>Inferred</h3>
    <p>Lit: the lines worked out from what a source shows, and not drawn on it.</p>
    <NetworkMap
        network={data.network}
        water={data.water}
        frame={data.frame}
        width={wide}
        lit={{ basis: ['inferred'] }}
        alt="The whole old network, with the inferred lines at full strength and the rest faint."
    />
</main>

<style>
    /* Everything on this page runs wide, the text too. */
    .dev {
        --measure: 76rem;
    }

    .dev h2 {
        margin-top: var(--space-2xl);
    }

    table {
        margin-top: var(--space-l);
    }
</style>
