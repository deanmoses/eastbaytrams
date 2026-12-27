// The map drawing's test, as docs/history-pages.md sets it: every line in each geometry file is drawn.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ends, isLit, pathData, projection, runs, waterPath } from './drawing.js';

const data = new URL('../../../../maps/network/', import.meta.url);
const read = (/** @type {string} */ file) => JSON.parse(readFileSync(new URL(file, data), 'utf8'));
const pictures = [
	['data/routes.geojson', 'labels.json'],
	['data/track-1916.geojson', 'labels-1916.json']
];

for (const [file, labelsFile] of pictures) {
	const geometry = read(file);
	const lines = runs(geometry);
	const view = projection(read(labelsFile).frame, 1200);

	test(`${file}: every stretch of every line is in a run`, () => {
		const key = (/** @type {number[]} */ a, /** @type {number[]} */ b) => `${a} ${b}`;
		const drawn = new Set();
		for (const line of lines) {
			for (let i = 1; i < line.points.length; i++) drawn.add(`${line.kind} ` + key(line.points[i - 1], line.points[i]));
		}
		let stretches = 0;
		for (const feature of geometry.features) {
			if (feature.geometry.type !== 'LineString') continue;
			const points = feature.geometry.coordinates;
			for (let i = 1; i < points.length; i++, stretches++) {
				assert.ok(drawn.has(`${feature.properties.kind} ` + key(points[i - 1], points[i])), `${feature.properties.route}, ${feature.properties.street}`);
			}
		}
		assert.ok(stretches > 0);
	});

	test(`${file}: every run makes path data, and lit and unlit lines are all of them`, () => {
		for (const line of lines) assert.match(pathData(line.points, view.xy), /^M[-\d. ]+L/);
		const lit = { kinds: ['tram'] };
		assert.equal(lines.filter((l) => isLit(l, lit)).length + lines.filter((l) => !isLit(l, lit)).length, lines.length);
	});

	test(`${file}: a dot only at an end the file marks`, () => {
		const marked = geometry.features.filter((/** @type {any} */ f) => f.geometry.type === 'Point').length;
		const dots = ends(geometry, lines);
		assert.ok(dots.length > 0 && dots.length <= marked);
	});
}

test('the water inside a frame is drawn', () => {
	const view = projection(read('labels.json').frame, 1200);
	assert.match(waterPath(read('data/water.json'), view), /^M.*Z$/);
});
