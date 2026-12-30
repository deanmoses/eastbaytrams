// The historic photographs a newsroom may want first: one for each of five towns, and the trestle before the houses came.
import { photograph } from '#lib/photos/built.ts';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        photos: [
            photograph('streetcars-and-a-key-train-on-shattuck-avenue'),
            photograph('streetcars-at-the-flatiron-corner-of-broadway-oakland'),
            photograph('trams-on-the-trestle-at-trestle-glen'),
            photograph('streetcar-on-park-street-alameda'),
            photograph('three-car-lines-meet-at-sixth-street-and-macdonald-avenue'),
            photograph('decorated-cars-outside-the-oakes-hotel'),
        ],
    });
