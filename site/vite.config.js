import { readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { sharedAssets } from './assets.js';

// Pages under src/routes/dev/ are for development: they show work the owner has not approved for the live site.
// Every build renders them, which proves they still build, and then leaves them out of build/. scripts/check.sh
// fails if one gets through. `npm run build:dev-pages` keeps them, to look at the built pages in build/.
const keepDevPages = process.env.DEV_PAGES === '1';

/** adapter-static, which writes every page to a plain file in build/, minus the development pages. */
function adapter() {
	const inner = adapterStatic({ pages: 'build', assets: 'build', strict: true });
	return {
		...inner,
		/** @param {import('@sveltejs/kit').Builder} builder */
		async adapt(builder) {
			await inner.adapt(builder);
			if (!keepDevPages) {
				rmSync(path.resolve('build', 'dev'), { recursive: true, force: true });
				rmSync(path.resolve('build', 'dev.html'), { force: true });
			}
			// SvelteKit writes its JavaScript whenever any page might run in the browser, and a development page
			// does, in the dev server. If no page that was built loads it, it is not published.
			const pages = readdirSync('build', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
			if (!pages.some((file) => readFileSync(path.join('build', file), 'utf8').includes('_app/immutable/entry/'))) {
				for (const unused of ['immutable/entry', 'immutable/chunks', 'immutable/nodes', 'version.json']) {
					rmSync(path.resolve('build', '_app', unused), { recursive: true, force: true });
				}
			}
		}
	};
}

export default defineConfig({
	plugins: [
		sharedAssets(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter(),
			// Links start at the root, not at the page, because 404.html is shown at any depth.
			paths: { relative: false }
		})
	],
	resolve: {
		// The map data, built and committed by maps/network/. The site only reads it.
		alias: { '#maps': path.resolve('../maps/network') }
	},
	server: {
		// The Claude app's launcher hands the dev server a free port in PORT, so sessions in different worktrees
		// can each run one. Started by hand, it takes 5183 or the next free port.
		port: Number(process.env.PORT) || 5183,
		strictPort: Boolean(process.env.PORT),
		fs: { allow: ['../maps/network'] }
	}
});
