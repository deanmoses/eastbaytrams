# Neighborhoods

What has been found out about neighborhoods of today that were built around the historic trams and trains, for a kind of history page that is not built. No record, schema or page of a neighborhood exists: this file is the research they are to follow from.

## What a neighborhood page is

- **A page is for a neighborhood as people know it today,** not for a historic tract. The tracts, with who sold them and when, are history inside it.
- **The test for a page:** a source says the neighborhood was built around the trams or trains, or that they made its shopping street or its center. That the lots went on sale after the tram came is supporting evidence, not the test.
- **No boundary is drawn.** A neighborhood has a point for its center, and its lines are named by hand.
- **Say "neighborhood", not "suburb".** "Streetcar suburb" is a term to explain once, on a page of its own.
- **A place with a town page gets no neighborhood page,** as Piedmont and Kensington.
- **Who was kept out** gets one sentence in the story where a source gives it in its own words, and never a section.
- **What the pages are to show:** trams made pleasant, walkable neighborhoods with a shared center, and the tram is the piece that was taken out.

## Northbrae

Researched on 31 December 2026, as the pilot. The Oakland Tribune of 1907 to 1924 was searched in the kept texts with `scripts/search_sources.py`, and the passages quoted from 12 and 19 November 1911 were read on the scans. The web pages read that day are kept in `reference/research-sources/web/neighborhoods/`.

### The test: it passes

Northbrae passes on two sources that agree, one of the time and one of today.

- **The center was laid out to lead to the station.** The Oakland Tribune of 19 November 1911, four days after the Key Route's trains began: "The terminus of the Key Route line is on Hopkins street, in Northbrae. From this terminus a massive concrete balustrade flanking a broad walk leads up the hill a distance of 200 feet to the Circle, the central point in Northbrae." The fountain is "the central group of a scheme of ornamentation surrounding the Circle and leading to the union station". `data/evidence/claims/oakland-tribune/1911-11-19-walk-from-the-key-route-terminus-to-the-circle.json`, `data/evidence/claims/oakland-tribune/1911-11-19-ornamentation-leading-to-the-union-station.json`.
- **The shops stood at the station.** The Berkeley Historical Plaque Project, on the plaque at the Circle: "The adjacent Fountain Walk connected the Circle to a train station at the south end of the Northbrae Tunnel, where neighborhood shops and a bank were clustered." `data/evidence/claims/berkeley-historical-plaque-project/fountain-walk-to-a-station-with-shops-and-a-bank.json`. The planners' association says the same in the present tense: `data/evidence/claims/apa-northbrae-2011/fountain-walk-connected-to-a-train-station.json`.
- **The sellers sold the lots for shops at the terminus before the first train.** Mason-McDuffie's sales manager, in the Tribune of 12 November 1911: "The limited business area at the Key Route terminus in Northbrae has been almost entirely disposed of." `data/evidence/claims/oakland-tribune/1911-11-12-business-area-at-the-key-route-terminus.json`.
- **The paths led to the trams.** The plaque has "a network of pathways and staircases that connected with streetcars and a commuter train", and the planners' association has the first subdivision "designed so every lot was convenient to a train". `data/evidence/claims/berkeley-historical-plaque-project/pathways-and-staircases-connected-with-streetcars-and-a-train.json`, `data/evidence/claims/apa-northbrae-2011/every-lot-convenient-to-a-train.json`.

**This reopens a rejected trace.** `northbrae-circle-and-pillars` was rejected because no source read tied the Circle to the trains, and its record asks for the plaque project's page. That page and the Tribune of 1911 both tie the Circle's walk and ornament to the station. They say nothing of the pillars. The record was left as it is.

### The order was lots, then tram, then houses

`bay-area-history.md` had Northbrae as the best case of "tram first, then lots". The newspapers say otherwise, by a year.

- **Lots went on sale on 27 April 1907.** An advertisement of 20 April ends "Sale Begins April 27th" and says "CAR LINES and KEY ROUTE are tapping the new territory". `data/evidence/claims/oakland-tribune/1907-04-20-northbrae-sale-begins-april-27.json`.
- **No tram reached the tract that weekend.** Mason-McDuffie's advertisement of 28 April: "Our automobiles will be in waiting at Berkeley station to take you to Northbrae." `data/evidence/claims/oakland-tribune/1907-04-28-automobiles-from-berkeley-station-to-northbrae.json`.
- **A tram ran to the middle of the tract by 15 March 1908,** and no house had been begun: the sellers offered $500 in gold for the first. `data/evidence/claims/oakland-tribune/1908-03-15-northbrae-first-to-build.json`, `data/evidence/claims/oakland-tribune/1908-03-15-opened.json`. The first day of that tram was not found.
- **So the story page `site/src/routes/trams-came-first/+page.svelte` holds:** it says the tram ran before the first house, which is so. Never write that Northbrae's tram ran before its lots were sold.
- **Why the land was empty.** It "was under one ownership and the owner did not wish to sell": `data/evidence/claims/oakland-tribune/1908-03-28-northbrae-held-back-by-one-owner.json`. No source read names the owner.

### What Northbrae is today

- **Bounds, by three sources that differ.** The planners' association: "bounded by Solano Avenue to the north, Eunice and Hopkins Streets to the south, Spruce Street to the east, and the Albany city limits to the west", `data/evidence/claims/apa-northbrae-2011/bounds-of-the-neighborhood.json`. Wikipedia: "north of Berryman Street, south of Solano Avenue, east of Spruce and west of Albany". The Daily Californian of 6 October 2011: Cedar Street, Solano Avenue, Sacramento Street and Martin Luther King Jr. Way. A page draws none of them.
- **Its center is the Circle,** on Marin Avenue. The Tribune of 1911 calls it "the central point in Northbrae", the plaque "the focal point of Northbrae", and Wikipedia "the central hub". **The point: 37.8901, -122.2722,** from OpenStreetMap's "The Circle". Wikipedia's point for Northbrae, 37.8889, -122.2725, is a block south, at the foot of Fountain Walk.
- **Its shops are at its edges, not its middle.** "Two commercial districts; Hopkins Street retail district along southern boundary has Monterey Market, fish and poultry markets, bakery; Solano Avenue businesses to the north": `data/evidence/claims/apa-northbrae-2011/two-commercial-districts.json`. The shops at the old station, where Sutter Street, Hopkins Street and El Dorado Avenue meet below the Circle, are a third and smaller group, and the only one a source ties to the trains.
- **Thousand Oaks is the neighborhood to the north,** across Solano Avenue. It was another seller's tract, first sold in May 1909, and Wikipedia has it "built as a commuter suburb at the northern terminus of three interurban rail lines". It shares Solano Avenue's shops with Northbrae and would pass the test on its own page.
- **Berkeley Heights is part of Northbrae today.** It was Mason-McDuffie's hill tract above the Circle, opened in May 1909 when the Northbrae tram was taken up to it. Wikipedia counts it among five sections of Northbrae, with Northbrae Terrace, Berkeley Square and Grand View Terrace. No source read treats it as a neighborhood of its own now.
- **Westbrae is the neighborhood to the southwest,** round Gilman Street and Santa Fe Avenue, on the Key Route's other branch of 1911. It is not part of Northbrae.
- **The shops at the top of Hopkins Street,** by Monterey Avenue, are the "Hopkins Street retail district" of the planners' page. The Key Route's train ran along Hopkins Street past them from 1911 to 1933, with a stop at The Alameda. No source read says the trains made those shops.

### The lines

By their ids in `data/rail/services/`. A neighborhood's record would name these by hand.

| Service                | What it was                                                                  | In Northbrae                                                                  | What ties it to Northbrae                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `key-6`                | The tram up Grove Street and The Alameda, called the Northbrae line          | By 15 March 1908, to the Circle and Berkeley Heights from May 1909, to 1948   | "The fine electric service of the Oakland Traction Company already runs to the center of the tract", 1908. "The Northbrae car line", Berkeley Gazette, 31 May 1909 |
| `key-arlington-euclid` | Route 7, the same rails in the 1940s                                         | To 20 June 1948, the last tram                                                | The Western Railroader of 1943 has route 7 run over the former 6 line to the Arlington terminus                                                                    |
| `key-sacramento`       | The Key Route's train to the ferry, later the H                              | 15 November 1911 to March 1933 on Hopkins Street, ending at Sutter Street     | "The terminus of the Key Route line is on Hopkins street, in Northbrae", 1911. The map of 1926 names its last station Northbrae                                    |
| `sp-shattuck`          | The Southern Pacific's train to the ferry, by Shattuck Avenue and the tunnel | 23 December 1911 to 25 July 1941, with a station named Northbrae              | The Tribune calls it "the Shattuck Avenue and Northbrae line". Stops from Thousand Oaks in its timetable of 31 December 1911 begin "Northbrae Eunice Berryman"     |
| `key-berkeley`         | The Key System's F train                                                     | To Hopkins Street from 6 August 1941, through the tunnel from 1942, to 1958   | The last train of all. Its stop at Hopkins and Sutter streets was "the stop formerly called Northbrae", by Wikipedia                                               |
| `sp-california`        | The Southern Pacific's train by California Street                            | 3 January 1912 to March 1933, on Monterey and Colusa avenues at the west edge | Only its place. No source read names it a Northbrae line                                                                                                           |
| `sp-ninth`             | The Southern Pacific's train by Ninth Street and Solano Avenue               | From 7 February 1912 to 1941, on Solano Avenue west of Colusa Avenue          | It is Thousand Oaks' and Albany's, not Northbrae's. Leave it off                                                                                                   |
| `ot-spruce`            | The Spruce Street tram                                                       | Along the east edge                                                           | A franchise was asked in May 1911 to take it "to Northbrae circle". Whether it was built so far was not checked                                                    |

- **The best to name on a page:** `key-6`, `key-sacramento`, `sp-shattuck` and `key-berkeley`, with `key-arlington-euclid` for the last tram.
- **The sellers took the trams up the hill themselves.** The tram's extension of 1909 ran "under the franchise granted to Duncan McDuffie", who was one of the sellers: `data/evidence/claims/berkeley-gazette/1909-05-31-northbrae-car-line-extended-to-berkeley-heights.json`, `data/evidence/claims/berkeley-gazette/1908-11-12-grove-street-line-ends-on-monterey-avenue.json`.
- **A station shared by two rival railroads.** "a joint station will be maintained by the Key Route and Southern Pacific companies", in the Tribune of 13 November 1911, which the OCR garbles: `data/evidence/claims/oakland-tribune/1911-11-13-joint-station-at-northbrae.json`. The Southern Pacific reached "the Northbrae district at the same point as does the Key Route": `data/evidence/claims/oakland-tribune/1911-11-19-southern-pacific-at-the-same-point-as-the-key-route.json`. The East Bay Hills Project has a photograph of about 1912 of a Key Route car at "its terminus at Hopkins St. and Sutter St." with a Southern Pacific train passing.
- **How often.** In February 1912 the trains from Solano Avenue left a few minutes apart, "so that the longest wait ever necessary for city passengers is eight minutes", by the Tribune of 25 February 1912. That is of the Thousand Oaks station, and no claim was made of it.

### The tracts

| Tract                                | Seller                                           | Lots on sale                                    | Tram or train then                                                                             |
| ------------------------------------ | ------------------------------------------------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Northbrae                            | Mason-McDuffie Company                           | 27 April 1907                                   | None to the tract. A tram by 15 March 1908                                                     |
| Berkeley Heights                     | Mason-McDuffie Company                           | By 28 May 1909, with excursions on 29 to 31 May | The tram was extended to it for the sale                                                       |
| Thousand Oaks, not part of Northbrae | Newell-Hendricks in 1909, Newell-Murdoch by 1911 | An "Opening Sale" in May 1909                   | "Northbrae car to end of line", and three Southern Pacific lines promised                      |
| Northbrae Terrace, Berkeley Square   | Not found. Wikipedia names them as sections      | Not found                                       | Berkeley Square was served by the tram on Arlington Avenue of 1912, by the Tribune of 14 April |

- **Who laid it out.** The plaque: opened "in 1907 by the Mason-McDuffie Company", with John Galen Howard for the Circle, stairs, benches and pillars, and R.E. Mansell for the streets and paths. `data/evidence/claims/berkeley-historical-plaque-project/northbrae-opened-in-1907.json`. The planners' association has Duncan McDuffie and Joseph Mason buy 700 acres after the earthquake of 1906.
- **How it sold.** In November 1911 Mason-McDuffie had sold nearly half a million dollars of Northbrae in six months, "nearly all to home builders", and in February 1912 one builder had twenty houses going up there. Both are in the Tribune, of 19 November 1911 and 25 February 1912.
- **The last tram and train.** The tram on The Alameda and Arlington Avenue last ran on 20 June 1948, by the track's record. The last F train ran on 20 April 1958, a day that rests on Wikipedia alone.
- **Part of it lay outside Berkeley.** The Works Projects Administration's history of 1941 has "unattached territory" north of the city's limit "embracing the subdivisions of Thousand Oaks, Cragmont, Northbrae" until about 1920: `data/evidence/claims/wpa-berkeley-1941/northbrae-outside-berkeley-until-1920.json`. The advertisements of 1907 and 1908 put Northbrae in Berkeley. How much was outside is not known.

### What made it a neighborhood

- **The Circle, the fountain and Fountain Walk,** as above. The fountain was dedicated in 1911, destroyed in a traffic accident in 1957, or 1958 by the planners' page, and rebuilt in 1996 by neighbors: more than 1,200 people gave, by the plaque.
- **Shops at the station.** Besides the plaque and the sales manager of 1911, the directories show them: a "Northbrae Grocery" at 1971 El Dorado Avenue in the Tribune of 28 September 1913, a Northbrae pharmacy, grocery and meat market at 1995 to 1999 El Dorado Avenue in the directories of 1928 and 1930, and a realty office that gave its address as "Northbrae Station" in 1923. In 1924 four new stores were let as being "on Key Route line": `data/evidence/claims/oakland-tribune/1924-11-21-four-new-stores-on-the-key-route-line.json`.
- **The paths and stairs:** Fountain Walk, Black Path, Terrace Walk, The Short Cut, Eunice Steps and Indian Rock Path, by the planners' page. `berkeley-paths` and `fountain-walk` are their traces.
- **The plan to bring the state capital.** "Many of the streets in Northbrae were named after California counties as part of a nearly successful effort to persuade the state legislators to move the capital from Sacramento to Berkeley": `data/evidence/claims/berkeley-historical-plaque-project/streets-named-for-counties-to-win-the-capital.json`. The Tribune of 7 March 1907 has the governor sign the bill, and that of 19 April 1907 has the move depend on a vote of the people. The vote and its result were not read. It is of the neighborhood and not of the trams, so it is one sentence in a story at most.
- **A club of its own.** A "Northbrae Improvement club" was passing resolutions by November 1911, and a "Northbrae Interurban Association" spoke for annexation about 1920.
- **Parks and a library.** Indian Rock Park was Mason-McDuffie's gift to the city, and the North Branch library of 1936 is "a community gateway", by the planners' page. Neither is of the trams.
- **A school:** none found that sources tie to the tract's plan. The planners' page names Martin Luther King Middle School, on the south edge.

### What is left to see

- **Traces with a page:** `northbrae-tunnel`, `fountain-walk` and `berkeley-paths`. `california-and-rose-crossing` is a few blocks south.
- **Rejected:** `northbrae-circle-and-pillars`, which the sources above reopen for the Circle.
- **Photographs with a record:** `northbrae-tunnel-south-portal-2011`, `northbrae-tunnel-west-end-2018` and `northbrae-tunnel-inside-2018`, all of today. No record is a historic photograph of Northbrae: `car-720-below-a-north-cragmont-billboard` is the nearest.
- **Photographs the campaign could publish, with no record yet,** all on Wikimedia Commons under a free license and all of today:
    - [Northbraefountain.jpg](https://commons.wikimedia.org/wiki/File:Northbraefountain.jpg), the fountain at the Circle, 15 September 2020, CC BY-SA 4.0, credit Sfbayareahistorian.
    - [Aerial View of Northbrae.jpg](https://commons.wikimedia.org/wiki/File:Aerial_View_of_Northbrae.jpg), the Circle from Indian Rock Park, 19 August 2020, CC BY-SA 4.0, credit Sfbayareahistorian.
    - [Marin Circle, July 2020.JPG](https://commons.wikimedia.org/wiki/File:Marin_Circle,_July_2020.JPG), 12 July 2020, CC BY-SA 3.0, credit Pi.1415926535.
    - [Northbraepillar.jpg](https://commons.wikimedia.org/wiki/File:Northbraepillar.jpg), a street pillar, 10 December 2021, CC BY-SA 4.0, credit Sfbayareahistorian.
- **Historic photographs seen and not free to use:** the East Bay Hills Project's page "1912-1920 – The Road to Northbrae" shows the station, the tunnel's mouth with the steps to the Circle, and a Key Route car at Hopkins and Sutter streets, from the collections of the Western Railway Museum and others. The plaque project's page shows a postcard of the bear fountain from a private collection and Mason-McDuffie's brochure of 1907 from the Berkeley Architectural Heritage Association's archive. A postcard printed before 1931 would be in the public domain by the first rule of `photographs.md`, but no scan free to copy was found. See `open-questions.md`.

### Who was kept out

No deed or advertisement of Northbrae was read that gives a restriction by race in its own words: the Tribune's advertisements of 1907 and 1908 in the kept texts have none. Two sources of today say it of the sellers in general. Wikipedia: "As with all of Mason-McDuffie Co. subdivisions, their homes in Northbrae included deed restrictions prohibiting sale to anyone who wasn't white", citing a student's history of 2013. Berkeleyside of 12 March 2019 names Northbrae among McDuffie's tracts and says of such tracts that "Private deed restrictions that prevented racial minorities from owning or living in the neighborhoods" shaped them. Neither is the source's own words of the time, so by the rule above the story has no sentence of it yet.

### The page, in a town page's order

- **Opening paragraph,** made by the page: Northbrae is a neighborhood in north Berkeley laid out in 1907 round a tram, with two railroads' trains to the ferry from 1911.
- **Map:** the lines named above, lit in the network, round the point at the Circle.
- **Photographs:** only today's, until a historic one is found.
- **Key dates:** 27 April 1907, lots on sale. By 15 March 1908, the tram to the middle of the tract. May 1909, the tram up to Berkeley Heights. 15 November 1911, the Key Route's trains. 23 December 1911, the Southern Pacific's through the tunnel. 20 June 1948, the last tram. 20 April 1958, the last train.
- **The story,** best first:
    - The Circle was the front door from the station: a broad walk led 200 feet up from the trains to the fountain, and the paper of the day called its ornament a scheme "leading to the union station".
    - The sellers sold the corner by the terminus for shops before the first train ran, and the neighborhood's shops and bank stood there.
    - In March 1908 the tram already ran to the middle of the tract and the sellers were still offering gold for the first house.
    - Also worth a sentence each: two rival railroads shared the station, the sellers' own franchise took the tram up the hill, the paths and stairs led down to the trams, and the streets are named for counties from the bid for the capital.
- **The tram lines and the train lines,** from the table above.
- **Sources.**

### What a neighborhood's record would hold

From what was worth saying of Northbrae. A town's record is the model, and these are where a neighborhood differs.

- **`id`, `name` and `town`.** The town is one, as `berkeley`. A neighborhood that crosses a town line would need two.
- **`point`,** the center, with a `basis`: for Northbrae three sources name the Circle.
- **`center`,** a few words for what the point is, as "the Circle": a page cannot work it out.
- **`services`,** named by hand, each with a `basis` of the claims that tie it to the neighborhood. A town's lines are worked out from its limits and a neighborhood has none.
- **`test`,** or the like: the claims on which the neighborhood qualifies, kept apart from the story so that a check can refuse a neighborhood without one.
- **`tracts`,** a list: each with a name, a seller, the day lots went on sale, and a `basis`. It is where the research hangs, and the page shows only what the story uses.
- **`traces`,** named by hand. A trace names its town and not its neighborhood, and a town's page lists none, so this would be new.
- **`page`,** as a town's: `slug`, `photo`, `story`, and dated facts. A town's `first` and `last` fit, as the first tram and the last train. A neighborhood needs dates between them too, as a company's "Key dates" have.
- **Other names,** as "Berkeley Heights", for tracts now inside it that a reader may search for.

**What did not fit the plan:**

- **The gap ran the other way.** Northbrae's lots went on sale before its tram, so a record's "tram arrived" and "lots on sale" must not be assumed to come in that order, and a page must not say they did.
- **Two kinds of center.** The Circle is the center the sources name, and the shops were not at it but 200 feet below, at the station. Today's shopping streets are at the edges. A record needs to say what the center is and cannot assume it is a shopping street.
- **Trains, not only trams.** Northbrae's center was made by two railroads' ferry trains more than by its tram. A neighborhood page has to say "tram" and "train" each where it is true, as a town's does.
- **Sellers who were not the tram's owners** but held a tram franchise themselves. The record's seller and a service's operators do not show that link, and the story has to tell it.
- **Neighbors that share a shopping street.** Solano Avenue is both Northbrae's and Thousand Oaks'. With no boundary drawn, two neighborhoods' pages may each claim it, and that is fine.
