# History pages and features

What the history half of the website is for, and what it could still have. The rules for what is built are in `.claude/rules/site-history-pages.md`.

## Goals

The overall goal is to build interest in and support for East Bay Trams. Methods within that:

- **Provide content for us to share,** in posts and in paid content, which brings visitors to these pages.
- **Let people share.** When someone sees something worth posting, sharing it is easy.
- **Give journalists a story,** with data to play with.
- **See what grabs attention.** Each page has copy and artwork made for its subject, so the count of readers says which subjects draw them.
- **Win the searches.** When people ask "were there trams in town X?" or "what happened to the trains in town X?", ours is the top result, or the one that AI summaries cite.
- **In time, build a community** around a town, a neighborhood or a historic line, where people post and add photos.

## Principles

- **Keep the pitch on the network.** A service's page must not become "bring back the 6", which is the single-line debate the campaign wants to avoid. Every service page shows its service lit up within the whole network, and the band across the top of every history page, `site/src/lib/blocks/Invite.svelte`, asks for trams in the East Bay and never for one line.
- **Every state has its own URL,** of a lookup or of the map, so it can be shared and linked to.
- **Dense links.** Service to town to neighborhood to street. That web of links is what makes the collection feel like a network, and it helps with search too.
- **Driven by data.** Facts and prose are in records, not in the pages.
- **Everything reads without JavaScript,** since search engines want it so.

## Not built

- **Network over time.** Grab a year slider and watch the lines grow and shrink, in Berkeley, in Oakland or over the whole East Bay.
- **Neighborhood pages,** for those the trams built: Elmwood, Rockridge, Temescal and others.
- **Then-and-now pairs of photographs,** which are very shareable.
- **Photographs on the map.**
- **A page on Berkeley's proposed ferry terminal,** for someone searching for news of it, with the ferries that ran there before. `docs/research/bay-area-history.md` says what not to claim of trams and those ferries.
- **A redirect to a service's page from each other name it had,** worked out from the `names` of its record. A name that fits two services, as G does, gets a small page that links to both.
- **The data set on sites that host public data sets.**

## To answer

- When a tram route ended its life as a transbay line, as the 31 did as the K, which page is the main one?
- What should the Southern Pacific's page be named for? "Red trains" is a name from after they stopped: The Western Railroader has "red cars" in May 1942 and "The Big Red Cars" in May 1956, and local histories of today have "Red Trains". No source of the years they ran, 1911 to 1941, was found to call them that. "East Bay Electric Lines" is not shown to be the railroad's own name either: it is in Wikipedia and other websites of today, while the railroad's staff magazine of March 1926 has an "East Bay Electric Division", and a map of 1927 "Suburban Lines of the Southern Pacific Co."
