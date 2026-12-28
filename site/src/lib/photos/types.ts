// The shapes of data/photos.json, which lists the old photographs the campaign may publish, and of a photograph as
// a page shows it. data/CLAUDE.md describes an entry, and photos/CLAUDE.md its `image`.

/** A photograph's entry in the file, less what no page shows. */
export interface PhotoEntry {
    id: string;
    title: string;
    /** What is in the picture, in a sentence: the picture's alt text. */
    shows: string;
    /** Where the holder shows it. */
    page: string;
    date: string;
    when?: string;
    rights: { reason: string; license?: string; 'license url'?: string; credit?: string };
    /** Where it was taken, with the city by its name in data/cities.json, where that is known. */
    place?: { where: string; town?: string };
    /** The routes and lines that ran at the place. */
    lines?: string[];
    /** The systems it belongs to, by their slugs in data/systems.json. */
    systems?: string[];
    /** The cars in view, one entry for each kind: none where the street is empty. */
    cars?: Car[];
    /** Where its copies for the web are, which photos/publish.py writes. One with none is not shown. */
    image?: { path: string; widths: number[]; pixels: number[] };
}

/** A car in a photograph, or several alike. */
export interface Car {
    type: string;
    power: string;
    company?: string;
    /** The service it was running, where a sign or the place settles it. */
    service?: string;
    number?: string;
}

/** What picking a service's photographs needs to know of the service. */
export interface Ran {
    id: string;
    /** `tram` or `train`. */
    type: string;
    /** Its first and last day, each as the service's record writes a date: `about 1891-05-12`. */
    from: string | undefined;
    to: string | undefined;
    /** The companies that ran it, with those they grew out of and into. */
    companies: string[];
}

/** What picking a system's photographs needs to know of the system. */
export interface Fleet {
    slug: string;
    /** The kinds of car it ran: `tram`, `train` or both. */
    types: string[];
    /** Its first and last day, each written as a service's is. */
    from: string | undefined;
    to: string | undefined;
    /** Its companies, by their ids in data/rail/companies/. */
    companies: string[];
}

export interface PhotoFile {
    photos: PhotoEntry[];
}

/** A photograph ready for a page. */
export interface Photo {
    id: string;
    title: string;
    alt: string;
    /** The address of its narrowest copy, for a browser that reads no `srcset`. */
    src: string;
    /** The address of its widest copy, which a link to the picture opens. */
    large: string;
    /** Every copy with its width, as an `<img>` takes them. */
    srcset: string;
    width: number;
    height: number;
    date: string;
    /** The date in words: `about 1908`, `1911 or earlier`. */
    when: string;
    where: string | undefined;
    /** Where the holder shows it. */
    source: string;
    /** The license and the credit it asks for. A photograph in the public domain has neither. */
    license: { name: string; url: string | undefined; credit: string } | undefined;
}
