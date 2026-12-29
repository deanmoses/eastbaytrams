// The launch switch, on since 29 December 2026. While it is false, a build publishes the front page and the 404 page alone: it renders every
// other page, which proves they still build, and leaves them out of build/ and out of the sitemap. Set it to true,
// in a commit that changes nothing else, and the next push publishes every page outside src/routes/dev/.
// vite.config.ts and scripts/check.sh read it, and site/CLAUDE.md says more, under "The launch switch". Only the
// owner says when. It is `as boolean` so that the lint reads the code that asks it the same way on and off.
export const LAUNCHED = true as boolean;
