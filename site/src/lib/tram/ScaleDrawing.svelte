<!--
@component
The tram drawn to one scale with a bus of today and a streetcar of the historic network, each beside the same person. A
drawing's units are the tram drawings' own: 30 to a foot, with the ground at y=600.

The lengths are published ones: the tram's in docs/research/comparables.md; the bus's 40 feet by AC Transit
(https://www.actransit.org/gillig-40-footer); the streetcar's 49 feet 2 inches, over its buffers, and its trucks 25
feet apart, by the Western Railway Museum
(https://www.wrm.org/visit/car-roster/passenger-cars/streetcars/item/58-east-bay-street-railways-352). The museum
gives no height, so the streetcar's is estimated.
-->
<script lang="ts">
    import tram from '../../../../models/tram_car/drawings/tram-bowtie.svg';

    /** Where the front of each vehicle stands, past the person. */
    const FRONT = 110;
    /** The left edges of a row of windows. */
    const row = (from: number, step: number, count: number): number[] =>
        Array.from({ length: count }, (_, index) => from + index * step);
</script>

{#snippet person()}
    <g class="person">
        <circle cx="50" cy="446" r="13" />
        <path d="M50 462c-15 0-21 9-21 22v47c0 9 10 9 10 0v69h10v-60h2v60h10v-69c0 9 10 9 10 0v-47c0-13-6-22-21-22Z" />
    </g>
{/snippet}

<figure>
    <ol role="list">
        <li>
            <h3>The small tram we want <span>36 feet</span></h3>
            <svg
                viewBox="0 240 1620 365"
                role="img"
                aria-label="The small tram we want, from the side, beside a person."
            >
                {@render person()}
                <!-- The side view alone, cut out of the drawing that holds the front view too. -->
                <svg aria-hidden="true" x={FRONT} y="280" width="1080" height="325" viewBox="440 280 1080 325">
                    <image href={tram} x="60" y="270" width="1500" height="350" />
                </svg>
                <path class="ground" d="M0 602.5H1620" />
            </svg>
        </li>
        <li>
            <h3>An AC Transit bus <span>40 feet</span></h3>
            <svg viewBox="0 240 1620 365" role="img" aria-label="A city bus from the side, a little longer.">
                {@render person()}
                <g transform="translate({FRONT} 0)">
                    <rect class="bus" y="310" width="1200" height="262" rx="20" />
                    <rect class="skirt" y="540" width="1200" height="32" rx="8" />
                    <path class="glass" d="M8 350h52v125H8Z" />
                    <rect class="glass" x="78" y="350" width="104" height="205" rx="6" />
                    <path class="bus-line" d="M130 350v205" />
                    {#each row(300, 122, 3) as x (x)}
                        <rect class="glass" {x} y="350" width="112" height="105" rx="6" />
                    {/each}
                    <rect class="glass" x="672" y="350" width="120" height="205" rx="6" />
                    <path class="bus-line" d="M732 350v205" />
                    {#each row(808, 122, 3) as x (x)}
                        <rect class="glass" {x} y="350" width="112" height="105" rx="6" />
                    {/each}
                    {#each [238, 948] as x (x)}
                        <circle class="tire" cx={x} cy="552" r="48" />
                        <circle class="hub" cx={x} cy="552" r="24" />
                    {/each}
                </g>
                <path class="ground" d="M0 602.5H1620" />
            </svg>
        </li>
        <li>
            <h3>A historic East Bay streetcar <span>49 feet</span></h3>
            <svg viewBox="0 240 1620 365" role="img" aria-label="A streetcar of 1911 from the side, longer than both.">
                {@render person()}
                <g transform="translate({FRONT} 0)">
                    <path class="roof" d="M20 312C40 268 90 258 160 258H1315c70 0 120 10 140 54Z" />
                    <rect class="cream" x="20" y="310" width="1435" height="130" />
                    <rect class="teal" x="20" y="436" width="1435" height="100" rx="4" />
                    <rect class="ochre" x="20" y="432" width="1435" height="7" />
                    <rect class="glass" x="34" y="326" width="60" height="98" />
                    <rect class="glass" x="1381" y="326" width="60" height="98" />
                    {#each [108, 1267] as x (x)}
                        <rect class="door" {x} y="318" width="100" height="218" />
                        <rect class="glass" x={x + 8} y="328" width="38" height="165" />
                        <rect class="glass" x={x + 54} y="328" width="38" height="165" />
                    {/each}
                    {#each row(226, 86, 12) as x (x)}
                        <rect class="glass" {x} y="326" width="76" height="98" />
                    {/each}
                    <rect class="skirt" y="524" width="1475" height="14" rx="4" />
                    {#each [362.5, 1112.5] as x (x)}
                        <rect class="skirt" x={x - 120} y="556" width="240" height="16" />
                        <circle class="tire" cx={x - 80} cy="567" r="32.5" />
                        <circle class="tire" cx={x + 80} cy="567" r="32.5" />
                    {/each}
                </g>
                <path class="ground" d="M0 602.5H1620" />
            </svg>
        </li>
    </ol>
</figure>

<style>
    figure {
        max-width: 56rem;
    }

    ol {
        display: grid;
        gap: var(--space-l);
        margin: 0;
        padding: 0;
        list-style: none;
    }

    h3 {
        margin: 0 0 var(--space-2xs);
    }

    h3 span {
        margin-inline-start: 0.35em;
        color: var(--brick);
    }

    svg {
        width: 100%;
        height: auto;
    }

    .person,
    .tire {
        fill: var(--ink);
    }

    .ground {
        stroke: var(--ink);
        stroke-width: 5;
    }

    .glass {
        fill: var(--color-tram-window-glass);
    }

    .bus,
    .hub {
        fill: var(--color-tram-contact-grey);
    }

    .bus-line {
        stroke: var(--color-tram-contact-grey);
        stroke-width: 6;
    }

    .skirt {
        fill: var(--color-tram-skirt-charcoal);
    }

    .roof {
        fill: var(--color-livery-roof-charcoal);
    }

    .cream {
        fill: var(--cream);
    }

    .teal {
        fill: var(--teal);
    }

    .door {
        fill: var(--color-tram-bay-teal-deep);
    }

    .ochre {
        fill: var(--color-landscape-poppy-ochre);
    }
</style>
