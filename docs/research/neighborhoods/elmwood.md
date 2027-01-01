# Elmwood

Researched on 31 December 2026, as the second neighborhood and the first whose trams made a shopping street and not a center laid out to a station. The Oakland Tribune of 1903 to 1913 was searched in the kept texts with `scripts/search_sources.py`, and the web pages read that day are kept in `reference/research-sources/web/neighborhoods/`. Its record is `data/rail/neighborhoods/elmwood.json`.

## The test: Elmwood passes

Elmwood passes as a neighborhood and on its shopping street. It does not pass on a center: no source has anything laid out to lead to a station, and a tram's stop is no station.

- **A scholar calls it a streetcar suburb, twice.** Michael Southworth's paper of 2005, read whole: "streetcar suburbs built from the 1880s to 1920s such as Rockridge, Elmwood, and Piedmont in San Francisco's East Bay". `data/evidence/claims/southworth-2005/streetcar-suburbs-such-as-rockridge-elmwood-and-piedmont.json`. His paper of 1997 says it in its abstract, which is all of it that was read: `data/evidence/claims/southworth-1997/elmwood-a-streetcar-suburb.json`.
- **The plaque says the tram spurred its building.** The Berkeley Historical Plaque Project, on the plaque at Russell and Kelsey streets: "The construction of a streetcar line on College Avenue in 1903, and Berkeley's rapid growth following the 1906 San Francisco Earthquake, spurred Kelsey Tract development." `data/evidence/claims/berkeley-historical-plaque-project/college-avenue-streetcar-spurred-the-kelsey-tract.json`. It is of the part of Elmwood east of College Avenue and north of Russell Street.
- **The heritage association says the tram made the shops.** Susan Cerny's column of 2002 at the Berkeley Architectural Heritage Association: "When the Key System streetcars began running on College Avenue in 1903, the farmland along the route was subdivided for housing and small commercial districts." `data/evidence/claims/berkeley-architectural-heritage/farmland-on-college-avenue-subdivided-for-housing-and-small-commercial-districts.json`. It names the avenue and no neighborhood.
- **The first shops went up where the tram stopped.** Daniella Thompson's essay of 2008 at the same association has the grocer Frederick Koerber build in 1907 "at the junction of Ashby Avenue and College Avenue, where the Key Route's No. 6 streetcar, established in 1905, made a stop", in what "is said to be the earliest commercial building in the Elmwood district". `data/evidence/claims/berkeley-architectural-heritage/koerber-building-where-the-streetcar-made-a-stop.json`.
- **The application of 2026 says both, and is an advocate's.** "When the Key Route's “K” line was established on College Avenue in 1904, the area was no longer considered remote. House-building began in earnest after that": `data/evidence/claims/elmwood-district-application-2026/house-building-began-after-the-line-of-1904.json`. Its addendum has "transit access generated walkable neighborhood retail": `data/evidence/claims/elmwood-district-addendum-2026/elmwood-the-classic-streetcar-suburb.json`.
- **The city's own staff report says nothing of streetcars.** Its history "is based on research presented in the Landmark Application". So no paper of the city's calls Elmwood a streetcar suburb.
- **Berkeley refused the historic district.** The Landmarks Preservation Commission denied it on 4 June 2026 by five votes to four, and the City Council refused the appeal on 15 December 2026, by Berkeleyside of 16 December. The city's notice of decision is item 30 of the council's papers of 28 July 2026. The commissioners' reasons, by Berkeleyside, were the zoning of 1916 and that buildings should be landmarked one by one, not the history above.
- **No source of the time was found that says the tram made the place.** The advertisements below sell the lots on the tram, which supports the story and is not the test.

## The tram came a year and a half before Elmwood Park's lots, and after Berry-Bangs'

- **The tram first ran on College Avenue on 5 May 1904,** every fifteen minutes, up Alcatraz Avenue from Telegraph Avenue and back by Bancroft Way: `data/evidence/claims/berkeley-gazette/1904-05-06-college-avenue-line-started-running-yesterday.json`. The heritage association, the plaque and the application's first pages say 1903, with no source. The record follows the Gazette and holds the other two as saying otherwise.
- **Through trams to Oakland by Broadway began on 20 September 1905,** to "great rejoicing on the part of all the residents in the popular southeastern section of Berkeley": `data/evidence/claims/berkeley-gazette/1905-09-21-through-service-to-oakland-by-college-avenue-and-broadway.json`.
- **Elmwood Park was advertised by 20 December 1905,** as "now ready to be sold", with "electric cars on College ave." and Key Route trains "soon to connect this property with San Francisco via Claremont ave.": `data/evidence/claims/oakland-tribune/1905-12-23-elmwood-park-now-ready-to-be-sold.json`. The day is the heritage association's; the kept Tribune has the issue of the 23rd and not the 20th.
- **The Berry-Bangs Tract came before the tram,** in 1902 and 1903, "when there was a promise of a streetcar line on College Avenue", by the application alone: `data/evidence/claims/elmwood-district-application-2026/land-not-opened-until-a-streetcar-was-promised.json`. So Elmwood has both orders, and the story says each only of its own tract.

## What Elmwood is today

- **Bounds, which sources give loosely.** Wikipedia has the tract of 1905 between Claremont and College avenues and Prince and Russell streets, and the widest Elmwood not past Telegraph Avenue, Dwight Way or the Oakland line. A page draws none.
- **One town.** No source read puts part of Elmwood in Oakland. Rockridge is the neighborhood to the south, across the city line, on the same tram.
- **Its center is College Avenue at Ashby Avenue.** The application's caption has the corner "the heart of the Elmwood business district", and Wikipedia centers the shops on it. No source names a center apart from the shops, so it is our pick. **The point: 37.8571, -122.2531,** the corner in `maps/addresses/data/berkeley.json`.
- **Its shops are two blocks of College Avenue,** from Russell Street to Webster Street: 28 buildings, 25 of which the staff report counts as of 1907 to 1928. Three are city landmarks: the Strand Theater of 1914 at 2966, now the Elmwood, the Mercantile Trust Company's bank of 1925 at 2959, and the hardware store of 1923 at 2947.
- **Claremont is the neighborhood to the east,** Duncan McDuffie's tract across Claremont Avenue, sold in the same years. Advertisements of 1905 and 1912 put Elmwood Park "in the fashionable Claremont district". Wikipedia's category of streetcar suburbs holds Claremont, and no source read says it.
- **The shops at College Avenue and Derby Street,** four blocks north, are a second and smaller group. No source read ties them to the tram.

## Elmwood's lines

By their ids in `data/rail/services/`. Elmwood's record names the first three by hand.

| Service         | What it was                                                       | In Elmwood                                                                  | What ties it to Elmwood                                                                                                                                      |
| --------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `key-6`         | The College Avenue tram to Oakland by Broadway, number 6          | Through trams from 20 September 1905 to 30 September 1946                   | "Where the Key Route's No. 6 streetcar, established in 1905, made a stop". "Take College avenue cars", a builder's words of 1910                             |
| `key-31`        | The tram up Alcatraz Avenue and along College Avenue, later the K | From 5 May 1904, the first tram on the avenue, to 30 September 1946         | "ELMWOOD PARK (College ave. cars from South Berkeley to Ashby ave.)", 1906. No source names the service: its streets are the claims'                         |
| `key-claremont` | The Key Route's train to the ferry by Claremont Avenue            | Down Claremont Avenue from 1907, by the service's record, a few blocks east | "Key Route cars soon to connect this property with San Francisco via Claremont ave.", 1905. Only the sellers' promise: no source names a station for Elmwood |
| `ot-ashby`      | The Ashby Avenue tram to the Claremont Hotel                      | 10 March 1909 to April 1928, crossing College Avenue on Russell Street      | Only its place: it crossed College Avenue a block north of the center. No source read names it of Elmwood. On the record, as a line through the middle       |
| `key-24`        | The Dwight Way tram                                               | From 25 February 1909 to 1938, ending at College Avenue, at the north edge  | Only its place. Left off                                                                                                                                     |

- **A map of 1907 of Elmwood Park,** at the Berkeley Historical Society, catalog number 1978.043.057, shows by its catalog entry "Electric Railway lines on Telegraph, College, Claremont with proposed Key Route Station Russell/Claremont". The map was not seen, and no claim was made of it.
- **The Ashby Avenue tram was sold as making shops, but at another corner.** An advertisement in the Tribune of 25 November 1906, for Telegraph and Ashby avenues: "the Ashby avenue car line will make this one of the best business corners in Berkeley". No claim was made of it.
- **The last tram.** Lines 6 and K went to buses on 30 September 1946, by the Western Railroader. The heritage association has the College Avenue trams "not removed until 1947" and the application has the tracks removed in 1947, which may be the rails and not the trams.

## Elmwood's tracts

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

## What made Elmwood a neighborhood

- **The shops at the tram's stop.** Koerber moved his grocery into his building of 1907 and lived over it: `data/evidence/claims/berkeley-architectural-heritage/koerber-grocery-moved-to-college-and-ashby.json`. By 1911 he owned three buildings in a row, by the essay. The application quotes the essay as five and the staff report says seven: follow the essay. The building is 2956 College Avenue in the application and 2944 in the staff report.
- **What the shops were.** The application: "a grocery, a pharmacy, a barber shop, creamery, dry cleaners, shoe repair, and a wood and coal yard", then the Strand's moving pictures in 1914, and in the 1920s a bank, bakeries, a hardware store and a florist. No claim was made of the list.
- **The soda fountain.** The Elmwood Pharmacy and Soda Fountain at College Avenue and Russell Street, 1921 to 2008, which the plaque project calls "the heart of the Elmwood": `data/evidence/claims/berkeley-historical-plaque-project/elmwood-pharmacy-and-soda-fountain-from-1921-to-2008.json`. A cafe there keeps its counter, by the same page.
- **Zoning began here, and is not in the story.** Berkeley's first decision under its zoning ordinance of 1916 made Elmwood Park a district of single-family houses and left the lots on College Avenue to shops, by the staff report. It is why the shops stayed on the tram's street and off the side streets. It is also the best-known fact about Elmwood today, and sources of today tie it to keeping people out: see "Who was kept out of Elmwood" below. The story leaves the zoning out whole, since telling half of it would mislead.
- **A freeway that was not built.** In the 1950s neighbors and merchants, meeting at the soda fountain, stopped a plan to run a freeway down Ashby Avenue, by the plaque project. Not of the trams.
- **A school, a library, a park:** John Muir School on Claremont Avenue, the Claremont branch library and Willard Park, by Wikipedia. None is tied to the trams by a source read.

## What is left to see in Elmwood

- **Traces with a page:** none. No record in `data/rail/traces/` is in Elmwood.
- **Not traces, and still there:** the shop buildings of 1907 to 1928, with Koerber's at the corner, and Breed & Bancroft's sandstone pillars. The application's caption of a photograph of the 1950s says both pillars at College and Ashby avenues stood then, and a local wiki has the gates standing. How many stand now was not checked.
- **Photographs with a record,** both of today, from Wikimedia Commons under CC BY 2.0, credit Sharon Hahn Darlin: `elmwood-cafe-at-college-avenue-and-russell-street-2012`, which leads the page, and `shops-on-college-avenue-at-night-elmwood-2012`, whose building at the left is Koerber's of 1907. Commons' category for Elmwood holds 27 photographs, all by two makers and all of today. The rest are shop fronts and interiors.
- **Historic photographs seen and not free to use:**
    - "The No. 6 streetcar at College and Ashby, looking south, in 1946", by Addison Laflin, on page 18 of the application. It is the picture the page wants. It was never shown to be published, and a maker at work in 1946 has not been dead 70 years.
    - A view south on College Avenue from the Safeway store in 1944, with a tram, in the application as "Found on-line".
    - A tram at College Avenue and Parker Street about 1940, in the Western Railroader of February 1959, on the heritage association's page. That issue would need its notice looked for and its renewal searched.
    - The Berkeley Historical Society's "College Ave, Elmwood", 1978.001.0241, of the 1930s, and its K line car at College Avenue and Parker Street in 1948, 1978.001.9611. Its catalog states no rights.
- **A brochure or an advertisement with a picture, printed before 1931,** would be in the public domain. Breed & Bancroft's brochure of 1905 is at the heritage association, which shows its elms on the tour's page. No scan free to copy was found.

## Who was kept out of Elmwood

No deed or advertisement of Elmwood was read that gives a restriction by race in its own words. The Tribune's advertisements of 1905 to 1913 in the kept texts promise "building restrictions, which guarantee first-class buildings", and the brochure "No saloons". The application says Elmwood Park had no deed restrictions on use. Sources of today say more, none in words of the time: a commissioner, in Berkeleyside of 5 June 2026, that segregation in Elmwood "was enforced by racist language in the deeds to many homes"; KQED in 2020 and Wikipedia that the zoning of 1916 was meant to keep out a Black dance hall and a Chinese laundry; and Wikipedia, after Rothstein's "The Color of Law", that a white owner who let his house in Elmwood to a Black teacher in 1958 was barred from federal mortgages. By the rule above the story has no sentence of it. It was not searched for further.

## Elmwood's page, in a town page's order

- **Key dates:** 5 May 1904, the first tram. 20 September 1905, through to Oakland. By 20 December 1905, Elmwood Park's lots. 1907, the first shops. 30 September 1946, the last tram.
- **The story,** best first:
    - The first building of shops went up in 1907 at the corner where the tram stopped, and its grocer lived upstairs. The shops still line two blocks of the tram's street.
    - The sellers of 1905 and 1906 sold the lots on the tram in so many words, and a builder of 1910 told buyers to "Take College avenue cars."
    - The tram came to open farmland, on 5 May 1904, every fifteen minutes, and the houses followed.
    - Also worth a sentence each: the tract was first Elm Terrace, its elms came from the Kelsey ranch, and its pillars of 1906 marked the way in.

## What Elmwood taught the record

- **A shopping street is also the center.** The schema keeps a center apart from a shopping street, since Northbrae's differ. Elmwood's are one place, and no source names a center of its houses. The record's center is our pick, and says so.
- **`center` and `shopping street` come close.** The schema's `center` covers shops that gathered at a station. Elmwood's gathered at a tram's stop on a street. The record counts that as `shopping street` only.
- **The qualifying words name the street, not the neighborhood.** The strongest sentence for the shops is of "College Avenue", and the plaque's is of the Kelsey Tract. A `qualifies` entry may not be inferred, so each entry's reasoning says how the words are Elmwood's. A neighborhood on a long tram street shares its sources with its neighbors: the same sentence is Rockridge's too.
- **Two tracts, two orders.** Berry-Bangs sold before the tram and Elmwood Park after. "Tram first" or "lots first" can only be said of a tract, never of the neighborhood.
- **A train tied only by the sellers' promise.** `key-claremont` is on the record because the advertisements sell the lots on it. No source has Elmwood's people ride it, and the record marks it inferred.
- **The thing a place is known for may be outside the rules.** The zoning of 1916 is in no field and no sentence. A reader who knows Elmwood will look for it.
- **A page with no trace.** Northbrae has three. Elmwood's buildings are of the tram's years and are no trace by `.claude/rules/trace-records.md`, so its page has photographs of today and nothing under "what is left".
- **A line left off Elmwood's record:** `key-24`, tied only by its place, at the north edge. `ot-ashby` is on it though no source names it of Elmwood: it crossed College Avenue on Russell Street, a block from the center.
