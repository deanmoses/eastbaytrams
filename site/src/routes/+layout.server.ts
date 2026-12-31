// What every page's head needs that only the build can know: the page's share picture, which
// src/lib/share/built.ts lists, and the days it was first published and its record last changed. PageHead.svelte reads both.
import { modified, published } from '#lib/modified.ts';
import { pictureOf, shares } from '#lib/share/built.ts';
import { curled } from '#lib/quotes.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ url }) => {
    const share = shares.find((one) => one.page === url.pathname);
    return curled({
        /** The page's own share picture, where it has one: its address from the site's root, and what it shows. */
        share: share === undefined ? undefined : { picture: pictureOf(share.page), alt: share.alt },
        modified: modified[url.pathname],
        published: published[url.pathname],
    });
};
