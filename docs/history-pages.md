# History pages and features

This document contains ideas for interactive features and web pages about the old East Bay network.

## Goals

The overall goal is to build interest in and support for East Bay Trams.  Methods within that:

- **Provide content for us to share.** To build interest we can post on social media and have paid content, which would drive visitors to these pages.  We'd see the analytics on Facebook AND on this site.
- **Let people share.** When someone sees something worth posting, sharing it is easy. Whether that means share buttons, good URLs or something else is open.
- **Give journalists a story.** That includes data to play with, such as the year slider below.
- **In time, build a community** around a city, a neighborhood or an old route, where people post and add photos.  Not in v1.
- **See what grabs attention.** Each page has copy and artwork made for its subject.  Look at the web analytics of what gets hit, search terms that are coming to that page.
- **Eventually, win the searches.** As SEO builds, when people type questions like "were there trains, rail or trams in city X?" and "what happened to the trains in city X?", we have the right content and the right SEO to be the top result, or the result that AI summaries cite.

## Feature ideas

### Street lookup

**"Were there any trams near my street?"** An address lookup against the route data.  Shows you close routes.  Maybe it shows a map of the area around your address within walking distance.

- **Streets and intersections work too.** Allow inputting streets without numbers and intersections, such as "Dwight and College".
- **No address in the URL.** A shareable link containing someone's home address is a privacy problem.  So we obfuscate addresses or translate to GPS coords or something.  I don't see GPS coords as a privacy issue, you are sharing a map that obviously has a centerpoint; you're calling attention to that specific location.

### Network over time

Grab a year slider and watch the routes grow and shrink, in Berkeley, in Oakland or over the whole East Bay.

### City pages

A page for each city.  Berkeley, Oakland, San Leandro and the rest.

### Route pages

A page for each old streetcar route, with historical photos and generated maps.

- **Every route gets its own page,** even a tiny one.
- **Include the lettered transbay lines** (A, B, C, E, F, H) as its own clearly marked set. They are more famous than the trams.
- Include Southern Pacific's red trains.
- **Which bus runs the same streets now.** "The bus you ride is this tram's ghost".
- **To answer:** routes changed over time: the 31 on Alcatraz became the G, then the K. Is a page "route 6 as of 1932", or the College Avenue line across its whole life?

### System pages

A page for each old train system, such as:

- the Key System
- Southern Pacific's red trains
- Richmond's East Shore and Suburban

### Neighborhood pages

Pages for neighborhoods that the trams built: Elmwood, Rockridge, Temescal, etc.

### Berkeley ferry terminal page

A page on Berkeley's proposed ferry terminal. For someone searching for news of it: the old ferry and the trams that served it.

### Remnants pages

Pages explaining interesting remnants, such as why a street is oddly wide, or why a median exists. One page per remnant. Then-and-now pairs are very shareable.

## Principles

- **Keep the pitch on the network.** For example, a route's page must not become "bring back the 6", which is the single-line debate the campaign wants to avoid. Every route page shows its route lit up within the whole mesh and links to the network idea.
- **The map shows more than trams.** The historic ferries and the Southern Pacific trains go on the map as well.
- **Street names then and now.** Grove Street is now Martin Luther King Jr. Way. Show the new names and maybe the old.
- **Every state has its own URL.** Any particular state of a lookup or of the map needs a unique URL so it can be shared and linked to.
- **Dense hyperlinks.** Pages should link to each other. Route to city to neighborhood to street. That web of links is what makes the collection feel like a network, and it helps SEO too.
- **Make it data driven.** Don't hard-code info on pages, drive the pages from JSON files or databases.  Prose is stored in the database, not hard-coded in HTML pages.
- Server-side HTML.  Serve the HTML from the server; don't generate client-side.  Search engines want to read everything without javascript rendering.  This means either SSR or build-time generation.

## Architecture

- **A database of routes** with rich metadata: the dates each route existed, its stops on any given date, since some routes grew, and which bus routes overlap it now. A JSON file will do for now.
- **A database of maps:** what the East Bay, and maybe Treasure Island and San Francisco, looked like on a given date.
- **A database of remnants.** A JSON file will do.
- **A database of neighborhoods.** A JSON file will do.
- **Version 1 needs one date,** not many.
- **The data set is public,** and goes on sites that host public data sets.
- If we're using Svelte for this, which I'd like to if it makes sense, then we'd generate these as static pages.  Except how does search work?  Or should we look at SSR?  Not sure how that works on Cloudflare.
