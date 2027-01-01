# Dimond

Researched on 31 December 2026, as the first neighborhood east of Lake Merritt. The Oakland Tribune of 1903 to 1913 and the directories were searched in the kept texts with `scripts/search_sources.py`. The web pages read that day, the Oakland Heritage Alliance's newsletter of 1986 and the San Francisco Call's page of 1896 are kept in `reference/research-sources/web/neighborhoods/dimond/`. Its record is `data/rail/neighborhoods/dimond.json`.

## The test: Dimond passes, on its center

Dimond passes on one source, for its center. No source read calls it a streetcar suburb.

- **The Oakland Heritage Alliance's history says the two lines made the corner.** Douglas S. Brookes, "The Early Years of the Dimond District", Oakland Heritage Alliance News, fall 1986, page 3: "Electrified in 1893, both these lines encouraged settlement of the area and development of a business district where they met at Fruitvale and Hopkins." `data/evidence/claims/oha-news-1986/car-lines-encouraged-a-business-district-where-they-met.json`. Hopkins Street is MacArthur Boulevard today, and the corner is the one the neighborhood is centered on.
- **Its word is "encouraged", not "made".** The paragraph after names what else drew settlers: the terrain, the view, the climate "and the easy access to downtown and the ferries". So the record qualifies it on `center` alone, where the source names the place the shops gathered, and not on `neighborhood`.
- **The file is a scan with no text.** It was read by eye, page by page. Cite its claims, and read the scan again before quoting more.
- **No paper of Oakland's own was found.** Neither the Cultural Heritage Survey nor the General Plan's text on the Dimond is online. The planners' guide of 2015 says nothing of trams: `data/evidence/claims/apa-norcal-dimond-2015/centered-on-fruitvale-avenue-and-macarthur-boulevard.json`.
- **A stronger sentence was seen and cannot be cited.** An essay on the Laurel and the Dimond, which looks to be Dennis Evanosky's from the MacArthur Metro of August 2014, says shops and beer gardens "sprouted up near the ends of these lines" and "became shopping centers". It was read only as a copy with no byline on a blog, `rosamondpress.com/2016/05/26/laurel-district/`, and the paper's own address is dead. No claim was made.
- **Not sources:** Wikipedia's category, which cites nothing, and whose article says nothing of trams; a real estate agent's page that calls it a streetcar suburb.
- **Sources of the time show the trams and do not say they made the place.** The San Francisco Call of 13 April 1896 has Dimond "reached from the City by the broad-gauge and the Highland Park electric road" and roads "diverging from the electric-car terminus". The claims are in `data/evidence/claims/san-francisco-call/`, each named `1896-04-13-`.

## The tram came first

- **Horse trams from about 1875.** The heritage alliance has the line "put through" in 1875, and chicagorailfan's table has horse cars on Hopkins Street from that year. It is also the year the company was formed, by LocalWiki, so the first tram may be later. `docs/research/open-questions.md` has the question.
- **Electric from 1 April 1893:** `data/evidence/claims/hanson-1959-03/1893-04-01-opened.json`.
- **The tracts whose days are known came after:** the Prospect Hill Tract was "built up in the late 1880s", the Rhoda Tract was "new" in May 1906, and School Street Terrace opened on 5 December 1909.
- **The settlement is older than the tram.** Friedrich Rhoda planted cherries here from 1859, and Hugh Dimond bought his 267 acres in 1867 and moved in in 1877, by the heritage alliance. So the story says the order of the shops and of the tracts it names, not of the place.

## What Dimond is today

- **Its center is Fruitvale Avenue at MacArthur Boulevard.** The planners' guide: "The Dimond is centered at the intersection of Fruitvale Avenue and MacArthur Boulevard." Wikipedia and a resident's note on LocalWiki say the same. **The point: 37.8003, -122.2163,** the corner in `maps/addresses/data/oakland.json`.
- **Bounds, on which sources differ.** The planners' guide gives bounds from before the freeway and says the name now means mostly the shops. The directory of 1908 gives others. LocalWiki splits it into Upper Dimond, Lower Dimond and more. A page draws none.
- **One town.** It joined Oakland in 1908 by the heritage alliance, and in 1909 by LocalWiki and the history of the Sausal Creek watershed. The story gives no year.
- **The name.** First "Upper Fruitvale". "Dimond District" from the 1880s, by the heritage alliance, said "diamond". The directory of 1908 has "DIMOND or UPPER FRUITVALE": `data/evidence/claims/husted-directory/1908-dimond-or-upper-fruitvale.json`. The post office of 1891 was Dimond.
- **The freeway.** Interstate 580 runs through it, a block south of the corner. Nothing citable was found on its building here, so the story leaves it out.

## Dimond's lines

By their ids in `data/rail/services/`. The built map draws three within 250 m of the corner, and all three are on the record.

| Service  | What it was                                               | In Dimond                            | What ties it to Dimond                                                                                                                  |
| -------- | --------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `key-10` | The Hopkins Street tram from downtown by 14th Avenue      | About 1875 to 26 September 1943      | The heritage alliance's line of 1875 "to Hopkins Street as far as Fruitvale Avenue". "Take Dimond car at Thirteenth and Broadway", 1910 |
| `key-22` | The Fruitvale Avenue tram from the Southern Pacific depot | 1891, by the record, to 1 March 1937 | "Riding up Fruitvale to Hopkins". "Fruitvale avenue car to School street", 1910                                                         |
| `key-15` | The Hopkins half of route 10 under its own number         | 26 September 1943 to 27 March 1948   | Only its place, through the corner. Named with `inferred`                                                                               |
| `key-18` | The Park Boulevard tram                                   | 950 m west, across the canyon        | The Tribune of 16 July 1911 has walkers reach Dimond Canyon by the "Fourth avenue line". It is Glenview's. Left off                     |
| `key-14` | The tram to Fruitvale Avenue and East 27th Street         | 1,100 m south                        | Only its place. Left off                                                                                                                |

- **"The Dimond car" is taken to be `key-10`.** Advertisements of 1909 to 1913 name it, boarded at Thirteenth Street and Broadway. An advertisement of 1907 has Dimond the "terminus 13th ave. cars", and one of 1912 has an "Altenheim station" on it. No source read gives its streets downtown.
- **The loop.** The horse trams turned on a loop of six blocks at the corner, by the heritage alliance. The Western Railroader of March 1959 has it run beside Fruitvale Avenue to Nicol Avenue, and a turntable "in Dimond Canyon". No track of the loop has a record.
- **The line went on east to 35th Avenue,** into the Laurel. When it was built was not found: `ot-macarthur-blvd` says so.
- **The Key Route's planned line.** Advertisements of 1911 for Fourth Avenue Terrace have a "Key Route right-of-way" through that tract. Nothing was built, and it was not looked into.

## Dimond's tracts

| Tract                 | Seller                 | Lots on sale          | Tram then              |
| --------------------- | ---------------------- | --------------------- | ---------------------- |
| Prospect Hill Tract   | Not found              | "Built up" late 1880s | Horse trams            |
| Dimond Tract          | Not found              | Before July 1905      | Yes                    |
| Rhoda Tract           | Stotts & Rhoda         | "New" 12 May 1906     | Yes: "near cars"       |
| School Street Terrace | Bright-Merrill Company | 5 December 1909       | Yes: "take Dimond car" |
| The hayfields         | The Realty Syndicate   | After 1908            | Yes                    |

- **The heritage alliance's map of 1905** names the Dimond Tract, the Ellen Rhoda Brendenmuhl Tract, the Alfred Rhoda Tract, the Prospect Hill Tract, "Realty Synd." and Dodson's ranch. Its map of 1910 adds a Shoemaker Tract down Fruitvale Avenue. Which of the Rhodas' tracts the advertisement of 1906 sells was not worked out.
- **School Street Terrace is at the edge.** Three blocks east of Fruitvale Avenue at School Street. Its sellers called it "Upper Fruitvale" and "North Fruitvale". The Tribune of June and July 1912 has it renamed, as "Oakland Heigh U" and "Oakland Highlands" in the OCR. It is on the record because its sellers gave it Dimond's other name and sent buyers by the Dimond car.
- **The last row is not on the record.** The Realty Syndicate "purchased most of the hayfields above Hopkins and sold them out in lots for houses": `data/evidence/claims/oha-news-1986/realty-syndicate-sold-the-hayfields-above-hopkins.json`. The Syndicate was the land company of the trams' owners. Under what tract names it sold here was not found, so the story names it and the record holds no tract of it. Tax lists of 1911 and 1912 have the Syndicate's land north and east of the Dimonds' last acres.
- **Not Dimond's:** Fourth Avenue Terrace and Fourth Avenue Heights, of Wickham Havens, are west of the canyon on the Park Boulevard tram, and are Glenview's. W. H. Moore sold the former from an office at Hopkins and Millbury streets, "at Dimond".
- **Later, and not looked into:** Dimond Terrace, in deeds of 1912; Dimond Vista, 1912; "HopkinsTown", of September 1922, by a history blog.

## What made Dimond a neighborhood

- **The corner.** The heritage alliance has the Hermitage, a roadhouse of 1878, on the northeast corner, a grocery on another from 1905, and shops along Hopkins Street to the foot of the Altenheim's hill. The Tribune of 23 December 1905: "In DImond there is another business district". The directories of 1903 to 1938 have a Dimond Cash Store, a drug store, a branch library at 2137 Hopkins Street and a merchants' association, and were not worked through.
- **The beer gardens.** Tepper's, Neckhaus's and Bauerhofer's, on Hopkins Street. San Franciscans "would come over by ferry and trolley": `data/evidence/claims/oha-news-1986/a-sunday-out-by-ferry-and-trolley.json`. Prohibition ended them.
- **The canyon.** "A famous picnic ground" in 1896, and in 1911 "the popular outing point" that excursionists reached by "the DImond cars". The city bought Dimond Park in 1917.
- **The Altenheim,** the Germans' home for the old, opened in 1896 on the hill the line crossed.
- **A Dimond Improvement Club** by 1912, with a hall on Fruitvale Avenue by 1923.

## What is left to see

- **No trace has a record.** Candidates, none looked at on the ground:
    - Charlie Tepper's hotel, which the heritage alliance had standing in 1986 "behind stores at 2030 MacArthur Blvd."
    - A bell of 1896 in Dimond Park that "originally hung in a streetcar barn", by the business association's page, `embracedimond.com/history/`. Which barn was not found.
    - The little frame station on Hopkins Street, which the Tribune's "Knave" of 8 November 1970 has standing behind the old American Legion hall. That is a search engine's snippet: the page is at Newspapers.com and was not read.
- **A photograph with a record:** `hopkins-street-into-dimond-1910`, by the Bushnell Photo Co, looking west down Hopkins Street into the shops. The Oakland Public Library gives it as in the public domain. It shows no tram. It leads the page.
- **Photographs seen and not free to use:**
    - A tram at the corner on 27 September 1940, at the Oakland Public Library by Calisphere, marked "Copyrighted".
    - The Highland Park and Fruit Vale's double-deck electric tram, at the Los Angeles Public Library, with no statement that it is in the public domain. The Bancroft Library's Graves collection has three of the company's trams, undated, which need the rules of `docs/research/photographs.md` worked through.
    - The newsletter's cover: the corner with the Hermitage and a tram at the edge, from the Oakland History Room, undated.
- **Free to use, and not given a record:** "Tepper's Garden on Hopkins St", 1909, at Calisphere, which the library gives as in the public domain. It was not looked at.
- **Wikimedia Commons has no photograph of the shops today.**

## Who was kept out

The advertisement for School Street Terrace of 13 March 1910 lists "the restrictions in force: No saloons; no Japanese, Chinese or Negroes": `data/evidence/claims/oakland-tribune/1910-03-13-school-street-terrace-restrictions.json`. It is a source of the time in its own words, and the story gives it one sentence, as of that tract. It was read as OCR and not on the scan. W. H. Moore's advertisements of 1911 call his tract at Dimond "restricted" and say no more. No deed was read.

## Dimond's page, in a town page's order

- **Key dates:** about 1875, the first horse trams. 1 April 1893, electric trams. By 12 May 1906, the Rhoda Tract's lots. 1 March 1937, the last tram on Fruitvale Avenue. 27 March 1948, the last on MacArthur Boulevard.
- **The story,** best first:
    - The shops are where two tram lines met, and are still there.
    - San Francisco came out on Sundays by ferry and tram, for the beer gardens and the canyon.
    - Sellers of lots told buyers to "take Dimond car".

## What Dimond taught the record

- **A source may say less than "made".** The one sentence that passes the test says "encouraged". `qualifies` has no way to hold the strength of a source's word but its reasoning, which no page shows.
- **A name that moved.** The place was Upper Fruitvale, and its tracts were sold under that name. The record cannot say a tract was sold as another place's but in a reasoning.
- **A seller with no tract.** The Realty Syndicate's lots have no tract name found, so `tracts` cannot hold them.
- **The story has no end of its own.** The freeway is the part that was left out, for want of a source.
- **Lines left off Dimond's record:** `key-18` and `key-14`, each tied only by its place.

## Not found

- **A paper of Oakland's own,** a survey or a landmark file, on the Dimond.
- **The original of the essay on the Laurel and the Dimond,** and Dennis Evanosky's book on the Laurel. Erika Mailman's "Oakland's Neighborhoods", Beth Bagwell's "Oakland: The Story of a City" and Mitchell Schwarzer's "Hella Town" were not read.
- **The Tribune's "Knave" of 8 November 1970,** "Memories Linger for Dimond District Pioneers", pages 121 and 124 at Newspapers.com.
- **The first day of the horse trams,** and of any tract's sale but School Street Terrace's.
- **Who sold the Dimond Tract and the Prospect Hill Tract.**
- **When the tram went on east of Fruitvale Avenue,** and the streets of the loop.
- **A photograph of a tram in Dimond that is free to publish,** and any photograph of the shops today.
- **Searched:** the kept texts for Dimond with car, line, tract, lots, canyon, picnic, resort, restricted, improvement and station, and for School Street Terrace, Millbury and the Highland Park road. The web, for Dimond with streetcar, "streetcar suburb", the Dimond Improvement Association, the heritage alliance, the Cultural Heritage Survey, Calisphere and Wikimedia Commons. The California Digital Newspaper Collection and Newspapers.com turned a script away.

## The neighbors, for the next session

- **Laurel** has the like story, from the same essay that cannot be cited and from LocalWiki: the tram reached Hopkins Street at Liese Avenue in 1907, and the sellers opened offices at the end of the line. LocalWiki also has it "still sparsely populated" in 1912.
- **Fruitvale:** the history of the Sausal Creek watershed, by Lisa Owens-Viani for the Friends of Sausal Creek in 1998, has the trams "encouraging even more people to settle in the Sausal watershed". It gives 1882 for electric trams, which is wrong by eleven years.
- **Glenview:** the Tribune of 1910 and 1911 sells Fourth Avenue Terrace and Fourth Avenue Heights on the Fourth Avenue tram, "running not only TO, But THROUGH the tract". No source of today was read for it.
