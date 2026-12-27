<script>
	import { browser } from '$app/env';
	import NetworkMap from '#lib/map/NetworkMap.svelte';
	import { KINDS } from '#lib/map/drawing.js';

	let { data } = $props();

	/** @type {Record<string, string>} */
	const kindNames = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };

	const count = (/** @type {any} */ geometry, /** @type {string} */ type) =>
		geometry.features.filter((/** @type {any} */ feature) => feature.geometry.type === type).length;

	// A closer frame than either picture, to show the component framing an area of a page's choosing.
	const berkeley = [-122.31, 37.845, -122.235, 37.895];

	// The controls below work only in the browser.
	let picture = $state(0);
	let kinds = $state([...KINDS]);
	let route = $state('');
	const chosen = $derived(data.pictures[picture]);
	const routeNames = $derived([
		...new Set(chosen.geometry.features.map((/** @type {any} */ feature) => feature.properties.route))
	]);
	const lit = $derived(route ? { routes: [route], kinds } : { kinds });
</script>

<svelte:head>
	<title>Network map component · development</title>
</svelte:head>

<main class="dev">
	<h1>Network map component</h1>
	<p>A development page. No map here is approved for the live site, and the build leaves this page out.</p>

	{#each data.pictures as picture}
		<h2>{picture.file}</h2>
		<p>{count(picture.geometry, 'LineString')} lines and {count(picture.geometry, 'Point')} ends in the file, of {picture.geometry.date}. Framed and lettered as the Python build's picture.</p>
		<NetworkMap
			geometry={picture.geometry}
			water={data.water}
			frame={picture.labels.frame}
			width={picture.labels.width}
			alt={picture.labels.alt}
			labels={picture.labels.labels}
			plate={picture.labels.plate}
			plateKey={picture.labels.key} />
	{/each}

	<h2>A closer frame, with the trams lit up</h2>
	<p>Berkeley from track-1916.geojson, with <code>lit={`{{ kinds: ['tram'] }}`}</code>, no lettering and no plate.</p>
	<NetworkMap
		geometry={data.pictures[0].geometry}
		water={data.water}
		frame={berkeley}
		width={900}
		lit={{ kinds: ['tram'] }}
		alt="The tram lines of Berkeley about 1916, with the train lines drawn faint." />

	<h2>One route lit up within the network</h2>
	<p>routes.geojson with <code>lit={`{{ routes: ['6'] }}`}</code>.</p>
	<NetworkMap
		geometry={data.pictures[1].geometry}
		water={data.water}
		frame={[-122.33, 37.78, -122.19, 37.9]}
		width={900}
		lit={{ routes: ['6'] }}
		alt="Route 6 lit up within the Key System's tram lines of 1932." />

	<h2>Drawn in the browser</h2>
	{#if browser}
		<form>
			<label>Geometry
				<select bind:value={picture} onchange={() => (route = '')}>
					{#each data.pictures as option, index}<option value={index}>{option.file}</option>{/each}
				</select>
			</label>
			<label>Route
				<select bind:value={route}>
					<option value="">every route</option>
					{#each routeNames as name}<option value={name}>{name}</option>{/each}
				</select>
			</label>
			{#each KINDS as kind}
				<label><input type="checkbox" bind:group={kinds} value={kind}> {kindNames[kind]}</label>
			{/each}
		</form>
		<NetworkMap
			geometry={chosen.geometry}
			water={data.water}
			frame={chosen.labels.frame}
			width={chosen.labels.width}
			{lit}
			alt={chosen.labels.alt} />
	{:else}
		<p>This part needs JavaScript, which only the dev server gives this page: run <code>npm run dev</code> in <code>site/</code>.</p>
	{/if}
</main>

<style>
	.dev { max-width: 76rem; }
	.dev h1 { font: 700 3rem/1 var(--display); color: var(--green); margin: 1rem 0; }
	.dev h2 { margin-top: 3rem; }
	form { display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; margin-bottom: 1rem; }
</style>
