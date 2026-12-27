// Every page is built ahead of time to a plain file, so the Worker that serves the site needs no code.
export const prerender = true;

// Pages ship no JavaScript unless a page asks for it. One that does sets `csr = true` in its own +page.ts, and
// must first widen the content security policy in static/_headers, which blocks every script of the site's own.
export const csr = false;
