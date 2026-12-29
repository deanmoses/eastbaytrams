// The sections of the history half of the site, which the header's menu links to. The front page and the
// tram's page are the other half, the campaign.

/** Each section's index page, its name in the menu, and its title on its share picture. */
export const SECTIONS = [
    { route: '/history', name: 'Map of the network', title: 'The East Bay Historic Rail Network' },
    { route: '/near', name: 'Trams near you', title: 'Were there trams near you?' },
    { route: '/services', name: 'Tram and train lines', title: 'The tram and train lines' },
    { route: '/towns', name: 'Tram towns', title: 'The tram towns' },
    { route: '/traces', name: 'Traces of the trams', title: 'Traces of the trams' },
    { route: '/companies', name: 'Tram companies', title: 'The companies' },
] as const;
