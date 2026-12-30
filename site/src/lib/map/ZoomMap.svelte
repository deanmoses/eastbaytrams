<!--
@component
The network map as a reader can move and zoom it: a drag of the mouse moves it, the buttons, a double click or the
wheel with Ctrl held zoom it, and a button opens it over the whole window, where one finger moves it and two pinch it:
on a page those touches are the page's. While the reader
moves, the drawing is slid and stretched; when they stop, it is drawn again at the new scale, with lines and lettering
at their own sizes and with more named the closer they are. It draws in the browser, from the whole network and
today's streets: site/CLAUDE.md says which pages may use it, under "The network map".
-->
<script lang="ts">
    import { on } from 'svelte/events';
    import { WHOLE, cardShare, clearCorner } from './drawing.ts';
    import { entries, kindsInView } from './key.ts';
    import MapKey from './MapKey.svelte';
    import NetworkMap from './NetworkMap.svelte';
    import MapCard from './MapCard.svelte';
    import { NARROWER, narrow, townNames } from './towns.ts';
    import type { Card, Frame, Label, Landmark, MapLink, Network, Pixel, Selection, Street, Water } from './types.ts';
    import { CLOSEST, fitting, frameOf, levelWithin, moved, pinsOf, sheetOf } from './zoom.ts';
    import type { Called, Looking, Mark } from './zoom.ts';

    interface Props {
        network: Network;
        water: Water[];
        /** Today's streets, with their names: all of maps/base/data/streets.json. */
        streets: Street[];
        landmarks: Landmark[];
        /** A card for every service the map makes a link of. */
        cards: Card[];
        /** What each service is called, by its id, for the lettering along its line. */
        called: Record<string, Called>;
        /** The part of the world the map cannot leave, and opens on where `open` gives no other. */
        bounds: Frame;
        /** The part of the world the map opens on: a page's own frame. */
        open?: Frame | undefined;
        alt: string;
        /** Which lines to light up, as for NetworkMap.svelte: the rest are drawn faint. */
        lit?: Selection | undefined;
        /** The lit lines are the page's subject, drawn heavier, and their streets named larger. */
        strong?: boolean;
        /** Places to dot: one with a name is the page's own, lettered under its dot. */
        marks?: Mark[];
        /** What the lit lines are in the key, where they are of one kind, such as "Route 6". */
        subject?: string | undefined;
        /** What the map's dots are called in the key, on a map that has them. */
        dotted?: string | undefined;
        /** The place the lit lines are in, where the page is about one: the key calls the faint lines those outside it. */
        outside?: string | undefined;
        /**
         * Lettering of the page's own, set in the world, such as a place's name. The streets and the lines are named
         * here, so a page gives none of those.
         */
        labels?: Label[];
        /**
         * The map's width over its height, for a map that takes the place of a page's still drawing: it keeps that
         * drawing's shape and its gold and green border. Left out, the map is as tall as suits the window.
         */
        shape?: number | undefined;
    }

    let {
        network,
        water,
        streets,
        landmarks,
        cards,
        called,
        bounds,
        open,
        alt,
        lit,
        strong = false,
        marks = [],
        subject,
        outside,
        dotted,
        labels: own = [],
        shape,
    }: Props = $props();

    // The drawing reaches this share of the map's width and height past each of its edges, so that a drag shows
    // ground already drawn.
    const PAD = 0.5;
    // A pointer that moves this far, in px, is dragging the map, and its click picks nothing.
    const DRAG = 6;
    // The drawing is made again in the middle of a move once it is stretched or slid this far.
    const STRETCHED: [least: number, most: number] = [0.6, 1.8];
    const SLID = 0.7;
    // A step of the buttons and of a double click, and how long the drawing takes to glide there, in ms.
    const STEP = 2;
    const GLIDE = 180;

    // The map's size on the page, in px, once the browser has laid it out: until then nothing is drawn.
    let wide = $state(0);
    let tall = $state(0);
    const across = $derived(wide > 0 ? wide : 1000);
    const down = $derived(tall > 0 ? tall : 700);

    /** Where the reader is looking, once they have moved: before that, at what the map opens on. */
    let chosen = $state<Looking>();
    // Until the reader moves, the drawing is what they see and no more: so it is lettered as a page's still drawing
    // is, which it takes the place of, and is made the sooner.
    const pad = $derived(chosen === undefined ? 0 : PAD);
    const whole = $derived(fitting(bounds, across, down));
    const looking = $derived(chosen ?? (open === undefined ? whole : fitting(open, across, down)));
    const drawnWide = $derived(Math.round(across * (1 + 2 * pad)));
    const drawnTall = $derived(Math.round(down * (1 + 2 * pad)));
    /** The part of the world that is drawn, and the part of it the reader sees. */
    const frame = $derived(frameOf(looking, drawnWide, drawnTall));
    const seen = $derived(frameOf(looking, across, down));
    let picked = $state<Card | undefined>();
    /** The dot whose card that is, where it is a place's and not a line's. */
    const pin = $derived(marks.find((mark) => mark.card !== undefined && mark.card.id === picked?.id));
    const line = $derived(picked !== undefined && pin === undefined ? picked : undefined);
    // A line the reader has picked is shown as a page shows its subject, for as long as its card is open: lit and
    // heavier, over the rest drawn faint, in place of what the page itself lights up.
    const shown = $derived(line === undefined ? lit : { ids: [line.id] });
    const heavy = $derived(line !== undefined || strong);

    // The towns' names of the part the reader sees, so that none is cut off at the map's edge.
    const towns = $derived(townNames(seen, across));
    // The page's own level lettering, smaller on a narrow map as the towns' names are, and whole on the map too.
    const level = $derived(
        levelWithin(
            narrow(across) ? own.map((label) => ({ ...label, size: Math.round(label.size * NARROWER) })) : own,
            seen,
            across,
        ),
    );
    /** What is drawn at this scale: the ground, the lettering and the lines' weight. */
    const drawn = $derived(
        sheetOf(
            { network, streets, landmarks, called, given: [...towns, ...level], marks, lit: shown, strong: heavy },
            frame,
            drawnWide,
            looking.scale,
        ),
    );

    /** How the drawing is slid and stretched on the page since it was last made, about the map's top left corner. */
    let shift = $state({ x: 0, y: 0, k: 1 });
    let gliding = $state(false);
    let full = $state(false);
    let room = $state<HTMLElement>();
    let stage = $state<HTMLElement>();
    let sheet = $state<HTMLElement>();

    $effect(() => {
        // Set from here, since the lint allows no style attribute.
        if (shape === undefined || full) stage?.style.removeProperty('aspect-ratio');
        else stage?.style.setProperty('aspect-ratio', String(shape));
    });

    $effect(() => {
        if (!sheet) return;
        // Set from here, since the lint allows no style attribute.
        const { style } = sheet;
        style.setProperty('inset', `${String(-pad * down)}px auto auto ${String(-pad * across)}px`);
        style.setProperty('width', `${String(drawnWide)}px`);
        style.setProperty('transform-origin', `${String(pad * across)}px ${String(pad * down)}px`);
        style.setProperty(
            'transform',
            `translate(${String(shift.x)}px, ${String(shift.y)}px) scale(${String(shift.k)})`,
        );
    });

    /** Before the first move, draws the ground round what the reader sees, for the move to show. */
    function begin(): void {
        chosen ??= looking;
    }

    /** Draws the map again where the reader has slid and stretched it to. */
    function settle(): void {
        const { x, y, k } = shift;
        if (x === 0 && y === 0 && k === 1) return;
        // The spot of the drawing, as it was made, that is now at the middle of the map.
        const middle: Pixel = [(across / 2 - x) / k - across / 2, (down / 2 - y) / k - down / 2];
        chosen = moved(looking, middle, looking.scale / k, bounds, whole.scale);
        shift = { x: 0, y: 0, k: 1 };
    }

    /** The drawing stretched by a factor about a spot of the map, no closer or farther than the map goes. */
    function stretch(factor: number, [x, y]: Pixel): void {
        const k = Math.min(Math.max(shift.k * factor, looking.scale / whole.scale), looking.scale / CLOSEST);
        shift = { x: x - ((x - shift.x) * k) / shift.k, y: y - ((y - shift.y) * k) / shift.k, k };
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    /** Settles once the reader has been still for a moment. */
    function settleSoon(wait: number): void {
        clearTimeout(timer);
        timer = setTimeout(() => {
            gliding = false;
            settle();
        }, wait);
    }

    /** A step closer or farther, or to one side, that the drawing glides to. */
    function glide(factor: number, about: Pixel = [across / 2, down / 2], by: Pixel = [0, 0]): void {
        begin();
        gliding = true;
        stretch(factor, about);
        shift = { ...shift, x: shift.x + by[0], y: shift.y + by[1] };
        // A key held down would slide the drawing off the map before it is still. A step closer or farther is
        // left to glide.
        if (factor === 1 && slidFar()) {
            gliding = false;
            settle();
        }
        settleSoon(GLIDE);
    }

    /** Whether the drawing is slid so far that it must be made again. */
    const slidFar = (): boolean => Math.abs(shift.x) > pad * across * SLID || Math.abs(shift.y) > pad * down * SLID;

    /** Whether the drawing is slid or stretched so far that it must be made again. */
    const tooFar = (): boolean => slidFar() || shift.k < STRETCHED[0] || shift.k > STRETCHED[1];

    function reset(): void {
        clearTimeout(timer);
        shift = { x: 0, y: 0, k: 1 };
        chosen = undefined;
    }

    /** Where a pointer is on the map, in px from its top left corner. */
    function spotOf(event: MouseEvent): Pixel {
        const box = stage?.getBoundingClientRect();
        return [event.clientX - (box?.left ?? 0), event.clientY - (box?.top ?? 0)];
    }

    // The pointers that are down on the map, and how things stood when the last of them came or went.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- nothing is drawn from the pointers, only from `shift`
    const fingers = new Map<number, Pixel>();
    let grip = { shift: { x: 0, y: 0, k: 1 }, middle: [0, 0] as Pixel, spread: 0 };
    let dragging = $state(false);
    /** True from a drag until the click that ends it, or the next press, so that that click picks nothing. */
    let dragged = false;
    let forgets: ReturnType<typeof setTimeout> | undefined;
    $effect(() => () => {
        clearTimeout(timer);
        clearTimeout(forgets);
    });

    /** The middle of the pointers that are down, and how far apart they are. */
    function held(): { middle: Pixel; spread: number } {
        const spots = [...fingers.values()];
        const middle: Pixel = [
            spots.reduce((sum, spot) => sum + spot[0], 0) / spots.length,
            spots.reduce((sum, spot) => sum + spot[1], 0) / spots.length,
        ];
        const [first, second] = spots;
        const spread = first && second ? Math.hypot(first[0] - second[0], first[1] - second[1]) : 0;
        return { middle, spread };
    }

    function take(): void {
        grip = { shift: { ...shift }, ...held() };
    }

    /** One finger moves the map only where it fills the window: on a page it scrolls the page. */
    const moves = (event: PointerEvent): boolean => event.pointerType === 'mouse' || full;

    function pressed(event: PointerEvent): void {
        if (!moves(event) || (event.pointerType === 'mouse' && event.button !== 0)) return;
        clearTimeout(timer);
        clearTimeout(forgets);
        gliding = false;
        fingers.set(event.pointerId, spotOf(event));
        dragged = false;
        if (fingers.size > 1) dragging = true;
        take();
    }

    function slid(event: PointerEvent): void {
        if (!fingers.has(event.pointerId)) return;
        // A mouse whose button came up where the map did not hear it is no longer dragging.
        if (event.pointerType === 'mouse' && event.buttons === 0) {
            lifted(event);
            return;
        }
        fingers.set(event.pointerId, spotOf(event));
        const { middle, spread } = held();
        if (!dragging) {
            if (Math.hypot(middle[0] - grip.middle[0], middle[1] - grip.middle[1]) < DRAG) return;
            dragging = true;
            begin();
            // From here the pointer is the map's, whatever it passes over.
            if (stage?.hasPointerCapture(event.pointerId) === false) stage.setPointerCapture(event.pointerId);
        }
        dragged = true;
        // The spot of the drawing that was under the pointers stays under them.
        const from = grip.shift;
        const least = looking.scale / whole.scale;
        const most = looking.scale / CLOSEST;
        const pinch = grip.spread > 0 && spread > 0 ? spread / grip.spread : 1;
        const k = Math.min(Math.max(from.k * pinch, least), most);
        shift = {
            x: middle[0] - ((grip.middle[0] - from.x) * k) / from.k,
            y: middle[1] - ((grip.middle[1] - from.y) * k) / from.k,
            k,
        };
        if (!tooFar()) return;
        settle();
        take();
    }

    function lifted(event: PointerEvent): void {
        if (!fingers.delete(event.pointerId)) return;
        if (fingers.size > 0) {
            take();
            return;
        }
        dragging = false;
        settle();
        // The click that ends a drag comes at once: a drag that ends with none must not swallow a later one.
        clearTimeout(forgets);
        forgets = setTimeout(() => {
            dragged = false;
        }, 300);
    }

    function wheeled(event: WheelEvent): void {
        // On a page the wheel scrolls the page, unless Ctrl is held, as a pinch on a trackpad holds it.
        const pinch = event.ctrlKey || event.metaKey;
        if (!full && !pinch) return;
        event.preventDefault();
        begin();
        gliding = false;
        const turned = pinch ? Math.max(-30, Math.min(30, event.deltaY)) * 0.01 : event.deltaY * 0.0015;
        stretch(Math.exp(-turned), spotOf(event));
        if (shift.k < STRETCHED[0] || shift.k > STRETCHED[1]) settle();
        settleSoon(140);
    }

    $effect(() => {
        if (!stage) return undefined;
        const box = stage;
        // The wheel is listened to here so that it may be kept from scrolling the page, and the click so that it is
        // caught before a line's own link hears it.
        const offs = [
            on(box, 'wheel', wheeled, { passive: false }),
            on(
                box,
                'click',
                (event) => {
                    if (!dragged) return;
                    // Once: the next click is a click.
                    dragged = false;
                    event.preventDefault();
                    event.stopPropagation();
                },
                { capture: true },
            ),
            on(box, 'dragstart', (event) => {
                event.preventDefault();
            }),
            on(box, 'dblclick', (event) => {
                // Two quick clicks on a button are two steps of that button.
                if (event.target instanceof Element && event.target.closest('button')) return;
                glide(STEP, spotOf(event));
            }),
        ];
        return () => {
            for (const off of offs) off();
        };
    });

    $effect(() => {
        // Behind a map that fills the window, the page does not scroll.
        const { style } = document.documentElement;
        if (full) style.setProperty('overflow', 'hidden');
        else style.removeProperty('overflow');
        return () => {
            style.removeProperty('overflow');
        };
    });

    /** The keys move the map while it fills the window or the keyboard is on something inside it. */
    function keyed(event: KeyboardEvent): void {
        if (!full && room?.contains(document.activeElement) !== true) return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key === 'Tab') {
            if (full) heldIn(event);
            return;
        }
        const step = Math.min(across, down) / 4;
        const steps: Record<string, () => void> = {
            /* eslint-disable @typescript-eslint/naming-convention -- the keys' own names */
            '+': () => {
                glide(STEP);
            },
            '=': () => {
                glide(STEP);
            },
            '-': () => {
                glide(1 / STEP);
            },
            '0': reset,
            ArrowLeft: () => {
                glide(1, undefined, [step, 0]);
            },
            ArrowRight: () => {
                glide(1, undefined, [-step, 0]);
            },
            ArrowUp: () => {
                glide(1, undefined, [0, step]);
            },
            ArrowDown: () => {
                glide(1, undefined, [0, -step]);
            },
            Escape: () => {
                full = false;
            },
            /* eslint-enable @typescript-eslint/naming-convention -- the keys end here */
        };
        const move = Object.hasOwn(steps, event.key) ? steps[event.key] : undefined;
        if (!move || (event.key === 'Escape' && !full)) return;
        event.preventDefault();
        move();
    }

    /** Keeps the keyboard on the map while it fills the window: the page behind is out of sight. */
    function heldIn(event: KeyboardEvent): void {
        if (!room) return;
        const stops = [...room.querySelectorAll<HTMLElement | SVGElement>('a[href], button:not(:disabled)')];
        const first = stops[0];
        const last = stops.at(-1);
        const at = document.activeElement;
        if (room.contains(at) && at !== (event.shiftKey ? first : last)) return;
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
    }

    const key = $derived(
        entries(kindsInView(network, seen, shown), line === undefined ? { subject, outside, dotted } : { dotted }),
    );
    const links = $derived(cards.map(({ id, href, heading }) => ({ id, href, label: heading })));
    // The service the reader clicked, whose card is on the map, in the corner its line keeps farthest from.
    let high = $state(0);
    // On a narrow map the buttons lie along the foot, and a card laid on the map keeps above them.
    const part = $derived({ ...WHOLE, bottom: across <= 640 ? 64 / down : 0 });
    const corner = $derived(
        picked
            ? clearCorner(
                  network,
                  pin?.at ?? picked.id,
                  seen,
                  cardShare(across, down, high),
                  strong ? lit : undefined,
                  part,
              )
            : undefined,
    );
</script>

<svelte:window onkeydown={keyed} />

<!-- The outer box is what the card asks the width of. -->
<div
    class={['room', { full }]}
    bind:this={room}
    role={full ? 'dialog' : undefined}
    aria-modal={full ? true : undefined}
    aria-label={full ? alt : undefined}
>
    <div class="map">
        <div
            class={['stage', { dragging, framed: shape !== undefined }]}
            bind:this={stage}
            bind:clientWidth={wide}
            bind:clientHeight={tall}
            onpointerdown={pressed}
            onpointermove={slid}
            onpointerup={lifted}
            onpointercancel={lifted}
            role="presentation"
        >
            <div class={['sheet', { gliding }]} bind:this={sheet}>
                {#if wide > 0}<NetworkMap
                        {network}
                        {water}
                        {frame}
                        width={drawnWide}
                        labels={drawn.labels}
                        base={drawn.base}
                        seen={[pad * across, pad * down, (1 + pad) * across, (1 + pad) * down]}
                        {alt}
                        {links}
                        weight={drawn.weight}
                        lit={shown}
                        strong={heavy}
                        pins={pinsOf(marks)}
                        border={false}
                        picked={picked?.id}
                        onpick={(link: MapLink) => {
                            // A second click on a service puts its card away.
                            const all = [...cards, ...marks.flatMap((mark) => (mark.card ? [mark.card] : []))];
                            picked = picked?.id === link.id ? undefined : all.find((card) => card.id === link.id);
                            high = 0;
                        }}
                    />{/if}
            </div>
            <!-- At the middle of the left edge, clear of the corners, where a service's card lies. -->
            <div class="buttons">
                <button
                    type="button"
                    aria-label="Zoom in"
                    disabled={looking.scale <= CLOSEST * 1.001}
                    onclick={() => {
                        glide(STEP);
                    }}
                >
                    +
                </button>
                <button
                    type="button"
                    aria-label="Zoom out"
                    disabled={looking.scale >= whole.scale * 0.999}
                    onclick={() => {
                        glide(1 / STEP);
                    }}
                >
                    &minus;
                </button>
                <button
                    type="button"
                    aria-label={full ? 'Close full screen' : 'Full screen'}
                    onclick={() => (full = !full)}
                >
                    <!-- Four corners pointing outward, the usual sign for full screen, and a cross to leave it. -->
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                        {#if full}
                            <path d="M3 3l10 10M13 3L3 13" />
                        {:else}
                            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
                        {/if}
                    </svg>
                </button>
            </div>
        </div>
        {#if picked && corner}
            <MapCard
                bind:tall={high}
                card={picked}
                {corner}
                {part}
                over={full}
                onclose={() => {
                    picked = undefined;
                }}
            />
        {/if}
    </div>
    <MapKey entries={key} />
</div>

<style>
    .room {
        container-type: inline-size;
    }

    /* Over the whole window, above the page's header. */
    .room.full {
        position: fixed;
        inset: 0;
        z-index: 100;
        display: flex;
        flex-direction: column;
        background: var(--paper);
    }

    .map {
        position: relative;
    }

    .full .map {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-height: 0;
    }

    .stage {
        position: relative;

        /* As wide as the page gives it, and no taller than the window, so that the buttons stay in reach. */
        height: min(70cqw, 82svh);
        overflow: hidden;
        cursor: grab;
        user-select: none;
        background: var(--paper);
        border: 2px solid var(--green);
        border-radius: 4px;
    }

    /* In place of a page's still drawing: that drawing's shape, set from the script, and its border, the gold band
       and the green line inside it, at the sizes NetworkMap.svelte draws them on a drawing 1152 px wide. */
    .stage.framed {
        height: auto;
        border: 0;
        border-radius: 0;
    }

    .stage.framed::before,
    .stage.framed::after {
        content: '';
        position: absolute;
        z-index: 1;
        pointer-events: none;
    }

    .stage.framed::before {
        inset: 0;
        border: 1.04cqw solid var(--gold);
    }

    .stage.framed::after {
        inset: 1.3cqw;
        border: max(1px, 0.18cqw) solid var(--green);
    }

    /* Over the whole window the map has no border. */
    .full .stage.framed::before,
    .full .stage.framed::after {
        display: none;
    }

    .stage.dragging {
        cursor: grabbing;
    }

    /* A narrow map is taller than it is wide, as a phone is. */
    @container (width <= 40rem) {
        .stage {
            height: min(125cqw, 82svh);
        }
    }

    /* Filling the window, the map takes the touches the page would scroll and zoom by. */
    .full .stage,
    .full .stage.framed {
        flex: 1;
        height: auto;
        min-height: 0;
        touch-action: none;
        border: 0;
        border-radius: 0;
    }

    .sheet {
        position: absolute;
        inset: 0;
        transform-origin: 0 0;
    }

    .sheet.gliding {
        transition: transform 180ms ease-out;
    }

    @media (prefers-reduced-motion: reduce) {
        .sheet.gliding {
            transition: none;
        }
    }

    .buttons {
        position: absolute;
        top: 50%;
        left: var(--space-xs);
        display: grid;
        gap: var(--space-2xs);
        justify-items: start;
        transform: translateY(-50%);
    }

    @container (width <= 40rem) {
        /* There a service's card goes under the map, so the buttons take a corner, in a row. */
        .buttons {
            inset: auto var(--space-xs) var(--space-xs) auto;
            display: flex;
            transform: none;
        }
    }

    .framed .buttons {
        z-index: 2;
        left: calc(1.5cqw + var(--space-xs));
    }

    @container (width <= 40rem) {
        .framed .buttons {
            inset: auto calc(1.5cqw + var(--space-xs)) calc(1.5cqw + var(--space-xs)) auto;
        }
    }

    button {
        min-width: 2.5rem;
        height: 2.5rem;
        padding: 0 var(--space-xs);
        font-family: var(--display);
        font-size: var(--size-lead);
        line-height: 1;
        color: var(--green);
        cursor: pointer;
        background: var(--paper);
        border: 2px solid var(--green);
        border-radius: 4px;
    }

    button svg {
        display: block;
        width: 1rem;
        height: 1rem;
        margin: auto;
    }

    button path {
        fill: none;
        stroke: currentcolor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    button:disabled {
        cursor: default;
        opacity: 0.5;
    }

    /* On paper the map is a picture, with nothing to press. */
    @media print {
        .buttons {
            display: none;
        }
    }

    @media (hover: hover) {
        button:not(:disabled):hover {
            color: var(--brick);
            border-color: var(--brick);
        }
    }
</style>
