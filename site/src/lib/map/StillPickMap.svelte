<!--
@component
A page's map. The build draws it once, as finished markup, so that the page holds the drawing and none of the data it
was drawn from, and it shows without scripts: a click on a line then leads to the line's page. In the browser, once the
drawing comes on show, the page fetches the network and today's streets, and the map a reader can move and zoom,
ZoomMap.svelte, takes the drawing's place, opened as the drawing is. The drawing stays in the page, out of sight, and
is what prints: the other map is sized for the screen.

`stillMap()` of still-map.ts makes what this takes, in a page's +page.server.ts.
-->
<script lang="ts">
    import { tick } from 'svelte';
    import { browser } from '$app/env';
    import MapKey from './MapKey.svelte';
    // The drawing's styles: the component itself draws only at build time.
    import './NetworkMap.svelte';
    import { kept } from './still.ts';
    import type { StillMap } from './still-map.ts';
    import { BOUNDS, groundOfOld, streetsOfToday } from './today.ts';
    import type { Ground } from './today.ts';
    import type { Street } from './types.ts';
    import ZoomMap from './ZoomMap.svelte';

    interface Props {
        map: StillMap;
    }

    let { map }: Props = $props();

    // In the browser the drawing is already in the page, and Svelte keeps what the build wrote there whatever this
    // says, so long as it says something.
    const markup = $derived(browser ? '<!-- drawn at build time -->' : (kept(map.key) ?? ''));

    let box = $state<HTMLElement>();
    let moving = $state<HTMLElement>();
    // What the map a reader can move is drawn from. Where the files cannot be had, the drawing stays.
    // Held raw: Svelte would otherwise wrap every street and stretch to watch it for changes, which makes each
    // redraw of the map many times slower.
    let live = $state.raw<{ ground: Ground; streets: Street[] }>();
    $effect(() => {
        if (!box || live) return undefined;
        const watch = new IntersectionObserver(
            (seen) => {
                if (seen.every((entry) => !entry.isIntersecting)) return;
                watch.disconnect();
                void Promise.all([groundOfOld(), streetsOfToday()]).then(([ground, streets]) => {
                    if (!ground || !streets) return;
                    // The keyboard may be on one of the drawing's lines: it goes to the same line of the new map.
                    const at = document.activeElement;
                    const href = at !== null && box?.contains(at) === true ? at.getAttribute('href') : null;
                    live = { ground, streets };
                    if (href === null) return;
                    void tick().then(() => {
                        const same = [...(moving?.querySelectorAll<SVGElement>('a[href]') ?? [])];
                        same.find((link) => link.getAttribute('href') === href)?.focus();
                    });
                });
            },
            { rootMargin: '300px' },
        );
        watch.observe(box);
        return () => {
            watch.disconnect();
        };
    });
</script>

{#if live}
    <div class="moving" bind:this={moving}>
        <ZoomMap
            network={live.ground.network}
            water={live.ground.water}
            landmarks={live.ground.landmarks}
            called={live.ground.called}
            streets={live.streets}
            cards={map.cards}
            bounds={BOUNDS}
            strong={map.strong}
            {...map.live}
        />
    </div>
{/if}
<div class={['over', { gone: live !== undefined }]}>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- the site's own drawing, made by NetworkMap.svelte at build time -->
    <div bind:this={box}>{@html markup}</div>
    <MapKey entries={map.entries} />
</div>

<style>
    .over {
        width: fit-content;
        margin-inline: auto;
    }

    .gone {
        display: none;
    }

    @media print {
        .gone {
            display: block;
        }

        .moving {
            display: none;
        }
    }
</style>
