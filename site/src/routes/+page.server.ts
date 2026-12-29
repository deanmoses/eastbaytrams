// The front page's map of the historic network and the towns its street lookup covers. Neither is there before the
// launch: no published page holds a map until then, and the pages the map and the lookup lead to are held back too.
import { launched } from '#lib/launch.ts';
import { whole } from '#lib/map/whole.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ old: launched ? whole('front') : undefined });
