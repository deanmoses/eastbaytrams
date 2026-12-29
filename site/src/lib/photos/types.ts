// A photograph as the picking code reads it and as a page shows it. Its record's shape is data/schemas/photo.schema.json,
// and photos/CLAUDE.md describes its copies for the web.
import type { Car, Photograph } from '../../built/schemas/photo.d.ts';
import type { PhotoImages } from '../../built/schemas/photo-images.d.ts';

export type { Car, Photograph, PhotoImages };

/** A photograph's record with where its copies for the web are, from photos/images.json. One with none is not shown. */
export type PhotoEntry = Photograph & { image?: { path: string; widths: number[]; pixels: number[] } };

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

/** What picking a company's photographs needs to know of the company. */
export interface Fleet {
    /** Its id in data/rail/companies/. */
    company: string;
    /** The kinds of car it ran: `tram`, `train` or both. */
    types: string[];
    /** Its first and last day, each written as a service's is. */
    from: string | undefined;
    to: string | undefined;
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
