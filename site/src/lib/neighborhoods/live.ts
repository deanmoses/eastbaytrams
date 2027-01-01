// Whether the neighborhoods' pages are published. Were this false the pages would be built at their addresses with
// nothing leading to them: not in the menu, on the history's front door or in the sitemap, asking search engines not
// to list them, and a `neighborhood:` link in a record's copy refused. It reads no file, so a check and a test may
// read it too. It is typed as a boolean, not as `true`, so that the code that asks it is checked for both answers.
export const NEIGHBORHOODS_LIVE = true as boolean;
