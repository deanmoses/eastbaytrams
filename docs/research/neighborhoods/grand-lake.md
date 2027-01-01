# Grand Lake

Researched on 31 December 2026, as the second neighborhood in Oakland. The kept texts were searched with `scripts/search_sources.py`, then the web and the Internet Archive's full-text search, which reaches the Oakland Tribune of 1918 to 1923. The web pages read that day are kept in `reference/research-sources/web/neighborhoods/`, and the six issues of the Tribune in `reference/research-sources/ia/ot/`. Its record is `data/rail/neighborhoods/grand-lake.json`.

## The test: Grand Lake passes

Grand Lake passes on its shopping streets by one source that names it. A second source says it of Lakeshore Highlands, the tract on the east of Lakeshore Avenue, and not of Grand Lake by name.

- **KQED names it first** among the "commercial districts like Grand Lake, Rockridge, Piedmont Avenue" that the tram lines created: `data/evidence/claims/kqed-2026/commercial-districts-along-the-streetcar-lines.json`. It is the one source read that says it of Grand Lake by name.
- **A survey for the National Park Service says it of Lakeshore Highlands.** The Historic American Landscapes Survey's record CA-167, of 30 July 2022, is at the Library of Congress, and the City of Oakland's planner for historic preservation is among its historians. "Because this neighborhood was intended to utilize the streetcar network, care was taken in the design to accommodate pedestrians": `data/evidence/claims/hals-ca-167/intended-to-utilize-the-streetcar-network.json`. "Commuting and transportation drove much of the development's layout": `data/evidence/claims/hals-ca-167/commuting-drove-the-layout.json`. Its paths and stairways were shortcuts "to access the streetcar": `data/evidence/claims/hals-ca-167/paths-and-stairways-to-the-streetcar.json`. The record holds it as a second entry of `qualifies`, and its reasoning says of what it is said.
- **No source read says the trams made the shops of either street in words of its own beyond KQED's.** The East Bay Hills Project has shops "extending north along Grand Ave." by 1925 and brought to Lakeshore Avenue from the fall of 1927 by "pressure from the homeowners in the Highlands and other builders", and says nothing of why.
- **No source read calls Grand Lake a streetcar suburb.** Wikipedia's category holds Trestle Glen and not Grand Lake, and a category is no source.
- **Two realtors' guides say "Streetcars built it"** and that shopping streets "grew up at the stops": `oureastbayhome.com` and a guide at `apartments.com`. The first follows KQED's sentence almost word for word. Neither is cited.
- **Not read:** "A Street Called Grand", at `splashpad.org/a-street-called-grand/`, a neighborhood news site's piece on Grand Avenue. The site turns a script away and asks a person to prove they are one. A search result has it call the avenue "a streetcar corridor for the Key train". It is the likeliest second source for the shops.

## Tram, train and lots: each in its own order

- **The Grand Avenue tram came before the lots found.** Trams were on Grand Avenue in 1905: `data/evidence/claims/oakland-tribune/1905-09-23-grand-avenue.json`. Piedmont Terrace by the Lake was on sale by 24 November 1906.
- **Lakeshore Highlands was mapped and dedicated before its train.** The map was filed in 1917, the tract dedicated on 16 June 1918, and the trains reached Wesley Avenue on 19 July 1919 and Underhills Road on 8 November 1920. The trams on Lakeshore Avenue were older than the tract: the franchise is of 1 July 1907.
- **So the story gives each day and says of neither that it came first.**

## What Grand Lake is today

- **The name is the theater's.** Wikipedia: "Grand Lake, or the Grand Lake District, is a neighborhood in Oakland". Oakland LocalWiki: "a neighborhood northeast of Lake Merritt". The Grand Lake Theater opened in 1926, and the directory of 1928 has a Grand Lake Market and a Grand Lake Radio Shop. Before that, advertisements of 1918 to 1923 call the place "the Lake District" or "the head-of-the-lake District".
- **Two shopping streets.** Wikipedia: Grand Avenue, "the larger of the two", and Lakeshore Avenue between Lake Park Avenue and Mandana Boulevard, "connected at their closest point by Lake Park Avenue and Splashpad Park". LocalWiki says the two "are two separate entities", each with its own merchants' body.
- **Trestle Glen is a neighborhood of its own, and shares a street.** Wikipedia has Grand Lake border "Trestle Glen/Crocker Highlands to the east", and says of Trestle Glen: "east of Lakeshore Avenue, a shopping street which it shares with the Grand Lake District", `data/evidence/claims/wikipedia/trestle-glen-shares-lakeshore-avenue-with-grand-lake.json`. The Lakeshore Homes Association puts Lakeshore Highlands "above the Lakeshore commercial district and below Crocker Highlands school". The East Bay Hills Project speaks of "the Grand Ave.-Lake Shore-Trestle Glen enclave".
- **Lakeshore is also used of the east side.** LocalWiki has a "Lakeshore District" for the avenue's shops. Crocker Highlands is the hill above Trestle Glen, its map filed in 1911, and is not told here.
- **The record is of Grand Lake, and holds Lakeshore Highlands as a tract,** since the tract's map begins at Lakeshore Avenue and its trains and its homeowners made that street. Its reasoning says the hills are called Trestle Glen today. **Trestle Glen would pass the test as a record of its own,** on the survey's words, and a session that makes one should move the tract and the survey's entry of `qualifies` to it.
- **Its center is Grand Avenue at Lake Park Avenue,** our pick: the theater "dominates the corner of Grand and Lake Park Ave", `data/evidence/claims/wikipedia/grand-lake-theater-dominates-the-corner-of-grand-and-lake-park.json`, and the Key Route's trains turned there. **The point: 37.81151, -122.24801,** the corner in `maps/addresses/data/oakland.json`.

## Grand Lake's lines

By their ids in `data/rail/services/`. The built map draws all three within 250 m of the center, and a source ties each to the place as well.

| Service    | What it was                                                       | In Grand Lake                                                    | What ties it to Grand Lake                                                                                       |
| ---------- | ----------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `key-12`   | The tram on Grand Avenue, number 12                               | 1905 to June 1948                                                | "Take Grand avenue cars to Perry street", 1906. The Davidson Stairs. Photographed at the theater in 1947         |
| `key-18`   | The tram on Lakeshore Avenue, number 18 with Park Boulevard       | After 1 July 1907 to 27 March 1948                               | "Lakeshore Avenue Car "E" direct to property", 1920. Photographed "next to the Lakeshore Ave. shopping district" |
| `key-22nd` | The Key Route's train to the ferry, the 22nd Street line, later B | 19 July 1919 to 20 April 1958, by Grand, Lake Park and Lakeshore | "Key Route Lakeshore Avenue Express", 1920. The survey: "up Grand Avenue, across Lakeshore Avenue"               |

- **None was left off.** `key-11` on Oakland Avenue and the Park Boulevard end of `key-18` are about a kilometre away and no source ties them.
- **The tram on Lakeshore Avenue was "Car E" in 1920 and 1923,** and line 17 when it was run apart from Park Boulevard in the war, by the East Bay Hills Project. The record names the service and not its letters.
- **Where the tram of line 18 ended:** on a strip of its own between Portal and Carlston avenues, northwest of Mandana Boulevard, which is a public walkway today, by the East Bay Hills Project's page on the trams. It bears on the question "At which end of Walavista Avenue did route 18 stop?" in `docs/research/open-questions.md`, where it is written.
- **When did the trains first run?** The data has 19 July 1919 to Wesley Avenue and 8 November 1920 to Underhills Road, from the East Bay Hills Project. Two advertisements of the time read otherwise, and `docs/research/open-questions.md` has the question: on 27 June 1918 "the Key Route" already "runs through the heart of the property", and on 18 April 1920 it "is now running trains through Lakeshore Highlands to the end of the Lakeshore Avenue line".

## Grand Lake's tracts

| Tract                        | Seller                                                         | Lots on sale                           | Tram or train then                                      |
| ---------------------------- | -------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------- |
| Piedmont Terrace by the Lake | A. J. Snyder                                                   | By 24 November 1906                    | The Grand Avenue tram                                   |
| Lakeshore Highlands          | Walter H. Leimert Company, for the Lakeshore Highlands Company | Map 1917, dedicated 16 June 1918       | The Lakeshore Avenue tram. Trains from 19 July 1919     |
| Lakemont                     | Fred T. Wood Company                                           | 29 August 1920, "formerly Haddon Hill" | "Lakeshore Key Route train to Grand and Lake Park"      |
| Lakewood Park                | Walter H. Leimert Company                                      | Houses advertised on 7 February 1923   | "Key Route from San Francisco, or Lakeshore Ave. E car" |

- **The last two are not on the record.** Lakemont is Haddon Hill, south of the freeway, which some count a place of its own. Lakewood Park was not placed. No claim was made of either.
- **Perry Street was not found.** The advertisement of 1906 sends buyers "to Perry street". No street of Oakland has the name now: `docs/research/street-names.md` does not have it, and it was not looked for further.
- **The Realty Syndicate owned the valley, and the tram's owners sold it.** The Syndicate bought the Sather estate in 1904: `data/evidence/claims/lakeshore-homes-association/syndicate-acquired-sather-estate.json`. The Lakeshore Highlands Company, whose president was Wickham Havens, son of the Syndicate's Frank Havens, filed the map in 1917: `data/evidence/claims/lakeshore-homes-association/lakeshore-highlands-mapped-1917.json`. The survey calls the company the Syndicate's subsidiary. A Railroad Commission decision of 11 February 1926, number 15985, has the company buying land from the Key System Transit Company: `dl/rc/v27.txt` in the kept texts, not read through.
- **The Olmsted Brothers laid it out,** their job 05945, with a master plan of February 1918: `data/evidence/claims/hals-ca-167/olmsted-brothers-retained.json`. The advertisement of 27 June 1918 says so too.
- **Dedicated on 16 June 1918:** `data/evidence/claims/oakland-tribune/1918-06-16-dedication-of-lakeshore-highlands.json`, "212 acres and upwards of a thousand lots lying near the head of Lake Merritt". The survey has an advertisement of 1917 in the San Francisco Bulletin, not seen, so the first day of sale is not known.

## What made Grand Lake a neighborhood

- **The corner where the trains turned.** The theater was built in 1926 "as commercial enterprises began extending north along Grand Ave.": `data/evidence/claims/east-bay-hills-project/commercial-enterprises-extending-north-along-grand-avenue.json`. It opened on 6 March 1926 by Wikipedia, which cites the opening's souvenir program, and in "early 1926" by the East Bay Hills Project. No report of the time was found: the Internet Archive has no Tribune of March 1926.
- **Lakeshore Avenue's shops came late, and by the homeowners' wish.** It was a street of houses about 1919. Shops came "primarily to the west side" from the fall of 1927, the first Stier's Drugs at 3407: `data/evidence/claims/east-bay-hills-project/shops-came-to-lakeshore-avenue-from-1927.json`. A house at 3249 Lakeshore Avenue was moved to 624 Trestle Glen Road in 1936 to make room.
- **The tract sold itself on the train.** "36 minutes by the Key route from San Francisco", in 1922, by the Lakeshore Homes Association's history. In 1920: "San Francsico a 36-minute trip by direct Key service" and "nearness to the shopping center".
- **By 1922 the same sellers counted in minutes by motor car,** and the survey says the houses' garages were part of their plans from the start. The story does not tell it.
- **The freeway.** Interstate 580 passes over both avenues, and took the south side of Lake Park Avenue: `data/evidence/claims/east-bay-hills-project/lake-park-avenue-is-now-freeway.json`. Wikipedia has about 160 houses of Trestle Glen taken for it in the 1950s, citing the Lakeshore Homes Association. Not in the story.

## What is left to see in Grand Lake

- **A trace with a page:** `davidson-stairs`, from Grand Avenue up to Walker Avenue, which LocalWiki says were built to reach the trams on Grand Avenue.
- **The name Trestle Glen,** `trestle-glen-name`, is the valley's and the story links it. It is not among the record's `traces`, and neither is `trestle-glen-stairs`, which is two kilometres up the valley.
- **The paths and stairways of Lakeshore Highlands,** which the survey says were laid out as shortcuts to the line, and photographs one of, from Hillcroft Circle to Larkspur Road. `docs/research/traces.md` has the steps to Northvale and Underhills stations. No trace record was made here.
- **Hearsay, from `docs/research/traces.md`:** the curve of the bank's wall at 3400 Lakeshore Avenue, said to follow the tracks.
- **The walkway where line 18 ended,** between Portal and Carlston avenues, by the East Bay Hills Project. Not looked at, and no trace record was made.
- **A photograph with a record,** of today: `grand-lake-theater-at-night-2019`, from Wikimedia Commons under CC BY 2.0, which leads the page. Commons' category for the theater has sixteen photographs, most of them of the political messages the theater puts on its marquee, which were passed over.
- **Historic photographs seen and not free to use:** the East Bay Hills Project's, of trams at the theater and on Lakeshore Avenue in 1946 to 1948 and of Lakeshore Avenue about 1919, from the Western Railway Museum's archive and John Bosko's, which give no license.
- **Leimert's advertisements of 1918 to 1923 are in the public domain.** The kept texts are OCR with no pictures. The survey says one of 1917 drew a tram flying a resident to San Francisco: the scans are at the Internet Archive, by the issue's date.

## Who was kept out of Grand Lake

The advertisement of 18 April 1920 for Lakeshore Highlands promised "protection for all time against undesirable buildings or class of owners": `data/evidence/claims/oakland-tribune/1920-04-18-protection-against-undesirable-class-of-owners.json`. It is a source of the time in its own words, and the story gives it one sentence, as of that tract. It does not say who. The survey of 2022 speaks of "the racial covenant restricting the race of homeowners and residents", and LocalWiki says the like: both are sources of today, and neither is in the story. The tract's declaration of restrictions was not read. Nothing of the kind was found for the tracts on Grand Avenue.

## Grand Lake's page, in a town page's order

- **Key dates:** 1905, the first tram. By 24 November 1906, lots by the lake. 16 June 1918, Lakeshore Highlands dedicated. 19 July 1919, the first train. 6 March 1926, the theater. June 1948, the last tram. 20 April 1958, the last train.
- **The story,** best first:
    - A tract laid out by the Olmsted Brothers for people who would ride, with paths and stairways as shortcuts to the line.
    - Three lines met at one corner, and the theater that named the neighborhood went up where the trains turned.
    - The sellers' own words: eight or nine minutes from City Hall by two tram lines, the Key Route's express from San Francisco "running directly into the property".
    - Lakeshore Avenue was houses first, and its shops came because the people of the tract wanted them.

## What Grand Lake taught the record

- **A source may say it of a tract and not of the neighborhood.** The strongest words found are of Lakeshore Highlands. `qualifies` has no way to say of what part a source speaks but its reasoning, which no page shows.
- **Two neighborhoods may share a shopping street.** With no boundary, nothing stops a tract being told on two pages. If Trestle Glen gets a record, Lakeshore Avenue's trams and trains are within 250 m of neither center's other street, and each record names its own.
- **A neighborhood with two last trams.** `dates` has one "Last tram", given to the later, with the earlier in its words.
- **A center that is our pick.** No source names a center, and the theater's corner was chosen over Splash Pad Park, which is newer than the trams.
- **The order of train and lots differs inside one neighborhood,** so the story gives days and never says which came first.
