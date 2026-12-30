# Maps of the historic network

Sources for drawing the campaign's own map of the historic East Bay tram network, and the route list to draw it from. Collected on 26 December 2026. The map is in `maps/network/`.

The scans are in `reference/east-bay-maps/`, which git ignores, so they may be missing. Each entry below has the address to fetch it again.

## How to use a source map

The owner's position, from 26 December 2026: where a line ran is a fact, and facts cannot be copyrighted. So a map in copyright is still a usable source of routes. The rest of this list is the working method of the session that collected the maps, not a rule the owner set.

- **Read facts, draw our own.** Take from a map which street a line ran on and between which ends, and draw that on the campaign's own base.
- **Don't trace a map's linework or publish a scan.** A map's drawing, its simplified curves, colors and lettering, belongs to its maker.
- **Avoid OpenStreetMap geometry.** Its license asks for credit and for sharing alike, which sits badly with the site's public-domain promise. The US Census Bureau's TIGER files are public domain and have streets and shoreline.
- **Three kinds of rail, and only one is ours.** Local trams ran in the street. The Key System's transbay trains and the Southern Pacific's suburban electric trains ran to the ferry piers and, from 1939, over the Bay Bridge. Old maps and modern ones mix them. The campaign's map is about the trams.

## The maps

| Shows     | Map                                                                                                                                                                                             | Covers                                         | Rights                                           | Good for                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| 1911      | [Map of Oakland and Vicinity](https://commons.wikimedia.org/wiki/File:1911_Key_System_map.jpg), Gibbs & Hill                                                                                    | Richmond to Hayward                            | Public domain, per Wikimedia Commons             | Telling trams from trains: each company has its own color                                 |
| 1916      | [San Francisco-Oakland Terminal Railways system map](https://purl.stanford.edu/qt187pd3309), as the base of a 1917 boundaries map                                                               | Richmond to Hayward                            | Public domain, per Stanford University Libraries | Placing each line: every cross street is named. 14,872 px wide                            |
| 1926      | [Map of the Key System Transit Co.](https://commons.wikimedia.org/wiki/File:1926_Key_System_map.jpg)                                                                                            | Albany to East Oakland, Alameda                | Public domain, per Wikimedia Commons             | Every station of the Key System's trains, by name. 635 px wide, so not for placing a line |
| 1927      | [Suburban Lines of the Southern Pacific Co. and Key System Transit Co.](https://commons.wikimedia.org/wiki/File:1927_East_Bay_Electric_Lines_and_Key_System_map.jpg)                            | Berkeley to East Oakland, Alameda              | Public domain, per Wikimedia Commons             | The trains only, so a list of what to leave out                                           |
| 1932      | [tundria.com, San Francisco 1932](http://www.tundria.com/trams/USA/SanFrancisco-1932.shtml)                                                                                                     | Richmond to San Leandro                        | In copyright; OpenStreetMap base                 | Its written route list, below                                                             |
| 1938      | "East Bay Electrified Rail Transit", credited to Segregation by Design, seen in a [Reddit thread](https://www.reddit.com/r/oakland/comments/q7hzq7/electrified_rail_transit_east_bay_1938_the/) | Berkeley to East Oakland                       | In copyright                                     | The idea: trams as one dense mesh, trains set apart                                       |
| 1941      | [Where the Key System Used to Go](https://sfstreetcars.co/), an interactive map that also shows 1956 and 2020                                                                                   | North Berkeley to East Oakland, and the bridge | In copyright; Mapbox base                        | The look: one color of line on a nearly blank base. Its list of sources, below            |
| 1939-1941 | "San Francisco-East Bay Rail Lines", calurbanist.com, 2012                                                                                                                                      | Transbay trains                                | In copyright                                     | What a subway-style diagram looks like                                                    |

- **The 1916 map has two catches.** The boundary lines of the 1917 map are drawn over it. And it does not mark which lines are trams and which are transbay trains; use the 1911 map for that.
- **Reading the 1916 map.** North is to the left. A street with track is a double line, with each cross street a named stub. Single thin lines marked `S.P.Co.` are the Southern Pacific. Heavy solid and dashed lines are the town boundaries, not track.
- **What the data assumes from the maps.** A line seen only on the 1911 map is taken to have still been there in 1916. The Southern Pacific's trains are from the 1927 map, the only one that draws them, and are taken to have run on the same streets in 1916.
- **The 1911 map is small outside Berkeley and Oakland.** In Richmond, in Alameda and on the way to Hayward only the streets it names were taken from it.
- **The 1927 map puts the Trestle Glen line one street too far north,** on today's Longridge Road. The strip it letters "ELECTRIC R.R.", behind Trestle Glen Road, is where the trains ran.
- **The 1927 map stops the Piedmont line at 41st Street,** though the trains had run on to Oakland Avenue since 1924. It draws the strip they ran on, lettered "S.F. OAK. TERMINAL RY.", with no line on it.
- **The 1938 map's legend** calls the local trams "East Bay Electric & The Key System". East Bay Electric was the Southern Pacific's train network, so check any line taken from it.
- **The 1941 site draws trams and transbay trains alike,** so it cannot sort them. It is not an independent check on the 1932 list either, because it names tundria.com among its sources.
- **Books the 1941 site names,** not seen by any session: _Key System Streetcars_ by Vernon Sappers, and _The Key System: San Francisco and the Eastshore Empire_ by Walter Rice and Emiliano Echeverria. The first is the likeliest place to check a route in print.
- **Not found:** a ready-made GIS file of the historic lines, and a tram map of the 1920s online. Fred Bain's guide map, in 1920, 1924 and 1928 editions, is said to show the lines and is held by the Oakland Public Library and UC Berkeley. The Berkeley Historical Society lists a 1920 map of Berkeley's transit lines. Neither was seen.
- **The US Geological Survey's sheets do not mark street railways.** `open-questions.md` says what they do draw.

## The date to draw

Draw the network as of 5 December 1932, the date of the route list below. The list exists, and the first closures follow within months. Check each route against the 1916 map, which also shows lines that had gone by 1932. This is a working choice, not yet confirmed by the owner. The site says the peak was the 1920s, so the map must carry its own date.

## Key System tram routes, 5 December 1932

From tundria.com, one enthusiast's compilation that names no sources. **Checked in part against sources of the time:** `line-dates.md` says which entries they confirm and which they contradict, among them the closing dates of routes 14 and 27 and the name of route 8. The table below is still the list as tundria.com gives it. One point agrees with `bay-area-history.md`: the University Avenue section of route 5 closed in 1937, as the University & Ferries line did. Street names are those of 1932; Grove Street is now Martin Luther King Jr. Way, and Hopkins Street in Oakland is now MacArthur Boulevard. `street-names.md` has every street's old and new name.

| No. | Name                   | Route                                                                                                                                               | Closed                                                              |
| --- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Hayward - Richmond     | San Rafael Ferry, Richmond, San Pablo Av., 11th St. (back: 12th St.), 14th St., Melrose, San Leandro, Hayward                                       | North of Ashby Av. 7 Nov. 1933; San Leandro to Hayward 10 Mar. 1935 |
| 2   | San Pablo - Ashby      | 2nd St., Broadway (back: Washington St.), San Pablo Av., Ashby Av.                                                                                  |                                                                     |
| 3   | Grove & W 8th          | 7th St., Pine St., 8th St., Washington St., San Pablo Av., Grove St., University Av., Oxford St., Hearst Av., Arch St.                              |                                                                     |
| 4   | Shattuck               | 1st St., Broadway, Telegraph Av., Shattuck Av., University Av., Oxford St., Euclid Av., Regal Rd.                                                   |                                                                     |
| 5   | Telegraph              | 1st St., Broadway, Telegraph Av., Bancroft Way, Oxford St., University Av., 3rd St.                                                                 | University Av. to 3rd St. 1 Feb. 1937                               |
| 6   | College                | 8th St., Broadway, College Av., Bancroft Way, Oxford St., University Av., Grove St., The Alameda, Kensington and Thousand Oaks                      | Thousand Oaks branch 9 Sept. 1935                                   |
| 7   | E 16th                 | Jefferson St., 13th St. (back: 12th St.), 12th St., 18th St., 16th St. (Foothill Blvd.), Ygnacio Av., 55th Av., to Fleming Av.                      | 31 July 1938                                                        |
| 8   | Arlington              | Jefferson St., 13th St. (back: 12th St.), 12th St., 14th St., Melrose, San Leandro, Hayward                                                         | San Leandro to Hayward 10 Mar. 1935                                 |
| 9   | East Alameda           | 8th & Clay, Clay St., 13th St., 12th St., 14th St., Alameda (Park St. & San Jose Av.)                                                               | 3 May 1933                                                          |
| 10  | Piedmont & Hopkins     | 35th Av., Hopkins St., 14th Av., 18th St., 12th St. (back: 13th St.), Broadway, Piedmont Av., Highland Av., Crocker Av.                             |                                                                     |
| 11  | Oakland & 38th         | Hopkins St., 38th Av., 14th St., 12th St., 13th St. (back: 12th St.), Broadway, 24th St., Harrison St., Oakland Av., Piedmont Av., Rio Vista        |                                                                     |
| 12  | Grand & Hollis         | Yerba Buena & Hollis St., Adeline St., 24th St., Market St., 14th St., Webster St., Grand Av., Oakland Av.                                          | Yerba Buena to Market St. 20 Oct. 1935                              |
| 14  | E 18th & W 16th        | Southern Pacific 16th St. station, 16th St., Wood St., 12th St., 1st Av., 18th St., 14th Av., 21st St., 25th Av., 26th Av., 27th St., Fruitvale Av. | East of 13th & Jefferson 26 Sept. 1943                              |
| 16  | Leona Heights          | 12th St. & Poplar St., 12th St., 18th St., 14th Av., High St., Leona Heights                                                                        | 1 Apr. 1936                                                         |
| 17  | 8th Av.                | Jefferson St., 13th St. (back: 12th St.), 12th St., 18th St., 8th Av., E 28th St. & 13th Av. Peak hours only                                        | 21 June 1933                                                        |
| 18  | Park Blvd. & Lakeshore | Oakmore Rd., Park Blvd., 13th St., 12th St., Broadway, Grand Av., Lakeshore Av., Walavista Av.                                                      |                                                                     |
| 22  | Fruitvale Av.          | E 11th St., Fruitvale Av., Hopkins St.                                                                                                              | 1 Mar. 1937                                                         |
| 23  | 23rd Av.               | E 14th St., 23rd Av., E 27th St.                                                                                                                    | 21 June 1933                                                        |
| 24  | Dwight Way             | University Av., 6th St. (Berkeley), Dwight Way, College Av.                                                                                         | 1 Feb. 1938                                                         |
| 25  | Park Av. - Emeryville  | Halleck St., Park Av., San Pablo Av.                                                                                                                | 27 Mar. 1937                                                        |
| 27  | Cemetery               | Pleasant Valley Av., Piedmont Av., Mountain View Cemetery                                                                                           | 31 Mar. 1937                                                        |
| 31  | Alcatraz Av.           | Adeline St., Alcatraz Av., College Av., Bancroft Way, Telegraph Av. (Berkeley)                                                                      | Renamed G, later K, in Nov. 1934 and counted as a transbay route    |
| CS  | Chestnut St.           | 8th St., Chestnut St., 1st St. (shipyards). Rush hours and Saturdays only. Not an official route name                                               | 19 June 1935                                                        |

A blank under "Closed" means the source gives no closing date before 29 September 1944, where its list stops. `bay-area-history.md` has the end of all tram service, in 1948.

## Not trams: leave off, or draw faintly

The same source's lists of the trains, for telling them apart on other maps.

- **Key System transbay trains,** from the Key System pier: A to 12th St. in Oakland, B to Trestle Glen, C to 40th St. and Piedmont Av., E to the Claremont Hotel, F on Adeline St. and Shattuck Av. to University Av., H on Sacramento St. to Northbrae. G was a shuttle from Sacramento & Delaware to Westbrae. The letters date from November 1934.
- **Southern Pacific suburban trains,** the East Bay Electric Lines, from the Oakland and Alameda piers: in Berkeley on California St., Ellsworth St., 9th St. and Shattuck Av.; in Oakland on 7th St. to Dutton Av., and on 18th St.; in Alameda on Encinal Av. and Lincoln Av., and by way of Fruitvale. All had gone by July 1941.
