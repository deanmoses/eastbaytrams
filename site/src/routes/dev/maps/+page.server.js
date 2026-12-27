// The map data, read at build time from maps/network/, which builds and commits it. The pictures' frames and
// lettering are borrowed from the labels files the Python build draws from, so the two drawings can be compared.
import routes from '#maps/data/routes.geojson?raw';
import track from '#maps/data/track-1916.geojson?raw';
import water from '#maps/data/water.json';
import labels1932 from '#maps/labels.json';
import labels1916 from '#maps/labels-1916.json';

export function load() {
	return {
		water,
		pictures: [
			{ file: 'maps/network/data/track-1916.geojson', geometry: JSON.parse(track), labels: labels1916 },
			{ file: 'maps/network/data/routes.geojson', geometry: JSON.parse(routes), labels: labels1932 }
		]
	};
}
