# Rockridge

Researched on 31 December 2026, as the third neighborhood and the first in Oakland. The Oakland Tribune of 1903 to 1928 and the directories were searched in the kept texts with `scripts/search_sources.py`, and the web pages read that day, with nine issues of the Rockridge News, are kept in `reference/research-sources/web/neighborhoods/`. Its record is `data/rail/neighborhoods/rockridge.json`.

## The test: Rockridge passes

Rockridge passes as a neighborhood and on its shopping street. It does not pass on a center: the station its sources call its center is BART's, of 1973.

- **A scholar calls it a streetcar suburb.** Michael Southworth's paper of 2005: "streetcar suburbs built from the 1880s to 1920s such as Rockridge, Elmwood, and Piedmont in San Francisco's East Bay". `data/evidence/claims/southworth-2005/streetcar-suburbs-such-as-rockridge-elmwood-and-piedmont.json`, which Elmwood's record cites too.
- **The neighborhood's own paper says it, again and again.** The Rockridge News is the monthly of the Rockridge Community Planning Council, and every issue since 1986 can be read and searched at `news.rockridge.org`. A page's address there gives the whole issue's text, whatever page it names.
    - January 2022, page 12, the architect Kirk Peterson: "In the early 20th century, Rockridge was a streetcar suburb, and modest “taxpayer blocks” and apartment buildings were built along the avenue, largely resulting in what it has become today." `data/evidence/claims/rockridge-news/2022-01-a-streetcar-suburb-with-taxpayer-blocks-along-the-avenue.json`.
    - April 1995, page 8, the council's chair: "Streetcar lines allowed people to live away from the city core, creating neighborhood residential areas and neighborhood-serving retail shops along the streetcar lines, and Rockridge is a prime example." `data/evidence/claims/rockridge-news/1995-04-shops-along-the-streetcar-lines-and-rockridge-a-prime-example.json`.
    - November 2009, page 2, of a talk by the historian Annalee Allen, that Rockridge grew as a "streetcar suburb": `data/evidence/claims/rockridge-news/2009-11-grew-as-a-streetcar-suburb.json`. Page 10 of the same issue has new businesses "established along College Avenue, which boasted an electric streetcar": `data/evidence/claims/rockridge-news/2009-11-new-businesses-along-college-avenue-with-its-streetcar.json`.
    - January 2009, page 9, a "trolley car suburb": `data/evidence/claims/rockridge-news/2009-01-stairs-for-the-trolley-car-suburb.json`. September 2007, page 6, and September 2020, page 10, say the like, and no claim was made of them.
- **KQED names its shops** among the "commercial districts" the tram lines created: `data/evidence/claims/kqed-2026/commercial-districts-along-the-streetcar-lines.json`.
- **No paper of Oakland's own was found that says it.** The American Planning Association's chapter, naming Rockridge a "Great Neighborhood" in 2014, calls it "the Bay Area's original transit village" and says nothing of trams. Its transit is BART.
- **No source of the time says the tram made the place.** The advertisements below sell the lots on the tram and the trains.

## The tram came first, in each tract whose day is known

- **Through trams on College Avenue and Broadway began on 20 September 1905:** `data/evidence/claims/berkeley-gazette/1905-09-21-through-service-to-oakland-by-college-avenue-and-broadway.json`. It is the first tram found on the avenue in Oakland. Trams had run on the Berkeley end since 5 May 1904.
- **Hudson Park was "just opened" on 8 May 1907,** Rock Ridge Park on 17 October 1909, Rock Ridge Place on 12 June 1910 and Rock Ridge Terrace in May 1912.
- **Vernon Park is older than the tram:** the street guide of 1900 has its streets. LocalWiki has the first houses of the 1880s. So the story says the order only of the tracts whose days it gives.

## What Rockridge is today

- **Bounds, on which sources differ.** Wikipedia has it run from Telegraph Avenue to the hills and from the Berkeley line to 51st Street and Broadway. A page draws none.
- **One town.** No source read puts part of it in Berkeley. Elmwood is the neighborhood to the north, across the city line, on the same tram.
- **The name was the hill's.** "Rock Ridge" was the Livermore brothers' land above Broadway, its map filed on 4 August 1870, and directories have "Rockridge Park" from 1887. The Tribune of 1911 has it 176 acres, named for one great rock: `data/evidence/claims/greater-oakland-1911/rock-ridge-named-by-the-livermore-brothers.json`. By February 1912 the name was on College Avenue: a church on Shafter Avenue spoke of "the Rock Ridge district", `data/evidence/claims/oakland-tribune/1912-02-10-church-home-in-the-rock-ridge-district.json`, and Rock Ridge Hall stood at College and Lawton avenues, `data/evidence/claims/oakland-tribune/1912-02-08-neighborhood-social-in-rock-ridge-hall.json`. A Vernon-Rock Ridge Improvement Club met in March 1912.
- **Upper Rockridge is the hill, and sources differ on whether it is Rockridge.** Wikipedia and Oakland North count it inside. LocalWiki calls it "a separate real estate development", and the East Bay Express names it apart. The record holds the hill's three tracts, since they gave the name and were sold on the College Avenue tram, and says in each one's reasoning where it lies.
- **The shopping street was the Chimes district** from the 1920s, after the Chimes Theater of 1917, until BART named its station Rockridge: `data/evidence/claims/rockridge-news/2006-03-chimes-theater-of-1917-named-the-district.json`, `data/evidence/claims/rockridge-news/2006-03-bart-named-the-station-rockridge.json`.
- **Its center is College Avenue at Shafter Avenue,** under the BART station, which Wikipedia puts "in the center of Rockridge" and the planners call its "central gathering point". The Sacramento Northern's trains stopped at the same corner. It is our pick of a corner. **The point: 37.8440, -122.2518,** the corner in `maps/addresses/data/oakland.json`.

## Rockridge's lines

By their ids in `data/rail/services/`. Rockridge's record names the first three by hand.

| Service               | What it was                                                   | In Rockridge                                                        | What ties it to Rockridge                                                                                                                           |
| --------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `key-6`               | The College Avenue tram to Oakland by Broadway, number 6      | 20 September 1905 to 30 September 1946                              | "New businesses were established along College Avenue, which boasted an electric streetcar". "Fifteen minutes by the College Avenue car line", 1909 |
| `key-claremont`       | The Key Route's train to the ferry by Claremont Avenue        | Down Claremont Avenue from 1907, along the neighborhood's west side | Hudson Park's sellers of May 1907 promised a station at Hudson Street. The Rockridge News counts the trains among the neighborhood's lines          |
| `ot-broadway-terrace` | The shuttle tram from Broadway and College Avenue up the hill | By 7 November 1909 to about November 1927, by the service's record  | It was called the Rock Ridge line, and the Rockridge News of March 2025 names Broadway Terrace among the routes "that shaped the neighborhood"      |
| `key-31`              | The tram up Alcatraz Avenue and along College Avenue          | It turns onto College Avenue at the Berkeley line                   | Only its place. Left off                                                                                                                            |
| `key-4`, `key-5`      | The trams on Telegraph Avenue                                 | Along the west edge, by Wikipedia's bounds                          | Only their place. Left off                                                                                                                          |

- **The Sacramento Northern has no service record, so the record cannot name it.** The Oakland, Antioch and Eastern's electric trains to Sacramento, later the Sacramento Northern's to Chico, ran down Shafter Avenue and stopped at College Avenue: `data/evidence/claims/rockridge-news/2009-11-sacramento-northern-stop-at-shafter-and-college.json`, `data/evidence/claims/rockridge-news/2022-06-trolleys-on-college-avenue-trains-on-claremont-and-shafter.json`. Its passenger trains ended in 1941 and the track was used into 1957, by the East Bay Hills Project's pages, of which no claim was made. The story has it in one sentence with no link. It was an interurban of another company, and no track of it is in `data/rail/tracks/`.
- **The Key Route's station.** Advertisements of 1 August 1909 and 30 June 1912 name a Hudson Street station. The year of the first train, 1907, is the Rockridge News's: `data/evidence/claims/rockridge-news/2006-03-key-trains-down-claremont-avenue-in-1907.json`. The first day was not found.
- **Where buyers got off.** For Rock Ridge Park, "Lawton Avenue", one block west of the gates: `data/evidence/claims/oakland-tribune/1909-10-18-college-avenue-cars-to-lawton-avenue.json`. For Rock Ridge Place: `data/evidence/claims/oakland-tribune/1910-09-04-college-avenue-car-to-rock-ridge-place.json`.

## Rockridge's tracts

| Tract              | Seller                                        | Lots on sale             | Tram then                                |
| ------------------ | --------------------------------------------- | ------------------------ | ---------------------------------------- |
| Rock Ridge Park    | Laymance Real Estate Company                  | 17 October 1909          | On College Avenue since September 1905   |
| Rock Ridge Place   | Laymance Real Estate Company                  | 12 June 1910             | Yes, and the shuttle                     |
| Rock Ridge Terrace | Laymance Real Estate Company                  | May 1912                 | On the shuttle's line                    |
| Hudson Park        | Crown & Lewis                                 | "Just opened" 8 May 1907 | Yes, and the Key Route's trains promised |
| Vernon Park        | Not found                                     | Before 1900              | None                                     |
| "Rockridge Park"   | Birdsall & Craig, with Lessig & Mason, agents | August 1906 to 1907      | Yes                                      |

- **The last row is not on the record.** Sixty-five acres "north of the Claremont Country Club", advertised in the Tribune of 19 August 1906, 22 January and 20 April 1907, the last with "Key Route through property surveyed". Whether it is land Laymance sold again in 1909 was not worked out, and no claim was made.
- **Did the tram's owners sell Rockridge? Still not shown.** The Tribune of 7 September 1903 records deeds of 28 May 1903 from George and Carrie R. Sterling to the Realty Syndicate for lots 23 to 34, 39, 40, 42 to 45, 12 and part of 10 of "map Rock Ridge". So the Syndicate owned lots of the Livermores' map, which is the hill. Laymance's advertisement of 20 October 1909 names the owner as "the Rock Ridge Park Company". A Rock Ridge Land Company, Anson S. Blake president, is in the Tribune of March 1908, and Margaret E. Crocker was assessed for other lots in 1906 and 1907. Who owned the lots Laymance sold was not found, so the caution in `docs/research/bay-area-history.md` stands.
- **LocalWiki has Rock Ridge "opened up in 1906 by the Laymance Real Estate Company".** Laymance's own advertisement calls 17 October 1909 the opening sale. Follow the advertisement.
- **The flatland's small tracts.** The Rockridge News of November 2009 has Rockridge in 1912 "a cluster of tiny subdivisions": `data/evidence/claims/rockridge-news/2009-11-a-cluster-of-tiny-subdivisions-in-1912.json`. The map of 1912 it speaks of names Fairview Park, Brookside, Woodlawn Park, Rose Lawn Park, the Roberts and Wolfskil Tract, the Colby Tract, the Woolsey Tract, Oak Ridge, the White Tract, Country Club Terrace and Claremont. Only Hudson Park and Vernon Park were looked into.

## What made Rockridge a neighborhood

- **The shops on the tram street.** "From the beginning" the avenue served the houses beside it: `data/evidence/claims/rockridge-news/2006-03-college-avenue-served-the-community-from-the-beginning.json`. No first shop with a day was found, as Elmwood has Koerber's. The directories of 1914 to 1928 have Rock Ridge Hall, a Rockridge Grocery and, in 1928, a library at 5701 College Avenue, and were not worked through.
- **The Chimes Theater of 1917,** which named the shops for half a century.
- **The freeway and BART.** From the early 1960s, 1,400 properties were pulled down: `data/evidence/claims/rockridge-news/2006-03-1400-properties-demolished-for-the-freeway-and-bart.json`. The freeway "sliced the neighborhood in half": `data/evidence/claims/apa-norcal-rockridge-2014/highway-24-sliced-the-neighborhood-in-half.json`. Half the avenue's businesses stood empty: `data/evidence/claims/rockridge-news/2006-03-half-of-the-businesses-stood-empty.json`. The freeway opened in 1970 and the station in 1973, and the shops came back under a zoning of 1973, by the council's own history, of which no claim was made. The council was incorporated in 1985.
- **The story tells the freeway and BART,** though they are not of the trams: they are why the place has this name, and why a reader finds a station over the tram street.

## What is left to see in Rockridge

- **A trace with a page:** `oakland-stairs`, whose stairs on the hill the Rockridge News ties to the "trolley car suburb". `docs/research/traces.md` has Locarno Path among stairs no source ties to a tram by name.
- **Not traces, and still there:** the blocks of shops on College Avenue. Whether anything marks the way into Rock Ridge Park at Broadway was not looked for.
- **A photograph with a record,** of today: `college-avenue-at-the-rockridge-library-2023`, from Wikimedia Commons under CC0, which leads the page. Commons' category for Rockridge has only photographs of today. Others free to use there: a second of the same maker's, Sharon Hahn Darlin's of 2012 under CC BY 2.0, and Edsel Little's of Market Hall under CC BY-SA 2.0.
- **Historic photographs seen and not free to use:**
    - "Exposed streetcar tracks" on College Avenue between Ocean View Drive and Keith Avenue, about 1918, at the Oakland Public Library by Calisphere. The library marks it "Copyrighted".
    - Trams of line 6 at College and Shafter avenues, 1940 to 1946, on the East Bay Hills Project's pages, from the Western Railway Museum's archive, which gives no license.
- **Laymance's advertisements of 1909 to 1912 are in the public domain.** The kept texts are OCR with no pictures, so whether one has a drawing worth showing is not known: the scans are at Newspapers.com.

## Who was kept out of Rockridge

The opening advertisement of Rock Ridge Park, of 18 October 1909, promised restrictions against "undesirable neighbors, such as negroes and Orientals": `data/evidence/claims/oakland-tribune/1909-10-18-rock-ridge-park-restrictions.json`. It is a source of the time in its own words, and the story gives it one sentence, as of that tract. No deed was read, and nothing of the kind was found for the flatland's tracts. Wikipedia says racial covenants went with the building of the 1920s, which is a source of today and is not in the story.

## Rockridge's page, in a town page's order

- **Key dates:** 20 September 1905, the first tram. 1907, the first train. 17 October 1909, the lots of Rock Ridge Park. 1917, the Chimes Theater. 30 September 1946, the last tram.
- **The story,** best first:
    - The name came down the hill to the tram street: the tracts were Rock Ridge, the shops were the Chimes district, and BART's station made the whole of it Rockridge.
    - The sellers of 1909 sold the hill as fifteen minutes from downtown by the College Avenue tram, and told buyers which stop to ask the conductor for.
    - Three railways met within a few blocks: the tram, the Key Route's trains and the trains to Sacramento.
    - The freeway took 1,400 properties and emptied half the shops, and the neighborhood came back around a station on the old tram street.

## What Rockridge taught the record

- **A neighborhood's name may be another place's.** The tracts named Rock Ridge are on the hill, which some sources count a neighborhood of its own. The record holds them as Rockridge's tracts and cannot say that a tract is in a part some call by another name, except in a reasoning, which no page shows.
- **A railway with no service record cannot be named.** The Sacramento Northern is in the story's prose alone, with no link, no line on the map and no date.
- **The best source is the neighborhood's own paper.** Most of the record's claims of today are its pieces. It is a paper of neighbors, some of them historians, and cites little. Where it and a source of the time differ, follow the source of the time.
- **A date with no day and no label.** The Chimes Theater of 1917 is among `dates` with no `label`, since it is none of the labels' events.
- **What came after the trams is half the story.** The schema has no place for a freeway or a station of today but the story's paragraphs and the center's name.
- **Lines left off Rockridge's record:** `key-31`, `key-4` and `key-5`, each tied only by its place.
