// Draws a page's map once, at build time, as finished markup, so that the page holds the drawing and none of the
// data it was drawn from. Call it from a +page.server.ts only: it reads the whole network.
import { render } from 'svelte/server';
import { entries, kindsInView } from './key.ts';
import type { Entry } from './key.ts';
import NetworkMap from './NetworkMap.svelte';
import { keep } from './still.ts';
import type { Card, MapData, Point, Selection } from './types.ts';

/** What the browser is given of a map drawn at build time: where its markup is kept, its key and its cards. */
export interface StillMap {
    /** Names the drawing among those of one build: the page's path. */
    key: string;
    cards: Card[];
    entries: Entry[];
    /** The lit lines are the page's subject, drawn heavier: a card keeps off them where it can. */
    strong: boolean;
}

interface Own {
    lit?: Selection | undefined;
    strong?: boolean;
    alt: string;
    marks?: Point[];
    subject?: string;
    outside?: string;
}

/** Draws a map and keeps its markup for StillPickMap.svelte. With no map there is none. */
export function stillMap(key: string, map: MapData, own: Own): StillMap;
export function stillMap(key: string, map: MapData | undefined, own: Own): StillMap | undefined;
export function stillMap(key: string, map: MapData | undefined, own: Own): StillMap | undefined {
    if (map === undefined) return undefined;
    const { network, water, frame, base, labels, cards } = map;
    const { lit, strong = false, alt, marks = [], subject, outside } = own;
    const links = cards.map(({ id, href, heading }) => ({ id, href, label: heading }));
    const { body } = render(NetworkMap, {
        props: { network, water, frame, lit, strong, labels, base, alt, links, marks, still: true },
        // The drawing's ids must not be those of the page it goes into.
        idPrefix: `map-${key.replaceAll(/[^a-z0-9]+/gv, '-')}`,
    });
    keep(key, body);
    return { key, cards, strong, entries: entries(kindsInView(network, frame, lit), { subject, outside }) };
}
