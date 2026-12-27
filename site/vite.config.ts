import { readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import adapterStatic from '@sveltejs/adapter-static';
import { enhancedImages } from '@sveltejs/enhanced-img';
import type { Adapter } from '@sveltejs/kit';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { sharedAssets } from './assets.ts';
import { compilerOptions } from './svelte-options.ts';

// Pages under src/routes/dev/ are for development: they show work the owner has not approved for the live site.
// Every build renders them, which proves they still build, and then leaves them out of build/. scripts/check.sh
// fails if one gets through. `npm run build:dev-pages` keeps them, to look at the built pages in build/.
const keepDevPages = process.env['DEV_PAGES'] === '1';

// The Claude app's launcher hands the dev server a free port in PORT, so sessions in different worktrees can each
// run one. Started by hand, it takes 5183 or the next free port.
const givenPort = Number(process.env['PORT']) || undefined;

/** adapter-static, which writes every page to a plain file in build/, minus the development pages. */
function adapter(): Adapter {
    const inner = adapterStatic({ pages: 'build', assets: 'build', strict: true });
    return {
        ...inner,
        async adapt(builder) {
            await inner.adapt(builder);
            if (!keepDevPages) {
                rmSync(path.resolve('build', 'dev'), { recursive: true, force: true });
                rmSync(path.resolve('build', 'dev.html'), { force: true });
            }
            // SvelteKit writes its JavaScript whenever any page might run in the browser, and a development page
            // does, in the dev server. If no page that was built loads it, it is not published.
            const pages = readdirSync('build', { recursive: true, encoding: 'utf8' }).filter((file) =>
                file.endsWith('.html'),
            );
            const isLoaded = pages.some((file) =>
                readFileSync(path.join('build', file), 'utf8').includes('_app/immutable/entry/'),
            );
            if (!isLoaded) {
                for (const unused of ['immutable/entry', 'immutable/chunks', 'immutable/nodes', 'version.json']) {
                    rmSync(path.resolve('build', '_app', unused), { recursive: true, force: true });
                }
            }
        },
    };
}

export default defineConfig({
    plugins: [
        sharedAssets(),
        // Writes a picture imported with `?enhanced` at several widths and in newer formats. It must come before
        // SvelteKit.
        enhancedImages(),
        sveltekit({
            compilerOptions,
            adapter: adapter(),
            // Links start at the root, not at the page, because 404.html is shown at any depth.
            paths: { relative: false },
        }),
    ],
    resolve: {
        // What the site reads from the rest of the repo and never writes: the map data that maps/network/ builds
        // and commits, the buses that maps/buses/ matches to the old lines, the bay shore of the tram era that
        // maps/shoreline/ builds, and the route pages' content.
        alias: {
            '#maps': path.resolve('../maps/network'),
            '#buses': path.resolve('../maps/buses'),
            '#shore': path.resolve('../maps/shoreline'),
            '#data': path.resolve('../data'),
        },
    },
    server: {
        port: givenPort ?? 5183,
        strictPort: givenPort !== undefined,
        fs: { allow: ['../maps/network', '../maps/buses', '../maps/shoreline', '../data'] },
    },
});
