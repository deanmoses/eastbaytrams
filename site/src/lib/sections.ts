// The sections of the site: what the header and the footer link to, and which of them a page is in.

/** Each section's index page, its name in the footer, and its shorter name in the header where it is there. */
export const SECTIONS = [
    { route: '/towns', name: 'The tram towns', short: 'Towns' },
    { route: '/services', name: 'The tram and train lines', short: 'Lines' },
    { route: '/companies', name: 'The companies', short: undefined },
    { route: '/traces', name: 'Traces of the trams', short: 'Traces' },
    { route: '/near', name: 'Were there trams near you?', short: 'Near you' },
] as const;

type Section = (typeof SECTIONS)[number]['route'];

/** The section a page is in, from its route: a town's page is at the top level, and is one of the towns. */
export function sectionOf(route: string | null): Section | undefined {
    if (route === '/[town]') return '/towns';
    return SECTIONS.find((section) => route === section.route || route?.startsWith(`${section.route}/`) === true)
        ?.route;
}
