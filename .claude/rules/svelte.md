---
paths:
    - 'site/src/**/*.svelte'
    - 'site/src/style.css'
---

# Svelte components and CSS

Rules for the site's components and its shared stylesheet. `site/CLAUDE.md` covers the rest of the site.

## Where styles go

- **`site/src/style.css` names no class.** Its one rule that is not for a plain element is for `[data-page]`, the wrapper in `site/src/app.html`. It styles plain elements, such as `body`, `h2`, `p`, `table` and `a`, and defines the short color names, such as `--green`, and the scales below. Every page loads it, so a class there would apply to anything on any page that happened to share the name. That happened once: a `.plate` rule for the masthead drew a second outline on the map's title plate.
- **A block's styles go in its component's `<style>`,** where Svelte keeps them to that component. A style used by one page only goes in that page's `<style>`.
- **A parent adjusts a block through a CSS variable,** not by reaching into it. The hero sets `--title-size` and `--squares-margin` for the lettering and squares inside it, and `--frame-max` for its frame.
- **Type sizes come from the scale** at the top of `site/src/style.css`, by name: `--size-small`, `--size-body`, `--size-lead` and `--size-heading` for text, `--size-roll` for the front page's roll of towns, and four more for the title lettering. The lint refuses a length in `font` or `font-size`. A new size goes in the scale first, with a name. Line heights and letter spacing have names there too, `--leading-*` and `--tracking-*`.
- **Spaces come from the scale too:** `--space-2xs` to `--space-2xl`, `--space-section` between sections, and `--gutter` at each side of the text. No lint enforces this. A space that belongs to one shape, such as the padding that leaves room for the hero's picture, stays a value in its component. Paragraph spacing is in `em`, so it follows the text's size.
- **Sizes are fluid, not stepped.** A size that changes with the window is a `clamp()` between a phone's value and a desk's, so the site has no list of breakpoints. A block that must change shape at a width asks its own width with `@container`, as the hero does, not the window's with `@media`.
- **A direct child of `main` is a column of text:** held to `--measure` wide and centered. One that should run wider, such as a map, sets `max-width` to `var(--measure-wide)` or `none` in its own component. A page whose text should all run wide sets `--measure` on its `main`, as `/dev/maps` does.
- **A page's title is inside its `main`,** never in a `<header>` before it: a reader who jumps to the main content must land on the `<h1>`. `Hero.svelte` and `Masthead.svelte` go first in `main` and undo its gutter themselves, to run the whole width of the page.
- **The double border is `Frame.svelte`,** and nothing else draws it, with one exception: `site/src/lib/map/NetworkMap.svelte` draws its own inside its SVG, in the drawing's units. That border shrinks with the map on a narrow screen and keeps its place against the lettering. A `Frame` round the map would stay one thickness at every size. Do not put a map with its border on inside a `Frame`. `site/src/lib/map/ZoomMap.svelte` draws the same border in CSS, at the same sizes, where it takes the place of a page's drawing, so that the border does not change as it does.
- **The build bundles the styles.** `site/src/routes/+layout.svelte` imports `site/src/built/colors.css` and `site/src/style.css`, and the build writes them as one minified file under `/app/immutable/`, named after its contents, beside the files of the components' styles. A page links whichever of those it uses. Nothing serves `/style.css` any more. The pages in `site/art/` read `site/src/built/colors.css` directly.
- **The stand-in for Northbrae** is the `Northbrae Fallback` face in `site/src/style.css`: Georgia Bold, resized so that a heading breaks into the same lines before and after the real font arrives. Its numbers were found by measuring the front page in both faces at seventeen widths, and 94.5% left the fewest lines breaking differently: 3 widths of 17, against 7 for plain Georgia. Measure again if Northbrae's letter widths change. A device with no Georgia, such as an Android phone, skips it.
- **Print.** `site/src/style.css` ends with the rules for paper: no ground color, headings kept with their text, and the address written after a link to another site. A block that draws with a background, a mask or a pale color sets `print-color-adjust: exact` in its own styles, because a printer drops backgrounds and darkens pale colors unless told not to. The squares, the hero's picture and the title's outline do. To look at a printout, print the dev server's page to PDF from Chrome.
- **Links start at the root.** `site/vite.config.ts` sets `paths.relative` to false, because `site/build/404.html` is shown at any depth. In a component, write an address with `asset()` or `resolve()` from `$app/paths`.
- **A hover's style goes in `@media (hover: hover)`,** which the lint checks: a touch screen leaves a hover on after the tap.
- **No `:global` without asking the owner.** The site has none. What two places share is a component, never a rule that reaches into another component's markup.
- **A font or picture a page loads goes through the build,** not `static/`, so that it gets an address named after its contents and a year's caching. `site/src/style.css` names the font files in `built/` by relative path. A file in `site/static/` keeps its name when it changes, so a browser asks for it again on every visit: that folder is for files other sites name by path, such as the icons and `og.png`.
- **A picture is an `<enhanced:img>`,** not an `<img>`. Keep the file in `site/src/lib/pictures/`, import it in the page with its widths, as `picture.webp?w=1536;1152;768;540&enhanced`, and hand it to the block that shows it, as the front page does for `Hero.svelte`. The build writes it at each width as AVIF and WebP. Give the element a `sizes` that says how wide it is drawn. Without the widths the build writes two sizes only. The historic photographs are the exception: their files are not in the repo, so `site/src/lib/blocks/Photographs.svelte` shows them as plain `<img>` elements from the campaign's photograph store, as `.claude/rules/site-history-pages.md` says.

## Writing a component

- **Look in `site/src/lib/blocks/` before writing a style.** What two pages share is a block there.
- **A component opens with an `@component` comment** on what it is for, and each prop that needs explaining has a `/** */`. Both show where the component is used.
- **Props are an `interface Props`,** read with `$props()`. Content goes in as a `Snippet`, as `Frame.svelte` takes its `children`. Data goes down as props.
- **Every component is in runes mode,** which `site/svelte-options.ts` sets: `export let` and `$:` are errors.
- **Import a component from its own file,** through `#lib/` from a page and by a relative path from a neighbor. No index file that re-exports.
- **A table's column header is `<th scope="col">` and its row header `<th scope="row">`,** holding the name alone. A date shown from the data goes through `DateInWords.svelte`.
- **A component's content is in the HTML the build writes.** It then runs in the browser as any Svelte component does. Code that needs the browser is behind `browser` from `$app/env`.
