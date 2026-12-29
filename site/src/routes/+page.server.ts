// The front page's map of the historic network and the towns its street lookup covers.
import { whole } from '#lib/map/whole.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ historic: whole('front') });
