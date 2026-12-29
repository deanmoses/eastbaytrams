// The map every page of the historic network draws: the whole network over today's shore, streets and landmarks, the
// towns named, and each service that has a page a link with a card. A page gives its frame, and stillMap() of
// still-map.ts draws it.
import water from '#maps/data/water.json';
import { baseFor } from '#lib/map/base.ts';
import type { Frame, Label, MapData } from '#lib/map/types.ts';
import { network } from '#lib/map/built.ts';
import { cards } from '#lib/services/built.ts';
import { townNames } from './towns.ts';

interface Own {
    /** The page's own lettering, such as its street names. */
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
        base: baseFor(frame),
        // The towns first, so that they are set before the streets that give way to them.
        labels: [...townNames(frame), ...labels],
        cards: without === undefined ? cards : cards.filter((card) => card.id !== without),
    };
}
