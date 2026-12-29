// Every street of today, with its name, for the map a reader can move and zoom: a page fetches it once its map is
// on show, so that it is in no page's own code. Built ahead of time to a plain file. It is some 840 kB, and some
// 200 kB as Cloudflare sends it.
import streets from '#base/data/streets.json';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = () => Response.json(streets);
