// Today's streets and landmarks in and round a place, for the lookup page's map, fetched with the place's address
// file. Built ahead of time to a plain file, one for each place.
import { error } from '@sveltejs/kit';
import { baseOf, places } from '#lib/lookup/built.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => places.map((place) => ({ file: place.file }));

export const GET: RequestHandler = ({ params }) => {
    const base = baseOf(params.file);
    if (base === undefined) error(404, 'There is no place at this address.');
    return Response.json(base);
};
