<!--
@component
Street lookup: a visitor chooses a place and a street, gives a house number or a cross street, and is told which old
lines ran within a walk of it, with a map of the spot. Everything after the place is chosen happens in the browser:
the place's streets are fetched as a file, and what is typed goes nowhere. A development page for now: the build
leaves it out. docs/history-pages.md plans it, under "Street lookup".
-->
<script lang="ts">
    import { goto } from '$app/navigation';
    import { resolve } from '$app/paths';
    import { page as here } from '$app/state';
    import { onMount } from 'svelte';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import { corners, crossings, house, isAddresses } from '#lib/lookup/address.ts';
    import type { Addresses } from '#lib/lookup/address.ts';
    import { WALK, linesNear, told, within } from '#lib/lookup/near.ts';
    import type { Near } from '#lib/lookup/near.ts';
    import PickMap from '#lib/map/PickMap.svelte';
    import { baseIn, isLine } from '#lib/map/drawing.ts';
    import type { Base, Frame, MapData, Point } from '#lib/map/types.ts';
    import { labelsOf, spelledOut } from '#lib/routes/routes.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const M_PER_DEG = 111_320;
    const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
    // The map shows this far from the spot to each side and up and down, in metres: the walk, and a little more.
    const ACROSS = 1300;
    const UP = 1000;
    // A walker covers this many metres in a minute.
    const PACE = 80;

    const ran = { tram: 'Tram', key: 'Key Route train', sp: 'Southern Pacific train' };

    /** What a place's files hold, once fetched. */
    interface Fetched {
        file: string;
        addresses: Addresses;
        base: Base;
    }

    /** Whether a value fetched is today's streets and landmarks, as far as having the two lists. */
    function isBase(value: unknown): value is Base {
        if (typeof value !== 'object' || value === null) return false;
        return (
            'streets' in value && Array.isArray(value.streets) && 'landmarks' in value && Array.isArray(value.landmarks)
        );
    }

    let file = $state('');
    let street = $state('');
    let number = $state('');
    let cross = $state('');
    let fetched: Fetched | undefined = $state();
    let failed = $state(false);

    /** What an address of the site answers, read as JSON. */
    async function read(address: string): Promise<unknown> {
        const response = await fetch(address);
        if (!response.ok) throw new Error(`${address} answered ${String(response.status)}`);
        const value: unknown = await response.json();
        return value;
    }

    async function fetchPlace(wanted: string): Promise<void> {
        failed = false;
        try {
            const [addresses, base] = await Promise.all([
                read(resolve('/dev/near/places/[file]', { file: wanted })),
                read(resolve('/dev/near/base/[file]', { file: wanted })),
            ]);
            if (!isAddresses(addresses) || !isBase(base)) throw new Error('The files are not of the shape expected.');
            // A visitor may have chosen another place while this one was on its way.
            if (file === wanted) fetched = { file: wanted, addresses, base };
        } catch {
            if (file === wanted) failed = true;
        }
    }

    function choosePlace(): void {
        street = '';
        number = '';
        cross = '';
        fetched = undefined;
        if (file !== '') void fetchPlace(file);
    }

    const place = $derived(data.places.find((candidate) => candidate.file === file));
    const streets = $derived(fetched === undefined ? {} : fetched.addresses.streets);
    const names = $derived(Object.keys(streets).toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true })));
    const met = $derived(fetched === undefined ? new Map<string, string[]>() : crossings(fetched.addresses));
    /** The street typed, as the file names it: a visitor need not match its capitals. */
    const chosen = $derived(names.find((name) => name.toLowerCase() === street.trim().toLowerCase()));

    // The list under the street field shows this many streets at most.
    const SUGGESTED = 8;
    /** Whether the street field has the keyboard. */
    let listening = $state(false);
    /** Which street of the list the arrow keys are on. */
    let active = $state(0);
    /** The streets the letters typed could mean: those that start with them, then those with a word that does. */
    const suggested = $derived.by(() => {
        const letters = street.trim().toLowerCase();
        if (letters === '') return [];
        const starts = names.filter((name) => name.toLowerCase().startsWith(letters));
        const holds = names.filter(
            (name) => !name.toLowerCase().startsWith(letters) && name.toLowerCase().includes(` ${letters}`),
        );
        return [...starts, ...holds].slice(0, SUGGESTED);
    });
    /** The list shows while the field has the keyboard and what is typed is not yet one street and no other. */
    const open = $derived(listening && suggested.length > 0 && !(suggested.length === 1 && suggested[0] === chosen));

    function typed(): void {
        cross = '';
        active = 0;
    }

    function pick(name: string): void {
        street = name;
        cross = '';
        active = 0;
    }

    /** The arrow keys move through the list, Enter takes the street they are on, and Escape closes it. */
    function keyed(event: KeyboardEvent): void {
        if (!open) return;
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                const step = event.key === 'ArrowDown' ? 1 : suggested.length - 1;
                active = (active + step) % suggested.length;
                break;
            }
            case 'Enter': {
                event.preventDefault();
                const name = suggested[active];
                if (name !== undefined) pick(name);
                break;
            }
            case 'Escape': {
                listening = false;
                break;
            }
            default:
        }
    }

    /** What the empty street field says once it can be used. Before that it says nothing. */
    const streetHint = $derived.by(() => {
        if (file === '') return '';
        return fetched === undefined ? 'Loading\u{2026}' : 'Start typing, then pick';
    });
    /** What the cross street list says before one is chosen. While it cannot be used it says nothing. */
    const crossHint = $derived(chosen === undefined || number.trim() !== '' ? '' : 'Choose one');
    const blocks = $derived(chosen === undefined ? [] : (streets[chosen] ?? []));
    const crossStreets = $derived(chosen === undefined ? [] : (met.get(chosen) ?? []));

    /** The spot asked about: a house where a number is given, and otherwise a corner. */
    const spot: { at: Point; exact: boolean; words: string } | undefined = $derived.by(() => {
        if (chosen === undefined || place === undefined) return undefined;
        const digits = number.trim();
        if (/^\d+$/v.test(digits)) {
            const found = house(blocks, Number(digits));
            return found && { ...found, words: `${digits} ${spelledOut(chosen)}, ${place.name}` };
        }
        const [corner] = cross === '' ? [] : corners(blocks, streets[cross] ?? []);
        return (
            corner && { at: corner, exact: true, words: `${spelledOut(chosen)} at ${spelledOut(cross)}, ${place.name}` }
        );
    });

    const found = $derived(spot === undefined ? [] : told(linesNear(data.network, spot.at)));
    const near = $derived(within(found));
    const inWalk = $derived(near.filter((line) => line.metres <= WALK));
    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

    /** A distance as a visitor would say it: feet up to a tenth of a mile, then miles. */
    function far(metres: number): string {
        const feet = metres * 3.28084;
        if (feet < 75) return 'on the street itself';
        if (feet < 528) return `${String(Math.round(feet / 50) * 50)} feet`;
        return `${(metres / 1609.344).toFixed(1)} miles`;
    }
    const minutes = (metres: number): number => Math.max(1, Math.round(metres / PACE));

    const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
    /** A count as the first word of a sentence: a word up to twelve, and figures beyond. */
    const opening = (count: number): string => NUMBERS[count - 1] ?? String(count);

    /** How many lines of each kind, in words: "Two tram lines and 1 Southern Pacific train line". */
    function counted(lines: Near[]): string {
        const kinds = [
            { kind: 'tram', one: 'tram line', many: 'tram lines' },
            { kind: 'key', one: 'Key Route train line', many: 'Key Route train lines' },
            { kind: 'sp', one: 'Southern Pacific train line', many: 'Southern Pacific train lines' },
        ];
        const counts = kinds.flatMap(({ kind, one, many }) => {
            const count = lines.filter((line) => line.kind === kind).length;
            return count === 0 ? [] : [{ count, words: count === 1 ? one : many }];
        });
        // The first number opens the sentence, so it is a word, with a capital.
        return list.format(
            counts.map(({ count, words }, index) => `${index === 0 ? opening(count) : String(count)} ${words}`),
        );
    }

    const pageOf = (line: Near) => data.pages.find((page) => page.id === line.id);
    /** A row of the answer: a line with its page, where it has one. */
    const rows = $derived(near.map((line) => ({ line, page: pageOf(line) })));
    const nameOf = (line: Near): string =>
        pageOf(line)?.heading ?? (line.route === undefined ? line.name : `Route ${line.route}, ${line.name}`);

    /** The part of the world the map shows: round the spot, and as far as the nearest line where that is farther. */
    const frame: Frame | undefined = $derived.by(() => {
        if (spot === undefined) return undefined;
        const [lon, lat] = spot.at;
        const [first] = near;
        const reach = first === undefined ? 1 : Math.max(1, (first.metres * 1.25) / UP);
        const across = (ACROSS * reach) / (M_PER_DEG * M_SQUASH);
        const up = (UP * reach) / M_PER_DEG;
        return [lon - across, lat - up, lon + across, lat + up];
    });
    const lines = $derived(data.network.features.filter((feature) => isLine(feature)));
    const labels = $derived(frame === undefined ? [] : labelsOf([], lines, frame));
    /** The map of the spot: the whole network over today's streets, each line a link with a card. */
    const map: MapData | undefined = $derived(
        frame === undefined || fetched === undefined
            ? undefined
            : {
                  network: data.network,
                  water: data.water,
                  frame,
                  base: baseIn(fetched.base, frame),
                  labels,
                  cards: data.cards,
              },
    );

    // The answer's own address. It holds the place, the street and a cross street, so that a reload or a link
    // comes back to the same answer. It never holds a house number: a link would then point at someone's home.
    // With a number given, it holds the cross street nearest the house in its place.
    const SUFFIX = '.json';
    /** The cross street nearest the spot, of those the chosen street meets. */
    const nearestCross = $derived.by(() => {
        if (spot === undefined) return '';
        const [lon, lat] = spot.at;
        let best = { name: '', off: Infinity };
        for (const name of crossStreets) {
            for (const corner of corners(blocks, streets[name] ?? [])) {
                const off = Math.hypot((corner[0] - lon) * M_SQUASH, corner[1] - lat);
                if (off < best.off) best = { name, off };
            }
        }
        return best.name;
    });
    /** The address of the answer on show, or of the form as far as it is filled in. */
    const address = $derived.by(() => {
        const shared = /^\d+$/v.test(number.trim()) ? nearestCross : cross;
        const query = [
            ...(place === undefined ? [] : [['place', place.file.slice(0, -SUFFIX.length)]]),
            ...(chosen === undefined ? [] : [['street', chosen]]),
            ...(chosen === undefined || shared === '' ? [] : [['cross', shared]]),
        ];
        const text = query.map(([name = '', value = '']) => `${name}=${encodeURIComponent(value)}`).join('&');
        return text === '' ? resolve('/dev/near') : `${resolve('/dev/near')}?${text}`;
    });
    /** True once the address has been read, so that the empty form does not wipe it first. */
    let restored = $state(false);

    onMount(async () => {
        const asked = here.url.searchParams;
        const wanted = data.places.find((candidate) => candidate.file === `${asked.get('place') ?? ''}${SUFFIX}`);
        if (wanted !== undefined) {
            file = wanted.file;
            await fetchPlace(wanted.file);
            const named = asked.get('street') ?? '';
            if (fetched !== undefined && Object.hasOwn(fetched.addresses.streets, named)) {
                street = named;
                const crossed = asked.get('cross') ?? '';
                if (crossings(fetched.addresses).get(named)?.includes(crossed) === true) cross = crossed;
            }
        }
        restored = true;
    });

    $effect(() => {
        if (!restored) return;
        const { pathname, search } = here.url;
        // The address changes in place: no page is loaded and nothing is added to the browser's history.
        if (address !== `${pathname}${search}`) void goto(address, { shallow: true, replace: true, state: {} });
    });
</script>

<svelte:head>
    <title>Were there trams near you? · East Bay Trams</title>
</svelte:head>

<main>
    <PageTitle title="Were there trams near you?" above={{ href: resolve('/dev'), text: 'Development pages' }}>
        <p>
            Give a street and a house number or a cross street, and see which of the East Bay’s old tram and train lines
            ran within a ten-minute walk.
        </p>
    </PageTitle>

    <form
        onsubmit={(event) => {
            event.preventDefault();
        }}
    >
        <label>
            <span class="name">City or place</span>
            <span class="pick">
                <select bind:value={file} onchange={choosePlace}>
                    <option value="">Choose one</option>
                    {#each data.places as option (option.file)}
                        <option value={option.file}>{option.name}</option>
                    {/each}
                </select>
            </span>
        </label>
        <div class="field">
            <label for="street">Street</label>
            <input
                id="street"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls="street-list"
                aria-activedescendant={open && suggested[active] !== undefined ? `street-${String(active)}` : undefined}
                autocomplete="off"
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
                autocapitalize="words"
                spellcheck="false"
                placeholder={streetHint}
                disabled={fetched === undefined}
                bind:value={street}
                oninput={typed}
                onfocus={() => (listening = true)}
                onblur={() => (listening = false)}
                onkeydown={keyed}
            />
            {#if open}
                <ul id="street-list" role="listbox" aria-label="Streets">
                    {#each suggested as name, index (name)}
                        <!-- The keyboard reaches an option through the field: the arrow keys and Enter, in `keyed`. -->
                        <li
                            id="street-{index}"
                            role="option"
                            aria-selected={index === active}
                            class={{ active: index === active }}
                            onpointerdown={(event) => {
                                // Keeps the field from losing its place before the street is taken.
                                event.preventDefault();
                                pick(name);
                            }}
                        >
                            {name}
                        </li>
                    {/each}
                </ul>
            {/if}
        </div>
        <label>
            <span class="name">House number</span>
            <input
                type="text"
                inputmode="numeric"
                autocomplete="off"
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
                disabled={chosen === undefined}
                bind:value={number}
            />
        </label>
        <label>
            <span class="name">or cross street</span>
            <span class="pick">
                <select disabled={chosen === undefined || number.trim() !== ''} bind:value={cross}>
                    <option value="">{crossHint}</option>
                    {#each crossStreets as name (name)}
                        <option value={name}>{name}</option>
                    {/each}
                </select>
            </span>
        </label>
    </form>

    <noscript><p>This page needs JavaScript: it works the answer out in your browser.</p></noscript>

    <section aria-live="polite">
        {#if failed}
            <p>The streets of {place?.name ?? 'that place'} could not be loaded. Choose it again to retry.</p>
        {:else if file !== '' && fetched === undefined}
            <p>Loading the streets of {place?.name ?? 'that place'}…</p>
        {:else if fetched !== undefined && street.trim() !== '' && chosen === undefined && suggested.length === 0}
            <p>
                No street of {place?.name} starts with “{street.trim()}”. Leave off “Street” or “Avenue” and try its
                name alone.
            </p>
        {:else if chosen !== undefined && /^\d+$/v.test(number.trim()) && spot === undefined}
            <p>The Census gives no house numbers for {spelledOut(chosen)}. Try a cross street.</p>
        {:else if spot !== undefined}
            {#if inWalk.length > 0}
                <p class="answer">
                    {counted(inWalk)} ran within a ten-minute walk of {spot.words}.
                </p>
            {:else}
                <p class="answer">
                    No line on our map so far ran within a ten-minute walk of {spot.words}.
                    {#if near[0]}
                        The nearest drawn is {nameOf(near[0])}, {far(near[0].metres)} away.
                    {/if}
                </p>
                <p>Some lines are not drawn yet, so this is not proof that none ran nearer.</p>
            {/if}
            {#if !spot.exact}
                <p>
                    The Census has no block with that house number, so the spot is the nearest block of {spelledOut(
                        chosen ?? '',
                    )} it does have numbers for.
                </p>
            {/if}
            {#if near.length > 0}
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Line</th>
                            <th scope="col">What ran</th>
                            <th scope="col">Nearest on</th>
                            <th scope="col">How far</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each rows as { line, page } (`${line.layer} ${line.id}`)}
                            <tr>
                                <th scope="row">
                                    {#if page}
                                        <a href={resolve('/dev/routes/[slug]', { slug: page.slug })}>{page.heading}</a>
                                    {:else}
                                        {nameOf(line)}
                                    {/if}
                                </th>
                                <td>
                                    {ran[line.kind]}
                                    {#if page && page.span.length > 0}
                                        <CellNote>
                                            {page.span.map((event) => `${event.label} ${event.when}`).join(', ')}
                                        </CellNote>
                                    {/if}
                                </td>
                                <td>{spelledOut(line.street)}{line.town === undefined ? '' : `, ${line.town}`}</td>
                                <td>
                                    {far(line.metres)}
                                    {#if line.metres >= 25}
                                        <CellNote>
                                            about {minutes(line.metres)} min on foot, in a straight line
                                        </CellNote>
                                    {/if}
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
        {/if}
    </section>

    {#if spot !== undefined && map !== undefined}
        <MapFigure
            caption="Trams are in red and trains in green, over today’s streets, and a click on a line shows its facts. Distances are in a straight line, not along the streets."
        >
            <PickMap {map} marks={[spot.at]} alt="The old tram and train lines round {spot.words}." />
        </MapFigure>
    {/if}
</main>

<style>
    form {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
        gap: var(--space-m);
        margin-top: var(--space-xl);
    }

    label:has(.name),
    .field {
        display: grid;
        gap: var(--space-2xs);
    }

    .field {
        position: relative;
    }

    ul {
        position: absolute;
        z-index: 1;
        top: 100%;
        right: 0;
        left: 0;
        margin: 0;
        padding: 0;
        border: 1px solid var(--green);
        border-top: 0;
        background: var(--paper);
        list-style: none;
    }

    li {
        padding: var(--space-xs);
        cursor: pointer;
    }

    li.active {
        background: var(--green);
        color: var(--paper);
    }

    .field label,
    .name {
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-small);
    }

    input,
    select {
        width: 100%;
        padding: var(--space-xs);
        border: 1px solid var(--green);
        border-radius: 0;
        background: var(--paper);
    }

    /* A dropdown's own arrow is the browser's, thin and hard against the border. This one is the page's: a solid
       triangle in the ink, set in from the edge. */
    select {
        padding-right: calc(var(--space-s) * 2 + 0.7em);
        appearance: none;
    }

    .pick {
        position: relative;
        display: block;
    }

    .pick::after {
        content: '';
        position: absolute;
        top: 50%;
        right: var(--space-s);
        width: 0.7em;
        height: 0.45em;
        background: var(--green);
        translate: 0 -50%;
        clip-path: polygon(0 0, 100% 0, 50% 100%);
        pointer-events: none;
        print-color-adjust: exact;
    }

    /* A field that cannot be used yet stays in its place, so the form does not jump, but looks set aside: a dashed
       border, its name and arrow faded, and a hint in it that says what to do first. */
    input:disabled,
    select:disabled {
        border-style: dashed;
        opacity: 0.65;
        cursor: not-allowed;
    }

    input:disabled::placeholder {
        opacity: 1;
        color: inherit;
        font-style: italic;
    }

    select:disabled {
        font-style: italic;
    }

    label:has(:disabled) .name,
    .field:has(:disabled) label,
    .pick:has(select:disabled)::after {
        opacity: 0.45;
    }

    section {
        margin-top: var(--space-xl);
    }

    .answer {
        font-size: var(--size-lead);
    }
</style>
