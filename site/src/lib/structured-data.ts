// Structured data for a page's head: what tells a search engine the site's name and whose it is.

/**
 * The script element that holds a page's structured data, for `{@html}` inside `<svelte:head>`. A "<" in the data
 * is written as its escape, so nothing in it can end the element.
 */
export function structuredDataTag(data: object): string {
    return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', String.raw`\u003c`)}</script>`;
}
