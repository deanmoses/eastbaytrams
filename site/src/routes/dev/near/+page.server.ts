// The street lookup page. What it needs before a visitor chooses a place: the places, the old network and the water,
// and each line's page. The place's own streets come later, from the two addresses under this folder.
import { places } from '#lib/lookup/built.ts';
import { cards, lines, pages } from '#lib/routes/built.ts';
import water from '#maps/data/water.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    places: places.map(({ name, file }) => ({ name, file })),
    network: lines,
    water,
    /** What a row of the answer needs of each line's page. */
    /** The card the map lays on itself when a line is clicked. */
    cards,
    pages: pages.map(({ id, slug, heading, span }) => ({ id, slug, heading, span })),
});
