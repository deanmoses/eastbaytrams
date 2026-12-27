// The part of the site's build that borrows from the rest of the repo. Git ignores what it writes.
//
// Into src/built/, for the build to bundle:
//   colors.css          every color in style/colors.tokens.json, as a CSS variable
//   Northbrae-*.woff2   the campaign typeface, from fonts/northbrae/fonts/
//
// Into static/built/, to be published as they are, beside the pictures render.py makes:
//   tram-*.svg          the tram drawings, from models/tram_car/drawings/
//
// vite.config.ts runs it when the dev server starts and at the start of every build. render.py needs these files
// too: run `node assets.ts` to write them without a build.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const here = import.meta.dirname;
const repo = path.dirname(here);
const out = path.join(here, 'static', 'built');
const bundled = path.join(here, 'src', 'built');

/** Every color under a node of the tokens file, as [CSS variable name, hex]. A color is a node with a `$value`. */
function colorVariables(node: unknown, names: string[]): [name: string, hex: string][] {
    if (typeof node !== 'object' || node === null) return [];
    if ('$value' in node) {
        const value = node.$value;
        if (typeof value !== 'object' || value === null || !('hex' in value) || typeof value.hex !== 'string') {
            throw new Error(`The color ${names.join('.')} in style/colors.tokens.json has no hex.`);
        }
        return [[`--${names.join('-')}`, value.hex]];
    }
    return Object.entries(node).flatMap(([key, child]) => colorVariables(child, [...names, key]));
}

function colorsCss(): string {
    const tokens: unknown = JSON.parse(readFileSync(path.join(repo, 'style', 'colors.tokens.json'), 'utf8'));
    if (typeof tokens !== 'object' || tokens === null || !('color' in tokens)) {
        throw new Error('style/colors.tokens.json has no "color".');
    }
    return [
        '/* Built by site/assets.ts from style/colors.tokens.json. Do not edit. */',
        ':root {',
        ...colorVariables(tokens.color, ['color']).map(([name, value]) => `  ${name}: ${value};`),
        '}',
        '',
    ].join('\n');
}

function writeSharedAssets(): void {
    mkdirSync(out, { recursive: true });
    mkdirSync(bundled, { recursive: true });
    writeFileSync(path.join(bundled, 'colors.css'), colorsCss());
    const copies = [
        { folder: path.join(repo, 'fonts', 'northbrae', 'fonts'), wanted: /\.woff2$/v, into: bundled },
        { folder: path.join(repo, 'models', 'tram_car', 'drawings'), wanted: /^tram-.*\.svg$/v, into: out },
    ];
    for (const { folder, wanted, into } of copies) {
        for (const name of readdirSync(folder).filter((file) => wanted.test(file))) {
            copyFileSync(path.join(folder, name), path.join(into, name));
        }
    }
}

/** The Vite plugin: write the files before anything reads them. */
export function sharedAssets(): Plugin {
    return { name: 'eastbaytrams-shared-assets', buildStart: writeSharedAssets, configureServer: writeSharedAssets };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    writeSharedAssets();
    console.log('wrote static/built/ and src/built/');
}
