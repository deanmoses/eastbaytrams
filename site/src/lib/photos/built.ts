// The old photographs, read once at build time from data/photos.json, with each page's lead from data/routes.json.
// site/CLAUDE.md says more, under "Photographs".
import file from '#data/photos.json';
import contents from '#data/routes.json';
import { photosOf } from '#lib/photos/photos.ts';
import type { PagePhotos } from '#lib/photos/types.ts';

/** The photographs taken where a route or line ran, by its permanent id. */
export const photographsOf = (line: string): PagePhotos =>
    photosOf(file, line, contents.routes.find((route) => route.id === line)?.photo);
