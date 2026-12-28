# Lines and streets the map data lacks

What sources say about lines of the old network that `maps/network/network.json` does not hold, and about the streets of lines it holds only in part. Written for a session with no browser, to draw from. Started on 27 December 2026. `open-questions.md` says where each search was made and what is still not known.

## How to read this file

- **Each section is one line or one stretch,** with its company, its streets in order, its years, and under "Sources say" each source's own words.
- **Words in quotation marks are the source's own,** copied exactly. Those from the Railroad Commission's volumes are OCR text and keep the OCR's misread letters, such as "eity" for "city". Read the scan before any go in front of a visitor.
- **`read`** means the source names the street in words. **`inferred`** means the street was worked out from what the source says and is not named there. Nothing here was read from a drawn map.
- **Today's name** is given where it is known. Where it is a guess, the text says so.
- **No date here has a claim yet** in `claims.json`. The words to make one from are here.

## The source

All but the last section come from one source, new to the research: the printed _Decisions of the Railroad Commission of the State of California_, volumes 1 to 31, which cover 1911 to June 1928. The Internet Archive has all 31 as scans with OCR text, open to read without an account, at addresses of the form `https://archive.org/details/california-railroad-commission-decisions_30`, where the number is the volume. `maps/network/sources.json` has them as `railroad-commission-volumes`.

- **How they were read,** on 27 December 2026: as the OCR text of each volume, in the owner's browser. Every heading that names the San Francisco-Oakland Terminal Railways, the Key System Transit Company, the Oakland Traction Company or the East Shore and Suburban was listed, and those about track were read. Then each volume was searched for about twenty street and line names near a company's name, and the hits were read.
- **The volumes print only some decisions.** Others are listed as "not printed" at the end of a volume. The closings of the Broadway Terrace, Ashby Avenue and Santa Clara Avenue lines in 1928 are not printed in volume 31.
- **Nothing after June 1928 is there.** Volumes 32 on, which would hold the closings of the 1930s, were not found on the Internet Archive under this name.
- **A page number** is the one the OCR shows in the running head. A decision number is given as the OCR has it, with the likely true number where the OCR is plainly wrong.

## Lines the data does not hold

### Southern Pacific trams from the 16th Street station to Alameda, and trains from 14th and Franklin streets to the Alameda pier

- **Company:** Southern Pacific. Two services that shared Webster Street and the Harrison Street bridge over the estuary.
- **Streets, as far as the sources go:**
    - The 16th Street station to a station at 14th and Franklin streets. `read` for the two ends only. The streets between are not named; `open-questions.md` has the question of 18th Street or 20th Street, which is this same track.
    - Webster Street from 20th Street to 6th Street. `read`.
    - The Harrison Street bridge to Alameda. `read`.
    - In Alameda: not named. One service ran to the Alameda pier and the other "into Alameda".
- **Years:** running in 1914. Leave to stop "on or after December 27, 1923". The War Department wanted the bridge altered or gone by 31 December 1923. The Webster Street track stayed: from June 1926 the Key System shared it.
- **Sources say:**
    - Volume 24, pages 213 to 214, decision 12906 of 7 December 1923, case 1911: "Southern Pacific Company operates across the Harrison street bridge a suburban service between Fourteenth street, Oakland, and the Alameda pier, also a street car service from the Sixteenth street station, Oakland, into Alameda."
    - The same: "The franchise under which Southern Pacific Company now operates its cars on Webster street, forming part of both of the above mentioned lines, expires on March 6, 1930."
    - The same, the order: "Southern Pacific Company may cease the operation of the above lines on or after December 27, 1923".
    - Volume 5, pages 560 to 561, decision 1863 of 1914, on the Southern Pacific's fares in Oakland: "The line from Sixteenth street depot to the Fourteenth and Franklin streets depot parallels the Key Route Twenty-second street line as far as Broadway."
    - Volume 29, page 183, a complaint of the City of Oakland against the Southern Pacific, decided about December 1926: "On June 29, 1926, the Commission made its Decision No. 17028 (Application. Хо. 12934) permitting joint use of tracks on Webster street from Sixth street to Twentieth street by Key System Transit Company and Southern Pacifie Company."
- **Not known:** the streets in Alameda, the streets between the two Oakland stations, and the last day.

### The San Lorenzo branch

- **Company:** Oakland, San Leandro and Haywards Electric Railway; by 1927 the Key System Transit Company.
- **Streets:** from the Hayward line at East 14th Street and Telegraph Road, south-east along Telegraph Road to the end of track in San Lorenzo, 1.49 miles. `read`.
- **Today's names:** East 14th Street is there still, in San Leandro. Telegraph Road is probably Hesperian Boulevard, which leaves East 14th Street to the south-east and reaches San Lorenzo; that is this session's guess, from no source. `street-names.md` has a different Telegraph Road, in Oakland.
- **Years:** built under county ordinances of 1890, 1893 and 1914. Leave to close on 14 October 1927. `line-dates.md` has the last day as 3 November 1927.
- **Sources say:**
    - Volume 30, pages 476 to 480, decision 18919 of 14 October 1927, application 18833 as the OCR has it: "The braneh line, herein proposed to be abandoned, extends from a junetion with the Hayward line of applieant at East Fourteenth street and Telegraph road, southeasterly over and along Telegraph road to the end of track in San Lorenzo, a distance of 1.49 miles".
    - The same: "Ordinance No. 27, dated October 20, 1890. Ordinanee No. 47, dated February 20, 1893. Ordinanee No. 187, dated June 29, 1914."
    - The same: "Service over the branch line is given by means of a one-man ear operating on a twenty-minute headway". The junction is called San Lorenzo Junction.
    - The same, the order: leave "to discontinue the maintenance and operation of its San Lorenzo branch street ear line; between the junction of said branch line with the Oakland-Hayward line and the end of the track in San Lorenzo".
- **Not known:** where in San Lorenzo the track ended. 1.49 miles along the road from the junction would place it.

### The Oakland, Antioch and Eastern's trains over the Key Route

- **Company:** Oakland and Antioch Railway, later the Oakland, Antioch and Eastern, by 1924 the San Francisco-Sacramento Railroad. Not a tram: an interurban train that used the Key Route's track to the pier.
- **Streets:** a junction at 40th Street and Shafter Avenue; 40th Street to Spring Street; Spring Street across Adeline Street; a private right of way across San Pablo Avenue; Yerba Buena Avenue; then under the Southern Pacific's main line and along the fill to the pier. `read`.
- **What this gives the data:** the company's own line came down Shafter Avenue to 40th Street, which is the line the second reading saw on the 1916 map. And the Key Route's Piedmont line had double track on 40th Street at Shafter Avenue, which bears on the question of 40th or 41st Street.
- **Years:** by an agreement of 30 January 1911; running in 1924.
- **Sources say:**
    - Volume 25, decision 14421 of 31 December 1924, on a collision on the Key Route fill: "The trains of the San Francisco-Sacramento Railroad operate over the traeks of the Key System Transit Company's Key Division from the junetion at 40th street and Shafter avenue, Oakland, to the Key Route pier and are operated over the double track of the latter сош- pany on 40th street to Spring street, thence along Spring street to and across Adeline street, thence along private right of way to and across San Pablo avenue, thence along Yerba Buena avenue to private right of way".
    - The same: "an agreement dated January 30, 1911, between San Francisco, Oakland and San Jose Consolidated Railway" and "Oakland and Antioch Railway".
- **Not known:** Spring Street's name today, and the company's own streets north of 40th Street.

### Lines known only by name, from chicagorailfan

The table at `https://chicagorailfan.com/bcoakrte.html` was read whole as a web page on 27 December 2026. It gives no streets. These rows name lines the data does not hold. Each row is the line's name, the bus number of the 1970s, the tram number after 1928 and before it, the first company, the years horse cars and electric cars began, and the day trams ended.

- **Sacramento Street local trams,** route 33: "88 Sacramento St. 88 33 - 1926 2/28/32". The page says of routes 31, 32 and 33: "local streetcar services operating over trans-bay trackage, operationally a separate division." So route 33 ran on the Key Route's Sacramento Street track, which the data holds as `key-sacramento`, from 1926 to 28 February 1932. Which part of it is not said.
- **90th Avenue,** route 26: "90 90th Ave. 56 26 - 1911 1/15/32". No streets.
- **The Richmond routes:** "Routes 28-29-30 were local routes in Richmond." The rows: "76 7th St. (6th St.) 69 28 - ES&S 1905 7/ 3/32", "74 23rd St. 69 29 - ES&S 1905 7/ 3/32" and "72 Richmond (Richmond Ferry) 72 30 - ES&S 1902 11/ 7/33". So the line to the ferry was route 30 and ran to 7 November 1933.
- **East 8th Street and 5th Avenue:** "96 E. 8th St.-5th Ave. 14 - - EOSR 1892 3/ 9/31". The first company was the East Oakland Street Railway.
- **West 16th Street:** "W. 16th St. (disc.) 88 12 F OCSR 1893 6/27/48".
- **The Richmond shipyard railway,** which the data does not hold: "in operation from 1/18/43 to 9/30/45", "using portions of the Southern Pacific 9th Street line and new trackage paralleling the Southern Pacific steam main line, and using the San Pablo streetcar route in and out of downtown Oakland".

## Streets of lines the data holds in part

### Shattuck Avenue between University Avenue and Center Street: which side each company was on

- **Bears on:** `sp-shattuck`, `key-berkeley`, `ot-shattuck-south`, `ot-oxford-bancroft`, `key-3`, `key-4`.
- **What the source settles:**
    - The block in the middle was the Southern Pacific's station grounds, about 100 feet wide.
    - **The Southern Pacific's two tracks were on the west side,** west of the station grounds. `read`.
    - **The Key System's train track was on the east side,** which had been called Stanford Place. `read`.
    - At Addison Street in 1925 there were four tracks in all: two of the Southern Pacific's, one of the Key System's trains and one of the Key System's trams.
- **What it does not say in so many words:** which side the tram track was on. A franchise of April 1900, in `line-dates-evidence.md`, routes the trams by "Bancroft to Shattuck, Stanford Place, University", and Stanford Place is now shown to be the east side. So the east side for the trams is `inferred`.
- **South of Center Street** the Southern Pacific kept a strip 35 feet wide in Shattuck Avenue, and a "park or grass plot" lay in the avenue between Allston Way and Center Street.
- **Sources say,** all from volume 27, pages 191 to 200, decision 15634 of 13 November 1925, applications 11543, 11582 and 11625:
    - "There is, at Addison street, a double track interurban line of the Southern Pacific Company, a single track interurban line of the Key System and a single track street ear line of the Key System, in addition to two-way vehicular traffie on either side of the street."
    - "the westerly side of Shattuck avenue, including the Southern Pacifie interurban tracks, is separated from the easterly side by the width of the Southern Pacifie station grounds, a distance of about 100 feet."
    - The land sold is "that portion of its station reservation in the city of Berkeley lying пога of Addison street, south University avenue, and between the east and west branches of Shattuck avenue".
    - Its east edge is "the westerly line of Shattuck avenue (65 feet wide. formerly Stanford place)", and its west edge runs "18.50 feet easterly at right angles from the surveyed center line between the present operated double tracks of the Southern Pacifice Railroad Company's Shattuck avenue electric line".
    - A condition of the order: "eliminate all southbound movements of interurban trains over tracks of the Key System Transit Company on the easterly side of Shattuck avenue (Stanford place) across Addison street."
    - "that certain thirty-five foot strip in Shattuck avenue, Berkeley, California, reserved to the Southern Расте Railroad Company for railroad purposes".

- **A map agrees, for 1911.** The Sanborn fire insurance map of Berkeley of 1911, volume one, sheet 73, at the Library of Congress, was read as a scan on 27 December 2026. It draws the block between University Avenue and Center Street with the "SOUTHERN PACIFIC R.R. STATION" on it. West of the station it draws tracks lettered "S. P. R. R." along Shattuck Avenue. East of the block it draws one line lettered "K. R. L. (ELECTRIC)", and a "KEY ROUTE DEPOT" stands on the east side of that roadway, north of Addison Street. Both are `read`, as labels on the lines. The sheet draws no separate tram track. The sheet's address is `https://www.loc.gov/item/sanborn00419_002/`, and `maps/network/sources.json` has it as `sanborn-berkeley-1911`.

### The East Shore and Suburban's lines in Richmond

- **Bears on:** `ess-san-pablo`, `ess-macdonald`, `ess-pullman`, `ess-grand-canyon`, `ess-sixth`, `ess-23rd`, `ess-ohio`.
- **The Pullman line's streets,** in 1916: Potrero Avenue, then Pullman Avenue, then "Twenty-third avenue". `read`. This agrees with the data, where Pullman Avenue is Carlson Boulevard and the last is 23rd Street.
- **The Grand Canyon line's streets:** from Macdonald Avenue north along San Pablo Avenue to McBryde Avenue, then east along McBryde Avenue to the city's north boundary and the end of track "near Grand Canyon Park". `read`. Leave to close this part was given on 23 December 1927, to take effect 20 days later.
- **San Pablo Avenue between Macdonald Avenue and Potrero Avenue had no cars from 1916.** The track was single, 4,435 feet from Richmond's south boundary to Potrero Avenue, and earned "fifty cents per day". Service was suspended for five years from 19 October 1916 and for ten more from 31 December 1921. In 1916 the company also asked to lift the rails. So about 1916 the way from Oakland to Richmond was by Potrero Avenue, Pullman Avenue and 23rd Street, or the passenger changed; the 1932 list's route 1 on San Pablo Avenue through here needs checking against this.
- **The south end of that stretch:** the track "curves westward from San Pablo avenue into Potrero avenue". `read`.
- **The Richmond boundary** crossed San Pablo Avenue about 440 feet south of Macdonald Avenue, and the Santa Fe's tracks crossed there too.
- **Macdonald Avenue under the Southern Pacific,** 1914: one track, in the south half of the underpass. `read`.
- **Standard Avenue,** 1912: a single-track switch on "Standard avenue and a private right of way", in "territory already served by applicant". So the line to Point Richmond was on Standard Avenue. `read` for the street, `inferred` that it is that line.
- **"Eighth avenue",** 1913: a temporary single-track switch, again in territory already served. This fits the Sixth Street line's north end, which the data has on 8th Street.
- **The four local lines' names in 1927:** the Twenty-third Street line, the Sixth Street line, the Ohio Street line and the Grand Canyon line. The company asked to close all four; the city gave new franchises and only the Grand Canyon part went.
- **Sources say:**
    - Volume 11, pages 612 to 613, decision 3801 as the OCR has it, which volume 21 calls 3501, of 19 October 1916: "service is available by the line running on Potrero avenue, thence on Pullman avenue and on Twenty-third avenue, also by a line on Macdonald avenue and the portion of the line on San Pablo avenue lying north of Macdonald avenue."
    - The same: the stretch is "a part of the property acquired by the applicant from the East Shore and Suburban Railroad and was eonstrueted under a franchise granted by the board of supervisors of Contra Costa County on September 6, 1904, to W. S. Rheem".
    - Volume 21, pages 67 to 69, decision 9959 of 31 December 1921: the stretch runs "to the existing railway track Which curves westward from San Pablo avenue into Potrero avenue", and the earlier suspension was "for the term of five (5) years and such term expiring October 19, 1921."
    - Volume 12, page 918, decision 4102 of 15 February 1917: leave to take up "that portion of its single track line of street railway commencing at the southerly boundary line of the limits of the city of Richmond and running thence in a northerly direction along San Pablo avenue to and across the tracks of The Atchison, Topeka and Santa Fe Railway where said tracks cross San Pablo avenue, a distance of fifty-seven and five-tenths (57.5) feet".
    - Volume 30, pages 847 to 849, decision 19150 of 23 December 1927, application 13875: "Commencing in San Pablo avenue, at its interseetion with the center ine of Maedonald avenue, and running thenee northerly along San Pablo avenue to the eenter line of MeBryde avenue; running thence (jasterly along said MeBryde avenue to the northerly boundary of the sity of Richmond and the end of the tracks of applicant at a point near drand Canyon Park."
    - The same, its heading: "ITS TWENTY-THIRD STREET LINE, SIXTH STREET LINE, OHIO STREET LINE AND GRAND CANYON LINE".
    - Volume 4, pages 919 to 920, decision of 30 March 1914, application 952: "the southerly portion is occupied by a track of the San Francisco- Oakland Terminal Railways."
    - Volume 2, page 192, decision of 11 February 1913, application 379, on Richmond's resolution 418 of 25 November 1912: "a single track switch, with its necessary poles and wires, over, along and upon certain portions of Standard avenue and a private right of way in the city of Richmond".
    - Volume 2, pages 600 to 601, decision of 11 April 1913, application 487, on Richmond's resolution 465 of 17 March 1913: "a temporary railroad single track switch, with its necessary poles and wires, over, along and upon a por- tion of Eighth avenue, in said city of Richmond".
    - Volume 2, page 911, decision of 7 April 1913, application 475: Richmond's ordinances 286 and 287, "both adopted on January 21, 1913", gave the right to "a single or double track street railroad, along and upon certain specified streets in the city of Richmond". The streets are not named. The ordinances themselves would name them.
- **Not found:** the Ohio Street line's streets, the B Street and Fourth Street lines, the spur to East Shore Park, and the track beyond Standard Avenue to the ferry.

### Fifth Avenue in Oakland, north of East 14th Street

- **Bears on:** `ot-east-12th`, which the data draws along 5th Avenue to Foothill Boulevard, and the East 8th Street and 5th Avenue line.
- **What the source says:** on 16 June 1916 the company had leave to abandon its double track on Fifth Avenue from just south of East 14th Street north to where it joined the East 18th Street line. So in the layer of about 1916 this stretch was at its end, and after June 1916 the Fifth Avenue track stopped at East 14th Street, today's International Boulevard. `read`.
- **What follows,** `inferred`: the East 8th Street and 5th Avenue line that closed on 9 March 1931 was the part south of East 14th Street. In 1925 some lines were to be sent "via Fifth avenue and Eighth street", so that track joined East 8th Street.
- **Sources say:**
    - Volume 10, page 332, decision 3425: "permission to abandon a portion of its double track street railroad on Fifth avenue in the eity of Oakland, eounty of Alameda, com- mencing at a point in the westerly track thirty (30) feet distant southerly and in the easterly track one hundred and forty (140) feet distant southerly from the southwesterly property line of East Four- teenth street and running thence northeasterly along Fifth avenue through, to and including the point of connection in a single track connection of both of said tracks with the East Eighteenth street railroad line". The heading's "Decided June 16, 1910" is the OCR's; the foot has "this 16th day of June, 1916".
    - Volume 26, page 309, decision 15290 of 13 August 1925: "Objection was raised by several business and improvement clubs to routing of certain lines via Fifth avenue and Eighth street".
- **Not known:** East 8th Street's ends.

### The west end of the Alameda lines

- **Bears on:** `ot-santa-clara`, `ot-san-jose`.
- **No tram ran west of Webster Street in Alameda in 1915.** A club asked for a line on Santa Clara Avenue from Webster Street west to Third Street, 3,300 feet, and was refused on 15 December 1915. `read`.
- **The Webster Street line ran at least from Buena Vista Avenue to Central Avenue,** since houses between those streets were counted as served by it. `read` for the street, `inferred` for the extent. The data ends the line at Santa Clara Avenue, which is north of Central Avenue.
- **The routes in 1924:** one on Santa Clara Avenue; one on San Antonio Avenue and San Jose Avenue; and a stub "around High street and Santa Clara avenue" that met the Park Street line. `read`. San Antonio Avenue is not in the data.
- **In 1928** the Santa Clara Avenue line still crossed the estuary on the Webster Street bridge, and the company asked to give up the bridge and Webster Street for a bus through the new tube.
- **Sources say:**
    - Volume 8, pages 132 to 134, decision 2975 of 15 December 1915, case 844: the district "bounded on the east by Webster street, on the south and west by San Francisco Bay and on the north by the Oakland Estuary" is "entirely without street car service".
    - The same: "the persons residing in the portion of the district bounded by Buena Vista avenue, Webster street, Fifth street and Taylor avenue and also in the block bounded by Central avenue, Sixth street, Taylor avenue and Webster street are served by the defendant's street car line on Webster street".
    - Volume 24, pages 953 to 954, a decision of 28 May 1924 on application 9710, numbered 18623 in the OCR and by its place 13623: "one route operating over Santa Clara avenue, another over San Antonio avenue and San Jose avenue, and a so-called stub line operating around High street and Santa Clara avenue, connecting with the Park street line at the junction of Santa Clara avenue and San Jose avenue."
    - Volume 31, pages 513 to 514, a decision of 1928: "now operates the cars of its Santa Clara avenue line over the estuary on the Webster street bridge", and "has filed its applieation to abandon its street ear service aeross the Webster street bridge and along Webster street in Alameda".
- **Not known:** the cross street by which the San Jose Avenue line reached San Antonio Avenue, and where it met Webster Street.

### Broadway Terrace and the Rockridge line

- **Bears on:** `ot-broadway-terrace`.
- **What the source says,** as of 1915: the Rockridge line was a shuttle "on Grand street from the intersection of Grand street, Broadway and College avenue along Grand street to McAdam street", run "at infrequent intervals". A separate line, the "present Broadway line", ended at Broadway Terrace, and residents asked for 3,600 feet more "along Broadway in a northwesterly direction to its intersection with Ocean View drive". That was refused on 8 December 1915, so Broadway had no track north-west of Broadway Terrace then. `read`.
- **What is not clear:** which of today's streets were Grand Street and McAdam Street. `line-dates-evidence.md` treats the Broadway Terrace line and the Rockridge line as one. The source has a Rockridge line on Grand Street and a Broadway line as two things. The data's run, College Avenue, Broadway, Broadway Terrace to Clarewood Drive, may be the Rockridge line under today's names, if Grand Street is now part of Broadway Terrace; that is a guess.
- **Sources say,** all from volume 8, pages 682 to 684, decision 2962 of 8 December 1915, case 744:
    - "to extend its pres- ent Broadway line from College avenue north to Ocean View drive".
    - "The car service now available to residents of this district is furnished by the College avenue line of the defendant and by a shuttle car service on Grand street from the intersection of Grand street, Broad- way and College avenue along Grand street to McAdam street, known as the Rockridge line."
    - "an estimate of the cost of construction of the 3,600 feet of single-track railway from Broadway terrace to Ocean View drive".

### Foothill Boulevard and Courtland Avenue

- **Bears on:** `key-7` and the East 16th Street stretch of `ot-east-oakland`.
- **What the source says:** in October 1912 the company had a franchise for double track "on Foot- hill boulevard and Courtland avenue", and leave to cross the Leona Heights line's track where the two streets meet. `read`. Courtland Avenue is not in the data.
- **By late 1926** the East 16th Street line had been extended from 55th Avenue to Fleming Avenue "in Maxwell Park north of Trask street and west of Fiftv-fifth avenue". `read`. This agrees with the data's end at Fleming Avenue and dates it: after 1921, when the complaint was filed, and by 1926.
- **Sources say:**
    - Volume 1, pages 870 to 871, decision of 29 October 1912, application 268: "to construct at grade its line of double track street railroad across the track of the California Railway, at the intersection of Foot- hill boulevard with Courtland avenue", and "the former California Railway is one of the constituent eorporations forming San Franeisco-Oakland Terminal Rail- ways".
    - Volume 29, page 183: "The Sixteenth street car line of the Key System formerly terminated at Fifty-fifth avenue, but now extends to Fleming avenue".
- **Not known:** how far the track ran on Courtland Avenue.

### Chestnut Street

- **Bears on:** `key-chestnut`, which the data ends at 3rd Street.
- **What the sources say:** a single track on Chestnut Street from the double track on 8th Street to a terminal at 1st Street, 2,176 feet, with a turnout between 7th and 3rd streets. `read`. Built in 1918 by the Emergency Transportation Company for the workers of the Moore Shipbuilding Company, run by the tram company on a lease, and sold to the Key System in April 1925.
- **Sources say:**
    - Volume 26, decision 14811 of 17 April 1925, application 10968: "A line of single track street railway located on Chestnut street, from a connection with the double track street railway of the Key System Transit Company on Eighth street, to terminal at First street, 2176 feet, with a turnout between Seventh and Third streets".
    - Volume 15, a decision of 1918 on the Emergency Transportation Company's stock: "It proposes to build a single track street railway line with turn-out on Chestnut street in the city of Oakland from Eighth street to First street in said city."

### Euclid Avenue and Eunice Street

- **Bears on:** `ot-euclid`, `key-4`.
- **What the source says:** Berkeley's ordinance 193 of 6 August 1912 and the county's ordinance 129 of 24 June 1912 gave the right to track "along and upon certain portions of Euclid avenue and Eunice street". `read`. This is the extension north of the city boundary of the time toward Regal Road. Eunice Street is not in the data. Whether track was laid on it is not said.
- **Sources say:** volume 1, pages 992 to 993, decision of 10 December 1912, application 315, in the words above.

### Smaller points

- **The Arlington line crossed the Southern Pacific at The Alameda and Solano Avenue** on the level, by leave of 6 July 1912. Volume 1, application 106: "to construct its tracks at grade across the tracks of the Southern Pacifie Company at the intersection of the Alameda and Solano avenue". Bears on `ot-arlington`, and dates that track north of Solano Avenue to 1912 or later.
- **The Dwight Way line ended at University Avenue and Sixth Street in 1923.** Volume 23, pages 100 to 101, decision 11674 of 16 February 1923: "from its present terminus at the southerly intersection of University avenue with Sixth street". An extension north on Sixth Street was asked for. Bears on `key-24`.
- **Shattuck Avenue trams in 1927** ran with the Telegraph Avenue trams as far as 49th Street, and a short line called Alcatraz Avenue ran "between Alcatraz avenue and Water street". Volume 29, decision 17925. Water Street is beyond 1st Street, at the foot of Broadway.
- **Key Route names in 1914:** the North Brae line, the Albany branch "which leaves the North Brae Key Route line a short distance above University avenue", the Twenty-second Street line and the Twelfth Street line "as far as Mel- rose". Volume 5, pages 560 to 561. The data holds no Albany branch and no Twelfth Street line.
- **Fruitvale Avenue** ended at Hopkins Street in 1925: "the rail line on Fruitvale avenue should be" extended "north of Hopkins street". Volume 26, decision 15290. This agrees with `key-22`.

### Downtown Oakland in 1925

- **Bears on:** every route's way through downtown Oakland, which the data simplifies.
- **What the source is:** the routing an engineers' committee recommended, in volume 26, pages 309 to 311, decision 15290 of 13 August 1925, case 1989. Several are "as at present". The OCR has lost the first or last letters of each line of the page, so the words below have gaps.
- **Sources say:**
    - "elegraph avenue line to operate as at present along Broadway to ter street."
    - "anta Clara line to operate as at present via Washington street, Pablo avenue and Broadway."
    - "ichmond line to operate south on Washington street; east on Eighth et and north on Broadway."
    - "ollege avenue line to operate south on Broadway to Eighth street; on Eighth street to Franklin street; north on Franklin street to th street; west on Ninth street to Broadway and north on Broadway."
    - "ayward-Elmhurst line to loop via Twelfth street, Jefferson street Thirteenth street."
    - "San Jose avenue line to loop via Eighth street, Washington st and Thirteenth street."
    - "Thirty-eighth avenue line to loop via Thirteenth street, Washing street and Eighth street."
    - "East Sixteenth street line to loop via Thirteenth street, Jeffer street and Twelfth street."
    - "Leona main line to operate as at present in both direetions al Twelfth street."
    - "Eighth avenue and West Sixteenth street line to operate as present via San Pablo avenue, Broadway and Thirteenth street in b direetions."
    - "Grove-Shattuek line to operate via San Pablo avenue, Washing street and Eighth street, Broadway, and Telegraph avenue and ret over the same route."
- **Line names of 1925 this gives:** the East Eighteenth Street and West Twelfth Street line, the Eighth Avenue and West Sixteenth Street line, the Park Boulevard and Lakeshore line, the Leona main line, the Hayward-Elmhurst line.
