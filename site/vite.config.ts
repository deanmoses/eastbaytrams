import { rmSync } from 'node:fs';
import path from 'node:path';
import adapterStatic from '@sveltejs/adapter-static';
import { enhancedImages } from '@sveltejs/enhanced-img';
import type { Adapter } from '@sveltejs/kit';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { sharedAssets } from './assets.ts';
import { faultsOf } from './check-heads.ts';
import { compilerOptions } from './svelte-options.ts';

// A build renders every page and then leaves out of build/ the pages under src/routes/dev/: those are the owner's
// tools. scripts/check.sh fails if one gets through. `npm run build:dev-pages` keeps them too. Never publish that
// build.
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
            // Every page's head is checked while every page is still there.
            const faults = await faultsOf('build');
            if (faults.length > 0) {
                throw new Error(`What search engines and link previews read is wrong:\n${faults.join('\n')}`);
            }

            if (keepDevPages) {
                return;
            }

            rmSync(path.resolve('build', 'dev'), { recursive: true, force: true });
            rmSync(path.resolve('build', 'dev.html'), { force: true });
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
            // Not SvelteKit's own `_app`: a browser may still hold a "not found" for a file there, kept for a year.
            // static/_headers says how that came about.
            appDir: 'app',
            // Links start at the root, not at the page, because 404.html is shown at any depth.
            paths: { relative: false },
            // What a page may load and run: this site's own files, and Cloudflare's Web Analytics beacon, which
            // Cloudflare adds to each page as it serves it. static/_headers bans framing, which this cannot.
            csp: {
                mode: 'auto',
                directives: {
                    'default-src': ['none'],
                    'script-src': ['self', 'https://static.cloudflareinsights.com'],
                    'style-src': ['self'],
                    'style-src-attr': ['unsafe-inline'],
                    // The historic photographs come from the campaign's own store, which photos/CLAUDE.md describes.
                    'img-src': ['self', 'data:', 'https://photos.eastbaytrams.org'],
                    'font-src': ['self'],
                    'connect-src': ['self', 'https://cloudflareinsights.com'],
                    'base-uri': ['none'],
                    'form-action': ['self'],
                },
            },
        }),
    ],
    resolve: {
        // What the site reads from the rest of the repo and never writes: the map data that maps/network/ builds
        // and commits, the buses that maps/buses/ matches to the historic lines, today's streets and landmarks that maps/base/ builds, the address files that maps/addresses/ builds, the
        // records under data/, and what photos/publish.py stored of each photograph.
        alias: {
            '#maps': path.resolve('../maps/network'),
            '#buses': path.resolve('../maps/buses'),
            '#base': path.resolve('../maps/base'),
            '#addresses': path.resolve('../maps/addresses'),
            '#data': path.resolve('../data'),
            '#photos': path.resolve('../photos'),
        },
    },
    server: {
        port: givenPort ?? 5183,
        strictPort: givenPort !== undefined,
        fs: {
            allow: [
                '../maps/network',
                '../maps/buses',
                '../maps/base',
                '../maps/addresses',
                '../data',
                '../photos',
                '../models/tram_car/drawings',
            ],
        },
    },
});
