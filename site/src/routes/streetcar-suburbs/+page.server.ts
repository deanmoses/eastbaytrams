// The historic photograph of the page: a tram on a street of shops and flats.
import { photograph } from '#lib/photos/built.ts';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        street: photograph('streetcar-on-an-east-bay-street-lined'),
    });
