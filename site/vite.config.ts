import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import adapterStatic from '@sveltejs/adapter-static';
import { enhancedImages } from '@sveltejs/enhanced-img';
import type { Adapter } from '@sveltejs/kit';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { sharedAssets } from './assets.ts';
import { faultsOf } from './check-heads.ts';
import { LAUNCHED } from './launch.ts';
import { compilerOptions } from './svelte-options.ts';

// The launch switch, launch.ts, decides what a build publishes. Every build renders every page, which proves they
// all still build. Before the launch the adapter below then leaves in build/ only the front page, the 404 page, the
// sitemap and the files they load, and the sitemap lists the front page alone. After it, only the pages under
// src/routes/dev/ are left out: those are the owner's tools. scripts/check.sh fails if a page gets through.
// `npm run build:launched` builds the launched site whatever the switch says, to look at before the launch, and
// `npm run build:dev-pages` keeps the development pages too. Never publish either.
const launched = process.env['LAUNCH'] === '1' ? true : LAUNCHED;
const keepDevPages = process.env['DEV_PAGES'] === '1';

// The Claude app's launcher hands the dev server a free port in PORT, so sessions in different worktrees can each
// run one. Started by hand, it takes 5183 or the next free port.
const givenPort = Number(process.env['PORT']) || undefined;

/**
 * What the build writes at the top of build/ for the front page and the 404 page, beside the files of static/.
 * __data.json is the front page's data: a browser that still holds the site's older scripts fetches it from the 404 page.
 */
const BEFORE_LAUNCH = ['index.html', '__data.json', '404.html', 'sitemap.xml', 'app'];

/** adapter-static, which writes every page to a plain file in build/, minus the pages that are not published. */
function adapter(): Adapter {
    const inner = adapterStatic({ pages: 'build', assets: 'build', strict: true });
    return {
        ...inner,
        async adapt(builder) {
            await inner.adapt(builder);
            // Every page's head is checked while every page is still there, launched or not.
            const faults = await faultsOf('build', launched);
            if (faults.length > 0) {
                throw new Error(`What search engines and link previews read is wrong:\n${faults.join('\n')}`);
            }

            if (!keepDevPages) {
                rmSync(path.resolve('build', 'dev'), { recursive: true, force: true });
                rmSync(path.resolve('build', 'dev.html'), { force: true });
            }

            if (launched) {
                return;
            }

            const kept = new Set([...BEFORE_LAUNCH, ...readdirSync('static')]);
            for (const entry of readdirSync('build')) {
                if (!kept.has(entry)) {
                    rmSync(path.resolve('build', entry), { recursive: true, force: true });
                }
            }
        },
    };
}

export default defineConfig(({ command }) => ({
    // What src/lib/launch.ts reads. The dev server shows the whole site.
    define: { 'import.meta.env.launched': JSON.stringify(launched || command === 'serve') },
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
                    // The old photographs come from the campaign's own store, which photos/CLAUDE.md describes.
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
        // and commits, the buses that maps/buses/ matches to the old lines, today's streets and landmarks that maps/base/ builds, the address files that maps/addresses/ builds, the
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
}));
