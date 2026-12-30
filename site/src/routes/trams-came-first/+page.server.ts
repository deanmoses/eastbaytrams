// The two historic photographs of the page: a tram beside a billboard for house lots, and trams over a valley with no houses.
import { photograph } from '#lib/photos/built.ts';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        billboard: photograph('car-720-below-a-north-cragmont-billboard'),
        trestle: photograph('trams-on-the-trestle-at-trestle-glen'),
    });
