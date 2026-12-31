<!--
@component
The historic network, drawn as SVG from the built map file, maps/network/data/network.geojson. It draws the same at
build time, so the map is in the page's HTML and shows without JavaScript, and in the browser.

It does not trace streets and holds no data of the network: a page hands it the network and the water, says what area to
frame and, if it wants, which lines to draw and which of those to light up. Where a street carried more than one
kind of line, they are drawn side by side. Lettering is text in the Northbrae web font, which the page's
stylesheet loads. Colors are the campaign's, by their CSS variables.
-->
<script lang="ts">
    import {
        LETTER_WIDE,
        PLACE_LEAD,
        PLACE_SIZE,
        baseDrawing,
        drawing,
        pathData,
        projection,
        slopeBeside,
        spotsAlong,
        spotsOfLettering,
        waterPath,
    } from './drawing.ts';
    import type {
        Base,
        Frame,
        KeySample,
        Label,
        MapLink,
        Network,
        Pin,
        Pixel,
        Plate,
        Point,
        Selection,
        Water,
    } from './types.ts';

    // A street's name is set this far off its line, in px. A negative `lift` on a label sets it on the other side.
    const LIFT = 7;

    interface Props {
        /** The historic network, as `networkOf()` makes it from maps/network/data/network.geojson. */
        network: Network;
        /** The contents of maps/network/data/water.json. */
        water: Water[];
        /** The part of the world to show: west, south, east, north. */
        frame: Frame;
        /** The drawing's width in px. Its height follows from the frame. On a page it shrinks to fit. */
        width?: number;
        /**
         * Which lines to draw: `{ routed: true }` is the lines whose route a source names, `{ date: '1911' }` what the 1911 map
         * shows. Left out, the whole network is drawn.
         */
        show?: Selection | undefined;
        /**
         * Which of the lines drawn to light up: `{ ids: ['key-6'] }`, `{ kinds: ['tram'] }`. The rest are drawn
         * faint. Left out, every line is drawn at full strength.
         */
        lit?: Selection | undefined;
        /** What a screen reader says in place of the map. */
        alt: string;
        /** Lettering, in the form of the `labels` of maps/network/labels.json. */
        labels?: Label[];
        /** Today's streets and landmarks, drawn faintly under the lines so that a reader knows the place. */
        base?: Base | undefined;
        /**
         * Services to make links of. Each is a link along the whole of what it rode, and is
         * highlighted under the pointer or when a keyboard reaches it.
         */
        links?: MapLink[];
        /**
         * Told which linked service was clicked. With this given a plain click no longer follows the link: the page
         * does something of its own, such as showing the service's card. Without scripts the link still leads.
         */
        onpick?: (link: MapLink) => void;
        /** The lit lines are the page's subject, as one service on its own page: they are drawn heavier. */
        strong?: boolean;
        /**
         * The id of a linked service the reader has picked: a band lies under its line. The page lights that line
         * up itself, with `lit`.
         */
        picked?: string | undefined;
        /**
         * The part of the drawing a reader sees, in px, where the drawing reaches past it: left, top, right, bottom.
         * A landmark's name lies whole inside it.
         */
        seen?: [number, number, number, number] | undefined;
        /** Places to ring, for a development page that points a fault out: a page of the site dots its places. */

        marks?: Point[];
        /** Places to dot, for a map that points many out: one with a link is picked as a line is. */
        pins?: Pin[];
        /** The title plate's box, in px, or nothing for no plate. */
        plate?: Plate | undefined;
        /** The key inside the plate: a sample of each kind of line. */
        plateKey?: KeySample[] | undefined;
        /**
         * The gold and green border round the picture. It is drawn here, in the drawing's units, so that it shrinks
         * with the map: the one exception to the rule that only Frame.svelte draws the double border.
         */
        border?: boolean;
        /**
         * How many times their usual width the lines and today's streets are drawn, for a map that shows a small
         * area at the size of the screen. A map with none is drawn by the plain rules of the styles below.
         */
        weight?: number;
    }

    let {
        network,
        water,
        frame,
        width = 1200,
        show,
        lit,
        alt,
        labels = [],
        marks = [],
        pins = [],
        seen,
        base,
        links = [],
        onpick,
        strong = false,
        picked,
        plate,
        plateKey = [],
        border = true,
        weight = 1,
    }: Props = $props();

    // Names the clipping shape, which keeps lines that run off the frame from showing when a page's CSS gives the
    // drawing a box of another shape.
    const id = $props.id();

    const view = $derived(projection(frame, width));
    const round = (value: number): number => Math.round(value * 10) / 10;
    const drawn = $derived(drawing(network, view, show, lit, weight));
    const casing = $derived(drawn.lines.map((line) => line.d).join(''));
    const faint = $derived(drawn.lines.filter((line) => !line.lit));
    const bright = $derived(drawn.lines.filter((line) => line.lit));
    // A picked service lies on a band, under the lines at full strength.
    const chosen = $derived(drawn.ways.find((way) => way.id === picked));
    const linked = $derived(
        links.flatMap((link) => {
            const way = drawn.ways.find((candidate) => candidate.id === link.id);
            return way ? [{ ...link, d: way.d, kind: way.kind }] : [];
        }),
    );
    // A dot is faint with the line it ends.
    const dots = $derived(drawn.dots.map((dot) => ({ lit: dot.lit, at: dot.at.map((value) => round(value)) })));
    const rings = $derived(marks.map((mark) => view.xy(mark).map((value) => round(value))));
    const spotOf = (at: Point): number[] => view.xy(at).map((value) => round(value));
    const pinned = $derived(pins.flatMap((pin) => (pin.link ? [] : [{ at: spotOf(pin.at), main: pin.main }])));
    const pinLinks = $derived(pins.flatMap((pin) => (pin.link ? [{ link: pin.link, at: spotOf(pin.at) }] : [])));
    // A dot grows as the reader comes closer, with the lines.
    const pinSize = $derived(round(4 + 3.5 * weight));
    const sea = $derived(waterPath(water, view));
    const piers = $derived((network.piers ?? []).map((pier) => `${pathData(pier.ring, view.xy)}Z`).join(''));
    const ferries = $derived((network.ferries ?? []).map((ferry) => pathData(ferry.points, view.xy)).join(''));

    /** Where a label is set on the drawing, before any lift off its street. */
    function spot(label: Label) {
        if (label.px !== undefined) return label.px;
        return view.xy(label.at);
    }

    /** Where and how a label is set. */
    function placed(label: Label) {
        let [x, y] = spot(label);
        let angle = label.angle ?? 0;
        if (label.beside !== undefined) {
            // Set along the street, with the foot of the letters a little clear of the line.
            angle = slopeBeside(label.beside, label.at, network, view);
            const lift = label.lift ?? LIFT;
            x += lift * Math.sin((angle * Math.PI) / 180);
            y -= lift * Math.cos((angle * Math.PI) / 180);
        }
        const anchor = label.anchor ?? 'middle';
        // The browser adds the space between letters after the last one too. Shift the line so it sits where it
        // would without that.
        const spacing = (label.spacing ?? 0) * label.size;
        const shift = { start: 0, middle: spacing / 2, end: spacing }[anchor];
        return {
            ...label,
            anchor,
            shift: round(shift),
            spacing: round(spacing),
            /** Spots over the ground the lettering covers, by a guess at its width. */
            spots: spotsOfLettering(
                [x, y],
                angle,
                label.text.length * (label.size * LETTER_WIDE + spacing),
                label.size,
                anchor,
            ),
            transform: `translate(${round(x)} ${round(y)})${angle ? ` rotate(${round(angle)})` : ''}`,
        };
    }

    // The lines at full strength, as spots along them.
    const litSpots = $derived(drawn.lit.flatMap((line) => spotsAlong(line)));
    // Lettering that yields is left out where it would lie on lettering already set: all that does not yield, and
    // what yields and comes before it. A name that is not set along a street yields to a line at full strength too,
    // and where it is given more than one place it takes the first that is clear.
    const lettered = $derived.by(() => {
        const all = labels.map((label) => placed(label));
        const kept = all.filter((label) => label.yields !== true);
        const taken = kept.flatMap((label) => label.spots);
        const within = (spots: Pixel[], others: Pixel[], reach: number): boolean =>
            spots.some((a) => others.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < reach));
        for (const label of all) {
            if (label.yields !== true) continue;
            if (label.beside === undefined) {
                if (kept.some((other) => other.yields === true && other.text === label.text)) continue;
                if (within(label.spots, litSpots, 8)) continue;
            }
            if (within(label.spots, taken, 12)) continue;
            kept.push(label);
            taken.push(...label.spots);
        }
        return kept;
    });
    const under = $derived(lettered.filter((label) => label.under === true));
    const over = $derived(lettered.filter((label) => label.under !== true));
    // A landmark's name keeps off the lettering and off the lines at full strength.
    const ground = $derived.by(() => {
        if (!base) return undefined;
        return baseDrawing(
            base,
            view,
            [...litSpots, ...lettered.flatMap((label) => label.spots)],
            seen,
            network.ferries,
        );
    });
</script>

{#snippet lettering(label: ReturnType<typeof placed>)}
    {#if label.href === undefined}
        {@render letters(label)}
    {:else}
        <!-- The group tells Svelte the link is SVG's: at a snippet's top it would make an HTML one. -->
        <g><a href={label.href}>{@render letters(label)}</a></g>
    {/if}
{/snippet}

{#snippet letters(label: ReturnType<typeof placed>)}
    <text
        class={[
            'label',
            `on-${label.ink ?? 'ink'}`,
            { bold: label.style === 'Bold', halo: label.halo, under: label.under },
        ]}
        transform={label.transform}
        x={label.shift}
        text-anchor={label.anchor}
        font-size={label.size}
        letter-spacing={label.spacing || undefined}
    >
        {label.text}
    </text>
{/snippet}

<!-- eslint-disable svelte/no-inline-styles -- a drawing made at build time must hold its own weight, before any script runs -->
<svg
    class={['network-map', { weighted: weight !== 1 }]}
    style:--weight={weight === 1 ? undefined : weight}
    viewBox="0 0 {view.width} {view.height}"
    width={view.width}
    height={view.height}
    role="img"
    aria-label={alt}
>
    <!-- eslint-enable svelte/no-inline-styles -- the weight is set -->
    <clipPath id="{id}-frame"><rect width={view.width} height={view.height} /></clipPath>
    <g clip-path="url(#{id}-frame)">
        <rect class="paper" width={view.width} height={view.height} />
        <!-- The areas lie under the water: a shoreline park's outline takes in the water it looks on. -->
        <!-- Built ground lies under the green, which is not see-through: a campus's land in the hills is green. -->
        {#if ground}<path class="built" d={ground.built} /><path class="area" d={ground.areas} />{/if}
        <!-- The thin edge in the same color closes the hairline seams between neighboring bodies of water. -->
        <path class="water" fill-rule="evenodd" d={sea} />
        <!-- A pier lies over the water it stood in, and over the land that has since been filled round it. -->
        {#if piers}<path class="pier" d={piers} />{/if}

        {#if ground}
            {#each ground.streets as street (street.class)}<path class={['street', street.class]} d={street.d} />{/each}
            <path class="span green" d={ground.greens} />
            <path class="span" d={ground.spans} />
            <!-- eslint-disable-next-line svelte/require-each-key -- a dot has nothing that names it -->
            {#each ground.dots as dot}<circle class="spot" cx={round(dot[0])} cy={round(dot[1])} r="4" />{/each}
        {/if}

        <!-- Dots across the bay. Each has a rim of the water's color, so that it shows on land filled since too. -->
        {#if ferries}
            <path class="ferry rim" d={ferries} />
            <path class="ferry" d={ferries} />
        {/if}

        <!-- Lettering marked "under" lies beneath the lines, inked lightly: the town names of a close picture. -->
        <!-- eslint-disable-next-line svelte/require-each-key -- lettering has nothing that names it, and two labels may read the same -->
        {#each under as label}{@render lettering(label)}{/each}

        <!-- A paper edge under every line keeps it clear where it runs beside the water. -->
        <path class="casing" d={casing} />
        {#if faint.length}
            <g class="faint">
                {#each faint as path (path.kind)}<path class={['line', path.kind]} d={path.d} />{/each}
            </g>
        {/if}
        {#if chosen}
            <path class="glow" d={chosen.d} />
        {/if}
        {#if strong}
            <!-- A wider edge under the lines that are the page's subject. -->
            {#each bright as path (path.kind)}<path class="casing strong" d={path.d} />{/each}
        {/if}
        {#each bright as path (path.kind)}<path class={['line', path.kind, { strong }]} d={path.d} />{/each}

        <!-- eslint-disable-next-line svelte/require-each-key -- two ends may fall on the same spot -->
        {#each dots as dot}<circle
                class={['end', { faint: !dot.lit }]}
                cx={dot.at[0]}
                cy={dot.at[1]}
                r={round(weight < 1 ? 5 * weight : 3 + 2 * weight)}
            />{/each}

        <!-- The names of today's places lie over the lines, on a paper edge. -->
        {#if ground}
            {#each ground.names as place (place.name)}
                <text class={['place', { 'on-water': place.water }]} font-size={PLACE_SIZE} text-anchor={place.anchor}>
                    {#each place.lines as words, index (index)}
                        <tspan x={round(place.at[0])} y={round(place.at[1] + place.down + index * PLACE_LEAD)}>
                            {words}
                        </tspan>
                    {/each}
                </text>
            {/each}
        {/if}

        <!-- A wide, unseen line along each linked service takes the pointer, over everything but the lettering. -->
        {#each linked as link (link.id)}
            <a
                href={link.href}
                aria-label={link.label}
                onclick={(event) => {
                    // A click that asks for a new tab or window is left to the browser.
                    if (!onpick || event.metaKey || event.ctrlKey || event.shiftKey) return;
                    event.preventDefault();
                    onpick(link);
                }}
            >
                <title>{link.label}</title><path class="way" d={link.d} />
            </a>
        {/each}

        <!-- eslint-disable-next-line svelte/require-each-key -- two marks may fall on the same spot -->
        {#each rings as ring}<circle class="mark" cx={ring[0]} cy={ring[1]} r="13" />{/each}
        <!-- eslint-disable-next-line svelte/require-each-key -- two dots may fall on the same spot -->
        {#each pinned as { at, main }}
            <circle class={['pin', { strong: main }]} cx={at[0]} cy={at[1]} r={pinSize} />
        {/each}
        {#each pinLinks as { link, at } (link.id)}
            <a
                href={link.href}
                aria-label={link.label}
                onclick={(event) => {
                    // As for a line: a click that asks for a new tab or window is left to the browser.
                    if (!onpick || event.metaKey || event.ctrlKey || event.shiftKey) return;
                    event.preventDefault();
                    onpick(link);
                }}
            >
                <title>{link.label}</title>
                <!-- An unseen disc round the dot, so that a finger finds it. -->
                <circle class="reach" cx={at[0]} cy={at[1]} r={pinSize + 8} />
                <circle class={['pin', { strong: picked === link.id }]} cx={at[0]} cy={at[1]} r={pinSize} />
            </a>
        {/each}

        {#if plate}
            <rect class="title-plate" x={plate.x} y={plate.y} width={plate.w} height={plate.h} rx="4" />
            {#each plateKey as sample (sample.kind)}
                <path class={['line', sample.kind]} d="M{sample.px[0]} {sample.px[1]}h{sample.length}" />
            {/each}
        {/if}
        <!-- eslint-disable-next-line svelte/require-each-key -- as for the lettering under the lines -->
        {#each over as label}{@render lettering(label)}{/each}

        {#if border}
            <rect class="band" x="6" y="6" width={view.width - 12} height={view.height - 12} />
            <rect class="rule" x="16" y="16" width={view.width - 32} height={view.height - 32} />
        {/if}
    </g>
</svg>

<style>
    .network-map {
        display: block;
        width: auto;
        max-width: 100%;
        height: auto;

        /* A page may hold the map to a height, such as that of the window, and it keeps its shape. */
        max-height: var(--map-max-height, none);

        --map-paper: var(--paper);
        --map-water: var(--teal);
        --map-tram: var(--brick);
        --map-ink: var(--green);
        --map-train: var(--color-landscape-bay-blue);
        --map-on-water: var(--cream);
        --map-band: var(--gold);
        --map-freeway: var(--khaki);
        --map-park: var(--color-landscape-meadow-green);
    }

    .paper {
        fill: var(--map-paper);
    }

    .water {
        fill: var(--map-water);
        stroke: var(--map-water);
        stroke-width: 1.5;
    }

    /* A dash of no length with a round end is a dot. */
    .ferry {
        fill: none;
        stroke: var(--map-on-water);
        stroke-width: 4;
        stroke-linecap: round;
        stroke-dasharray: 0 11;
    }

    .ferry.rim {
        stroke: var(--map-water);
        stroke-width: 7;
    }

    .pier {
        fill: color-mix(in srgb, var(--map-freeway) 45%, var(--map-paper));
        stroke: var(--map-freeway);
        stroke-width: 1.5;
        stroke-linejoin: round;
    }

    .casing,
    .line {
        fill: none;
        stroke-width: 4;
        stroke-linejoin: round;
        stroke-linecap: round;
    }

    .casing {
        stroke: var(--map-paper);
        stroke-width: 8;
    }

    /* Trams in brick. Trains in blue: the Southern Pacific's solid, the Key Route's dashed. */
    .line.tram {
        stroke: var(--map-tram);
    }

    .line.sp {
        stroke: var(--map-train);
    }

    .line.key {
        stroke: var(--map-train);
        stroke-linecap: butt;
        stroke-dasharray: 9 5;
    }

    /* The lines that are a page's subject. */
    .line.strong {
        stroke-width: 10;
    }

    .casing.strong {
        stroke-width: 15;
    }

    /* The band under a line the reader has picked. */
    .glow {
        fill: none;
        stroke: var(--map-band);
        stroke-width: 18;
        stroke-linejoin: round;
        stroke-linecap: round;
        stroke-opacity: 0.7;
    }

    /* The lines a page has not lit up. */
    .faint {
        opacity: 0.28;
    }

    .end {
        fill: var(--map-paper);
        stroke: var(--map-tram);
        stroke-width: 3;
    }

    .mark {
        fill: none;
        stroke: var(--map-ink);
        stroke-width: 2.5;
    }

    .pin {
        fill: var(--map-ink);
        stroke: var(--map-paper);
        stroke-width: 1.5;
        transition: transform 120ms ease-out;
        transform-origin: center;
        transform-box: fill-box;
    }

    .reach {
        fill: none;
        pointer-events: all;
    }

    /* The dot of the page's own place, the one whose card is open, and the one the keyboard is on. */
    .pin.strong,
    a:focus-visible .pin {
        fill: var(--map-tram);
        transform: scale(1.5);
    }

    @media (hover: hover) {
        a:hover .pin {
            fill: var(--map-tram);
            transform: scale(1.5);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .pin {
            transition: none;
        }
    }

    .title-plate {
        fill: var(--map-paper);
        stroke: var(--map-ink);
        stroke-width: 2;
    }

    .band {
        fill: none;
        stroke: var(--map-band);
        stroke-width: 12;
    }

    .rule {
        fill: none;
        stroke: var(--map-ink);
        stroke-width: 2;
    }

    .label {
        font-family: var(--display);
        font-weight: 400;
    }

    .label.bold {
        font-weight: 700;
    }

    .label.on-ink {
        fill: var(--map-ink);
    }

    .label.on-water {
        fill: var(--map-on-water);
    }

    .label.on-line {
        fill: var(--map-tram);
    }

    .label.on-train {
        fill: var(--map-train);
    }

    .label.halo {
        stroke: var(--map-paper);
        stroke-width: 5;
        stroke-linejoin: round;
        paint-order: stroke;
    }

    .label.under {
        fill-opacity: 0.2;
    }

    /* Today's East Bay, in the colors of the checking page, /dev/base-map: brick is left for the tram lines. */
    .area {
        fill: color-mix(in srgb, var(--map-park) 35%, var(--map-paper));
    }

    .built {
        fill: color-mix(in srgb, var(--map-freeway) 28%, var(--map-paper));
    }

    .street,
    .span {
        fill: none;
        stroke: var(--map-ink);
        stroke-linejoin: round;
        stroke-linecap: round;
    }

    .street.minor {
        stroke-width: 0.8;
        stroke-opacity: 0.3;
    }

    .street.freeway {
        stroke: var(--map-freeway);
        stroke-width: 5;
    }

    .street.major {
        stroke-width: 1.8;
        stroke-opacity: 0.6;
    }

    .span {
        stroke-width: 3;
    }

    .span.green {
        stroke: var(--map-park);
        stroke-width: 5;
        stroke-opacity: 0.7;
    }

    .spot {
        fill: var(--map-ink);
    }

    .place {
        font-family: var(--display);
        font-weight: 700;
        paint-order: stroke;
        fill: var(--map-ink);
        stroke: var(--map-paper);
        stroke-width: 4;
        stroke-linejoin: round;
    }

    .place.on-water {
        fill: var(--map-on-water);
        stroke: var(--map-water);
    }

    .way {
        fill: none;
        stroke: var(--map-band);
        stroke-width: 14;
        stroke-linejoin: round;
        stroke-linecap: round;
        stroke-opacity: 0;
    }

    /* On a map with a weight, as the rules at the foot of these styles say. */
    .weighted .way {
        stroke-width: calc(4px * var(--weight, 1) + 10px);
    }

    a:focus-visible .way {
        stroke-opacity: 0.6;
    }

    @media (hover: hover) {
        a:hover .way {
            stroke-opacity: 0.6;
        }

        a:hover .label {
            text-decoration: underline;
        }
    }

    /* A linked service shows the pointer or the keyboard by its band, not by a box round the whole of it. */
    a {
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }

    a:focus {
        outline: none;
    }

    a:focus-visible .label {
        text-decoration: underline;
    }

    /*
     * A map with a weight draws its lines and today's streets that many times their usual width: ZoomMap.svelte
     * sets one for each scale. These rules repeat the widths above as sums, and apply to no other map.
     */
    .weighted .casing,
    .weighted .line {
        stroke-width: calc(4px * var(--weight, 1));
    }

    .weighted .casing {
        stroke-width: calc(4px * var(--weight, 1) + 4px);
    }

    .weighted .line.key {
        stroke-dasharray: calc(9px * var(--weight, 1)) calc(5px * var(--weight, 1));
    }

    /* A page's subject is half as heavy again as the other lines, which are heavy themselves close in. */
    .weighted .line.strong {
        stroke-width: calc(6px * var(--weight, 1));
    }

    .weighted .casing.strong {
        stroke-width: calc(6px * var(--weight, 1) + 5px);
    }

    .weighted .glow {
        stroke-width: calc(6px * var(--weight, 1) + 12px);
    }

    .weighted .end {
        stroke-width: calc(3px * min(var(--weight, 1), 1));
    }

    .weighted .street.minor {
        stroke-width: calc(0.8px * var(--weight, 1));
    }

    .weighted .street.freeway {
        stroke-width: calc(5px * var(--weight, 1));
    }

    .weighted .street.major {
        stroke-width: calc(1.8px * var(--weight, 1));
    }
</style>
