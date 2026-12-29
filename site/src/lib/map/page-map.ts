// The map every page of the historic network draws: the whole network over today's shore, and each service that has a
// page a link with a card. The streets, the landmarks and the lettering come with the scale, from zoom.ts. A page gives its frame, and stillMap() of
// still-map.ts draws it.
import water from '#maps/data/water.json';
import type { Frame, Label, MapData } from '#lib/map/types.ts';
import { network } from '#lib/map/built.ts';
import { cards } from '#lib/services/built.ts';

interface Own {
    /** The page's own lettering, set level, such as a place's name: the streets and the lines are named for it. */
    labels?: Label[];
    /** The id of a service to make no link of: the one the page is about. */
    without?: string;
}

/** A page's map in a frame. With no frame there is no map. */
export function pageMap(frame: Frame, own?: Own): MapData;
export function pageMap(frame: Frame | undefined, own?: Own): MapData | undefined;
export function pageMap(frame: Frame | undefined, { labels = [], without }: Own = {}): MapData | undefined {
    if (frame === undefined) return undefined;
    return {
        network,
        water,
        frame,
        labels,
        cards: without === undefined ? cards : cards.filter((card) => card.id !== without),
    };
}
