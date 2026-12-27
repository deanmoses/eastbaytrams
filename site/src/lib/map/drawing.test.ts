// The map drawing's test, as docs/history-pages.md sets it: every line in each geometry file is drawn.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ends, isLine, isLit, pathData, projection, runs, stretches, waterPath } from './drawing.ts';
import type { Geometry, Kind, Lit, Picture, Point, Water } from './types.ts';

const data = new URL('../../../../maps/network/', import.meta.url);
/** A file of maps/network/. src/lib/map/types.ts says which file has which type. */
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, data), 'utf8'));
const pictures = [
    ['data/routes.geojson', 'labels.json'],
    ['data/track-1916.geojson', 'labels-1916.json'],
] as const;

const stretch = (kind: Kind, from: Point, to: Point): string => `${kind} ${from.join(',')} ${to.join(',')}`;

for (const [file, labelsFile] of pictures) {
    const geometry = read(file) as Geometry;
    const lines = runs(geometry);
    const view = projection((read(labelsFile) as Picture).frame, 1200);

    test(`${file}: every stretch of every line is in a run`, () => {
        const drawn = new Set<string>();
        for (const line of lines) {
            for (const [from, to] of stretches(line.points)) drawn.add(stretch(line.kind, from, to));
        }
        let count = 0;
        for (const feature of geometry.features) {
            if (!isLine(feature)) continue;
            const { kind, route, street } = feature.properties;
            for (const [from, to] of stretches(feature.geometry.coordinates)) {
                assert.ok(drawn.has(stretch(kind, from, to)), `${route}, ${street}`);
                count++;
            }
        }
        assert.ok(count > 0);
    });

    test(`${file}: every run makes path data, and lit and unlit lines are all of them`, () => {
        for (const line of lines) assert.match(pathData(line.points, view.xy), /^M[-\d. ]+L/);
        const lit: Lit = { kinds: ['tram'] };
        assert.equal(
            lines.filter((line) => isLit(line, lit)).length + lines.filter((line) => !isLit(line, lit)).length,
            lines.length,
        );
    });

    test(`${file}: a dot only at an end the file marks`, () => {
        const marked = geometry.features.filter((feature) => !isLine(feature)).length;
        const dots = ends(geometry, lines);
        assert.ok(dots.length > 0 && dots.length <= marked);
    });
}

test('the water inside a frame is drawn', () => {
    const view = projection((read('labels.json') as Picture).frame, 1200);
    assert.match(waterPath(read('data/water.json') as Water[], view), /^M.*Z$/);
});
