// A page's share picture, at /share/<the page's path>.jpg: what a link to the page shows in a preview. The build
// draws one for every page listed in src/lib/share/built.ts and writes it to a plain file.
import { error } from '@sveltejs/kit';
import { drawn, pictureOf, shares } from '#lib/share/built.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
    shares.map((share) => ({ card: pictureOf(share.page).slice('/share/'.length) }));

export const GET: RequestHandler = async ({ params }) => {
    const share = shares.find((one) => pictureOf(one.page) === `/share/${params.card}`);
    if (share === undefined) error(404, 'There is no share picture at this address.');
    return new Response(new Uint8Array(await drawn(share)), { headers: { 'Content-Type': 'image/jpeg' } });
};
