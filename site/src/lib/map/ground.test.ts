import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cssColor, groundLayers, groundSvg, hexColor } from './ground.ts';

const shapes = {
    built: 'M0 0L1 1Z',
    green: 'M0 0L2 2Z',
    water: 'M0 0L3 3Z',
    piers: 'M0 0L4 4Z',
    streets: [
        { class: 'minor' as const, d: 'M0 0L5 5' },
        { class: 'freeway' as const, d: 'M0 0L6 6' },
        { class: 'major' as const, d: 'M0 0L7 7' },
    ],
};

test('the water lies over the green and the built ground, and the streets over all, on every kind of map', () => {
    const order = ['built', 'green', 'water', 'piers', 'minor', 'freeway', 'major'];
    for (const medium of ['page', 'check'] as const) {
        assert.deepEqual(
            groundLayers(shapes, medium, cssColor).map((layer) => layer.shape),
            order,
        );
    }
    // A share picture is too small for the minor streets.
    assert.deepEqual(
        groundLayers(shapes, 'card', cssColor).map((layer) => layer.shape),
        order.filter((shape) => shape !== 'minor'),
    );
});

test('a shape that is empty or left out is not drawn, and a weight widens the streets alone', () => {
    const layers = groundLayers({ water: shapes.water, green: '', streets: shapes.streets }, 'page', cssColor, 2);
    assert.deepEqual(
        layers.map((layer) => [layer.shape, layer.width]),
        [
            ['water', 1.5],
            ['minor', 1.6],
            ['freeway', 10],
            ['major', 3.6],
        ],
    );
});

test('a pale color is a CSS mix on a page and the same mix as a hex value on a share picture', () => {
    const hex = hexColor((token) => (token === 'lettering-paper' ? '#ffffff' : '#000000'));
    const [built] = groundLayers({ built: shapes.built }, 'card', hex);
    // 28% of black in white.
    assert.equal(built?.fill, '#b8b8b8');
    const [onPage] = groundLayers({ built: shapes.built }, 'page', cssColor);
    assert.equal(
        onPage?.fill,
        'color-mix(in srgb, var(--color-lettering-outline-khaki) 28%, var(--color-lettering-paper))',
    );
    assert.match(groundSvg(groundLayers(shapes, 'card', hex)), /^<path d="M0 0L1 1Z" fill="#b8b8b8"/v);
});
