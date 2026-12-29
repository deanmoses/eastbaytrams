<!--
@component
How deep a street is dug for Coventry's track and for a conventional tram's, over the pipes and cables below. One unit
is one inch, down and across, with the street's surface at y=0. The depths are in docs/research/comparables.md, under
"The track": those of the pipes and cables are Britain's usual minimums, not measured in the East Bay.
-->
<script lang="ts">
    interface Dig {
        name: string;
        depth: string;
        /** The least that is dug, in inches, and the most. */
        least: number;
        most: number;
        label: string;
    }

    const DIGS: Dig[] = [
        {
            name: 'A light tram track',
            depth: 'about 1 foot',
            least: 12,
            most: 12,
            label: 'A street cut through. The track is 12 inches deep, and every pipe and cable lies below it.',
        },
        {
            name: 'Conventional tram track',
            depth: '2 to 3 feet',
            least: 24,
            most: 35,
            label: 'A street cut through. The track is 24 to 35 inches deep, down among the pipes and cables.',
        },
    ];

    /** Each with the depth its top lies at, in inches. */
    const BURIED = [
        { name: 'Phone', x: 31, top: 18, size: 5 },
        { name: 'Power', x: 57, top: 24, size: 5 },
        { name: 'Gas', x: 83, top: 30, size: 7 },
        { name: 'Water', x: 109, top: 30, size: 9 },
    ];
</script>

<figure>
    <div class="pair">
        {#each DIGS as dig (dig.name)}
            <div>
                <h3>{dig.name} <span>{dig.depth}</span></h3>
                <svg viewBox="0 -4 140 60" role="img" aria-label={dig.label}>
                    <rect class="earth" width="140" height="56" />
                    <rect class="road" width="140" height="6" />
                    {#if dig.most > dig.least}
                        <rect class="more" x="18" width="104" height={dig.most} />
                    {/if}
                    <rect class="dig" x="18" width="104" height={dig.least} />
                    <!-- The rails are 4 feet 8 1/2 inches apart. -->
                    <path class="rail" d="M40.25 0h3v6h-3ZM96.75 0h3v6h-3Z" />
                    {#each BURIED as one (one.name)}
                        <circle class="pipe" cx={one.x} cy={one.top + one.size / 2} r={one.size / 2} />
                        <text x={one.x} y={one.top + one.size + 7} font-size="6.5" text-anchor="middle">
                            {one.name}
                        </text>
                    {/each}
                </svg>
            </div>
        {/each}
    </div>
    <figcaption>
        The street, cut through. Dark green is what is dug out, and light green is how much deeper it can go. Pipes and
        cables are drawn at Britain&rsquo;s usual minimum depths. The East Bay&rsquo;s will differ.
    </figcaption>
</figure>

<style>
    figure {
        max-width: 56rem;
    }

    .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
        gap: var(--space-l);
    }

    h3 {
        margin-top: 0;
    }

    h3 span {
        display: block;
        color: var(--brick);
    }

    figcaption {
        max-width: var(--measure);
        margin: var(--space-m) auto 0;
    }

    svg {
        width: 100%;
        height: auto;
    }

    .earth {
        fill: var(--gold);
    }

    .road {
        fill: var(--color-tram-contact-grey);
    }

    .dig {
        fill: var(--green);
    }

    .more {
        fill: var(--color-landscape-meadow-green);
    }

    .rail {
        fill: var(--paper);
    }

    .pipe {
        fill: var(--brick);
        stroke: var(--paper);
        stroke-width: 0.8;
    }

    text {
        font-family: var(--display);
        font-weight: 700;
        fill: var(--ink);
        stroke: var(--paper);
        stroke-width: 1.6;
        paint-order: stroke;
    }
</style>
