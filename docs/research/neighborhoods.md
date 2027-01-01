# Neighborhoods

What has been found out about neighborhoods of today that were built around the historic trams and trains, for a kind of history page that is not built. A neighborhood's record is in `data/rail/neighborhoods/`, and `data/schemas/neighborhood.schema.json` says what one holds: this file is the research a record follows from. Northbrae and Elmwood have records.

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

By their ids in `data/rail/services/`. Northbrae's record names the first five by hand.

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
- **Photographs with a record:** `the-circle-northbrae-2020` and `the-fountain-at-the-circle-northbrae-2020`, which name the neighborhood, and `northbrae-tunnel-south-portal-2011`, `northbrae-tunnel-west-end-2018` and `northbrae-tunnel-inside-2018`, which name the tunnel. All are of today. No record is a historic photograph of Northbrae: `car-720-below-a-north-cragmont-billboard` is the nearest.
- **Photographs the campaign could publish, with no record yet,** all on Wikimedia Commons under a free license and all of today:
    - [Aerial View of Northbrae.jpg](https://commons.wikimedia.org/wiki/File:Aerial_View_of_Northbrae.jpg), the Circle from Indian Rock Park, 19 August 2020, CC BY-SA 4.0, credit Sfbayareahistorian. Trees hide the Circle in it.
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

### What Northbrae taught the record

`data/schemas/neighborhood.schema.json` holds each of these as a rule or in a field's description.

- **The gap ran the other way.** Northbrae's lots went on sale before its tram, so a record's "tram arrived" and "lots on sale" must not be assumed to come in that order, and a page must not say they did.
- **Two kinds of center.** The Circle is the center the sources name, and the shops were not at it but 200 feet below, at the station. Today's shopping streets are at the edges. A record says what the center is and cannot assume it is a shopping street.
- **Trains, not only trams.** Northbrae's center was made by two railroads' ferry trains more than by its tram. A neighborhood page has to say "tram" and "train" each where it is true, as a town's does.
- **Sellers who were not the tram's owners** but held a tram franchise themselves. The record's seller and a service's operators do not show that link, and the story has to tell it.
- **Neighbors that share a shopping street.** Solano Avenue is both Northbrae's and Thousand Oaks'. With no boundary drawn, two neighborhoods' records may each claim it, and that is fine.
- **Lines left off Northbrae's record:** `sp-california`, which only passes its west edge, `sp-ninth`, which is Thousand Oaks' and Albany's, and `ot-spruce`, whose reach to the Circle was not checked. The table under "The lines" says what was read of each.

## Elmwood

Researched on 31 December 2026, as the second neighborhood and the first whose trams made a shopping street and not a center laid out to a station. The Oakland Tribune of 1903 to 1913 was searched in the kept texts with `scripts/search_sources.py`, and the web pages read that day are kept in `reference/research-sources/web/neighborhoods/`. Its record is `data/rail/neighborhoods/elmwood.json`.

### The test: Elmwood passes

Elmwood passes as a neighborhood and on its shopping street. It does not pass on a center: no source has anything laid out to lead to a station, and a tram's stop is no station.

- **A scholar calls it a streetcar suburb, twice.** Michael Southworth's paper of 2005, read whole: "streetcar suburbs built from the 1880s to 1920s such as Rockridge, Elmwood, and Piedmont in San Francisco's East Bay". `data/evidence/claims/southworth-2005/streetcar-suburbs-such-as-rockridge-elmwood-and-piedmont.json`. His paper of 1997 says it in its abstract, which is all of it that was read: `data/evidence/claims/southworth-1997/elmwood-a-streetcar-suburb.json`.
- **The plaque says the tram spurred its building.** The Berkeley Historical Plaque Project, on the plaque at Russell and Kelsey streets: "The construction of a streetcar line on College Avenue in 1903, and Berkeley's rapid growth following the 1906 San Francisco Earthquake, spurred Kelsey Tract development." `data/evidence/claims/berkeley-historical-plaque-project/college-avenue-streetcar-spurred-the-kelsey-tract.json`. It is of the part of Elmwood east of College Avenue and north of Russell Street.
- **The heritage association says the tram made the shops.** Susan Cerny's column of 2002 at the Berkeley Architectural Heritage Association: "When the Key System streetcars began running on College Avenue in 1903, the farmland along the route was subdivided for housing and small commercial districts." `data/evidence/claims/berkeley-architectural-heritage/farmland-on-college-avenue-subdivided-for-housing-and-small-commercial-districts.json`. It names the avenue and no neighborhood.
- **The first shops went up where the tram stopped.** Daniella Thompson's essay of 2008 at the same association has the grocer Frederick Koerber build in 1907 "at the junction of Ashby Avenue and College Avenue, where the Key Route's No. 6 streetcar, established in 1905, made a stop", in what "is said to be the earliest commercial building in the Elmwood district". `data/evidence/claims/berkeley-architectural-heritage/koerber-building-where-the-streetcar-made-a-stop.json`.
- **The application of 2026 says both, and is an advocate's.** "When the Key Route's “K” line was established on College Avenue in 1904, the area was no longer considered remote. House-building began in earnest after that": `data/evidence/claims/elmwood-district-application-2026/house-building-began-after-the-line-of-1904.json`. Its addendum has "transit access generated walkable neighborhood retail": `data/evidence/claims/elmwood-district-addendum-2026/elmwood-the-classic-streetcar-suburb.json`.
- **The city's own staff report says nothing of streetcars.** Its history "is based on research presented in the Landmark Application". So no paper of the city's calls Elmwood a streetcar suburb.
- **Berkeley refused the historic district.** The Landmarks Preservation Commission denied it on 4 June 2026 by five votes to four, and the City Council refused the appeal on 15 December 2026, by Berkeleyside of 16 December. The city's notice of decision is item 30 of the council's papers of 28 July 2026. The commissioners' reasons, by Berkeleyside, were the zoning of 1916 and that buildings should be landmarked one by one, not the history above.
- **No source of the time was found that says the tram made the place.** The advertisements below sell the lots on the tram, which supports the story and is not the test.

### The tram came a year and a half before Elmwood Park's lots, and after Berry-Bangs'

- **The tram first ran on College Avenue on 5 May 1904,** every fifteen minutes, up Alcatraz Avenue from Telegraph Avenue and back by Bancroft Way: `data/evidence/claims/berkeley-gazette/1904-05-06-college-avenue-line-started-running-yesterday.json`. The heritage association, the plaque and the application's first pages say 1903, with no source. The record follows the Gazette and holds the other two as saying otherwise.
- **Through trams to Oakland by Broadway began on 20 September 1905,** to "great rejoicing on the part of all the residents in the popular southeastern section of Berkeley": `data/evidence/claims/berkeley-gazette/1905-09-21-through-service-to-oakland-by-college-avenue-and-broadway.json`.
- **Elmwood Park was advertised by 20 December 1905,** as "now ready to be sold", with "electric cars on College ave." and Key Route trains "soon to connect this property with San Francisco via Claremont ave.": `data/evidence/claims/oakland-tribune/1905-12-23-elmwood-park-now-ready-to-be-sold.json`. The day is the heritage association's; the kept Tribune has the issue of the 23rd and not the 20th.
- **The Berry-Bangs Tract came before the tram,** in 1902 and 1903, "when there was a promise of a streetcar line on College Avenue", by the application alone: `data/evidence/claims/elmwood-district-application-2026/land-not-opened-until-a-streetcar-was-promised.json`. So Elmwood has both orders, and the story says each only of its own tract.

### What Elmwood is today

- **Bounds, which sources give loosely.** Wikipedia has the tract of 1905 between Claremont and College avenues and Prince and Russell streets, and the widest Elmwood not past Telegraph Avenue, Dwight Way or the Oakland line. A page draws none.
- **One town.** No source read puts part of Elmwood in Oakland. Rockridge is the neighborhood to the south, across the city line, on the same tram.
- **Its center is College Avenue at Ashby Avenue.** The application's caption has the corner "the heart of the Elmwood business district", and Wikipedia centers the shops on it. No source names a center apart from the shops, so it is our pick. **The point: 37.8571, -122.2531,** the corner in `maps/addresses/data/berkeley.json`.
- **Its shops are two blocks of College Avenue,** from Russell Street to Webster Street: 28 buildings, 25 of which the staff report counts as of 1907 to 1928. Three are city landmarks: the Strand Theater of 1914 at 2966, now the Elmwood, the Mercantile Trust Company's bank of 1925 at 2959, and the hardware store of 1923 at 2947.
- **Claremont is the neighborhood to the east,** Duncan McDuffie's tract across Claremont Avenue, sold in the same years. Advertisements of 1905 and 1912 put Elmwood Park "in the fashionable Claremont district". Wikipedia's category of streetcar suburbs holds Claremont, and no source read says it.
- **The shops at College Avenue and Derby Street,** four blocks north, are a second and smaller group. No source read ties them to the tram.

### Elmwood's lines

By their ids in `data/rail/services/`. Elmwood's record names the first three by hand.

| Service         | What it was                                                       | In Elmwood                                                                  | What ties it to Elmwood                                                                                                                                      |
| --------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `key-6`         | The College Avenue tram to Oakland by Broadway, number 6          | Through trams from 20 September 1905 to 30 September 1946                   | "Where the Key Route's No. 6 streetcar, established in 1905, made a stop". "Take College avenue cars", a builder's words of 1910                             |
| `key-31`        | The tram up Alcatraz Avenue and along College Avenue, later the K | From 5 May 1904, the first tram on the avenue, to 30 September 1946         | "ELMWOOD PARK (College ave. cars from South Berkeley to Ashby ave.)", 1906. No source names the service: its streets are the claims'                         |
| `key-claremont` | The Key Route's train to the ferry by Claremont Avenue            | Down Claremont Avenue from 1907, by the service's record, a few blocks east | "Key Route cars soon to connect this property with San Francisco via Claremont ave.", 1905. Only the sellers' promise: no source names a station for Elmwood |
| `ot-ashby`      | The Ashby Avenue tram to the Claremont Hotel                      | 10 March 1909 to April 1928, crossing College Avenue on Russell Street      | Only its place. No source read names it of Elmwood. Left off                                                                                                 |
| `key-24`        | The Dwight Way tram                                               | From 25 February 1909 to 1938, ending at College Avenue, at the north edge  | Only its place. Left off                                                                                                                                     |

- **A map of 1907 of Elmwood Park,** at the Berkeley Historical Society, catalog number 1978.043.057, shows by its catalog entry "Electric Railway lines on Telegraph, College, Claremont with proposed Key Route Station Russell/Claremont". The map was not seen, and no claim was made of it.
- **The Ashby Avenue tram was sold as making shops, but at another corner.** An advertisement in the Tribune of 25 November 1906, for Telegraph and Ashby avenues: "the Ashby avenue car line will make this one of the best business corners in Berkeley". No claim was made of it.
- **The last tram.** Lines 6 and K went to buses on 30 September 1946, by the Western Railroader. The heritage association has the College Avenue trams "not removed until 1947" and the application has the tracks removed in 1947, which may be the rails and not the trams.

### Elmwood's tracts

| Tract                       | Seller                                                 | Lots on sale                                 | Tram then                        |
| --------------------------- | ------------------------------------------------------ | -------------------------------------------- | -------------------------------- |
| Elmwood Park                | Breed & Bancroft, of Oakland. E. L. Coryell Co., agent | By 20 December 1905                          | On College Avenue since May 1904 |
| Berry-Bangs Tract           | Berry-Bangs Land Company, by deeds of 1905             | 1902 and 1903, in stages, by the application | None. It was promised            |
| Berkeley View Homestead     | Harvey Haseltine, by the application                   | Subdivided in 1891                           | None                             |
| Dutard Property Tract       | Not found                                              | August 1906                                  | Yes                              |
| Elmwood Park Addition No. 1 | Breed & Bancroft                                       | By December 1906, by a deed in the Tribune   | Yes                              |
| Barnes' Addition            | O. W. Barnes, builder                                  | Houses for sale in September 1910            | "Take College avenue cars"       |

- **Elmwood Park** was the Macdonough Tract, and the Ball Tract before it. Breed & Bancroft first printed it as Elm Terrace: `data/evidence/claims/berkeley-architectural-heritage/elm-terrace-renamed-elmwood-park.json`. They set sandstone pillars at its edge in 1906: `data/evidence/claims/berkeley-lpc-elmwood-staff-report-2026/elmwood-park-subdivided-by-breed-and-bancroft.json`. **A tract named Elmwood Park was on sale in Fruitvale in the same months,** and most hits for the name in the kept texts are that one or Elmwood Avenue there.
- **How it was sold.** In May 1906, a month after the earthquake, lots 50 feet wide from $1,750, "close to the University, Key Route and to the magnificent tourist hotel (The Claremont) now building": `data/evidence/claims/oakland-tribune/1906-05-12-elmwood-park-lots-from-1750.json`. The sellers kept a branch office on the tract, reached by "College ave. cars from South Berkeley to Ashby ave.": `data/evidence/claims/oakland-tribune/1906-05-12-elmwood-park-by-college-avenue-cars-from-south-berkeley.json`.
- **The sellers' brochure,** in the heritage association's archive, is quoted on its page for the house tour of 2015: "the convenience to Key Route station at just sufficient distance to escape annoyance from trains adds in marked degree to the desirability of this property", and "No saloons will be permitted on the property." No claim was made of these.
- **The Kelsey ranch** is Berkeley View Homestead in the application and the Kelsey Tract on the plaque, which has it subdivided after 1880. The plaque has its nursery supply "the elms which later gave the Elmwood neighborhood its name": `data/evidence/claims/berkeley-historical-plaque-project/kelsey-ranch-elms-gave-elmwood-its-name.json`. The heritage association only asks whether the elms came from there.
- **Other tracts Wikipedia names in Elmwood,** after Southworth's paper of 1997: Claremont, University Villa, Bateman, Parkside and Homeview. The Tribune of 1906 also sells the Colby and Fairview Park tracts beside it. None was looked into.

### What made Elmwood a neighborhood

- **The shops at the tram's stop.** Koerber moved his grocery into his building of 1907 and lived over it: `data/evidence/claims/berkeley-architectural-heritage/koerber-grocery-moved-to-college-and-ashby.json`. By 1911 he owned three buildings in a row, by the essay. The application quotes the essay as five and the staff report says seven: follow the essay. The building is 2956 College Avenue in the application and 2944 in the staff report.
- **What the shops were.** The application: "a grocery, a pharmacy, a barber shop, creamery, dry cleaners, shoe repair, and a wood and coal yard", then the Strand's moving pictures in 1914, and in the 1920s a bank, bakeries, a hardware store and a florist. No claim was made of the list.
- **The soda fountain.** The Elmwood Pharmacy and Soda Fountain at College Avenue and Russell Street, 1921 to 2008, which the plaque project calls "the heart of the Elmwood": `data/evidence/claims/berkeley-historical-plaque-project/elmwood-pharmacy-and-soda-fountain-from-1921-to-2008.json`. A cafe there keeps its counter, by the same page.
- **Zoning began here, and is not in the story.** Berkeley's first decision under its zoning ordinance of 1916 made Elmwood Park a district of single-family houses and left the lots on College Avenue to shops, by the staff report. It is why the shops stayed on the tram's street and off the side streets. It is also the best-known fact about Elmwood today, and sources of today tie it to keeping people out: see "Who was kept out of Elmwood" below. The story leaves the zoning out whole, since telling half of it would mislead.
- **A freeway that was not built.** In the 1950s neighbors and merchants, meeting at the soda fountain, stopped a plan to run a freeway down Ashby Avenue, by the plaque project. Not of the trams.
- **A school, a library, a park:** John Muir School on Claremont Avenue, the Claremont branch library and Willard Park, by Wikipedia. None is tied to the trams by a source read.

### What is left to see in Elmwood

- **Traces with a page:** none. No record in `data/rail/traces/` is in Elmwood.
- **Not traces, and still there:** the shop buildings of 1907 to 1928, with Koerber's at the corner, and Breed & Bancroft's sandstone pillars. The application's caption of a photograph of the 1950s says both pillars at College and Ashby avenues stood then, and a local wiki has the gates standing. How many stand now was not checked.
- **Photographs with a record,** both of today, from Wikimedia Commons under CC BY 2.0, credit Sharon Hahn Darlin: `elmwood-cafe-at-college-avenue-and-russell-street-2012`, which leads the page, and `shops-on-college-avenue-at-night-elmwood-2012`, whose building at the left is Koerber's of 1907. Commons' category for Elmwood holds 27 photographs, all by two makers and all of today. The rest are shop fronts and interiors.
- **Historic photographs seen and not free to use:**
    - "The No. 6 streetcar at College and Ashby, looking south, in 1946", by Addison Laflin, on page 18 of the application. It is the picture the page wants. It was never shown to be published, and a maker at work in 1946 has not been dead 70 years.
    - A view south on College Avenue from the Safeway store in 1944, with a tram, in the application as "Found on-line".
    - A tram at College Avenue and Parker Street about 1940, in the Western Railroader of February 1959, on the heritage association's page. That issue would need its notice looked for and its renewal searched.
    - The Berkeley Historical Society's "College Ave, Elmwood", 1978.001.0241, of the 1930s, and its K line car at College Avenue and Parker Street in 1948, 1978.001.9611. Its catalog states no rights.
- **A brochure or an advertisement with a picture, printed before 1931,** would be in the public domain. Breed & Bancroft's brochure of 1905 is at the heritage association, which shows its elms on the tour's page. No scan free to copy was found.

### Who was kept out of Elmwood

No deed or advertisement of Elmwood was read that gives a restriction by race in its own words. The Tribune's advertisements of 1905 to 1913 in the kept texts promise "building restrictions, which guarantee first-class buildings", and the brochure "No saloons". The application says Elmwood Park had no deed restrictions on use. Sources of today say more, none in words of the time: a commissioner, in Berkeleyside of 5 June 2026, that segregation in Elmwood "was enforced by racist language in the deeds to many homes"; KQED in 2020 and Wikipedia that the zoning of 1916 was meant to keep out a Black dance hall and a Chinese laundry; and Wikipedia, after Rothstein's "The Color of Law", that a white owner who let his house in Elmwood to a Black teacher in 1958 was barred from federal mortgages. By the rule above the story has no sentence of it. It was not searched for further.

### Elmwood's page, in a town page's order

- **Key dates:** 5 May 1904, the first tram. 20 September 1905, through to Oakland. By 20 December 1905, Elmwood Park's lots. 1907, the first shops. 30 September 1946, the last tram.
- **The story,** best first:
    - The first building of shops went up in 1907 at the corner where the tram stopped, and its grocer lived upstairs. The shops still line two blocks of the tram's street.
    - The sellers of 1905 and 1906 sold the lots on the tram in so many words, and a builder of 1910 told buyers to "Take College avenue cars."
    - The tram came to open farmland, on 5 May 1904, every fifteen minutes, and the houses followed.
    - Also worth a sentence each: the tract was first Elm Terrace, its elms came from the Kelsey ranch, and its pillars of 1906 marked the way in.

### What Elmwood taught the record

- **A shopping street is also the center.** The schema keeps a center apart from a shopping street, since Northbrae's differ. Elmwood's are one place, and no source names a center of its houses. The record's center is our pick, and says so.
- **`center` and `shopping street` come close.** The schema's `center` covers shops that gathered at a station. Elmwood's gathered at a tram's stop on a street. The record counts that as `shopping street` only.
- **The qualifying words name the street, not the neighborhood.** The strongest sentence for the shops is of "College Avenue", and the plaque's is of the Kelsey Tract. A `qualifies` entry may not be inferred, so each entry's reasoning says how the words are Elmwood's. A neighborhood on a long tram street shares its sources with its neighbors: the same sentence is Rockridge's too.
- **Two tracts, two orders.** Berry-Bangs sold before the tram and Elmwood Park after. "Tram first" or "lots first" can only be said of a tract, never of the neighborhood.
- **A train tied only by the sellers' promise.** `key-claremont` is on the record because the advertisements sell the lots on it. No source has Elmwood's people ride it, and the record marks it inferred.
- **The thing a place is known for may be outside the rules.** The zoning of 1916 is in no field and no sentence. A reader who knows Elmwood will look for it.
- **A page with no trace.** Northbrae has three. Elmwood's buildings are of the tram's years and are no trace by `.claude/rules/trace-records.md`, so its page has photographs of today and nothing under "what is left".
- **Lines left off Elmwood's record:** `ot-ashby` and `key-24`, each tied only by its place.
