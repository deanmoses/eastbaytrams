// The part of the site's build that borrows from the rest of the repo. It writes into static/built/, which git
// ignores except for the pictures render.py makes:
//
//   colors.css          every color in style/colors.tokens.json, as a CSS variable
//   Northbrae-*.woff2   the campaign typeface, from fonts/northbrae/fonts/
//   tram-*.svg          the tram drawings, from models/tram_car/drawings/
//
// vite.config.js runs it when the dev server starts and at the start of every build. render.py needs these files
// too: run `node assets.js` to write them without a build.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.dirname(here);
const out = path.join(here, 'static', 'built');

/**
 * Every color under a node of the tokens file, as [CSS variable name, hex].
 * @param {any} node
 * @param {string[]} names
 * @returns {string[][]}
 */
function colorVariables(node, names) {
	if ('$value' in node) return [['--' + names.join('-'), node.$value.hex]];
	return Object.entries(node)
		.filter(([, child]) => child && typeof child === 'object')
		.flatMap(([key, child]) => colorVariables(child, [...names, key]));
}

export function colorsCss() {
	const tokens = JSON.parse(readFileSync(path.join(repo, 'style', 'colors.tokens.json'), 'utf8'));
	return [
		'/* Built by site/assets.js from style/colors.tokens.json. Do not edit. */',
		':root {',
		...colorVariables(tokens.color, ['color']).map(([name, value]) => `  ${name}: ${value};`),
		'}',
		''
	].join('\n');
}

export function writeSharedAssets() {
	mkdirSync(out, { recursive: true });
	writeFileSync(path.join(out, 'colors.css'), colorsCss());
	const copies = [
		{ folder: path.join(repo, 'fonts', 'northbrae', 'fonts'), wanted: /\.woff2$/ },
		{ folder: path.join(repo, 'models', 'tram_car', 'drawings'), wanted: /^tram-.*\.svg$/ }
	];
	for (const { folder, wanted } of copies) {
		for (const name of readdirSync(folder).filter((name) => wanted.test(name))) {
			copyFileSync(path.join(folder, name), path.join(out, name));
		}
	}
}

/** The Vite plugin: write the files before anything reads static/. */
export function sharedAssets() {
	return { name: 'eastbaytrams-shared-assets', buildStart: writeSharedAssets, configureServer: writeSharedAssets };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	writeSharedAssets();
	console.log('wrote static/built/');
}
