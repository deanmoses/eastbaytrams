// What every page's data holds, from src/routes/+layout.server.ts, as PageHead.svelte reads it from `page.data`.
declare global {
    namespace App {
        interface PageData {
            /** The page's own share picture: its address from the site's root, and what it shows. */
            share?: { picture: string; alt: string } | undefined;
            /** The day the page's record last changed, as `2026-12-28`. */
            modified?: string | undefined;
            /** The day the page was first published, as `2026-12-28`. */
            published?: string | undefined;
        }
    }
}

export {};
