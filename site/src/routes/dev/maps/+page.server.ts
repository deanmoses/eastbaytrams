// The map data, read at build time from maps/network/, which builds and commits it. The pictures' frames and
// lettering are borrowed from the labels files the Python build draws from, so the two drawings can be compared.
import routes from '#maps/data/routes.geojson?raw';
import track from '#maps/data/track-1916.geojson?raw';
import water from '#maps/data/water.json';
import labels1916 from '#maps/labels-1916.json';
import labels1932 from '#maps/labels.json';
import type { Geometry } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

/** A geometry file's contents. Nothing checks its shape here: it is the repo's own file, and the test reads it. */
const geometry = (text: string): Geometry => JSON.parse(text) as Geometry;

export const load: PageServerLoad = () => ({
    water,
    track: { file: 'maps/network/data/track-1916.geojson', geometry: geometry(track), labels: labels1916 },
    routes: { file: 'maps/network/data/routes.geojson', geometry: geometry(routes), labels: labels1932 },
});
