// The sections of the history half of the site, which the header's menu links to. The front page and the
// tram's page are the other half, the campaign.
import { NEIGHBORHOODS_LIVE } from './neighborhoods/live.ts';

/** Each section's index page, its name in the menu, and its title on its share picture, published or not. */
export const EVERY_SECTION = [
    { route: '/history', name: 'Map of the network', title: 'The East Bay Historic Rail Network' },
    { route: '/near', name: 'Trams near you', title: 'Were there trams near you?' },
    { route: '/services', name: 'Tram and train lines', title: 'The tram and train lines' },
    { route: '/towns', name: 'Tram towns', title: 'Tram towns' },
    { route: '/neighborhoods', name: 'Tram neighborhoods', title: 'Tram neighborhoods' },
    { route: '/traces', name: 'Traces of the trams', title: 'Traces of the trams' },
    { route: '/companies', name: 'Tram companies', title: 'The companies' },
] as const;

/** The sections a visitor is shown the way to: what the menu lists. */
export const SECTIONS = EVERY_SECTION.filter((section) => NEIGHBORHOODS_LIVE || section.route !== '/neighborhoods');
