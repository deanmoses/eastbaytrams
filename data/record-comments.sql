-- Built by data/build_records.py from data/schemas/: do not edit. What each schema says of its records and
-- of their fields, as comments on the views of views.sql, which reads this file last.

comment on view claims is 'What one source says about one thing. It holds nothing of ours but the plain statement of what the source says: what we conclude from it is on the service, track or company that cites it. It has a `quote`, a `statement` or both. Its `source` is the source''s id, and is the first part of the claim''s id.';
comment on column claims."id" is 'A claim''s id: its source''s id, a slash, and a few words for what it says. It is the claim''s path under data/evidence/claims/, without .json.';
comment on column claims."source" is 'The source it was read in, by id: a record in data/evidence/sources/.';
comment on column claims."url" is 'The page where the claim can be checked: the issue, the article or the sheet, not the source as a whole.';
comment on column claims."access" is 'What the page at `url` asks of a reader before it shows the source. Left out where anyone can open it. It is the claim''s and not the source''s, since one paper is read at several archives.';
comment on column claims."issued" is 'The date of the issue it was read in, where the source is a run of issues.';
comment on column claims."headline" is 'The heading the item is printed under, as printed, without its closing full stop. Left out where it has none of its own, as a council''s report, a notice or an advertisement.';
comment on column claims."locator" is 'Where in the source it is: the page, the sheet, the volume or the decision''s number, as `volume 27, pages 191 to 200`.';
comment on column claims."quote" is 'The source''s own words, copied exactly and kept to a sentence or two. Words read as OCR keep the OCR''s misread letters. Left out where the source has no words to copy, as a line drawn on a map.';
comment on column claims."statement" is 'What the source says, in our plain words, and no more than it says. Needed where there is no quote, as for a line drawn on a map. Left out where the quote says it plainly enough, or where nobody has yet put it in plain words.';
comment on column claims."unnamed" is 'Held where the source shows the thing and does not name it: a line drawn on a map along a street it does not letter. A fact that rests on it is our fit of the line to a street.';
comment on column claims."medium" is 'How the source was read, which says how far to trust the quote. It is how whoever read the source read it, which may be an earlier session than the one that wrote the claim: `context` says where a claim''s words were taken from research notes and the source was not opened again.';
comment on column claims."accessed" is 'The day the source was read. Left out where it was not recorded.';
comment on column claims."context" is 'What a reader needs to read the quote rightly: where in the source it is, how it is cut, what the words round it say.';

comment on view sources is 'A work that claims are read from: a map, a newspaper, an article, a website. It describes the work and says nothing of what the work says, which is in the claims.';
comment on column sources."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column sources."type" is 'What kind of work it is. A `newspaper` or a `magazine` is a run of issues, a `directory` a run of yearly editions, and an `article` is one piece in one issue.';
comment on column sources."primary" is 'True where it was made at the time of what it reports, and false where it was written later, looking back.';
comment on column sources."title" is 'Its name, as it gives it.';
comment on column sources."creator" is 'Who made it: the author, the mapmaker, the publisher or the body that issued it.';
comment on column sources."part of" is 'The publication it appeared in, where it is one piece of a larger work.';
comment on column sources."issued" is 'When it was published. Left out for a run of issues, where each claim gives its own issue''s date.';
comment on column sources."as of" is 'The date of the state of things it depicts, not the date it was made: a map of the lines as they stood in July 1911 has `1911-07`. Only for a work that records one moment, as a map or a list of routes.';
comment on column sources."url" is 'Where it can be read. For a run of issues, a page that leads to them; a claim gives the page it was read on.';
comment on column sources."rights" is 'Whether the campaign may reproduce a work, and why. Every reason but `in copyright` needs `evidence`. A `free license` also needs `license` and `license url`, and `credit` unless the license is `CC0 1.0`, which asks for none.';
comment on column sources."reliability" is 'How far to trust it and why: what it is good for, where it is weak, and what it rests on.';

comment on view companies is 'An enterprise as the public knew it, which owned track or operated a service. docs/domain-model.md says when a company is the same company: a change of legal name the public did not see is not a new one. Its `when` is its time in the East Bay, from the day it first ran a service or owned track here to the day it stopped: not the life of the corporation, which for a railroad such as the Southern Pacific began long before and went on after.';
comment on column companies."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column companies."name" is 'The name it is best known by, with no article, as `Key System`. It is what a page calls the company.';
comment on column companies."when" is 'When a fact held, in one of two forms. `on` is a date the fact is known to have held on, with nothing said of before or after. `from` and `to` are the first and last day of a span, and either is left out where it is not known.';
comment on column companies."names" is 'What the public called it, each for the time a source shows the name in use.';
comment on column companies."legal names" is 'The names of the legal bodies behind it, as a source of the time writes them.';
comment on column companies."successor" is 'The company its track and services passed to when it ended, by that company''s id. Its `when` is the day they passed.';
comment on column companies."page" is 'What the website''s page about the company says that is written for a reader. Its dates, its story and what is uncertain each have the basis of what they say. Everything outside `page` is a fact. A company has a page only when it operated a service.';

comment on view photos is 'A photograph that the campaign may publish, either a historic one of the trams or trains or one of today that shows a trace: one in the public domain, or under a free license with the credit it asks for. A record says which and why, where the picture is held and where it was taken. Its file is not in the repo, and what photos/publish.py stores of it is in photos/images.json, never here. docs/research/photographs.md gives the rules of rights, and holds the photographs whose rights are not settled, which get no record.';
comment on column photos."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column photos."title" is 'What a caption calls it.';
comment on column photos."shows" is 'What is in the picture, written by looking at it and not from the source''s caption. A page uses it as the picture''s alt text.';
comment on column photos."kind" is '`film` for a moving picture, which stays with its holder and gets no copy. Left out for a photograph.';
comment on column photos."weak" is 'What an editor found weak in the picture. It keeps nothing off a page by itself: site/src/lib/photos/photos.ts says which kinds a page skips. A `repeat` is a second print of a photograph that has a better record, named in `repeat of`.';
comment on column photos."repeat of" is 'The better copy of the same photograph, by its id. Only with a `weak` of `repeat`.';
comment on column photos."caption" is 'The caption as printed with it, copied exactly. Only for a photograph taken from print.';
comment on column photos."printed in" is 'The book or journal the photograph was taken from. Only for a photograph taken from print.';
comment on column photos."url" is 'Where the holder shows it.';
comment on column photos."file" is 'The address of the picture itself, to fetch it again. Left out where the holder''s address does not last.';
comment on column photos."whole page" is 'Held where the file is a whole page of a book or journal, which the photograph has to be cut from with `crop`.';
comment on column photos."crop" is 'Cuts the picture out of its file: the left, top, right and bottom edges, each as a part of the file''s width or height. It holds the photograph alone: no caption, margin, printed rule or neighboring picture. photos/CLAUDE.md says more.';
comment on column photos."turn" is 'Turns the cut picture upright, in degrees clockwise, where a plate is printed sideways. The `crop` is read on the file as it is, before the turn.';
comment on column photos."quality" is 'A note on a printed photograph: how good the print is and about how wide the photograph is on the page.';
comment on column photos."holder" is 'The library or archive, with its collection and number where known.';
comment on column photos."maker" is 'The photographer or publisher, as the source states. Left out where none is named.';
comment on column photos."date" is 'When it was taken. A photograph in a book of 1915 is `by 1915`, whatever year its caption claims.';
comment on column photos."date from" is 'Whose date it is: the `source`''s, a `postmark`''s, or a session''s own `reading` of the picture.';
comment on column photos."rights" is 'Why it may be published, and the day that was checked. A photograph in copyright gets no record.';
comment on column photos."place" is 'Where the picture was taken. Left out where nothing tells.';
comment on column photos."cars" is 'The cars in view, one entry for each kind of car, and an empty list where the street is empty. Every photograph with `services` and a copy for the web has it, since a service''s page leaves out a photograph whose every car is surely another service''s.';
comment on column photos."tracks" is 'The tracks that lay in the streets in view, by their ids in data/rail/tracks/, each in the photograph''s town. Like `services` they say what lay there at any time, not which rails the picture shows: where two companies had rails in a street, both are named, and data/check_photos.py refuses one without the other. Where the place is a corner, only the tracks that pass within 60 m of its point are named. A street with no track record is told in `place.where` only.';
comment on column photos."services" is 'The services that ran at the place, by their ids in data/rail/services/. For a `corner` they are those the built map has within 40 m of the point, which data/check_photos.py holds. For a `street` they were picked by hand. They say what ran there, at any time, not what the picture shows: a view of 1870 on Broadway lists the electric lines that came later.';
comment on column photos."traces" is 'The traces whose place the picture shows, by their ids in data/rail/traces/. A trace''s page shows every photograph that names it.';
comment on column photos."companies" is 'The companies the picture belongs to, by their ids in data/rail/companies/. A picture of a car with no place has this and no `services`. A picture of a bus with no tram or train in it belongs to none: a company''s page shows its photographs, and the pages are of trams and trains. A company''s page leaves out one whose date is outside the company''s years or whose `cars` are all another company''s, so where a place had two companies'' rails and the cars are one''s, say so in `cars`. A picture of an Oakland Traction car names Oakland Traction, not the Key System that took it over.';

comment on view services is 'What a passenger rode: cars running regularly between two ends. docs/domain-model.md says when a service is the same service. Its `when` is its life: the day it first ran and the day it last ran. It has `routings`, or a `stub` where it is known only from its rails.';
comment on column services."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column services."type" is 'Whether it is a tram or a train.';
comment on column services."when" is 'When a fact held, in one of two forms. `on` is a date the fact is known to have held on, with nothing said of before or after. `from` and `to` are the first and last day of a span, and either is left out where it is not known.';
comment on column services."names" is 'The numbers and names it carried. Each has a number, a name or both.';
comment on column services."operators" is 'Who ran it, each by the company''s id, in the order they ran it. An entry''s `when` is a day a source shows the company running it, not a span. The day the service passed from one company to the next is that company''s `successor`, in its own record, and is never repeated here.';
comment on column services."routings" is 'The paths it took over track, each for the time it held.';
comment on column services."stub" is 'Where the service is known only from the rails it ran on: cars ran there, so a service did, and its number, its name and where else it went are not known. Held in place of `when`, `names` and `routings`; take it out when a source gives one of those. The rails'' days are the tracks'' own.';
comment on column services."page" is 'What the website''s page about the service says that is written for a reader. Its story and its caveat are cut into passages, each with the basis of what it says. Everything outside `page` is a fact. `caveat` is one to three plain sentences for a visitor on what of the service is not held and what is uncertain about where it ran.';

comment on view streets is 'A street the rails lay in, and what it was called while cars ran on it, where that differs from today''s name. `today` says where one town''s name of today is not the next''s. A street has a record only where it had another name then: a name that went before any rails is left in docs/research/street-names.md.';
comment on column streets."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column streets."street" is 'The street by today''s name as the Census spells it, which is the name its tracks give as their `street`: `Martin Luther King Jr Way`.';
comment on column streets."town" is 'The town the street is in, by today''s limits, where its tracks give one: a street of the same name in another town is another street.';
comment on column streets."today" is 'The names the street has today in towns that do not call it by its `street`, one entry for each name, as East 14th Street, which only Oakland made International Boulevard. Its tracks give the `street` all the same, since the rails are one track. The map and the pages use the name here in the towns listed.';
comment on column streets."formerly" is 'The names the street had, one entry for each name on each stretch. `until` is when the name went, and is left out where the date was not found. `basis` says why the name is held for that stretch.';

comment on view towns is 'A town the historic network ran in, as it stands today: a city, or a place that belongs to no city. Every town the Census Bureau''s file of places gives limits for and that holds track has one record, and maps/network/fetch.py fetches the limits of each from that file, into maps/network/data/towns.json. The services that ran in a town, its streets and its length of track are worked out from the built map, and are not repeated here.';
comment on column towns."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column towns."name" is 'The town''s name, as the Census Bureau''s file of places has it: `San Pablo`. A track, a trace, a photograph and the built map name a town by it.';
comment on column towns."type" is '`city` for an incorporated city, whose limits are its legal ones. `unincorporated` for a place with no government of its own, as Kensington: its limits are the area the Census Bureau draws for its counts, and no law fixes them.';
comment on column towns."page" is 'What the website''s page about the town says that no build can work out. `first` and `last` are the first and the last day a tram ran in the town, left out where no source gives one. No build can work them out: a track''s dates are for parts of it told in words, and Telegraph Avenue''s 1869 is Oakland''s horse car, not Berkeley''s first tram. A train of the Key Route or the Southern Pacific is not a tram: its dates go in `story`.';

comment on view tracks is 'One set of rails in one street, from where they began to where they ended. Rails that passed from one company to the next are one track, and `owners` says who held them when; two companies'' rails side by side are two tracks. It is never cut for a date: a fact about part of it says between which cross streets.';
comment on column tracks."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column tracks."name" is 'What a list calls it, by its street or place, as `Telegraph Avenue`.';
comment on column tracks."street" is 'The street the rails lay in, by today''s name as the Census spells it: `Telegraph Ave`. Rails on ground of their own have the name of a way in `own ground` of `maps/network/settings.json` here.';
comment on column tracks."town" is 'The town the street is in, by today''s limits, where another track''s street has the same name in another town: `8th St` is three streets, in Richmond, Oakland and Alameda.';
comment on column tracks."from" is 'Where the rails began: the cross street, or a place in words where no cross street marks the spot.';
comment on column tracks."to" is 'Where the rails ended, as `from` is written.';
comment on column tracks."basis" is 'Why we hold a fact. With no claims the fact is our guess, and the reasoning says why.';
comment on column tracks."stretches" is 'Where part of the track rests on other grounds than the rest: a source names the street on one stretch and only draws a line on the next, or a stretch is a guess. A part no entry covers rests on the track''s own `basis`.';
comment on column tracks."owners" is 'Who owned the rails, and when, each by the company''s id.';
comment on column tracks."use" is 'When cars ran on the rails. A first day is the day cars first ran, not the day the rails were finished or a franchise was granted, and a last day the day they last ran, not the day the rails were lifted. One entry where the whole track has one first day and one last day, and one for each part or each power that has days of its own. An entry may hold only a first day or only a last day.';
comment on column tracks."beside" is 'The other tracks that lay in the same street alongside this one, each by its id: another company''s rails, not these rails written twice. Each names this one back.';
comment on column tracks."goes on" is 'The ends that are no real end: the rails, or the cars, went on from there, onto a private right of way, a pier, or streets no record holds yet. A map draws no end there.';

comment on view traces is 'Something the historic trams or trains left that is still there today, out in the world: a street''s shape, a building, a tunnel, a plaque, a name or a saying. Nothing kept in a museum is one, nor a place of which nothing is left, nor a tour or a business about the historic system. A candidate that was judged and turned down is a record too, with `status` `rejected`, so that what was read and why it failed are kept. A trace that rests on one source''s word is worked out from its claims, never written. Its `basis` says why we hold that it is a trace of the trams or trains, and that it is there. For a rejected candidate, it holds what was read for it.';
comment on column traces."id" is 'A permanent handle: lowercase words and numbers joined by hyphens. Once given it never changes and is never given to another record. It is also the file''s name.';
comment on column traces."status" is '`published` where the website has a page for it: it has a `page` and no `rejection`. `rejected` where it was judged and is no trace: it has a `rejection` and no `page`.';
comment on column traces."name" is 'What it is called, as `Key Route Boulevard` or `The Northbrae Tunnel`.';
comment on column traces."kind" is 'What sort of thing it is. A `marker` is a plaque or a sign put up to remember. A `path` is a footpath or a stair, or a town''s paths and stairs as a whole. A `name` is a name that lives on, and a `saying` a turn of speech: neither needs anything to look at.';
comment on column traces."town" is 'The town it is in, by the `name` of its record in data/rail/towns/.';
comment on column traces."where" is 'The corner or address in words, where the name does not say.';
comment on column traces."point" is 'Where it is, as longitude and latitude. For a corner it is the corner''s point in maps/addresses/data/. Left out where no source places it.';
comment on column traces."part of" is 'The wider trace it is one of, by its id: a stair is part of its town''s stairs and paths. The wider trace''s page lists its parts, and holds what sources say of them all. A part''s own `basis` holds what is said of it alone.';
comment on column traces."services" is 'The services it belonged to, by their ids in data/rail/services/: the trains a station was a stop of, not every line that passed.';
comment on column traces."hearsay" is 'Held where no source read shows the thing at first hand: who says it, and what they do not show. A page labels such a trace as not confirmed and gives these words.';
comment on column traces."basis" is 'Why we hold a fact. With no claims the fact is our guess, and the reasoning says why.';
comment on column traces."rejection" is 'Why a rejected candidate is no trace. Held only where `status` is `rejected`.';
comment on column traces."page" is 'What the website''s page about the trace says that is written for a reader: copy, which states no more than the claims of `basis` do.';
