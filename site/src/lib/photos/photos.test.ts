// Checks the photographs a page shows against the files they come from: run by `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { RouteContents } from '../routes/types.ts';
import { PHOTO_HOST, photosOf } from './photos.ts';
import type { PhotoFile } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, repo), 'utf8'));
const file = read('data/photos.json') as PhotoFile;
const contents = read('data/routes.json') as RouteContents;

test('a line shows the photographs taken on it that have copies', () => {
    const { lead, rest } = photosOf(file, 'key-10');
    const wanted = file.photos.filter((entry) => entry.lines?.includes('key-10') === true && entry.image !== undefined);
    assert.equal(lead, undefined);
    assert.ok(rest.length > 0);
    assert.equal(rest.length, wanted.length);
    for (const photo of rest) {
        assert.ok(photo.src.startsWith(`${PHOTO_HOST}/${photo.id}/`));
        assert.ok(photo.srcset.includes(photo.large));
    }
});

test('every lead picked in data/routes.json is a photograph of that line, and is not shown twice', () => {
    const picked = contents.routes.filter((route) => route.photo !== undefined);
    assert.ok(picked.length > 0);
    for (const route of picked) {
        const { lead, rest } = photosOf(file, route.id, route.photo);
        assert.equal(lead?.id, route.photo);
        assert.ok(rest.every((photo) => photo.id !== route.photo));
    }
});

test('a lead that was not taken on the line stops the build', () => {
    assert.throws(() => photosOf(file, 'key-10', 'streetcar-on-castro-street-hayward'));
});

test('a photograph under a license carries its credit, and one in the public domain carries none', () => {
    for (const entry of file.photos) {
        const [line] = entry.lines ?? [];
        if (line === undefined || entry.image === undefined) continue;
        const photo = photosOf(file, line).rest.find((candidate) => candidate.id === entry.id);
        assert.ok(photo);
        if (entry.rights.license === undefined) assert.equal(photo.license, undefined);
        else assert.equal(photo.license?.credit, entry.rights.credit);
    }
});

test('a line with no photograph shows none', () => {
    assert.deepEqual(photosOf(file, 'no-such-line'), { lead: undefined, rest: [] });
});
