// The historic network, the water, today's landmarks and what each service is called, for the map a reader can move and
// zoom: a page fetches it once its map is on show, so that it is in no page's own data. Built ahead of time to a
// plain file.
import landmarks from '#base/data/landmarks.json';
import water from '#maps/data/water.json';
import { network } from '#lib/map/built.ts';
import { records } from '#lib/rail/built.ts';
import { allCalled } from '#lib/rail/records.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = () => Response.json({ network, water, landmarks, called: allCalled(records) });
