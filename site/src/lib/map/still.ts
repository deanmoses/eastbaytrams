// The drawings made at build time, by the key of the page each is on. A page's +page.server.ts draws its map with
// stillMap() of still-map.ts, which keeps the markup here, and StillPickMap.svelte lays it in the page as the build
// writes it. In the browser this holds nothing: the drawing is already in the page, and no data for it is sent.
const drawn = new Map<string, string>();

/** Keeps a drawing's markup for the page that is about to be written. */
export function keep(key: string, markup: string): void {
    drawn.set(key, markup);
}

/** A drawing's markup, at build time. */
export function kept(key: string): string | undefined {
    return drawn.get(key);
}
