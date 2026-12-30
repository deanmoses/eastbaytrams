# Historic photographs

Which historic photographs of the trams and trains the campaign may publish, where they were looked for and what was not found. The owner decided on 27 December 2026 to use photographs in the public domain, and photographs under a free license with the credit it asks for, and to record why each one may be used. Each photograph has a record in `data/rail/photos/`, whose fields `data/schemas/photo.schema.json` describes. This file is the search behind that list.

The survey was made on 27 December 2026 by seven searches, one for each group of sources below. Each search looked at every picture it kept.

**No image file is in the repo.** The files are in Cloudflare R2, as `photos/CLAUDE.md` describes: 164 originals, every one but the film and two with no file to fetch. The pictures fetched from the Bancroft Library that are not in the list are in `photos/originals/` in the main checkout, which git ignores, named `bancroft-` with the record number and the library's file name.

## What may be published

These are the rules the survey went by, as of 27 December 2026: five of United States law that put a photograph in the public domain, and one for a license. Each entry's `rights` names the one it rests on.

- **Published in the United States before 1931.** A postcard, a stereograph sold on a printed mount, a book, a journal or a newspaper. The year moves on each 1 January: from 1 January 2027 it is before 1932. There has to be a sign that it was published then, such as a publisher's imprint, a card number, a postmark or the issue it was printed in. That a photograph was taken then is not enough.
- **A work of the United States government,** such as an Army photograph from the air.
- **Never published, made before 1906, maker unknown.** A work whose maker is not known is protected for 120 years from its making. This year moves on too.
- **Never published, maker died before 1956.** A work is protected for 70 years after its maker's death.
- **The holder says it is in the public domain,** in so many words, and nothing speaks against it.
- **A free license:** one that lets anyone publish and change the picture, as CC BY and CC BY-SA do, asking for credit. Not one that bars selling or changing. The entry carries the license and the credit, and a page that shows the picture must show both. AC Transit's photographs are the only ones so far, under CC BY 2.0 with the credit "AC Transit". A license is only as good as the licensor's right to give it: AC Transit took over the Key System and holds its files, but some of its prints are copies of other photographers' work, and each entry's `evidence` says where that shows. Nearly all of those are old enough to be in the public domain whatever the license says.
- **Published from 1931 to 1963 with no notice, or not renewed,** is in the public domain too, but each case needs the notice looked for and the renewal records searched. No search was made, so none of these is in the list yet.

A scan gives its maker no new right over a photograph that is in the public domain. A library's terms of use may still ask for credit, and each entry keeps the holder's own statement so that the credit can be given.

**The 1930s and 1940s are thin in the public domain.** Photographs of those years were taken by railway enthusiasts, were mostly never published, and their makers died too recently. What there is comes from AC Transit under its license.

## What was found

`data/rail/photos/` holds 167 photographs, and one of them is a film.

- **By rule:** 95 were published before 1931, 46 are under AC Transit's license, 13 were never published and are older than 1906 with no maker known, 6 are works of the government, 5 are by a maker who died before 1956, and 2 rest on the holder's word.
- **By town:** Oakland 65, Berkeley 19, Richmond 8, Alameda 6, Emeryville 5, San Leandro 4, Hayward 3 and Piedmont 1. 56 name no place: most are a car or a train with nothing behind it to tell.
- **By how well the place is known:** 33 to a corner, each with a point, 9 to a street, and 75 only to an area, such as the pier or a street with no cross street named.
- **By date:** 25 are older than 1900, 94 are of 1900 to 1919, 24 of the 1920s, and 24 of 1930 to 1958, nearly all of those AC Transit's.
- **By line:** 35 of the 79 routes and lines the network data then held have a photograph taken on them. An entry's `services` are the lines that ran at its place, so a corner in downtown Oakland counts for nine. Only an entry placed to a corner or a street has `services`, so a photograph known only to be "on Telegraph Avenue" counts for none.

## What is missing

- **Lines with no photograph:** in Berkeley, Grove Street, the Arlington, Shattuck Avenue north of University, Euclid Avenue, Spruce Street, Sixth Street and Dwight Way, Hopkins Street, Ashby Avenue and Alcatraz Avenue; in Oakland, East 12th Street, 14th Avenue and Hopkins Street, Broadway Terrace, Oakland and Linda avenues, Lakeshore Avenue, Park Boulevard, 24th and Market streets, Fruitvale Avenue and 38th Avenue; both Alameda lines but Park Street; every Richmond line but Macdonald Avenue and Sixth Street; the Key Route's Claremont and Sacramento Street lines; and seven of the Southern Pacific's nine.
- **Towns with none:** Albany, El Cerrito and San Pablo.
- **Too much of:** the Key Route pier and Berkeley station on Shattuck Avenue. No more of either is wanted.
- **Street views of the 1920s to 1940s that name their place.** AC Transit's later photographs are mostly of cars and trains with no caption, date or place.

## Where it was looked

### Journals and books printed before 1931

Read on the Internet Archive. 36 photographs are in the list.

- **Read through:** the Street Railway Journal, volumes 10 to 31 where the text could be searched, and all 907 issues of the Electric Railway Journal from 1910 to 1926 that the Archive holds one by one. The best single source is the Street Railway Journal's article on the Key Route of 13 and 20 February 1904, in `streetrailwayjo231904newy`.
- **Books with photographs kept:** Hegemann's "Report on a City Plan for the Municipalities of Oakland and Berkeley" of 1915, "Richmond, the Pittsburg of the West" of 1907, "Alameda, California" of 1911, "Berkeley, California" of 1898 and of 1912, "Alameda County" of 1915, and Merritt's "History of Alameda County" of 1928.
- **Opened and nothing to keep:** `oaklando00acmerich`, `illustratedguide00oakl`, `berkeleycaliforn01berk`, `alamedaalamedaco00alam`, `alameda00alam`, and `cua_000417` and `cua_000423`, whose views of Macdonald Avenue are about 600 pixels wide.
- **Still to read,** the best first: "Greater Oakland, 1911", `greateroakland1901blak`, 480 pages with no searchable text; the Electric Railway Journal of 1908, 1909 and 1927 to 1930; the Street Railway Journal volumes 22, 26 and 31, whose text files would not open; the Journal of Electricity, Power and Gas, 1903 to 1916, for the Southern Pacific's electric trains; the county histories `pastpresentofala001bake`, `historyofalameda02merr`, `historyofcontrac00hula` and `historyofcontra00munr`, the last two for Richmond and San Pablo; and `keyroutecarmensu00sanfrich`.
- **Not looked in at all:** the University of California's Blue and Gold yearbooks, Sunset, the Overland Monthly, the Architect and Engineer, the Realty Syndicate's brochures, and everything on HathiTrust and Google Books.
- **How many more:** perhaps 60 to 100. About 50 were seen and left out as more of the same subjects.
- **A picture's file is the whole page.** Each of these entries says so, and the photograph has to be cut out of it.

### Wikimedia Commons

19 photographs are in the list, most of them postcards of 1905 to 1918.

- **How:** by category, from "Key System", "East Bay Electric Lines", "Postcards of Oakland, California" and the categories of Oakland and Berkeley's history and streets, and by searching file names and text for each company, town and main street.
- **A tag on Commons is a claim.** Each entry rests on what the card or the page shows: an imprint, a card number, a postmark. For four cards the postmark is the Commons page's word, and the scan does not show it.
- **How many more:** 25 to 40, nearly all more of the pier, the moles and Berkeley station.
- **Not there:** downtown Oakland in the electric era but for one card of Washington Street, any tram in Alameda, and anything of the 1920s to 1940s in service.
- **Not searched,** because the search was slowed to a query a minute: "Alameda Park Street", Emeryville, and postcards of Alameda, San Leandro, Hayward and Richmond.

### National collections

13 photographs are in the list.

- **Library of Congress:** four postcards by Bardell of 1923 and 1924, a Detroit Publishing view of Broadway of 1906, a Houseworth stereograph of Broadway of about 1870, and the film "A Trip to Berkeley, Cal." of 1906, taken from the front of a tram. Searched by town, street, company and publisher. Its photographs of the Farm Security Administration and Office of War Information for Alameda and Contra Costa counties show no rails.
- **National Archives:** the Army's photographs from the air, in record group 18-AA: the piers before 1926, downtown Oakland in 1930, the bridge approach in 1935 and the bridge railway's yard in 1941. About 10 more of Oakland show the same from other sides. Its 196 of San Francisco were not looked at, and some may show the pier.
- **Nothing found:** the Smithsonian's open collection, the Getty's, and the Geological Survey's.
- **Could not be read:** the New York Public Library's digital collections and the Digital Public Library of America, which turn away a script.

### California's archives

8 photographs are in the list. This is the group with the most left to find, because most of its sites turn away a script.

- **California State Library:** searched through, about 130 queries. Its scans are 720 to 800 pixels on the long side, and its records carry no statement of rights. About 5 more would count.
- **University of Southern California, the California Historical Society's collection:** all 25,718 records listed, of which 122 are of the East Bay and few show rails. Every record says "Public Domain". An address for a picture there runs out, so those entries have no `file`.
- **Calisphere:** let through a few requests in every quarter hour. Searched for streetcars in Oakland, Berkeley, Richmond and Alameda, Telegraph Avenue, and "key route". Not searched: Hayward, San Leandro, Emeryville, Albany, Piedmont, El Cerrito, Shattuck Avenue, San Pablo Avenue, College Avenue, Idora Park, and the companies by name. It shows the Bancroft Library's pictures at 200 pixels and the Oakland Public Library's at 150.
- **Could not be read by a script:** the University of California's digital collections, where the Bancroft Library's full scans are, since read in a browser; the Oakland Public Library's own site; California Revealed; the San Francisco Public Library; the Online Archive of California; and the state highway department's library.

### Journals and books, a second pass

28 more photographs are in the list, from the volumes the first pass did not reach.

- **Kept from:** "Greater Oakland, 1911", which has the shops in Emeryville, the car sheds at Hayward and the storage tracks at East Oakland; the Oakland Tribune's souvenir of 1898, `cafrwtm_001846`; the Electric Railway Journal of 22 August 1908, 2 October 1909 and 2 April 1927; Merritt's history of 1928; Baker's of 1914; Munro-Fraser's "History of Contra Costa County" of 1926; and "The Park System of Oakland" of 1910.
- **Opened and nothing to keep:** `historyofalameda02merr`, `historyofcontrac00hula`, `illustratedalbum00colq`, `keyroutecarmensu00sanfrich`, `alamedacountyit00expogoog`, `alamedacountyede00unse`, which is the 1898 souvenir again at a lower resolution, `albumofoaklandca00unse`, `admissiondaycele00nati`, the Electric Railway Journal of 1927 to 1930 beyond the one article, and the Street Railway Journal volumes 22, 26 and 31.
- **Still to read:** `historyofstateof00guin_2`, `pastpresentofalam02bake`, `complimentarysou00caliiala`, `mariposamagazine00oakl`, `aplanforcivicim00robigoog`; the Oakland Tribune's own scans, `oakland-tribune-` and a date, and Richmond's newspapers, `cric_`, which are poor halftones and the only print source seen for the towns with none; and still the yearbooks, Sunset, the Overland Monthly, the Architect and Engineer and the Realty Syndicate's brochures, which are the likeliest print source for Piedmont, Lakeshore and Claremont.
- **The print sources do not cover** Albany, El Cerrito, San Pablo, Piedmont, or most named streets of Oakland and Berkeley.

### The Bancroft Library

17 photographs are in the list. Its site turns away a script, and a person's own browser gets through: the owner's Chrome was driven for this on 27 December 2026.

- **How:** a Calisphere item's page links its record at `digicoll.lib.berkeley.edu/record/` and a number. That page holds the record as JSON-LD, with the picture's address as `contentUrl`. The files are about 1,500 pixels wide.
- **Fetched:** 83 pictures, all of the Roy D. Graves and Frank B. Rodolph collections that the Calisphere searches below had found by caption.
- **Kept from Rodolph,** who died in 1923: the trams on the trestle at Trestle Glen, cable car no. 1, and Washington Street from City Hall.
- **Kept from Graves:** cars lettered for a company that was gone before 1906, the Oakland Consolidated, the Piedmont and Mountain View, the East Oakland Street Railroad and the Oakland Railroad; two horse-car views dated 1882 and 1890 by their captions; an East Shore and Suburban car of 1905; and two views of Richmond by Turrill & Miller with their titles lettered in the negative, Sixth Street at Macdonald Avenue and the Macdonald Avenue subway.
- **The Graves records give no date and no maker.** A date there is read from the picture, and each entry says how.
- **Fetched and not kept:** about 30 of the Key Route, which have no date; 10 more car portraits of the same companies; and the views listed under "Not settled".
- **Not looked for yet:** the rest of the Graves collection, which was reached only through Calisphere's search for a few words. Its albums 41, 46 and 50 hold the street railways, and paging through them would find more.

### AC Transit

46 photographs are in the list, all under CC BY 2.0.

- **How:** its Flickr account is `flickr.com/photos/rideact`. All 7,630 photographs were listed, and every one that is not in color was looked at. Nearly all the rest are of buses today.
- **Its pages have no caption, date or place.** A title is a scan number. So every date is read from the picture unless the print carries one, and 22 of the 46 have no place.
- **The file in an entry is 1,024 pixels wide.** Flickr serves the original, 1,800 to 5,500 pixels wide, only to someone signed in. `photos/images.json` gives the size of the file each entry has.
- **How many more:** about 70. Among them about 15 of the Shipyard Railway's track, 10 of car houses being pulled down, 5 of the bridge yard, and more of the pier.
- **Two of its rail photographs are on Wikimedia Commons** at full size: "Key System Train (20662869034).jpg" and "Key System train on Bay Bridge s4-002-001-s (12094649463).jpg".
- **No other holder was found** that gives East Bay photographs of before 1960 under a free license.

## Leads

- **The Oakland Public Library** has about 40 strong street views by their captions: East 14th Street, Fruitvale Avenue, College Avenue, Piedmont Avenue. It claims the rights in them and most look like prints never published. The postcards among them would count, and so would a print older than 1906 with no maker. Its own site turns away a script and was not tried in a browser.
- **Gabriel Moulin's album "Views of Oakland and its vicinity" of 1912,** at the California State Library and not scanned: 36 prints with street scenes in Emeryville, Alameda, San Leandro and Hayward. Moulin died in 1945, so it counts.
- **The Richmond Public Library,** on Calisphere: Macdonald Avenue in 1906, 1910, 1914, 1916 and 1918, Pullman Avenue, and Washington Avenue in 1912. Not opened. None is older than 1906 by its caption, so each needs a sign that it was published.
- **Calisphere in a browser,** searched on 27 December 2026 for a streetcar in Hayward, San Leandro, Emeryville, Albany, El Cerrito and Piedmont, and on San Pablo, Shattuck, College and Fruitvale avenues: nothing of the East Bay.
- **The libraries of Berkeley, Hayward and San Leandro** were not searched on their own sites.

## Not settled

These were found and would be worth having. Each is likely in the public domain, and each lacks one thing. None is in `data/rail/photos/`.

- **From the Bancroft Library's Graves collection,** fetched and in `photos/originals/`: Broadway with an electric car and tall buildings, record 211439, and the old City Hall up Washington Street, 211392, which are later than 1906 or cannot be shown older; Shattuck Avenue, 25548, and a street of trams and automobiles, 25574, with no date; three horse-car views with no date, 210967 at 14th and Center streets, 210966 at the Fourteenth Street Railroad's car house and 210937 at 40th Street, which need the year the horse cars stopped; the car to Blair's Park, 216248; the cars at Thirteenth and Grove streets, 211359; "Electric Ry., Richmond Cal.", 210869; and the double-deck car on Eighth Street in 1895, 217033, whose title names "M. Blaisdell", who may be its maker.
- **Three with a printed caption, cut from a booklet not found:** the Piedmont depot, 210731, a Key Route car, 210709, and the pier's ferry depot, 216233. The booklet may be "Key Route Views", whose cover the collection also has.

- **[Shattuck Avenue at Berkeley Way, about 1893](https://commons.wikimedia.org/wiki/File:Shattuck_Avenue_and_Berkeley_Way.JPG),** about 1893. The library dates the print about 1893 and names no photographer; no publication is recorded. Made well over 120 years ago. Small scan.
- **[Laying Shipyard Railway track on San Pablo Avenue, 1942](https://commons.wikimedia.org/wiki/File:Shipyard_Railway_track_construction_on_San_Pablo_Avenue,_1942.jpg),** 1942. Printed in the Oakland Tribune of 17 January 1943. The uploader states the paper carried no copyright notice at that time; neither that nor the absence of a renewal has been checked here.
- **[Key Route pier terminal yard and ferry slips](<https://commons.wikimedia.org/wiki/File:Key_Route_Pier_postcard_(3).jpg>),** after 1915. White-border postcard titled 'The Key Route Pier, San Francisco-Oakland-Berkeley, Cal.'; the page dates it about 1915-1930 from the card style, with no postmark or card number given.
- **[Electric trains on the approach to Oakland Pier](<https://commons.wikimedia.org/wiki/File:Busy_scene_on_the_Southern_Pacific_RR,_Oakland_Pier,_San_Francisco_(CJ_Allen,_Steel_Highway,_1928).jpg>),** by 1928. Plate facing page 41 of C. J. Allen, The Steel Highway, published 1928, captioned 'A Busy Scene on the Southern Pacific R.R., USA - The Approach to Oakland Pier Terminal, San Francisco'. The book was published in London, so this is first publication abroad unless the railroad's publicity photograph also appeared in the US; either way it was in print by 1928.
- **[Shell Mound Park entrance from the railroad stop, Emeryville](https://commons.wikimedia.org/wiki/File:Emeryville_Shellmound_Park_entrance.jpg),** about 1900. The library dates it about 1900, names no photographer and records no publication.
- **[Electric train on the lower deck of the Bay Bridge](https://catalog.archives.gov/id/169144852),** by 1944. The Archives marks the record unrestricted. The mount (Bureau of Public Roads Form 114, number 44-...) names no photographer; other prints in the same file are credited to the California Toll Bridge Authority or the state highway department, so this may be a state agency's photograph given to the Bureau and not a federal work. No copyright notice on print or mount.
- **[Electric train beside the truck lanes on the lower deck of the Bay Bridge](https://catalog.archives.gov/id/169144848),** by 1944. The Archives marks the record unrestricted. The mount (Bureau of Public Roads Form 114, number 44-...) names no photographer; other prints in the same file are credited to the California Toll Bridge Authority or the state highway department, so this may be a state agency's photograph given to the Bureau and not a federal work. No copyright notice on print or mount.
- **[First Central Pacific train on the Oakland Point pier, 1869](https://www.loc.gov/pictures/item/ca0018.photos.010831p/),** about 1869. HABS caption: "About 1869 Oakland Point Pier - Used by First Central Pacific Train to Enter Oakland -- November 8, 1869". No photographer named; copied by the federal survey from the railroad's files. No evidence of publication was found, so it is counted as an unpublished pre-1906 photograph by an unknown maker.
- **[Oakland Mole looking west, about 1900](https://www.loc.gov/pictures/item/ca0018.photos.010840p/),** about 1900. HABS caption: "About 1900 Oakland Mole -- Looking West". No photographer named; copied by the federal survey from the railroad's files. The date is the survey's estimate; the rights case depends on it being before 1906.
- **[Train sheds of the Oakland Mole, about 1900](https://www.loc.gov/pictures/item/ca0018.photos.010841p/),** about 1900. HABS caption: "About 1900 Oakland Mole -- Looking West". No photographer named; copied by the federal survey from the railroad's files. The date is the survey's estimate; the rights case depends on it being before 1906.
- **[Key Route train with car 521 and its crew](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990016212010205115&vid=01CSL_INST:CSL),** by 1917. Real-photo postcard (catalogued as '1 postcard : photographic print', genre 'Photographic postcards'), dated by the library between 1907 and 1917. No publisher imprint or caption is visible on the picture side, so it may be a one-off print on postcard stock; the back is not shown.
- **[Streetcars and crowd at Broadway and Telegraph Avenue, Oakland, 1901](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990015463390205115&vid=01CSL_INST:CSL),** 1901. Amateur-style stereograph on a plain mount with no printed imprint; '1901' handwritten on the back. The stamped name 'Bernard Shirar' may be the maker or an owner; his death date was not found, so this rests on the maker being unknown.
- **[San Francisco, Oakland and San Jose Railway train at a depot, 1908](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990014164560205115&vid=01CSL_INST:CSL),** 1908. Real-photo postcard with a photographer's signature and number scratched in the negative ('... Photo 38'), which marks one of a numbered series made for sale; the library dates it 1908.
- **[Streetcar on Broadway, Oakland, about 1925](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990014977300205115&vid=01CSL_INST:CSL),** about 1925. One card of a commercially distributed set of pocket stereographs with printed captions ('4. Oakland'), 'American Views, stereoscopic Nr. 4, Oakland', distributor Oliver Enders, Oakland. The library's date is '1925?'; the Tribune Tower, finished in 1923, and the automobiles agree, but the exact year of issue is not recorded.
- **[12th and Washington Streets, Oakland, about 1925](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990014977330205115&vid=01CSL_INST:CSL),** about 1925. One card of a commercially distributed set of pocket stereographs with printed captions ('4. Oakland'), 'American Views, stereoscopic Nr. 4, Oakland', distributor Oliver Enders, Oakland. The library's date is '1925?'; the Tribune Tower, finished in 1923, and the automobiles agree, but the exact year of issue is not recorded.
- **[Rails below the Tribune Tower, Oakland, about 1925](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990014977310205115&vid=01CSL_INST:CSL),** about 1925. One card of a commercially distributed set of pocket stereographs with printed captions ('4. Oakland'), 'American Views, stereoscopic Nr. 4, Oakland', distributor Oliver Enders, Oakland. The library's date is '1925?'; the Tribune Tower, finished in 1923, and the automobiles agree, but the exact year of issue is not recorded.
- **[Shattuck Avenue, Berkeley, 1940s](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990013912870205115&vid=01CSL_INST:CSL),** after 1940. Real-photo postcard from a numbered commercial series; no copyright notice on the picture side. The back is not shown and no renewal search was made. The library dates it '194-?'.
- **[Broadway and Telegraph Avenue, Oakland, 1940s](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990014359660205115&vid=01CSL_INST:CSL),** after 1940. Real-photo postcard from a numbered commercial series (R-79); the front carries the mark 'Pictorial' followed by a circled symbol that may be a copyright mark, so this rests on the card not having been renewed; no renewal search was made and the back is not shown. The library dates it '194-'.
- **[Key System Domingo Avenue station sign at the Berkeley Tennis Club, 1940s](https://csl.primo.exlibrisgroup.com/discovery/fulldisplay?docid=alma990016337250205115&vid=01CSL_INST:CSL),** after 1940. Real-photo postcard from a numbered commercial series (R 81). The front carries the mark 'Pictorial' followed by a circled symbol that may be a copyright mark, so this rests on the card not having been renewed; no renewal search was made and the back is not shown. The library dates it between 1940 and 1959.
- **[Streetcar at Broadway and 14th Street, Oakland, 1 March 1943](https://doi.org/10.25549/chs-m6898),** 1943-03. The USC item record's Rights field reads 'Public Domain'. That statement is the only ground: the maker is not named and no publication is recorded.
- **[Telegraph Avenue at 17th Street, Oakland, March 1943](https://doi.org/10.25549/chs-m6897),** 1943-03. The USC item record's Rights field reads 'Public Domain'. That statement is the only ground: the maker is not named and no publication is recorded.
- **[First electric cars from Oakland arriving at Hayward, 1892](https://calisphere.org/item/ark:/13030/tf2r29p1bb/),** 1892. The scrapbook caption reads 'The first street cars from Oakland to Hayward in 1892. The cars arriving at Hayward'; no maker is named. If the scrapbook item is a clipping from a printed source it was published before 1931, which gives the same result. The date rests on the caption alone.
- **[Key Route pier, slip and ferry depot, about 1903](https://calisphere.org/item/ark:/13030/k651479r/),** about 1903. Calisphere's title is 'Key Route Pier, slip and ferry depot. Ca. 1903'; the pier opened in October 1903. The item page itself was not read (the site rationed requests), so the maker and the page's rights statement are not confirmed; another item of the same collection carries UC Berkeley's general statement, which does not settle the status either way.

## Left out for rights

Good photographs that do not count, so that they are not looked at again.

- **Photographs by California's Toll Bridge Authority and highway department** of the Bay Bridge and its railway, copied into the National Archives and the Historic American Engineering Record: a state's work, which is not free as the federal government's is.
- **The Southern Pacific's own photographs of the Oakland Mole from after 1906,** in the Historic American Buildings Survey: no sign that they were published.
- **At the California State Library:** San Leandro at Davis and Washington streets, Melrose, and the Horseshoe Line's track in Alameda, all dated about 1906 or after with no maker and no sign of publication; Washington Street on 4 July 1905 by Walter V. Howe, whose year of death was not found; car 106 of the Oakland Transit Company in 1902 by Henry King Nourse, who died in 1968.
- **On Commons with no source given:** the Oakland Avenue viaduct, the entrance to Idora Park on Telegraph Avenue in 1912, and Piedmont Avenue in 1915.
- **Robert Gadsdon's Key System slides on Flickr,** in color, of the 1950s: the F at Solano Avenue, the E on 55th Street, a B train on the Bay Bridge, a car at Shattuck and University. All rights reserved, and most by an unknown maker. The captions are cited, as `gadsdon-flickr`. The holder could be asked.
