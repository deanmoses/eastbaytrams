<!--
The old network, drawn as SVG from a geometry file of maps/network/data/. It draws the same at build time, so the
map is in the page's HTML and shows without JavaScript, and in the browser.

It does not trace streets and holds no route data: a page hands it the geometry and the water, says what area to
frame and, if it wants, which lines to light up. Lettering is text in the Northbrae web font, which the page's
stylesheet loads. Colors are the campaign's, by their CSS variables.
-->
<script>
	import { KINDS, ends, isLit, pathData, projection, runs, slopeBeside, waterPath } from './drawing.js';

	// A street's name is set this far off its line, in px. A negative `lift` on a label sets it on the other side.
	const LIFT = 7;

	let {
		/** The contents of a geometry file: maps/network/data/routes.geojson or track-1916.geojson. */
		geometry,
		/** The contents of maps/network/data/water.json. */
		water,
		/** The part of the world to show: west, south, east, north. */
		frame,
		/** The drawing's width in px. Its height follows from the frame. On a page it shrinks to fit. */
		width = 1200,
		/** Which lines to light up: `{ routes: ['6'], kinds: ['tram'] }`, either or both. The rest are drawn faint.
		    Left out, every line is drawn at full strength. */
		lit = undefined,
		/** What a screen reader says in place of the map. */
		alt,
		/** Lettering, in the form of the `labels` of maps/network/labels.json. */
		labels = [],
		/** The title plate's box, `{ x, y, w, h }` in px, or nothing for no plate. */
		plate = undefined,
		/** The key inside the plate: a sample of each kind of line, `{ kind, px: [x, y], length }`. */
		plateKey = [],
		/** The gold and green border round the picture. */
		border = true
	} = $props();

	// Names the clipping shape, which keeps lines that run off the frame from showing when a page's CSS gives the
	// drawing a box of another shape.
	const id = $props.id();

	const view = $derived(projection(frame, width));
	const lines = $derived(runs(geometry));
	const round = (/** @type {number} */ value) => Math.round(value * 10) / 10;
	const dots = $derived(
		ends(geometry, lines)
			.filter((end) => isLit(end, lit))
			.map((end) => view.xy(end.at).map(round))
	);

	/** One path for each kind among some lines, in the order the kinds are laid down. */
	function byKind(/** @type {typeof lines} */ some) {
		return KINDS.map((kind) => ({
			kind,
			d: some.filter((line) => line.kind === kind).map((line) => pathData(line.points, view.xy)).join('')
		})).filter((path) => path.d);
	}

	const casing = $derived(lines.map((line) => pathData(line.points, view.xy)).join(''));
	const faint = $derived(byKind(lines.filter((line) => !isLit(line, lit))));
	const bright = $derived(byKind(lines.filter((line) => isLit(line, lit))));
	const sea = $derived(waterPath(water, view));

	/** Where and how a label is set. */
	function placed(/** @type {any} */ label) {
		let [x, y] = label.px ?? view.xy(label.at);
		let angle = label.angle ?? 0;
		if (label.beside) {
			// Set along the street, with the foot of the letters a little clear of the line.
			angle = slopeBeside(label.beside, label.at, geometry, view);
			const lift = label.lift ?? LIFT;
			x += lift * Math.sin((angle * Math.PI) / 180);
			y -= lift * Math.cos((angle * Math.PI) / 180);
		}
		/** @type {'start' | 'middle' | 'end'} */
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
			transform: `translate(${round(x)} ${round(y)})` + (angle ? ` rotate(${round(angle)})` : '')
		};
	}

	const under = $derived(labels.filter((/** @type {any} */ label) => label.under).map(placed));
	const over = $derived(labels.filter((/** @type {any} */ label) => !label.under).map(placed));
</script>

{#snippet lettering(/** @type {ReturnType<typeof placed>} */ label)}
	<text
		class={['label', `on-${label.ink ?? 'ink'}`, { bold: label.style === 'Bold', halo: label.halo, under: label.under }]}
		transform={label.transform}
		x={label.shift}
		text-anchor={label.anchor}
		font-size={label.size}
		letter-spacing={label.spacing || undefined}>{label.text}</text>
{/snippet}

<svg class="network-map" viewBox="0 0 {view.width} {view.height}" width={view.width} height={view.height} role="img" aria-label={alt}>
	<clipPath id="{id}-frame"><rect width={view.width} height={view.height} /></clipPath>
	<g clip-path="url(#{id}-frame)">
	<rect class="paper" width={view.width} height={view.height} />
	<!-- The thin edge in the same color closes the hairline seams between neighboring bodies of water. -->
	<path class="water" fill-rule="evenodd" d={sea} />

	<!-- Lettering marked "under" lies beneath the lines, inked lightly: the town names of a close picture. -->
	{#each under as label}{@render lettering(label)}{/each}

	<!-- A paper edge under every line keeps it clear where it runs beside the water. -->
	<path class="casing" d={casing} />
	{#if faint.length}
		<g class="faint">
			{#each faint as path}<path class={['line', path.kind]} d={path.d} />{/each}
		</g>
	{/if}
	{#each bright as path}<path class={['line', path.kind]} d={path.d} />{/each}

	{#each dots as [x, y]}<circle class="end" cx={x} cy={y} r="5" />{/each}

	{#if plate}
		<rect class="title-plate" x={plate.x} y={plate.y} width={plate.w} height={plate.h} rx="4" />
		{#each plateKey as sample}
			<path class={['line', sample.kind]} d="M{sample.px[0]} {sample.px[1]}h{sample.length}" />
		{/each}
	{/if}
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
		max-width: 100%;
		height: auto;
		--map-paper: var(--color-lettering-paper);
		--map-water: var(--color-livery-bay-teal);
		--map-tram: var(--color-lettering-brick-square);
		--map-ink: var(--color-lettering-letter-green);
		--map-on-water: var(--color-livery-car-cream);
		--map-band: var(--color-lettering-border-gold);
	}

	.paper { fill: var(--map-paper); }
	.water { fill: var(--map-water); stroke: var(--map-water); stroke-width: 1.5; }

	.casing,
	.line {
		fill: none;
		stroke-width: 4;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.casing { stroke: var(--map-paper); stroke-width: 8; }
	/* Trams in brick. Trains in the ink green: the Southern Pacific's solid, the Key Route's dashed. */
	.line.tram { stroke: var(--map-tram); }
	.line.sp { stroke: var(--map-ink); }
	.line.key { stroke: var(--map-ink); stroke-linecap: butt; stroke-dasharray: 9 5; }
	/* The lines a page has not lit up. */
	.faint { opacity: 0.28; }

	.end { fill: var(--map-paper); stroke: var(--map-tram); stroke-width: 3; }

	/* Not `.plate`: static/style.css has a class of that name, and its rules would reach in here. */
	.title-plate { fill: var(--map-paper); stroke: var(--map-ink); stroke-width: 2; }
	.band { fill: none; stroke: var(--map-band); stroke-width: 12; }
	.rule { fill: none; stroke: var(--map-ink); stroke-width: 2; }

	.label { font-family: 'Northbrae', Georgia, serif; font-weight: 400; }
	.label.bold { font-weight: 700; }
	.label.on-ink { fill: var(--map-ink); }
	.label.on-water { fill: var(--map-on-water); }
	.label.on-line { fill: var(--map-tram); }
	.label.halo { stroke: var(--map-paper); stroke-width: 5; stroke-linejoin: round; paint-order: stroke; }
	.label.under { fill-opacity: 0.2; }
</style>
