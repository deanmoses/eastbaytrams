// A place's address file, as maps/addresses/ built it, at an address the lookup page fetches it from when a visitor
// chooses the place. Built ahead of time to a plain file, one for each place.
import { error } from '@sveltejs/kit';
import { addressText, places } from '#lib/lookup/built.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => places.map((place) => ({ file: place.file }));

export const GET: RequestHandler = ({ params }) => {
    const text = addressText(params.file);
    if (text === undefined) error(404, 'There is no address file at this address.');
    return new Response(text, { headers: { 'Content-Type': 'application/json' } });
};
