---
paths:
    - 'site/src/lib/blocks/PageHead.svelte'
    - 'site/src/lib/head.ts'
    - 'site/src/lib/modified.ts'
    - 'site/src/lib/structured-data.ts'
    - 'site/src/lib/share/**'
    - 'site/src/routes/share/**'
    - 'site/src/routes/sitemap.xml/**'
    - 'site/check-heads.ts'
    - 'site/static/robots.txt'
---

# Search engines and shared links

What a search engine or a link preview reads of a page. The aim is to win searches such as "were there trams in Berkeley?", to be what an AI summary cites, and for a shared link to look good. `site/check-heads.ts` holds every built page to its rules on every build, and its header lists them. `site/CLAUDE.md` says what a new page needs, under "A new page".

- **A page's title is its heading,** word for word: a reader who clicks a search result or a tab lands on the same words. To win a search, word the heading for it, or answer in the description.
- **A title is never cut in code.** The check refuses a long one: shorten the title in the record.
- **Never write a build's date into the sitemap or a page.** A page's date is the day its record last changed, from git: a search engine trusts these dates only while they are true.
- **Structured data names no person.** An article's author is the campaign.
- **Keep each node of the structured data typed** by `schema-dts`, so the type check refuses what schema.org lacks. Read Google's current page for a type before adding one: it has retired several.
- **A trace's page is not a `QAPage` or an `FAQPage`,** though a question heads it. Google keeps the first for pages where readers send in the answers, and stopped showing results for the second in May 2026.
- **`/near` is a `WebApplication` with no rating.** Never make one up.
- **Add no `nosnippet` or `max-snippet`:** a snippet is what an AI summary cites. No `llms.txt`: Google reads none.
- **Look at a few pictures in `site/build/share/`** after changing how they are drawn.
- **Not done:** the site is not registered with Bing Webmaster Tools. That is the owner's to do: importing the site from Google Search Console needs no DNS record.
