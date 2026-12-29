// The street lookup page. What it needs before a visitor chooses a place: the places, the historic network and the water,
// what each service is called, and each line's page. The place's own streets come later, from the two
// addresses under this folder, and every other street after the answer, from streets.json.
import { places } from '#lib/lookup/built.ts';
import { network } from '#lib/map/built.ts';
import { records } from '#lib/rail/built.ts';
import { allCalled } from '#lib/rail/records.ts';
import { cards, pages } from '#lib/services/built.ts';
import landmarks from '#base/data/landmarks.json';
import water from '#maps/data/water.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    places: places.map(({ name, file }) => ({ name, file })),
    network,
    /** What to call each service, by its id: one with no page is named by this alone. */
    called: allCalled(records),
    water,
    /** Today's landmarks, all of them: the map can be moved to any. */
    landmarks,
    /** The card the map lays on itself when a line is clicked. */
    cards,
    /** What a row of the answer needs of each line's page. */
    pages: pages.map(({ id, slug, heading, span }) => ({ id, slug, heading, span })),
});
