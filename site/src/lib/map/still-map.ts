// Draws a page's map once, at build time, as finished markup, so that the page holds the drawing and none of the
// data it was drawn from. Call it from a +page.server.ts only: it reads the whole network.
import { render } from 'svelte/server';
import landmarks from '#base/data/landmarks.json';
import streets from '#base/data/streets.json';
import { records } from '#lib/rail/built.ts';
import { allCalled } from '#lib/rail/records.ts';
import { entries, kindsInView } from './key.ts';
import type { Entry } from './key.ts';
import NetworkMap from './NetworkMap.svelte';
import { keep } from './still.ts';
import { projection } from './drawing.ts';
import { townNames } from './towns.ts';
import type { Card, Frame, Label, MapData, Selection } from './types.ts';
import { pinsOf, scaleOf, sheetOf } from './zoom.ts';
import type { Mark } from './zoom.ts';

// The drawing's width in px, the widest a page shows a map (`--measure-wide` of style.css): the map a reader moves
// draws the same there.
const WIDTH = 1152;
const called = allCalled(records);

/** What the browser is given of a map drawn at build time: where its markup is kept, its key and its cards. */
export interface StillMap {
    /** Names the drawing among those of one build: the page's path. */
    key: string;
    cards: Card[];
    entries: Entry[];
    /** The lit lines are the page's subject, drawn heavier: a card keeps off them where it can. */
    strong: boolean;
    /** What the map a reader can move is told, to open as this drawing: ZoomMap.svelte's own props. */
    live: {
        open: Frame;
        /** The drawing's width over its height. */
        shape: number;
        alt: string;
        lit?: Selection | undefined;
        marks: Mark[];
        subject?: string | undefined;
        outside?: string | undefined;
        dotted?: string | undefined;
        /** The page's own level lettering, without the towns' names, which that map sets itself. */
        labels: Label[];
    };
}

interface Own {
    lit?: Selection | undefined;
    strong?: boolean;
    alt: string;
    /** Places to dot: one with a name is the page's own, lettered under its dot. */
    marks?: Mark[];
    subject?: string;
    outside?: string;
    /** What the marks with no name, the map's dots, are called in the key. */
    dotted?: string;
}

/** Draws a map and keeps its markup for StillPickMap.svelte. With no map there is none. */
export function stillMap(key: string, map: MapData, own: Own): StillMap;
export function stillMap(key: string, map: MapData | undefined, own: Own): StillMap | undefined;
export function stillMap(key: string, map: MapData | undefined, own: Own): StillMap | undefined {
    if (map === undefined) return undefined;
    const { network, water, frame, cards } = map;
    const { lit, strong = false, alt, marks = [], subject, outside, dotted } = own;
    const links = cards.map(({ id, href, heading }) => ({ id, href, label: heading }));
    // The towns first, so that they are set before the streets that give way to them.
    const given = [...townNames(frame), ...map.labels];
    const sheet = sheetOf(
        { network, streets, landmarks, called, given, marks, lit, strong },
        frame,
        WIDTH,
        scaleOf(frame, WIDTH),
    );
    const { body } = render(NetworkMap, {
        props: {
            network,
            water,
            frame,
            width: WIDTH,
            lit,
            strong,
            labels: sheet.labels,
            base: sheet.base,
            weight: sheet.weight,
            alt,
            links,
            pins: pinsOf(marks),
        },
        // The drawing's ids must not be those of the page it goes into.
        idPrefix: `map-${key.replaceAll(/[^a-z0-9]+/gv, '-')}`,
    });
    keep(key, body);
    const view = projection(frame, WIDTH);
    return {
        key,
        cards,
        strong,
        entries: entries(kindsInView(network, frame, lit), { subject, outside, dotted }),
        live: {
            open: frame,
            shape: view.width / view.height,
            alt,
            lit,
            marks,
            subject,
            outside,
            dotted,
            labels: map.labels,
        },
    };
}
