<!--
@component
How deep a street is dug for Coventry's track and for a conventional tram's, over the pipes and cables below. One unit
is one inch, down and across, with the street's surface at y=0. The tracks' depths are in docs/research/comparables.md,
under "The track". Those of the pipes and cables are the least allowed for new ones in the East Bay, not measured, and
are in docs/research/bay-area-today.md, under "Pipes and cables under the street".
-->
<script lang="ts">
    interface Dig {
        name: string;
        /** Its name in the drawing, line by line. */
        lines: string[];
        depth: string;
        /** The least that is dug, in inches, and the most. */
        least: number;
        most: number;
        label: string;
    }

    const DIGS: Dig[] = [
        {
            name: 'A light tram track',
            lines: ['Light track'],
            depth: 'about 1 foot',
            least: 12,
            most: 12,
            label: 'A street cut through. The track is 12 inches deep, and the phone, gas, power and water lines all lie below it.',
        },
        {
            name: 'Conventional tram track',
            lines: ['Conventional', 'track'],
            depth: '2 to 3 feet',
            least: 24,
            most: 35,
            label: 'A street cut through. The track is 24 to 35 inches deep, down among the phone, gas and power lines. The water main lies just below it.',
        },
    ];

    /** Each with the depth its top lies at, in inches. */
    const BURIED = [
        { name: 'Phone', x: 31, top: 18, size: 5 },
        { name: 'Gas', x: 57, top: 24, size: 7 },
        { name: 'Power', x: 83, top: 30, size: 5 },
        { name: 'Water', x: 109, top: 36, size: 9 },
    ];
</script>

<figure>
    <div class="pair">
        {#each DIGS as dig (dig.name)}
            <div>
                <h3>{dig.name} <span>{dig.depth}</span></h3>
                <svg viewBox="-6 -4 152 60" role="img" aria-label={dig.label}>
                    <rect class="earth" x="-6" width="152" height="56" />
                    <rect class="road" x="-6" width="152" height="6" />
                    {#if dig.most > dig.least}
                        <rect class="more" x="18" width="104" height={dig.most} />
                    {/if}
                    <rect class="dig" x="18" width="104" height={dig.least} />
                    <!--
                    The rails are 4 feet 8 1/2 inches apart. They start above the street, or a line of green shows
                    over them.
                    -->
                    <path class="rail" d="M40.25-1h3v7h-3ZM96.75-1h3v7h-3Z" />
                    <text class="part" x="6" y="5.3" font-size="6.5" text-anchor="middle">Road</text>
                    {#each dig.lines as line, i (line)}
                        <text
                            class="part"
                            x="70"
                            y={dig.least / 2 + 2.3 + (i - (dig.lines.length - 1) / 2) * 7}
                            font-size="6.5"
                            text-anchor="middle"
                        >
                            {line}
                        </text>
                    {/each}
                    <!-- Beside the foot of each band, to the nearest foot. The light track has one band. -->
                    {#each new Set([dig.least, dig.most]) as inches (inches)}
                        <text class="depth" x="124.5" y={inches + 1.8} font-size="5">
                            {Math.round(inches / 12)} ft
                        </text>
                    {/each}
                    {#each BURIED as one (one.name)}
                        <circle
                            class={['pipe', { hit: one.top < dig.most }]}
                            cx={one.x}
                            cy={one.top + one.size / 2}
                            r={one.size / 2}
                        />
                        <text x={one.x} y={one.top + one.size + 7} font-size="6.5" text-anchor="middle">
                            {one.name}
                        </text>
                    {/each}
                </svg>
            </div>
        {/each}
    </div>
    <figcaption>
        Pipes and cables are shown at the usual minimum depths for new ones in the East Bay. Older ones may differ.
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
        fill: var(--green);
        opacity: 0.65;
    }

    .rail {
        fill: var(--paper);
    }

    .pipe {
        fill: var(--teal);
        stroke: var(--paper);
        stroke-width: 0.8;
    }

    /* One the track would run into: an outline, for a pipe that has to go. */
    .hit {
        fill: none;
        stroke-dasharray: 1.6 1;
    }

    text {
        font-family: var(--display);
        font-weight: 700;
        fill: var(--ink);
        stroke: var(--paper);
        stroke-width: 1.6;
        paint-order: stroke;
    }

    /* The road and the track are named on their own color, with no outline, apart from what is buried. */
    .part {
        fill: var(--paper);
        stroke: none;
    }

    .depth {
        stroke: none;
    }
</style>
