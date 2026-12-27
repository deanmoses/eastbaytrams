import { dev } from '$app/env';

// In the dev server this page also runs in the browser, to show that the map component draws there as it does at
// build time. A build ships it no JavaScript, like every other page.
export const csr = dev;
