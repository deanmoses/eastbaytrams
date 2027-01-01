# Piedmont Avenue

Researched on 31 December 2026. Piedmont Avenue is a neighborhood of Oakland, named for its shopping street. **It is not the city of Piedmont,** which is next to it, has a town page and gets no neighborhood record: keep the two apart in every sentence. The Oakland Tribune of 1890 to 1913 and the directories were searched in the kept texts with `scripts/search_sources.py`, and the pages read that day are kept in `reference/research-sources/web/neighborhoods/`. Its record is `data/rail/neighborhoods/piedmont-avenue.json`.

## The test: Piedmont Avenue passes

It passes on its center and on its shopping street, on three sources. It does not pass as a neighborhood: no source read says the houses were built around the lines, or calls it a streetcar suburb.

- **The Oakland Heritage Alliance's newsletter, 1990, on its center.** Ted Wurm's "Historic Piedmont Avenue" is a walk down the avenue with Nels Carlson, who lived there from 1906. Of the block across from the Key Route's station at 41st Street: "that busy block was the business center with lots of foot traffic. People were getting on and off the street cars that connected downtown with upper Piedmont." And: "The station, the hotel, the pool hall and cigar store, barber and shoeshine stand – they were all here in that block across from the trains." `data/evidence/claims/wurm-1990/business-center-opposite-the-train-station.json`, `data/evidence/claims/wurm-1990/station-hotel-and-shops-in-the-block-across-from-the-trains.json`.
- **The planners' association, 2015, on its shopping street:** "While the trolleys are long gone, they helped make the Avenue one of Oakland’s great “walking streets” in the early 1900s." `data/evidence/claims/apa-norcal-piedmont-avenue-2015/trolleys-made-one-of-oaklands-great-walking-streets.json`.
- **KQED, 2026, on its shopping street,** among the "commercial districts" the tram lines created: `data/evidence/claims/kqed-2026/commercial-districts-along-the-streetcar-lines.json`.
- **The article is a scan with no text.** The neighborhood league keeps it at <https://panil.org/wp-content/uploads/2021/02/OHA-Avenue-history.pdf>. The passages on the cars, the trains and the shops are typed out in `reference/research-sources/web/neighborhoods/oha-news-historic-piedmont-avenue.txt`, beside the PDF. LocalWiki and Wikipedia date it 1977, which is the year of the walk: the newsletter is of winter and spring 1990.
- **Wikipedia has the neighborhood develop "after Mountain View Cemetery opened in 1863, bringing visitors and public transportation",** and cites the same article, which does not say so. It says public transport came in 1876 to carry visitors to the cemeteries. Do not cite Wikipedia for it.
- **No paper of Oakland's own was found that says it.** See "Not found".

## The rails came long before most of the houses, and not as trams

- **Horse cars, 1876.** "A horse-powered street railway brought visitors to the cemeteries from 7th and Washington via Broadway and Webster": `data/evidence/claims/wurm-1990/horse-railway-to-the-cemeteries-in-1876.json`. The league's chronology has 18 March 1876 and names no source: `data/evidence/claims/panil-chronology/1876-03-18-horse-railroad-to-the-cemetery.json`. The record holds the year. The avenue was Webster Street, or Cemetery Avenue, until 1896, by `docs/research/street-names.md`.
- **Cable cars, 3 August 1892.** The horse cars' owners built a cable branch up the avenue to the cemetery's gate to head off a rival's electric line on Howe Street to the Catholic cemetery: `data/evidence/claims/hanson-1959-02/cable-branch-by-piedmont-avenue-to-the-cemetery-gate.json`. Wurm has cable cars come "in 1890", which is the year of the cable line up Oakland Avenue: follow Hanson for the avenue.
- **Electric trams, 1895.** `data/evidence/claims/hanson-1959-03/1895-opened.json`. These are the first that copy may call trams.
- **Say "tram" only of the electric cars.** The record's `First tram` is 1895. The dates of 1876 and 1892 have no label.
- **The Key Route's trains, 1 June 1904.**
- **So the story states no order of lots and lines** but for Brookside Manor, whose day the record holds. The older tracts' days were not found.

## What Piedmont Avenue is today

- **A shopping street and the houses round it.** The planners' guide: "a commercial corridor branching off of Broadway on the south and ending at the Mountain View Cemetery on the north. Not to be mistaken with the nearby City of Piedmont, Piedmont Avenue is located entirely in Oakland." `data/evidence/claims/apa-norcal-piedmont-avenue-2015/a-commercial-corridor-entirely-in-oakland.json`.
- **Bounds, on which sources differ.** The guide has Broadway on the west and Oakland Avenue on the east. Wikipedia adds the cemetery on the north and the MacArthur Freeway on the south. A page draws none.
- **One town.** The district was annexed to Oakland in 1897: `data/evidence/claims/panil-chronology/1897-piedmont-avenue-area-annexed-into-oakland.json`. No source of the time was read for the day.
- **It was called Piedmont before it was called Piedmont Avenue.** The Tribune of 1 June 1904 has the Key Route's train as "the first train that has ever entered Piedmont", welcomed by "the citizens of Piedmont": `data/evidence/claims/oakland-tribune/1904-06-01-reception-of-the-key-route-by-the-citizens-of-piedmont.json`. The school on the avenue was the Piedmont School until 1915, and the station was the Piedmont station. The city of Piedmont was incorporated in 1907, up the hill. A source of before about 1910 that says "Piedmont" may mean either: read where the thing stood. Advertisements of 1904 to 1913 sell lots "in Piedmont" from offices at 4048 and 4052 Piedmont Avenue.
- **When the name became "Piedmont Avenue"** for the district was not pinned down. By 1923 there was a Piedmont Avenue Merchants Association and a paper called the Piedmont Avenue Bulletin: `data/evidence/claims/polk-directory/1923-piedmont-avenue-merchants-association.json`.
- **Its center is Piedmont Avenue at 41st Street,** the station's corner, which the article calls the business center and locals called Piedmont Junction. Key Route Plaza is there today, and Wikipedia's article puts its own point there. **The point: 37.82642, -122.25251,** the corner in `maps/addresses/data/oakland.json`, which is also the trace's.

## Piedmont Avenue's lines

By their ids in `data/rail/services/`. The record names the first six.

| Service                                           | What it was                                                   | What ties it to the neighborhood                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `key-10`                                          | The Piedmont Avenue tram, downtown to upper Piedmont          | "The street cars that connected downtown with upper Piedmont", at the business center. Through the middle                         |
| `key-piedmont`                                    | The Key Route's train to the ferry, later the C               | Its station at 41st Street made the center. Through the middle                                                                    |
| `key-40th`                                        | The trams on 40th Street                                      | "Other cars of Oakland Traction … came into Piedmont station from Rockridge, traveling down Broadway to 40th". Through the middle |
| `ot-linda`                                        | Rails on Linda Avenue, a service known only as rails          | Only its place, 150 m from the center. `inferred`                                                                                 |
| `key-11`                                          | The Oakland Avenue tram                                       | Brookside Manor's sellers of 1912: "Passed by the Piedmont and Oakland avenue cars". 660 m from the center                        |
| `key-27`                                          | The tram to the cemetery's gate, above Pleasant Valley Avenue | The line up the avenue was built for visitors to the cemeteries, as horse cars and then as a cable line. 620 m from the center    |
| `key-6`                                           | The College Avenue tram, on Broadway here                     | Only its place, 380 m away on Broadway. Left off                                                                                  |
| `ot-oakland-avenue`                               | Rails on Oakland Avenue                                       | Only its place. Left off                                                                                                          |
| `key-12`, `key-4`, `key-5`, `ot-broadway-terrace` | About a kilometer off                                         | Only their place. Left off                                                                                                        |

- **The "Country Club Car Line".** Wurm has Oakland Traction trams come into the station from Rockridge by Broadway, 40th Street and the cut, and gives no years. The record ties them to `key-40th`, the trams on 40th Street, with `inferred`: the rails are that service's, and whether it is the same service as the 40th Street trams of 1931 is not shown. `ot-broadway-terrace` is the shuttle beyond Broadway and College Avenue, and may be the other end of the same trams.
- **The Oakland Avenue trams on Linda Avenue.** The Railroad Commission's decision of 1948 has route 11 end at Piedmont Avenue by Linda Avenue, by `docs/research/line-dates-evidence.md`, and the advertisement of 1912 has the Oakland Avenue trams pass a tract on Linda Avenue. The service `key-11` is not drawn on Linda Avenue: the rails there are the stub `ot-linda`. So the record names both, and the page's map shows route 11 stopping short of the avenue.
- **The Sacramento Northern's trains ran on 40th Street too,** by Wurm's page 6. No service of it has a record, and the story leaves it out.
- **The horse cars and the cable cars have no service of their own.** `key-27` and `key-10` begin in 1876 in their records, as the first cars on the street.

## Piedmont Avenue's tracts

| Tract           | Seller            | Lots on sale | Rails then                                             |
| --------------- | ----------------- | ------------ | ------------------------------------------------------ |
| Brookside Manor | Belden Estate Co. | 4 May 1912   | Trams on the avenue since 1895, trains since June 1904 |

- **Brookside Manor** was cut from Glen Echo, Jonathan Hunt's estate on Piedmont Avenue between Linda and Echo avenues, "held Intact for almost 40 years" while "the city grew solidly around and past It": `data/evidence/claims/oakland-tribune/1912-05-05-brookside-manor-the-city-grew-around-glen-echo.json`. The advertisement of 27 April 1912 has 28 lots, and those of the week after 27. Its sale: `data/evidence/claims/oakland-tribune/1912-04-27-glen-echo-opening-sale-days.json`. What it was sold on: `data/evidence/claims/oakland-tribune/1912-04-27-glen-echo-passed-by-the-cars-and-two-minutes-from-the-key-route-depot.json`.
- **It is the only tract on the record, and it is a late, small one.** The older tracts were not looked into. The Tribune's tax lists of 1896 to 1912 name the Glen Echo Tract, with maps 1 to 3, Linda Vista Terrace, the Fairview Tract and the Hager Tract hereabouts, and advertisements name Oak Park and Pleasant Valley Court, which was sold in October 1912 as three blocks from "the Piedmont terminus of the Key Route". Which of them are inside the neighborhood, who sold each and when, is open.
- **Did the tram's owners sell the land? Not shown.** The Realty Syndicate took over the Piedmont lines in 1897, by `docs/research/line-dates-evidence.md`. No source read has it sell a tract on the avenue.

## What made Piedmont Avenue a neighborhood

- **The cemeteries at the head of the avenue** were why the first rails were laid, and the monument makers and florists of the last block lived on them.
- **The station's block.** The Belle Vue Hotel stood on the corner of 41st Street, with a barber shop, a restaurant and a cigar store. The Tribune of 26 May 1905 has an advertisement from the "Bell' Vue Hotel, 41st and Piedmont ave." Key Route Fuel and Feed took its coal and feed from railroad cars on a spur behind the station. No claim was made of either.
- **Shops that are still there, by the league's chronology,** of which no claim was made: the Piedmont Grocery, 1902, which Wurm has from the 1890s; Fred Turner's block of shops by Julia Morgan, 1916; the first Longs Drugs store, 1938. Fentons Creamery came to the avenue in 1961.
- **The merchants of the 1930s wanted 40th Street made the approach to the Bay Bridge.** Moss Avenue was chosen and became MacArthur Boulevard, and a few of the avenue's stores were pulled down, by Wurm's page 6. Not in the story.

## What is left to see on Piedmont Avenue

- **A trace with a page:** `key-route-plaza`, the station building at 4063 Piedmont Avenue and the plaza behind it. The story links it.
- **Photographs, all with records already.** The page shows those that name the trace, which are `40th-street-at-piedmont-avenue-oakland`, which leads it, `key-route-depot-piedmont-avenue` and `piedmont-avenue-station-building-2018`, and three that now name the neighborhood: `horse-car-at-piedmont-and-pleasant-valley-avenues-1882`, `car-at-the-gate-of-mountain-view-cemetery` and `a-typical-key-route-suburban-station-1909`. No photograph was added.
- **Photographs seen and not free to use:** those in Wurm's article, from his own collection and Vernon Sappers's, among them Broadway and Piedmont Avenue about 1910, the Belle Vue Hotel in 1908 and the station in 1936. The newsletter is in copyright.
- **A photograph of the shops today** is on Wikimedia Commons, as `File:Piedmont Avenue, Oakland.jpg`. Its license was not checked, since the page has six photographs without it.

## Who was kept out of Piedmont Avenue

Nothing was found in words of the time. The advertisements for Brookside Manor call it "exclusive" and "private" and name no restriction. A search of the kept Tribune for restrictions with Piedmont Avenue and the Key Route, 1904 to 1915, found only "suitably restricted" lots with no more said. No deed was read. The story has no sentence on it.

## Piedmont Avenue's page, in a town page's order

- **Key dates:** 1876, horse cars. 3 August 1892, the cable line. 1895, the first tram. 1 June 1904, the first train. June 1948, the last tram. 19 April 1958, the last train.
- **The story,** best first:
    - The block across from the train station was the business center, with the hotel, the pool hall and the barber, and people changing between the trains and the trams.
    - Three kinds of rail climbed the avenue to the cemetery in twenty years: horse cars, a cable line built in a hurry to beat a rival, and trams.
    - The district was called Piedmont, so the Key Route's train of 1904 was "the first train that has ever entered Piedmont", three years before there was a city of that name.
    - An estate the city had grown around was sold in 1912 on two tram lines and a two-minute walk to the station, the post office and the stores.

## What Piedmont Avenue taught the record

- **A neighborhood can share its old name with a town.** Sources of the time call this district Piedmont. The story says so once, and says in its first paragraph that the neighborhood is no part of the city. A claim's `context` has to say which Piedmont its quote means.
- **The center can be on the shopping street where a source puts it there.** The schema warns against taking a shopping street for the center. Here the source's own word for the station's block is "the business center".
- **Rails older than the trams have no word in the labels.** `First tram` is 1895. The horse cars and the cable line are dates with no label, and the services that carry them, `key-10` and `key-27`, are typed `tram` from 1876: their pages may call a horse car a tram.
- **A stub through the middle has to be named,** though it has no page and no source ties it: `ot-linda`.
- **A line's last day can differ from its station's.** The record's last train is 19 April 1958, from the plaque, and the service's record holds 20 April.
- **Lines left off:** `key-6`, `ot-oakland-avenue`, `key-12`, `key-4`, `key-5` and `ot-broadway-terrace`, each tied only by its place.

## Not found

Looked for on 31 December 2026.

- **A paper of Oakland's own.** Web searches for the Oakland Cultural Heritage Survey, a landmark file or a planning report on the avenue's shops found the city's pages on historic preservation and no document on Piedmont Avenue. The survey's files are not online.
- **The league's history pages.** `panil.org/history/` is gone from the league's site of today. The Wayback Machine has the chronology, and has the article of 1990 only as pictures of its pages. The Wayback Machine's index of the old site would not answer, so what else the league wrote was not seen.
- **LocalWiki's page of today** turned a script away. The copy in the kept texts, `dl/lw_Piedmont_Avenue.txt`, has no history beyond a pointer to Wurm's article.
- **Mitchell Schwarzer's "Hella Town",** which KQED follows. Not read.
- **The day the district was annexed in 1897,** and any report of the time on it.
- **A report of the time on the shops at the station.** The Tribune's own account of the block was looked for with "Piedmont avenue" and "business district", "business center" or "merchants", 1903 to 1930, and only advertisements and directory lines came up.
- **The older tracts' sellers and days.**
- **The years of the trams from Rockridge** into the station.
- **The last day of the cemetery tram.** The Railroad Commission allowed it to close on 11 October 1937, and that decision could not be opened, by the service's record. So the story does not tell it.
