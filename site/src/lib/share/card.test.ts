import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import opentype from 'opentype.js';
import { drawable, fitted, framed } from './card.ts';

const font = opentype.parse(
    readFileSync(path.resolve(import.meta.dirname, '../../../../fonts/northbrae/fonts/Northbrae-Bold.otf')),
);

test('a long title is set smaller and on more lines, and every line fits the column', () => {
    const short = fitted(font, 'The Key System', 450, 410);
    const long = fitted(font, 'Why does Oakland’s old 16th Street station have platforms upstairs?', 450, 410);
    assert.ok(long.size < short.size);
    assert.ok(long.lines.length > short.lines.length);
    for (const line of long.lines) assert.ok(font.getAdvanceWidth(line, long.size) <= 450, line);
    assert.equal(long.lines.join(' '), 'Why does Oakland’s old 16th Street station have platforms upstairs?');
});

test('the font can draw the quotation marks and the dash a title uses, and says so of a letter it lacks', () => {
    assert.ok(drawable(font, 'What is the “Streetcars in El Cerrito” marker? It’s 1905–1948'));
    assert.ok(!drawable(font, '路面電車'));
});

test('a frame is grown to the shape of its box about its own middle', () => {
    const [west, south, east, north] = framed([-122.3, 37.8, -122.2, 37.9], 614, 602);
    assert.ok(west < -122.3 && east > -122.2 && south < 37.8 && north > 37.9);
    assert.ok(Math.abs((west + east) / 2 + 122.25) < 1e-9);
    const squash = Math.cos((37.85 * Math.PI) / 180);
    assert.ok(Math.abs(((east - west) * squash) / (north - south) - 614 / 602) < 1e-6);
});
